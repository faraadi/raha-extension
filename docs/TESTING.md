# Testing guide

Raha uses three layers of verification: fast pure-logic **unit tests** (Vitest), browser **E2E tests** (Playwright, including one that loads the real unpacked extension), and **generated screenshots** for visual review. This document maps what each test protects, how to write new ones, and what remains a manual check.

At this snapshot: **179 unit tests in 18 files**, **26 Playwright tests in 3 spec files** (18 preview `app.spec.ts`, 7 preview `focus.spec.ts`, 1 real-extension `extension.spec.ts`), 24 committed screenshots (predating the Notes & tasks widget and Focus Mode; see §5).

## 1. Commands

```bash
pnpm test                 # Vitest run once (jsdom)
pnpm test:watch           # Vitest watch
pnpm exec vitest run tests/unit/grid-engine.test.ts
pnpm exec vitest run -t "watermark or test name"

pnpm build                # E2E reads .output/chrome-mv3; rebuild after code changes
pnpm e2e                  # Playwright tests (needs Playwright Chromium; starts preview server on :4173)
pnpm exec playwright test tests/e2e/app.spec.ts -g "weather"
pnpm exec playwright test tests/e2e/extension.spec.ts
pnpm exec playwright show-report    # only if HTML reporter is enabled in the future

pnpm screenshots          # refresh docs/screenshots only when explicitly requested (needs preview server; see §5)
pnpm check                # typecheck + lint + unit tests + build (does NOT run E2E)
```

Setup notes:

- `vitest.config.ts`: environment `jsdom`, include `src/**/*.test.ts(x)` and `tests/unit/**/*.test.ts`, alias `@` → `src`. No setup files and no network mocking; tests only import pure modules. jsdom provides `DOMParser`, `localStorage`, `atob`/`btoa`, `Blob`.
- `playwright.config.ts`: `testDir: tests/e2e`, `testMatch: '**/*.spec.ts'`, timeout 60 s, `fullyParallel: false`, `workers: 1`, `baseURL: http://127.0.0.1:4173`, viewport 1440×900, headless, default `colorScheme` light (Playwright default). `webServer` runs `node tests/e2e/serve.mjs .output/chrome-mv3 4173`, waits for `/newtab.html` and reuses an existing server on that port (`reuseExistingServer: true`). Traces/videos are off.
- `pnpm e2e` does **not** build for you. Run `pnpm build` first (or `pnpm check`).
- Playwright browser install: `pnpm exec playwright install chromium` (mirror env if blocked — see `DEVELOPMENT.md`). The original environment used `PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright` because `cdn.playwright.dev` returned 403.

## 2. Unit test map (`tests/unit/`)

| File | What it pins |
| --- | --- |
| `i18n.test.ts` | `en` and `fa` catalogs have identical keys; every value non-empty; matching `{placeholder}` sets; **no Persian/Arabic characters anywhere in `src/` outside `src/lib/i18n/`** (scans `.ts`/`.tsx`, excluding tests); interpolation and fallback; `resolveLanguage` explicit + auto cases. |
| `time.test.ts` | `zonedParts` for Asia/Tehran (+3:30), cross-midnight between Tehran/UTC/LA, New York DST jump; `todayKeyIn`; time zone validation/effective zone fallback; offset labels for hour, half-hour and 45-minute zones (`GMT+0` normalized to `GMT`); label parsing; sorted zone list; date-key parsing rejects impossible dates; `daysBetweenKeys`/`addDaysKey` across month/year/leap boundaries; Persian digits; number/percent/relative-time formatting. |
| `clock-calendar.test.ts` | Greeting periods (boundaries at 5/12/17/22), named and unnamed greetings in both languages; 12h/24h clocks, midnight/noon, seconds, localized digits; time zone display labels; calendar primary/week-start resolution including explicit weekdays; Gregorian Dec 2026 dual labels, 6-week March 2026 vs 5-week Feb 2026, leap Feb 2028; Sunday-first Gregorian and Jalali grids; Jalali Dey 1405 mapping and lengths, leap Esfand 1403 (30 days) vs 1404 (29); month shift year boundaries and invalid system guard; today/current-month from zoned parts; month titles, secondary range labels, short and long weekday labels; full and compact date labels in both languages/calendars. |
| `settings.test.ts` | Defaults shape (including `weekStart: 'auto'`, `network.enabled: false`, `companion.kind: 'cat'`, locale weekend defaults, markets `source: 'iran'` + default assets); localized pet default; junk fallbacks per field (including week start, network, companion kind, weekend days); valid custom values preserved (week start day, dog kind, sorted/deduped weekend days); cockatiel companion accepted and round-tripped; week-start normalization for `'auto'`, all seven weekdays and invalid values; weekend defaults per language, empty list preserved, invalid array fallback; weather city validation + city required for enabled; markets source fallback, base/quotes sanitization (case, duplicates, base exclusion, max 4, fallback) and Iran asset filtering/dedupe/cap/defaults; stable round-trips. |
| `stores.test.ts` | Links: default seed, intentional empty list preserved, unsafe URL rejection, dedupe, title fallback, 16 cap, `makeShortcut`, `linkGridColumns` 2–3 balanced rows capped at 6. Feeds: https-only URL validation, normalizing/dedupe/origin recompute, cache item validation + caps. Companion: default state, mood/date validation, invalid/future adopted date reset, 730-day pruning boundary, day math. |
| `grid-engine.test.ts` | Default 9-widget rects including network and notes (right stack reading 4×4, companion 4×3, notes 4×3) + no overlaps + bottom 10; `isValidRect` boundaries; move pushes links/markets; cascade when moving over weather; gaps stay after moving away; resize pushes; invalid bounds/min/max and rows overflow rejection (lowered reading then clock onto it); hidden ignored for collisions; `findSpot`/`showWidget` restoring remembered rect; normalize junk, clamped sizes, overlap repair, idempotence, round-trip of a valid layout, overflow fallback to default; `pointer-math` LTR/RTL move columns and resize widths. |
| `network.test.ts` | IPv4/IPv6 response parsing and malformed/HTML/whitespace rejection; `normalizeNetworkCache` key/fetchedAt/IP/latency validation and rounding; 5-minute freshness boundaries. |
| `search.test.ts` | `looksLikeHost`, `normalizeHttpUrl` allowed/blocked inputs; resolver empty input, raw https URL, host-like, localhost, engine queries + encoding; bangs override engines and unknown bangs fall through; unsafe schemes become searches; custom template validation/fallback. |
| `companion.test.ts` | Time-of-day boundaries; inclusive day count across year; bubble line by time/mood/override; random pet reply picker (8+ unique keys, boundaries, immediate-repeat guard); status/mood keys; seven-day strip ordering and boundaries; `withMood` immutability and overwrite. |
| `online-modules.test.ts` | Weather: geocode URL encoding, geocode parsing/dedupe/invalid drop/timezone fallback, metric vs imperial forecast URLs, forecast parse/rejection, WMO mapping table including unknown, cache key/normalizer/freshness. Markets: series URL with 20-day window + symbol encoding, currencies URL, parseSeries with gaps/single point/missing quote/non-positive values, empty/malformed rejection, 14-point sparkline cap, currencies parsing/rejection, fallback list size, cache normalizers/freshness, `currencyName` fallback; Iran market live.json URL/parsing/filtering/change handling, malformed rejection, cache normalizer and 10-minute freshness. |
| `rss-parser.test.ts` | `stripHtml` drops scripts/styles and collapses text; RSS 2.0 parsing (CDATA title/description, guid id, dates, unsafe `javascript:` link skipped, fallback date field, missing link skipped); Atom parsing (alternate link preferred, id, published, summary, link fallback); RDF/RSS 1.0; 30-item cap; typed errors (`invalid-xml` vs `invalid-format`) and empty/HTML/unknown roots. |
| `backup.test.ts` | Valid backup summary/counts (including todos/hasNote/focusSessions) and normalized pieces; older backups without `notes`/`focus` accepted with defaults, malformed `notes`/`focus` rejected; focused backup keeps prefs/timer/stats/favorites/mixes and counts sessions; wallpaper Blob decoding/type; custom→ambient downgrade when no wallpaper; wrong app / schema / malformed top-level / invalid JSON errors; missing slices / malformed list/layout rejected; wallpaper mime, dimensions, base64 and >4 MB errors; preview-storage createBackup → importBackupText → applyBackupImport round-trip including notes and focus; resetAllData removes every Raha key. |
| `notes.test.ts` | Notes store defaults and malformed-input fallback; multiline preservation, CRLF normalization, control-char stripping and 20,000-char cap; active-tab validation; todo cleanup/whitespace collapsing, blank/non-object drops, id generation/dedupe, done validation and 200-item cap; `makeTodo`; valid-state round-trip. |
| `focus-timer.test.ts` | Focus default durations/interval/auto flags; timestamp start/pause/resume/reset; pause excludes paused time; focus-time accrual splits across midnight in UTC and Asia/Tehran; focus → short break and long break after four sessions; auto-start breaks/focus with aligned `endsAt`; long sleep does not fabricate sessions; wake inside next-session window auto-starts; skip/manual switch do not complete sessions; task credit/label snapshot/locking during focus; prefs snapshot vs idle sync; remaining/progress boundaries; single driver set/ignore idle; junk state normalization. |
| `focus-store.test.ts` | Focus defaults and FOCUS_KEY; normalization of active sounds/favorites/custom mixes (clamping, dedupe, caps, reserved ids, malformed entries dropped); enabled vs audible sound lists; built-in/custom mix apply/save and full-list guard; round-trip and 400-day pruning; catalog lists all 26 requested sounds in four categories with correct counts, 5 valid predefined mixes and sane volume. |
| `focus-audio.test.ts` | Fake `AudioContext` lifecycle: only enabled/unmuted sounds start voices, noise buffers generated, simultaneous voices added/removed without rebuilding, pause stops and disposes sources and emits no further scheduled events, blocked autoplay and unsupported context outcomes, non-silent white/pink/brown beds, three-note chime creation and dispose closing the context. |
| `theme-contrast.test.ts` | Parses `src/styles/theme.css`: for each theme, `text`, `text-muted`, `text-faint`, `positive`, `negative` must be hex colours and achieve ≥4.5:1 against `--surface-solid`; for each of the 8 palettes × 2 themes, `accent` vs `on-accent` and `accent-strong` vs theme surface must be ≥4.5:1. |

Unit tests only import pure modules; if a new pure module matters, put it in a separately importable file (see `clock-logic.ts`, `companion-logic.ts`, `resolve-query.ts`) and add a test file. Avoid asserting on the current wall-clock date inside unit tests: pass fixed instants or date keys.

## 3. E2E test map (`tests/e2e/`)

All preview tests run against `http://127.0.0.1:4173/newtab.html` in a fresh browser context per test (clean `localStorage`). They use preview mode semantics: storage under `raha.preview.*`, permissions auto-granted, favicons null, no Chrome bookmarks.

| # | Test in `app.spec.ts` | What it proves |
| --- | --- | --- |
| 1 | `fresh load renders all widgets with zero external requests and no errors` | 9 shells render; weather/reading/markets/network off-state action buttons present (`Set up city`, `Add a feed`, `Turn on markets`, `Turn on network`); notes textarea visible; calendar, clock visible; the five default quick-link tiles occupy 2 visual rows; default theme light under Playwright’s light color scheme; **no external HTTP(S) requests**, no console errors or page errors. |
| 2 | `language, theme, palette and wallpaper switch instantly and persist` | Settings dialog opens; selecting `fa` flips `html lang/dir` and Persian search placeholder; switching back to English; Appearance → Dark sets `data-theme`; Golestan sets `data-palette`; Dusk Glass scene adds `.wp-dusk` inside the wallpaper layer; reload keeps theme, palette and scene. |
| 3 | `custom wallpaper uploads, applies, persists and can be removed` | Uploading `public/icon/128.png` via `#wallpaper-file` creates the custom preview, sets `wallpaperId='custom'`, shows `.wp-custom`, survives reload; Remove restores `ambient` and `.wp-ambient`. |
| 4 | `search resolves queries, raw URLs and bangs` | Engine menu picks Google and persists `search.engine`; `!d quiet tabs` navigates to DuckDuckGo; `example.com` navigates to `https://example.com/`; `!w Alan Turing` hits Wikipedia search; plain query uses Google; typing `!` shows six `.bang-chip`s and clicking YouTube fills `!yt `. Navigation targets are fulfilled via `page.route` stubs. |
| 5 | `layout edit mode moves, resizes, hides and persists` | Entering edit mode shows 9 editable shells; real pointer drag moves clock by 3 rows, pushing links and markets (verified in `raha.layout` and inline `grid-area`); keyboard Shift+Right/Down resizes weather to 5×4 and pushes calendar; keyboard ArrowRight nudges clock x to 1; Hide overlay button on companion leaves 8 shells and `visible:false`; Escape exits; reload keeps geometry/visibility; re-enabling companion via Settings › Widgets restores 9 shells. |
| 6 | `network opt-in: fetches IP and latency once, cached on reload` | Zero `api.ipmyp.ir` calls on fresh load; Turn on network triggers one mocked plain-text IP fetch, card shows `46.100.12.145` and `ms`; Privacy tab lists `api.ipmyp.ir` and shows the Network switch on; reload renders cached IP with no new call; Refresh triggers one more call. Route includes CORS headers for preview. |
| 7 | `layout drag and resize mirror in RTL` | Switch to Persian (`dir=rtl`), enter edit mode; dragging the clock left by two columns stores `x=2` (not negative/reversed); dragging the weather resize handle left grows width to 5. |
| 8 | `movement that would pass the 24-row cap is rejected` | 30 ArrowDown presses on reading (starts at x=8, y=0, h=4) stop at y=14 when the pushed notes widget reaches row 24; stored reading/companion/notes stay within 24 rows. |
| 9 | `weather opt-in: geocoding only in dialog, forecast once, cached on reload` | Zero geocode/forecast calls on fresh load; opening dialog + typing calls geocoding; selecting Tehran + Save calls forecast exactly once; card shows `14°`, “Partly cloudy”, “Humidity 41%”; reload renders cached `14°` with no new calls. Routes have CORS headers. |
| 10 | `markets: Iran default, edit assets, switch to global, cache and no fetches while off` | Zero calls to both hosts while off; default off state shows the `Turn on markets` button; Turn on triggers one mocked `nerkh.jahankhahan.shop` fetch, shows 4 default assets (`US Dollar`, `286,200`, `−1.23%`, `Iran market`, updated date/time), no Frankfurter calls; edit dialog selects Iran with 4 asset rows and fetches no currencies; remove/add asset to Tether and Save persists without refetch; switch dialog to Global triggers one currencies fetch, Save triggers one Frankfurter series fetch and card shows `USD → EUR`, `0.9350`, `+0.12%`, `ECB daily`; reload uses cached global data; switching back to Iran reuses cached snapshot with zero new Iran calls. |
| 11 | `reading: add feed only after dialog flow, renders stories, cached on reload` | Zero feed calls on load; adding an `http://` URL is rejected with an inline error and no fetch; adding `https://example.com/feed.xml` fetches once, creates a feed row; card renders both mocked stories; reload keeps stories with no new fetch; an HTML “feed” is rejected with the parse error and does not add a feed. |
| 12 | `clock timezone, favourite mood and pet kind persist` | Fresh default shows the cat art; clock dialog search “Tokyo” → select Asia/Tokyo → Save shows “Tokyo” + “GMT+9”; choosing the 5th mood marks it pressed and caption contains “Great”; two pet clicks show non-empty, different random replies; companion dialog switches to Dog, `.companion-art[data-pet="dog"]` and `.dog-art` appear, then switches to Cockatiel, `.companion-art[data-pet="cockatiel"]` and `.cockatiel-art` appear and the dog art is removed; reload keeps Tokyo, the chosen mood and the cockatiel. |
| 13 | `weekend day selection updates settings and highlights calendar days` | Fresh English defaults highlight Sat/Sun in the weekday header and day cells; toggling weekend chips in Settings › General stores `weekendDays: [1, 5]`; closing settings updates header `data-weekend` labels to Mon/Fri and keeps day cells highlighted. |
| 14 | `week start setting reorders calendar columns and persists` | Fresh English defaults start the calendar on Monday; choosing Sunday in Settings › General stores `weekStart: 0`, reorders the weekday header and weekend chips to Sunday-first, and changes the first grid cell to a Sunday; reload keeps it; switching language to Persian keeps the explicit Sunday; setting `auto` stores `'auto'` and switches to the Persian Saturday-first week. |
| 15 | `notes and tasks persist across tabs, edits and reload` | Default Notes tab writes a multiline note; clicking Tasks shows the empty state; adding via the button and Enter appends two tasks; the label checkbox marks the first done (checked + strikethrough state), deleting the second leaves one; stored `raha.notes` holds the active tab, note text and task state; reload reopens the Tasks tab with the checked task, switching back restores the note, and ArrowRight moves focus/selection with the roving tabindex. |
| 16 | `backup export, import and reset round-trip` | Download backup via UI → JSON has `app:'raha'`, `schema:1`; modify userName/theme/palette/wallpaper → import via `#backup-file` → confirmation dialog shows summary + file name → Replace reloads with dark Dusk, `.wp-dusk`, “Imported” greeting; invalid backup (wrong app) shows inline error and no confirm dialog; Erase all data → confirm → reload returns to light Lapis defaults and removes “Imported”. |
| 17 | `extension.spec.ts` — `unpacked extension overrides new tab…` | Launches real `.output/chrome-mv3` in Playwright **Chromium** persistent context (`channel: 'chromium'`, headless), opens `chrome://newtab/`, asserts URL is `chrome-extension://<32-char-id>/newtab.html`, title “Raha”, 9 shells, off states; `chrome.runtime.getManifest()` has `permissions: ['storage','favicon']`, `optional_permissions: ['bookmarks']`, `optional_host_permissions: ['https://*/*']`, no `host_permissions`, no `background`, newtab override; **zero external HTTP(S) requests** and no errors on fresh load; writes a note and polls `chrome.storage.local.get("raha.notes")`; settings language switch to Persian reflects in `html` attributes and text, survives reload, restores the note, and `chrome.storage.local.get('raha.settings')` has `language: 'fa'`. |
| 18 | `focus.spec.ts` — `focus timer starts, pauses, resumes, completes a session and switches phases` | With `page.clock` at a fixed instant: opens Focus, default 25:00, title changes to `25:00 · Focus · Raha`, fast-forwards to 23:59, pauses (title shows paused; 2-minute pause does not reduce remaining), resumes to completion → Short break 05:00, idle title restored to Raha, one cycle dot done, stored phase/idle/session/focusSeconds = 1/1500, Skip to Focus, starts + resets after 60s (stored focusSeconds 1560); zero console/page errors. |
| 19 | `focus.spec.ts` — `focus timer survives reloads, background sleep and stale tab handoff` | Starts, fast-forwards to 23:00, reloads → title and top control still show 23:00 and stored status running; rewrites preview state to a timer whose `endsAt` was 10 minutes ago with a stale other-tab driver, reloads → idle title, Focus opens on Short break 05:00, stored stats one session/1500 seconds (no phantom sessions). |
| 20 | `focus.spec.ts` — `focus settings, auto-start, notifications and permission fallback work` | Fake granted `Notification` constructor; edits durations (1/1/2), long-break every 2, goal 20, auto-start breaks on, notifications on; Save persists prefs; Start + fast-forward 61s auto-starts 1-minute short break with 00:59 left and running title; fake notification records “Focus session complete”; another 59s ends break idle; one session stored. |
| 21 | `focus.spec.ts` — `focus settings surface unsupported notifications without enabling them` | With `window.Notification` undefined, opening Focus settings shows the inline unsupported alert; clicking the notifications switch keeps it off; Save stores `notifications: false`. |
| 22 | `focus.spec.ts` — `sound studio plays, mixes, mutes, favorites, saves and restores mixes` | 26 cards; play Rain then Fireplace simultaneously (cards/mixer rows `data-playing`), per-sound rain volume 30, mute/unmute fireplace, master volume 40 stored as 0.4 and rain 0.3; favorite Forest filters to one card then All restores 26; save custom mix “My calm”; pause/resume mixer transport; Clear mix empties rows and disables transport; apply Cozy Night starts three rows; delete custom mix via ConfirmDialog; reload restores Cozy Night active paused (no autoplay) and Forest favorite; zero external requests and console/page errors. |
| 23 | `focus.spec.ts` — `focus sessions link to existing tasks and update stats and notes` | Seeds Notes todos (one done); task select lists only unfinished + none; selecting Write report, Start disables select, fast-forward 25m completes focus → stored task stats 1500s/1 session/label; Stats shows 25m today, 1 session, 25% goal, 7 week columns with today bar, task row “Write report / 25m, 1 session”; setting goal 20 updates to 125% and “Daily goal reached.”; Back to page shows `25m` badge on the task row. |
| 24 | `focus.spec.ts` — `focus mode works in Persian RTL at a mobile viewport without overflow` | 390×844, switches to Persian, opens Focus; asserts Persian heading, no horizontal overflow on focus/sounds/stats tabs, ≥44 px heights for back/settings/tab/primary controls, 26 sound cards, ≥44×44 px sound play/favorite/mute controls, three stat cards; zero page errors. |

`tests/e2e/serve.mjs` is the static preview server; `tests/e2e/visual.mjs` is the screenshot generator and is **not** part of `playwright test` (filename doesn’t match `*.spec.ts`).

## 4. Patterns for writing tests

### Unit tests

- Import from `@/…`; use `describe`/`it`/`expect` from `vitest`; put fixtures and helpers inline (there is no shared fixture directory — keep each test self-contained). Existing inline fixtures: geocode/forecast JSON objects, Frankfurter series objects, RSS/Atom/RDF XML strings, preview backup object.
- Test edge cases and rejected inputs, not just happy paths. If behaviour depends on time zone, pass the exact `tz` and a fixed `Date` (e.g., `new Date('2026-12-26T06:11:00Z')`). For “today”, pass an explicit date key like `'2026-12-26'`.
- Do not call `fetch`, `chrome.*`, timers or the filesystem in unit tests (except the i18n/theme tests that read `src/` files, which is intentional).
- If you need a new pure helper to make logic testable, extract it rather than testing through React. Rendering components in jsdom is not set up (no React Testing Library); UI behaviour is covered by Playwright.

### Preview E2E tests

- Use the default `{ page }` fixture; each test gets a fresh context. Navigate with `await page.goto('/newtab.html')` (baseURL is configured) or `page.goto('http://127.0.0.1:4173/newtab.html')` for URL assertions.
- **Seed data before the first load** with `page.addInitScript` and flattened keys (without the `raha.preview.` prefix):

  ```ts
  const seed = { 'raha.settings': { version: 1, language: 'fa', /* … */ }, 'raha.companion': { /* … */ } }
  await page.addInitScript((data) => {
    for (const [k, v] of Object.entries(data)) localStorage.setItem(`raha.preview.${k}`, JSON.stringify(v))
  }, seed)
  ```

  A complete seeding example is `demoSeed()` in `visual.mjs`. For persistence tests, don't seed via initScript (it would re-run on reload and reset edits); either start unseeded or use one initial `goto` then `page.evaluate` to set keys and reload.
- **Read persisted preview state** with:

  ```ts
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('raha.preview.raha.layout') ?? 'null'))
  ```

- **Mock cross-origin APIs** with `page.route` before `goto`. Fulfilled responses **must include CORS headers** or the page fetch fails:

  ```ts
  const CORS_JSON = { 'access-control-allow-origin': '*', 'content-type': 'application/json' }
  await page.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({ status: 200, headers: CORS_JSON, body: JSON.stringify(payload) }))
  ```

  Feed XML needs `'content-type': 'application/rss+xml; charset=utf-8'` plus `access-control-allow-origin: *`. Search-navigation tests also use route stubs so no real network is needed.
- **Count calls** in the route handler (`let forecastCalls = 0; forecastCalls += 1`) and assert 0 while disabled, exact numbers after enabling, and no new calls after reload while cached. Note TTLs are computed from `Date.now()` in page context.
- **Selectors:** prefer role/name (`getByRole('button', { name: '…' })`, `getByRole('dialog', { name: '…' })`) and stable classes/data attributes already used in the app (`.widget-shell[data-widget="clock"]`, `.edit-hide`, `.market-row`, `.mood-btn`, `.bang-chip`, `.edit-helper`). Avoid coupling to generated message ids or deep DOM structure unless necessary. Closed ConfirmDialogs inside Settings share DOM; scope to direct children or role names (`getByRole('dialog', { name: 'Replace your data with this backup?' })`).
- **Storage selectors in dialogs:** `dialog[open] > .settings-dialog > .dialog-head .icon-btn` closes settings; `dialog[open] .dialog-foot-actions .btn-primary` for the save button in weather/markets dialogs (ClockDialog and CompanionDialog use plain `.dialog-foot` buttons, select by name `Save`). The helper functions `openSettings`/`closeSettings` at the top of `app.spec.ts` show the pattern.
- **Timing:** rely on Playwright auto-waiting `expect(locator)` rather than sleeps. Where a negative network assertion is needed after reload, a short `waitForTimeout(300)` after the UI is visible is acceptable (existing tests do this). Waits already cover the dialog open animation.
- **Dates/times:** E2E tests generally assert labels/RTL/dates stable around the current day; Focus timer tests use `page.clock.install({ time })` and `page.clock.fastForward(ms)` for deterministic countdown/completion/auto-start assertions. When mocking `Notification`, replace `window.Notification` via `page.addInitScript` with a class exposing static `permission`/`requestPermission`, constructor recording, and `close()`; when testing unsupported notifications set it to `undefined`. Focus preview state is seeded under `'raha.focus'` via the same localStorage init pattern. `audio-engine.test.ts` uses a fake `AudioContext`; E2E sound tests prove real headless Chromium playback state transitions, not audible quality.
- **Focus selectors:** use `.top-ctrl-focus` (or locale-aware `.focus-shell`, `[data-sound]`, `.focus-mix-row`, `.focus-mixer-plate`, `#focus-task-select`, `#focus-mix-name`, `#focus-master-volume`) and scope category chips to `.focus-category-chips` because heart buttons also contain “favorites” in their labels. Existing Layout tests use `.top-ctrl:not(.top-ctrl-focus)` because Focus is now the first top control. In Persian RTL open Focus via `.top-ctrl-focus` rather than the English aria-label.

### Real-extension E2E

- Build first. In the test, create a temp user-data dir with `mkdtempSync(join(tmpdir(), 'raha-extension-'))`. Launch:

  ```ts
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium', headless: true, viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  })
  ```

  Use `resolve('.output/chrome-mv3')`; run tests from the repo root. `channel: 'chromium'` uses the full Playwright Chromium build (not the headless shell, not branded Chrome); extensions load in its new headless mode.
- Open `await page.goto('chrome://newtab/')`; Chrome’s new-tab override redirects to the extension’s `newtab.html`. Evaluate Chrome APIs in the page with string scripts (`page.evaluate('chrome.runtime.getManifest()')`, `page.evaluate('chrome.storage.local.get("raha.settings")')`) to avoid typing `chrome` in Node context.
- Capture external requests with `page.on('request', …)` filtering `^https?:`; an extension fresh load should produce none. Note Chrome favicon lookups (`_favicon`) are `chrome-extension://` or browser-internal, not counted as page HTTP requests.
- Real permission prompts cannot be scripted headlessly. Test permission-dependent UI only in preview (auto-granted) and leave real prompts to the manual checklist.

### When changing tests

- Update counts in `AGENTS.md`, `docs/CONTEXT.md` and this file (the README is intentionally a high-level overview). The docs currently say **179 unit / 26 E2E**.
- Keep `AGENTS.md` gotchas in sync if you discover a new pitfall (selectors, browser behaviour, timers, etc.).
- The i18n scan test (`no Persian outside src/lib/i18n`) applies to everything under `src/`; data files with Persian literals must live in `src/lib/i18n/` or in tests/fixtures (tests are excluded from the scan). E2E demo data lives in `tests/e2e/visual.mjs` so it is fine.

## 5. Screenshots (`tests/e2e/visual.mjs`, `pnpm screenshots`)

- Not part of the Playwright test run; a plain Node script launched with Playwright Chromium (`chromium.launch({ headless: true })`).
- Needs the preview server running on port 4173 with the current build:

  ```bash
  pnpm build
  node tests/e2e/serve.mjs .output/chrome-mv3 4173 &
  pnpm screenshots
  ```

- Seeds each scenario via `addInitScript` (`demoSeed('en' | 'fa')` builds weather/Iran-market/network/feeds/companion/notes demo data with `Date.now()`-relative timestamps; English demo shots use the dog pet, Persian shots the cat; settings vary per shot). Uses a fresh browser context per shot (1440×900, plus one 1280×800 view) and records console/page errors; it prints `ERRORS []` at the end and writes 24 PNGs to `docs/screenshots/`:
  `01-first-run-light`, `02-first-run-dark`, `03-lapis-dark-en`, `04-dusk-dark-en`, `05-porcelain-light-en`, `06-golestan-dark-fa`, `07-fa-light-first-run`, `08-edit-mode-dark`, `09-settings-general`, `10-settings-appearance`, `11-settings-widgets`, `12-settings-privacy`, `13-settings-data`, `14-dialog-clock`, `15-dialog-weather`, `16-dialog-links`, `17-dialog-feeds`, `18-dialog-markets`, `19-dialog-companion`, `20-lapis-dark-1280`, `21-sakura-dark-en`, `22-emerald-light-en`, `23-violet-dark-fa`, `24-crimson-light-en`.
- Screenshots are not pixel-diffed against baselines. Do not regenerate committed `docs/screenshots/` for routine UI tweaks; use temporary captures for visual review and leave the committed files untouched. Refresh them only when explicitly requested, reviewing the affected shots by eye before committing. They are deterministic in layout/content except for the live clock time and relative times. The current committed 24 predate the Notes & tasks widget and Focus Mode; Notes was verified with temporary preview captures (1440×900 English/Persian light/dark and 390×844 English light; min 3×3, default 4×3 and max 8×6; zero console errors) and Focus Mode/Sound Studio with temporary captures at 1440×900 (English light/dark, Persian dark, Focus/Sounds/Stats/settings) and 390×844 (English/Persian). `demoSeed` also seeds a note/tasks example for the next refresh; Focus demo data can be seeded via `raha.focus` in the same pattern.
- The demo screenshots are **not** evidence that live APIs work; they use seeded cache entries. Live API behaviour is covered separately by unit fixtures and (for CORS) a manual check.

## 6. Manual verification checklist

Only a real browser session can confirm these. Repeat them before calling a release good:

1. Load the unpacked build in your normal Chrome profile (and, if relevant, a second Chrome/Chromium channel). Verify new tab override, theme flash, fonts, RTL, gestures and toolbar behaviour.
2. Quick links → toggle **Show Chrome bookmarks**: check the prompt wording, accept and verify bookmarks-bar items (≤24) appear; toggle off and verify manual shortcuts still work; deny the prompt on a fresh profile and confirm the inline message and off state. Network → **Turn on network**: confirm the `api.ipmyp.ir` prompt, accept, verify the real IP and latency appear (`https://api.ipmyp.ir/` returns plain-text IP), manual refresh works within the 7/min rate limit, and turning it off releases the host permission. Deny the prompt and confirm the inline message and off state.
3. Add a real RSS feed over HTTPS: check the per-origin permission prompt, success list refresh, bad URL/invalid feed error, removing the feed and confirming the host permission is released (chrome://extensions → site access / permissions). Try with a feed using redirects and one that is offline.
4. Weather: search a real city in English and Persian, verify autocomplete results (geocode calls only while dialog is open), save, check units toggle and the “sync clock” option, wait/refresh past the 20-minute TTL if practical, and observe stale/error states by going offline then pressing refresh.
5. Markets: enable with the default Iran source and confirm the `nerkh.jahankhahan.shop` permission prompt plus live Toman rates; edit assets, switch to Global (check currencies load lazily and global rates/sparkline), switch back, and verify turning markets off or switching to Global releases the Iran host permission. Check error/stale states by going offline.
6. Custom wallpaper: upload a large photo (check resizing/memory), reload, export a backup and re-import it on the same/another profile (verify the image is restored from the backup, which automated tests do not cover end-to-end in the extension), then remove it.
7. Check favicons in a profile with history (Chrome’s cache) versus the generic fallback; confirm no external image hosts are contacted.
8. Check 1440×900, 1280×800, 1024×768, 900×700 (stacked), and a narrow window; light/dark/auto; all eight palettes; a couple of wallpapers; English and Persian. Check companion cat/dog/cockatiel at min/default/tall/wide rects, the notes/tasks widget at min and default rects (typing, tab switching, task check/delete, reload persistence), the week-start select and weekend-day highlighting in both calendar systems, and reduced motion for hearts/dialog animations.
9. Export → erase all data → import a backup in a fresh extension profile; confirm settings, layout, links, feeds, companion mood history, notes/tasks, focus prefs/stats/favorites/mixes and custom wallpaper are restored.
10. Focus Mode: listen to all 26 sounds and mixes on real speakers/headphones (no clipping/annoying loops, calm mix balance), confirm per-sound/master volume/mute, save/apply/delete a custom mix, exit Focus and verify audio continues on the page, reload and verify paused restore (no autoplay), background/sleep the tab and verify timer accuracy, request notification permission from the Focus settings toggle and verify real notification + chime at session end (accept and deny), test with no Notification support, and check RTL/mobile widths/touch targets.
11. Optional: run a screen reader pass over settings tabs, dialogs, edit mode, the notes tablist/task checkboxes, the companion and Focus Mode tabs/dial/sound controls.

## 7. Known test gaps

- No automated real-Chrome permission prompt interaction (bookmarks/RSS/Network/Iran-market hosts) and no headed-browser test; preview tests auto-grant. The Network and Iran-market E2E mocks include CORS headers and do not prove the real CORS-less fetches work after a host-permission grant (manual check).
- No E2E test for restoring a custom wallpaper through backup import in a real extension (unit schema + preview upload/remove cover parts).
- No waiting out of TTLs; no test of refresh intervals across minutes/hours. No test for the browser having two tabs open with concurrent edits (code relies on `storage.onChanged`).
- No tests for `chrome.bookmarks` events/real bookmark flattening beyond `readBookmarksTree` logic being referenced only through preview (which returns empty).
- No visual regression/pixel diff, no automated axe/Lighthouse audit, no performance budget test, no Firefox build test.
- No CI workflow running the suites on push; everything is local commands.
- `pnpm dev` and `pnpm zip` are not exercised by the suite.
- Focus Mode audio is verified by state/UI assertions and a fake-AudioContext unit suite, not by listening tests; real speaker output, mobile browser audio/autoplay, real OS notification permission prompts/delivery, and true multi-tab concurrent timer races (beyond the stale-driver handoff test) remain manual.
- No E2E waits through long real-time sessions; Focus timer tests use `page.clock` or seeded timestamps. Audio synthesis recipes’ musical/atmospheric quality is a subjective manual check.
