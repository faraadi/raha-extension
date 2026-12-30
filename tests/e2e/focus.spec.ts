import { expect, type Locator, type Page, test } from '@playwright/test'

async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'Open settings' }).click()
  await expect(page.locator('dialog[open] .settings-dialog')).toBeVisible()
}

async function closeSettings(page: Page) {
  await page.locator('dialog[open] > .settings-dialog > .dialog-head .icon-btn').click()
  await expect(page.locator('dialog[open] .settings-dialog')).toHaveCount(0)
}

async function openFocus(page: Page) {
  await page.locator('.top-ctrl-focus').click()
  await expect(page.locator('.focus-shell')).toBeVisible()
}

async function setRange(locator: Locator, value: number) {
  await locator.evaluate((element, next) => {
    const input = element as HTMLInputElement
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    setter?.call(input, String(next))
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
}

async function storedFocus(page: Page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('raha.preview.raha.focus')
    return raw ? JSON.parse(raw) : null
  })
}

const BLANK_NOTES = {
  version: 1,
  activeTab: 'todos',
  note: '',
  todos: [
    { id: 't1', text: 'Write report', done: false },
    { id: 't2', text: 'Finished task', done: true },
  ],
}

test('focus timer starts, pauses, resumes, completes a session and switches phases', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.clock.install({ time: new Date('2026-12-28T10:00:00Z') })
  await page.goto('/newtab.html')
  await openFocus(page)

  await expect(page.locator('.focus-time')).toHaveText('25:00')
  await expect(page.locator('.focus-phase-name')).toHaveText('Focus')
  await expect(page).toHaveTitle('Raha')

  await page.getByRole('button', { name: 'Start focus' }).click()
  await expect(page).toHaveTitle(/25:00 · Focus · Raha/)
  await page.clock.fastForward(61_000)
  await expect(page.locator('.focus-time')).toHaveText('23:59')

  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(page).toHaveTitle(/23:59 · Focus \(paused\) · Raha/)
  await page.clock.fastForward(120_000)
  await expect(page.locator('.focus-time')).toHaveText('23:59')

  await page.getByRole('button', { name: 'Resume' }).click()
  await page.clock.fastForward(23 * 60_000 + 59_000)
  await expect(page.locator('.focus-phase-name')).toHaveText('Short break')
  await expect(page.locator('.focus-time')).toHaveText('05:00')
  await expect(page).toHaveTitle('Raha')
  await expect(page.locator('.focus-cycle-dot[data-done="true"]')).toHaveCount(1)

  const state = await storedFocus(page)
  expect(state.timer.phase).toBe('short')
  expect(state.timer.status).toBe('idle')
  expect(state.timer.cycleCount).toBe(1)
  const days = Object.values(state.stats.days) as Array<{ focusSeconds: number; sessions: number }>
  expect(days.reduce((sum, day) => sum + day.sessions, 0)).toBe(1)
  expect(days.reduce((sum, day) => sum + day.focusSeconds, 0)).toBe(1500)

  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.locator('.focus-phase-name')).toHaveText('Focus')
  await expect(page.locator('.focus-time')).toHaveText('25:00')

  await page.getByRole('button', { name: 'Start focus' }).click()
  await page.clock.fastForward(60_000)
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.locator('.focus-time')).toHaveText('25:00')
  const afterReset = await storedFocus(page)
  expect(afterReset.timer.status).toBe('idle')
  const afterDays = Object.values(afterReset.stats.days) as Array<{ focusSeconds: number }>
  expect(afterDays.reduce((sum, day) => sum + day.focusSeconds, 0)).toBeCloseTo(1560, 0)
  expect(errors).toEqual([])
})

test('focus timer survives reloads, background sleep and stale tab handoff', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.clock.install({ time: new Date('2026-12-28T10:00:00Z') })
  await page.goto('/newtab.html')
  await openFocus(page)
  await page.getByRole('button', { name: 'Start focus' }).click()
  await page.clock.fastForward(120_000)
  await expect(page.locator('.focus-time')).toHaveText('23:00')

  await page.reload()
  await expect(page).toHaveTitle(/23:00 · Focus · Raha/)
  await expect(page.locator('.top-ctrl-focus')).toContainText('23:00')
  await openFocus(page)
  await expect(page.locator('.focus-time')).toHaveText('23:00')
  let state = await storedFocus(page)
  expect(state.timer.status).toBe('running')

  const sleptAt = await page.evaluate(() => Date.now())
  await page.evaluate((now) => {
    const key = 'raha.preview.raha.focus'
    const raw = localStorage.getItem(key)
    if (!raw) throw new Error('focus state missing')
    const next = JSON.parse(raw)
    next.stats = { days: {}, tasks: {} }
    next.prefs.autoStartBreaks = false
    next.prefs.autoStartFocus = false
    next.timer = {
      ...next.timer,
      phase: 'focus',
      status: 'running',
      durationMs: 25 * 60_000,
      remainingMs: 25 * 60_000,
      endsAt: now - 10 * 60_000,
      runStartedAt: now - 10 * 60_000 - 25 * 60_000,
      driver: 'other-tab',
      driverSeenAt: now - 20_000,
    }
    localStorage.setItem(key, JSON.stringify(next))
  }, sleptAt)
  await page.reload()
  await expect(page).toHaveTitle('Raha')
  await openFocus(page)
  await expect(page.locator('.focus-phase-name')).toHaveText('Short break')
  await expect(page.locator('.focus-time')).toHaveText('05:00')
  state = await storedFocus(page)
  expect(state.timer.status).toBe('idle')
  expect(state.timer.phase).toBe('short')
  const days = Object.values(state.stats.days) as Array<{ focusSeconds: number; sessions: number }>
  expect(days.reduce((sum, day) => sum + day.sessions, 0)).toBe(1)
  expect(days.reduce((sum, day) => sum + day.focusSeconds, 0)).toBe(1500)
  expect(errors).toEqual([])
})

test('focus settings, auto-start, notifications and permission fallback work', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    const shown: Array<{ title: string; body: string }> = []
    class FakeNotification {
      static permission = 'granted'
      static requestPermission = () => Promise.resolve('granted')
      onclick: (() => void) | null = null
      constructor(title: string, options?: { body?: string }) {
        shown.push({ title, body: options?.body ?? '' })
        ;(window as unknown as { __shownNotifications: typeof shown }).__shownNotifications = shown
      }
      close() {}
    }
    Object.defineProperty(window, 'Notification', {
      value: FakeNotification,
      configurable: true,
    })
  })
  await page.clock.install({ time: new Date('2026-12-28T10:00:00Z') })
  await page.goto('/newtab.html')
  await openFocus(page)
  await page.getByRole('button', { name: 'Edit focus settings' }).click()
  const dialog = page.getByRole('dialog', { name: 'Focus settings' })
  await expect(dialog).toBeVisible()
  await page.locator('#focus-focus-minutes').fill('1')
  await page.locator('#focus-short-minutes').fill('1')
  await page.locator('#focus-long-minutes').fill('2')
  await page.locator('#focus-long-every').fill('2')
  await page.locator('#focus-daily-goal').fill('20')
  await page.getByRole('switch', { name: 'Start breaks automatically' }).click()
  await page.getByRole('switch', { name: 'Desktop notifications' }).click()
  await expect(page.getByRole('switch', { name: 'Desktop notifications' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toHaveCount(0)

  await expect(page.locator('.focus-time')).toHaveText('01:00')
  const prefsState = await storedFocus(page)
  expect(prefsState.prefs).toMatchObject({
    focusMinutes: 1,
    shortBreakMinutes: 1,
    longBreakMinutes: 2,
    longBreakEvery: 2,
    dailyGoalMinutes: 20,
    autoStartBreaks: true,
    autoStartFocus: false,
    notifications: true,
  })

  await page.getByRole('button', { name: 'Start focus' }).click()
  await page.clock.fastForward(61_000)
  await expect(page.locator('.focus-phase-name')).toHaveText('Short break')
  await expect(page.locator('.focus-time')).toHaveText('00:59')
  await expect(page).toHaveTitle(/00:59 · Short break · Raha/)
  const notifications = await page.evaluate(
    () =>
      (window as unknown as { __shownNotifications?: Array<{ title: string; body: string }> })
        .__shownNotifications ?? [],
  )
  expect(notifications).toHaveLength(1)
  expect(notifications[0]?.title).toBe('Focus session complete')

  await page.clock.fastForward(59_000)
  await expect(page.locator('.focus-phase-name')).toHaveText('Focus')
  await expect(page.locator('.focus-time')).toHaveText('01:00')
  const done = await storedFocus(page)
  const days = Object.values(done.stats.days) as Array<{ focusSeconds: number; sessions: number }>
  expect(days.reduce((sum, day) => sum + day.sessions, 0)).toBe(1)
  expect(errors).toEqual([])
})

test('focus settings surface unsupported notifications without enabling them', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Notification', { value: undefined, configurable: true })
  })
  await page.goto('/newtab.html')
  await openFocus(page)
  await page.getByRole('button', { name: 'Edit focus settings' }).click()
  const dialog = page.getByRole('dialog', { name: 'Focus settings' })
  await expect(dialog.getByRole('alert')).toContainText('Notifications aren’t available')
  await page.getByRole('switch', { name: 'Desktop notifications' }).click()
  await expect(page.getByRole('switch', { name: 'Desktop notifications' })).toHaveAttribute(
    'aria-checked',
    'false',
  )
  await dialog.getByRole('button', { name: 'Save' }).click()
  const state = await storedFocus(page)
  expect(state.prefs.notifications).toBe(false)
})

test('sound studio plays, mixes, mutes, favorites, saves and restores mixes', async ({ page }) => {
  const errors: string[] = []
  const external: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', (request) => {
    const url = request.url()
    if (/^https?:/.test(url) && !url.startsWith('http://127.0.0.1:4173')) external.push(url)
  })
  await page.goto('/newtab.html')
  await openFocus(page)
  await page.getByRole('tab', { name: 'Sounds' }).click()
  await expect(page.locator('.sound-card')).toHaveCount(26)
  await expect(page.locator('.focus-mix-empty')).toBeVisible()

  const rain = page.locator('.sound-card[data-sound="rain"]')
  await rain.locator('.sound-play').click()
  await expect(rain).toHaveAttribute('data-playing', 'true')
  await expect(
    page.locator('.focus-mixer-plate .focus-mix-row[data-sound="rain"]'),
  ).toHaveAttribute('data-playing', 'true')
  await expect(page.getByRole('tabpanel').getByRole('alert')).toHaveCount(0)

  const fireplace = page.locator('.sound-card[data-sound="fireplace"]')
  await fireplace.locator('.sound-play').click()
  await expect(fireplace).toHaveAttribute('data-playing', 'true')
  await expect(page.locator('.focus-mixer-plate .focus-mix-row')).toHaveCount(2)

  await setRange(page.locator('.focus-mixer-plate .focus-mix-row[data-sound="rain"] input'), 30)
  await expect(
    page.locator('.focus-mixer-plate .focus-mix-row[data-sound="rain"] input'),
  ).toHaveValue('30')
  await page
    .locator('.focus-mixer-plate .focus-mix-row[data-sound="fireplace"] .focus-mix-mute')
    .click()
  await expect(
    page.locator('.focus-mixer-plate .focus-mix-row[data-sound="fireplace"]'),
  ).not.toHaveAttribute('data-playing', 'true')
  await expect(fireplace).not.toHaveAttribute('data-playing', 'true')
  await page
    .locator('.focus-mixer-plate .focus-mix-row[data-sound="fireplace"] .focus-mix-mute')
    .click()
  await expect(
    page.locator('.focus-mixer-plate .focus-mix-row[data-sound="fireplace"]'),
  ).toHaveAttribute('data-playing', 'true')

  await setRange(page.locator('#focus-master-volume'), 40)
  let state = await storedFocus(page)
  expect(state.sound.masterVolume).toBeCloseTo(0.4, 2)
  expect(state.sound.active.rain.volume).toBeCloseTo(0.3, 2)
  expect(state.sound.active.rain.enabled).toBe(true)
  expect(state.sound.active.fireplace.enabled).toBe(true)

  const forest = page.locator('.sound-card[data-sound="forest"]')
  await forest.locator('.sound-fav').click()
  await expect(forest.locator('.sound-fav')).toHaveAttribute('aria-pressed', 'true')
  await page
    .locator('.focus-category-chips')
    .getByRole('button', { name: 'Favorites', exact: true })
    .click()
  await expect(page.locator('.sound-card')).toHaveCount(1)
  await expect(page.locator('.sound-card[data-sound="forest"]')).toBeVisible()
  await page
    .locator('.focus-category-chips')
    .getByRole('button', { name: 'All', exact: true })
    .click()
  await expect(page.locator('.sound-card')).toHaveCount(26)

  await page.locator('#focus-mix-name').fill('My calm')
  await page.getByRole('button', { name: 'Save mix' }).click()
  await expect(page.locator('.focus-form-status')).toHaveText('Mix saved.')
  await expect(page.locator('.focus-mix-card', { hasText: 'My calm' })).toBeVisible()
  state = await storedFocus(page)
  expect(state.sound.favorites).toEqual(['forest'])
  expect(state.sound.mixes).toHaveLength(1)
  expect(state.sound.mixes[0].name).toBe('My calm')
  expect(state.sound.mixes[0].sounds).toHaveLength(2)

  const mixerTransport = page.locator('.focus-mixer-plate .focus-transport-btn')
  await mixerTransport.click()
  await expect(rain).not.toHaveAttribute('data-playing', 'true')
  await expect(mixerTransport).toContainText('Play mix')
  await mixerTransport.click()
  await expect(rain).toHaveAttribute('data-playing', 'true')

  await page.getByRole('button', { name: 'Clear mix' }).click()
  await expect(page.locator('.focus-mixer-plate .focus-mix-row')).toHaveCount(0)
  await expect(rain).not.toHaveAttribute('data-active', 'true')
  await expect(mixerTransport).toBeDisabled()

  await page.getByRole('button', { name: 'Play mix Cozy Night' }).click()
  await expect(page.locator('.focus-mixer-plate .focus-mix-row')).toHaveCount(3)
  await expect(
    page.locator('.focus-mixer-plate .focus-mix-row[data-sound="fireplace"]'),
  ).toHaveAttribute('data-playing', 'true')
  await expect(
    page.locator('.focus-mixer-plate .focus-mix-row[data-sound="night"]'),
  ).toHaveAttribute('data-playing', 'true')
  await expect(
    page.locator('.focus-mixer-plate .focus-mix-row[data-sound="rainy-window"]'),
  ).toHaveAttribute('data-playing', 'true')

  const customCard = page.locator('.focus-mix-card', { hasText: 'My calm' })
  await customCard.locator('.focus-mix-delete').click()
  const confirm = page.getByRole('dialog', { name: 'Delete this mix?' })
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: 'Delete mix' }).click()
  await expect(confirm).toHaveCount(0)
  await expect(page.locator('.focus-mix-card', { hasText: 'My calm' })).toHaveCount(0)
  state = await storedFocus(page)
  expect(state.sound.mixes).toEqual([])

  await page.reload()
  await openFocus(page)
  await expect(page.locator('.focus-transport-btn').first()).toContainText('Play mix')
  await page.getByRole('tab', { name: 'Sounds' }).click()
  await expect(page.locator('.sound-card[data-sound="rain"]')).not.toHaveAttribute(
    'data-active',
    'true',
  )
  for (const id of ['fireplace', 'night', 'rainy-window']) {
    const card = page.locator(`.sound-card[data-sound="${id}"]`)
    await expect(card).toHaveAttribute('data-active', 'true')
    await expect(card).not.toHaveAttribute('data-playing', 'true')
  }
  await expect(page.locator('.sound-card[data-sound="forest"] .sound-fav')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(external).toEqual([])
  expect(errors).toEqual([])
})

test('focus sessions link to existing tasks and update stats and notes', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript((notes) => {
    localStorage.setItem('raha.preview.raha.notes', JSON.stringify(notes))
  }, BLANK_NOTES)
  await page.clock.install({ time: new Date('2026-12-28T10:00:00Z') })
  await page.goto('/newtab.html')
  await expect(page.locator('.notes-card')).toContainText('Write report')
  await openFocus(page)

  const taskSelect = page.locator('#focus-task-select')
  await expect(taskSelect.locator('option')).toHaveCount(2)
  await taskSelect.selectOption('t1')
  await expect(page.locator('.focus-task-meta')).toContainText('0m')
  await page.getByRole('button', { name: 'Start focus' }).click()
  await expect(taskSelect).toBeDisabled()
  await page.clock.fastForward(25 * 60_000)
  await expect(page.locator('.focus-phase-name')).toHaveText('Short break')

  let state = await storedFocus(page)
  expect(state.stats.tasks.t1).toEqual({
    focusSeconds: 1500,
    sessions: 1,
    label: 'Write report',
  })

  await page.getByRole('tab', { name: 'Stats' }).click()
  await expect(page.locator('.focus-stat-today .focus-stat-value')).toHaveText('25m')
  await expect(page.locator('.focus-stat-sessions .focus-stat-value')).toHaveText('1')
  await expect(page.locator('.focus-goal-percent')).toHaveText('25%')
  await expect(page.locator('.focus-week-col')).toHaveCount(7)
  await expect(page.locator('.focus-week-col[data-today="true"] .focus-week-fill')).toBeVisible()
  await expect(page.locator('.focus-task-stat-row')).toContainText('Write report')
  await expect(page.locator('.focus-task-stat-row')).toContainText('25m, 1 session')

  await page.getByRole('button', { name: 'Edit focus settings' }).click()
  const dialog = page.getByRole('dialog', { name: 'Focus settings' })
  await page.locator('#focus-daily-goal').fill('20')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('.focus-goal-percent')).toHaveText('125%')
  await expect(page.locator('.focus-goal-done')).toHaveText('Daily goal reached.')

  await page.getByRole('button', { name: 'Back to page' }).click()
  await expect(page.locator('.notes-card .notes-todo-focus')).toHaveText('25m')
  state = await storedFocus(page)
  expect(state.stats.tasks.t1.sessions).toBe(1)
  expect(errors).toEqual([])
})

test('focus mode works in Persian RTL at a mobile viewport without overflow', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/newtab.html')
  await openSettings(page)
  await page.selectOption('#settings-language', 'fa')
  await closeSettings(page)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await openFocus(page)

  await expect(page.locator('.focus-heading')).toHaveText('تمرکز')
  const noOverflow = async () =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  expect(await noOverflow()).toBe(true)
  const heights = await page
    .locator('.focus-back-btn, .focus-settings-btn, .focus-tab, .focus-primary-btn')
    .evaluateAll((elements) =>
      elements.map((element) => Math.round(element.getBoundingClientRect().height)),
    )
  expect(heights.length).toBeGreaterThan(0)
  expect(heights.every((height) => height >= 44)).toBe(true)

  await page.getByRole('tab', { name: 'صداها' }).click()
  await expect(page.locator('.sound-card')).toHaveCount(26)
  expect(await noOverflow()).toBe(true)
  const controlSizes = await page
    .locator(
      '.sound-card:first-child .sound-play, .sound-card:first-child .sound-fav, .sound-card:first-child .sound-mute',
    )
    .evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect()
        return { width: Math.round(rect.width), height: Math.round(rect.height) }
      }),
    )
  expect(controlSizes.every((size) => size.width >= 44 && size.height >= 44)).toBe(true)
  expect(await noOverflow()).toBe(true)

  await page.getByRole('tab', { name: 'آمار' }).click()
  await expect(page.locator('.focus-stat-card')).toHaveCount(3)
  expect(await noOverflow()).toBe(true)
  expect(errors).toEqual([])
})
