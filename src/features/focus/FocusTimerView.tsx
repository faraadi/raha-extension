import { ListTodo, Pause, Play, RotateCcw, SkipForward, Volume2 } from 'lucide-react'
import { useEffect } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { NOTES_KEY, normalizeNotes } from '@/features/notes/notes-store'
import { useI18n } from '@/lib/i18n'
import { useStorageSlice } from '@/lib/storage'
import { ActiveSoundsList } from './ActiveSoundsList'
import { useFocus } from './FocusProvider'
import { formatFocusDuration, formatTimerClock } from './focus-logic'
import { enabledSoundIds, FOCUS_PHASES, type FocusPhase } from './focus-store'
import { useSoundStudio } from './SoundStudioProvider'
import { BUILT_IN_MIXES, soundMessageKey } from './sound-catalog'

const RING_RADIUS = 136
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function phaseLabelKey(phase: FocusPhase) {
  return `focus.phase.${phase}` as const
}

export function FocusTimerView({ onOpenSounds }: { onOpenSounds: () => void }) {
  const focus = useFocus()
  const studio = useSoundStudio()
  const notesSlice = useStorageSlice(NOTES_KEY, normalizeNotes)
  const { t, lang, n } = useI18n()
  const taskSelectId = 'focus-task-select'

  const { state, timer, prefs, remainingMs, progress, ready } = {
    state: focus.state,
    timer: focus.state.timer,
    prefs: focus.state.prefs,
    remainingMs: focus.remainingMs,
    progress: focus.progress,
    ready: focus.ready,
  }
  const todos = notesSlice.value.todos
  const taskLocked = timer.phase === 'focus' && timer.status !== 'idle'
  const selectedTodo = timer.taskId ? todos.find((todo) => todo.id === timer.taskId) : undefined
  const selectableTodos = todos.filter((todo) => !todo.done || todo.id === timer.taskId)
  const selectedFocusSeconds = timer.taskId
    ? (state.stats.tasks[timer.taskId]?.focusSeconds ?? 0)
    : 0

  useEffect(() => {
    if (!ready || !notesSlice.ready || taskLocked) return
    if (!timer.taskId) return
    if (!selectedTodo || selectedTodo.done) {
      focus.selectTask(null, null)
    } else if (selectedTodo.text !== timer.taskLabel) {
      focus.selectTask(selectedTodo.id, selectedTodo.text)
    }
  }, [
    ready,
    notesSlice.ready,
    taskLocked,
    timer.taskId,
    timer.taskLabel,
    selectedTodo,
    focus.selectTask,
  ])

  const phaseOptions = FOCUS_PHASES.map((phase) => ({
    value: phase,
    label: t(phaseLabelKey(phase)),
  }))
  const phaseDescription = t(`focus.phaseDesc.${timer.phase}`)
  const cycleDots = Array.from({ length: prefs.longBreakEvery }, (_, index) => index)
  const markerAngle = progress * Math.PI * 2 - Math.PI / 2
  const markerX = 160 + RING_RADIUS * Math.cos(markerAngle)
  const markerY = 160 + RING_RADIUS * Math.sin(markerAngle)
  const primaryLabel =
    timer.status === 'running'
      ? t('focus.pause')
      : timer.status === 'paused'
        ? t('focus.resume')
        : t('focus.start')
  const enabledIds = enabledSoundIds(state.sound.active)
  const audibleIds = enabledIds.filter((id) => {
    const entry = state.sound.active[id]
    return entry && !entry.muted && entry.volume > 0
  })

  return (
    <div className="focus-view focus-timer-view">
      <section className="focus-plate focus-timer-plate">
        <header className="focus-timer-head">
          <Segmented
            value={timer.phase}
            onChange={focus.switchPhase}
            options={phaseOptions}
            label={t('focus.phaseAria')}
            className="focus-phase-tabs"
          />
          <p className="focus-phase-desc">{phaseDescription}</p>
        </header>

        <div className="focus-dial-wrap">
          <svg className="focus-dial" viewBox="0 0 320 320" aria-hidden="true" focusable="false">
            <circle className="focus-dial-track" cx="160" cy="160" r={RING_RADIUS} fill="none" />
            <circle
              className="focus-dial-progress"
              cx="160"
              cy="160"
              r={RING_RADIUS}
              fill="none"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
              transform="rotate(-90 160 160)"
            />
            <circle className="focus-dial-sun" cx={markerX} cy={markerY} r="7" />
          </svg>
          <div
            className="focus-dial-center"
            role="progressbar"
            aria-label={t('focus.progressAria')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div className="focus-time" dir="ltr">
              <bdi>{formatTimerClock(remainingMs, lang)}</bdi>
            </div>
            <p className="focus-phase-name">{t(phaseLabelKey(timer.phase))}</p>
            <div
              className="focus-cycle-dots"
              role="img"
              aria-label={t('focus.cycleDotsAria', {
                done: n(timer.cycleCount),
                total: n(prefs.longBreakEvery),
              })}
            >
              {cycleDots.map((index) => (
                <span
                  key={index}
                  className="focus-cycle-dot"
                  data-done={index < timer.cycleCount ? 'true' : undefined}
                  data-current={
                    timer.phase === 'focus' && index === timer.cycleCount && timer.status !== 'idle'
                      ? 'true'
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        </div>

        <div className="focus-controls">
          <IconButton label={t('focus.reset')} onClick={focus.reset}>
            <RotateCcw size={18} strokeWidth={1.9} aria-hidden="true" />
          </IconButton>
          <Button
            variant="primary"
            className="focus-primary-btn"
            onClick={timer.status === 'running' ? focus.pause : focus.start}
          >
            {timer.status === 'running' ? (
              <Pause size={18} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Play size={18} strokeWidth={2.2} aria-hidden="true" />
            )}
            {primaryLabel}
          </Button>
          <IconButton label={t('focus.skip')} onClick={focus.skip}>
            <SkipForward size={18} strokeWidth={1.9} aria-hidden="true" />
          </IconButton>
        </div>

        <div className="focus-task-block">
          <label className="focus-field-label focus-task-label" htmlFor={taskSelectId}>
            <ListTodo size={15} strokeWidth={1.9} aria-hidden="true" />
            {t('focus.taskLabel')}
          </label>
          {selectableTodos.length === 0 ? (
            <p className="focus-task-hint">{t('focus.noTasks')}</p>
          ) : (
            <>
              <select
                id={taskSelectId}
                className="input focus-task-select"
                value={selectedTodo ? selectedTodo.id : ''}
                disabled={taskLocked}
                onChange={(event) => {
                  const next = todos.find((todo) => todo.id === event.target.value)
                  focus.selectTask(next?.id ?? null, next?.text ?? null)
                }}
              >
                <option value="">{t('focus.taskNoneOption')}</option>
                {selectableTodos.map((todo) => {
                  const seconds = state.stats.tasks[todo.id]?.focusSeconds ?? 0
                  const time = seconds >= 60 ? ` · ${formatFocusDuration(seconds, lang)}` : ''
                  return (
                    <option key={todo.id} value={todo.id}>
                      {todo.text}
                      {time}
                    </option>
                  )
                })}
              </select>
              {taskLocked ? null : <p className="focus-task-hint">{t('focus.taskHint')}</p>}
              {timer.taskId ? (
                <p className="focus-task-meta" role="status">
                  {t('focus.taskFocusTime', {
                    time: formatFocusDuration(selectedFocusSeconds, lang),
                  })}
                </p>
              ) : null}
            </>
          )}
        </div>
      </section>

      <aside className="focus-plate focus-sound-dock">
        <header className="focus-panel-head">
          <div>
            <h2 className="focus-panel-title">{t('focus.nowPlaying')}</h2>
            <p className="focus-panel-meta">
              {studio.playing
                ? t('focus.playingLabel')
                : enabledIds.length > 0
                  ? t('focus.pausedMix')
                  : t('focus.nothingPlaying')}
            </p>
          </div>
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
          </div>
        </header>

        {studio.error ? (
          <p className="focus-audio-error" role="alert">
            {t(
              studio.error === 'unsupported'
                ? 'focus.audioUnsupported'
                : studio.error === 'blocked'
                  ? 'focus.audioBlocked'
                  : 'focus.audioError',
            )}
          </p>
        ) : null}

        {enabledIds.length > 0 ? (
          <ul className="focus-now-list" aria-label={t('focus.activeMixTitle')}>
            {enabledIds.map((id) => {
              const entry = state.sound.active[id]
              const name = t(soundMessageKey(id, 'name'))
              const live = studio.playing && entry && !entry.muted && entry.volume > 0
              return (
                <li
                  key={id}
                  className="focus-now-chip"
                  data-sound={id}
                  data-playing={live ? 'true' : undefined}
                >
                  <span className="focus-now-name">{name}</span>
                  <span className="focus-now-state">
                    {entry?.muted
                      ? t('focus.mutedLabel')
                      : live
                        ? t('focus.playingLabel')
                        : t('focus.pausedMix')}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="focus-empty-state">{t('focus.activeMixEmpty')}</p>
        )}

        <div className="focus-master-row">
          <label className="focus-field-label" htmlFor="focus-dock-master-volume">
            {t('focus.masterVolume')}
          </label>
          <div className="focus-master-control">
            <input
              id="focus-dock-master-volume"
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

        {enabledIds.length > 0 ? <ActiveSoundsList compact /> : null}

        <div className="focus-quick-mixes">
          <h3 className="focus-subhead">{t('focus.quickMixes')}</h3>
          <div className="focus-quick-mix-list">
            {BUILT_IN_MIXES.map((mix) => {
              const name = t(mix.nameKey)
              return (
                <button
                  key={mix.id}
                  type="button"
                  className="focus-chip"
                  aria-label={t('focus.mixApplyAria', { mix: name })}
                  onClick={() => studio.applyMix(mix.id)}
                >
                  {name}
                </button>
              )
            })}
          </div>
        </div>

        <Button variant="ghost" className="focus-open-sounds" onClick={onOpenSounds}>
          <Volume2 size={16} strokeWidth={2} aria-hidden="true" />
          {t('focus.openSounds')}
        </Button>
      </aside>
    </div>
  )
}
