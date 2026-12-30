# AGENTS.md — working on Raha

Raha is a personal Chrome Manifest V3 new-tab extension: calm, bilingual (English/Persian), local-first, with zero telemetry, ads, accounts or background work. Current version 0.1.0. Source is TypeScript/React under `src/`, built with WXT into `.output/chrome-mv3`.

This file is the operating manual for any future coding session (human or AI). Read these in order before changing code:

1. `docs/CONTEXT.md` — current state, what is verified, open threads, a ready-to-paste next-session prompt
2. `docs/ARCHITECTURE.md` — how the page, storage, theming, grid and online data work; recipes for adding things
3. `docs/DATA-MODEL.md` — when touching storage, caches, backups or settings
4. `docs/DESIGN-SYSTEM.md` — when touching UI, CSS, palettes, scenes, layout or accessibility
5. `docs/TESTING.md` — when adding or changing tests
6. `docs/design.md` — the approved design spec; `docs/DECISIONS.md` — why things are the way they are

Folder-level guides: `src/README.md`, `src/features/README.md`, `src/styles/README.md`, `tests/README.md`.

## Commands

```bash
pnpm install                 # install deps; postinstall runs wxt prepare (generates .wxt/)
pnpm dev                     # WXT dev mode (needs a real Chrome; not used in headless CI)
pnpm build                   # production extension in .output/chrome-mv3
pnpm typecheck               # tsc --noEmit
pnpm lint                    # Biome check, must report no errors or warnings
pnpm format                  # Biome write (run before finishing)
pnpm test                    # Vitest unit tests (jsdom)
pnpm e2e                     # Playwright tests; needs pnpm build + Playwright Chromium
pnpm screenshots             # refresh docs/screenshots only when explicitly requested (needs preview server)
pnpm icons                   # re-render public/icon/{16,32,48,128}.png from icon.svg (ImageMagick)
pnpm check                   # typecheck + lint + unit tests + build
```

Playwright's browser must be installed once: `pnpm exec playwright install chromium`. If the default download host is blocked, use a mirror (`PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright` worked in this environment). Tests need `.output/chrome-mv3` built; `pnpm e2e` starts its own preview server on port 4173.

## Non-negotiables

### Privacy, permissions and network

- **Manifest permissions are exactly** `permissions: ['storage', 'favicon']`, `optional_permissions: ['bookmarks']`, `optional_host_permissions: ['https://*/*']`. No `host_permissions`, no background/service worker, no content scripts. Adding a required permission is a breaking change for installed users (Chrome disables updated extensions that gain permissions); prefer optional permissions requested from a direct user click. `tests/e2e/extension.spec.ts` pins this manifest.
- **Zero telemetry**: no analytics, ads, accounts, crash reporting, remote logging, remote fonts/scripts, cookies or fingerprinting. Never add a request without a direct user benefit and explicit opt-in.
- **All non-favicon network calls go through `src/lib/online.ts`** (`fetchText`/`fetchJson`: HTTPS only, `credentials: 'omit'`, `cache: 'no-store'`, timeout, abort). The only other outbound mechanism is Chrome's `_favicon` endpoint via `faviconUrl()`.
- **Nothing fetches at rest.** Online features (weather, markets, reading, network) are off or empty by default. Mount effects fetch only when the feature is enabled, cache is stale/missing, and a tab is open. City geocoding runs only while the weather dialog is open and the person types. No background timers. Manual refresh is explicit. The Network widget (`https://api.ipmyp.ir/`) requests an optional host permission for that single origin from the enabling click (no CORS on the endpoint) and releases it when turned off. The Markets widget's default Iran source (`https://nerkh.jahankhahan.shop/data/live.json`) follows the same optional-origin-permission pattern (no CORS headers); the global source uses CORS-enabled Frankfurter without a host permission.
- **Focus Mode audio is local.** All 26 ambient sounds are synthesized with the Web Audio API from code in `src/features/focus/`; no audio files, YouTube iframes, streams or sound CDNs are fetched. Do not download, extract or host copyrighted YouTube audio. Keep the `SoundDefinition -> voice builder` seam if licensed sample sources are added later, and require a direct user gesture before creating/resuming an `AudioContext`.
- **Every new outbound request must be documented** in `PrivacyPanel.tsx` (`REQUEST_ROWS`), `docs/WIDGETS.md` and `docs/CONTEXT.md`; tests must cover that it does not fire while disabled.
- Treat all stored, imported, bookmarked and feed data as untrusted: pass every read/import through a `normalize*` function; validate URLs (`http`/`https` only); strip HTML with `stripHtml` (no `dangerouslySetInnerHTML`, no `eval`).
- Chrome APIs are accessed only via `src/lib/browser.ts` (`getChrome()`, `isExtension()`) and `src/lib/permissions.ts`; both have safe preview fallbacks used by tests.

### UI, i18n and time

- **All user-visible copy goes through `t(key)`** with keys in both `messages.en.ts` and `messages.fa.ts` (same keys, same `{placeholders}`; tested). Never leave user-facing literals in components; error strings are keys too.
- **No Persian/Arabic characters in code outside `src/lib/i18n/`** (tested, including Persian digits and `٪`). Use `toLocaleDigits`, `formatNumber`, `formatPercentWhole`, `formatPercentChange`, or the catalogs. Dynamic keys must satisfy `MessageKey`: `` t(`widget.${id}.title` as MessageKey) ``.
- **Calendar dates are different from locale formatting.** Use `calendar-logic.ts` helpers (`fullDateLabels`, `clockDateLabels`, `monthTitle`, `secondaryRangeLabel`), which force `fa-IR-u-ca-gregory` for Gregorian dates. `localeOf('fa')` is `fa-IR` whose default calendar is Persian — do not use it for Gregorian month/day names.
- Use logical CSS properties (`padding-inline`, `inset-inline`, `margin-inline-start`, etc.); wrap Latin/numeric runs inside RTL text with `<bdi className="ltr">` or `dir="ltr"`. Test both `dir="ltr"` and `dir="rtl"`.
- **Time zone rule:** clock, calendar "today", relative-day math and companion mood keys all use `effectiveTimeZone(settings.clock.timezone)`. Use `zonedParts(now, tz)` from `src/lib/time.ts`; never derive "today" from local `new Date()` directly for those features. Weather uses its city's time zone only for its own daily min/max.
- **Theme rule:** colours come from CSS variables in `src/styles/theme.css`. No raw hex values in components/CSS beyond `PALETTES[].preview` swatches and the icon SVG. A new token must be defined for both themes and all palettes that need it.
- **Container queries:** `.widget-shell` is the size container (`container-type: size`). Use `cqw`/`cqh` only on its descendants (not on `.widget-shell` itself). Never use `transition-all` on a container-query-sized element. Widgets must work at their min and max rects and scroll internally rather than clip critical controls.
- **Dialogs:** use `src/components/ui/Dialog.tsx` (native `<dialog>`, `showModal`, focus restore) and `ConfirmDialog` for destructive confirmations. No `alert`/`confirm`/`prompt`, no toast library — feedback is inline text or immediate UI change. Settings panels contain closed `ConfirmDialog`s in the DOM, so Playwright selectors should use `getByRole('dialog', { name })` or `dialog[open] > .settings-dialog …`.
- Visual changes should be checked at 1440×900 and at narrow/stacked widths, in light and dark, English and Persian. Do not regenerate committed `docs/screenshots/` for routine UI tweaks; use temporary preview captures for visual checks. Refresh them only when the user explicitly asks.
- Respect `prefers-reduced-motion`; no entrance animations on new-tab open; no automatic popups, tours, notifications or sounds.

### Code conventions

- Strict TypeScript. Biome formats (single quotes, no semicolons, trailing commas, 100 cols). `pnpm lint` must be clean (warnings count as diagnostics in our standard). Two deliberate overrides exist in `biome.json`: `useExhaustiveDependencies` is off (effects intentionally use derived keys like `cacheKey`, `hasCache`, `cacheSlice.ready` — think about deps yourself), and a11y interaction rules are relaxed only for `BentoGrid.tsx`'s custom drag surface.
- Runtime dependencies are only `react`, `react-dom`, `lucide-react`, `jalaali-js`. Do not add a state library, CSS framework, date library, RSS parser package or fetch wrapper without a strong reason; the project deliberately keeps them tiny and tested.
- Layout state changes go through pure functions in `src/features/layout/grid-engine.ts`; pointer-to-grid math lives in `src/features/layout/pointer-math.ts` and handles LTR/RTL mirroring. React components never compute collision logic themselves.
- Storage reads/writes go through `useStorageSlice` / `readStored` / `writeStored` in `src/lib/storage.ts` with a stable module-level normalizer. Use functional `setValue(prev => …)` when concurrent async completions may write the same slice. Never edit storage values in place.
- Effects that fetch must follow the patterns in `WeatherCard.tsx` / `MarketsCard.tsx` / `ReadingCard.tsx` / `NetworkCard.tsx`: cache-first render, freshness check, `AbortController` + sequence ref guard, keep stale cache on failure, error keyed by cache key, and include `hasCache`/cache value in deps where clearing caches should trigger a refetch. Remember React StrictMode double-invokes effects in dev/preview.
- Keep pure logic in separately testable files and add unit tests under `tests/unit/` when behaviour has edge cases. Add or extend Playwright tests for user flows in `tests/e2e/app.spec.ts`.
- Never commit `node_modules/`, `.output/`, `.wxt/`, `test-results/` or `playwright-report/` (already gitignored). Version lives only in `package.json`; `wxt.config.ts` reads it for the manifest.

## Before you say a change is done

1. `pnpm format` then `pnpm check` (typecheck, lint with zero diagnostics, 179 unit tests, production build).
2. `pnpm e2e` if UI, storage, permissions, manifest, network, layout or locales changed (26 tests, including the real unpacked-extension test).
3. If the manifest, permissions, network calls, stored schema, widgets, scripts, test count or file structure changed: update the matching docs in the same commit (`AGENTS.md`, `docs/CONTEXT.md`, `DATA-MODEL.md`, `WIDGETS.md`, `ARCHITECTURE.md`, `TESTING.md`, `DEVELOPMENT.md`, `CHANGELOG.md`; update `README.md` when the user-facing overview, setup or highlights change).
4. If visuals changed: verify in preview or temporary screenshots; do not regenerate committed `docs/screenshots/` unless the user explicitly asks.
5. Report what was verified automatically vs what still needs an eyeball check in a real Chrome profile (real permission prompts, real favicons, look on the actual display).

## Known gotchas

- **Branded Google Chrome ignores `--load-extension`** (since Chrome ~137). `tests/e2e/extension.spec.ts` uses Playwright's Chromium with `channel: 'chromium'`, a persistent context and `headless: true`. Do not switch it to `channel: 'chrome'`.
- **Native dialogs nest in the DOM:** closed `ConfirmDialog`s inside settings have `.dialog-head .icon-btn` too. Use direct-child selectors (`dialog[open] > .settings-dialog > .dialog-head`) or accessible role names.
- **React normalises inline grid styles to `grid-area: row / col / span h / span w`**; Playwright assertions check `grid-area` or read layout storage instead of `grid-row`.
- **Preview mode** (used by Playwright and static preview) stores slices in `localStorage` under `raha.preview.raha.*`. Seeding via `page.addInitScript` must pass keys like `'raha.settings'` (without the preview prefix), not `{ settings }`.
- **Window size quirks in tests:** Playwright defaults to `colorScheme: 'light'`, so theme `auto` resolves light on fresh preview tests. Viewport 1440×900 shows the 12-column desktop grid; below 900 px the grid switches to a single-column stack and edit controls are hidden.
- **Real favicons** require history/cache; in a fresh test profile Chrome shows generic globe icons from `_favicon`. Fallback letter tiles appear only if the `<img>` errors or is not in an extension.
- **RTL grid math:** CSS Grid line 1 is on the right in RTL, so column `x=0` is rightmost. Pointer drag and resize convert through `pointer-math.ts`; never assume `clientX` grows with `x`. Preview tests auto-grant optional host permissions, so the Network permission prompt only appears in a real extension.
- **Screenshots are seeded with demo data** by `tests/e2e/visual.mjs` (localStorage cache entries with `Date.now()`), so they render the same layout without network requests. They are not proof that live APIs are configured.
- **Focus Mode is a full-screen overlay, not a grid widget.** `FocusProvider` and `SoundStudioProvider` wrap `Page` in `App.tsx`, so timer and audio keep running when the overlay closes or switches tabs. `PageControls` has three `.top-ctrl` buttons now; tests targeting Layout should use `.top-ctrl:not(.top-ctrl-focus)`. Timer state advances from timestamps (`endsAt`, `runStartedAt`) with a single driver tab heartbeat; never count `setInterval` ticks for remaining time or credit. Audio playback never auto-resumes after reload (autoplay policy); active sounds/volumes restore paused. Notifications use the browser `Notification` API behind `src/lib/notify.ts` and request permission only from the settings toggle click; no manifest permission is needed. Unit audio tests use a fake `AudioContext`; headless Playwright proves playback starts and cleans up, not audible quality.

## Where to put which doc update

| Change | Update |
| --- | --- |
| New widget or widget size/behaviour | `docs/WIDGETS.md`, `docs/DATA-MODEL.md` (if stored), `docs/ARCHITECTURE.md` recipes/defaults, `docs/CONTEXT.md` |
| New palette, scene or theme token | `docs/DESIGN-SYSTEM.md`, `docs/DATA-MODEL.md` enums, contrast test |
| New setting / storage key / cache / backup field | `docs/DATA-MODEL.md`, `docs/ARCHITECTURE.md`, backup tests, `docs/WIDGETS.md` if user-visible |
| New outbound request / permission | `PrivacyPanel.tsx` rows, `docs/WIDGETS.md`, `docs/CONTEXT.md`, tests proving no fetch while off |
| New locale / formatting helper | `docs/ARCHITECTURE.md` i18n section, `docs/DEVELOPMENT.md` recipe, tests |
| New script, test or tooling requirement | `package.json`, `README.md`, `docs/DEVELOPMENT.md`, `docs/TESTING.md` |
| Release/version bump | `package.json`, `CHANGELOG.md`, `docs/CONTEXT.md` |

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, code comments, or a pixel clone from a reference, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, UI, copy, or code comments: `antislop`: `.agents/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.agents/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.agents/skills/antislop-copywriting/SKILL.md`
- Code comments: `antislop-code`: `.agents/skills/antislop-code/SKILL.md`
Before starting UI, web, copy, or code comment work, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice. For a task with no UI, copy, interface, or comment surface, do not load or apply antislop and do not ask the mode question.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
