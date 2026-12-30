# `src/features/` — feature guide

Each folder here is a product feature. Widgets are features too. There are no loose files directly in `src/features/`.

## Typical feature shape

```
features/<name>/
  <Name>Card.tsx        widget card root (only for grid widgets)
  <Name>Dialog.tsx      configuration dialog (only if the feature has settings)
  <name>-logic.ts       pure behaviour (no React, no DOM where possible) — unit-tested
  <name>-store.ts       persisted types, KEY constants, normalize<Name> (pure)
  <name>-api.ts         URL builders/parsers + thin fetch wrapper using @/lib/online (online features)
  <Name>Art.tsx / other presentational pieces (optional)
  __tests__/            currently NOT used — all unit tests live under tests/unit/
```

Only create the files a feature needs. Shared UI primitives stay in `src/components/ui/`; shared helpers stay in `src/lib/`.

## Feature map

| Folder | Grid widget id | Owns | Persists | Network | Key files |
| --- | --- | --- | --- | --- | --- |
| `search/` | — (always-on top bar) | engine list, bangs, resolver, SearchBar | via `settings.search` | only on submit (search engine) | `SearchBar.tsx`, `engines.ts`, `resolve-query.ts` |
| `clock/` | `clock` | clock logic, card, config dialog | via `settings.clock` | none | `ClockCard.tsx`, `ClockDialog.tsx`, `clock-logic.ts` |
| `calendar/` | `calendar` | Gregorian/Jalali grid builders + labels, week start + weekend highlighting, card | none (view/selection are component state; primary, week start + weekend days via settings) | none | `CalendarCard.tsx`, `calendar-logic.ts` |
| `links/` | `links` | shortcuts, favicon URL builder, bookmark tree reader, card, edit dialog | `raha.links` (+ `settings.links.showBookmarks`) | Chrome `_favicon` only (local browser service) | `LinksCard.tsx`, `LinksDialog.tsx`, `bookmarks.ts`, `favicon.ts`, `links-store.ts` |
| `weather/` | `weather` | Open-Meteo client, WMO mapping, card, setup dialog, art | `raha.cache.weather` (+ `settings.weather`, optional clock timezone sync) | geocoding (dialog typing only) + forecast (opt-in) | `WeatherCard.tsx`, `WeatherDialog.tsx`, `weather-api.ts`, `wmo.ts` |
| `reading/` | `reading` | feeds store/cache, RSS/Atom parser, feed API, card, manager dialog | `raha.feeds`, `raha.cache.feeds` | user feed origins only (optional host permission) | `ReadingCard.tsx`, `FeedsDialog.tsx`, `rss-parser.ts`, `feeds-api.ts`, `feeds-cache.ts`, `feeds-store.ts` |
| `markets/` | `markets` | Iran market default (nerkh.jahankhahan.shop) + global Frankfurter clients/caches, card, source/asset/pair dialog, sparkline | `raha.cache.iranMarket`, `raha.cache.markets`, `raha.cache.currencies` (+ `settings.markets`) | Iran market live JSON (opt-in, optional host permission) or Frankfurter series (opt-in) + currencies (global dialog) | `MarketsCard.tsx`, `MarketsDialog.tsx`, `iran-market.ts`, `market-config.ts`, `frankfurter.ts`, `Sparkline.tsx` |
| `network/` | `network` | `api.ipmyp.ir` IP/latency client/cache, card, simple dialog | `raha.cache.network` (+ `settings.network`) | api.ipmyp.ir (opt-in + optional host permission) | `NetworkCard.tsx`, `NetworkDialog.tsx`, `network-api.ts` |
| `notes/` | `notes` | Persistent scratch note + to-do list in a tabbed card (Notes / Tasks), pure store/normalizer, immediate saves, focus-time badges | `raha.notes` | none | `NotesCard.tsx`, `notes-store.ts` |
| `focus/` | — (full-screen overlay opened from Focus top control) | Pomodoro timer engine/provider, task picker, sound studio provider, 26 procedural Web Audio sounds + engine, SVG sound art, mixes, stats, Focus settings dialog, Sound Studio views | `raha.focus` (+ reads `raha.notes` todos and `settings.clock.timezone` for date keys) | none (Web Audio + browser Notification API only) | `FocusProvider.tsx`, `SoundStudioProvider.tsx`, `FocusMode.tsx`, `focus-store.ts`, `timer-engine.ts`, `sound-catalog.ts`, `synth-voices.ts`, `audio-engine.ts`, `SoundArt.tsx` |
| `companion/` | `companion` | cat/dog/cockatiel pet art, mood faces, card, settings dialog, random replies, logic/store | `raha.companion` (+ `settings.companion.name`/`kind`) | none | `CompanionCard.tsx`, `CatArt.tsx`, `DogArt.tsx`, `CockatielArt.tsx`, `MoodFaces.tsx`, `companion-logic.ts`, `companion-store.ts` |
| `layout/` | — (grid host) | pure grid engine, limits/defaults, pointer math (LTR/RTL), BentoGrid pointer/keyboard editing, layout store re-export | `raha.layout` | none | `grid-engine.ts`, `pointer-math.ts`, `BentoGrid.tsx`, `layout-store.ts` |
| `appearance/` | — | theme applying/provider, palettes/scenes metadata, scene SVGs, wallpaper layer, upload pipeline, AppearancePanel, ThemeProvider | `settings.appearance` + IndexedDB wallpaper blob | none | `palettes.ts`, `scenes.tsx`, `WallpaperLayer.tsx`, `ThemeProvider.tsx`, `upload.ts`, `useCustomWallpaperUrl.ts`, `AppearancePanel.tsx` |
| `settings/` | — | Settings types/defaults/normalizers, SettingsProvider, SettingsDialog, General/Widgets/Privacy/Data panels | `raha.settings` | none directly (toggles drive other features) | `settings.ts`, `SettingsProvider.tsx`, `SettingsDialog.tsx`, panels |
| `backup/` | — | Backup schema validation + export/import/reset IO (no UI; DataPanel uses it) | reads/writes all slices + IDB | none | `backup-schema.ts`, `backup-io.ts` |

`search/` is not a grid widget but follows the same feature layout. `appearance/AppearancePanel.tsx` lives in appearance rather than settings; `SettingsDialog` imports it.

## Dependency rules

- Features may import from `@/lib/*`, `@/components/ui/*` and their own files. Avoid importing another feature's internal files; current allowed cross-feature imports are:
  - `clock/clock-logic.ts` → `calendar/calendar-logic.ts` (shared dual-date label helpers).
  - `settings/*Panel.tsx` and `appearance/AppearancePanel.tsx` → feature stores/backup helpers/constants (UI wiring only).
  - `backup/backup-io.ts`/`backup-schema.ts` → store keys and normalizers from companion/focus/layout/links/notes/reading/settings; `backup/backup-io.ts` → cache-key constants and `appearance/upload.ts` (`notifyWallpaperChanged`).
  - `reading/FeedsDialog.tsx` uses `feeds-cache.ts`/`feeds-api.ts`; `reading/ReadingCard.tsx` uses the same helpers.
  - `focus/FocusTimerView.tsx` reads `notes/notes-store.ts` for the task picker; `notes/NotesCard.tsx` reads `useFocus()` for per-task focus badges (focus does not duplicate task storage).
  - `focus/` UI modules import `lib/notify.ts`, `lib/time.ts` and `lib/i18n`; audio modules are self-contained and never touch storage or React.
  If a new cross-feature dependency is needed twice, move the shared pure piece into `lib/` or expose it deliberately from the feature and note it here.
- No feature imports a React component from another feature except `SettingsDialog` importing `AppearancePanel`, and `Page`/`BentoGrid` composing cards. `BentoGrid` is the registry point for widget cards (`WIDGET_COMPONENTS`).
- `lib/` must not import from `features/` (the only near-exception is `lib/browser.ts` pure typing, none). `components/ui/` may import only `lib/i18n`.
- Avoid circular imports between feature modules and React contexts. Pure modules are safest; store types/normalizers never import React. (`lib/i18n/index.tsx` exports React context; pure modules should import `translate` from `lib/i18n/translate` instead, as `clock-logic.ts` does.)

## UI state and data conventions inside features

- Persisted slice hooks: `const slice = useStorageSlice(KEY, normalize)` from `@/lib/storage`; use `slice.ready` before deciding to fetch. For writes triggered by async completions, pass a functional updater (`slice.setValue(prev => …)`).
- Settings: `const { settings, update } = useSettings()`; never mutate settings; spread changed branches.
- Error/status states are inline strings via message keys (`const [error, setError] = useState<MessageKey | null>(null)`), rendered with `t(error)`. No toasts.
- Dialog drafts are local state initialized in an effect on `open`; Save writes once and closes; Cancel discards. Some dialogs (Feeds, Links bookmarks toggle) write immediately — match the existing widget’s documented behaviour.
- Visual classes and container queries are colocated in `src/styles/widgets.css` / `dialogs.css`; keep feature-specific class prefixes (`clock-`, `cal-`, `weather-`, `link-`, `read-`, `market-`, `network-`, `companion-`).

## Adding a new feature or widget

Follow `docs/ARCHITECTURE.md` §11.1 (widgets), §11.4 (locale), §11.6 (backup fields) and `docs/AGENTS.md` (rules). In short:

1. Decide widget id, sizes/limits, default layout; add to `grid-engine.ts` + tests.
2. Create the folder with pure logic first (tests under `tests/unit/`), then store/normalizer if needed, then UI card/dialog.
3. Register the card in `BentoGrid.tsx` and icon in `WidgetsPanel.tsx`; add catalog keys to both languages (test enforces parity).
4. Add CSS using tokens and container queries; verify min/max sizes and both directions.
5. Online features: `lib/online.ts` only, cache-first effect, off by default, PrivacyPanel row, README/docs updates, tests proving no fetch while off.
6. Backup-relevant data: extend schema/IO/DataPanel summary/tests/docs.
7. Run `pnpm format && pnpm check && pnpm e2e`; verify visuals in preview or temporary screenshots (do not regenerate committed `docs/screenshots/` unless explicitly requested); update `WIDGETS.md`, `DATA-MODEL.md`, `ARCHITECTURE.md`, `README.md`, `CONTEXT.md`, `CHANGELOG.md`.

## Where the details live

- `docs/WIDGETS.md` — every behaviour, state, limit and edge case per widget/settings panel.
- `docs/DATA-MODEL.md` — exact stored shapes, cache keys, TTLs, normalizers.
- `docs/ARCHITECTURE.md` — how features fit into the page, storage, theming, grid and online data.
- `docs/DESIGN-SYSTEM.md` — tokens, materials, container queries, accessibility.
- `docs/TESTING.md` — what each feature's tests cover and how to extend them.
