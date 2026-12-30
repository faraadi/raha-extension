import { Heart, Pause, Play, Save, Search, Trash2, Volume2, VolumeX } from 'lucide-react'
import { type FormEvent, useMemo, useState } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { ActiveSoundsList } from './ActiveSoundsList'
import { useFocus } from './FocusProvider'
import { DEFAULT_SOUND_VOLUME, type FocusSoundState, playingSoundIds } from './focus-store'
import { SoundArt } from './SoundArt'
import { type SaveMixOutcome, useSoundStudio } from './SoundStudioProvider'
import {
  BUILT_IN_MIXES,
  SOUND_CATEGORIES,
  SOUND_DEFS,
  SOUND_IDS,
  type SoundCategory,
  type SoundId,
  soundCategoryMessageKey,
  soundMessageKey,
} from './sound-catalog'

type FilterCategory = 'all' | 'favorites' | SoundCategory
const FILTERS: readonly FilterCategory[] = ['all', 'favorites', ...SOUND_CATEGORIES]

function filterLabelKey(category: FilterCategory): MessageKey {
  if (category === 'all') return 'focus.category.all'
  if (category === 'favorites') return 'focus.category.favorites'
  return soundCategoryMessageKey(category)
}

function audioErrorKey(error: 'unsupported' | 'blocked' | 'error'): MessageKey {
  if (error === 'unsupported') return 'focus.audioUnsupported'
  if (error === 'blocked') return 'focus.audioBlocked'
  return 'focus.audioError'
}

function mixMatchesActive(
  sounds: ReadonlyArray<{ soundId: SoundId; volume: number; muted?: boolean }>,
  sound: FocusSoundState,
): boolean {
  const activeIds = SOUND_IDS.filter((id) => sound.active[id]?.enabled)
  if (activeIds.length !== sounds.length) return false
  return sounds.every((item) => {
    const entry = sound.active[item.soundId]
    return (
      entry?.enabled === true &&
      Math.abs(entry.volume - item.volume) < 0.02 &&
      entry.muted === (item.muted === true)
    )
  })
}

function mixSoundSummary(
  sounds: ReadonlyArray<{ soundId: SoundId }>,
  t: (key: MessageKey, vars?: Record<string, string | number>) => string,
): string {
  return sounds.map((item) => t(soundMessageKey(item.soundId, 'name'))).join(' · ')
}

export function SoundLibraryView() {
  const { state } = useFocus()
  const studio = useSoundStudio()
  const { t, n } = useI18n()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<FilterCategory>('all')
  const [mixName, setMixName] = useState('')
  const [mixStatus, setMixStatus] = useState<SaveMixOutcome | null>(null)
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null)

  const favorites = state.sound.favorites
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return SOUND_DEFS.filter((def) => {
      if (category === 'favorites' && !favorites.includes(def.id)) return false
      if (category !== 'all' && category !== 'favorites' && def.category !== category) return false
      if (!needle) return true
      const haystack = [
        t(soundMessageKey(def.id, 'name')),
        t(soundMessageKey(def.id, 'desc')),
        t(soundCategoryMessageKey(def.category)),
        def.id,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [category, favorites, query, t])

  const favoritesEmpty = category === 'favorites' && favorites.length === 0 && !query.trim()
  const activeIds = SOUND_IDS.filter((id) => state.sound.active[id]?.enabled)
  const audibleIds = playingSoundIds(state.sound.active)

  const handleSaveMix = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const outcome = studio.saveMix(mixName)
    setMixStatus(outcome)
    if (outcome === 'saved') setMixName('')
  }

  const statusKey: MessageKey | null =
    mixStatus === 'saved'
      ? 'focus.saveMixSaved'
      : mixStatus === 'invalid'
        ? 'focus.saveMixInvalid'
        : mixStatus === 'empty'
          ? 'focus.saveMixEmpty'
          : mixStatus === 'full'
            ? 'focus.saveMixFull'
            : null

  return (
    <div className="focus-view focus-sounds-view">
      <div className="focus-library-main">
        <section className="focus-plate focus-library-plate">
          <header className="focus-panel-head">
            <div>
              <h2 className="focus-panel-title">{t('focus.libraryTitle')}</h2>
              <p className="focus-panel-meta" role="status">
                {t('focus.soundCount', { count: n(filtered.length) })}
              </p>
            </div>
            <label className="focus-search-field">
              <Search size={16} strokeWidth={1.9} aria-hidden="true" />
              <span className="sr-only">{t('focus.soundSearchAria')}</span>
              <input
                type="search"
                className="focus-search-input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('focus.soundSearch')}
                aria-label={t('focus.soundSearchAria')}
              />
            </label>
          </header>

          <fieldset className="focus-category-chips" aria-label={t('focus.categoryAria')}>
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                className="focus-chip"
                data-on={category === item}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {t(filterLabelKey(item))}
              </button>
            ))}
          </fieldset>

          {filtered.length === 0 ? (
            <div className="focus-empty-state" role="status">
              <p>{t(favoritesEmpty ? 'focus.noFavorites' : 'focus.noSounds')}</p>
            </div>
          ) : (
            <div className="sound-grid">
              {filtered.map((def) => {
                const id = def.id
                const name = t(soundMessageKey(id, 'name'))
                const entry = state.sound.active[id]
                const isActive = entry?.enabled === true
                const isFavorite = favorites.includes(id)
                const volume = entry?.volume ?? DEFAULT_SOUND_VOLUME
                const muted = entry?.muted === true
                const isPlaying = isActive && studio.playing && !muted && volume > 0
                const playLabel = isPlaying
                  ? t('focus.pauseSound', { sound: name })
                  : t('focus.playSound', { sound: name })
                return (
                  <article
                    key={id}
                    className="sound-card"
                    data-sound={id}
                    data-category={def.category}
                    data-active={isActive ? 'true' : undefined}
                    data-playing={isPlaying ? 'true' : undefined}
                  >
                    <SoundArt id={id} />
                    <div className="sound-card-body">
                      <div className="sound-card-head">
                        <div className="sound-card-copy">
                          <h3 className="sound-card-name">{name}</h3>
                          <p className="sound-card-desc">{t(soundMessageKey(id, 'desc'))}</p>
                        </div>
                        <button
                          type="button"
                          className="sound-fav"
                          aria-label={t(isFavorite ? 'focus.favoriteRemove' : 'focus.favoriteAdd', {
                            sound: name,
                          })}
                          title={t(isFavorite ? 'focus.favoriteRemove' : 'focus.favoriteAdd', {
                            sound: name,
                          })}
                          aria-pressed={isFavorite}
                          data-on={isFavorite}
                          onClick={() => studio.toggleFavorite(id)}
                        >
                          <Heart
                            size={16}
                            strokeWidth={2}
                            fill={isFavorite ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                      <div className="sound-card-controls">
                        <button
                          type="button"
                          className="sound-play"
                          aria-label={playLabel}
                          title={playLabel}
                          aria-pressed={isActive}
                          data-on={isActive}
                          onClick={() => studio.toggleSound(id)}
                        >
                          {isPlaying ? (
                            <Pause size={16} strokeWidth={2.2} aria-hidden="true" />
                          ) : (
                            <Play size={16} strokeWidth={2.2} aria-hidden="true" />
                          )}
                        </button>
                        <input
                          type="range"
                          className="focus-range sound-volume"
                          min={0}
                          max={100}
                          step={1}
                          value={Math.round(volume * 100)}
                          aria-label={t('focus.soundVolume', { sound: name })}
                          onChange={(event) =>
                            studio.setSoundVolume(id, Number(event.target.value) / 100)
                          }
                        />
                        <button
                          type="button"
                          className="sound-mute"
                          aria-label={
                            muted
                              ? t('focus.unmuteSound', { sound: name })
                              : t('focus.muteSound', { sound: name })
                          }
                          title={
                            muted
                              ? t('focus.unmuteSound', { sound: name })
                              : t('focus.muteSound', { sound: name })
                          }
                          aria-pressed={muted}
                          disabled={!isActive}
                          data-muted={muted ? 'true' : undefined}
                          onClick={() => studio.toggleMute(id)}
                        >
                          {muted ? (
                            <VolumeX size={15} strokeWidth={1.9} aria-hidden="true" />
                          ) : (
                            <Volume2 size={15} strokeWidth={1.9} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {isPlaying ? (
                        <p className="sound-playing-flag" role="status">
                          {t('focus.playingLabel')}
                        </p>
                      ) : null}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="focus-plate focus-mixes-plate">
          <header className="focus-panel-head">
            <h2 className="focus-panel-title">{t('focus.mixesTitle')}</h2>
          </header>

          <h3 className="focus-subhead">{t('focus.mixesBuiltIn')}</h3>
          <div className="focus-mix-grid">
            {BUILT_IN_MIXES.map((mix) => {
              const name = t(mix.nameKey)
              const isCurrent = mixMatchesActive(mix.sounds, state.sound)
              return (
                <article
                  key={mix.id}
                  className="focus-mix-card"
                  data-active={isCurrent ? 'true' : undefined}
                >
                  <button
                    type="button"
                    className="focus-mix-card-main"
                    aria-label={t('focus.mixApplyAria', { mix: name })}
                    onClick={() => studio.applyMix(mix.id)}
                  >
                    <span className="focus-mix-card-name">{name}</span>
                    <span className="focus-mix-card-sounds">{mixSoundSummary(mix.sounds, t)}</span>
                    <span className="focus-mix-card-meta">
                      {t('focus.soundCount', { count: n(mix.sounds.length) })}
                      {isCurrent ? ` · ${t('focus.currentMix')}` : ''}
                    </span>
                  </button>
                </article>
              )
            })}
          </div>

          <h3 className="focus-subhead">{t('focus.mixesCustom')}</h3>
          {state.sound.mixes.length === 0 ? (
            <p className="focus-mixes-empty">{t('focus.activeMixEmpty')}</p>
          ) : (
            <div className="focus-mix-grid">
              {state.sound.mixes.map((mix) => {
                const isCurrent = mixMatchesActive(mix.sounds, state.sound)
                return (
                  <article
                    key={mix.id}
                    className="focus-mix-card"
                    data-active={isCurrent ? 'true' : undefined}
                  >
                    <button
                      type="button"
                      className="focus-mix-card-main"
                      aria-label={t('focus.mixApplyAria', { mix: mix.name })}
                      onClick={() => studio.applyMix(mix.id)}
                    >
                      <span className="focus-mix-card-name">{mix.name}</span>
                      <span className="focus-mix-card-sounds">
                        {mixSoundSummary(mix.sounds, t)}
                      </span>
                      <span className="focus-mix-card-meta">
                        {t('focus.soundCount', { count: n(mix.sounds.length) })}
                        {isCurrent ? ` · ${t('focus.currentMix')}` : ''}
                      </span>
                    </button>
                    <IconButton
                      label={t('focus.mixDelete', { mix: mix.name })}
                      className="focus-mix-delete"
                      onClick={() => setPendingDelete({ id: mix.id, name: mix.name })}
                    >
                      <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
                    </IconButton>
                  </article>
                )
              })}
            </div>
          )}

          <form className="focus-save-mix" onSubmit={handleSaveMix}>
            <h3 className="focus-subhead">{t('focus.saveMixTitle')}</h3>
            <label className="focus-field-label" htmlFor="focus-mix-name">
              {t('focus.saveMixLabel')}
            </label>
            <div className="focus-save-row">
              <input
                id="focus-mix-name"
                className="input"
                value={mixName}
                onChange={(event) => {
                  setMixName(event.target.value)
                  if (mixStatus) setMixStatus(null)
                }}
                placeholder={t('focus.saveMixPlaceholder')}
                maxLength={40}
                autoComplete="off"
              />
              <Button type="submit" variant="primary" size="sm" disabled={activeIds.length === 0}>
                <Save size={14} strokeWidth={2.1} aria-hidden="true" />
                {t('focus.saveMixButton')}
              </Button>
            </div>
            {statusKey ? (
              <p
                className={`focus-form-status ${mixStatus === 'saved' ? 'is-ok' : 'is-error'}`}
                role={mixStatus === 'saved' ? 'status' : 'alert'}
              >
                {t(statusKey)}
              </p>
            ) : null}
          </form>
        </section>
      </div>

      <aside className="focus-plate focus-mixer-plate" aria-label={t('focus.activeMixTitle')}>
        <header className="focus-panel-head">
          <h2 className="focus-panel-title">{t('focus.activeMixTitle')}</h2>
          <div className="focus-transport">
            <button
              type="button"
              className="focus-transport-btn"
              aria-label={studio.playing ? t('focus.pauseMix') : t('focus.playMix')}
              title={studio.playing ? t('focus.pauseMix') : t('focus.playMix')}
              aria-pressed={studio.playing}
              disabled={audibleIds.length === 0 && !studio.playing}
              onClick={() => (studio.playing ? studio.stop() : studio.play())}
            >
              {studio.playing ? (
                <Pause size={16} strokeWidth={2.2} aria-hidden="true" />
              ) : (
                <Play size={16} strokeWidth={2.2} aria-hidden="true" />
              )}
              <span>{studio.playing ? t('focus.pauseMix') : t('focus.playMix')}</span>
            </button>
            <Button
              type="button"
              variant="quiet"
              size="sm"
              disabled={activeIds.length === 0}
              onClick={studio.clearMix}
            >
              {t('focus.clearMix')}
            </Button>
          </div>
        </header>

        {studio.error ? (
          <p className="focus-audio-error" role="alert">
            {t(audioErrorKey(studio.error))}
          </p>
        ) : null}

        <div className="focus-master-row">
          <label className="focus-field-label" htmlFor="focus-master-volume">
            {t('focus.masterVolume')}
          </label>
          <div className="focus-master-control">
            <input
              id="focus-master-volume"
              type="range"
              className="focus-range"
              min={0}
              max={100}
              step={1}
              value={Math.round(state.sound.masterVolume * 100)}
              onChange={(event) => studio.setMasterVolume(Number(event.target.value) / 100)}
            />
            <span dir="ltr">{n(Math.round(state.sound.masterVolume * 100))}</span>
          </div>
        </div>

        <ActiveSoundsList />
      </aside>

      <ConfirmDialog
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) studio.deleteMix(pendingDelete.id)
          setPendingDelete(null)
        }}
        title={t('focus.mixDeleteConfirmTitle')}
        message={t('focus.mixDeleteConfirmBody', { name: pendingDelete?.name ?? '' })}
        confirmLabel={t('focus.mixDeleteConfirm')}
        danger
      />
    </div>
  )
}
