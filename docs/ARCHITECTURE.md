# Architecture

This document describes how Raha actually works as of version 0.1.0: runtime shape, module boundaries, data flow and recipes for extending it. For exact stored shapes see [`DATA-MODEL.md`](DATA-MODEL.md); per-widget behaviour is in [`WIDGETS.md`](WIDGETS.md); visual rules are in [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md).

## 1. Runtime at a glance

```text
entrypoints/newtab/index.html
  └─ main.tsx  (bootstrap)
       ├─ readStored('raha.settings', normalizeSettings)
       ├─ applyThemeToDocument(settings.appearance)      ← sets data-theme/palette/pattern before first paint
       └─ createRoot('#root').render(<App initialSettings={settings} />)

App
 └─ ErrorBoundary
     └─ SettingsProvider (useStorageSlice raha.settings)
         └─ ThemeProvider (keeps data-theme/palette/pattern + data-theme listener for Auto)
             └─ I18nProvider (lang/dir on <html>, t(), n(), digits())
             └─ FocusProvider (raha.focus slice, timestamp timer, tab title, notifications/chime)
                 └─ SoundStudioProvider (shared AudioEngine, playback transport, mix actions)
                     └─ Page
                         ├─ WallpaperLayer              ← fixed full-viewport background
                         ├─ FocusMode                    ← full-screen overlay when opened from Focus control
                         │    ├─ header + Focus/Sounds/Stats tabs
                         │    ├─ FocusTimerView | SoundLibraryView | FocusStatsView
                         │    └─ FocusSettingsDialog (native modal)
                         ├─ .page-inner                  ← when Focus Mode is closed
                         │    ├─ .top-area: SearchBar + PageControls (Focus / Layout / Settings / Done)
                         │    ├─ .edit-helper           ← only while editing layout
                         │    └─ BentoGrid              ← layout slice from useStorageSlice(LAYOUT_KEY)
                         │         └─ one widget-shell per visible widget → ClockCard, WeatherCard, …, NotesCard
                         │              └─ each widget owns its own config dialog + data slices
                         └─ SettingsDialog (native modal, mounted even when closed)
                              ├─ GeneralPanel
                              ├─ AppearancePanel
                              ├─ WidgetsPanel
                              ├─ PrivacyPanel
                              └─ DataPanel
```

- Focus Mode is an overlay state in `Page`, not a grid widget and not a route. The focus/sound providers stay mounted above `Page`, so closing Focus Mode or switching its tabs does not stop the timer or ambient audio. Page widgets and the SearchBar unmount while Focus Mode is open; all their state is in storage slices. `NotesCard` reads `useFocus().state.stats.tasks` to show per-task focus badges.

- **One entrypoint, no background script, no content scripts, no router, no backend.** `wxt.config.ts` sets `srcDir: 'src'`, the React module and Tailwind's Vite plugin; WXT generates the MV3 manifest (`chrome_url_overrides.newtab`, permissions, icons) from the config. `manifest.version` is read from `package.json`.
- The new-tab page is a normal React SPA. Every new tab is a fresh page instance; state that must persist goes through storage slices; cross-tab changes arrive through `chrome.storage.onChanged` (or preview events).
- No entrance animations; the page renders in one pass from synchronously known defaults, then slices refresh from async storage (the bootstrap `initialSettings` avoids a theme flash for settings).
- `StrictMode` is enabled. In development/preview React double-invokes effects on mount. Fetch effects guard against this with `AbortController` + a `seq` ref, and the companion init effect uses an `initializedRef`.

## 2. Module map

| Path | Responsibility | Key exports / notes |
| --- | --- | --- |
| `src/entrypoints/newtab/main.tsx` | Bootstrap, CSS import, theme prepaint | calls `readStored`, `applyThemeToDocument`, renders `<App initialSettings>` |
| `src/app/App.tsx` | Provider composition | `App` |
| `src/app/Page.tsx` | Page composition, `editing` + `settingsOpen` state, layout slice | `Page` |
| `src/app/PageControls.tsx` | Top-right ghost controls (Layout/Settings or Done) | `PageControls` |
| `src/app/ErrorBoundary.tsx` | Calm fallback screen with Reload button | class component, uses `translate()` directly (no hook context) |
| `src/components/ui/` | Shared primitives | `Button`, `IconButton`, `Dialog`, `ConfirmDialog`, `Switch`, `SwitchRow`, `Segmented` |
| `src/components/BrandMark.tsx` | Inline **Orbit** brand mark (ring, gap and amber dot on a paper tile) for the masthead, settings, Focus header and dialogs | `BrandMark` (token-coloured SVG, mirrored in RTL) |
| `src/lib/browser.ts` | Narrow Chrome API typings + preview detection | `ChromeLike`, `getChrome()`, `isExtension()` |
| `src/lib/storage.ts` | Storage slices with extension + preview backends | `readRaw`, `readStored`, `writeStored`, `removeStored`, `readAllRaha`, `clearAllRaha`, `subscribeStorage`, `useStorageSlice`, `STORAGE_PREFIX` |
| `src/lib/online.ts` | The single gateway for outbound fetches | `fetchText`, `fetchJson`, `NetworkError`, `RequestAbortedError` |
| `src/lib/notify.ts` | Safe browser `Notification` API wrapper (no manifest permission) | `notificationSupport`, `requestNotificationPermission`, `showNotification` |
| `src/lib/permissions.ts` | Optional permission + origin helpers with preview fallbacks | `requestOptionalPermission`, `removePermission`, `containsPermission`, `requestOriginAccess`, `removeOriginAccess`, `containsOriginAccess` |
| `src/lib/time.ts` | Time zones, zoned date parts, date keys, offsets | `zonedParts`, `effectiveTimeZone`, `todayKeyIn`, `daysBetweenKeys`, `addDaysKey`, `listTimeZones`, `timeZoneOffsetLabel`, … |
| `src/lib/cache.ts` | TTL freshness helper | `isFresh(fetchedAt, now, ttlMs)` |
| `src/lib/idb.ts` | Tiny IndexedDB wrapper for the custom wallpaper | `getStoredWallpaper`, `putStoredWallpaper`, `deleteStoredWallpaper` |
| `src/lib/url.ts` | URL/host validation and ids | `normalizeHttpUrl`, `looksLikeHost`, `hostOf`, `displayHost`, `originOf`, `uid` |
| `src/lib/text.ts` | Control-character stripping / trimming | `stripControlChars`, `cleanText` |
| `src/lib/i18n/` | Locales, catalogs, pure translate, formatting, calendar names, React provider | see §7 |
| `src/lib/hooks/useNow.ts` | Aligned ticking clock (second or minute boundary) | `useNow(mode)` |
| `src/features/search/` | Engines, bangs, query resolution, search bar | `resolveQuery`, `SEARCH_ENGINES`-like `BUILTIN_ENGINES`, `BANGS`, `validateCustomTemplate`, `SearchBar` |
| `src/features/clock/` | Clock card/dialog + pure clock helpers | `formatClockTime`, `greetingForHour`, `greetingText`, `timeZoneDisplayLabel` |
| `src/features/calendar/` | Gregorian + Jalali grids, labels, week start + weekend highlighting, card | `buildGregorianMonth`, `buildJalaliMonth`, `resolvePrimaryCalendar`, `weekStartForLang`, `resolveWeekStart`, `weekdayLabels`, `weekdayLongLabels`, `fullDateLabels`, `clockDateLabels`, `CalendarCard` |
| `src/features/links/` | Shortcuts store, favicon, bookmarks, card + dialog | `normalizeLinks`, `defaultLinks`, `linkGridColumns`, `faviconUrl`, `letterFor`, `readBookmarksFromTree`, `useBookmarkLinks` |
| `src/features/weather/` | Open-Meteo API, WMO mapping, cache contract, card/dialog/art | `WEATHER_TTL_MS`, `searchCities`, `fetchWeather`, `parseForecast`, `wmoCondition`, `normalizeWeatherCache` |
| `src/features/markets/` | Iran market + Frankfurter APIs/parsing, cache contracts, card/dialog/sparkline | `MARKET_TTL_MS`, `CURRENCIES_TTL_MS`, `IRAN_MARKET_TTL_MS`, `parseSeries`, `fetchMarketSeries`, `fetchCurrencies`, `parseIranMarket`, `fetchIranMarket`, `normalizeIranMarketCache`, `currencyName` |
| `src/features/reading/` | Feed store/cache, RSS/Atom parser, fetch API, card/dialog | `parseFeed`, `stripHtml`, `refreshFeedEntry`, `mergeFeedCache`, `FeedsDialog`, `ReadingCard` |
| `src/features/network/` | `api.ipmyp.ir` IP/latency API, cache contract, card/dialog | `NETWORK_ORIGIN`, `NETWORK_TTL_MS`, `parseIpResponse`, `fetchNetwork`, `normalizeNetworkCache`, `NetworkCard`, `NetworkDialog` |
| `src/features/notes/` | Persistent scratch note + to-do list with tabbed card | `NOTES_KEY`, `NotesState`, `normalizeNotes`, `makeTodo`, `cleanNoteText`, `cleanTodoText`, `MAX_NOTE_LENGTH`, `MAX_TODO_TEXT_LENGTH`, `MAX_TODOS`, `NotesCard` |
| `src/features/focus/` | Focus Mode overlay, Pomodoro engine, sound studio, audio engine, stats, task linking | `FocusProvider`, `useFocus`, `SoundStudioProvider`, `useSoundStudio`, `FocusMode`, `FocusTimerView`, `SoundLibraryView`, `FocusStatsView`, `FocusSettingsDialog`, `SoundArt`, `startTimer`/`pauseTimer`/`tickFocus`/…, `normalizeFocusState`, `SOUND_DEFS`/`BUILT_IN_MIXES`, `createSynthVoice`, `AudioEngine` |
| `src/features/companion/` | Cat/dog/cockatiel pet art, mood faces, card/dialog, random replies, logic + store | `CatArt`, `DogArt`, `CockatielArt`, `MoodFaces`, `normalizeCompanion`, `dayNumber`, `lastSevenDays`, `bubbleKey`, `pickPetReply`, `PET_REPLY_KEYS`, `withMood` |
| `src/features/layout/` | Pure grid/pointer math, layout store re-export, BentoGrid (DOM + pointer/keyboard editing) | `WIDGET_IDS`, `WIDGET_LIMITS`, `defaultLayout`, `resolveLayout`, `moveWidget`, `resizeWidget`, `hideWidget`, `showWidget`, `normalizeLayout`, `moveColumnFromPointer`, `resizeWidthFromPointer`, `BentoGrid` |
| `src/features/appearance/` | Theme apply/provider, palettes/scenes metadata, scene components, WallpaperLayer, upload pipeline, AppearancePanel | see §4 |
| `src/features/settings/` | Settings types/defaults/normalizer, provider, SettingsDialog + five panels | `SETTINGS_KEY`, `Settings`, `defaultSettings`, `normalizeSettings`, `useSettings` |
| `src/features/backup/` | Backup schema + validation, export/import/reset IO | `validateBackup`, `validateBackupText`, `createBackup`, `downloadBackup`, `importBackupText`, `applyBackupImport`, `clearOnlineCaches`, `resetAllData` |
| `src/styles/` | CSS layers | `index.css` imports `tailwindcss`, `fonts.css`, `theme.css`, `base.css`, `wallpaper.css`, `layout.css`, `widgets.css`, `dialogs.css`, `focus.css`, `calm.css`; `calm.css` is the calm editorial main-page and Focus Mode layer |

Dependency direction is mostly one-way: `lib` → `features` (pure modules) → UI components; UI primitives depend only on `lib/i18n`. Two intentional cross-feature imports exist: clock imports calendar label helpers, and the Settings panels import feature stores/backup. `backup-io.ts` imports store keys/normalizers from each feature. Avoid adding cycles between feature modules.

## 3. State and storage layer

`src/lib/storage.ts` is the single door to persistence.

- **Extension backend (`isExtension()` true):** reads/writes `chrome.storage.local` using the Promise API. `subscribeStorage` listens to `chrome.storage.onChanged` and filters `areaName === 'local'`.
- **Preview backend (no Chrome runtime — Playwright/static preview):** JSON values stored in `localStorage` under `raha.preview.<key>` (e.g., `raha.preview.raha.settings`). Same-tab updates emit a `CustomEvent('raha-storage:<key>')`; cross-tab updates use the `storage` event.
- **`useStorageSlice<T>(key, normalize, providedInitial?)`** returns `{ value, setValue, ready }`:
  - initial state is `providedInitial ?? normalize(undefined)` (safe defaults render immediately);
  - an effect reads the raw value asynchronously, sets state and `ready = true`, and subscribes to changes;
  - `setValue(next | (prev) => next)` computes from `valueRef.current`, updates state immediately, and fire-and-forget writes the normalized result. `Object.is` short-circuiting avoids no-op writes, so a "force persistence" write passes a fresh object;
  - because `valueRef` is updated synchronously, functional updates compose correctly across concurrent async writes (used by feed refreshes);
  - `normalize` may be a `useCallback` depending on computed context (e.g., companion's `todayKey`); callers pass a stable function when possible.
- **Every persisted value is normalized on read** by a pure `normalize*` function colocated with its type (`settings.ts`, `links-store.ts`, `feeds-store.ts`, `companion-store.ts`, `grid-engine.ts`, `weather-api.ts`, `frankfurter.ts`). Normalizers never throw; invalid fields fall back or are dropped. The same functions protect backup import.
- **Bootstrap:** `main.tsx` pre-reads settings with `readStored`, applies theme attributes, then renders `App` with `initialSettings`. `SettingsProvider` seeds `useStorageSlice` with that value and still resolves storage once on mount.
- **Settings updates:** `useSettings()` gives `{ settings, update(fn: (s) => Settings), ready }`. Update immutably: `update(prev => ({ ...prev, clock: { ...prev.clock, use24h: false } }))`. Keep unchanged nested object references stable when possible (`ThemeProvider`'s effect depends on `settings.appearance` identity).
- **Cross-tab sync:** writing a slice in one tab updates others through `subscribeStorage`. All widgets, layout, settings and caches react automatically.

Rules for new state: add a key constant + `normalize*` + type in the owning feature; read only through `useStorageSlice`/`readStored`; include new backup-relevant slices in `backup-schema.ts`/`backup-io.ts`; never write raw objects directly to `chrome.storage` from components.

## 4. Appearance pipeline (theme, palettes, wallpapers)

1. `Settings.appearance = { theme: 'auto' | 'light' | 'dark', palette: PaletteId, customColor: string | null, wallpaperId: SceneId | 'custom', dim: 'soft' | 'medium' | 'deep', pattern: boolean, fontFamily: 'editorial' | 'manrope' | 'vazirmatn' | 'instrument' | 'lora' | 'fraunces' | 'dmsans' | 'rubik', fontSize: 'small' | 'default' | 'large' }`.
2. `applyThemeToDocument(appearance)` computes the resolved theme (`auto` → `window.matchMedia('(prefers-color-scheme: light)')`) and sets `data-theme`, `data-palette`, `data-pattern`, `data-font` and `data-font-size` on `<html>`. If `customColor` normalizes to a hex color, `custom-color.ts` (`deriveCustomTokens`) derives contrast-safe `--accent`, `--accent-rgb`, `--accent-strong`, `--accent-ink`, `--on-accent` and all `--wp-*` scene tokens for the resolved theme and writes them inline on `<html>`; built-in values are restored by removing those properties when the setting is `null`. `ThemeProvider` repeats this for live changes and subscribes to the media query while `theme === 'auto'`. `I18nProvider` separately sets `lang`/`dir`. Font presets and the `--font-scale` value are resolved in `base.css` from those data attributes.
3. `src/styles/theme.css` holds all visual tokens:
   - structural tokens per `[data-theme]` (text, muted, faint, surfaces, lines, shadows, veil, danger, positive/negative, guide lines, edit chip background, etc.);
   - palette tokens per `:root[data-palette="<id>"][data-theme="<theme>"]` (accent, RGB triplet, accent-strong, on-accent, wallpaper scene tokens `--wp-sky-a/b`, `--wp-glow-1/2`, `--wp-far/mid/near`, `--wp-pattern`, `--wp-disc`);
   - `--calm-*` main-page tokens for the calm editorial design (flat surfaces, hairlines, dot-grid canvas, card/float shadows);
   - derived `--line` and `--focus-ring`.
   A small `:root` default covers the pre-JS first paint.
4. `WallpaperLayer` renders `<WallpaperScene id pattern />` (one of five pure presentational components in `scenes.tsx` built from CSS gradients and inline SVG using only `--wp-*` tokens) or, when `wallpaperId === 'custom'`, a `background-image` using the blob URL from `useCustomWallpaperUrl(true)`. `calm.css` replaces the poster art with flat palette-tinted paper canvases and scene-specific dot/rule textures (ambient dots, dusk rules, golestan dots, dawn dots, minimal flat); the layer still stacks `.wp-veil`, `.wp-vignette` and `.wp-grain`.
5. **Pattern layer:** scenes that include it (`ambient`, `golestan`) render `<GirihPattern>` (inline SVG with `<pattern>`, unique ids from `useId()`, viewBox 0 0 1440 900 sliced, radial fade mask). CSS applies `opacity: var(--pattern-opacity)` and mirrors horizontally in RTL. `sceneSupportsPattern(wallpaperId)` gates the Appearance toggle and pattern setting. `AppearancePanel` updates settings live; `SceneThumbnail` reuses the same scene components inside `.wp-thumb`.
6. **Custom wallpaper pipeline:** `AppearancePanel` → hidden `<input type=file>` → `saveCustomWallpaperFile(file)` in `upload.ts`: type check (PNG/JPEG/WebP/AVIF), size ≤ 12 MB, `createImageBitmap`, draw to canvas with long edge ≤ 2560 px, `canvas.toBlob('image/webp', 0.86)` with JPEG fallback, `putStoredWallpaper({ blob, width, height })` in IndexedDB (`raha` DB, `wallpapers` store, key `custom`), dispatch `raha:wallpaper` event, then set `wallpaperId='custom'`. `useCustomWallpaperUrl` listens for that event, reads the blob and creates/revokes object URLs. Deletion removes the IDB entry, notifies, and falls back to `ambient` if it was active. If the IDB blob is missing at runtime, `WallpaperLayer` falls back to the ambient scene.

Do not add palette-specific colours outside `theme.css`; `PALETTES` metadata in `palettes.ts` only carries labels, descriptions and preview swatches for the settings cards.

## 5. Grid and layout engine

### Coordinates and constants (`src/features/layout/grid-engine.ts`)

- 12 columns, row unit 64 px, gap 14 px, max 24 rows. Widget rect `{ x, y, w, h }` uses 0-based column/row indices; `visible` controls occupancy.
- Default layout (also see `DATA-MODEL.md`): clock `0,0,4,3`; weather `4,0,4,3`; calendar `4,3,4,5`; links `0,3,4,3`; reading `8,0,4,4`; markets `0,6,4,4`; companion `8,4,4,3`; network `4,8,4,2`; notes `8,7,4,3`. Total 10 rows (three 4-column stacks: clock/links/markets, weather/calendar/network, reading/companion/notes).
- `WIDGET_LIMITS` per widget specifies `minW/minH/maxW/maxH/defaultRect` (table in `DATA-MODEL.md`).

### Pure operations

- `isValidRect(id, rect)`: integer coords, x/y ≥ 0, size within limits, `x + w ≤ 12`, `y + h ≤ 24`.
- **`resolveLayout(state, activeId, candidate)`** — the collision rule, "push-down only, no compaction":
  1. Validate candidate for the active widget. Clone all placements and set the active widget to the candidate (visible).
  2. `placed = [active]`. Consider every other **visible** widget sorted by its current `y`, then `x`, then fixed `WIDGET_IDS` order.
  3. For each such widget start from its current rect. While it overlaps any rect already in `placed`, move its `y` to the maximum bottom edge of its colliders (x/w/h unchanged). This can hit an earlier-placed pushed widget, so collisions cascade. If any bottom exceeds 24 rows, return `{ ok: false, reason: 'rows' }`. `guard` bounds the loop.
  4. Append the finalized rect to `placed`; continue. Widgets that never collide keep their positions, so gaps left behind stay (no automatic compaction).
  5. Return `{ ok: true, widgets }`.
- `moveWidget`/`resizeWidget` call `resolveLayout` with modified rects. `hideWidget` flips `visible=false`; `showWidget` first tries the remembered rect if it is valid and free, otherwise `findSpot` scans rows top-to-bottom, columns left-to-right for the first free spot of that size (bounded by 24 rows) and resolves it. `visibleBottom(state)` gives the bottom row used.
- `normalizeLayout(raw)` sanitizes every numeric field into range/integers, falls back to defaults for missing widgets, re-resolves overlaps deterministically (sorted by y/x/order), and falls back to `defaultLayout()` if repair would overflow 24 rows. It returns a complete `LayoutState`.

### DOM interaction (`BentoGrid.tsx`)

- Wrapper `.widget-shell` is placed with inline `gridColumn` / `gridRow` (React serialises this as `grid-area`). CSS grid: `repeat(12, minmax(0,1fr))`, auto rows 64 px, gap 14 px. `.widget-shell { container-type: size }` is the query container; each card fills it.
- **Edit mode** (boolean state in `Page`, only meaningful ≥900 px where CSS shows editing chrome):
  - Each shell gets `tabIndex=0`, `role="group"`, an aria-label, keyboard handlers and pointer handlers; its card gets `pointer-events: none` so drags hit the shell. Overlay controls: a non-interactive "Move" chip at the top-start edge, a Hide button (top-end), and a diagonal Resize button (bottom-end) with `data-edit-action` so the shell ignores them in `startMove`.
  - `measureGrid()` reads the grid's bounding rect once per gesture: `colW = (width − 11×14)/12`, `colStep = colW + 14`, `rowStep = 64 + 14 = 78`, plus grid `left`/`top`.
  - **Move gesture:** pointerdown on the shell captures the pointer on the shell and stores base rect, grab offset inside the card, geometry (`left/top/colStep/rowStep/rtl`) and committed layout in `dragRef`. On pointermove, `moveColumnFromPointer` in `pointer-math.ts` turns the pointer's visual left column into the stored `x` (mirroring it in RTL: `x = 12 − w − visualLeftCol`) and Y is `round((clientY − grabDY − gridTop) / rowStep)`, clamped to grid bounds; `resolveLayout` is called against the **committed** layout each move (not the previous preview), so invalid cells are simply ignored (last valid preview stays). The result is stored in `previewWidgets` state, which BentoGrid renders instead of the committed layout. On pointerup, if the resolved widget positions differ from committed, `onLayoutChange` writes them; pointercancel drops the preview.
  - **Resize gesture:** pointerdown on the resize handle captures on the handle (events bubble to the shell's move/up handlers). `resizeWidthFromPointer` measures from the inline-start edge in the inline direction (left→right in LTR, right→left in RTL) and returns `round((distance + gap) / colStep)`, clamped to `[minW, min(maxW, 12 − x)]`; height analog with `rowStep`, `minH/maxH`, `24 − y`. Same resolve/preview/commit flow. The resize handle is at the inline-end corner and its cursor mirrors (`nesw-resize` in RTL). Keyboard/LTR math is covered by unit tests in `grid-engine.test.ts`.
  - **Keyboard:** Arrow keys move by one cell (Left/Right are mirrored in RTL), Shift+Arrow resizes (Right/Down grow, Left/Up shrink), `H` hides, `Escape` exits edit mode (shell handler plus a window listener for when focus is elsewhere; ignored while typing or a dialog is open). Keyboard edits commit immediately through `moveWidget`/`resizeWidget`.
  - **Hide:** overlay button or `H` writes `hideWidget`; re-enabling happens in Settings › Widgets via `showWidget` (when no spot fits, an inline error asks to hide/move another widget first).
  - During edit mode `Page` shows `.edit-helper` with the instructions and the top control becomes **Done**. The `.grid-guide` overlay (12 column stripes) is shown only in edit mode.
- **Responsive:** at `max-width: 899px` the same `.bento-grid` becomes a single-column flex stack. DOM order is sorted by `(y, x)` when not editing, so reading order matches placement. Each shell gets an explicit height `calc(var(--h)×64px + (var(--h)−1)×14px)` from the inline `--h` custom property; the guide and edit controls are hidden. No JS resize listener is needed.
- **DOM order while editing** deliberately stays `WIDGET_IDS` order to keep pointer-captured nodes stable during previews.
- **Why no transition animation on pushed cards:** CSS Grid track placement doesn't animate; previews snap live, which keeps pointer math simple and avoids layout churn. Adding FLIP animations is a roadmap idea.

## 6. Widget UI patterns and online cache-first effects

Every widget card is a `<section className="glass-card widget-card <name>-card">` (the `glass-card` class name is kept for DOM stability and renders the matte folio surface) whose content adapts through container queries on `.widget-shell`. Shared pieces:

- `.widget-head` with `.widget-title` and ghost `.widget-actions` icon buttons/chips;
- `.widget-empty` (icon, title, body, optional action) for off/empty/error states, `.widget-loading` for initial fetch;
- `.data-flag` inline warning icon with a role/title for stale/partial-error conditions;
- `.pill-badge`, `.chip`, `.icon-btn`, `.input`, `.select`, `.switch`, `.segmented` from the shared primitives/CSS.

**Online card pattern (weather / markets / reading / network):**

1. Read the cache slice via `useStorageSlice(CACHE_KEY, normalizeCache)` (it may be `null`/empty before `ready`).
2. Compute the current cache key from settings + cache-shape (city+units; base+quotes; feed ids/URLs).
3. `cache = slice.ready && slice.value?.key === cacheKey ? slice.value : null` — a mismatched key is treated as no cache.
4. Mount effect waits for `enabled` + `slice.ready` (+ quotes/feeds). If cached data is fresh (`isFresh(...)`/`*CacheFresh`) it returns without fetching. Otherwise it creates an `AbortController`, increments `fetchSeq` ref, sets `refreshing`, clears `errorKey`, fetches, and writes `{ version: 1, key: cacheKey, fetchedAt: Date.now(), data/series/items }` on success. On failure it sets `errorKey = cacheKey` unless aborted or stale sequence. Cleanup aborts the controller (guards StrictMode double effects).
5. `hasCache` (weather/markets) or `cacheSlice.value` (reading) is included in the effect dependency array so **clearing caches** triggers a refetch if the widget is enabled, while a fetch completing does not cause an extra loop because the now-fresh cache check returns early.
6. `hasError = errorKey === cacheKey`. Rendering: no cache + no error → loading; no cache + error → inline error + Retry (and setup/edit where relevant); cache + error → cached data + `.data-flag` stale marker; cache + fresh → data. Manual refresh uses the same logic without aborting on unmount.
7. Reading merges per-feed results functionally: `cacheSlice.setValue(prev => mergeFeedCache(prev, feedId, result))`, keeping a feed's previous items when that feed fails (`error: true`). It tracks in-flight feed ids in a ref (`Set`) so auto-refresh + manual refresh + dialog edits never double-fetch the same feed concurrently.
8. Caches are display-only data and are excluded from backups; the Privacy panel's "Clear online caches" removes `raha.cache.*`.

**Dialog pattern:** each widget/dialog uses `components/ui/Dialog` with local draft state. Weather/clock/markets use "draft then Save" for settings; Links uses a local draft list; Feeds writes directly on add/remove/refresh; Companion writes on Save. Footer actions sit in `.dialog-foot`; weather/markets use `.dialog-foot-split` to place the destructive "turn off" button opposite Cancel/Save. Form errors appear inline; nothing uses toasts.

## 7. i18n, time and calendar internals

### Internationalization

- `locales.ts`: `Lang = 'en' | 'fa'`, `resolveLanguage(setting, navigatorLanguage?)` (explicit en/fa wins; `auto`/unknown → browser language starting with `fa` → fa else en), `dirOf(lang)`.
- `messages.en.ts` is the key-shape source: `MessageKey = keyof typeof en`. `messages.fa.ts` is typed `Record<MessageKey, string>`. Keys are flat dot-strings grouped by area (`common.*`, `page.*`, `widget.<id>.title|desc`, feature prefixes, `settings.*`, `import.error.*`).
- `translate.ts` (pure): `translate(lang, key, vars?)` and `interpolate(template, vars)` replacing `{name}`. Tests enforce parity, placeholders, non-empty values and Persian-only-in-`src/lib/i18n`.
- `index.tsx`: `I18nProvider languageSetting` sets `<html lang dir>` in an effect; `useI18n()` returns `{ lang, dir, isFa, t, n(value, options), digits(input) }`.
- `format.ts`: `localeOf(lang)` (`fa-IR`/`en-US`), `toLocaleDigits`, `toLatinDigits`, `formatNumber` (Intl, non-finite → `—`), `formatPercentWhole(percentValue, lang)` (divides by 100 for Intl percent), `formatPercentChange` (U+2212 for negatives, `٪` in fa), `formatRelativeTime(iso|ms, nowMs, lang)` (RelativeTimeFormat narrow, falls back to short date after 7 days), `formatMonthYear`.
- **Calendar formatting must not use `localeOf('fa')` for Gregorian dates** because `fa-IR` defaults to the Persian calendar. `calendar-logic.ts` has its own `gregorianLocale(lang) = fa ? 'fa-IR-u-ca-gregory' : 'en-US'` and `safeIntl`. Jalali month names live in `src/lib/i18n/calendar-data.ts` (Persian names, Latin transliterations, Persian/English long and short weekday arrays) so the "no Persian outside i18n" test stays meaningful.
- Adding a locale: see Recipes §11.4.

### Time zones (`src/lib/time.ts`)

- `isValidTimeZone(v)` uses `Intl.DateTimeFormat` try/catch. `systemTimeZone()` returns the runtime zone.
- `effectiveTimeZone(setting)`: `'local'` or invalid → system zone; else the stored IANA id. **This is the app-wide effective time zone** for the clock, calendar "today", and companion day keys.
- `zonedParts(now, tz)`: formats the instant with `Intl.DateTimeFormat('en-US', { timeZone, year/month/day/hour/minute/second, hourCycle: 'h23' })` and maps `formatToParts`; weekday computed from the Gregorian components via `Date.UTC(...).getUTCDay()`; returns `dateKey` (`YYYY-MM-DD`). The hour `'24'` edge is normalised to `0`.
- `todayKeyIn(tz, now)`, `dateKeyOf(parts)`, `parseDateKey` (strict calendar validation using UTC round-trip), `daysBetweenKeys` (UTC-midnight diff divided by 86_400_000, independent of DST), `addDaysKey` (UTC date arithmetic).
- `timeZoneOffsetLabel(tz, now)` uses `timeZoneName: 'shortOffset'`, strips spaces, maps `UTC` → `GMT`, normalises `GMT+0`/`GMT-0` to `GMT`. `offsetMinutesFromLabel` parses it. `listTimeZones(now)` uses `Intl.supportedValuesOf('timeZone')` (fallback curated list) and returns `{ id, city, offsetLabel, offsetMinutes }` sorted by offset then city. City labels are the last IANA path segment with underscores → spaces.
- `useNow(mode)` schedules a timeout to the next second boundary (`'second'`) or next minute boundary (`'minute'`) and updates state. ClockCard uses `'second'` only when seconds are shown; Calendar/Companion use `'minute'`. Sidebar timezone lists compute offsets once when the dialog opens.

### Calendar (`calendar-logic.ts`)

- Systems: `'gregorian' | 'jalali'`; `resolvePrimaryCalendar(setting, lang)` — explicit setting wins, `auto` → `jalali` for `fa`, `gregorian` for `en`. `weekStartForLang`: `fa` → Saturday (6), `en` → Monday (1). `resolveWeekStart(settings.weekStart, lang)` uses an explicit weekday `0..6` or falls back to `weekStartForLang(lang)` when `weekStart === 'auto'`.
- `buildGregorianMonth(year, month1, weekStart)`: computes offset from the first day's weekday, total cells rounded up to full weeks (35 or 42), creates each date at local noon (avoids DST midnight issues), converts to Jalali with `toJalaali` for dual labels, marks `inMonth`.
- `buildJalaliMonth(jy, jm, weekStart)`: month length via `jalaaliMonthLength`, starts from `toGregorian(jy, jm, 1)` at noon, steps ±offset days, converts every cell back to Jalali to get `inMonth` and day fields.
- `shiftMonth` works in 12-month arithmetic for both systems. `todayInfoFromParts(zonedParts)` gives both calendar representations and keys.
- Labels: `monthTitle`, `secondaryRangeLabel` (Jalali month range for a Gregorian month or Gregorian month range for a Jalali month), `weekdayLabels(weekStart, lang)` (Persian single-letter initials for fa), `fullDateLabels(cell, system, lang)` (primary with weekday, secondary without), `clockDateLabels(cell, system, lang)` (compact clock line: primary with weekday, secondary short).
- `CalendarCard` state: `view {year, month}` (primary calendar), `selectedKey` (Gregorian key or null). It resets view/selection when primary/lang changes. Today cell uses `today.key` from the effective time zone. The month grid fills available height via `gridTemplateRows: repeat(weeks, minmax(0,1fr))`, so 5- and 6-week months both fit.

## 8. Online data pipeline

`src/lib/online.ts`:

```ts
fetchText(url, { timeoutMs = 12000, signal? }): Promise<string>
fetchJson<T>(url, opts): Promise<T>
class NetworkError extends Error { kind: 'network' | 'timeout' | 'http' | 'parse'; status? }
class RequestAbortedError extends Error
```

- HTTPS-only check before fetching. Combines the caller's `AbortSignal` with a timeout controller. Uses `fetch(url, { method:'GET', credentials:'omit', cache:'no-store', redirect:'follow', signal })`. Non-OK → `NetworkError('http', status)`. Aborts due to timeout → `kind:'timeout'`; external abort → `RequestAbortedError`; JSON parse failure → `kind:'parse'`. UI maps any failure to a localized inline message (it never displays raw errors).

**Feature API modules** (all pure URL builders/parsers tested in `tests/unit/online-modules.test.ts` or `rss-parser.test.ts`):

- `weather/weather-api.ts` — `searchCities(query, signal)` → `GET https://geocoding-api.open-meteo.com/v1/search?name=…&count=6&language=en&format=json`; `buildForecastUrl(city, units)` → `https://api.open-meteo.com/v1/forecast?latitude&longitude&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1` (+ imperial params); `parseForecast`, `parseGeocode` (via `normalizeCity`), `normalizeWeatherCache`, `weatherCacheKey`, `fetchWeather`. TTL 20 min.
- `markets/frankfurter.ts` — `buildSeriesUrl(base, quotes, today)` → `https://api.frankfurter.dev/v1/{start}..{end}?base&symbols` with a 20-day UTC window; `parseSeries` sorts ISO date keys, gathers per-quote points, latest/previous/changePct/spark(last 14); `buildCurrenciesUrl` → `/v1/currencies`; `parseCurrencies`; `fetchMarketSeries`; `fetchCurrencies`; `normalizeMarketsCache`, `normalizeCurrenciesCache`; `currencyName` via `Intl.DisplayNames` with fallback; `FALLBACK_CURRENCIES` map. TTLs 6 h / 7 days.
- `markets/iran-market.ts` + `markets/market-config.ts` — default Iran market source. `IRAN_MARKET_ORIGIN = 'https://nerkh.jahankhahan.shop'`, `IRAN_MARKET_URL = .../data/live.json`, `IRAN_MARKET_CACHE_KEY = 'raha.cache.iranMarket'`, `IRAN_MARKET_TTL_MS = 10 min`. `MARKET_SOURCES = ['iran','global']`, `IRAN_MARKET_ASSETS` (28 supported keys) and `DEFAULT_IRAN_ASSETS = ['dollar','euro','gold','coin']` live in `market-config.ts` and are shared by settings normalization and UI. `parseIranMarket(raw)` converts API `rates`/`change` maps into filtered Toman rate and percent-change maps plus date/time; `normalizeIranMarketCache`, `iranMarketCacheFresh`, `fetchIranMarket(signal)` via `fetchJson` (12 s timeout). Global remains selected when `settings.markets.source === 'global'`.
- `reading/feeds-api.ts` + `feeds-cache.ts` + `rss-parser.ts` — `fetchFeed(url, signal)` fetches XML text then `parseFeed`; `refreshFeedEntry(feed)` wraps success/failure into a `FeedCacheEntry`; `mergeFeedCache(previous, id, result)` keeps old items on failure; `removeFeedEntry`. Parser handles RSS 2.0/RDF (`<rss>`, `<rdf:RDF>` → `item`) and Atom (`<feed>` → direct `entry` children, alternate link), caps at 30 items, strips HTML for titles/summary via DOMParser, accepts only http(s) links, parses dates safely. TTL 15 min.
- `network/network-api.ts` — `NETWORK_ORIGIN = 'https://api.ipmyp.ir'`, `NETWORK_URL = https://api.ipmyp.ir/`, `NETWORK_CACHE_KEY = 'raha.cache.network'`, `NETWORK_TTL_MS = 5 min`. `parseIpResponse(text)` trims plain text and validates IPv4 or IPv6 strictly; `normalizeNetworkCache(raw)` validates key `'ip'`, finite positive `fetchedAt`, valid IP and `latencyMs` 0..120000; `networkCacheFresh(cache, now)`; `fetchNetwork(signal)` calls `fetchText` with a 10 s timeout and measures `performance.now()` around it for the latency value (HTTP round-trip, not ICMP). Rate limit on the host is 7 requests/minute, so only one request is made per fetch and caching/manual refresh are deliberate.
- **Permissions:** `reading/FeedsDialog.tsx` calls `requestOriginAccess(origin)` (→ `chrome.permissions.request({ origins: ['<origin>/*'] })` in extension; resolves `true` in preview) inside the click handler before any await, then fetches/parses; on failure it removes the origin permission if no other feed uses it. Removing the last feed for an origin also calls `removeOriginAccess`. `links/LinksDialog.tsx` similarly requests/removes the `bookmarks` permission only from the toggle. `NetworkCard`'s Turn on button and `PrivacyPanel`'s Network switch call `requestOriginAccess('https://api.ipmyp.ir')` synchronously from the click; `NetworkDialog` turn-off and the Privacy switch call `removeOriginAccess`; if the permission is later missing while the setting is on, `NetworkCard` flips the setting off. `MarketsCard`'s Turn on button, `MarketsDialog` Save (when Iran is selected while enabled), and `PrivacyPanel`'s Markets switch similarly request/remove the `nerkh.jahankhahan.shop` origin for the Iran market source; the card flips `markets.enabled` off if that host permission is missing. All helpers live in `lib/permissions.ts`.

### Focus Mode, timer engine and audio studio

- **Store (`focus-store.ts`):** one `raha.focus` slice with `{ version: 1, prefs, timer, stats, sound }`. `prefs` holds focus/short/long minutes, long-break interval, auto-start flags, notifications, completion chime and daily goal. `timer` holds phase (`focus|short|long`), status (`idle|running|paused`), `endsAt`, `remainingMs`, `durationMs`, `runStartedAt`, `cycleCount`, `taskId`, `taskLabel`, `driver`, `driverSeenAt`. `stats` holds `days[dateKey] = { focusSeconds, sessions }` and `tasks[taskId] = { focusSeconds, sessions, label }`. `sound` holds `masterVolume`, `active[soundId] = { volume, muted, enabled }`, `favorites` and custom `mixes`. `normalizeFocusState` clamps numbers, drops unknown sound ids, dedupes favorite/mix ids, cleans names/labels, caps days (400 newest), tasks (300) and mixes (20, 8 sounds each), and repairs running timers missing `endsAt`.
- **Pure timer engine (`timer-engine.ts`):** `startTimer`, `pauseTimer`, `resetTimer`, `switchPhase`, `skipPhase`, `updatePrefs`, `setSelectedTask`, `setDriver`, `tickFocus`, `timerRemainingMs`, `timerProgress`. Running time is derived from `endsAt`; `tickFocus(state, now, tz)` only does work when `now >= endsAt`, credits focused seconds from `runStartedAt` to the phase end (split across effective-timezone date keys by `splitIntervalByDay`), increments sessions for completed focus phases and picks short/long break via `cycleCount`/`longBreakEvery`. If auto-start would have elapsed while asleep (`now - endsAt >= nextDuration`), it transitions to the next phase idle instead of fabricating completed sessions. Pause/reset/skip/switch credit only the actually elapsed focus segment; skip does not increment cycle count.
- **Provider (`FocusProvider.tsx`):** owns the single `useStorageSlice(FOCUS_KEY, normalizeFocusState)` writer so timer and sound changes cannot clobber each other. A timestamp-aligned timeout (250 ms cadence, snapped to `endsAt`) updates a local `now` for rendering; only completion transitions write storage. Each page has a random driver id; the running timer is advanced by the driver tab, with `driverSeenAt` refreshed at most every 8 seconds, and visible/focused/mounted tabs claim the driver so a closed driver is replaced. Completion events update `document.title` (while idle it is restored to `Raha`), show a browser notification when `prefs.notifications` is true, and play the three-note chime through the shared audio engine when `prefs.notificationSound` is true. `start` also calls `AudioEngine.unlock()` inside the click gesture. Exposes `remainingMs`, `progress`, timer/settings actions, `updateSound`, and `getSound`.
- **Sound studio provider (`SoundStudioProvider.tsx`):** wraps the shared `AudioEngine` singleton. Local `playing`/`error` state reflects the master transport; enabling a sound or applying a mix calls `engine.play(active, masterVolume)` inside the click handler (autoplay-safe), while volume/mute/remove changes call `engine.update` or `engine.pause` when the last audible sound disappears. Pausing stops and disposes voices; the active selection and volumes persist but the app never auto-resumes playback after reload. Actions: `play`, `stop`, `toggleSound` (enable/start, unmute, pause one sound while mix plays, or resume a paused mix), `setSoundVolume`, `toggleMute`, `removeSound`, `clearMix`, `setMasterVolume`, `toggleFavorite`, `applyMix`, `saveMix`, `deleteMix`. Provider unmount disposes the engine.
- **Audio engine (`audio-engine.ts`, `synth-voices.ts`):** `AudioEngine` lazily creates one `AudioContext` and master `GainNode` only when `play`, `unlock` or `playChime` is called. `createSynthVoice(ctx, id, destination, noiseFor)` builds each sound from cached 4-second white/pink/brown noise buffers, biquad filters, LFO-modulated gains/frequencies, drones and scheduled grains/tones in a `VoiceScope` that tracks nodes, sources and timers and disposes them on pause/removal. `syncVoices` diffs the desired audible set (`enabled && !muted && volume > 0`) against live voices, ramps gains and fades out removed voices before disconnect. Unsupported or autoplay-blocked contexts return `{ ok: false, reason }` shown inline in the UI. No audio file or network fetch is involved; the voice builder type is the seam for future licensed sample/stream sources.
- **UI (`FocusMode.tsx` + views):** `FocusMode` is a full-screen calm editorial overlay matching the main page: the same flat palette-tinted paper canvas with dot grid, a hairline header with neutral Back/Settings buttons and Orbit brand mark, a segmented Focus / Sounds / Stats tablist (arrow-key navigable with RTL mirroring), and flat neutral `.focus-plate` cards with one restrained accent. `calm.css` supplies the Focus Mode overrides for timer, sounds, stats and the focus settings dialog. `FocusTimerView` renders phase `Segmented` tabs, a circular SVG progress ring with moving accent sun marker, countdown, cycle dots, Reset/primary/Skip controls, a task select backed by `useStorageSlice(NOTES_KEY, normalizeNotes)` (unfinished todos only; locked while a focus session is running/paused; clears deleted/done selection; syncs label changes), and a sound dock with now-playing chips, master transport/volume, compact per-sound controls and quick mixes. `SoundLibraryView` renders search, category chips, 26 sound cards (`SoundArt` SVG art, favorite, play/pause, per-sound range, mute, playing flag), predefined mixes, custom mixes with delete confirm, save-mix form, and an active-mix panel (master transport, clear, master volume, per-sound mute/volume/remove, audio error). `FocusStatsView` shows today's focused time/sessions, daily goal progress, seven-day CSS bar chart with goal line, all-time totals and per-task focus list. `FocusSettingsDialog` uses the shared `Dialog` and `SwitchRow`: session lengths, long-break interval, auto-start toggles, notifications (requests browser permission from the click; denied/unsupported shown inline), chime toggle and daily goal. All copy is in both catalogs and uses localized digits.
- **No network / no manifest permission:** audio is generated locally; notifications use the browser `Notification` API (no `notifications` manifest permission). There are no new requests or permissions.

**Server/browser facts** (verified in extension origin and recorded in DECISIONS): Open-Meteo (both hosts) and Frankfurter return `Access-Control-Allow-Origin: *`; no host permissions are needed. `api.ipmyp.ir` returns `text/plain` IP text with **no** CORS header (and a 7/minute rate limit), and `nerkh.jahankhahan.shop/data/live.json` returns JSON with **no** CORS header; both widgets request optional host permission for the exact origin before fetching. Chrome's `_favicon` endpoint is used only for shortcut icons (`links/favicon.ts` returns a URL like `chrome-extension://<id>/_favicon/?pageUrl=<encoded>&size=64`; in preview it returns `null`, so letter tiles show).

**Adding a new online provider:** create `api.ts` with pure URL builders/parsers + one thin `fetch…` function using `lib/online`; add a normalizer + cache key + TTL; make the widget's settings default OFF; follow the cache-first effect pattern above; add the request to `PrivacyPanel`'s `REQUEST_ROWS` plus WIDGETS/CONTEXT docs; if the host lacks CORS, request an optional host permission when the person enables the feature (never at install) and add it to `optional_host_permissions` only if it is not already covered; add unit fixtures + an E2E test that asserts zero calls while off and only expected URLs when on.

## 9. Backup and reset

- Schema: `{ app: 'raha', schema: 1, exportedAt, data: { settings, layout, links, feeds, companion, notes, focus, wallpaper } }`, `wallpaper` is `null` or `{ mime, dataBase64, width, height }`. Limits: backup file ≤ 12 MB, wallpaper ≤ 4 MB, mime in `image/webp|jpeg|png`, dimensions ≤ 10000.
- `validateBackup(raw, todayKey)`: top-level shape checks (wrong app / unsupported schema / invalid data), requires the five original slices to be present and structurally valid (settings object, layout.widgets object, links.items array, feeds.items array, companion object) and accepts `notes` and `focus` when absent (older backups normalize to empty/default states) or as objects, runs the normalizers, validates/decodes wallpaper base64 strictly, downgrades `wallpaperId='custom'` to `'ambient'` if no valid wallpaper; returns normalized `data`, `summary` (`shortcuts`, `feeds`, `moodDays`, `todos`, `hasNote`, `focusSessions`, `visibleWidgets`, `hasWallpaper`), and a `Blob`. Error codes are mapped to `import.error.*` message keys in `DataPanel`.
- `createBackup()` reads `readAllRaha()`, normalizes each slice (including `raha.notes` and `raha.focus`), reads the custom wallpaper from IDB (skips if > 4 MB and downgrades the backup copy to ambient), and returns the object. `downloadBackup()` wraps it in a Blob download (`raha-backup-YYYY-MM-DD.json`).
- `applyBackupImport(data, blob)` writes all seven slices (`settings`, `layout`, `links`, `feeds`, `companion`, `notes`, `focus`) + wallpaper (or deletes wallpaper), dispatches the wallpaper-changed event, clears all online caches, then `DataPanel` reloads the page. Confirm is required and includes a summary and file name.
- `resetAllData()` → `clearAllRaha()` (every `raha.*` key) + `clearWallpaperDb()` + notify + reload.
- Caches are never exported.

## 10. Extension boundaries and preview mode

- `lib/browser.ts` defines a narrow `ChromeLike` interface (`storage.local`, `storage.onChanged`, `runtime.getURL/id`, `permissions`, `bookmarks.getTree` + events) and `getChrome()`/`isExtension()`. Components never touch `window.chrome` directly.
- When `isExtension()` is false (preview/tests): storage falls back to localStorage, permissions helpers return true/void, `faviconUrl` returns null, bookmarks list is empty, and there is no `chrome.bookmarks` event subscription. The UI is fully exercisable except real Chrome APIs.
- When true: manifest from `wxt.config.ts` (`permissions: ['storage','favicon']`, optional `bookmarks`, optional hosts `https://*/*`, icons, newtab override). WXT copies `public/` (icons) and emits hashed assets/fonts into `.output/chrome-mv3/`. No service worker is generated because there is no `background` entrypoint. `faviconUrl` uses `chrome.runtime.getURL('/_favicon/')`; RSS/bookmark permissions go through `chrome.permissions`.
- The preview server (`tests/e2e/serve.mjs`) serves `.output/chrome-mv3` statically, maps `/` to `/newtab.html`, and returns 204 for favicon requests. Vite/WXT production output uses absolute `/assets/...` paths, so serving from the output root works.

## 11. Recipes

### 11.1 Add a widget

1. Pick an id (string literal data — never rename existing ids). Add it to `WIDGET_IDS` and `WIDGET_LIMITS` in `src/features/layout/grid-engine.ts` with min/max/default rect; add it to the default layout (via limits) and update `docs/DATA-MODEL.md`, `ARCHITECTURE.md` defaults table, `docs/WIDGETS.md`.
2. Create `src/features/<id>/<Name>Card.tsx`; render a `<section className="glass-card widget-card <id>-card">` with a widget head and container-query-friendly CSS in `src/styles/widgets.css` (container is `.widget-shell`). Follow the empty/loading/error patterns. Dialog components live in the same feature folder and render inside the card.
3. Register in `BentoGrid.tsx`: import the component and add it to `WIDGET_COMPONENTS`.
4. Add icons to `WIDGET_ICONS` in `src/features/settings/WidgetsPanel.tsx` (lucide icon).
5. Add `widget.<id>.title` and `widget.<id>.desc` to both `messages.en.ts` and `messages.fa.ts` plus any UI keys (test enforces parity).
6. If it has stored data: add types/normalizer/constants in the feature (see `DATA-MODEL.md`), register in backup schema/IO if it should be backed up, and extend `tests/unit/backup.test.ts`.
7. Add pure logic in `<name>-logic.ts`/`<name>-api.ts` with unit tests under `tests/unit/`; add an E2E test if it has a user flow or network/caches. Verify visuals in preview or temporary screenshots; do not regenerate committed `docs/screenshots/` unless explicitly requested.
8. If it needs network: follow §8 and update PrivacyPanel/WIDGETS/CONTEXT. If it needs a Chrome permission: add to `optional_permissions`, request only from a click, handle denial, update manifest tests/docs.

### 11.2 Add a palette

1. `PALETTES` in `src/features/appearance/palettes.ts`: add id to `PALETTE_IDS` and a `PaletteMeta` with label/desc keys + `preview.dark`/`preview.light` swatches.
2. `src/styles/theme.css`: add two blocks `:root[data-palette="<id>"][data-theme="dark"]` and `...light` defining at least `--accent`, `--accent-rgb`, `--accent-strong`, `--on-accent`, and all `--wp-*` scene tokens (copy an existing block and adjust). Ensure `--line` derivation stays (it uses `--accent-rgb`).
3. Add `palette.<id>` and `palette.<id>.desc` to both catalogs. Update `theme-contrast.test.ts` palette list and fix any contrast failures (≥4.5). Update `DESIGN-SYSTEM.md` / `DATA-MODEL.md` enums.

### 11.3 Add a wallpaper scene

1. `SCENE_IDS` / `SCENES` in `palettes.ts` with id, `labelKey`, `supportsPattern`; update `WALLPAPER_IDS`.
2. Implement `XxxScene({ pattern })` in `scenes.tsx` using only `--wp-*` tokens (no raw colours); CSS in `wallpaper.css` scoped under `.wp-<id>`. Keep it responsive with percentage/aspect-ratio sizing so thumbnails work. Add it to the `WallpaperScene` switch and both catalog entries `scene.<id>`.
3. If it supports the girih pattern, render `<GirihPattern />` conditionally and set `supportsPattern: true`. Update settings normalization enum (automatic via `WALLPAPER_IDS`), docs and tests (scene metadata).

### 11.4 Add a locale

1. Add the `Lang` union member in `locales.ts`, include in `LANGS`, adjust `dirOf`, and extend `resolveLanguage` auto detection. Language setting union lives in `settings.ts` (`LANGUAGE_SETTINGS`) and the select in `GeneralPanel` (currently hard-coded to the three options).
2. Create `src/lib/i18n/messages.<lang>.ts` typed as `Record<MessageKey, string>` (TypeScript will list missing keys). Register it in `translate.ts` catalogs. `i18n.test.ts` currently compares only `en`/`fa` — extend its checks for the new catalog.
3. Add calendar names to `calendar-data.ts` if the locale needs its own month/weekday labels; extend Gregorian/Jalali label logic if the locale's calendar preferences differ. Extend `localeOf`/format helpers if needed.
4. Numeric digits/formatting: `toLocaleDigits`, `toLatinDigits` currently handle Latin/Persian; add support for the new script. Update `formatJalaliDate` digit conversion, fonts (bundle a font supporting the script), `dir`-aware CSS if not LTR/RTL assumptions. Update docs and tests.

### 11.5 Add a search engine or bang

- `engines.ts`: add id to `SEARCH_ENGINE_IDS` and an entry to `BUILTIN_ENGINES` (HTTPS template with `%s`), add `search.engine.<id>` to both catalogs. The engine menu and settings validation update automatically; add a resolver test.
- Bangs live in `BANGS` (key without `!`, shortcut, labelKey, template, optional engineId). Add catalog keys; the hint list and `resolveQuery` pick it up.

### 11.6 Add a setting or backup field

1. Update `Settings` and `defaultSettings` in `settings.ts`, normalize it in `normalizeSettings`, add UI in the right panel (use `update(prev => …)`), add catalog keys, and update `DATA-MODEL.md`.
2. If it should be backed up, it is already part of `settings` (or add a new slice to `BackupData`, `validateBackup`, `createBackup`, `applyBackupImport`, `DataPanel` summary lines, and `tests/unit/backup.test.ts`). Import is replace-all; keep `schema: 1` until a breaking change, then add migrations before normalizers (none exist yet).

### 11.7 Add a UI primitive

Create it in `src/components/ui/` with typed props, plain CSS classes in `base.css` (or feature CSS), semantic HTML, and `t()` for any labels. If it is a modal, wrap native `<dialog>` like `Dialog.tsx`. Document usage in `DESIGN-SYSTEM.md` if it becomes a shared pattern.

### 11.8 Add a sound, mix or audio source to Focus Mode

- **New sound:** add the id to `SOUND_IDS` and `SOUND_DEFS` in `src/features/focus/sound-catalog.ts` with category and art id; add a `case` in `createSynthVoice` (`synth-voices.ts`) returning a voice built on `addNoiseBed`, `addDrone`, `playTone`, `playNoiseBurst`, `addEcho` or `scope.loop`; add a unique drawing in `SoundArt.tsx`; add `focus.sound.<id>.name` and `.desc` to both catalogs. Keys/limits in `focus-store.ts` and backup normalizers pick it up automatically. Add catalog/normalizer/engine tests and extend the sound E2E count/assertions if the number of sounds changes.
- **New predefined mix:** append to `BUILT_IN_MIXES` with a `nameKey` and 2–8 valid sound ids/volumes; add the key to both catalogs. Custom mixes are user data stored in `raha.focus`.
- **Future licensed audio source:** keep audio management outside UI. Add a source/voice builder behind `SoundDefinition` and `AudioEngine` rather than fetching in components; document origin/licence in `docs/WIDGETS.md`/`DECISIONS.md`; if any network request is introduced it must go through `src/lib/online.ts`, be opt-in, and be added to the privacy request table. Never extract or host YouTube audio; an embedded YouTube iframe cannot be mixed through Web Audio and would violate the no-default-request rule.

### 11.9 Add a favicon/icon update

Edit `public/icon/icon.svg` (512×512 **Orbit** mark: rounded paper tile `#f6eedb`, ink ring centred at 256/256 radius 112 stroke 34, background gap circle radius 54 at 338/174, accent dot radius 34 `#e2a63e`; flat shapes only) and render the four PNGs (ImageMagick via `pnpm icons`, or Chromium if ImageMagick is unavailable). WXT copies `public/icon/*.png` on build; manifest entries are in `wxt.config.ts`. Keep `src/components/BrandMark.tsx` on the same 64 px geometry so the masthead, settings and Focus brand match the extension icon; the inline mark uses CSS tokens (`--paper`, `--paper-ink`, `--accent`) and the SVG icon uses fixed default colours (`#f6eedb`, `#1c1710`, `#e2a63e`).

## 12. Default layout and limits reference

| Widget id | Default rect `(x,y,w,h)` | Min `w×h` | Max `w×h` | Visible by default |
| --- | --- | --- | --- | --- |
| `clock` | 0,0,4,3 | 3×2 | 12×4 | yes |
| `weather` | 4,0,4,3 | 3×2 | 8×4 | yes |
| `calendar` | 4,3,4,5 | 3×5 | 6×8 | yes |
| `links` | 0,3,4,3 | 3×2 | 12×5 | yes |
| `reading` | 8,0,4,4 | 3×4 | 12×10 | yes |
| `markets` | 0,6,4,4 | 3×3 | 8×6 | yes |
| `companion` | 8,4,4,3 | 3×3 | 8×5 | yes |
| `network` | 4,8,4,2 | 3×2 | 8×4 | yes |
| `notes` | 8,7,4,3 | 3×3 | 8×6 | yes |

Layout constants: 12 columns, row unit 64 px, gap 14 px, max 24 rows, default total 10 rows (`visibleBottom(defaultLayout()) === 10`). All limits live only in `WIDGET_LIMITS`; tests pin the default table. Existing saved layouts that predate the Notes widget are normalized by adding Notes at its default rect (pushing overlaps down when the saved right column is still the older taller reading/companion layout); Settings › Widgets › Reset layout restores the compact 10-row default.
