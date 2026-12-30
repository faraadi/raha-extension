# `src/` — source guide

Raha's entire runtime lives here. The repo root contains config, tests, docs, design boards, `public/icon`, and scripts. Because `wxt.config.ts` sets `srcDir: 'src'`, `@/` resolves to this folder and WXT looks for entrypoints in `src/entrypoints/`. `public/` stays at the repo root and is copied into `.output/chrome-mv3`.

```
src/
  entrypoints/newtab/   Chrome new-tab HTML + bootstrap main.tsx (pre-reads settings, applies theme, mounts App)
  app/                  App (providers), Page (page state + composition), PageControls, ErrorBoundary
  components/ui/        Shared primitives: Button/IconButton, Dialog, ConfirmDialog, Switch/SwitchRow, Segmented
  components/BrandMark.tsx  Orbit brand mark (paper rounded tile, ink ring, gap, amber dot) for masthead, settings and Focus brand
  features/             One folder per product feature (see features/README.md)
  lib/                  Cross-feature helpers: browser, storage, online, permissions, notifications, time, cache, idb, url, text,
                        hooks/useNow, i18n/*
  styles/               CSS: fonts, theme tokens, base, wallpaper, layout, widgets, dialogs, focus, calm (see styles/README.md)
  assets/fonts/         Bundled woff2 fonts + OFL license texts
  vite-env.d.ts         Vite client types + *.css module declaration
```

## Conventions

- **Feature folders own their UI, state, pure logic, API and dialogs.** Shared helpers only move to `lib/` when more than one feature uses them (or when a foundation layer like i18n/time/storage must not depend on a feature). Current shared pieces: `lib/time.ts` (zones/date keys), `lib/i18n/*` (catalog + formatting + calendar names), `lib/storage.ts`, `lib/online.ts`, `lib/permissions.ts`.
- **File roles inside a feature** (only create the files you need):
  - `XxxCard.tsx` / `XxxDialog.tsx` / `XxxArt.tsx` — React UI; the card is the root `.glass-card.widget-card`; dialogs use `components/ui/Dialog`.
  - `xxx-logic.ts` — pure functions, no React/DOM where possible; unit-tested.
  - `xxx-store.ts` — persisted types + key constants + `normalizeXxx`; pure.
  - `xxx-api.ts` — URL builders + response parsers (pure, tested) and thin `fetch…` wrappers using `lib/online.ts`. (Some features keep the API pieces in one file, e.g. `weather-api.ts`, `frankfurter.ts`.)
  - `useXxx.ts` — small hooks (e.g. `useNow` in `lib/hooks`, `useCustomWallpaperUrl` in appearance).
- **Pure modules must stay importable in Vitest/jsdom without Chrome APIs.** Use `lib/browser.ts` (`getChrome()`, `isExtension()`) only inside UI/hook modules. Never reference `window.chrome` directly.
- **Imports:** always `@/...` (not deep relative paths across features). Use `import type` for types (`verbatimModuleSyntax` is on). Keep type-only modules free of runtime imports where practical.
- **Naming:** PascalCase for React components and their files; camelCase for functions/variables; kebab-case file names for non-component modules (`feeds-store.ts`, `resolve-query.ts`); widget ids and storage keys are lowercase strings and treated as stable data.
- **Class names for tests/selectors:** semantic block names like `.widget-shell`, `.glass-card`, `.clock-tz-btn`, `.market-row`, `.edit-hide`, `.cal-card`, `.wp-dusk` are used by CSS and Playwright. Renaming them can break tests/E2E/screenshot code — update all references in the same change.
- **No default exports** except where a tool expects one; modules use named exports. React entrypoint `main.tsx` boots via `bootstrap()` and `createRoot`.
- **No user-facing literals:** all copy via `t()` and both catalogs. No Persian/Arabic characters outside `src/lib/i18n/` (the test scans `src/` including data files; locale data lives in `lib/i18n/calendar-data.ts`).
- **Styling:** tailwind is imported globally, but nearly all component styling lives in `src/styles/*.css` with semantic classes. Avoid inline `style` except dynamic values (grid placement, palette swatches, progress widths, background image URLs). No raw hex colours (tokens only; exception: preview swatches in `palettes.ts`, the favicon/pet SVGs and heart colour).
- **State:** read settings via `useSettings()`, persisted slices via `useStorageSlice(KEY, normalize)`. Never read `chrome.storage` or `localStorage` directly in components. Keep normalizers at module scope or in `useCallback` when they depend on computed context (see Companion).
- **Effects that fetch:** follow the cache-first pattern documented in `docs/ARCHITECTURE.md` §6 (AbortController + sequence ref, freshness check, stale marker, error keyed by cache key, `hasCache`/cache value in deps). Do not add timers that poll.
- **Dialogs:** wrap `components/ui/Dialog`; no custom modal implementations. Native dialog focus/escape handling is built in.
- **Icons:** named imports from `lucide-react` only. New icons should be tree-shakable (no `import * as icons`). Keep stroke widths 1.6–2.2. The one bespoke inline brand asset is `BrandMark.tsx` (Orbit mark), which draws from CSS tokens and mirrors in RTL.

## Entrypoint bootstrap

`entrypoints/newtab/index.html` only provides `<div id="root">` and loads `./main.tsx`. `main.tsx` imports `@/styles/index.css`, reads stored settings with `normalizeSettings`, calls `applyThemeToDocument(settings.appearance)` before rendering to avoid a theme flash, then renders `<StrictMode><App initialSettings={settings} /></StrictMode>`. `App` composes `ErrorBoundary → SettingsProvider → ThemeProvider → I18nProvider → FocusProvider → SoundStudioProvider → Page`; the focus/sound providers stay above `Page` so timer and audio survive opening/closing the Focus overlay.

## Assets and fonts

`assets/fonts/` holds the only bundled assets: `instrument-serif-latin-400-normal.woff2`, `fraunces-latin-wght-normal.woff2`, `lora-latin-wght-normal.woff2`, `manrope-latin-wght-normal.woff2`, `dm-sans-latin-wght-normal.woff2`, `vazirmatn-{arabic,latin}-wght-normal.woff2`, `rubik-{arabic,latin}-wght-normal.woff2`, `lalezar-arabic-400-normal.woff2`, and OFL license texts. They are referenced by relative URL from `styles/fonts.css`; Vite emits hashed copies at build. Icons live in `public/icon/` (see `DEVELOPMENT.md` §7). There are no raster wallpapers or remote assets.

## Where to read next

- `../AGENTS.md` — non-negotiables and workflow.
- `../docs/ARCHITECTURE.md` — runtime flow, grid engine, theme pipeline, recipes.
- `../docs/DATA-MODEL.md` — every stored shape and limit.
- `features/README.md`, `styles/README.md` — feature and style conventions.
- `../docs/WIDGETS.md` — per-widget behaviour reference.
