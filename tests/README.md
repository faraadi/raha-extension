# `tests/` — test guide

Quick orientation for the test suites. Full descriptions of what each test pins, how to add tests and the manual checklist are in [`docs/TESTING.md`](../docs/TESTING.md). Rules live in [`AGENTS.md`](../AGENTS.md).

```
tests/
  unit/                  Vitest (jsdom) specs: pure logic, normalizers, parsers, token contrast
  e2e/app.spec.ts        Playwright preview-mode widget/page flows (16 tests, static server, localStorage-backed storage)
  e2e/focus.spec.ts      Playwright preview-mode Focus Mode/sound studio flows (7 tests, page.clock/fake Notification)
  e2e/extension.spec.ts  Playwright test loading the real built extension in Chromium (1 test)
  e2e/serve.mjs          Tiny static server for .output/chrome-mv3 (port 4173)
  e2e/visual.mjs         Screenshot generator (not part of playwright test; seed demo data → docs/screenshots)
```

At this snapshot: **176 unit tests**, **24 Playwright tests**, **24 committed screenshots** (predating Notes & tasks and Focus Mode; refresh is opt-in).

## Commands

```bash
pnpm test                # all Vitest specs once (npm script: vitest run)
pnpm test:watch          # watch mode
pnpm exec vitest run tests/unit/search.test.ts
pnpm exec vitest run -t "bangs"

pnpm build               # required before E2E; emits .output/chrome-mv3
pnpm e2e                 # Playwright tests; starts preview server on 127.0.0.1:4173 if none is running
pnpm exec playwright test tests/e2e/app.spec.ts -g "weather"
pnpm exec playwright test tests/e2e/extension.spec.ts

# screenshots (not part of e2e)
node tests/e2e/serve.mjs .output/chrome-mv3 4173 &
pnpm screenshots
```

Browser setup: `pnpm exec playwright install chromium`. If the default Playwright CDN is blocked, use `PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright` (this worked in the original environment). Browsers are stored under `~/.cache/ms-playwright` and are not committed.

`pnpm check` runs typecheck + lint + `pnpm test` + build; it does **not** run E2E. `test-results/` and `playwright-report/` are gitignored.

## Unit tests (`tests/unit/`)

- Environment: `jsdom` (configured in `vitest.config.ts`), alias `@` → `src`. No setup file. Tests import production modules directly from `@/…`.
- Files: `i18n`, `time`, `clock-calendar`, `settings`, `stores`, `grid-engine`, `search`, `companion`, `online-modules`, `network`, `rss-parser`, `notes`, `focus-timer`, `focus-store`, `focus-audio`, `backup`, `theme-contrast`. See `docs/TESTING.md` §2 for what each covers.
- Style: `describe`/`it`/`expect` from `vitest`; inline fixtures; fixed dates/time zones to avoid wall-clock flakiness. Avoid rendering React in unit tests (UI is tested via Playwright). Avoid Chrome APIs, real timers and network.
- `i18n.test.ts` and `theme-contrast.test.ts` read source files from disk, so run Vitest from the repo root.
- Add a test whenever you add a pure helper, normalizer, parser, timezone/date rule or token.

## E2E preview tests (`tests/e2e/app.spec.ts`)

- The page under test is the **built** production page (`pnpm build`) served by `serve.mjs`; `localStorage` acts as storage under keys `raha.preview.<sliceKey>` and Chrome APIs are absent (preview mode). Each test gets a fresh browser context (clean storage).
- Mock cross-origin APIs with `page.route` **before** `goto` and include CORS headers (`access-control-allow-origin: *`); otherwise fetch fails. Search-navigation destinations are also stubbed with `route.fulfill`.
- Seed before first load with `page.addInitScript` passing flattened keys such as `'raha.settings'` (the helper prefixes `raha.preview.`); see `docs/TESTING.md` §4 and `visual.mjs`'s `demoSeed()` for a full example. For persistence tests, start unseeded or write via `page.evaluate` after navigation so init scripts don't reset changes on reload.
- Read persisted state in assertions via `page.evaluate(() => JSON.parse(localStorage.getItem('raha.preview.raha.layout')))`, etc.
- Selector tips:
  - `getByRole('button', { name: 'Open settings' })`, `getByRole('dialog', { name: '…' })`.
  - Helpers `openSettings(page)` / `closeSettings(page)` are at the top of `app.spec.ts`; close button selector is `dialog[open] > .settings-dialog > .dialog-head .icon-btn` because closed `ConfirmDialog`s nested in settings share `.dialog-head .icon-btn`.
  - Inline grid styles are exposed as `grid-area: row / col / span h / span w`; layout tests assert storage geometry and/or that pattern.
  - Classes like `.widget-shell[data-widget="clock"]`, `.edit-hide`, `.market-row`, `.mood-btn`, `.bang-chip`, `.edit-helper` are intentional stable test hooks. If you rename them, update tests/E2E and `visual.mjs`.
- Timing: rely on `await expect(locator)…` auto-waiting. Short `waitForTimeout(300)` after reload is used only to assert "no new request happened while cached". Focus timer tests use `page.clock.install()`/`fastForward()` for deterministic countdowns. No arbitrary sleeps elsewhere.
- Focus tests (`focus.spec.ts`): open via `.top-ctrl-focus` (locale-safe), seed notes/focus under `'raha.notes'`/`'raha.focus'`, fake `Notification` via `page.addInitScript` for granted/unsupported paths, and scope favorites chips to `.focus-category-chips`. Existing layout tests use `.top-ctrl:not(.top-ctrl-focus)` because Focus is the first top control. Audio unit tests use a fake `AudioContext`; E2E only checks headless playback state, not audible quality.
- Each test uses one fresh context; don't depend on order or state from another test. Test count must stay in sync across docs.

## Real-extension test (`tests/e2e/extension.spec.ts`)

- Requires `pnpm build` output at `.output/chrome-mv3` (resolved from repo root).
- Launches `chromium.launchPersistentContext(tempDir, { channel: 'chromium', headless: true, args: ['--disable-extensions-except=…', '--load-extension=…'] })`. **Do not use branded Chrome** (`channel: 'chrome'`)—it ignores `--load-extension` in current versions and lands on `chrome://new-tab-page/` instead of the extension.
- `page.goto('chrome://newtab/')` triggers Chrome’s new-tab override and ends on `chrome-extension://<id>/newtab.html`. The test asserts the URL, title, widgets, exact manifest permissions/optional lists, no background script, newtab override, zero external HTTP(S) requests on fresh load, and real `chrome.storage.local` persistence after switching to Persian and reloading.
- Chrome APIs in the page are evaluated with string scripts (`page.evaluate('chrome.runtime.getManifest()')`) so Node-side TypeScript doesn't need `chrome` types.
- Real permission prompts (bookmarks, RSS host, Network and Markets Iran hosts) are **not** automated; see the manual checklist.

## Screenshots (`tests/e2e/visual.mjs`)

- Run with `pnpm screenshots` only when explicitly refreshing `docs/screenshots/` (not for routine UI tweaks), while `serve.mjs` is running on port 4173 with a fresh build. It uses Playwright Chromium headless (`chromium.launch({ headless: true })`) and a new context per scenario.
- `demoSeed('en' | 'fa')` builds seeded settings + weather/Iran-market/global-market/network/feeds cache entries + companion mood history using `Date.now()`-relative times, so shots look populated without any network. English demo shots use the dog pet and Persian shots the cat. Each shot sets localStorage through `addInitScript`, navigates to `/newtab.html`, optionally clicks controls (Layout, Settings tabs, dialogs), then captures `docs/screenshots/NN-name.png`.
- Current output: 24 PNGs (`01`…`24`) in the committed snapshot; they predate the Notes & tasks widget and Focus Mode. See `docs/TESTING.md` §5 for names and the README for a few highlights. It prints `ERRORS []` if no console/page errors occurred. Screenshots are artifacts for human review; there are no pixel baselines. Refresh committed screenshots only when explicitly requested; use temporary preview captures for routine UI checks.
- If you add/rename a screenshot, update `docs/TESTING.md` §5 (and README/CONTEXT if the count changes).

## Keeping docs in sync

- Test counts appear in `AGENTS.md`, `docs/CONTEXT.md`, `docs/TESTING.md` and this file (`176` unit / `24` E2E at this snapshot). Update all when counts change; the README stays a high-level overview.
- New behaviour worth testing: add a unit test file/section or E2E test, then note it in `docs/TESTING.md` §2/§3 and update `CONTEXT.md` “What is verified automatically”.
- New manual dependence (permission prompt, real favicon, long TTL, etc.) belongs in the “Manual verification checklist” in `docs/TESTING.md` and `docs/CONTEXT.md`.
