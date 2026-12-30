import { zonedParts } from '@/lib/time'
import {
  cleanTaskId,
  type DayFocus,
  type FocusPhase,
  type FocusPrefs,
  type FocusState,
  type FocusStats,
  type FocusTimer,
  MAX_FOCUS_DAYS,
  normalizePrefs,
  phaseDurationMs,
  type TaskFocus,
} from './focus-store'

export interface PhaseCompleteEvent {
  kind: 'phaseComplete'
  completed: FocusPhase
  next: FocusPhase
  at: number
  autoStarted: boolean
}

export interface FocusTickResult {
  state: FocusState
  events: PhaseCompleteEvent[]
  changed: boolean
}

function dateKeyAt(ms: number, tz: string): string {
  return zonedParts(new Date(ms), tz).dateKey
}

export interface DaySlice {
  dateKey: string
  from: number
  to: number
}

export function splitIntervalByDay(from: number, to: number, tz: string): DaySlice[] {
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return []
  const slices: DaySlice[] = []
  let cursor = from
  let guard = 0
  while (cursor < to && guard < 16) {
    guard += 1
    const key = dateKeyAt(cursor, tz)
    if (dateKeyAt(to - 1, tz) === key) {
      slices.push({ dateKey: key, from: cursor, to })
      break
    }
    let lo = cursor
    let hi = to - 1
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2)
      if (dateKeyAt(mid, tz) === key) lo = mid
      else hi = mid - 1
    }
    slices.push({ dateKey: key, from: cursor, to: lo + 1 })
    cursor = lo + 1
  }
  return slices
}

function pruneDays(days: Record<string, DayFocus>): Record<string, DayFocus> {
  const keys = Object.keys(days)
  if (keys.length <= MAX_FOCUS_DAYS) return days
  keys.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
  const next: Record<string, DayFocus> = {}
  for (const key of keys.slice(0, MAX_FOCUS_DAYS)) {
    const value = days[key]
    if (value) next[key] = value
  }
  return next
}

export function creditStats(
  stats: FocusStats,
  from: number,
  to: number,
  tz: string,
  taskId: string | null,
  taskLabel: string | null,
  completedSession: boolean,
): FocusStats {
  const slices = splitIntervalByDay(from, to, tz)
  if (slices.length === 0 && !completedSession) return stats
  const days: Record<string, DayFocus> = { ...stats.days }
  let sessionKey: string | null = null
  for (const slice of slices) {
    const seconds = (slice.to - slice.from) / 1000
    const previous = days[slice.dateKey] ?? { focusSeconds: 0, sessions: 0 }
    days[slice.dateKey] = {
      focusSeconds: previous.focusSeconds + seconds,
      sessions: previous.sessions,
    }
    sessionKey = slice.dateKey
  }
  if (completedSession) {
    const key = sessionKey ?? dateKeyAt(to, tz)
    const previous = days[key] ?? { focusSeconds: 0, sessions: 0 }
    days[key] = { ...previous, sessions: previous.sessions + 1 }
  }

  let tasks = stats.tasks
  if (taskId && slices.length > 0) {
    const seconds = (to - from) / 1000
    const previous: TaskFocus | undefined = tasks[taskId]
    const existingLabel = previous?.label ?? ''
    const label = taskLabel || existingLabel
    tasks = {
      ...tasks,
      [taskId]: {
        focusSeconds: (previous?.focusSeconds ?? 0) + seconds,
        sessions: (previous?.sessions ?? 0) + (completedSession ? 1 : 0),
        label,
      },
    }
  } else if (taskId && completedSession) {
    const previous: TaskFocus | undefined = tasks[taskId]
    tasks = {
      ...tasks,
      [taskId]: {
        focusSeconds: previous?.focusSeconds ?? 0,
        sessions: (previous?.sessions ?? 0) + 1,
        label: taskLabel || previous?.label || '',
      },
    }
  }

  return { days: pruneDays(days), tasks }
}

function creditRunningFocus(state: FocusState, now: number, tz: string): FocusState {
  const { timer } = state
  if (timer.phase !== 'focus' || timer.status !== 'running') return state
  if (timer.runStartedAt === null || timer.endsAt === null) return state
  const end = Math.min(now, timer.endsAt)
  if (end <= timer.runStartedAt) return state
  const stats = creditStats(
    state.stats,
    timer.runStartedAt,
    end,
    tz,
    timer.taskId,
    timer.taskLabel,
    false,
  )
  return { ...state, stats }
}

export function timerRemainingMs(timer: FocusTimer, now: number): number {
  if (timer.status === 'running' && timer.endsAt !== null) {
    return Math.max(0, timer.endsAt - now)
  }
  return Math.max(0, timer.remainingMs)
}

export function timerProgress(timer: FocusTimer, now: number): number {
  if (timer.durationMs <= 0) return 0
  const remaining = timerRemainingMs(timer, now)
  return Math.min(1, Math.max(0, 1 - remaining / timer.durationMs))
}

export function nextPhaseFor(
  phase: FocusPhase,
  cycleCount: number,
  prefs: FocusPrefs,
): { phase: FocusPhase; cycleCount: number } {
  if (phase === 'focus') {
    const wouldBe = cycleCount + 1
    if (wouldBe >= prefs.longBreakEvery) return { phase: 'long', cycleCount: 0 }
    return { phase: 'short', cycleCount: wouldBe }
  }
  return { phase: 'focus', cycleCount }
}

function idleTimer(
  phase: FocusPhase,
  prefs: FocusPrefs,
  cycleCount: number,
  taskId: string | null,
  taskLabel: string | null,
): FocusTimer {
  const durationMs = phaseDurationMs(phase, prefs)
  return {
    phase,
    status: 'idle',
    endsAt: null,
    remainingMs: durationMs,
    durationMs,
    runStartedAt: null,
    cycleCount,
    taskId,
    taskLabel,
    driver: null,
    driverSeenAt: 0,
  }
}

export function setDriver(state: FocusState, driver: string, now: number): FocusState {
  if (state.timer.status !== 'running') return state
  return {
    ...state,
    timer: { ...state.timer, driver, driverSeenAt: now },
  }
}

export function clearDriver(state: FocusState): FocusState {
  if (state.timer.driver === null && state.timer.driverSeenAt === 0) return state
  return {
    ...state,
    timer: { ...state.timer, driver: null, driverSeenAt: 0 },
  }
}

export function startTimer(
  state: FocusState,
  now: number,
  driver: string | null = null,
): FocusState {
  if (state.timer.status === 'running') return state
  const { timer, prefs } = state
  let remainingMs = timer.remainingMs
  let durationMs = timer.durationMs
  if (timer.status === 'idle') {
    durationMs = phaseDurationMs(timer.phase, prefs)
    remainingMs = durationMs
  } else if (remainingMs <= 0) {
    remainingMs = durationMs
  }
  return {
    ...state,
    timer: {
      ...timer,
      status: 'running',
      durationMs,
      remainingMs,
      endsAt: now + remainingMs,
      runStartedAt: timer.phase === 'focus' ? now : null,
      driver,
      driverSeenAt: now,
    },
  }
}

export function pauseTimer(state: FocusState, now: number, tz: string): FocusState {
  if (state.timer.status !== 'running' || state.timer.endsAt === null) return state
  const credited = creditRunningFocus(state, now, tz)
  const remainingMs = Math.max(0, state.timer.endsAt - now)
  return {
    ...credited,
    timer: {
      ...credited.timer,
      status: 'paused',
      endsAt: null,
      remainingMs,
      runStartedAt: null,
      driver: null,
      driverSeenAt: 0,
    },
  }
}

export function resetTimer(state: FocusState, now: number, tz: string): FocusState {
  const credited = creditRunningFocus(state, now, tz)
  const { timer, prefs } = credited
  const durationMs = phaseDurationMs(timer.phase, prefs)
  return {
    ...credited,
    timer: {
      ...timer,
      status: 'idle',
      endsAt: null,
      remainingMs: durationMs,
      durationMs,
      runStartedAt: null,
      driver: null,
      driverSeenAt: 0,
    },
  }
}

export function switchPhase(
  state: FocusState,
  phase: FocusPhase,
  now: number,
  tz: string,
): FocusState {
  const credited = creditRunningFocus(state, now, tz)
  if (credited.timer.phase === phase && credited.timer.status === 'idle') return credited
  return {
    ...credited,
    timer: idleTimer(
      phase,
      credited.prefs,
      credited.timer.cycleCount,
      credited.timer.taskId,
      credited.timer.taskLabel,
    ),
  }
}

export function skipPhase(state: FocusState, now: number, tz: string): FocusState {
  const credited = creditRunningFocus(state, now, tz)
  const { timer, prefs } = credited
  const next = nextPhaseFor(timer.phase, timer.cycleCount, prefs)
  const nextCycle = timer.phase === 'focus' ? timer.cycleCount : next.cycleCount
  return {
    ...credited,
    timer: idleTimer(next.phase, prefs, nextCycle, timer.taskId, timer.taskLabel),
  }
}

export function updatePrefs(state: FocusState, patch: Partial<FocusPrefs>): FocusState {
  const prefs = normalizePrefs({ ...state.prefs, ...patch })
  const { timer } = state
  const cycleCount = Math.min(timer.cycleCount, prefs.longBreakEvery - 1)
  if (timer.status === 'idle') {
    const durationMs = phaseDurationMs(timer.phase, prefs)
    return {
      ...state,
      prefs,
      timer: {
        ...timer,
        durationMs,
        remainingMs: durationMs,
        cycleCount,
      },
    }
  }
  return {
    ...state,
    prefs,
    timer: { ...timer, cycleCount },
  }
}

export function setSelectedTask(
  state: FocusState,
  taskId: string | null,
  taskLabel: string | null,
): FocusState {
  const { timer } = state
  if (timer.phase === 'focus' && timer.status !== 'idle') return state
  const cleanId = cleanTaskId(taskId)
  const cleanLabel = cleanId && taskLabel ? taskLabel.trim().slice(0, 120) || null : null
  if (cleanId === timer.taskId && cleanLabel === timer.taskLabel) return state
  return {
    ...state,
    timer: { ...timer, taskId: cleanId, taskLabel: cleanId ? cleanLabel : null },
  }
}

export function tickFocus(state: FocusState, now: number, tz: string): FocusTickResult {
  const { timer, prefs } = state
  if (timer.status !== 'running' || timer.endsAt === null) {
    return { state, events: [], changed: false }
  }
  if (now < timer.endsAt) {
    return { state, events: [], changed: false }
  }

  const at = timer.endsAt
  let stats = state.stats
  let nextCycle = timer.cycleCount
  let nextPhase: FocusPhase

  if (timer.phase === 'focus') {
    const runStart = timer.runStartedAt ?? at
    stats = creditStats(stats, runStart, at, tz, timer.taskId, timer.taskLabel, true)
    const next = nextPhaseFor('focus', timer.cycleCount, prefs)
    nextPhase = next.phase
    nextCycle = next.cycleCount
  } else {
    nextPhase = 'focus'
  }

  const nextDuration = phaseDurationMs(nextPhase, prefs)
  const wantsAutoStart = nextPhase === 'focus' ? prefs.autoStartFocus : prefs.autoStartBreaks
  const canAutoStart = wantsAutoStart && now - at < nextDuration
  const events: PhaseCompleteEvent[] = [
    {
      kind: 'phaseComplete',
      completed: timer.phase,
      next: nextPhase,
      at,
      autoStarted: canAutoStart,
    },
  ]

  let nextTimer: FocusTimer
  if (canAutoStart) {
    nextTimer = {
      phase: nextPhase,
      status: 'running',
      endsAt: at + nextDuration,
      remainingMs: nextDuration,
      durationMs: nextDuration,
      runStartedAt: nextPhase === 'focus' ? at : null,
      cycleCount: nextCycle,
      taskId: timer.taskId,
      taskLabel: timer.taskLabel,
      driver: timer.driver,
      driverSeenAt: now,
    }
  } else {
    nextTimer = idleTimer(nextPhase, prefs, nextCycle, timer.taskId, timer.taskLabel)
  }

  return {
    state: { ...state, stats, timer: nextTimer },
    events,
    changed: true,
  }
}
