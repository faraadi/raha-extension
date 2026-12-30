import { BarChart3, Clock3, Target } from 'lucide-react'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useNow } from '@/lib/hooks/useNow'
import { useI18n } from '@/lib/i18n'
import { effectiveTimeZone, todayKeyIn } from '@/lib/time'
import { useFocus } from './FocusProvider'
import {
  dayFocusOf,
  formatFocusDuration,
  formatLongDateKey,
  formatMinutes,
  formatPercentValue,
  totalFocusStats,
  weeklyFocusBars,
} from './focus-logic'

export function FocusStatsView() {
  const focus = useFocus()
  const { settings } = useSettings()
  const { t, lang, n } = useI18n()
  const now = useNow('minute')
  const todayKey = todayKeyIn(effectiveTimeZone(settings.clock.timezone), now)
  const { stats, prefs } = focus.state
  const today = dayFocusOf(stats, todayKey)
  const total = totalFocusStats(stats)
  const goalSeconds = prefs.dailyGoalMinutes * 60
  const goalPercent = goalSeconds > 0 ? (today.focusSeconds / goalSeconds) * 100 : 0
  const goalReached = today.focusSeconds >= goalSeconds
  const bars = weeklyFocusBars(stats, todayKey, lang)
  const maxSeconds = Math.max(goalSeconds, ...bars.map((bar) => bar.focusSeconds), 1)
  const goalLine = Math.min(100, (goalSeconds / maxSeconds) * 100)
  const taskEntries = Object.entries(stats.tasks).sort(
    (a, b) => b[1].focusSeconds - a[1].focusSeconds,
  )

  return (
    <div className="focus-view focus-stats-view">
      <div className="focus-stat-grid">
        <section className="focus-plate focus-stat-card focus-stat-today">
          <span className="focus-stat-icon" aria-hidden="true">
            <Clock3 size={18} strokeWidth={1.9} />
          </span>
          <p className="focus-stat-label">{t('focus.todayFocus')}</p>
          <p className="focus-stat-value">{formatFocusDuration(today.focusSeconds, lang)}</p>
          <p className="focus-stat-sub">{formatLongDateKey(todayKey, lang)}</p>
        </section>

        <section className="focus-plate focus-stat-card focus-stat-sessions">
          <span className="focus-stat-icon" aria-hidden="true">
            <BarChart3 size={18} strokeWidth={1.9} />
          </span>
          <p className="focus-stat-label">{t('focus.sessionsToday')}</p>
          <p className="focus-stat-value">{n(today.sessions)}</p>
          <p className="focus-stat-sub">
            {t(total.sessions === 1 ? 'focus.allTimeSessionsOne' : 'focus.allTimeSessions', {
              count: n(total.sessions),
            })}
          </p>
        </section>

        <section className="focus-plate focus-stat-card focus-stat-goal">
          <div className="focus-goal-head">
            <span className="focus-stat-icon" aria-hidden="true">
              <Target size={18} strokeWidth={1.9} />
            </span>
            <div>
              <p className="focus-stat-label">{t('focus.dailyGoalTitle')}</p>
              <p className="focus-goal-line">
                {t('focus.goalOf', {
                  current: formatFocusDuration(today.focusSeconds, lang),
                  goal: formatMinutes(prefs.dailyGoalMinutes, lang),
                })}
              </p>
            </div>
            <span className="focus-goal-percent">{formatPercentValue(goalPercent, lang)}</span>
          </div>
          <div
            className="focus-goal-bar"
            role="progressbar"
            aria-label={t('focus.dailyGoalTitle')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.max(0, Math.round(goalPercent)))}
          >
            <span
              className="focus-goal-fill"
              style={{ width: `${Math.min(100, Math.max(0, goalPercent))}%` }}
            />
          </div>
          {goalReached ? (
            <p className="focus-goal-done" role="status">
              {t('focus.goalReached')}
            </p>
          ) : (
            <p className="focus-stat-sub">
              {t('focus.allTime')}: {formatFocusDuration(total.focusSeconds, lang)}
            </p>
          )}
        </section>
      </div>

      <div className="focus-stats-columns">
        <section className="focus-plate focus-week-plate">
          <header className="focus-panel-head">
            <h2 className="focus-panel-title">{t('focus.weeklyTitle')}</h2>
            <p className="focus-panel-meta">
              {formatFocusDuration(
                bars.reduce((sum, bar) => sum + bar.focusSeconds, 0),
                lang,
              )}
            </p>
          </header>
          <fieldset className="focus-week-chart" aria-label={t('focus.weeklyAria')}>
            <div className="focus-week-plot">
              <span
                className="focus-week-goal-line"
                style={{ bottom: `${goalLine}%` }}
                aria-hidden="true"
              />
              {bars.map((bar) => {
                const height = bar.focusSeconds > 0 ? (bar.focusSeconds / maxSeconds) * 100 : 0
                return (
                  <div
                    key={bar.dateKey}
                    className="focus-week-col"
                    data-today={bar.isToday ? 'true' : undefined}
                    role="img"
                    aria-label={t(
                      bar.sessions === 1 ? 'focus.weeklyBarAriaOne' : 'focus.weeklyBarAria',
                      {
                        day: formatLongDateKey(bar.dateKey, lang),
                        time: formatFocusDuration(bar.focusSeconds, lang),
                        sessions: n(bar.sessions),
                      },
                    )}
                  >
                    <span className="focus-week-fill" style={{ height: `${height}%` }} />
                  </div>
                )
              })}
            </div>
            <div className="focus-week-labels" aria-hidden="true">
              {bars.map((bar) => (
                <span
                  key={bar.dateKey}
                  className="focus-week-label"
                  data-today={bar.isToday ? 'true' : undefined}
                >
                  <span>{bar.weekdayLabel}</span>
                  <span dir="ltr">{bar.dayLabel}</span>
                </span>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="focus-plate focus-task-stats-plate">
          <header className="focus-panel-head">
            <h2 className="focus-panel-title">{t('focus.taskStatsTitle')}</h2>
          </header>
          {taskEntries.length === 0 ? (
            <p className="focus-empty-state">{t('focus.taskStatsEmpty')}</p>
          ) : (
            <ul className="focus-task-stats-list scroll-thin">
              {taskEntries.map(([taskId, entry]) => (
                <li key={taskId} className="focus-task-stat-row">
                  <span className="focus-task-stat-name">
                    {entry.label || t('focus.deletedTask')}
                  </span>
                  <span className="focus-task-stat-meta">
                    {t(entry.sessions === 1 ? 'focus.taskStatsMetaOne' : 'focus.taskStatsMeta', {
                      time: formatFocusDuration(entry.focusSeconds, lang),
                      sessions: n(entry.sessions),
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
