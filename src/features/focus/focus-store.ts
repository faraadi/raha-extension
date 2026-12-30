import { cleanText } from '@/lib/text'
import { parseDateKey } from '@/lib/time'
import { uid } from '@/lib/url'
import { isSoundId, SOUND_IDS, type SoundId } from './sound-catalog'

export const FOCUS_KEY = 'raha.focus'

export const FOCUS_PHASES = ['focus', 'short', 'long'] as const
export type FocusPhase = (typeof FOCUS_PHASES)[number]

export const FOCUS_STATUSES = ['idle', 'running', 'paused'] as const
export type FocusStatus = (typeof FOCUS_STATUSES)[number]

export const FOCUS_LIMITS = {
  focusMinutes: { min: 1, max: 120, fallback: 25 },
  shortBreakMinutes: { min: 1, max: 60, fallback: 5 },
  longBreakMinutes: { min: 1, max: 120, fallback: 15 },
  longBreakEvery: { min: 2, max: 10, fallback: 4 },
  dailyGoalMinutes: { min: 10, max: 720, fallback: 100 },
} as const

export const FOCUS_PREFERENCES = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakEvery: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  notifications: false,
  notificationSound: true,
  dailyGoalMinutes: 100,
} as const

export interface FocusPrefs {
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  longBreakEvery: number
  autoStartBreaks: boolean
  autoStartFocus: boolean
  notifications: boolean
  notificationSound: boolean
  dailyGoalMinutes: number
}

export interface FocusTimer {
  phase: FocusPhase
  status: FocusStatus
  endsAt: number | null
  remainingMs: number
  durationMs: number
  runStartedAt: number | null
  cycleCount: number
  taskId: string | null
  taskLabel: string | null
  driver: string | null
  driverSeenAt: number
}

export interface DayFocus {
  focusSeconds: number
  sessions: number
}

export interface TaskFocus {
  focusSeconds: number
  sessions: number
  label: string
}

export interface FocusStats {
  days: Record<string, DayFocus>
  tasks: Record<string, TaskFocus>
}

export interface ActiveSound {
  volume: number
  muted: boolean
  enabled: boolean
}

export interface SoundMixItem {
  soundId: SoundId
  volume: number
  muted: boolean
}

export interface CustomMix {
  id: string
  name: string
  sounds: SoundMixItem[]
}

export interface FocusSoundState {
  masterVolume: number
  active: Partial<Record<SoundId, ActiveSound>>
  favorites: SoundId[]
  mixes: CustomMix[]
}

export interface FocusState {
  version: 1
  prefs: FocusPrefs
  timer: FocusTimer
  stats: FocusStats
  sound: FocusSoundState
}

export const MAX_FOCUS_DAYS = 400
export const MAX_TASK_FOCUS = 300
export const MAX_CUSTOM_MIXES = 20
export const MAX_MIX_SOUNDS = 8
export const MAX_MIX_NAME_LENGTH = 40
export const DEFAULT_SOUND_VOLUME = 0.6
export const DEFAULT_MASTER_VOLUME = 0.8

const MAX_DAY_SECONDS = 172_800
const MAX_TASK_SECONDS = 100_000_000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.min(max, Math.max(min, Math.round(numeric)))
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.min(max, Math.max(min, numeric))
}

export function cleanTaskId(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim().slice(0, 80)
  return trimmed || null
}

export function normalizePrefs(raw: unknown): FocusPrefs {
  const source = isRecord(raw) ? raw : {}
  const limits = FOCUS_LIMITS
  return {
    focusMinutes: clampInt(
      source.focusMinutes,
      limits.focusMinutes.min,
      limits.focusMinutes.max,
      limits.focusMinutes.fallback,
    ),
    shortBreakMinutes: clampInt(
      source.shortBreakMinutes,
      limits.shortBreakMinutes.min,
      limits.shortBreakMinutes.max,
      limits.shortBreakMinutes.fallback,
    ),
    longBreakMinutes: clampInt(
      source.longBreakMinutes,
      limits.longBreakMinutes.min,
      limits.longBreakMinutes.max,
      limits.longBreakMinutes.fallback,
    ),
    longBreakEvery: clampInt(
      source.longBreakEvery,
      limits.longBreakEvery.min,
      limits.longBreakEvery.max,
      limits.longBreakEvery.fallback,
    ),
    autoStartBreaks: source.autoStartBreaks === true,
    autoStartFocus: source.autoStartFocus === true,
    notifications: source.notifications === true,
    notificationSound: source.notificationSound !== false,
    dailyGoalMinutes: clampInt(
      source.dailyGoalMinutes,
      limits.dailyGoalMinutes.min,
      limits.dailyGoalMinutes.max,
      limits.dailyGoalMinutes.fallback,
    ),
  }
}

export function phaseDurationMs(phase: FocusPhase, prefs: FocusPrefs): number {
  const minutes =
    phase === 'focus'
      ? prefs.focusMinutes
      : phase === 'short'
        ? prefs.shortBreakMinutes
        : prefs.longBreakMinutes
  return minutes * 60_000
}

function normalizeDays(raw: unknown): Record<string, DayFocus> {
  if (!isRecord(raw)) return {}
  const entries: Array<[string, DayFocus]> = []
  for (const [key, value] of Object.entries(raw)) {
    if (!parseDateKey(key) || !isRecord(value)) continue
    const focusSeconds = clampNumber(value.focusSeconds, 0, MAX_DAY_SECONDS, 0)
    const sessions = clampInt(value.sessions, 0, 500, 0)
    if (focusSeconds <= 0 && sessions <= 0) continue
    entries.push([key, { focusSeconds, sessions }])
  }
  entries.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))
  const days: Record<string, DayFocus> = {}
  for (const [key, value] of entries.slice(0, MAX_FOCUS_DAYS)) days[key] = value
  return days
}

function normalizeTasks(raw: unknown): Record<string, TaskFocus> {
  if (!isRecord(raw)) return {}
  const tasks: Record<string, TaskFocus> = {}
  let count = 0
  for (const [rawId, value] of Object.entries(raw)) {
    if (count >= MAX_TASK_FOCUS) break
    const id = cleanTaskId(rawId)
    if (!id || !isRecord(value)) continue
    const focusSeconds = clampNumber(value.focusSeconds, 0, MAX_TASK_SECONDS, 0)
    const sessions = clampInt(value.sessions, 0, 100_000, 0)
    if (focusSeconds <= 0 && sessions <= 0) continue
    tasks[id] = {
      focusSeconds,
      sessions,
      label: cleanText(value.label, 120),
    }
    count += 1
  }
  return tasks
}

export function normalizeActiveSound(raw: unknown): ActiveSound | null {
  if (!isRecord(raw)) return null
  return {
    volume: clampNumber(raw.volume, 0, 1, DEFAULT_SOUND_VOLUME),
    muted: raw.muted === true,
    enabled: raw.enabled !== false,
  }
}

export function normalizeSoundState(raw: unknown): FocusSoundState {
  const source = isRecord(raw) ? raw : {}
  const active: Partial<Record<SoundId, ActiveSound>> = {}
  if (isRecord(source.active)) {
    for (const [id, value] of Object.entries(source.active)) {
      if (!isSoundId(id)) continue
      const entry = normalizeActiveSound(value)
      if (entry) active[id] = entry
    }
  }

  const favorites: SoundId[] = []
  if (Array.isArray(source.favorites)) {
    for (const value of source.favorites) {
      if (isSoundId(value) && !favorites.includes(value)) favorites.push(value)
    }
  }

  const mixes: CustomMix[] = []
  const seenMixIds = new Set<string>()
  if (Array.isArray(source.mixes)) {
    for (const entry of source.mixes) {
      if (mixes.length >= MAX_CUSTOM_MIXES) break
      if (!isRecord(entry)) continue
      const name = cleanText(entry.name, MAX_MIX_NAME_LENGTH)
      if (!name || !Array.isArray(entry.sounds)) continue
      const sounds: SoundMixItem[] = []
      const seenSounds = new Set<SoundId>()
      for (const item of entry.sounds) {
        if (sounds.length >= MAX_MIX_SOUNDS) break
        if (!isRecord(item) || !isSoundId(item.soundId) || seenSounds.has(item.soundId)) continue
        seenSounds.add(item.soundId)
        sounds.push({
          soundId: item.soundId,
          volume: clampNumber(item.volume, 0, 1, DEFAULT_SOUND_VOLUME),
          muted: item.muted === true,
        })
      }
      if (sounds.length === 0) continue
      let id = typeof entry.id === 'string' ? entry.id.trim().slice(0, 80) : ''
      if (!id || id.startsWith('builtin:') || seenMixIds.has(id)) id = uid('mix_')
      seenMixIds.add(id)
      mixes.push({ id, name, sounds })
    }
  }

  return {
    masterVolume: clampNumber(source.masterVolume, 0, 1, DEFAULT_MASTER_VOLUME),
    active,
    favorites,
    mixes,
  }
}

export function defaultFocusState(): FocusState {
  const prefs: FocusPrefs = { ...FOCUS_PREFERENCES }
  const durationMs = phaseDurationMs('focus', prefs)
  return {
    version: 1,
    prefs,
    timer: {
      phase: 'focus',
      status: 'idle',
      endsAt: null,
      remainingMs: durationMs,
      durationMs,
      runStartedAt: null,
      cycleCount: 0,
      taskId: null,
      taskLabel: null,
      driver: null,
      driverSeenAt: 0,
    },
    stats: { days: {}, tasks: {} },
    sound: {
      masterVolume: DEFAULT_MASTER_VOLUME,
      active: {},
      favorites: [],
      mixes: [],
    },
  }
}

export function normalizeFocusState(raw: unknown): FocusState {
  if (!isRecord(raw)) return defaultFocusState()
  const prefs = normalizePrefs(raw.prefs)
  const rawTimer = isRecord(raw.timer) ? raw.timer : {}
  const phase: FocusPhase =
    typeof rawTimer.phase === 'string' &&
    (FOCUS_PHASES as readonly string[]).includes(rawTimer.phase)
      ? (rawTimer.phase as FocusPhase)
      : 'focus'
  let status: FocusStatus =
    typeof rawTimer.status === 'string' &&
    (FOCUS_STATUSES as readonly string[]).includes(rawTimer.status)
      ? (rawTimer.status as FocusStatus)
      : 'idle'

  const defaultDuration = phaseDurationMs(phase, prefs)
  let durationMs = clampNumber(
    rawTimer.durationMs,
    60_000,
    FOCUS_LIMITS.longBreakMinutes.max * 60_000,
    defaultDuration,
  )
  let remainingMs = clampNumber(rawTimer.remainingMs, 0, durationMs, durationMs)
  const rawEndsAt = rawTimer.endsAt
  const endsAt =
    status === 'running' && typeof rawEndsAt === 'number' && Number.isFinite(rawEndsAt)
      ? rawEndsAt
      : null
  if (status === 'running' && endsAt === null) {
    status = 'paused'
  }
  if (status === 'idle') {
    durationMs = defaultDuration
    remainingMs = durationMs
  }

  const rawRunStartedAt = rawTimer.runStartedAt
  const runStartedAt =
    status === 'running' &&
    phase === 'focus' &&
    typeof rawRunStartedAt === 'number' &&
    Number.isFinite(rawRunStartedAt)
      ? rawRunStartedAt
      : null

  const statsRaw = isRecord(raw.stats) ? raw.stats : {}
  const timer: FocusTimer = {
    phase,
    status,
    endsAt,
    remainingMs,
    durationMs,
    runStartedAt,
    cycleCount: clampInt(rawTimer.cycleCount, 0, prefs.longBreakEvery - 1, 0),
    taskId: cleanTaskId(rawTimer.taskId),
    taskLabel:
      typeof rawTimer.taskLabel === 'string' ? cleanText(rawTimer.taskLabel, 120) || null : null,
    driver:
      status !== 'idle' && typeof rawTimer.driver === 'string'
        ? cleanTaskId(rawTimer.driver)
        : null,
    driverSeenAt:
      status !== 'idle' &&
      typeof rawTimer.driverSeenAt === 'number' &&
      Number.isFinite(rawTimer.driverSeenAt)
        ? Math.max(0, rawTimer.driverSeenAt)
        : 0,
  }

  return {
    version: 1,
    prefs,
    timer,
    stats: {
      days: normalizeDays(statsRaw.days),
      tasks: normalizeTasks(statsRaw.tasks),
    },
    sound: normalizeSoundState(raw.sound),
  }
}

export function enabledSoundIds(active: Partial<Record<SoundId, ActiveSound>>): SoundId[] {
  const ids: SoundId[] = []
  for (const id of SOUND_IDS) {
    const entry = active[id]
    if (entry?.enabled) ids.push(id)
  }
  return ids
}

export function playingSoundIds(active: Partial<Record<SoundId, ActiveSound>>): SoundId[] {
  const ids: SoundId[] = []
  for (const id of SOUND_IDS) {
    const entry = active[id]
    if (entry?.enabled && !entry.muted && entry.volume > 0) ids.push(id)
  }
  return ids
}

export function applyMixToActive(
  items: ReadonlyArray<{ soundId: SoundId; volume: number; muted?: boolean }>,
): Partial<Record<SoundId, ActiveSound>> {
  const active: Partial<Record<SoundId, ActiveSound>> = {}
  for (const item of items) {
    if (!isSoundId(item.soundId) || active[item.soundId]) continue
    active[item.soundId] = {
      volume: clampNumber(item.volume, 0, 1, DEFAULT_SOUND_VOLUME),
      muted: item.muted === true,
      enabled: true,
    }
  }
  return active
}

export function activeToMixItems(active: Partial<Record<SoundId, ActiveSound>>): SoundMixItem[] {
  const items: SoundMixItem[] = []
  for (const [id, entry] of Object.entries(active)) {
    if (!entry?.enabled || !isSoundId(id)) continue
    items.push({ soundId: id, volume: entry.volume, muted: entry.muted })
    if (items.length >= MAX_MIX_SOUNDS) break
  }
  return items
}

export function createCustomMix(
  existing: readonly CustomMix[],
  rawName: string,
  active: Partial<Record<SoundId, ActiveSound>>,
): CustomMix | null {
  if (existing.length >= MAX_CUSTOM_MIXES) return null
  const name = cleanText(rawName, MAX_MIX_NAME_LENGTH)
  const sounds = activeToMixItems(active)
  if (!name || sounds.length === 0) return null
  return { id: uid('mix_'), name, sounds }
}

export function soundMixToActive(
  mix: CustomMix | { sounds: ReadonlyArray<{ soundId: SoundId; volume: number; muted?: boolean }> },
) {
  return applyMixToActive(mix.sounds)
}
