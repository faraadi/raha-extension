import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useI18n } from '@/lib/i18n'
import { showNotification } from '@/lib/notify'
import { useStorageSlice } from '@/lib/storage'
import { effectiveTimeZone } from '@/lib/time'
import { uid } from '@/lib/url'
import { getAudioEngine } from './audio-engine'
import { formatTimerClock } from './focus-logic'
import {
  FOCUS_KEY,
  type FocusPhase,
  type FocusPrefs,
  type FocusSoundState,
  type FocusState,
  normalizeFocusState,
} from './focus-store'
import {
  updatePrefs as applyPrefs,
  type PhaseCompleteEvent,
  pauseTimer,
  resetTimer,
  setDriver,
  setSelectedTask,
  skipPhase,
  startTimer,
  switchPhase,
  tickFocus,
  timerProgress,
  timerRemainingMs,
} from './timer-engine'

export interface FocusContextValue {
  state: FocusState
  ready: boolean
  now: number
  remainingMs: number
  progress: number
  start: () => void
  pause: () => void
  reset: () => void
  skip: () => void
  switchPhase: (phase: FocusPhase) => void
  updatePrefs: (patch: Partial<FocusPrefs>) => void
  selectTask: (taskId: string | null, taskLabel: string | null) => void
  updateSound: (updater: (previous: FocusSoundState) => FocusSoundState) => FocusSoundState
  getSound: () => FocusSoundState
}

const FocusContext = createContext<FocusContextValue | null>(null)
const DRIVER_STALE_MS = 8000

export function FocusProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings()
  const { t, lang } = useI18n()
  const slice = useStorageSlice(FOCUS_KEY, normalizeFocusState)
  const setSliceValue = slice.setValue
  const focusRef = useRef<FocusState>(slice.value)
  focusRef.current = slice.value
  const readyRef = useRef(slice.ready)
  readyRef.current = slice.ready
  const sessionIdRef = useRef(uid('tab_'))
  const tz = effectiveTimeZone(settings.clock.timezone)
  const tzRef = useRef(tz)
  tzRef.current = tz
  const tRef = useRef(t)
  tRef.current = t
  const [now, setNow] = useState(() => Date.now())
  const claimedRef = useRef(false)
  const baseTitleRef = useRef(typeof document !== 'undefined' ? document.title : 'Raha')

  const applyFocus = useCallback(
    (updater: (previous: FocusState) => FocusState): FocusState => {
      const current = focusRef.current
      const next = updater(current)
      if (next === current) return current
      focusRef.current = next
      setSliceValue(next)
      return next
    },
    [setSliceValue],
  )

  const handleCompletion = useCallback((event: PhaseCompleteEvent) => {
    const prefs = focusRef.current.prefs
    const translateNow = tRef.current
    if (prefs.notifications) {
      if (event.completed === 'focus') {
        showNotification(
          translateNow('focus.notify.focusDone'),
          translateNow('focus.notify.focusDoneBody'),
        )
      } else {
        showNotification(
          translateNow('focus.notify.breakDone'),
          translateNow('focus.notify.breakDoneBody'),
        )
      }
    }
    if (prefs.notificationSound) {
      void getAudioEngine().playChime()
    }
  }, [])

  const processAt = useCallback(
    (at: number) => {
      const current = focusRef.current
      const timer = current.timer
      if (timer.status !== 'running') {
        setNow(at)
        return
      }
      const driverId = sessionIdRef.current
      let base = current
      let claimed = false
      if (timer.driver !== driverId && at - timer.driverSeenAt > DRIVER_STALE_MS) {
        base = setDriver(current, driverId, at)
        claimed = true
      }
      if (base.timer.driver !== driverId) {
        setNow(at)
        return
      }
      const result = tickFocus(base, at, tzRef.current)
      if (result.changed) {
        let next = result.state
        if (next.timer.status === 'running') next = setDriver(next, driverId, at)
        applyFocus(() => next)
        for (const event of result.events) handleCompletion(event)
      } else if (
        !claimed &&
        base.timer.status === 'running' &&
        at - base.timer.driverSeenAt > DRIVER_STALE_MS
      ) {
        applyFocus(() => setDriver(base, driverId, at))
      }
      setNow(at)
    },
    [applyFocus, handleCompletion],
  )

  const claimDriver = useCallback(
    (at: number) => {
      const current = focusRef.current
      if (current.timer.status !== 'running') return
      applyFocus(() => setDriver(current, sessionIdRef.current, at))
    },
    [applyFocus],
  )

  const timerStatus = slice.value.timer.status
  const timerEndsAt = slice.value.timer.endsAt
  const ready = slice.ready

  useEffect(() => {
    if (!ready) return
    if (!claimedRef.current) {
      claimedRef.current = true
      claimDriver(Date.now())
    }
    processAt(Date.now())
  }, [ready, claimDriver, processAt])

  useEffect(() => {
    if (!ready || timerStatus !== 'running') return
    let cancelled = false
    let timeout: ReturnType<typeof setTimeout> | undefined
    const run = () => {
      if (cancelled) return
      const at = Date.now()
      processAt(at)
      const current = focusRef.current.timer
      let delay = 250
      if (current.status === 'running' && current.endsAt !== null) {
        const untilEnd = current.endsAt - at
        if (untilEnd > 0 && untilEnd < delay) delay = Math.max(20, untilEnd + 2)
      }
      timeout = setTimeout(run, delay)
    }
    run()
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      claimDriver(Date.now())
      run()
    }
    const onFocus = () => {
      claimDriver(Date.now())
      processAt(Date.now())
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      if (timeout !== undefined) clearTimeout(timeout)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [ready, timerStatus, timerEndsAt, claimDriver, processAt])

  const timer = slice.value.timer
  const remainingMs = timerRemainingMs(timer, now)
  const progress = timerProgress(timer, now)

  useEffect(() => {
    const base = baseTitleRef.current || 'Raha'
    if (timer.status === 'idle') {
      document.title = base
      return
    }
    const phaseLabel = t(`focus.phase.${timer.phase}`)
    const clock = formatTimerClock(remainingMs, lang)
    const pausedSuffix = timer.status === 'paused' ? ` (${t('focus.paused')})` : ''
    document.title = `${clock} · ${phaseLabel}${pausedSuffix} · ${base}`
  }, [remainingMs, timer.status, timer.phase, lang, t])

  useEffect(() => {
    return () => {
      document.title = baseTitleRef.current || 'Raha'
    }
  }, [])

  const start = useCallback(() => {
    getAudioEngine().unlock()
    const at = Date.now()
    setNow(at)
    applyFocus((previous) => startTimer(previous, at, sessionIdRef.current))
  }, [applyFocus])

  const pause = useCallback(() => {
    const at = Date.now()
    setNow(at)
    applyFocus((previous) => pauseTimer(previous, at, tzRef.current))
  }, [applyFocus])

  const reset = useCallback(() => {
    const at = Date.now()
    setNow(at)
    applyFocus((previous) => resetTimer(previous, at, tzRef.current))
  }, [applyFocus])

  const skip = useCallback(() => {
    const at = Date.now()
    setNow(at)
    applyFocus((previous) => skipPhase(previous, at, tzRef.current))
  }, [applyFocus])

  const switchTo = useCallback(
    (phase: FocusPhase) => {
      const at = Date.now()
      setNow(at)
      applyFocus((previous) => switchPhase(previous, phase, at, tzRef.current))
    },
    [applyFocus],
  )

  const updatePrefs = useCallback(
    (patch: Partial<FocusPrefs>) => {
      applyFocus((previous) => applyPrefs(previous, patch))
    },
    [applyFocus],
  )

  const selectTask = useCallback(
    (taskId: string | null, taskLabel: string | null) => {
      applyFocus((previous) => {
        if (!readyRef.current) return previous
        return setSelectedTask(previous, taskId, taskLabel)
      })
    },
    [applyFocus],
  )

  const updateSound = useCallback(
    (updater: (previous: FocusSoundState) => FocusSoundState): FocusSoundState => {
      const next = applyFocus((previous) => {
        const sound = updater(previous.sound)
        if (sound === previous.sound) return previous
        return { ...previous, sound }
      })
      return next.sound
    },
    [applyFocus],
  )

  const getSound = useCallback(() => focusRef.current.sound, [])

  const value = useMemo<FocusContextValue>(
    () => ({
      state: slice.value,
      ready,
      now,
      remainingMs,
      progress,
      start,
      pause,
      reset,
      skip,
      switchPhase: switchTo,
      updatePrefs,
      selectTask,
      updateSound,
      getSound,
    }),
    [
      slice.value,
      ready,
      now,
      remainingMs,
      progress,
      start,
      pause,
      reset,
      skip,
      switchTo,
      updatePrefs,
      selectTask,
      updateSound,
      getSound,
    ],
  )

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>
}

export function useFocus(): FocusContextValue {
  const value = useContext(FocusContext)
  if (!value) throw new Error('useFocus must be used inside FocusProvider')
  return value
}
