import { describe, expect, it } from 'vitest'
import { defaultSettings, normalizeCity, normalizeSettings } from '@/features/settings/settings'

describe('normalizeSettings', () => {
  it('returns complete defaults for missing input', () => {
    const settings = normalizeSettings(undefined)
    expect(settings.version).toBe(1)
    expect(settings.language).toBe('auto')
    expect(settings.clock).toEqual({
      timezone: 'local',
      use24h: true,
      showSeconds: false,
      showGreeting: true,
    })
    expect(settings.appearance).toEqual({
      theme: 'auto',
      palette: 'lapis',
      customColor: null,
      wallpaperId: 'ambient',
      dim: 'medium',
      pattern: true,
      fontFamily: 'editorial',
      fontSize: 'default',
    })
    expect(settings.weather).toEqual({ enabled: false, city: null, units: 'metric' })
    expect(settings.markets).toEqual({
      enabled: false,
      source: 'iran',
      base: 'USD',
      quotes: ['EUR', 'GBP', 'JPY'],
      assets: ['dollar', 'euro', 'gold', 'coin'],
    })
    expect(settings.reading.maxItems).toBe(6)
    expect(settings.links.showBookmarks).toBe(false)
    expect(settings.network.enabled).toBe(false)
    expect(settings.weekStart).toBe('auto')
    expect(settings.weekendDays).toEqual([0, 6])
    expect(settings.companion.kind).toBe('cat')
  })

  it('uses the default pet name that matches the chosen language', () => {
    expect(normalizeSettings({ language: 'fa' }).companion.name).toBe('موچی')
    expect(normalizeSettings({ language: 'en' }).companion.name).toBe('Mochi')
  })

  it('rejects junk values and falls back per field', () => {
    const settings = normalizeSettings({
      language: 'klingon',
      userName: '  Sara\u0000  ',
      calendarPrimary: 'mayan',
      clock: { timezone: 'Mars/Olympus', use24h: 'yes', showSeconds: 1, showGreeting: false },
      search: { engine: 'altavista', customTemplate: 'javascript:alert(%s)' },
      appearance: {
        theme: 'neon',
        palette: 'rainbow',
        customColor: 'magenta',
        wallpaperId: 'photo',
        dim: 'max',
        pattern: 0,
        fontFamily: 'comic',
        fontSize: 'giant',
      },
      reading: { maxItems: 999 },
      weekendDays: [1, 'x', 1, 9, -1, 2.5, 6],
      companion: { name: '', kind: 'dragon' },
      links: { showBookmarks: 'true' },
      network: { enabled: 'true' },
    })
    expect(settings.language).toBe('auto')
    expect(settings.userName).toBe('Sara')
    expect(settings.calendarPrimary).toBe('auto')
    expect(settings.clock.timezone).toBe('local')
    expect(settings.clock.use24h).toBe(true)
    expect(settings.clock.showSeconds).toBe(false)
    expect(settings.clock.showGreeting).toBe(false)
    expect(settings.search.engine).toBe('duckduckgo')
    expect(settings.search.customTemplate).toBe('')
    expect(settings.appearance.theme).toBe('auto')
    expect(settings.appearance.palette).toBe('lapis')
    expect(settings.appearance.customColor).toBeNull()
    expect(settings.appearance.wallpaperId).toBe('ambient')
    expect(settings.appearance.dim).toBe('medium')
    expect(settings.appearance.pattern).toBe(true)
    expect(settings.appearance.fontFamily).toBe('editorial')
    expect(settings.appearance.fontSize).toBe('default')
    expect(settings.reading.maxItems).toBe(12)
    expect(settings.weekendDays).toEqual([1, 6])
    expect(settings.companion.name).toBe('Mochi')
    expect(settings.companion.kind).toBe('cat')
    expect(settings.links.showBookmarks).toBe(false)
    expect(settings.network.enabled).toBe(false)
  })

  it('keeps valid custom values', () => {
    const settings = normalizeSettings({
      language: 'fa',
      userName: 'سارا',
      calendarPrimary: 'jalali',
      clock: { timezone: 'Asia/Tehran', use24h: false, showSeconds: true, showGreeting: true },
      search: { engine: 'custom', customTemplate: 'https://search.example/?q=%s' },
      appearance: {
        theme: 'light',
        palette: 'dusk',
        customColor: '#3AB',
        wallpaperId: 'dusk',
        dim: 'deep',
        pattern: false,
        fontFamily: 'vazirmatn',
        fontSize: 'large',
      },
      reading: { maxItems: 9 },
      weekStart: 0,
      weekendDays: [5, 4, 5],
      companion: { name: 'ماشی', kind: 'dog' },
      links: { showBookmarks: true },
      network: { enabled: true },
    })
    expect(settings.language).toBe('fa')
    expect(settings.userName).toBe('سارا')
    expect(settings.calendarPrimary).toBe('jalali')
    expect(settings.clock.timezone).toBe('Asia/Tehran')
    expect(settings.clock.use24h).toBe(false)
    expect(settings.search).toEqual({
      engine: 'custom',
      customTemplate: 'https://search.example/?q=%s',
    })
    expect(settings.appearance).toEqual({
      theme: 'light',
      palette: 'dusk',
      customColor: '#33aabb',
      wallpaperId: 'dusk',
      dim: 'deep',
      pattern: false,
      fontFamily: 'vazirmatn',
      fontSize: 'large',
    })
    expect(settings.reading.maxItems).toBe(9)
    expect(settings.weekStart).toBe(0)
    expect(settings.weekendDays).toEqual([4, 5])
    expect(settings.companion.name).toBe('ماشی')
    expect(settings.companion.kind).toBe('dog')
    expect(settings.links.showBookmarks).toBe(true)
    expect(settings.network.enabled).toBe(true)
  })

  it('accepts a cockatiel companion and round-trips it', () => {
    const settings = normalizeSettings({ companion: { name: 'Koko', kind: 'cockatiel' } })
    expect(settings.companion).toEqual({ name: 'Koko', kind: 'cockatiel' })
    expect(normalizeSettings(settings).companion.kind).toBe('cockatiel')
  })

  it('normalizes week start and preserves auto or any weekday', () => {
    expect(defaultSettings('en').weekStart).toBe('auto')
    expect(defaultSettings('fa').weekStart).toBe('auto')
    expect(normalizeSettings({ weekStart: 'auto' }).weekStart).toBe('auto')
    for (const day of [0, 1, 2, 3, 4, 5, 6]) {
      expect(normalizeSettings({ weekStart: day }).weekStart).toBe(day)
    }
    for (const invalid of ['monday', '0', 7, -1, 1.5, null, {}]) {
      expect(normalizeSettings({ weekStart: invalid }).weekStart).toBe('auto')
    }
  })

  it('defaults weekend days by language and preserves an intentional empty list', () => {
    expect(defaultSettings('en').weekendDays).toEqual([0, 6])
    expect(defaultSettings('fa').weekendDays).toEqual([4, 5])
    expect(normalizeSettings({ language: 'fa' }).weekendDays).toEqual([4, 5])
    expect(normalizeSettings({ language: 'en' }).weekendDays).toEqual([0, 6])
    expect(normalizeSettings({ language: 'en', weekendDays: [] }).weekendDays).toEqual([])
    expect(normalizeSettings({ language: 'en', weekendDays: ['bad'] }).weekendDays).toEqual([0, 6])
    expect(normalizeSettings({ language: 'en', weekendDays: 'friday' }).weekendDays).toEqual([0, 6])
  })

  it('normalizes weather city and requires a city before weather can be enabled', () => {
    expect(
      normalizeSettings({
        weather: { enabled: true, units: 'imperial', city: null },
      }).weather,
    ).toEqual({ enabled: false, city: null, units: 'imperial' })

    const city = normalizeCity({
      name: 'Tehran',
      admin1: 'Tehran',
      country: 'Iran',
      countryCode: 'ir',
      latitude: 35.69,
      longitude: 51.42,
      timezone: 'Asia/Tehran',
    })
    expect(city).toMatchObject({ name: 'Tehran', countryCode: 'IR', timezone: 'Asia/Tehran' })
    const settings = normalizeSettings({ weather: { enabled: true, city, units: 'metric' } })
    expect(settings.weather.enabled).toBe(true)
    expect(settings.weather.city?.name).toBe('Tehran')

    expect(normalizeCity({ name: 'Bad', country: 'X', latitude: 200, longitude: 0 })).toBeNull()
    expect(normalizeCity({ name: '', country: 'X', latitude: 1, longitude: 1 })).toBeNull()
    expect(
      normalizeCity({ name: 'Nowhere', country: 'X', latitude: 1, longitude: 1, timezone: 'Nope' })
        ?.timezone,
    ).toBe('UTC')
  })

  it('sanitizes market pairs and Iran market assets', () => {
    const settings = normalizeSettings({
      markets: {
        enabled: true,
        source: 'global',
        base: 'eur',
        quotes: ['usd', 'USD', 'eur', 'gbp', 'jpy', 'chf', 'bad'],
        assets: ['dollar', 'nope', 'dollar', 'gold', 'euro', 'coin', 'tether'],
      },
    })
    expect(settings.markets.source).toBe('global')
    expect(settings.markets.base).toBe('EUR')
    expect(settings.markets.quotes).toEqual(['USD', 'GBP', 'JPY', 'CHF'])
    expect(settings.markets.assets).toEqual(['dollar', 'gold', 'euro', 'coin'])

    const fallback = normalizeSettings({
      markets: { source: 'mars', base: 'EUR', quotes: ['EUR', 'x'], assets: [] },
    })
    expect(fallback.markets.source).toBe('iran')
    expect(fallback.markets.quotes.length).toBeGreaterThan(0)
    expect(fallback.markets.quotes).not.toContain('EUR')
    expect(fallback.markets.assets).toEqual(['dollar', 'euro', 'gold', 'coin'])
  })

  it('defaultSettings and normalizeSettings agree for each language', () => {
    expect(normalizeSettings(defaultSettings('fa'))).toEqual(defaultSettings('fa'))
    expect(normalizeSettings(defaultSettings('en'))).toEqual(defaultSettings('en'))
  })
})
