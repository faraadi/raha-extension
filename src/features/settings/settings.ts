import { normalizeHexColor } from '@/features/appearance/custom-color'
import {
  FONT_FAMILY_IDS,
  FONT_SIZE_IDS,
  type FontFamilyId,
  type FontSizeId,
} from '@/features/appearance/fonts'
import {
  DIM_IDS,
  type Dim,
  PALETTE_IDS,
  type PaletteId,
  THEME_MODES,
  type ThemeMode,
  WALLPAPER_IDS,
  type WallpaperId,
} from '@/features/appearance/palettes'
import type { WeekStartSetting } from '@/features/calendar/calendar-logic'
import {
  DEFAULT_IRAN_ASSETS,
  isIranMarketAsset,
  MARKET_SOURCES,
  type MarketSource,
} from '@/features/markets/market-config'
import {
  isSearchEngineId,
  type SearchEngineId,
  validateCustomTemplate,
} from '@/features/search/engines'
import { type Lang, resolveLanguage, translate } from '@/lib/i18n'
import { cleanText } from '@/lib/text'
import { isValidTimeZone } from '@/lib/time'

export const SETTINGS_KEY = 'raha.settings'

export const CALENDAR_PRIMARY_MODES = ['auto', 'gregorian', 'jalali'] as const
export type CalendarPrimary = (typeof CALENDAR_PRIMARY_MODES)[number]

export const LANGUAGE_SETTINGS = ['auto', 'en', 'fa'] as const
export type LanguageSetting = (typeof LANGUAGE_SETTINGS)[number]

export const WEATHER_UNITS = ['metric', 'imperial'] as const
export type WeatherUnits = (typeof WEATHER_UNITS)[number]

export const COMPANION_KINDS = ['cat', 'dog', 'cockatiel'] as const
export type CompanionKind = (typeof COMPANION_KINDS)[number]

export function defaultWeekendDays(lang: Lang): number[] {
  return lang === 'fa' ? [4, 5] : [0, 6]
}

export interface City {
  name: string
  admin1?: string
  country: string
  countryCode?: string
  latitude: number
  longitude: number
  timezone: string
}

export interface Settings {
  version: 1
  language: LanguageSetting
  userName: string
  calendarPrimary: CalendarPrimary
  weekStart: WeekStartSetting
  weekendDays: number[]
  clock: {
    timezone: 'local' | string
    use24h: boolean
    showSeconds: boolean
    showGreeting: boolean
  }
  search: {
    engine: SearchEngineId
    customTemplate: string
  }
  appearance: {
    theme: ThemeMode
    palette: PaletteId
    customColor: string | null
    wallpaperId: WallpaperId
    dim: Dim
    pattern: boolean
    fontFamily: FontFamilyId
    fontSize: FontSizeId
  }
  weather: {
    enabled: boolean
    city: City | null
    units: WeatherUnits
  }
  markets: {
    enabled: boolean
    source: MarketSource
    base: string
    quotes: string[]
    assets: string[]
  }
  reading: {
    maxItems: number
  }
  companion: {
    name: string
    kind: CompanionKind
  }
  links: {
    showBookmarks: boolean
  }
  network: {
    enabled: boolean
  }
}

export const BUILTIN_CURRENCIES = [
  'AUD',
  'BRL',
  'CAD',
  'CHF',
  'CNY',
  'CZK',
  'DKK',
  'EUR',
  'GBP',
  'HKD',
  'HUF',
  'IDR',
  'ILS',
  'INR',
  'ISK',
  'JPY',
  'KRW',
  'MXN',
  'MYR',
  'NOK',
  'NZD',
  'PHP',
  'PLN',
  'RON',
  'SEK',
  'SGD',
  'THB',
  'TRY',
  'USD',
  'ZAR',
] as const

export function defaultSettings(lang: Lang = 'en'): Settings {
  return {
    version: 1,
    language: 'auto',
    userName: '',
    calendarPrimary: 'auto',
    weekStart: 'auto',
    weekendDays: defaultWeekendDays(lang),
    clock: {
      timezone: 'local',
      use24h: true,
      showSeconds: false,
      showGreeting: true,
    },
    search: {
      engine: 'duckduckgo',
      customTemplate: '',
    },
    appearance: {
      theme: 'auto',
      palette: 'lapis',
      customColor: null,
      wallpaperId: 'ambient',
      dim: 'medium',
      pattern: true,
      fontFamily: 'editorial',
      fontSize: 'default',
    },
    weather: {
      enabled: false,
      city: null,
      units: 'metric',
    },
    markets: {
      enabled: false,
      source: 'iran',
      base: 'USD',
      quotes: ['EUR', 'GBP', 'JPY'],
      assets: [...DEFAULT_IRAN_ASSETS],
    },
    reading: {
      maxItems: 6,
    },
    companion: {
      name: translate(lang, 'companion.defaultName'),
      kind: 'cat',
    },
    links: {
      showBookmarks: false,
    },
    network: {
      enabled: false,
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

function pickBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function pickText(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback
  const trimmed = cleanText(value, maxLength)
  return trimmed || fallback
}

function pickOptionalText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? cleanText(value, maxLength) : ''
}

function sanitizeWeekStart(value: unknown): WeekStartSetting {
  if (value === 'auto') return 'auto'
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6) {
    return value as WeekStartSetting
  }
  return 'auto'
}

function sanitizeWeekendDays(raw: unknown, fallback: number[]): number[] {
  if (!Array.isArray(raw)) return [...fallback]
  if (raw.length === 0) return []
  const values = new Set<number>()
  for (const entry of raw) {
    if (typeof entry === 'number' && Number.isInteger(entry) && entry >= 0 && entry <= 6) {
      values.add(entry)
    }
  }
  if (values.size === 0) return [...fallback]
  return [...values].sort((a, b) => a - b)
}

function cleanCurrency(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const upper = value.trim().toUpperCase()
  return /^[A-Z]{3}$/.test(upper) ? upper : null
}

export function normalizeCity(raw: unknown): City | null {
  if (!isRecord(raw)) return null
  const name = pickText(raw.name, '', 80)
  const country = pickText(raw.country, '', 80)
  if (!name) return null
  const latitude = typeof raw.latitude === 'number' ? raw.latitude : Number(raw.latitude)
  const longitude = typeof raw.longitude === 'number' ? raw.longitude : Number(raw.longitude)
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) return null
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null
  const timezone =
    typeof raw.timezone === 'string' && isValidTimeZone(raw.timezone) ? raw.timezone : 'UTC'
  const city: City = {
    name,
    country,
    latitude,
    longitude,
    timezone,
  }
  const admin1 = pickText(raw.admin1, '', 80)
  if (admin1) city.admin1 = admin1
  const countryCode = pickText(raw.countryCode, '', 2).toUpperCase()
  if (/^[A-Z]{2}$/.test(countryCode)) city.countryCode = countryCode
  return city
}

export function normalizeSettings(raw: unknown): Settings {
  const source = isRecord(raw) ? raw : {}
  const rawLanguage = pickEnum(source.language, LANGUAGE_SETTINGS, 'auto')
  const resolvedLang = resolveLanguage(rawLanguage === 'auto' ? undefined : rawLanguage)
  const petDefault = translate(resolvedLang, 'companion.defaultName')
  const base = defaultSettings(resolvedLang)
  const clock = isRecord(source.clock) ? source.clock : {}
  const search = isRecord(source.search) ? source.search : {}
  const appearance = isRecord(source.appearance) ? source.appearance : {}
  const weather = isRecord(source.weather) ? source.weather : {}
  const markets = isRecord(source.markets) ? source.markets : {}
  const reading = isRecord(source.reading) ? source.reading : {}
  const companion = isRecord(source.companion) ? source.companion : {}
  const links = isRecord(source.links) ? source.links : {}
  const network = isRecord(source.network) ? source.network : {}

  const timezoneRaw = typeof clock.timezone === 'string' ? clock.timezone.trim() : 'local'
  const timezone =
    timezoneRaw === 'local' || isValidTimeZone(timezoneRaw) ? timezoneRaw : base.clock.timezone

  const customTemplateRaw = typeof search.customTemplate === 'string' ? search.customTemplate : ''
  const customTemplate = validateCustomTemplate(customTemplateRaw) ?? ''

  const city = normalizeCity(weather.city)
  const units = pickEnum(weather.units, WEATHER_UNITS, base.weather.units)
  const weatherEnabled = pickBool(weather.enabled, false) && city !== null

  const marketSource = pickEnum(markets.source, MARKET_SOURCES, base.markets.source)
  const marketBase = cleanCurrency(markets.base) ?? base.markets.base
  const rawQuotes = Array.isArray(markets.quotes) ? markets.quotes : base.markets.quotes
  const quotes: string[] = []
  for (const entry of rawQuotes) {
    const code = cleanCurrency(entry)
    if (!code || code === marketBase || quotes.includes(code)) continue
    if (quotes.length >= 4) break
    quotes.push(code)
  }
  if (quotes.length === 0) {
    let fallbackCount = 0
    for (const fallbackCode of BUILTIN_CURRENCIES) {
      if (fallbackCode === marketBase) continue
      quotes.push(fallbackCode)
      fallbackCount += 1
      if (fallbackCount >= 2) break
    }
  }

  const rawAssets = Array.isArray(markets.assets) ? markets.assets : base.markets.assets
  const assets: string[] = []
  for (const entry of rawAssets) {
    if (!isIranMarketAsset(entry) || assets.includes(entry)) continue
    if (assets.length >= 4) break
    assets.push(entry)
  }
  if (assets.length === 0) assets.push(...DEFAULT_IRAN_ASSETS)

  const maxItemsRaw =
    typeof reading.maxItems === 'number' ? reading.maxItems : Number(reading.maxItems)
  const maxItems = Number.isFinite(maxItemsRaw)
    ? Math.min(12, Math.max(3, Math.round(maxItemsRaw)))
    : base.reading.maxItems

  const companionName = pickText(companion.name, petDefault, 24) || petDefault

  return {
    version: 1,
    language: rawLanguage,
    userName: pickOptionalText(source.userName, 24),
    calendarPrimary: pickEnum(source.calendarPrimary, CALENDAR_PRIMARY_MODES, 'auto'),
    weekStart: sanitizeWeekStart(source.weekStart),
    weekendDays: sanitizeWeekendDays(source.weekendDays, base.weekendDays),
    clock: {
      timezone,
      use24h: pickBool(clock.use24h, base.clock.use24h),
      showSeconds: pickBool(clock.showSeconds, base.clock.showSeconds),
      showGreeting: pickBool(clock.showGreeting, base.clock.showGreeting),
    },
    search: {
      engine: isSearchEngineId(search.engine) ? search.engine : base.search.engine,
      customTemplate,
    },
    appearance: {
      theme: pickEnum(appearance.theme, THEME_MODES, base.appearance.theme),
      palette: pickEnum(appearance.palette, PALETTE_IDS, base.appearance.palette),
      customColor: normalizeHexColor(appearance.customColor),
      wallpaperId: pickEnum(appearance.wallpaperId, WALLPAPER_IDS, base.appearance.wallpaperId),
      dim: pickEnum(appearance.dim, DIM_IDS, base.appearance.dim),
      pattern: pickBool(appearance.pattern, base.appearance.pattern),
      fontFamily: pickEnum(appearance.fontFamily, FONT_FAMILY_IDS, base.appearance.fontFamily),
      fontSize: pickEnum(appearance.fontSize, FONT_SIZE_IDS, base.appearance.fontSize),
    },
    weather: {
      enabled: weatherEnabled,
      city,
      units,
    },
    markets: {
      enabled: pickBool(markets.enabled, false),
      source: marketSource,
      base: marketBase,
      quotes,
      assets,
    },
    reading: {
      maxItems,
    },
    companion: {
      name: companionName,
      kind: pickEnum(companion.kind, COMPANION_KINDS, base.companion.kind),
    },
    links: {
      showBookmarks: pickBool(links.showBookmarks, false),
    },
    network: {
      enabled: pickBool(network.enabled, false),
    },
  }
}
