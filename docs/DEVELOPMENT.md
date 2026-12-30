# Development guide

Everything a developer needs to set up, run, debug and extend Raha. For task recipes also see [`ARCHITECTURE.md` §11](ARCHITECTURE.md#11-recipes); for tests see [`TESTING.md`](TESTING.md); for rules see [`../AGENTS.md`](../AGENTS.md).

## 1. Requirements

| Tool | Version used | Notes |
| --- | --- | --- |
| Node.js | 24.x | ESM project (`"type": "module"`); uses built-in `fetch`, `AbortController`, `Intl.supportedValuesOf` |
| pnpm | 12.x | npm/yarn can work but lockfile and docs assume pnpm |
| Chromium (Playwright) | Playwright 1.66.1 → Chromium 1260 | Needed for `pnpm e2e` and `pnpm screenshots`; install once with `pnpm exec playwright install chromium` |
| Chrome / Chromium 109+ | — | To use the extension manually (load unpacked) |
| ImageMagick (`magick`/`convert`) | optional | Only for `pnpm icons` |

`.output/`, `.wxt/`, `node_modules/`, test artifacts are gitignored. Playwright browsers live in `~/.cache/ms-playwright` and are not part of the repo.

## 2. First setup

```bash
pnpm install                 # runs postinstall: wxt prepare (creates .wxt/tsconfig.json + types)
pnpm build                   # emits .output/chrome-mv3
pnpm test                    # 179 unit tests
pnpm e2e                     # 26 Playwright tests (needs Playwright Chromium)
```

If `pnpm exec playwright install chromium` fails because the download host is blocked (this happened in the original environment: `cdn.playwright.dev` returned 403), use a mirror:

```bash
PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright pnpm exec playwright install chromium
```

This downloads `chromium-1260` and `chromium_headless_shell-1260` into `~/.cache/ms-playwright`. Both are used: default headless for preview tests, full Chromium `channel: 'chromium'` for the extension test.

## 3. Running the extension

### Load unpacked

1. `pnpm build`.
2. `chrome://extensions` → enable Developer mode → **Load unpacked** → choose `.output/chrome-mv3`.
3. Open a new tab. After code changes: rebuild and press the reload icon on the extension card.

`pnpm zip` produces a zip (from WXT) if you need to move the build; it was not exercised during the initial build.

### WXT dev mode (`pnpm dev`)

WXT launches a Chrome instance with the extension and live reload. This was not exercised in the original headless environment (no display; branded Chrome 158 also ignores `--load-extension`). On a normal desktop it should work; if your Chrome ignores the flag, use the Playwright path below or load the built output manually. When in doubt, rebuild + reload unpacked is the reliable loop.

### Preview mode (no extension APIs needed)

The page can run as a normal web page because `isExtension()` is false whenever `chrome.storage.local` or `chrome.runtime.id` is absent:

- Storage is `localStorage` keyed `raha.preview.<sliceKey>` (e.g. `raha.preview.raha.settings`); same-tab changes dispatch `raha-storage:<sliceKey>` CustomEvents and cross-tab uses the `storage` event.
- Permission helpers (`lib/permissions.ts`) are no-ops returning `true`/`void`.
- `faviconUrl()` returns `null`, so quick links render letter tiles.
- Chrome bookmarks are unavailable → empty list; the bookmarks toggle still works while the dialog is open until reload (settings flag persists, permission check returns true in preview).
- Custom wallpaper still uses IndexedDB (works on http://localhost but not in jsdom tests).

Serve the built output statically and open the page:

```bash
node tests/e2e/serve.mjs .output/chrome-mv3 4173
# http://127.0.0.1:4173/newtab.html
```

`serve.mjs` maps `/` to `/newtab.html`, returns 204 for `/favicon.ico`, and serves `/assets/*`, `/chunks/*`, `/icon/*` from the WXT build. The build uses absolute `/assets/...` URLs, so it must be served from the root (not from a subfolder or `file://`). Playwright's `webServer` in `playwright.config.ts` runs this same command automatically for tests.

**Seeding preview data:** use `page.addInitScript` (or devtools console) to set `localStorage` keys **without** the `raha.preview.` prefix in the object you pass:

```ts
await page.addInitScript((entries) => {
  for (const [key, value] of Object.entries(entries)) {
    localStorage.setItem(`raha.preview.${key}`, JSON.stringify(value))
  }
}, { 'raha.settings': { /* … */ }, 'raha.cache.weather': { /* … */ } })
```

A full example that builds the demo dashboard used for screenshots is in `tests/e2e/visual.mjs` (`demoSeed()`). Note: `addInitScript` runs on every navigation and would overwrite in-page edits on reload if used for mutation tests; for simple seeding before a single load it is fine. To start clean, clear `localStorage` or use a fresh browser context.

**Useful preview console snippets** (in devtools on the preview page):

```js
Object.keys(localStorage).filter(k => k.startsWith('raha.preview.'))
JSON.parse(localStorage.getItem('raha.preview.raha.settings'))
localStorage.clear(); location.reload()
```

## 4. Testing your changes

```bash
pnpm format          # Biome write; run before checks
pnpm check           # typecheck + lint + unit tests + build
pnpm e2e             # needs a built output; starts/uses preview server on :4173
```

See `TESTING.md` for what each test covers, patterns for mocking routes (must add `access-control-allow-origin: *` to fulfilled cross-origin responses), and the manual checklist.

### Inspecting the real extension

- `tests/e2e/extension.spec.ts` shows the only reliable automated launch: `chromium.launchPersistentContext(tempUserDataDir, { channel: 'chromium', headless: true, args: ['--disable-extensions-except=<abs>', '--load-extension=<abs>'] })`, then `page.goto('chrome://newtab/')` (navigates to the overridden `chrome-extension://<id>/newtab.html`). Branded Google Chrome ignores `--load-extension` since Chrome ~137; do not switch the channel to `'chrome'`.
- Inside that page, storage is real `chrome.storage.local`; from `page.evaluate` you can run `chrome.storage.local.get(null)`, `chrome.runtime.getManifest()`, `chrome.permissions.contains({ permissions: ['bookmarks'] })`, etc. (Chrome extension APIs are available in the page origin.)
- Automated runs cannot drive the native permission prompts for bookmarks/RSS/Network/Iran-market hosts; exercise those in a headed browser profile. The permission helper code lives in `src/lib/permissions.ts` and dialogs call it synchronously from the click handler (this is required by Chrome's user-gesture rule).
- To inspect UI states manually in the extension: open a new tab, use the Layout/Settings controls, and watch **DevTools → Application → Storage → Extension Storage → Local** for the `raha.*` keys. Cache clearing is in Settings › Privacy & network.

### Debugging network and caches

- Freshness TTLs (weather 20 min, reading 15 min, markets 6 h, Iran market 10 min, currencies 7 days, network 5 min) are checked with `Date.now()`; a fresh cache prevents a fetch on reload. To force a refetch in devtools: delete the relevant `raha.preview.raha.cache.*` keys (preview) or `chrome.storage.local.remove('raha.cache.weather')` (extension), or click the widget's refresh button, or use the Privacy panel's Clear caches. For deterministic E2E, prefer fresh contexts or route mocks.
- Routes for cross-origin fetches must include `access-control-allow-origin: '*'` (see `CORS_JSON` in `tests/e2e/app.spec.ts`) because the page origin is `http://127.0.0.1:4173` in preview.
- To confirm API CORS from the real extension origin (done manually in the original build), load the extension page and evaluate a `fetch(url, { credentials: 'omit' })` for `https://api.open-meteo.com/...`, `https://geocoding-api.open-meteo.com/...`, `https://api.frankfurter.dev/v1/...`; all should return 200 without host permissions. `api.ipmyp.ir` (Network) and `nerkh.jahankhahan.shop/data/live.json` (Markets Iran source) return data without CORS headers, so their widgets request optional host permission for the exact origin from the enabling click; if a future API lacks CORS, follow that pattern (see `lib/permissions.ts`, `wxt.config.ts` optional host patterns) rather than adding `host_permissions`.

## 5. Tooling details and gotchas

- **TypeScript:** extends `.wxt/tsconfig.json` generated by `wxt prepare`. WXT sets `srcDir: 'src'`, so `@/` resolves to `src/` via generated paths; root `tsconfig.json` overrides `paths` `@/* → ./src/*`. TypeScript 7 removed `baseUrl` (do not add it back). `verbatimModuleSyntax`, `strict`, `noUncheckedIndexedAccess` and `noImplicitOverride` are on: use `import type` for types and `override` on class overrides.
- **Alias in Vitest:** configured separately in `vitest.config.ts` (`@` → `src`). No setup files; environment is `jsdom` (needed for DOMParser in RSS tests and localStorage in preview-storage tests).
- **Biome:** only runs on `src`, `tests`, `wxt.config.ts`, `vitest.config.ts`, `playwright.config.ts` (TS/TSX; CSS is not linted/formatted). Includes/excludes are in `biome.json`. `useExhaustiveDependencies` is deliberately off; one BentoGrid a11y override exists. Use `pnpm lint` / `pnpm format` (they call the local binary); `pnpm lint` treats warnings as diagnostics in our standard, so keep it at zero.
- **WXT config:** `srcDir: 'src'` means `entrypoints/` lives at `src/entrypoints/` and `@`/`~` point to `src`. `public/` at repo root is copied into the build. `manifest.version` is read from `package.json` (`readFileSync`), so bump only `package.json` on release. No background entrypoint → no service worker is generated.
- **React 19 StrictMode:** effects run twice in dev/preview. Follow the fetch guard pattern and the `initializedRef` pattern in `CompanionCard`; don't assume an effect runs exactly once.
- **Native dialogs:** `Dialog.tsx` calls `showModal()` when `open` and `close()` when closed; Escape is intercepted via `onCancel`/`onKeyDown` and routed to `onClose`; backdrop clicks close when `event.target === dialog`. Because closed `ConfirmDialog`s are children inside the DOM of open settings dialogs, selectors like `dialog[open] .dialog-head .icon-btn` match hidden nested dialogs too. Use `dialog[open] > .settings-dialog > .dialog-head` or `getByRole('dialog', { name: '…' })`.
- **React inline grid styles** serialize to `grid-area: r / c / span h / span w`. Read `raha.layout` from storage in tests for exact geometry assertions.
- **`chrome` API wrapper:** never use `window.chrome` directly; `getChrome()` returns a narrowed typed object or `undefined`. This is what keeps preview tests working and type safety honest. Events in `BookmarkEventsLike` include optional `removeListener`.
- **CSS container units:** `.widget-shell` is the container. Styles on the container itself cannot use its own `cqw/cqh` values — target descendants (`.widget-card` and below) instead; rules inside `@container (...)` can target any descendant including the card. `transition: all` is banned on sized elements.
- **Images/icons:** favicon URLs come from `chrome.runtime.getURL('/_favicon/')` in extension mode; in preview they are `null` (letter tiles). Do not add remote image URLs.
- **Version and docs:** keep `CONTEXT.md`/`TESTING.md`/`AGENTS.md` test counts in sync with tests; `README.md` stays a high-level overview. `CHANGELOG.md` is updated per release. Design spec is historical; post-build deltas live in `docs/design.md` §11.

## 6. Common recipes (quick steps; full details in ARCHITECTURE §11)

### Add a widget

1. `grid-engine.ts`: id in `WIDGET_IDS`, limits in `WIDGET_LIMITS`, optional default layout tweak; update `tests/unit/grid-engine.test.ts` default table.
2. New `src/features/<id>/` folder with `<Name>Card.tsx` (folio card using `.glass-card` + widget-head + states) and optional logic/store/dialog files. Register the component in `WIDGET_COMPONENTS` in `BentoGrid.tsx`.
3. Add a lucide icon in `WidgetsPanel.tsx` `WIDGET_ICONS`.
4. Add `widget.<id>.title`/`.desc` + all UI keys to both catalogs.
5. Styling in `src/styles/widgets.css` using tokens and container queries; check min/default/max sizes, light/dark, en/fa.
6. Add unit tests for pure logic, E2E for the user flow, update `DATA-MODEL.md`/`WIDGETS.md`/`ARCHITECTURE.md` defaults/`CONTEXT.md` (and the README highlights if the user-facing summary changes). Verify visuals in preview or temporary screenshots; do not regenerate committed `docs/screenshots/` unless explicitly requested.

### Add an online data feature / provider

1. API module in the feature: pure URL builders/parsers + one `fetch…` using `lib/online`; throw or return typed errors.
2. Cache slice + normalizer + key + TTL following `DATA-MODEL.md`; keep the feature default **off** in settings.
3. Card effect following the cache-first pattern in `ARCHITECTURE.md` §6; add a manual refresh; keep stale data on failure.
4. Permission: only if CORS is unavailable, add optional host permission and request it from the enabling click; never at install.
5. Privacy: add a row to `PrivacyPanel.REQUEST_ROWS`, `WIDGETS.md`, `CONTEXT.md`; add tests that prove no fetch while off and correct URLs while on.

### Add a palette or wallpaper scene

- Palette: `PALETTES` + `PALETTE_IDS` in `palettes.ts`, two `theme.css` blocks (`:root[data-palette="<id>"][data-theme="dark"|"light"]`) with accent + `--wp-*` tokens, both catalogs, contrast test list.
- Scene: `SCENE_IDS`/`SCENES` + component in `scenes.tsx` + `.wp-<id>` CSS using only `--wp-*`, switch entry, catalog keys, optional `<GirihPattern />` when pattern supported.

### Add a locale

- `Lang` union + `LANGS` + `resolveLanguage`/`dirOf`; `LANGUAGE_SETTINGS`/`GeneralPanel` options; `messages.<lang>.ts` typed against `MessageKey` and registered in `translate.ts`; extend i18n tests to cover it; calendar names in `calendar-data.ts`; locale/digit helpers in `format.ts`; bundle a suitable font. If direction is RTL, verify mirrored layouts and `aria` labels.

### Update docs and release

- For a version bump: edit `package.json` `version`, add a `CHANGELOG.md` entry, update `CONTEXT.md` snapshot date/version/state and any test counts in `AGENTS.md`/`TESTING.md`. Rebuild (`pnpm check`), run `pnpm e2e`, and verify visuals in preview/temporary screenshots; refresh committed `docs/screenshots/` only if explicitly requested. Manifest version follows `package.json` automatically.

## 7. Icons

`public/icon/icon.svg` is the source (512×512 Orbit mark: rounded paper tile `#f6eedb`, ink ring centred at 256/256 with radius 112 and stroke 34, background gap circle radius 54 at 338/174 and accent dot radius 34 in `#e2a63e`). `pnpm icons` runs `scripts/render-icons.sh`, which uses ImageMagick (`magick` or `convert`) to write `16.png`, `32.png`, `48.png`, `128.png` next to it. WXT copies `public/icon/*` and `wxt.config.ts` lists all four in `manifest.icons`; `src/entrypoints/newtab/index.html` also links `/icon/32.png` as the page favicon. If ImageMagick isn't available, render the SVG in a browser or any vector tool to those four square PNGs. The inline `BrandMark.tsx` repeats the mark's 64 px geometry with live tokens for the masthead, settings and Focus brand.

## 8. Git workflow

- Local repository, branch `main`; small commits with conventional-style subjects (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`). The history starts at `ebee8d0` (scaffold) and `59f0ab9` (feature build); docs/tooling follow-ups come after.
- Never commit `node_modules/`, `.output/`, `.wxt/`, `test-results/`, `playwright-report/` or machine-specific `*.local` files.
- Before committing: `pnpm format && pnpm check`; run `pnpm e2e` and update affected docs. If you add or rename tests/scripts, update the counts and command tables everywhere they are listed.
- No remote is configured; add one only if you decide to publish.

## 9. Environment notes from the original build

- Linux, Node 24.22, pnpm 12.15, Google Chrome 158 at `/usr/bin/google-chrome-stable` (branded; `--load-extension` ignored), no display. Playwright Chromium was downloaded via the npmmirror host.
- OpenCode’s in-app browser / preview was used for design boards; all final verification used Playwright with Chromium. Headless preview screenshots rendered in `colorScheme: 'light'` by default; use `colorScheme: 'dark'` or seed `appearance.theme='dark'` for dark shots.
- `fnm`/nvm not required; the repo assumes whatever Node/pnpm are on PATH. Use `pnpm` consistently so the lockfile stays coherent.

## 10. Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| `pnpm typecheck` complains `.wxt/tsconfig.json` missing | Run `pnpm install` or `pnpm exec wxt prepare`. |
| E2E can't launch browser | Install Playwright Chromium (`pnpm exec playwright install chromium`, mirror env if needed); don't use branded Chrome for the extension test. |
| E2E fails with 404 fetching newtab.html | Build first (`pnpm build`); preview server reads `.output/chrome-mv3`. |
| Extension test lands on `chrome://new-tab-page/` | `--load-extension` is being ignored (branded Chrome) or the path is wrong; use Playwright Chromium and absolute `.output/chrome-mv3`. |
| Test sees old UI/tests fail with stale assets | Rebuild before E2E; the static server reads the build output, and a pre-existing server on 4173 may be serving old files — stop it or let `playwright.config.ts` start a fresh one. |
| Weather/markets never fetch in a test | Cache may be fresh or the request wasn't mocked with CORS headers; clear the cache key or use a fresh context; mock with `access-control-allow-origin: *`. |
| `pnpm lint` fails after adding Persian text in a component | Move copy to both catalogs; only `src/lib/i18n/**` may contain Persian/Arabic characters (and no Persian digits in code). |
| A modal click doesn't close or test finds two Close buttons | Click target is a nested closed ConfirmDialog in the settings DOM; use the direct-child selector or `getByRole('dialog', { name })`. |
| New widget drag/resize feels offset | Check `.bento-wrap` `--row-unit`/`--grid-gap` match `ROW_UNIT`/`GRID_GAP` (64/14) and that no transform/zoom is applied to an ancestor of the grid. In Persian RTL, columns run right-to-left; pointer math belongs in `layout/pointer-math.ts` (never feed `clientX - gridLeft` straight into `x`). |
