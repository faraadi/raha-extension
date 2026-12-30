import { Check, LayoutGrid, Settings, Timer } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useFocus } from '@/features/focus/FocusProvider'
import { formatTimerClock } from '@/features/focus/focus-logic'
import { useI18n } from '@/lib/i18n'

export function PageControls({
  editing,
  onToggleEditing,
  onOpenSettings,
  onOpenFocus,
}: {
  editing: boolean
  onToggleEditing: () => void
  onOpenSettings: () => void
  onOpenFocus: () => void
}) {
  const { t, lang } = useI18n()
  const { state, remainingMs } = useFocus()
  const timer = state.timer
  const timerActive = timer.status !== 'idle'
  return (
    <div className="page-controls">
      {editing ? (
        <Button variant="primary" size="sm" onClick={onToggleEditing}>
          <Check size={15} strokeWidth={2.2} aria-hidden="true" />
          {t('page.done')}
        </Button>
      ) : (
        <>
          <button
            type="button"
            className="top-ctrl top-ctrl-focus"
            data-state={timer.status}
            onClick={onOpenFocus}
            aria-label={t('focus.openAria')}
            title={t('focus.openAria')}
          >
            <Timer size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{t('focus.title')}</span>
            {timerActive ? (
              <bdi className="ltr top-ctrl-time" dir="ltr">
                {formatTimerClock(remainingMs, lang)}
              </bdi>
            ) : null}
          </button>
          <button
            type="button"
            className="top-ctrl"
            onClick={onToggleEditing}
            aria-label={t('page.editLayoutAria')}
            title={t('page.editLayoutAria')}
          >
            <LayoutGrid size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{t('page.editLayout')}</span>
          </button>
          <button
            type="button"
            className="top-ctrl"
            onClick={onOpenSettings}
            aria-label={t('page.openSettingsAria')}
            title={t('page.settings')}
          >
            <Settings size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{t('page.settings')}</span>
          </button>
        </>
      )}
    </div>
  )
}
