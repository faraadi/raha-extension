import { weekdayLabels } from '@/features/calendar/calendar-logic'
import { formatNumber, formatPercentWhole, localeOf, toLocaleDigits } from '@/lib/i18n/format'
import type { Lang } from '@/lib/i18n/locales'
import { translate } from '@/lib/i18n/translate'
import { addDaysKey, parseDateKey } from '@/lib/time'
import type { DayFocus, FocusStats } from './focus-store'

export function formatTimerClock(remainingMs: number, lang: Lang): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  const raw = hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
  return toLocaleDigits(raw, lang)
}

export function formatFocusDuration(totalSeconds: number, lang: Lang): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.round(totalSeconds)) : 0
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  if (hours > 0) {
    return translate(lang, 'focus.duration.hoursMinutes', {
      hours: formatNumber(hours, lang),
      minutes: formatNumber(minutes, lang),
    })
  }
  if (minutes > 0) {
    return translate(lang, 'focus.duration.minutes', { minutes: formatNumber(minutes, lang) })
  }
  if (safe > 0) {
    return translate(lang, 'focus.duration.seconds', { seconds: formatNumber(safe, lang) })
  }
  return translate(lang, 'focus.duration.minutes', { minutes: formatNumber(0, lang) })
}

export function formatMinutes(minutes: number, lang: Lang): string {
  return translate(lang, 'focus.duration.minutes', { minutes: formatNumber(minutes, lang) })
}

export function formatPercentValue(percent: number, lang: Lang): string {
  if (!Number.isFinite(percent)) return '–'
  const clamped = Math.min(999, Math.max(0, Math.round(percent)))
  return formatPercentWhole(clamped, lang)
}

export function dayFocusOf(stats: FocusStats, dateKey: string): DayFocus {
  return stats.days[dateKey] ?? { focusSeconds: 0, sessions: 0 }
}

export function totalFocusStats(stats: FocusStats): DayFocus {
  let focusSeconds = 0
  let sessions = 0
  for (const day of Object.values(stats.days)) {
    focusSeconds += day.focusSeconds
    sessions += day.sessions
  }
  return { focusSeconds, sessions }
}

export interface WeeklyFocusBar {
  dateKey: string
  weekdayLabel: string
  dayLabel: string
  focusSeconds: number
  sessions: number
  isToday: boolean
  isFuture: boolean
}

export function weeklyFocusBars(stats: FocusStats, todayKey: string, lang: Lang): WeeklyFocusBar[] {
  const labels = weekdayLabels(0, lang)
  const bars: WeeklyFocusBar[] = []
  for (let offset = -6; offset <= 0; offset += 1) {
    const dateKey = addDaysKey(todayKey, offset)
    if (!dateKey) continue
    const parsed = parseDateKey(dateKey)
    const weekday = parsed
      ? new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay()
      : 0
    const day = stats.days[dateKey] ?? { focusSeconds: 0, sessions: 0 }
    bars.push({
      dateKey,
      weekdayLabel: labels[weekday] ?? '',
      dayLabel: toLocaleDigits(String(parsed?.day ?? ''), lang),
      focusSeconds: day.focusSeconds,
      sessions: day.sessions,
      isToday: offset === 0,
      isFuture: false,
    })
  }
  return bars
}

export function formatLongDateKey(dateKey: string, lang: Lang): string {
  const parsed = parseDateKey(dateKey)
  if (!parsed) return dateKey
  try {
    return new Intl.DateTimeFormat(localeOf(lang) === 'fa-IR' ? 'fa-IR-u-ca-gregory' : 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day, 12)))
  } catch {
    return dateKey
  }
}

export function mixName(mix: { name?: string; nameKey?: string }, lang: Lang): string {
  if (mix.name) return mix.name
  return translate(lang, (mix.nameKey ?? 'focus.mix.deepFocus') as Parameters<typeof translate>[1])
}
