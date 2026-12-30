import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { SwitchRow } from '@/components/ui/Switch'
import { useI18n } from '@/lib/i18n'
import {
  type NotificationPermissionState,
  notificationSupport,
  requestNotificationPermission,
} from '@/lib/notify'
import { useFocus } from './FocusProvider'
import { clampInt, FOCUS_LIMITS, type FocusPrefs, normalizePrefs } from './focus-store'

export function FocusSettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, updatePrefs } = useFocus()
  const { t, n } = useI18n()
  const [draft, setDraft] = useState<FocusPrefs>(() => ({ ...state.prefs }))
  const [permission, setPermission] = useState<NotificationPermissionState>('unsupported')

  useEffect(() => {
    if (!open) return
    setDraft({ ...state.prefs })
    setPermission(notificationSupport())
  }, [open])

  const patch = (changes: Partial<FocusPrefs>) => {
    setDraft((previous) => ({ ...previous, ...changes }))
  }

  const numberField = (
    key: 'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'dailyGoalMinutes',
    id: string,
    label: string,
  ) => {
    const limits = FOCUS_LIMITS[key]
    return (
      <div className="field">
        <label className="label" htmlFor={id}>
          {label}
        </label>
        <input
          id={id}
          type="number"
          className="input"
          min={limits.min}
          max={limits.max}
          step={1}
          value={draft[key]}
          onChange={(event) => patch({ [key]: Number(event.target.value) || 0 })}
        />
      </div>
    )
  }

  const handleNotificationToggle = (next: boolean) => {
    if (!next) {
      patch({ notifications: false })
      return
    }
    if (permission === 'granted') {
      patch({ notifications: true })
      return
    }
    void requestNotificationPermission().then((result) => {
      setPermission(result)
      setDraft((previous) => ({ ...previous, notifications: result === 'granted' }))
    })
  }

  const handleSave = () => {
    const sanitized = normalizePrefs(draft)
    sanitized.focusMinutes = clampInt(
      draft.focusMinutes,
      FOCUS_LIMITS.focusMinutes.min,
      FOCUS_LIMITS.focusMinutes.max,
      FOCUS_LIMITS.focusMinutes.fallback,
    )
    updatePrefs({
      ...sanitized,
      notifications: sanitized.notifications && permission === 'granted',
      notificationSound: draft.notificationSound,
    })
    onClose()
  }

  const permissionNote =
    permission === 'denied'
      ? t('focus.notificationsDenied')
      : permission === 'unsupported'
        ? t('focus.notificationsUnsupported')
        : null

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('focus.settingsTitle')}
      size="md"
      className="focus-settings-dialog"
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={handleSave}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="dialog-section">
        <h3 className="dialog-section-title">{t('focus.settingsDurations')}</h3>
        <div className="form-grid focus-settings-grid">
          {numberField('focusMinutes', 'focus-focus-minutes', t('focus.focusMinutes'))}
          {numberField('shortBreakMinutes', 'focus-short-minutes', t('focus.shortMinutes'))}
          {numberField('longBreakMinutes', 'focus-long-minutes', t('focus.longMinutes'))}
          <div className="field">
            <label className="label" htmlFor="focus-long-every">
              {t('focus.longEvery')}
            </label>
            <input
              id="focus-long-every"
              type="number"
              className="input"
              min={FOCUS_LIMITS.longBreakEvery.min}
              max={FOCUS_LIMITS.longBreakEvery.max}
              step={1}
              value={draft.longBreakEvery}
              onChange={(event) => patch({ longBreakEvery: Number(event.target.value) || 0 })}
            />
            <span className="focus-field-hint">
              {t('focus.longEveryUnit', {
                count: n(
                  clampInt(
                    draft.longBreakEvery,
                    FOCUS_LIMITS.longBreakEvery.min,
                    FOCUS_LIMITS.longBreakEvery.max,
                    FOCUS_LIMITS.longBreakEvery.fallback,
                  ),
                ),
              })}
            </span>
          </div>
        </div>
        <p className="dialog-note focus-settings-note">{t('focus.settingsNote')}</p>
      </div>

      <div className="dialog-section">
        <h3 className="dialog-section-title">{t('focus.settingsAutomation')}</h3>
        <SwitchRow
          checked={draft.autoStartBreaks}
          onChange={(next) => patch({ autoStartBreaks: next })}
          label={t('focus.autoStartBreaks')}
          description={t('focus.autoStartBreaksDesc')}
        />
        <SwitchRow
          checked={draft.autoStartFocus}
          onChange={(next) => patch({ autoStartFocus: next })}
          label={t('focus.autoStartFocus')}
          description={t('focus.autoStartFocusDesc')}
        />
      </div>

      <div className="dialog-section">
        <h3 className="dialog-section-title">{t('focus.settingsAlerts')}</h3>
        <SwitchRow
          checked={draft.notifications}
          onChange={handleNotificationToggle}
          label={t('focus.notifications')}
          description={t('focus.notificationsDesc')}
        />
        {permissionNote ? (
          <p className="dialog-error focus-settings-permission" role="alert">
            {permissionNote}
          </p>
        ) : null}
        <SwitchRow
          checked={draft.notificationSound}
          onChange={(next) => patch({ notificationSound: next })}
          label={t('focus.notificationSound')}
          description={t('focus.notificationSoundDesc')}
        />
      </div>

      <div className="dialog-section">
        <h3 className="dialog-section-title">{t('focus.settingsGoal')}</h3>
        <div className="form-grid focus-settings-grid">
          {numberField('dailyGoalMinutes', 'focus-daily-goal', t('focus.dailyGoal'))}
        </div>
      </div>
    </Dialog>
  )
}
