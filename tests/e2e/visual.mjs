import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const BASE = 'http://127.0.0.1:4173/newtab.html'
const OUT = 'docs/screenshots'
mkdirSync(OUT, { recursive: true })

function makeSettings(overrides = {}) {
  return {
    version: 1,
    language: 'auto',
    userName: '',
    clock: { timezone: 'local', use24h: true, showSeconds: false, showGreeting: true },
    search: { engine: 'duckduckgo', customTemplate: '' },
    appearance: {
      theme: 'auto',
      palette: 'lapis',
      wallpaperId: 'ambient',
      dim: 'medium',
      pattern: true,
    },
    weather: { enabled: false, city: null, units: 'metric' },
    markets: {
      enabled: false,
      source: 'iran',
      base: 'USD',
      quotes: ['EUR', 'GBP', 'JPY'],
      assets: ['dollar', 'euro', 'gold', 'coin'],
    },
    reading: { maxItems: 6 },
    calendarPrimary: 'auto',
    companion: { name: 'Mochi', kind: 'cat' },
    links: { showBookmarks: false },
    network: { enabled: false },
    ...overrides,
  }
}

function demoSeed(lang = 'en') {
  const now = Date.now()
  const fa = lang === 'fa'
  const city = fa
    ? {
        name: 'تهران',
        admin1: 'تهران',
        country: 'ایران',
        countryCode: 'IR',
        latitude: 35.6892,
        longitude: 51.389,
        timezone: 'Asia/Tehran',
      }
    : {
        name: 'Tehran',
        admin1: 'Tehran',
        country: 'Iran',
        countryCode: 'IR',
        latitude: 35.6892,
        longitude: 51.389,
        timezone: 'Asia/Tehran',
      }
  const settings = makeSettings({
    language: lang === 'fa' ? 'fa' : 'en',
    weather: { enabled: true, city, units: 'metric' },
    markets: {
      enabled: true,
      source: 'iran',
      base: 'USD',
      quotes: ['EUR', 'GBP', 'JPY'],
      assets: ['dollar', 'euro', 'gold', 'coin'],
    },
    companion: { name: fa ? 'موچی' : 'Mochi', kind: fa ? 'cat' : 'dog' },
    network: { enabled: true },
  })
  const networkCache = {
    version: 1,
    key: 'ip',
    fetchedAt: now,
    data: { ip: '46.100.12.145', latencyMs: 38 },
  }
  const weatherCache = {
    version: 1,
    key: '35.689,51.389|metric',
    fetchedAt: now,
    data: {
      temperature: 14.2,
      apparent: 12.1,
      humidity: 41,
      windSpeed: 9.3,
      weatherCode: 1,
      isDay: true,
      high: 17.1,
      low: 7.9,
    },
  }
  const iranMarketCache = {
    version: 1,
    key: 'iran',
    fetchedAt: now,
    data: {
      date: '1405/10/05',
      time: '19:38',
      rates: {
        dollar: 286200,
        euro: 307920,
        gold: 24690400,
        coin: 248690000,
        tether: 290288,
        pound: 367320,
      },
      changes: {
        dollar: -1.23,
        euro: -1.07,
        gold: -0.98,
        coin: -1.18,
        tether: 0,
        pound: -1.08,
      },
    },
  }
  const marketsCache = {
    version: 1,
    key: 'USD|EUR,GBP,JPY',
    fetchedAt: now,
    series: {
      base: 'USD',
      latestDate: '2026-12-24',
      pairs: [
        {
          quote: 'EUR',
          rate: 0.935,
          previous: 0.9339,
          changePct: 0.12,
          spark: [0.9212, 0.9242, 0.9299, 0.9317, 0.9342, 0.9336, 0.9342, 0.934, 0.9355, 0.9346, 0.935],
        },
        {
          quote: 'GBP',
          rate: 0.7828,
          previous: 0.7834,
          changePct: -0.08,
          spark: [0.7685, 0.7718, 0.7768, 0.7797, 0.7837, 0.7828, 0.7815, 0.7821, 0.7821, 0.7832, 0.7828],
        },
        {
          quote: 'JPY',
          rate: 161.95,
          previous: 161.45,
          changePct: 0.31,
          spark: [159.8, 160.4, 161.2, 161.0, 160.8, 161.4, 161.6, 161.5, 161.7, 161.6, 161.95],
        },
      ],
    },
  }
  const feeds = fa
    ? [
        { id: 'feed_zoomit', url: 'https://www.zoomit.ir/feed/', origin: 'https://www.zoomit.ir', title: 'زومیت', addedAt: new Date(now - 86400000 * 9).toISOString() },
        { id: 'feed_bbcfa', url: 'https://feeds.bbci.co.uk/persian/rss.xml', origin: 'https://feeds.bbci.co.uk', title: 'بی‌بی‌سی فارسی', addedAt: new Date(now - 86400000 * 6).toISOString() },
        { id: 'feed_tarjoman', url: 'https://tarjomaan.com/feed/', origin: 'https://tarjomaan.com', title: 'ترجمان', addedAt: new Date(now - 86400000 * 4).toISOString() },
      ]
    : [
        { id: 'feed_verge', url: 'https://www.theverge.com/rss/index.xml', origin: 'https://www.theverge.com', title: 'The Verge', addedAt: new Date(now - 86400000 * 9).toISOString() },
        { id: 'feed_bbc', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', origin: 'https://feeds.bbci.co.uk', title: 'BBC World', addedAt: new Date(now - 86400000 * 6).toISOString() },
        { id: 'feed_aeon', url: 'https://aeon.co/feed.rss', origin: 'https://aeon.co', title: 'Aeon Essays', addedAt: new Date(now - 86400000 * 4).toISOString() },
      ]
  const feedCache = {
    version: 1,
    entries: Object.fromEntries(
      feeds.map((feed, index) => [
        feed.id,
        {
          fetchedAt: now,
          error: false,
          items: fa
            ? [
                index === 0
                  ? { id: 'fa-0', title: 'بازگشت آرام RSS به میز کار', link: 'https://example.com/fa-0', publishedAt: new Date(now - 2 * 3600000).toISOString(), summary: 'چرا قدیمی‌ترین قالب وب باز هم تازه‌ترین راه برای خواندن است.' }
                  : index === 1
                    ? { id: 'fa-1', title: 'شهرها چطور برای آرامش طراحی می‌شوند', link: 'https://example.com/fa-1', publishedAt: new Date(now - 5 * 3600000).toISOString(), summary: 'خیابان‌های کندتر، درخت‌های بیشتر و پایان عجله‌های روزمره.' }
                    : { id: 'fa-2', title: 'راهنمای کوتاه برای کمتر انجام دادن', link: 'https://example.com/fa-2', publishedAt: new Date(now - 26 * 3600000).toISOString(), summary: 'دربارهٔ توجه، بی‌کاری و فشار بی‌دلیل برای مفید بودن.' },
              ]
            : [
                index === 0
                  ? { id: 'en-0', title: 'The quiet comeback of RSS', link: 'https://example.com/en-0', publishedAt: new Date(now - 2 * 3600000).toISOString(), summary: "Why the open web's oldest feed format is finding a new generation of readers." }
                  : index === 1
                    ? { id: 'en-1', title: 'Cities are redesigning streets for calm', link: 'https://example.com/en-1', publishedAt: new Date(now - 5 * 3600000).toISOString(), summary: 'Low speeds, more trees, and the end of the commute as a race.' }
                    : { id: 'en-2', title: 'A field guide to doing less', link: 'https://example.com/en-2', publishedAt: new Date(now - 26 * 3600000).toISOString(), summary: 'On attention, idleness, and the unreasonable pressure to be productive.' },
              ],
        },
      ]),
    ),
  }
  const today = new Date()
  const key = (offset) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const moodHistory = {
    [key(-6)]: 3,
    [key(-5)]: 4,
    [key(-4)]: 4,
    [key(-3)]: 3,
    [key(-2)]: 5,
    [key(-1)]: 4,
    [key(0)]: 4,
  }
  const companion = {
    version: 1,
    adoptedAt: key(-14),
    moodHistory,
    pets: 23,
  }
  const notes = {
    version: 1,
    activeTab: 'notes',
    note: fa
      ? 'یادآوری: شنبه با مینا تماس بگیرم.\nخرید هفتگی:\n- نان تازه\n- میوه و سبزیجات\n- چای'
      : 'Call the plumber on Monday.\nWeekly errands:\n- Fresh bread from the bakery\n- Fruit and vegetables\n- Pick up the dry cleaning',
    todos: fa
      ? [
          { id: 'demo-t1', text: 'پرداخت قبض برق', done: false },
          { id: 'demo-t2', text: 'پاسخ به پیام سارا', done: true },
          { id: 'demo-t3', text: 'رزرو وقت دندان‌پزشکی', done: false },
        ]
      : [
          { id: 'demo-t1', text: 'Pay the electricity bill', done: false },
          { id: 'demo-t2', text: 'Reply to Sara about the trip', done: true },
          { id: 'demo-t3', text: 'Book a dentist appointment', done: false },
        ],
  }
  return {
    settings,
    extra: {
      'raha.cache.weather': weatherCache,
      'raha.cache.markets': marketsCache,
      'raha.cache.iranMarket': iranMarketCache,
      'raha.cache.network': networkCache,
      'raha.feeds': { version: 1, items: feeds },
      'raha.cache.feeds': feedCache,
      'raha.companion': companion,
      'raha.notes': notes,
    },
  }
}

const browser = await chromium.launch({ headless: true })
const allErrors = []

async function open(seed, { width = 1440, height = 900, colorScheme = 'light' } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme,
  })
  const page = await context.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('favicon')) allErrors.push(m.text())
  })
  page.on('pageerror', (e) => allErrors.push(`PAGEERROR ${e.message}`))
  if (seed) {
    const data = { 'raha.settings': seed.settings, ...seed.extra }
    await page.addInitScript((entries) => {
      for (const [key, value] of Object.entries(entries)) {
        localStorage.setItem(`raha.preview.${key}`, JSON.stringify(value))
      }
    }, data)
  }
  await page.goto(BASE)
  await page.waitForTimeout(650)
  return { context, page }
}

async function shot(page, name) {
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log('shot', name)
}

// A. First-run light (default auto -> light in this environment)
{
  const { context, page } = await open(null, { colorScheme: 'light' })
  await shot(page, '01-first-run-light')
  await context.close()
}

// B. First-run dark
{
  const { context, page } = await open(null, { colorScheme: 'dark' })
  await shot(page, '02-first-run-dark')
  await context.close()
}

// C. Lapis & Brass dark with demo data
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'dark'
  demo.settings.appearance.palette = 'lapis'
  demo.settings.appearance.wallpaperId = 'ambient'
  const { context, page } = await open(demo, { colorScheme: 'dark' })
  await shot(page, '03-lapis-dark-en')
  await context.close()
}

// D. Dusk Glass dark with demo data
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'dark'
  demo.settings.appearance.palette = 'dusk'
  demo.settings.appearance.wallpaperId = 'dusk'
  const { context, page } = await open(demo, { colorScheme: 'dark' })
  await shot(page, '04-dusk-dark-en')
  await context.close()
}

// E. Porcelain Ink light with demo data and golestan wallpaper
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'light'
  demo.settings.appearance.palette = 'porcelain'
  demo.settings.appearance.wallpaperId = 'golestan'
  const { context, page } = await open(demo, { colorScheme: 'light' })
  await shot(page, '05-porcelain-light-en')
  await context.close()
}

// F. Golestan dark Persian RTL with demo data
{
  const demo = demoSeed('fa')
  demo.settings.appearance.theme = 'dark'
  demo.settings.appearance.palette = 'golestan'
  demo.settings.appearance.wallpaperId = 'golestan'
  const { context, page } = await open(demo, { colorScheme: 'dark' })
  await shot(page, '06-golestan-dark-fa')
  await context.close()
}

// G. Golestan light Persian RTL (first run, no demo data)
{
  const settings = makeSettings({
    language: 'fa',
    companion: { name: 'موچی' },
    appearance: { theme: 'light', palette: 'golestan', wallpaperId: 'dawn', dim: 'medium', pattern: true },
  })
  const { context, page } = await open({ settings }, { colorScheme: 'light' })
  await shot(page, '07-fa-light-first-run')
  await context.close()
}

// H. Edit mode
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'dark'
  const { context, page } = await open(demo, { colorScheme: 'dark' })
  await page.locator('.top-ctrl:not(.top-ctrl-focus)').first().click()
  await shot(page, '08-edit-mode-dark')
  await context.close()
}

// I. Settings tabs (dark EN, demo data)
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'dark'
  const { context, page } = await open(demo, { colorScheme: 'dark' })
  await page.locator('.top-ctrl:not(.top-ctrl-focus)').nth(1).click()
  await page.waitForTimeout(250)
  await shot(page, '09-settings-general')
  await page.locator('.settings-tab').nth(1).click()
  await shot(page, '10-settings-appearance')
  await page.locator('.settings-tab').nth(2).click()
  await shot(page, '11-settings-widgets')
  await page.locator('.settings-tab').nth(3).click()
  await shot(page, '12-settings-privacy')
  await page.locator('.settings-tab').nth(4).click()
  await shot(page, '13-settings-data')
  await context.close()
}

// J. Dialogs
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'light'
  demo.settings.appearance.palette = 'porcelain'
  const { context, page } = await open(demo, { colorScheme: 'light' })
  await page.locator('[data-widget="clock"] .clock-tz-btn').click()
  await shot(page, '14-dialog-clock')
  await page.keyboard.press('Escape')
  await page.locator('[data-widget="weather"] .widget-actions .icon-btn').nth(1).click()
  await shot(page, '15-dialog-weather')
  await page.keyboard.press('Escape')
  await page.locator('[data-widget="links"] .chip').click()
  await shot(page, '16-dialog-links')
  await page.keyboard.press('Escape')
  await page.locator('[data-widget="reading"] .widget-actions .chip').click()
  await shot(page, '17-dialog-feeds')
  await page.keyboard.press('Escape')
  await page.locator('[data-widget="markets"] .widget-actions .icon-btn').nth(1).click()
  await shot(page, '18-dialog-markets')
  await page.keyboard.press('Escape')
  await page.locator('[data-widget="companion"] .companion-edit').click()
  await shot(page, '19-dialog-companion')
  await context.close()
}

// K. 1280x800 + 900 width
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'dark'
  const { context, page } = await open(demo, { width: 1280, height: 800, colorScheme: 'dark' })
  await shot(page, '20-lapis-dark-1280')
  await context.close()
}

// L. Sakura dark EN
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'dark'
  demo.settings.appearance.palette = 'sakura'
  demo.settings.appearance.wallpaperId = 'ambient'
  const { context, page } = await open(demo, { colorScheme: 'dark' })
  await shot(page, '21-sakura-dark-en')
  await context.close()
}

// M. Emerald light EN
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'light'
  demo.settings.appearance.palette = 'emerald'
  demo.settings.appearance.wallpaperId = 'dusk'
  const { context, page } = await open(demo, { colorScheme: 'light' })
  await shot(page, '22-emerald-light-en')
  await context.close()
}

// N. Ultraviolet dark FA
{
  const demo = demoSeed('fa')
  demo.settings.appearance.theme = 'dark'
  demo.settings.appearance.palette = 'violet'
  demo.settings.appearance.wallpaperId = 'golestan'
  const { context, page } = await open(demo, { colorScheme: 'dark' })
  await shot(page, '23-violet-dark-fa')
  await context.close()
}

// O. Crimson light EN
{
  const demo = demoSeed('en')
  demo.settings.appearance.theme = 'light'
  demo.settings.appearance.palette = 'crimson'
  demo.settings.appearance.wallpaperId = 'dawn'
  const { context, page } = await open(demo, { colorScheme: 'light' })
  await shot(page, '24-crimson-light-en')
  await context.close()
}

console.log('ERRORS', JSON.stringify(allErrors, null, 1))
await browser.close()
