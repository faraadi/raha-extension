import { readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'

const CORS_JSON = { 'access-control-allow-origin': '*', 'content-type': 'application/json' }

async function json(route: { fulfill: (options: object) => Promise<void> }, payload: unknown) {
  await route.fulfill({ status: 200, headers: CORS_JSON, body: JSON.stringify(payload) })
}

function marketSeriesPayload(url: URL): object {
  const base = url.searchParams.get('base') ?? 'USD'
  const symbols = (url.searchParams.get('symbols') ?? 'EUR,GBP,JPY').split(',').filter(Boolean)
  const firstDay: Record<string, number> = {}
  const latestDay: Record<string, number> = {}
  for (const symbol of symbols) {
    firstDay[symbol] = symbol === 'EUR' ? 0.9339 : 2.4
    latestDay[symbol] = symbol === 'EUR' ? 0.935 : 2.5
  }
  const rates: Record<string, Record<string, number>> = {
    '2026-12-23': firstDay,
    '2026-12-24': latestDay,
  }
  return { amount: 1, base, start_date: '2026-12-04', end_date: '2026-12-24', rates }
}

const FEED_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>Example Feed</title>
  <item>
    <title>The quiet comeback of RSS</title>
    <link>https://example.com/rss-comeback</link>
    <guid>story-1</guid>
    <pubDate>Sat, 26 Dec 2026 08:00:00 GMT</pubDate>
    <description><![CDATA[<p>Old formats, new readers.</p>]]></description>
  </item>
  <item>
    <title>A field guide to doing less</title>
    <link>https://example.com/doing-less</link>
    <guid>story-2</guid>
    <pubDate>Fri, 25 Dec 2026 08:00:00 GMT</pubDate>
  </item>
</channel></rss>`

async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'Open settings' }).click()
  await expect(page.locator('dialog[open] .settings-dialog')).toBeVisible()
}

async function closeSettings(page: Page) {
  await page.locator('dialog[open] > .settings-dialog > .dialog-head .icon-btn').click()
  await expect(page.locator('dialog[open] .settings-dialog')).toHaveCount(0)
}

test('fresh load renders all widgets with zero external requests and no errors', async ({
  page,
}) => {
  const external: string[] = []
  const errors: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (/^https?:/.test(url) && !url.startsWith('http://127.0.0.1:4173')) external.push(url)
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/newtab.html')

  await expect(page.locator('.widget-shell')).toHaveCount(9)
  await expect(
    page.locator('.weather-card').getByRole('button', { name: 'Set up city' }),
  ).toBeVisible()
  await expect(
    page.locator('.reading-card').getByRole('button', { name: 'Add a feed' }),
  ).toBeVisible()
  await expect(
    page.locator('.market-card').getByRole('button', { name: 'Turn on markets' }),
  ).toBeVisible()
  await expect(
    page.locator('.network-card').getByRole('button', { name: 'Turn on network' }),
  ).toBeVisible()
  await expect(page.locator('.notes-card #notes-textarea')).toBeVisible()
  await expect(page.locator('.calendar-card, .cal-card')).toBeVisible()
  await expect(page.locator('.clock-card .clock-time')).not.toBeEmpty()
  const linkRows = await page
    .locator('.link-tile-link')
    .evaluateAll((tiles) => [
      ...new Set(tiles.map((tile) => Math.round(tile.getBoundingClientRect().top))),
    ])
  expect(linkRows.length).toBe(2)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  expect(external).toEqual([])
  expect(errors).toEqual([])
})

test('hovering one top control does not highlight the others', async ({ page }) => {
  await page.goto('/newtab.html')
  const controls = page.locator('.top-ctrl')
  const idle = await controls.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).backgroundColor),
  )
  await controls.nth(2).hover()
  await page.waitForTimeout(220)
  const hovered = await controls.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).backgroundColor),
  )
  expect(hovered[0]).toBe(idle[0])
  expect(hovered[1]).toBe(idle[1])
  expect(hovered[2]).not.toBe(idle[2])
})

test('language, theme, palette and wallpaper switch instantly and persist', async ({ page }) => {
  await page.goto('/newtab.html')
  await openSettings(page)

  await page.selectOption('#settings-language', 'fa')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('.search-input')).toHaveAttribute(
    'placeholder',
    'جستجو در وب یا وارد کردن نشانی',
  )
  await page.selectOption('#settings-language', 'en')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

  await page.locator('.settings-tab').nth(1).click()
  await expect(page.locator('.palette-card')).toHaveCount(8)
  const fontSelect = page.locator('#settings-font-family')
  await expect(fontSelect.locator('option')).toHaveCount(8)
  for (const font of ['lora', 'fraunces', 'dmsans', 'rubik']) {
    await fontSelect.selectOption(font)
    await expect(page.locator('html')).toHaveAttribute('data-font', font)
  }
  await page.locator('.settings-section .segmented-btn', { hasText: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.locator('.palette-card', { hasText: 'Golestan' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'golestan')
  await page.locator('.scene-option', { hasText: 'Dusk Glass' }).click()
  await expect(page.locator('.wallpaper-layer .wp-dusk')).toBeVisible()
  await closeSettings(page)

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'golestan')
  await expect(page.locator('html')).toHaveAttribute('data-font', 'rubik')
  await expect(page.locator('.wallpaper-layer .wp-dusk')).toBeVisible()
})

test('custom wallpaper uploads, applies, persists and can be removed', async ({ page }) => {
  await page.goto('/newtab.html')
  await openSettings(page)
  await page.locator('.settings-tab').nth(1).click()
  await page.locator('#wallpaper-file').setInputFiles('public/icon/128.png')
  await expect(page.locator('.scene-custom .wp-thumb-custom')).toBeVisible()
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(stored.appearance.wallpaperId).toBe('custom')
  await closeSettings(page)
  await expect(page.locator('.wallpaper-layer .wp-custom')).toBeVisible()

  await page.reload()
  await expect(page.locator('.wallpaper-layer .wp-custom')).toBeVisible()

  await openSettings(page)
  await page.locator('.settings-tab').nth(1).click()
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.locator('.scene-custom .wp-thumb-empty')).toBeVisible()
  const afterRemove = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(afterRemove.appearance.wallpaperId).toBe('ambient')
  await closeSettings(page)
  await expect(page.locator('.wallpaper-layer .wp-ambient')).toBeVisible()
})

test('custom accent color applies, persists and reverts to a palette', async ({ page }) => {
  await page.goto('/newtab.html')
  await openSettings(page)
  await page.locator('.settings-tab').nth(1).click()
  await page.locator('#custom-color-hex').fill('#d95d39')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.locator('.custom-color-card')).toHaveAttribute('data-on', 'true')
  await expect(page.locator('#custom-color-hex')).toHaveValue('#d95d39')
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    ),
  ).toBe('#d95d39')
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(stored.appearance.customColor).toBe('#d95d39')

  await page.locator('#custom-color-hex').fill('nope')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.locator('.custom-color-card .field-error')).toBeVisible()
  await page.locator('#custom-color-hex').fill('#3AB')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.locator('#custom-color-hex')).toHaveValue('#33aabb')
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    ),
  ).toBe('#33aabb')

  await closeSettings(page)
  await page.reload()
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    ),
  ).toBe('#33aabb')

  await openSettings(page)
  await page.locator('.settings-tab').nth(1).click()
  await expect(page.locator('.custom-color-card')).toHaveAttribute('data-on', 'true')
  await page.locator('.palette-card', { hasText: 'Golestan' }).click()
  await expect(page.locator('.custom-color-card')).toHaveAttribute('data-on', 'false')
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    ),
  ).toBe('#e4b45e')
  const cleared = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(cleared.appearance.customColor).toBeNull()
})

test('search resolves queries, raw URLs and bangs', async ({ page }) => {
  const stub = { status: 200, contentType: 'text/html', body: '<html><body>stub</body></html>' }
  await page.route('https://duckduckgo.com/**', (route) => route.fulfill(stub))
  await page.route('https://www.google.com/**', (route) => route.fulfill(stub))
  await page.route('https://example.com/**', (route) => route.fulfill(stub))
  await page.route('https://en.wikipedia.org/**', (route) => route.fulfill(stub))
  await page.route('https://www.youtube.com/**', (route) => route.fulfill(stub))

  await page.goto('/newtab.html')
  await page.locator('.engine-chip').click()
  await page.locator('.engine-option', { hasText: 'Google' }).click()
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(stored.search.engine).toBe('google')

  // Bang overrides the selected engine.
  await page.locator('.search-input').fill('!d quiet tabs')
  await page.locator('.search-input').press('Enter')
  await page.waitForURL('https://duckduckgo.com/?q=quiet%20tabs')

  await page.goto('/newtab.html')
  await page.locator('.search-input').fill('example.com')
  await page.locator('.search-input').press('Enter')
  await page.waitForURL('https://example.com/')

  await page.goto('/newtab.html')
  await page.locator('.search-input').fill('!w Alan Turing')
  await page.locator('.search-input').press('Enter')
  await page.waitForURL('https://en.wikipedia.org/w/index.php?search=Alan%20Turing')

  await page.goto('/newtab.html')
  await page.locator('.search-input').fill('quiet tabs')
  await page.locator('.search-input').press('Enter')
  await page.waitForURL('https://www.google.com/search?q=quiet%20tabs')

  await page.goto('/newtab.html')
  await page.locator('.search-input').fill('!')
  await expect(page.locator('.bang-chip')).toHaveCount(6)
  await page.locator('.bang-chip', { hasText: 'YouTube' }).click()
  await expect(page.locator('.search-input')).toHaveValue('!yt ')
})

test('layout edit mode moves, resizes, hides and persists', async ({ page }) => {
  await page.goto('/newtab.html')
  const readLayout = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('raha.preview.raha.layout') ?? 'null'))
  expect(await readLayout()).toBeNull()

  await page.locator('.top-ctrl:not(.top-ctrl-focus)').first().click()
  await expect(page.locator('.edit-helper')).toBeVisible()
  await expect(page.locator('.widget-shell.is-editing')).toHaveCount(9)

  const clock = page.locator('[data-widget="clock"]')
  const clockBox = await clock.boundingBox()
  if (!clockBox) throw new Error('clock missing')
  const startX = clockBox.x + clockBox.width / 2
  const startY = clockBox.y + clockBox.height / 2
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(startX, startY + 3 * 78, { steps: 14 })
  await page.mouse.up()

  await expect(clock).toHaveAttribute(
    'style',
    /grid-area:\s*4\s*\/\s*1\s*\/\s*span\s*3\s*\/\s*span\s*4/,
  )
  const moved = await readLayout()
  expect(moved.widgets.clock).toMatchObject({ x: 0, y: 3, w: 4, h: 3 })
  expect(moved.widgets.links.y).toBeGreaterThanOrEqual(6)
  expect(moved.widgets.markets.y).toBeGreaterThanOrEqual(moved.widgets.links.y)

  // Keyboard resize: grow weather by one column and one row.
  const weather = page.locator('[data-widget="weather"]')
  await weather.focus()
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Shift+ArrowDown')
  const resized = await readLayout()
  expect(resized.widgets.weather.w).toBe(5)
  expect(resized.widgets.weather.h).toBe(4)
  expect(resized.widgets.calendar.y).toBeGreaterThanOrEqual(4)

  // Keyboard nudge: move clock right by one column.
  await clock.focus()
  await page.keyboard.press('ArrowRight')
  const nudged = await readLayout()
  expect(nudged.widgets.clock.x).toBe(1)

  // Hide the companion widget with its overlay button.
  await page.locator('[data-widget="companion"] .edit-hide').click()
  await expect(page.locator('.widget-shell')).toHaveCount(8)
  const hidden = await readLayout()
  expect(hidden.widgets.companion.visible).toBe(false)

  await page.keyboard.press('Escape')
  await expect(page.locator('.edit-helper')).toHaveCount(0)

  await page.reload()
  await expect(page.locator('.widget-shell')).toHaveCount(8)
  await expect(page.locator('[data-widget="clock"]')).toHaveAttribute(
    'style',
    /grid-area:\s*4\s*\/\s*2\s*\/\s*span\s*3\s*\/\s*span\s*4/,
  )
  const persisted = await readLayout()
  expect(persisted.widgets.weather).toMatchObject({ w: 5, h: 4 })
  expect(persisted.widgets.companion.visible).toBe(false)

  // Re-enable through Settings › Widgets.
  await openSettings(page)
  await page.locator('.settings-tab').nth(2).click()
  const companionRow = page.locator('.widget-toggle-row', { hasText: 'Pet & mood' })
  await companionRow.getByRole('switch').click()
  await closeSettings(page)
  await expect(page.locator('.widget-shell')).toHaveCount(9)
  await expect(page.locator('[data-widget="companion"]')).toBeVisible()
})

test('network opt-in: fetches IP and latency once, cached on reload', async ({ page }) => {
  let calls = 0
  await page.route('https://api.ipmyp.ir/**', async (route) => {
    calls += 1
    await route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*', 'content-type': 'text/plain; charset=utf-8' },
      body: '46.100.12.145\n',
    })
  })

  await page.goto('/newtab.html')
  expect(calls).toBe(0)
  await expect(
    page.locator('.network-card').getByRole('button', { name: 'Turn on network' }),
  ).toBeVisible()
  await page.locator('.network-card').getByRole('button', { name: 'Turn on network' }).click()
  await expect(page.locator('.network-card')).toContainText('46.100.12.145')
  await expect(page.locator('.network-card')).toContainText('ms')
  expect(calls).toBe(1)

  // The Privacy tab lists the host and mirrors the opt-in state.
  await openSettings(page)
  await page.locator('.settings-tab').nth(3).click()
  await expect(page.locator('.privacy-table')).toContainText('api.ipmyp.ir')
  await expect(
    page.locator('.settings-content').getByRole('switch', { name: 'Network is allowed to fetch' }),
  ).toHaveAttribute('aria-checked', 'true')
  await closeSettings(page)

  await page.reload()
  await expect(page.locator('.network-card')).toContainText('46.100.12.145')
  await page.waitForTimeout(300)
  expect(calls).toBe(1)

  await page.locator('.network-card').getByRole('button', { name: 'Refresh network info' }).click()
  await expect.poll(() => calls).toBe(2)
})

test('layout drag and resize mirror in RTL', async ({ page }) => {
  await page.goto('/newtab.html')
  await openSettings(page)
  await page.selectOption('#settings-language', 'fa')
  await closeSettings(page)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.locator('.top-ctrl:not(.top-ctrl-focus)').first().click()

  const gridBox = await page.locator('.bento-grid').boundingBox()
  if (!gridBox) throw new Error('grid missing')
  const colStep = (gridBox.width - 11 * 14) / 12 + 14
  const clock = page.locator('[data-widget="clock"]')
  const clockBox = await clock.boundingBox()
  if (!clockBox) throw new Error('clock missing')
  const startX = clockBox.x + clockBox.width / 2
  const startY = clockBox.y + clockBox.height / 2
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(startX - 2 * colStep, startY, { steps: 14 })
  await page.mouse.up()
  const moved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.layout') ?? 'null'),
  )
  expect(moved.widgets.clock).toMatchObject({ x: 2, y: 0, w: 4, h: 3 })

  // The resize handle sits on the inline-end (left) edge in RTL; dragging left grows width.
  const weather = page.locator('[data-widget="weather"]')
  const handle = weather.locator('.resize-handle')
  const handleBox = await handle.boundingBox()
  if (!handleBox) throw new Error('resize handle missing')
  const handleX = handleBox.x + handleBox.width / 2
  const handleY = handleBox.y + handleBox.height / 2
  await page.mouse.move(handleX, handleY)
  await page.mouse.down()
  await page.mouse.move(handleX - colStep, handleY, { steps: 14 })
  await page.mouse.up()
  const resized = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.layout') ?? 'null'),
  )
  expect(resized.widgets.weather.w).toBe(5)
})

test('movement that would pass the 24-row cap is rejected', async ({ page }) => {
  await page.goto('/newtab.html')
  await page.locator('.top-ctrl:not(.top-ctrl-focus)').first().click()
  const reading = page.locator('[data-widget="reading"]')
  await reading.focus()
  // Reading pushes companion and notes down column 8-11 until notes reaches row 24.
  for (let i = 0; i < 30; i += 1) await page.keyboard.press('ArrowDown')
  const layout = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.layout') ?? 'null'),
  )
  expect(layout.widgets.reading).toMatchObject({ x: 8, y: 14, w: 4, h: 4 })
  expect(layout.widgets.companion.y + layout.widgets.companion.h).toBeLessThanOrEqual(24)
  expect(layout.widgets.notes.y + layout.widgets.notes.h).toBe(24)
  expect(layout.widgets.reading.y + layout.widgets.reading.h).toBeLessThanOrEqual(24)
})

test('weather opt-in: geocoding only in dialog, forecast once, cached on reload', async ({
  page,
}) => {
  let geocodeCalls = 0
  let forecastCalls = 0
  await page.route('https://geocoding-api.open-meteo.com/**', async (route) => {
    geocodeCalls += 1
    await json(route, {
      results: [
        {
          name: 'Tehran',
          latitude: 35.6892,
          longitude: 51.389,
          timezone: 'Asia/Tehran',
          country: 'Iran',
          country_code: 'IR',
          admin1: 'Tehran',
        },
      ],
    })
  })
  await page.route('https://api.open-meteo.com/**', async (route) => {
    forecastCalls += 1
    await json(route, {
      current: {
        temperature_2m: 14.2,
        apparent_temperature: 12.1,
        relative_humidity_2m: 41,
        wind_speed_10m: 9.3,
        weather_code: 1,
        is_day: 1,
      },
      daily: { temperature_2m_max: [17.1], temperature_2m_min: [7.9] },
    })
  })

  await page.goto('/newtab.html')
  await expect(page.locator('.widget-shell')).toHaveCount(9)
  expect(geocodeCalls).toBe(0)
  expect(forecastCalls).toBe(0)

  await page.locator('.weather-card').getByRole('button', { name: 'Set up city' }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.locator('#weather-city').fill('Tehran')
  await expect(dialog.locator('.city-option')).toHaveCount(1)
  expect(geocodeCalls).toBeGreaterThanOrEqual(1)
  await dialog.locator('.city-option').first().click()
  await dialog.locator('.dialog-foot-actions .btn-primary').click()

  await expect(page.locator('.weather-card .weather-temp')).toHaveText('14°')
  await expect(page.locator('.weather-card')).toContainText('Partly cloudy')
  await expect(page.locator('.weather-card')).toContainText('Humidity 41%')
  expect(forecastCalls).toBe(1)
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  // Cached data renders instantly on reload; nothing new is fetched within the TTL.
  await page.reload()
  await expect(page.locator('.weather-card .weather-temp')).toHaveText('14°')
  await page.waitForTimeout(300)
  expect(forecastCalls).toBe(1)
  expect(geocodeCalls).toBe(1)
})

test('markets: Iran default, edit assets, switch to global, cache and no fetches while off', async ({
  page,
}) => {
  let iranCalls = 0
  let seriesCalls = 0
  let currencyCalls = 0
  await page.route('https://nerkh.jahankhahan.shop/**', async (route) => {
    iranCalls += 1
    await json(route, {
      date: '1405/10/05',
      time: '19:38',
      rates: {
        dollar: 286200,
        euro: 307920,
        gold: 24690400,
        coin: 248690000,
        pound: 367320,
        tether: 290288,
      },
      change: {
        dollar: -1.23,
        euro: -1.07,
        gold: -0.98,
        coin: -1.18,
        pound: -1.08,
        tether: 0,
      },
    })
  })
  await page.route('https://api.frankfurter.dev/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/currencies')) {
      currencyCalls += 1
      await json(route, {
        USD: 'United States Dollar',
        EUR: 'Euro',
        GBP: 'British Pound',
        JPY: 'Japanese Yen',
        AUD: 'Australian Dollar',
        CAD: 'Canadian Dollar',
      })
      return
    }
    seriesCalls += 1
    await json(route, marketSeriesPayload(url))
  })

  await page.goto('/newtab.html')
  expect(iranCalls).toBe(0)
  expect(seriesCalls).toBe(0)
  expect(currencyCalls).toBe(0)
  await expect(
    page.locator('.market-card').getByRole('button', { name: 'Turn on markets' }),
  ).toBeVisible()

  await page.locator('.market-card').getByRole('button', { name: 'Turn on markets' }).click()
  const rows = page.locator('.market-row')
  await expect(rows).toHaveCount(4)
  await expect(page.locator('.market-card')).toContainText('US Dollar')
  await expect(page.locator('.market-card')).toContainText('286,200')
  await expect(page.locator('.market-card')).toContainText('−1.23%')
  await expect(page.locator('.market-card')).toContainText('Iran market')
  await expect(page.locator('.market-card')).toContainText('Updated 1405/10/05 · 19:38')
  expect(iranCalls).toBe(1)
  expect(seriesCalls).toBe(0)
  expect(currencyCalls).toBe(0)

  // Edit Iran assets; currencies are not fetched for the Iran market.
  await page.locator('.market-card .widget-actions .icon-btn').nth(1).click()
  const dialog = page.locator('dialog[open]')
  await expect(dialog.getByRole('button', { name: 'Iran market' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(dialog.locator('.quote-row')).toHaveCount(4)
  expect(currencyCalls).toBe(0)
  await dialog.getByRole('button', { name: 'Remove asset' }).last().click()
  await expect(dialog.locator('.quote-row')).toHaveCount(3)
  await dialog.getByRole('button', { name: 'Add asset' }).click()
  await expect(dialog.locator('.quote-row')).toHaveCount(4)
  await dialog.locator('.quote-row select').last().selectOption('tether')
  await dialog.locator('.dialog-foot-actions .btn-primary').click()
  await expect(rows).toHaveCount(4)
  await expect(page.locator('.market-card')).toContainText('Tether')
  expect(iranCalls).toBe(1)

  // Switch to the global ECB source; currencies load only for the dialog, series once.
  await page.locator('.market-card .widget-actions .icon-btn').nth(1).click()
  const globalDialog = page.locator('dialog[open]')
  await globalDialog.getByRole('button', { name: 'Global (ECB)' }).click()
  await expect.poll(() => currencyCalls).toBe(1)
  await globalDialog.locator('.dialog-foot-actions .btn-primary').click()
  await expect(rows).toHaveCount(3)
  await expect(page.locator('.market-card')).toContainText('USD → EUR')
  await expect(page.locator('.market-card')).toContainText('0.9350')
  await expect(page.locator('.market-card')).toContainText('+0.12%')
  await expect(page.locator('.market-card')).toContainText('ECB daily')
  expect(seriesCalls).toBe(1)
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(stored.markets.source).toBe('global')

  await page.reload()
  await expect(page.locator('.market-row')).toHaveCount(3)
  await page.waitForTimeout(300)
  expect(seriesCalls).toBe(1)

  // Switching back to Iran reuses its cached snapshot (still inside the 10-minute TTL).
  await page.locator('.market-card .widget-actions .icon-btn').nth(1).click()
  const iranDialog = page.locator('dialog[open]')
  await iranDialog.getByRole('button', { name: 'Iran market' }).click()
  await iranDialog.locator('.dialog-foot-actions .btn-primary').click()
  await expect(page.locator('.market-card')).toContainText('Tether')
  await expect(rows).toHaveCount(4)
  await page.waitForTimeout(300)
  expect(iranCalls).toBe(1)
})

test('reading: add feed only after dialog flow, renders stories, cached on reload', async ({
  page,
}) => {
  let feedCalls = 0
  await page.route('https://example.com/feed.xml', async (route) => {
    feedCalls += 1
    await route.fulfill({
      status: 200,
      headers: {
        'access-control-allow-origin': '*',
        'content-type': 'application/rss+xml; charset=utf-8',
      },
      body: FEED_XML,
    })
  })

  await page.goto('/newtab.html')
  expect(feedCalls).toBe(0)
  await page.locator('.reading-card').getByRole('button', { name: 'Add a feed' }).click()

  const dialog = page.locator('dialog[open]')
  await dialog.locator('#feed-url').fill('http://example.com/feed.xml')
  await dialog.getByRole('button', { name: 'Add feed', exact: true }).click()
  // http is rejected, nothing was fetched.
  await expect(dialog.locator('.dialog-error')).toContainText('full https feed URL')
  await expect(dialog.locator('#feed-url')).toHaveValue('http://example.com/feed.xml')
  expect(feedCalls).toBe(0)

  await dialog.locator('#feed-url').fill('https://example.com/feed.xml')
  await dialog.locator('#feed-title').fill('Example')
  await dialog.getByRole('button', { name: 'Add feed', exact: true }).click()
  await expect(dialog.locator('.feed-row')).toHaveCount(1)
  await expect(dialog.locator('.feed-row')).toContainText('Example')
  expect(feedCalls).toBe(1)

  await dialog.getByRole('button', { name: 'Close' }).last().click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.reading-card')).toContainText('The quiet comeback of RSS')
  await expect(page.locator('.reading-card')).toContainText('A field guide to doing less')

  const callsBeforeReload = feedCalls
  await page.reload()
  await expect(page.locator('.reading-card')).toContainText('The quiet comeback of RSS')
  await page.waitForTimeout(300)
  expect(feedCalls).toBe(callsBeforeReload)

  // Invalid feed content is rejected without adding a feed.
  await page.unroute('https://example.com/feed.xml')
  await page.route('https://example.com/feed.xml', (route) =>
    route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*', 'content-type': 'text/html' },
      body: '<html><body>not a feed</body></html>',
    }),
  )
  await page.route('https://bad.example/feed.xml', (route) =>
    route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*', 'content-type': 'text/html' },
      body: '<html><body>not a feed</body></html>',
    }),
  )
  await page.locator('.reading-card .widget-actions .chip').click()
  const secondDialog = page.locator('dialog[open]')
  await secondDialog.locator('#feed-url').fill('https://bad.example/feed.xml')
  await secondDialog.getByRole('button', { name: 'Add feed', exact: true }).click()
  await expect(secondDialog.locator('.dialog-error')).toContainText('valid RSS or Atom')
  await expect(secondDialog.locator('.feed-row')).toHaveCount(1)
})

test('clock timezone, favourite mood and pet kind persist', async ({ page }) => {
  await page.goto('/newtab.html')
  await expect(page.locator('.companion-art')).toHaveAttribute('data-pet', 'cat')
  await expect(page.locator('.companion-art .cat-art')).toBeVisible()
  await page.locator('.clock-tz-btn').click()
  const clockDialog = page.locator('dialog[open]')
  await clockDialog.locator('#clock-tz-search').fill('Tokyo')
  await clockDialog.locator('.tz-option', { hasText: 'Asia/Tokyo' }).click()
  await clockDialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('.clock-tz-btn')).toContainText('Tokyo')
  await expect(page.locator('.clock-tz-btn')).toContainText('GMT+9')

  const moodButton = page.locator('.companion-card .mood-btn').nth(4)
  await moodButton.click()
  await expect(moodButton).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.companion-card .mood-caption')).toContainText('Great')
  await page.locator('.companion-card .pet-button').click()
  const firstReply = await page.locator('.companion-card .companion-bubble').textContent()
  expect(firstReply).toBeTruthy()
  await page.locator('.companion-card .pet-button').click()
  const secondReply = await page.locator('.companion-card .companion-bubble').textContent()
  expect(secondReply).toBeTruthy()
  expect(secondReply).not.toBe(firstReply)

  await page.locator('.companion-card .companion-edit').click()
  const companionDialog = page.locator('dialog[open]')
  await companionDialog.getByRole('button', { name: 'Dog' }).click()
  await companionDialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('.companion-art')).toHaveAttribute('data-pet', 'dog')
  await expect(page.locator('.companion-art .dog-art')).toBeVisible()

  await page.locator('.companion-card .companion-edit').click()
  await companionDialog.getByRole('button', { name: 'Cockatiel' }).click()
  await companionDialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('.companion-art')).toHaveAttribute('data-pet', 'cockatiel')
  await expect(page.locator('.companion-art .cockatiel-art')).toBeVisible()
  await expect(page.locator('.companion-art .dog-art')).toHaveCount(0)

  await page.reload()
  await expect(page.locator('.clock-tz-btn')).toContainText('Tokyo')
  await expect(page.locator('.companion-card .mood-btn').nth(4)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.companion-card .mood-caption')).toContainText('Great')
  await expect(page.locator('.companion-art')).toHaveAttribute('data-pet', 'cockatiel')
  await expect(page.locator('.companion-art .cockatiel-art')).toBeVisible()
})

test('weekend day selection updates settings and highlights calendar days', async ({ page }) => {
  await page.goto('/newtab.html')
  await expect(page.locator('.cal-week span[data-weekend="true"]')).toHaveText(['Sat', 'Sun'])
  await expect(page.locator('.cal-cell[data-weekend="true"]')).not.toHaveCount(0)

  await openSettings(page)
  const weekendGroup = page.getByRole('group', { name: 'Weekend days' })
  await expect(weekendGroup.getByRole('button', { name: 'Sat' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(weekendGroup.getByRole('button', { name: 'Sun' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await weekendGroup.getByRole('button', { name: 'Sat' }).click()
  await weekendGroup.getByRole('button', { name: 'Sun' }).click()
  await weekendGroup.getByRole('button', { name: 'Mon' }).click()
  await weekendGroup.getByRole('button', { name: 'Fri' }).click()
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(stored.weekendDays).toEqual([1, 5])
  await closeSettings(page)

  await expect(page.locator('.cal-week span[data-weekend="true"]')).toHaveText(['Mon', 'Fri'])
  await expect(page.locator('.cal-cell[data-weekend="true"]')).not.toHaveCount(0)
})

test('week start setting reorders calendar columns and persists', async ({ page }) => {
  await page.goto('/newtab.html')
  const weekLabels = page.locator('.cal-week span')
  await expect(weekLabels).toHaveText(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
  await expect(page.locator('.cal-cell').first()).toHaveAttribute('aria-label', /^Monday,/)

  await openSettings(page)
  await page.selectOption('#settings-week-start', '0')
  let stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(stored.weekStart).toBe(0)
  const weekendGroup = page.getByRole('group', { name: 'Weekend days' })
  await expect(weekendGroup.getByRole('button').first()).toHaveText('Sunday')
  await closeSettings(page)

  await expect(weekLabels).toHaveText(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
  await expect(page.locator('.cal-cell').first()).toHaveAttribute('aria-label', /^Sunday,/)
  await expect(page.locator('.cal-week span[data-weekend="true"]')).toHaveText(['Sun', 'Sat'])

  await page.reload()
  await expect(page.locator('.cal-week span')).toHaveText([
    'Sun',
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ])
  await expect(page.locator('.cal-cell').first()).toHaveAttribute('aria-label', /^Sunday,/)

  await openSettings(page)
  await page.selectOption('#settings-language', 'fa')
  await expect(page.locator('.cal-week span')).toHaveText(['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'])
  await page.selectOption('#settings-week-start', 'auto')
  stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.settings') ?? '{}'),
  )
  expect(stored.weekStart).toBe('auto')
  await closeSettings(page)

  await expect(page.locator('.cal-week span')).toHaveText(['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'])
  await expect(page.locator('.cal-cell').first()).toHaveAttribute('aria-label', /^شنبه/)
})

test('notes and tasks persist across tabs, edits and reload', async ({ page }) => {
  await page.goto('/newtab.html')
  const card = page.locator('.notes-card')
  await expect(card).toBeVisible()
  await expect(card.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true')
  await card.locator('#notes-textarea').fill('First line\nSecond line')

  await card.getByRole('tab', { name: 'Tasks' }).click()
  await expect(card.getByRole('tab', { name: 'Tasks' })).toHaveAttribute('aria-selected', 'true')
  await expect(card.getByRole('tabpanel')).toContainText('No tasks yet.')

  const input = card.locator('#notes-todo-input')
  await input.fill('Buy milk')
  await card.getByRole('button', { name: 'Add task' }).click()
  await expect(input).toHaveValue('')
  await input.fill('Call the bank')
  await input.press('Enter')
  const items = card.locator('.notes-todo-item')
  await expect(items).toHaveCount(2)
  await expect(items.nth(0)).toContainText('Buy milk')
  await expect(items.nth(1)).toContainText('Call the bank')

  await items.nth(0).locator('.notes-todo-toggle').click()
  await expect(items.nth(0).getByRole('checkbox')).toBeChecked()
  await expect(items.nth(0)).toHaveAttribute('data-done', 'true')
  await items.nth(1).getByRole('button', { name: 'Delete task: Call the bank' }).click()
  await expect(items).toHaveCount(1)

  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('raha.preview.raha.notes') ?? 'null'),
  )
  expect(stored.activeTab).toBe('todos')
  expect(stored.note).toBe('First line\nSecond line')
  expect(stored.todos).toHaveLength(1)
  expect(stored.todos[0]).toMatchObject({ text: 'Buy milk', done: true })

  await page.reload()
  const reloaded = page.locator('.notes-card')
  await expect(reloaded.getByRole('tab', { name: 'Tasks' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(reloaded.locator('.notes-todo-item')).toHaveCount(1)
  await expect(reloaded.locator('.notes-todo-item').first()).toContainText('Buy milk')
  await expect(reloaded.locator('.notes-todo-item').first()).toHaveAttribute('data-done', 'true')
  await reloaded.getByRole('tab', { name: 'Notes' }).click()
  await expect(reloaded.locator('#notes-textarea')).toHaveValue('First line\nSecond line')

  // Arrow keys move between tabs with a roving tabindex.
  await reloaded.getByRole('tab', { name: 'Notes' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(reloaded.getByRole('tab', { name: 'Tasks' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(reloaded.getByRole('tab', { name: 'Tasks' })).toBeFocused()
})

test('backup export, import and reset round-trip', async ({ page }) => {
  await page.goto('/newtab.html')
  await openSettings(page)
  await page.locator('.settings-tab').nth(4).click()

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download backup' }).click(),
  ])
  const backupPath = await download.path()
  if (!backupPath) throw new Error('download missing')
  const backup = JSON.parse(await readFile(backupPath, 'utf8')) as {
    app: string
    schema: number
    data: { settings: Record<string, unknown> }
  }
  expect(backup.app).toBe('raha')
  expect(backup.schema).toBe(1)
  await expect(page.locator('.dialog-success')).toContainText('Backup file created')

  backup.data.settings.userName = 'Imported'
  const data = backup.data as {
    settings: {
      userName: string
      appearance: { theme: string; palette: string; wallpaperId: string }
    }
  }
  data.settings.appearance.theme = 'dark'
  data.settings.appearance.palette = 'dusk'
  data.settings.appearance.wallpaperId = 'dusk'
  const importFile = join(tmpdir(), `raha-import-${Date.now()}.json`)
  await writeFile(importFile, JSON.stringify(backup))

  await page.locator('#backup-file').setInputFiles(importFile)
  const confirmImport = page.getByRole('dialog', { name: 'Replace your data with this backup?' })
  await expect(confirmImport).toBeVisible()
  await expect(confirmImport.locator('.dialog-panel > .dialog-body')).toHaveCSS(
    'padding-left',
    '22px',
  )
  await expect(confirmImport.locator('.dialog-panel > .dialog-body')).toHaveCSS('display', 'block')
  await expect(confirmImport).toContainText('All current Raha data will be replaced')
  await expect(confirmImport).toContainText('File:')
  await confirmImport.getByRole('button', { name: 'Replace data' }).click()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'dusk')
  await expect(page.locator('.wallpaper-layer .wp-dusk')).toBeVisible()
  await expect(page.locator('.pill-badge-text')).toContainText('Imported')
  await expect(page.locator('dialog[open] .settings-dialog')).toHaveCount(0)

  // Invalid backup shows an inline error and leaves data untouched.
  const invalidFile = join(tmpdir(), `raha-invalid-${Date.now()}.json`)
  await writeFile(invalidFile, JSON.stringify({ app: 'other', schema: 1, data: {} }))
  await openSettings(page)
  await page.locator('.settings-tab').nth(4).click()
  await page.locator('#backup-file').setInputFiles(invalidFile)
  await expect(page.locator('.settings-content .dialog-error')).toContainText('isn’t a Raha backup')
  await expect(
    page.getByRole('dialog', { name: 'Replace your data with this backup?' }),
  ).toHaveCount(0)

  // Reset everything.
  await page.getByRole('button', { name: 'Erase all data' }).click()
  const confirmReset = page.getByRole('dialog', { name: 'Erase all Raha data?' })
  await confirmReset.getByRole('button', { name: 'Yes, erase everything' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'lapis')
  await expect(page.locator('.pill-badge-text')).not.toContainText('Imported')
  await expect(page.locator('dialog[open] .settings-dialog')).toHaveCount(0)
})
