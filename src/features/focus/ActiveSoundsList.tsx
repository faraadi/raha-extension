import { Volume2, VolumeX, X } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useFocus } from './FocusProvider'
import { enabledSoundIds, playingSoundIds } from './focus-store'
import { useSoundStudio } from './SoundStudioProvider'
import { soundCategoryOf, soundMessageKey } from './sound-catalog'

export function ActiveSoundsList({ compact = false }: { compact?: boolean }) {
  const { state } = useFocus()
  const studio = useSoundStudio()
  const { t, n } = useI18n()
  const ids = enabledSoundIds(state.sound.active)
  const audible = playingSoundIds(state.sound.active)

  if (ids.length === 0) {
    return <p className="focus-mix-empty">{t('focus.activeMixEmpty')}</p>
  }

  return (
    <ul className={`focus-mix-list ${compact ? 'is-compact' : ''}`.trim()}>
      {ids.map((id) => {
        const entry = state.sound.active[id]
        if (!entry) return null
        const name = t(soundMessageKey(id, 'name'))
        const isPlaying = studio.playing && !entry.muted && entry.volume > 0 && audible.includes(id)
        return (
          <li
            key={id}
            className="focus-mix-row"
            data-sound={id}
            data-playing={isPlaying ? 'true' : undefined}
            data-category={soundCategoryOf(id)}
          >
            <button
              type="button"
              className="focus-mix-mute"
              aria-label={
                entry.muted
                  ? t('focus.unmuteSound', { sound: name })
                  : t('focus.muteSound', { sound: name })
              }
              title={
                entry.muted
                  ? t('focus.unmuteSound', { sound: name })
                  : t('focus.muteSound', { sound: name })
              }
              aria-pressed={entry.muted}
              onClick={() => studio.toggleMute(id)}
            >
              {entry.muted ? (
                <VolumeX size={16} strokeWidth={1.9} aria-hidden="true" />
              ) : (
                <Volume2 size={16} strokeWidth={1.9} aria-hidden="true" />
              )}
            </button>
            <span className="focus-mix-name">{name}</span>
            <input
              type="range"
              className="focus-range focus-mix-range"
              min={0}
              max={100}
              step={1}
              value={Math.round(entry.volume * 100)}
              aria-label={t('focus.soundVolume', { sound: name })}
              onChange={(event) => studio.setSoundVolume(id, Number(event.target.value) / 100)}
            />
            <span className="focus-mix-value" dir="ltr">
              {n(Math.round(entry.volume * 100))}
            </span>
            <button
              type="button"
              className="icon-btn focus-mix-remove"
              aria-label={t('focus.removeFromMix', { sound: name })}
              title={t('focus.removeFromMix', { sound: name })}
              onClick={() => studio.removeSound(id)}
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
