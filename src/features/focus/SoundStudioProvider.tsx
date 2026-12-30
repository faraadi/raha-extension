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
import { cleanText } from '@/lib/text'
import { uid } from '@/lib/url'
import { type AudioFailureReason, getAudioEngine } from './audio-engine'
import { useFocus } from './FocusProvider'
import {
  activeToMixItems,
  applyMixToActive,
  DEFAULT_SOUND_VOLUME,
  type FocusSoundState,
  MAX_CUSTOM_MIXES,
  MAX_MIX_NAME_LENGTH,
  playingSoundIds,
  type SoundMixItem,
} from './focus-store'
import { BUILT_IN_MIXES, type SoundId } from './sound-catalog'

export type SaveMixOutcome = 'saved' | 'invalid' | 'empty' | 'full'

export interface SoundStudioContextValue {
  playing: boolean
  error: AudioFailureReason | null
  supported: boolean
  play: () => void
  toggleSound: (id: SoundId) => void
  setSoundVolume: (id: SoundId, volume: number) => void
  toggleMute: (id: SoundId) => void
  removeSound: (id: SoundId) => void
  clearMix: () => void
  setMasterVolume: (volume: number) => void
  toggleFavorite: (id: SoundId) => void
  applyMix: (mixId: string) => boolean
  saveMix: (name: string) => SaveMixOutcome
  deleteMix: (mixId: string) => void
  stop: () => void
}

const SoundStudioContext = createContext<SoundStudioContextValue | null>(null)

export function SoundStudioProvider({ children }: { children: ReactNode }) {
  const focus = useFocus()
  const engine = useMemo(() => getAudioEngine(), [])
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState<AudioFailureReason | null>(null)
  const playingRef = useRef(false)
  const sequenceRef = useRef(0)
  const { updateSound, getSound, state } = focus

  useEffect(() => {
    return () => {
      sequenceRef.current += 1
      engine.dispose()
    }
  }, [engine])

  const stopPlayback = useCallback(() => {
    sequenceRef.current += 1
    playingRef.current = false
    setPlaying(false)
    setError(null)
    engine.pause()
  }, [engine])

  const startPlayback = useCallback(
    (nextSound: FocusSoundState) => {
      setError(null)
      if (!engine.isSupported()) {
        playingRef.current = false
        setPlaying(false)
        setError('unsupported')
        return
      }
      if (playingSoundIds(nextSound.active).length === 0) {
        stopPlayback()
        return
      }
      const sequence = sequenceRef.current + 1
      sequenceRef.current = sequence
      playingRef.current = true
      setPlaying(true)
      void engine.play(nextSound.active, nextSound.masterVolume).then((outcome) => {
        if (sequence !== sequenceRef.current) return
        if (!outcome.ok) {
          playingRef.current = false
          setPlaying(false)
          setError(outcome.reason ?? 'error')
        }
      })
    },
    [engine, stopPlayback],
  )

  const syncAfterChange = useCallback(
    (nextSound: FocusSoundState) => {
      if (!playingRef.current) return
      if (playingSoundIds(nextSound.active).length === 0) {
        stopPlayback()
        return
      }
      engine.update(nextSound.active, nextSound.masterVolume)
    },
    [engine, stopPlayback],
  )

  useEffect(() => {
    if (!playing) return
    if (playingSoundIds(state.sound.active).length === 0) {
      stopPlayback()
      return
    }
    engine.update(state.sound.active, state.sound.masterVolume)
  }, [state.sound, playing, engine, stopPlayback])

  const play = useCallback(() => {
    startPlayback(getSound())
  }, [getSound, startPlayback])

  const toggleSound = useCallback(
    (id: SoundId) => {
      const current = getSound()
      const entry = current.active[id]
      if (!entry?.enabled) {
        const next = updateSound((previous) => {
          const existing = previous.active[id]
          return {
            ...previous,
            active: {
              ...previous.active,
              [id]: {
                volume: existing?.volume ?? DEFAULT_SOUND_VOLUME,
                muted: false,
                enabled: true,
              },
            },
          }
        })
        if (playingRef.current) engine.update(next.active, next.masterVolume)
        else startPlayback(next)
        return
      }
      if (entry.muted) {
        const next = updateSound((previous) => {
          const existing = previous.active[id]
          if (!existing) return previous
          return {
            ...previous,
            active: { ...previous.active, [id]: { ...existing, muted: false } },
          }
        })
        if (playingRef.current) syncAfterChange(next)
        else startPlayback(next)
        return
      }
      if (!playingRef.current) {
        startPlayback(current)
        return
      }
      const next = updateSound((previous) => {
        const existing = previous.active[id]
        if (!existing) return previous
        return {
          ...previous,
          active: { ...previous.active, [id]: { ...existing, enabled: false } },
        }
      })
      syncAfterChange(next)
    },
    [engine, getSound, startPlayback, syncAfterChange, updateSound],
  )

  const setSoundVolume = useCallback(
    (id: SoundId, volume: number) => {
      const clamped = Math.min(1, Math.max(0, volume))
      const next = updateSound((previous) => {
        const existing = previous.active[id]
        return {
          ...previous,
          active: {
            ...previous.active,
            [id]: {
              volume: clamped,
              muted: existing?.muted ?? false,
              enabled: true,
            },
          },
        }
      })
      syncAfterChange(next)
    },
    [syncAfterChange, updateSound],
  )

  const toggleMute = useCallback(
    (id: SoundId) => {
      const next = updateSound((previous) => {
        const existing = previous.active[id]
        if (!existing) return previous
        return {
          ...previous,
          active: { ...previous.active, [id]: { ...existing, muted: !existing.muted } },
        }
      })
      syncAfterChange(next)
    },
    [syncAfterChange, updateSound],
  )

  const removeSound = useCallback(
    (id: SoundId) => {
      const next = updateSound((previous) => {
        if (!previous.active[id]) return previous
        const active = { ...previous.active }
        delete active[id]
        return { ...previous, active }
      })
      syncAfterChange(next)
    },
    [syncAfterChange, updateSound],
  )

  const clearMix = useCallback(() => {
    updateSound((previous) => ({ ...previous, active: {} }))
    stopPlayback()
  }, [stopPlayback, updateSound])

  const setMasterVolume = useCallback(
    (volume: number) => {
      const clamped = Math.min(1, Math.max(0, volume))
      const next = updateSound((previous) => ({ ...previous, masterVolume: clamped }))
      if (playingRef.current) engine.update(next.active, next.masterVolume)
    },
    [engine, updateSound],
  )

  const toggleFavorite = useCallback(
    (id: SoundId) => {
      updateSound((previous) => {
        const exists = previous.favorites.includes(id)
        return {
          ...previous,
          favorites: exists
            ? previous.favorites.filter((favorite) => favorite !== id)
            : [...previous.favorites, id],
        }
      })
    },
    [updateSound],
  )

  const applyMix = useCallback(
    (mixId: string) => {
      const current = getSound()
      const builtIn = BUILT_IN_MIXES.find((mix) => mix.id === mixId)
      const custom = current.mixes.find((mix) => mix.id === mixId)
      const source = builtIn ?? custom
      if (!source) return false
      const items: ReadonlyArray<{ soundId: SoundId; volume: number; muted?: boolean }> =
        source.sounds
      const active = applyMixToActive(items)
      const next = updateSound((previous) => ({ ...previous, active }))
      startPlayback(next)
      return true
    },
    [getSound, startPlayback, updateSound],
  )

  const saveMix = useCallback(
    (name: string): SaveMixOutcome => {
      const current = getSound()
      if (!cleanText(name, MAX_MIX_NAME_LENGTH)) return 'invalid'
      if (activeToMixItems(current.active).length === 0) return 'empty'
      if (current.mixes.length >= MAX_CUSTOM_MIXES) return 'full'
      const cleaned = cleanText(name, MAX_MIX_NAME_LENGTH)
      const sounds: SoundMixItem[] = activeToMixItems(current.active)
      const mix = { id: uid('mix_'), name: cleaned, sounds }
      updateSound((previous) => ({ ...previous, mixes: [...previous.mixes, mix] }))
      return 'saved'
    },
    [getSound, updateSound],
  )

  const deleteMix = useCallback(
    (mixId: string) => {
      updateSound((previous) => ({
        ...previous,
        mixes: previous.mixes.filter((mix) => mix.id !== mixId),
      }))
    },
    [updateSound],
  )

  const value = useMemo<SoundStudioContextValue>(
    () => ({
      playing,
      error,
      supported: engine.isSupported(),
      play,
      toggleSound,
      setSoundVolume,
      toggleMute,
      removeSound,
      clearMix,
      setMasterVolume,
      toggleFavorite,
      applyMix,
      saveMix,
      deleteMix,
      stop: stopPlayback,
    }),
    [
      playing,
      error,
      engine,
      play,
      toggleSound,
      setSoundVolume,
      toggleMute,
      removeSound,
      clearMix,
      setMasterVolume,
      toggleFavorite,
      applyMix,
      saveMix,
      deleteMix,
      stopPlayback,
    ],
  )

  return <SoundStudioContext.Provider value={value}>{children}</SoundStudioContext.Provider>
}

export function useSoundStudio(): SoundStudioContextValue {
  const value = useContext(SoundStudioContext)
  if (!value) throw new Error('useSoundStudio must be used inside SoundStudioProvider')
  return value
}
