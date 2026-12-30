import { describe, expect, it } from 'vitest'
import {
  defaultFocusState,
  type FocusState,
  normalizeFocusState,
} from '@/features/focus/focus-store'
import {
  pauseTimer,
  resetTimer,
  setDriver,
  setSelectedTask,
  skipPhase,
  splitIntervalByDay,
  startTimer,
  switchPhase,
  tickFocus,
  timerProgress,
  timerRemainingMs,
  updatePrefs,
} from '@/features/focus/timer-engine'

const MIN = 60_000
const T0 = Date.parse('2026-12-28T08:00:00Z')

function runningFocus(overrides: Partial<FocusState['prefs']> = {}): FocusState {
  const state = updatePrefs(defaultFocusState(), overrides)
  return startTimer(state, T0, 'tab-a')
}

function day(state: FocusState, key: string): { focusSeconds: number; sessions: number } {
  return state.stats.days[key] ?? { focusSeconds: 0, sessions: 0 }
}

describe('focus timer engine', () => {
  it('defaults to 25/5/15 minutes and a long break every 4 focus sessions', () => {
    const state = defaultFocusState()
    expect(state.timer.phase).toBe('focus')
    expect(state.timer.status).toBe('idle')
    expect(state.timer.remainingMs).toBe(25 * MIN)
    expect(state.prefs.shortBreakMinutes).toBe(5)
    expect(state.prefs.longBreakMinutes).toBe(15)
    expect(state.prefs.longBreakEvery).toBe(4)
    expect(state.prefs.autoStartBreaks).toBe(false)
    expect(state.prefs.autoStartFocus).toBe(false)
  })

  it('starts, pauses, resumes and resets from timestamps', () => {
    const started = runningFocus()
    expect(started.timer.status).toBe('running')
    expect(started.timer.endsAt).toBe(T0 + 25 * MIN)
    expect(started.timer.runStartedAt).toBe(T0)
    expect(started.timer.driver).toBe('tab-a')

    const paused = pauseTimer(started, T0 + 5 * MIN, 'UTC')
    expect(paused.timer.status).toBe('paused')
    expect(paused.timer.remainingMs).toBe(20 * MIN)
    expect(paused.timer.endsAt).toBeNull()
    expect(paused.timer.runStartedAt).toBeNull()
    expect(day(paused, '2026-12-28').focusSeconds).toBe(300)
    expect(day(paused, '2026-12-28').sessions).toBe(0)

    const resumed = startTimer(paused, T0 + 50 * MIN, 'tab-b')
    expect(resumed.timer.endsAt).toBe(T0 + 70 * MIN)
    expect(resumed.timer.remainingMs).toBe(20 * MIN)

    const reset = resetTimer(resumed, T0 + 55 * MIN, 'UTC')
    expect(reset.timer.status).toBe('idle')
    expect(reset.timer.remainingMs).toBe(25 * MIN)
    expect(day(reset, '2026-12-28').focusSeconds).toBe(600)
    expect(reset.timer.driver).toBeNull()
  })

  it('ignores paused time and credits focus time across midnight in the effective zone', () => {
    const late = Date.parse('2026-12-28T23:50:00Z')
    const started = startTimer(defaultFocusState(), late, 'tab-a')
    const done = tickFocus(started, late + 25 * MIN, 'UTC')
    expect(done.changed).toBe(true)
    expect(day(done.state, '2026-12-28').focusSeconds).toBe(600)
    expect(day(done.state, '2026-12-29').focusSeconds).toBe(900)
    expect(day(done.state, '2026-12-29').sessions).toBe(1)
    expect(day(done.state, '2026-12-28').sessions).toBe(0)
  })

  it('splits intervals by date key in a non-UTC zone', () => {
    const slices = splitIntervalByDay(
      Date.parse('2026-12-28T20:00:00Z'),
      Date.parse('2026-12-28T21:00:00Z'),
      'Asia/Tehran',
    )
    expect(slices).toHaveLength(2)
    expect(slices[0]).toMatchObject({ dateKey: '2026-12-28' })
    expect(slices[1]).toMatchObject({ dateKey: '2026-12-29' })
    const first = slices[0]
    const second = slices[1]
    if (!first || !second) throw new Error('expected two day slices')
    expect(first.to - first.from).toBe(30 * MIN)
    expect(second.to - second.from).toBe(30 * MIN)
  })

  it('moves focus into a short break and schedules a long break after four sessions', () => {
    let state = runningFocus()
    const events = []
    let at = T0
    for (let i = 0; i < 4; i += 1) {
      const result = tickFocus(state, at + 25 * MIN, 'UTC')
      expect(result.changed).toBe(true)
      events.push(...result.events)
      state = result.state
      if (i < 3) {
        expect(state.timer.phase).toBe('short')
        expect(state.timer.status).toBe('idle')
        expect(state.timer.remainingMs).toBe(5 * MIN)
        state = startTimer(state, at + 25 * MIN, 'tab-a')
        const breakDone = tickFocus(state, at + 30 * MIN, 'UTC')
        events.push(...breakDone.events)
        expect(breakDone.state.timer.phase).toBe('focus')
        expect(breakDone.state.timer.status).toBe('idle')
        at += 30 * MIN
        state = startTimer(breakDone.state, at, 'tab-a')
      } else {
        expect(state.timer.phase).toBe('long')
        expect(state.timer.remainingMs).toBe(15 * MIN)
        expect(state.timer.cycleCount).toBe(0)
      }
    }
    expect(events.map((event) => event.next)).toEqual([
      'short',
      'focus',
      'short',
      'focus',
      'short',
      'focus',
      'long',
    ])
    expect(day(state, '2026-12-28').sessions).toBe(4)
    expect(day(state, '2026-12-28').focusSeconds).toBe(4 * 25 * 60)
  })

  it('auto-starts the next break and focus session when enabled', () => {
    let state = runningFocus({ autoStartBreaks: true, autoStartFocus: true })
    const focusDone = tickFocus(state, T0 + 25 * MIN + 1000, 'UTC')
    state = focusDone.state
    expect(focusDone.events[0]).toMatchObject({ autoStarted: true, next: 'short' })
    if (!focusDone.events[0]) throw new Error('expected a completion event')
    expect(state.timer.status).toBe('running')
    expect(state.timer.phase).toBe('short')
    expect(state.timer.endsAt).toBe(T0 + 30 * MIN)
    expect(state.timer.remainingMs).toBe(5 * MIN)

    const breakDone = tickFocus(state, T0 + 30 * MIN, 'UTC')
    state = breakDone.state
    expect(state.timer.status).toBe('running')
    expect(state.timer.phase).toBe('focus')
    expect(state.timer.endsAt).toBe(T0 + 55 * MIN)
    expect(day(state, '2026-12-28').sessions).toBe(1)
  })

  it('does not fabricate sessions after a long sleep', () => {
    const started = runningFocus({ autoStartBreaks: true, autoStartFocus: true })
    const woke = tickFocus(started, T0 + 10 * 60 * MIN, 'UTC')
    expect(woke.state.timer.status).toBe('idle')
    expect(woke.state.timer.phase).toBe('short')
    expect(woke.state.timer.remainingMs).toBe(5 * MIN)
    expect(day(woke.state, '2026-12-28').sessions).toBe(1)
    expect(day(woke.state, '2026-12-28').focusSeconds).toBe(25 * 60)
    expect(woke.events).toHaveLength(1)
    expect(woke.events[0]?.autoStarted).toBe(false)
  })

  it('still auto-starts when the page wakes inside the next session window', () => {
    const started = runningFocus({ autoStartBreaks: true })
    const woke = tickFocus(started, T0 + 27 * MIN, 'UTC')
    expect(woke.state.timer.status).toBe('running')
    expect(woke.state.timer.phase).toBe('short')
    expect(woke.state.timer.endsAt).toBe(T0 + 30 * MIN)
    expect(timerRemainingMs(woke.state.timer, T0 + 27 * MIN)).toBe(3 * MIN)
  })

  it('skip and manual phase switching do not complete a session', () => {
    const started = runningFocus()
    const skipped = skipPhase(started, T0 + 5 * MIN, 'UTC')
    expect(skipped.timer.phase).toBe('short')
    expect(skipped.timer.status).toBe('idle')
    expect(skipped.timer.cycleCount).toBe(0)
    expect(day(skipped, '2026-12-28').sessions).toBe(0)
    expect(day(skipped, '2026-12-28').focusSeconds).toBe(300)

    const switched = switchPhase(skipped, 'long', T0 + 6 * MIN, 'UTC')
    expect(switched.timer.phase).toBe('long')
    expect(switched.timer.remainingMs).toBe(15 * MIN)
    expect(switched.timer.taskId).toBeNull()
  })

  it('credits completed focus sessions and accumulated time to the selected task', () => {
    let state = setSelectedTask(defaultFocusState(), 'todo-1', 'Write the report')
    state = startTimer(state, T0, 'tab-a')
    const paused = pauseTimer(state, T0 + 10 * MIN, 'UTC')
    const resumed = startTimer(paused, T0 + 12 * MIN, 'tab-a')
    const done = tickFocus(resumed, T0 + 27 * MIN, 'UTC').state
    expect(done.stats.tasks['todo-1']).toEqual({
      focusSeconds: 25 * 60,
      sessions: 1,
      label: 'Write the report',
    })

    const focusAgain = switchPhase(done, 'focus', T0 + 27 * MIN, 'UTC')
    const relabeled = setSelectedTask(focusAgain, 'todo-2', 'Second task')
    expect(relabeled.timer.taskId).toBe('todo-2')
    const blocked = setSelectedTask(startTimer(relabeled, T0 + 28 * MIN, 'tab-a'), 'todo-3', 'Nope')
    expect(blocked.timer.taskId).toBe('todo-2')
  })

  it('keeps the running session snapshot when preferences change, then syncs idle duration', () => {
    const started = runningFocus()
    const running = updatePrefs(started, { focusMinutes: 50 })
    expect(running.timer.durationMs).toBe(25 * MIN)
    expect(running.timer.endsAt).toBe(T0 + 25 * MIN)
    const paused = updatePrefs(pauseTimer(running, T0 + MIN, 'UTC'), { focusMinutes: 50 })
    expect(paused.timer.durationMs).toBe(25 * MIN)
    expect(paused.timer.remainingMs).toBe(24 * MIN)
    const reset = resetTimer(paused, T0 + 2 * MIN, 'UTC')
    expect(reset.timer.remainingMs).toBe(50 * MIN)
    const idle = updatePrefs(defaultFocusState(), { focusMinutes: 50 })
    expect(idle.timer.remainingMs).toBe(50 * MIN)
    const skipped = skipPhase(paused, T0 + 2 * MIN, 'UTC')
    expect(skipped.timer.phase).toBe('short')
    expect(skipped.timer.remainingMs).toBe(5 * MIN)
  })

  it('computes remaining time and progress safely at boundaries', () => {
    const running = runningFocus()
    expect(timerRemainingMs(running.timer, T0 + 5 * MIN)).toBe(20 * MIN)
    expect(timerRemainingMs(running.timer, T0 + 99 * MIN)).toBe(0)
    expect(timerProgress(running.timer, T0 + 5 * MIN)).toBeCloseTo(0.2)
    expect(timerProgress(running.timer, T0 + 99 * MIN)).toBe(1)
    const weird = { ...running.timer, durationMs: 0 }
    expect(timerProgress(weird, T0)).toBe(0)
  })

  it('tracks a single driver tab without advancing non-driver heartbeats', () => {
    const started = runningFocus()
    const claimed = setDriver(started, 'tab-b', T0 + MIN)
    expect(claimed.timer.driver).toBe('tab-b')
    expect(claimed.timer.driverSeenAt).toBe(T0 + MIN)
    const idle = defaultFocusState()
    expect(setDriver(idle, 'tab-b', T0)).toBe(idle)
  })

  it('normalizes junk timer state and repairs missing endsAt', () => {
    const junk = normalizeFocusState({
      prefs: { focusMinutes: 999, shortBreakMinutes: -4, dailyGoalMinutes: 'x' },
      timer: { phase: 'long', status: 'running', endsAt: 'soon', remainingMs: 999999999 },
      stats: {
        days: {
          'not-a-date': { focusSeconds: 5 },
          '2026-12-28': { focusSeconds: 120, sessions: 2 },
        },
      },
      sound: { active: { nope: { volume: 2 } }, favorites: ['rain', 'rain', 'bad'] },
    })
    expect(junk.prefs.focusMinutes).toBe(120)
    expect(junk.prefs.shortBreakMinutes).toBe(1)
    expect(junk.prefs.dailyGoalMinutes).toBe(100)
    expect(junk.timer.status).toBe('paused')
    expect(junk.timer.phase).toBe('long')
    expect(junk.timer.durationMs).toBe(15 * MIN)
    expect(junk.timer.remainingMs).toBe(15 * MIN)
    expect(Object.keys(junk.stats.days)).toEqual(['2026-12-28'])
    expect(junk.sound.favorites).toEqual(['rain'])
    expect(junk.sound.active).toEqual({})
  })
})
