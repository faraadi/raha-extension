# Data model

Everything Raha persists, where it lives, what limits apply, and how values are validated. Types in code are the source of truth; this file explains the contract and the reasoning behind each slice. For runtime flow see [`ARCHITECTURE.md`](ARCHITECTURE.md).

## 1. Storage locations

| Backend | Used when | Details |
| --- | --- | --- |
| `chrome.storage.local` | Real extension | Keys prefixed `raha.` — settings, layout, links, feeds, companion, notes, focus, and six cache keys. `onChanged` events keep open tabs in sync. |
| IndexedDB database `raha`, version 1, object store `wallpapers` | Real extension and preview | One key: `custom` → `{ blob: Blob, width: number, height: number }`. No other records. Created by `src/lib/idb.ts`. |
| `localStorage` keys `raha.preview.<sliceKey>` | Preview mode (no `chrome.storage`) | Used by Playwright and the static preview. An in-memory Map is the fallback when `localStorage` throws. Same-tab change events use `window` CustomEvent `raha-storage:<sliceKey>`; cross-tab uses native `storage` events. |

Preview keys look like `raha.preview.raha.settings`, `raha.preview.raha.cache.weather`, etc. There is no `raha.ui` key and no session storage.

## 2. Storage slice keys

| Constant | Key string | Value | Normalizer | Backup? |
| --- | --- | --- | --- | --- |
| `SETTINGS_KEY` | `raha.settings` | `Settings` | `normalizeSettings` (`settings.ts`) | yes |
| `LAYOUT_KEY` | `raha.layout` | `LayoutState` | `normalizeLayout` (`grid-engine.ts`, re-exported by `layout-store.ts`) | yes |
| `LINKS_KEY` | `raha.links` | `LinksState` | `normalizeLinks` (`links-store.ts`) | yes |
| `FEEDS_KEY` | `raha.feeds` | `FeedsState` | `normalizeFeeds` (`feeds-store.ts`) | yes |
| `COMPANION_KEY` | `raha.companion` | `CompanionState` | `normalizeCompanion(raw, todayKey)` (`companion-store.ts`) | yes |
| `NOTES_KEY` | `raha.notes` | `NotesState` | `normalizeNotes` (`notes-store.ts`) | yes |
| `FOCUS_KEY` | `raha.focus` | `FocusState` | `normalizeFocusState` (`focus-store.ts`) | yes (optional for older backups) |
| `WEATHER_CACHE_KEY` | `raha.cache.weather` | `WeatherCache \| null` | `normalizeWeatherCache` (`weather-api.ts`) | no |
| `MARKETS_CACHE_KEY` | `raha.cache.markets` | `MarketsCache \| null` | `normalizeMarketsCache` (`frankfurter.ts`) | no |
| `IRAN_MARKET_CACHE_KEY` | `raha.cache.iranMarket` | `IranMarketCache \| null` | `normalizeIranMarketCache` (`iran-market.ts`) | no |
| `CURRENCIES_CACHE_KEY` | `raha.cache.currencies` | `CurrenciesCache \| null` | `normalizeCurrenciesCache` (`frankfurter.ts`) | no |
| `FEEDS_CACHE_KEY` | `raha.cache.feeds` | `FeedCache` | `normalizeFeedCache` (`feeds-store.ts`) | no |
| `NETWORK_CACHE_KEY` | `raha.cache.network` | `NetworkCache \| null` | `normalizeNetworkCache` (`network-api.ts`) | no |

Custom wallpaper lives in IndexedDB (above), not under a storage key; `Settings.appearance.wallpaperId === 'custom'` references it. `raha.cache.*` keys are removed by the Privacy panel's "Clear online caches" and by `applyBackupImport`; `resetAllData` removes **all** `raha.*` keys and the IDB entry.

## 3. Settings

```ts
interface Settings {
  version: 1
  language: 'auto' | 'en' | 'fa'              // default 'auto'
  userName: string                             // default '', max 24 after clean
  calendarPrimary: 'auto' | 'gregorian' | 'jalali' // default 'auto'
  weekStart: 'auto' | 0 | 1 | 2 | 3 | 4 | 5 | 6 // default 'auto'; 0=Sun..6=Sat, auto uses Monday en / Saturday fa
  weekendDays: number[]                         // unique JS weekdays 0=Sun..6=Sat sorted; default [0,6] en / [4,5] fa (empty allowed)
  clock: {
    timezone: 'local' | string                 // IANA zone or 'local' (default)
    use24h: boolean                            // default true
    showSeconds: boolean                       // default false
    showGreeting: boolean                      // default true
  }
  search: {
    engine: 'duckduckgo'|'google'|'brave'|'startpage'|'ecosia'|'bing'|'wikipedia'|'custom' // default duckduckgo
    customTemplate: string                     // default ''; valid HTTPS template containing %s or ''
  }
  appearance: {
    theme: 'auto' | 'light' | 'dark'           // default 'auto'
    palette: 'lapis' | 'dusk' | 'golestan' | 'porcelain' | 'sakura' | 'emerald' | 'violet' | 'crimson' // default 'lapis'
    customColor: string | null                  // optional #rrggbb custom accent; overrides palette accent + scene tokens when set
    wallpaperId: 'ambient' | 'dusk' | 'golestan' | 'dawn' | 'minimal' | 'custom' // default 'ambient'
    dim: 'soft' | 'medium' | 'deep'            // default 'medium'
    pattern: boolean                           // default true; only has visible effect on scenes that support it
    fontFamily: 'editorial' | 'manrope' | 'vazirmatn' | 'instrument' | 'lora' | 'fraunces' | 'dmsans' | 'rubik' // default 'editorial'; sets html[data-font]
    fontSize: 'small' | 'default' | 'large'    // default 'default'; sets html[data-font-size] and --font-scale (0.9 / 1 / 1.1)
  }
  weather: {
    enabled: boolean                           // default false
    city: City | null                          // default null
    units: 'metric' | 'imperial'               // default 'metric'
  }
  markets: {
    enabled: boolean                           // default false
    source: 'iran' | 'global'                  // default 'iran'
    base: string                               // 3 uppercase letters, default 'USD' (global source)
    quotes: string[]                           // 1..4 unique 3-letter codes, excluding base; default ['EUR','GBP','JPY']
    assets: string[]                           // 1..4 unique Iran asset keys; default ['dollar','euro','gold','coin']
  }
  reading: { maxItems: number }                // integer clamped 3..12, default 6
  companion: {
    name: string                               // default localized: 'Mochi' (en) / 'موچی' (fa), max 24
    kind: 'cat' | 'dog' | 'cockatiel'          // default 'cat'
  }
  links: { showBookmarks: boolean }            // default false; mirrors granted bookmarks permission
  network: { enabled: boolean }                // default false; Network widget opt-in (also needs api.ipmyp.ir host permission)
}

interface City {
  name: string                                 // required, non-empty, ≤80
  admin1?: string                              // optional ≤80
  country: string                              // ≤80 (can be empty if upstream has none)
  countryCode?: string                         // optional 2 uppercase letters
  latitude: number                             // finite, −90..90
  longitude: number                            // finite, −180..180
  timezone: string                             // valid IANA id, else 'UTC'
}
```

`normalizeSettings(raw)` rules (`src/features/settings/settings.ts`):

- Non-object input → `defaultSettings` (with the default pet name matching the resolved language when `language` is explicit en/fa; otherwise browser language via `resolveLanguage`).
- Unknown enum values fall back to defaults per field; booleans only accept booleans; `userName` and companion name are control-character-stripped, trimmed and truncated; empty companion name uses the localized default.
- `clock.timezone`: `'local'` or valid IANA zone, otherwise `'local'`.
- `search.customTemplate`: kept only if `validateCustomTemplate` returns a valid HTTPS template containing `%s`; otherwise `''`. Invalid engine id → `'duckduckgo'`.
- `weather.enabled` can only be `true` when `weather.city` normalizes to a valid city. The city's timezone falls back to `'UTC'` if invalid. Weather does **not** require a clock timezone sync; that's an explicit checkbox in the dialog.
- `markets.source` is `'iran'` or `'global'` (`MARKET_SOURCES`), default `'iran'`; invalid values fall back. `markets.base` must match `/^[A-Z]{3}$/` after uppercasing; otherwise `'USD'`. Quotes are uppercased, filtered to 3-letter codes, deduplicated, exclude the base, truncated to 4; if none remain, the first two codes from `BUILTIN_CURRENCIES` other than the base are used. `markets.assets` are filtered to `IRAN_MARKET_ASSETS`, deduplicated, capped at 4, and fall back to `DEFAULT_IRAN_ASSETS` (`['dollar','euro','gold','coin']`) when no valid entries remain. Global and Iran settings are normalized independently and preserved when switching source. Iran source fetching also requires the optional `https://nerkh.jahankhahan.shop/*` host permission; if missing while enabled, `MarketsCard` turns `markets.enabled` off.
- `reading.maxItems` is rounded and clamped 3..12, default 6 on non-finite input.
- `weekStart`: `'auto'` or an integer `0..6` (Sunday=0 through Saturday=6) is preserved; anything else falls back to `'auto'`. `resolveWeekStart(setting, lang)` returns the stored day, or Monday for `en` and Saturday for `fa` when set to `'auto'`; changing language makes `'auto'` follow the new language without changing an explicit day.
- `weekendDays`: when missing/non-array → locale default (`[0,6]` for en, `[4,5]` Thu+Fri for fa); an explicit empty array is preserved (no weekend highlight); entries are filtered to integer `0..6` (Sunday=0), deduplicated and sorted; an array with no valid entries falls back to the locale default.
- `companion.kind` accepts `'cat'`, `'dog'` or `'cockatiel'` (constants `COMPANION_KINDS`), default `'cat'`; invalid values fall back. `companion.name` stays independent of kind.
- `appearance.customColor` accepts `#rgb` or `#rrggbb` (normalized to lowercase `#rrggbb`) or `null`/missing; invalid strings fall back to `null`. While set it overrides the active palette's `--accent*`, `--on-accent` and `--wp-*` scene tokens at runtime with contrast-derived tokens from `src/features/appearance/custom-color.ts` (not stored in CSS files). Selecting any built-in palette clears it to `null`.
- `network.enabled` accepts only a boolean, default `false`. Actual fetching additionally requires the optional `https://api.ipmyp.ir/*` host permission; if that permission is missing while enabled, `NetworkCard` turns the flag back off.
- Defaults use `settings.version = 1`; `version` is ignored when normalizing (no migration layer yet — see §10).

`Theme`, palette, scene, font family and font size constants live in `src/features/appearance/palettes.ts`, `src/features/appearance/fonts.ts` (`FONT_FAMILY_IDS`, `FONT_SIZE_IDS`), `src/features/search/engines.ts` and `settings.ts` (`LANGUAGE_SETTINGS`, `CALENDAR_PRIMARY_MODES`, `WEATHER_UNITS`, `BUILTIN_CURRENCIES`). `applyThemeToDocument` writes `data-theme`, `data-palette`, `data-pattern`, `data-font` and `data-font-size` on `<html>`; when `customColor` is set it also writes the derived `--accent*`, `--on-accent` and `--wp-*` custom properties inline on `<html>` and clears them when unset. When adding an enum value, update both the constant array and the matching type/normalizer; `SETTINGS` normalizers reject unknown values silently.

## 4. Layout

```ts
interface Rect { x: number; y: number; w: number; h: number }        // 0-based grid cells, integers
interface WidgetPlacement extends Rect { visible: boolean }
interface LayoutState { version: 1; widgets: Record<WidgetId, WidgetPlacement> }
type WidgetId = 'clock' | 'weather' | 'calendar' | 'links' | 'reading' | 'markets' | 'companion' | 'network' | 'notes'
```

`WIDGET_IDS` is the canonical order (used for tie-breaks and DOM order during editing). Limits (`WIDGET_LIMITS` in `grid-engine.ts`):

| Widget | Default `(x,y,w,h)` | Min | Max |
| --- | --- | --- | --- |
| clock | 0,0,4,3 | 3×2 | 12×4 |
| weather | 4,0,4,3 | 3×2 | 8×4 |
| calendar | 4,3,4,5 | 3×5 | 6×8 |
| links | 0,3,4,3 | 3×2 | 12×5 |
| reading | 8,0,4,4 | 3×4 | 12×10 |
| markets | 0,6,4,4 | 3×3 | 8×6 |
| companion | 8,4,4,3 | 3×3 | 8×5 |
| network | 4,8,4,2 | 3×2 | 8×4 |
| notes | 8,7,4,3 | 3×3 | 8×6 |

Constants: `GRID_COLS = 12`, `MAX_ROWS = 24`, `ROW_UNIT = 64` (px), `GRID_GAP = 14` (px). Default layout occupies rows 0..9 (10 rows) with three 4-column stacks: clock/links/markets, weather/calendar/network, reading/companion/notes (reading 4 rows, companion 3, notes 3). Visible widgets must not overlap; hidden widgets keep their remembered rect and are ignored for collisions. Existing saved layouts keep their stored geometry; `normalizeLayout` adds missing `notes` at its default rect and pushes overlaps down, so Settings › Widgets › Reset layout adopts the compact 10-row default.

`normalizeLayout(raw)` accepts either `{ version, widgets }` or a bare widget map; missing widgets get defaults; each present placement is clamped to integers/limits/grid bounds (visible defaults true). Visible placements are then packed in `(y, x, WIDGET_IDS order)` order using push-down until no overlaps; if that would exceed 24 rows, the whole layout falls back to `defaultLayout()`. Unknown widget ids are dropped. It is idempotent on valid layouts.

## 5. Links

```ts
interface Shortcut { id: string; title: string; url: string }
interface LinksState { version: 1; items: Shortcut[] }   // MAX_MANUAL_LINKS = 16
```

- Defaults (`defaultLinks()`): `default:gmail` → `https://mail.google.com/`, `default:github` → `https://github.com/`, `default:youtube` → `https://www.youtube.com/`, `default:wikipedia` → `https://www.wikipedia.org/`, `default:duckduckgo` → `https://duckduckgo.com/`. Titles are the Latin brand names.
- `normalizeLinks(raw)`: if `raw` is not an object or `raw.items` is not an array → `defaultLinks()`. An explicit empty array stays empty (deliberately removed defaults stay removed). Each entry: URL normalized via `normalizeHttpUrl` (only `http:`/`https:`; missing scheme gets `https://`; host-like rule); invalid/duplicate URLs dropped; title cleaned, max 80, fallback `displayHost(url)`; id from input (max 80) or `uid('link_')`, duplicate ids replaced; list capped at 16.
- Chrome bookmarks are **not** stored in this slice. `bookmarks.ts` reads Chrome's bookmark tree live: root children are searched for `folderType === 'bookmarks-bar'` (or id `'1'`), falling back to the first root child; recursion collects valid `http(s)` bookmarks up to 24 (`MAX_BOOKMARKS`), mapping id `bm:<chrome id>`, cleaned title (fallback host). Bookmark change events trigger a reload while enabled. `settings.links.showBookmarks` mirrors the optional `bookmarks` permission; if the permission is missing when `LinksCard`/`LinksDialog` mounts, the flag is flipped back to false.

## 6. Feeds and feed cache

```ts
interface Feed { id: string; url: string; origin: string; title?: string; addedAt: string }
interface FeedsState { version: 1; items: Feed[] }            // MAX_FEEDS = 40

interface FeedItem {
  id: string
  title: string            // plain text, ≤200
  link: string             // normalized http(s)
  publishedAt: string | null // ISO string or null
  summary?: string         // plain text, ≤240
}
interface FeedCacheEntry { fetchedAt: number; items: FeedItem[]; error: boolean }
interface FeedCache { version: 1; entries: Record<string, FeedCacheEntry> } // MAX_CACHE_ENTRIES = 60, ≤30 items each
```

- `FeedsState`: `normalizeFeeds` requires `items` array; URLs must start with `https://` (plain http rejected) and normalize cleanly; origin is recomputed from the URL (ignores any stored origin); duplicate URLs dropped; max 40; title optional, cleaned, ≤120; `addedAt` must parse as a date else `new Date().toISOString()`; id from entry (max 80) or `uid('feed_')`. Missing/invalid raw → empty list (no default feeds).
- `FeedCache`: `normalizeFeedCache` walks `raw.entries` (max 60 keys, sliced to 80 chars); per entry `fetchedAt` finite else 0, `items` array up to 30 validated (`title` non-empty plain ≤200, `link` valid http(s), `publishedAt` parsed to ISO or null, `summary` whitespace-collapsed ≤240, id fallback link), `error` boolean. Invalid entries are skipped. Cache entries for removed feeds are deleted explicitly by the dialog; stale entries are harmless.
- **Reading cache semantics (runtime, not just stored shape):** cache is keyed by feed id, not URL. `refreshFeedEntry` returns `{ ok: true, entry }` on parse success or `{ ok: false }` on any failure; `mergeFeedCache(previous, feedId, result)` writes a success entry or, on failure, `{ fetchedAt: Date.now(), items: existing?.items ?? [], error: true }` (so old items survive and the entry counts as attempted for TTL purposes). `removeFeedEntry` deletes one key. `ReadingCard` collects items from all feeds, attaches `feedId`/`feedTitle` (`feed.title || hostOf(feed.url)`), sorts newest-first (null dates last), dedupes by link, then slices `settings.reading.maxItems`.

## 7. Caches (weather, markets, Iran market, currencies, network)

### Weather

```ts
interface WeatherData {
  temperature: number; apparent: number; humidity: number; windSpeed: number
  weatherCode: number; isDay: boolean; high: number; low: number
}
interface WeatherCache { version: 1; key: string; fetchedAt: number; data: WeatherData }
```

- Key: `weatherCacheKey(city, units) = "${lat.toFixed(3)},${lon.toFixed(3)}|${units}"`. A cache whose key does not match current settings is ignored (treated as no cache) and overwritten on the next successful fetch.
- `normalizeWeatherCache` returns `null` unless key is a string, `fetchedAt` is finite > 0 and all numeric data fields are finite; `isDay` is strictly `true`. `isFresh` requires `0 ≤ now − fetchedAt < WEATHER_TTL_MS` (20 min); negative age counts as stale.
- Units are baked into the cached numbers (imperial requests Fahrenheit/mph); changing units changes the key and triggers a fetch.
- Weather is written only by `WeatherCard` (successful fetch) and removed by cache clearing.

### Markets / currencies

```ts
interface MarketPair { quote: string; rate: number | null; previous: number | null; changePct: number | null; spark: number[] }
interface MarketSeries { base: string; latestDate: string | null; pairs: MarketPair[] }
interface MarketsCache { version: 1; key: string; fetchedAt: number; series: MarketSeries }

interface CurrenciesCache { version: 1; fetchedAt: number; currencies: Record<string, string> }
```

- Markets key: `marketsCacheKey(base, quotes) = "${base}|${quotes.join(',')}"` (quote order matters). TTL 6 h (`MARKET_TTL_MS`). Currencies cache TTL 7 days (`CURRENCIES_TTL_MS`).
- `MarketSeries` comes from `parseSeries`: dates in `rates` sorted lexicographically (YYYY-MM-DD); per quote, points with finite positive values; `rate` = latest, `previous` = second-latest or null, `changePct = (rate / previous − 1) × 100` or null, `spark` = last ≤14 values; `latestDate` = max date among all quotes with data. If no quote has data → throws `invalid-series` (treated as fetch error; cache untouched).
- `normalizeMarketsCache`: requires key, finite positive `fetchedAt`, series object with non-empty valid `pairs` (≤8 entries, quote `/^[A-Z]{3}$/`, numeric fields finite or null, spark finite numbers ≤30). `normalizeCurrenciesCache` requires finite `fetchedAt` and at least one valid 3-letter code → trimmed name (≤80).
- Currencies list is fetched only when the Markets edit dialog is open with the Global source selected and its cache is stale or missing; fallback names come from `FALLBACK_CURRENCIES` (30 currencies).

### Iran market

```ts
interface IranMarketData {
  date: string | null                  // API Jalali date, e.g. '1405/10/05'
  time: string | null                  // API local time, e.g. '19:38'
  rates: Record<string, number>        // supported asset key → positive Toman rate
  changes: Record<string, number | null> // supported asset key → percent change or null
}
interface IranMarketCache { version: 1; key: 'iran'; fetchedAt: number; data: IranMarketData }
```

- Key is always `'iran'` (selecting different assets does not invalidate the full snapshot); TTL 10 min (`IRAN_MARKET_TTL_MS`). `date`/`time` are trimmed to 24/16 chars; API `rates` and `change` (percent values) are filtered to keys in `IRAN_MARKET_ASSETS` with finite positive rates, stored internally as `rates`/`changes`; missing/invalid change becomes `null`. `parseIranMarket` accepts the live API `change` map and also the internal cached `changes` map so existing snapshots normalize. At least one valid rate is required (`parseIranMarket` throws `invalid-iran-market` otherwise).
- `normalizeIranMarketCache` requires `key === 'iran'`, finite positive `fetchedAt`, object `data`, and a valid parsed snapshot. `iranMarketCacheFresh` checks the 10-minute TTL. Cache is cleared by “Clear online caches” and backup import; switching source preserves both global and Iran caches.
- Endpoint `https://nerkh.jahankhahan.shop/data/live.json` has no CORS headers (rate values are in Toman); fetch requires optional host permission `https://nerkh.jahankhahan.shop/*`, requested only from user clicks and released on turn-off / switching away from Iran.

### Network

```ts
interface NetworkData { ip: string; latencyMs: number }
interface NetworkCache { version: 1; key: 'ip'; fetchedAt: number; data: NetworkData }
```

- Key is always `'ip'`; TTL 5 min (`NETWORK_TTL_MS`). `fetchedAt` is epoch ms; `latencyMs` is the rounded HTTP round-trip to `https://api.ipmyp.ir/` measured with `performance.now()` (0..120000 accepted, clamped by normalizer; not ICMP ping).
- `normalizeNetworkCache` returns `null` unless `key === 'ip'`, `fetchedAt` is finite > 0, `data.ip` is a valid IPv4 or IPv6 string (trimmed plain-text response) and `latencyMs` is a finite number in range.
- `NetworkCard` writes the cache only on a successful fetch and keeps stale data on failure with a `.data-flag` marker. The cache is cleared by “Clear online caches” and backup import.

## 8. Companion

```ts
type MoodLevel = 1 | 2 | 3 | 4 | 5
interface CompanionState {
  version: 1
  adoptedAt: string                         // local date key YYYY-MM-DD
  moodHistory: Record<string, MoodLevel>    // keyed by effective-timezone date key
  pets: number                              // 0..1_000_000
  lastPettedAt?: number                     // epoch ms
}
```

- `normalizeCompanion(raw, todayKey)`: non-object → `{ version:1, adoptedAt: todayKey, moodHistory:{}, pets:0 }`. `adoptedAt` must be a valid date key not in the future (`todayKey` in the effective timezone), else `todayKey`. Mood entries are kept only when the key is a valid date and the value is one of 1..5, and `pruneMoodHistory` keeps keys whose age relative to `todayKey` is within `[−1, 730]` days (future keys up to one day are tolerated; older than 730 dropped). `pets` is rounded/clamped; `lastPettedAt` kept only if a finite number.
- Initialization: `CompanionCard` waits for the slice to be ready, then checks `readRaw(COMPANION_KEY)`; if it is `undefined` (first ever visit) it writes the current default state so `adoptedAt` is fixed from day one. Guarded with a ref because effects can re-run.
- The card calls `normalizeCompanion` through a `useCallback` depending on `todayKey` (effective time zone + date), so a timezone change that crosses midnight changes which mood is "today". Existing `moodHistory` keys are date strings and remain untouched.
- `withMood(state, todayKey, mood)` writes today's entry and prunes via `pruneMoodHistory`.

## 9. Notes & tasks

```ts
interface TodoItem { id: string; text: string; done: boolean }
interface NotesState {
  version: 1
  activeTab: 'notes' | 'todos'   // default 'notes'
  note: string                    // default '', multiline plain text, max 20,000 chars
  todos: TodoItem[]               // default [], max 200 items, insertion order
}
```

- `normalizeNotes(raw)` (non-object → default empty state): `activeTab` must be `'notes'` or `'todos'`, else `'notes'`. `note` is kept verbatim as user text (leading/trailing whitespace and blank lines preserved), CRLF/CR line endings normalize to LF, tabs and newlines are retained while other C0/DEL control characters are stripped, and it is capped at `MAX_NOTE_LENGTH` (20,000). `todos` must be an array (else empty); entries must be objects with non-blank text: whitespace runs collapse to single spaces, control characters are stripped, text trims and caps at `MAX_TODO_TEXT_LENGTH` (200). `done` is true only when the stored value is `true`; a missing/duplicate id (or id that is not a non-empty string ≤80 chars) gets a fresh `uid('todo_')`; entries are capped at `MAX_TODOS` (200) in order.
- `makeTodo(text)` returns `null` for blank/control-only input, else `{ id: uid('todo_'), text, done: false }` using the same cleanup/cap rules as the normalizer.
- `NotesCard` writes the whole slice functionally on every keystroke/add/toggle/delete through `useStorageSlice(NOTES_KEY, normalizeNotes)`, so text survives reloads and syncs across open tabs via `storage.onChanged`. `activeTab` is persisted too, returning to the same tab after reload.
- No network, no cache, no timers, no background work. Included in backups and erased by reset (`resetAllData` removes all `raha.*` keys).

## 9.1 Focus Mode and sound studio

```ts
interface FocusPrefs {
  focusMinutes: number          // 1..120, default 25
  shortBreakMinutes: number     // 1..60, default 5
  longBreakMinutes: number      // 1..120, default 15
  longBreakEvery: number        // 2..10, default 4
  autoStartBreaks: boolean      // default false
  autoStartFocus: boolean       // default false
  notifications: boolean        // default false; browser Notification API permission must be granted
  notificationSound: boolean    // default true; local three-note chime
  dailyGoalMinutes: number      // 10..720, default 100
}

type FocusPhase = 'focus' | 'short' | 'long'
type FocusStatus = 'idle' | 'running' | 'paused'

interface FocusTimer {
  phase: FocusPhase
  status: FocusStatus
  endsAt: number | null         // epoch ms while running; source of truth for remaining time
  remainingMs: number           // stored remaining when idle/paused; idle syncs to prefs duration
  durationMs: number            // current session snapshot (prefs changes apply to the next session)
  runStartedAt: number | null   // epoch ms of the current running focus segment
  cycleCount: number            // completed focus sessions in this cycle, 0..longBreakEvery-1
  taskId: string | null         // raha.notes todo id selected for the session
  taskLabel: string | null      // label snapshot stored with credited task time
  driver: string | null         // per-page session id that advances a running timer
  driverSeenAt: number          // epoch ms of the last driver heartbeat (8 s stale window)
}

interface DayFocus { focusSeconds: number; sessions: number }
interface TaskFocus { focusSeconds: number; sessions: number; label: string }

interface ActiveSound { volume: number; muted: boolean; enabled: boolean } // volume 0..1
interface SoundMixItem { soundId: SoundId; volume: number; muted: boolean }
interface CustomMix { id: string; name: string; sounds: SoundMixItem[] }

interface FocusState {
  version: 1
  prefs: FocusPrefs
  timer: FocusTimer
  stats: {
    days: Record<string, DayFocus>      // effective-timezone date key YYYY-MM-DD -> totals
    tasks: Record<string, TaskFocus>    // todo id -> accumulated focus time + label snapshot
  }
  sound: {
    masterVolume: number                // 0..1, default 0.8
    active: Partial<Record<SoundId, ActiveSound>> // remembered mix selection; not playing on load
    favorites: SoundId[]
    mixes: CustomMix[]                  // user-saved mixes, up to 20
  }
}
```

- **Timer invariants:** running time is `max(0, endsAt - now)`; the UI derives countdown/progress from `Date.now()` and never counts ticks. `tickFocus` completes a phase only when `now >= endsAt`, credits focus seconds for `[runStartedAt, endsAt]` split across effective-timezone date keys, increments `sessions` for completed focus phases, and moves focus to `short` or `long` using `cycleCount + 1 >= longBreakEvery`. Auto-start only starts the next phase when `now - endsAt < nextDuration`; after a long sleep it transitions to the next phase idle so phantom sessions are not invented. Pause/reset/skip/switch credit only elapsed running focus time; skip never increments `cycleCount`. Focus duration/prefs changes apply to the next session; an idle timer syncs to the new duration immediately. `startTimer`/`pauseTimer`/etc. are pure functions in `timer-engine.ts`.
- **Driver handoff:** `FocusProvider` gives each page instance a random `tab_…` id. Only the driver tab advances the timer and writes completion transitions; `driverSeenAt` heartbeats every 8 seconds while running. A visible/focused/mounted tab claims the driver so a closed or reloaded driver is replaced; non-driver tabs render from storage and catch up if the heartbeat is stale.
- **Stats limits:** `days` keeps at most 400 newest valid date keys (`MAX_FOCUS_DAYS`), each `focusSeconds` clamped 0..172,800 and sessions rounded 0..500; `tasks` keeps at most 300 entries (`MAX_TASK_FOCUS`) with `focusSeconds` clamped 0..100,000,000 and sessions 0..100,000; invalid ids/date keys are dropped; labels are cleaned to 120 chars. Crediting splits intervals with `splitIntervalByDay` and binary-searches the date boundary, so DST/time-zone offsets are respected for the effective time zone (`settings.clock.timezone` via `effectiveTimeZone`).
- **Task integration:** selecting a task only stores its id and current label on the timer; `raha.notes` remains the single task store. Deleted/done tasks clear the selection on the next idle/break render; historical task stats keep their label snapshot and show as a removed task if the live todo is gone. `NotesCard` shows a focus-time badge for a live todo when `stats.tasks[todo.id].focusSeconds >= 60`.
- **Sound state:** sound ids come from `SOUND_IDS` (26 ids across 4 categories). `normalizeSoundState` drops unknown ids, clamps volumes, dedupes favorites/mix ids (custom ids cannot start with `builtin:`), cleans names to 40 chars, caps custom mixes at 20 with 1..8 sounds each, and ignores empty mixes. Built-in mixes live only in `sound-catalog.ts`. `active` is a remembered selection, not playback state; playback always starts paused on a new page load (autoplay policy) and audio voices are never persisted.
- **No network:** Focus Mode makes no requests and adds no manifest permission. `prefs.notifications` only permits calling the browser `Notification` API if permission is already granted; permission is requested from the settings toggle click. `notificationSound` plays a local Web Audio chime.
- **Backup/reset:** `raha.focus` is normalized and included in backups; older backups without `focus` import the default state. `resetAllData` removes it with all `raha.*` keys. Live audio is stopped by provider unmount, not by storage changes.

## 10. Backup format and import validation

```ts
interface BackupFile {
  app: 'raha'
  schema: 1
  exportedAt: string       // ISO timestamp
  data: {
    settings: Settings
    layout: LayoutState
    links: LinksState
    feeds: FeedsState
    companion: CompanionState
    notes: NotesState
    focus: FocusState
    wallpaper: { mime: 'image/webp' | 'image/jpeg' | 'image/png'; dataBase64: string; width: number; height: number } | null
  }
}
```

- Limits: backup file ≤ 12 MB (`MAX_BACKUP_BYTES`, checked by the file input handler before reading), wallpaper decoded ≤ 4 MB (`MAX_BACKUP_WALLPAPER_BYTES`), wallpaper dimensions positive finite ≤ 10 000, base64 strict (`^[A-Za-z0-9+/]+={0,2}$`, length divisible by 4, `atob` must succeed).
- `validateBackup(raw, todayKey)` checks in order: object → `app === 'raha'` (`wrongApp`) → `schema === 1` (`unsupportedSchema`) → `data` object with `settings`, `layout.widgets`, `links.items` (array), `feeds.items` (array), `companion` present and `notes`/`focus` either absent or objects (`invalidData`) → normalize each slice with its normalizer (absent `notes`/`focus` slices from older backups become empty/default states) → validate wallpaper if present (`invalidWallpaper`, `wallpaperTooLarge`, `badBase64`) → if valid: if no wallpaper and `settings.appearance.wallpaperId === 'custom'`, downgrade to `'ambient'`. Returns `{ ok: true, data, summary, wallpaperBlob }` or `{ ok: false, errors[] }`.
- `summary`: `{ shortcuts, feeds, moodDays, todos, hasNote, focusSessions, visibleWidgets, hasWallpaper }` — displayed in the confirmation dialog with localized digits. `todos` is the normalized task count; `hasNote` is true when the note has non-whitespace text; `focusSessions` is the sum of normalized daily completed focus sessions.
- `validateBackupText(text, todayKey)` maps `JSON.parse` failures to `invalidJson`. File read failures (`read`) and oversized files (`fileTooLarge`) are handled by `DataPanel` before parsing.
- `createBackup()` normalizes each slice from `readAllRaha()`; if IDB has a wallpaper ≤ 4 MB it embeds it (`bytesToBase64`, width/height from IDB), otherwise it skips it and downgrades the backup copy's `wallpaperId` to `'ambient'` (live settings are unchanged). Caches, search history (none), and preview-only state are excluded. Notes and tasks are included via `raha.notes`; focus preferences, stats, favorites and mixes via `raha.focus`.
- `applyBackupImport` writes the seven slices (`settings`, `layout`, `links`, `feeds`, `companion`, `notes`, `focus`) via `writeStored`, stores or deletes the IDB wallpaper, dispatches `raha:wallpaper`, clears `raha.cache.*`, and the caller reloads the page.
- All import errors map to `import.error.<code>` keys in both catalogs; UI shows the title `settings.data.importErrorTitle` plus a list.

## 11. Versioning and migrations

- Every slice carries `version: 1`; backup files carry `app: 'raha', schema: 1`. There is currently **no migration framework**: normalizers accept missing/garbage fields and fill defaults.
- Before adding a breaking shape change:
  1. Bump the slice's `version` (and backup `schema` if backup format changes).
  2. Add a pure `migrate<Slice>(raw)` that upgrades old versions before normalization; `readStored` callers currently call `normalize*` directly — wrap or branch inside the owning normalizer (keep the migration pure and tested) or add a `migrate` step in `useStorageSlice`/`readStored`. Document the change here and add fixture tests for the old shape.
  3. Keep `app: 'raha'` and stable key strings; never rename an existing storage key, widget id or message key that is data without a compatibility path. Message keys are type-checked; storage keys and widget ids are plain strings.
- Preview keys don't need migrations across versions (tests use fresh contexts), but `localStorage` may hold old values in a developer's browser; normalizers make this harmless.

## 12. Constants and limits (quick reference)

| Constant | Value | Where |
| --- | --- | --- |
| `GRID_COLS` / `MAX_ROWS` / `ROW_UNIT` / `GRID_GAP` | 12 / 24 / 64 px / 14 px | `layout/grid-engine.ts` |
| `MAX_MANUAL_LINKS` | 16 | `links/links-store.ts` |
| `MAX_BOOKMARKS` | 24 | `links/bookmarks.ts` |
| `MAX_FEEDS` / `MAX_ITEMS_PER_FEED` / `MAX_CACHE_ENTRIES` | 40 / 30 / 60 | `reading/feeds-store.ts` |
| `FEEDS_TTL_MS` | 15 min | `reading/feeds-api.ts` |
| `WEATHER_TTL_MS` | 20 min | `weather/weather-api.ts` |
| `MARKET_TTL_MS` / `CURRENCIES_TTL_MS` | 6 h / 7 days | `markets/frankfurter.ts` |
| `IRAN_MARKET_TTL_MS` | 10 min | `markets/iran-market.ts` |
| `IRAN_MARKET_ASSETS` / defaults | 28 keys; default `dollar,euro,gold,coin` | `markets/market-config.ts` |
| `NETWORK_TTL_MS` | 5 min | `network/network-api.ts` |
| `MAX_MOOD_HISTORY_DAYS` | 730 | `companion/companion-store.ts` |
| `MAX_NOTE_LENGTH` / `MAX_TODO_TEXT_LENGTH` / `MAX_TODOS` | 20,000 / 200 / 200 | `notes/notes-store.ts` |
| `FOCUS_LIMITS` | focus 1..120, short 1..60, long 1..120, every 2..10, goal 10..720 | `focus/focus-store.ts` |
| `MAX_FOCUS_DAYS` / `MAX_TASK_FOCUS` / `MAX_CUSTOM_MIXES` / `MAX_MIX_SOUNDS` / `MAX_MIX_NAME_LENGTH` | 400 / 300 / 20 / 8 / 40 | `focus/focus-store.ts` |
| `DEFAULT_SOUND_VOLUME` / `DEFAULT_MASTER_VOLUME` | 0.6 / 0.8 | `focus/focus-store.ts` |
| `SOUND_IDS` / `BUILT_IN_MIXES` | 26 sounds / 5 mixes | `focus/sound-catalog.ts` |
| `reading.maxItems` | 3..12, default 6 | `settings.ts` |
| `weekStart` default | `'auto'` (Monday en / Saturday fa) | `settings.ts`, `calendar-logic.ts` |
| `weekendDays` default | `[0,6]` en / `[4,5]` fa | `settings.ts` |
| `COMPANION_KINDS` | `['cat', 'dog', 'cockatiel']` | `settings.ts` |
| `MAX_WALLPAPER_UPLOAD_BYTES` / `MAX_WALLPAPER_EDGE` | 12 MB / 2560 px | `appearance/upload.ts` |
| `MAX_BACKUP_BYTES` / `MAX_BACKUP_WALLPAPER_BYTES` | 12 MB / 4 MB | `backup/backup-schema.ts` |
| Backup schema / app id | `1` / `'raha'` | `backup/backup-schema.ts` |
| IDB database / version / store / key | `raha` / 1 / `wallpapers` / `custom` | `lib/idb.ts` |
| Relative-time fallback | ≥ 7 days shows short date | `lib/i18n/format.ts` |
| Settings version | 1 | `settings.ts` |

## 13. Consistency rules for contributors

- **Every read is normalized**; do not consume raw `chrome.storage` values. New keys need a key constant, a type, a normalizer, a unit test for invalid inputs, and registration in backup if appropriate.
- **Writes are whole objects.** No in-place mutation of objects stored in state or storage.
- **Caches are disposable.** Any widget must remain functional when its cache is `null` (show empty/off or refetch). Never put user-authored data only in a cache.
- **Do not store derived data** (e.g., computed sparkline change, formatted labels, timezone-adjusted times) unless it is an external API payload shape that is cached as received/parsed (as with `MarketSeries`/`WeatherData`).
- **Keep secrets out.** There are no API keys today; if a future feature adds one, store it only in `chrome.storage.local` (never sync, never exported by default, never logged) and document it here.
