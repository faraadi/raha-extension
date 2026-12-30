# Raha — design document

Revision 2 · 2026-12-26 · status: approved and implemented (see §11 for post-build notes)
Working name: **Raha** («رها» — free, unbound)

## Revision 4: Calm editorial redesign (2026-12-30)

The new-tab page and Focus Mode moved from the Ruznameh poster-almanac look to a quiet editorial notebook design: flat palette-tinted paper canvas with a subtle drafting dot grid, neutral flat cards with 1 px hairlines and 16 px corners, transparent Orbit mark + serif masthead with a hairline top bar, flat search/controls, editorial serif display type on the clock/temperature/calendar/reading/companion/stat values, restrained accent use, and a matching restyled Focus Mode and focus settings dialog. Settings › Appearance adds a custom accent colour (`appearance.customColor`, hex picker + text field, contrast-safe derived tokens in `custom-color.ts`) alongside the eight built-in palettes, and the top-right controls now highlight only the hovered button. The Orbit mark replaces Daily Folio in `BrandMark.tsx` and the extension icons. Functional scope, permissions, storage, network and accessibility rules remain unchanged; see `DESIGN-SYSTEM.md` Revision 4 and `DECISIONS.md` D-31.

## Revision 3: Ruznameh poster-almanac redesign (2026-12-26)

The visual language was redesigned as **Ruznameh**, a modern Persian poster almanac. This revision supersedes §4 (Lapis Dusk), the glass-card recipe, material values, palette token values, radii, shadows, typography and scene art described below. Functional scope, layout engine, storage, privacy model, network rules, widget behaviour and accessibility requirements in this document remain in force. See `DESIGN-SYSTEM.md` and `src/styles/theme.css` for the current values.

- **Design Read:** personal new-tab almanac for a bilingual English/Persian reader who wants calm focus with a strong printed identity, in a modern Persian poster-almanac style, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.
- **Colour-blocked plates:** every widget owns a flat poster plate: deep ink (clock, reading), bright accent (weather, network), warm paper (calendar, links, markets) and a 14% accent paper wash (companion). Leaf corners are bolder (30 px / 5 px cards). No widget uses blur or shadow; elevation shadow is reserved for dialogs, menus and dragged cards.
- **Typography:** Instrument Serif (Latin display serif, bundled OFL woff2) joins Lalezar (Persian display), Manrope (Latin UI/body) and Vazirmatn (Persian UI/body). The clock, temperatures, headlines, titles, day numerals, dialog headings and masthead wordmark use the display stack.
- **Masthead and paper tickets:** the top area is a paper masthead wordmark + tagline, a paper search ticket with a hard offset accent shadow, and paper control tabs. Backdrop blur is removed everywhere.
- **Wallpapers:** bold flat poster illustrations (sun disc, pointed arch, cypress silhouettes, water ridges, garden gate, dawn arcs, minimal ring) plus an eight-point star lattice, with vivid palette-specific night and day colours.
- **Weather art:** custom bold filled/heavy-stroke SVG glyphs replace thin outline glyphs on the accent plate.
- **Palette and contrast:** all eight palettes remain, each supplying `--accent-ink` for paper surfaces and new scene tokens; the contrast test now also checks paper text, ink-plate text and accent-ink on paper.
- **Mobile and copy:** 44 px touch targets at ≤899 px, single-column stack with no horizontal overflow at 390 px, and no em dash in shipped UI strings (en dash for missing values).
- **Reasons:** every major visual choice has a one-line rationale in `DESIGN-SYSTEM.md` §0.

## Revision 2 changes (from your feedback)

- **Light + dark themes** (`auto` follows the OS), both with the same Lapis Dusk DNA.
- **Built-in color palettes**: Lapis & Brass (default), Dusk Glass, Golestan, Porcelain Ink. Each palette works in both themes and drives the accent, wallpapers and pattern tint through CSS variables.
- **Free-form bento layout**: every widget has a real grid rectangle `(x, y, w, h)`; in edit mode you can drag widgets anywhere on the grid, resize them from the corner, or hide them. Includes a tested collision engine (push-down) and keyboard nudging. Replaces the earlier reorder + preset-span model (and drops `@dnd-kit`).
- **Clock timezone preference**: local time by default or any IANA timezone; the clock, "today" in the calendar and the companion's day keys all follow that effective timezone.
- **Weather city preference**: saved city + °C/°F units, with an option to also set the clock to that city's timezone when saving. No geolocation permission.
- **Privacy wording clarified**: Raha is local-first with **zero telemetry of any kind**. Widgets that need live data (weather, markets, RSS) fetch directly from their source only after you turn them on or add a feed; nothing passes through a Raha server, and no background requests happen. The architecture isolates network code per feature so future online widgets follow the same opt-in / cache / privacy-panel pattern.

## 1. Intent

A Chrome new-tab extension that keeps what makes Widgetify pleasant — a clean, customizable, widget-filled dashboard — and removes everything that makes it exhausting: ads, promos, forced dialogs, accounts, telemetry, push asks, partner catalogs and server sync.

Raha is a **personal, local-first, quiet new tab**: fast to open, pleasant to look at in daylight and at night, fully bilingual (English / Persian), genuinely customizable (theme, palette, wallpapers, widget size and position), and honest about every byte that leaves the machine.

### Success looks like
- Opening a new tab feels calm and instant: no modal, no toast, no permission prompt, no entrance animation demanding attention.
- Every widget from the conversation is present and useful: search, quick links/bookmarks, clock & date, weather, calendar, RSS reading, currency watchlist, pet, and mood.
- Light and dark themes both look finished; all four palettes pass contrast checks in both themes; layout editing feels direct (drag, resize, hide, done) and survives reloads and export/import.
- Works as a real Chrome MV3 extension (`chrome://newtab` override) with a fresh profile, reloads, RTL, offline and error states.
- With default settings, **no extension-originated network request** happens until the person enables an online data feature. No analytics, accounts, ads, cookies, remote code or background polling — ever.
- English and Persian are complete, mirror correctly, and new locales can be added by dropping in a catalog file.
- Export → reset → import restores settings, layout, links, feeds, mood history and uploaded wallpaper.
- `pnpm check` (typecheck, lint, tests, production build) is green.

### Non-goals for v1
- Chrome Web Store submission assets, Firefox build, mobile-optimized layouts.
- Accounts, cloud sync, push notifications, analytics, ads, promotions, tours, release notes, gift/rewards mechanics, partner/mini-app catalogs.
- Notes, tasks, Pomodoro, habits, news aggregation backend, e2e-encrypted sync.
- Custom hex-color accent picker (built-in palettes only for now; the palette token layer is ready for it), additional locales beyond English/Persian, per-widget custom fonts.
- IRR/Toman, gold or crypto rates (no reliable keyless, privacy-respecting market source; ECB reference rates cover fiat majors).
- Google Calendar / OAuth integrations, multiple weather cities, multi-timezone world clock (one clock, one chosen timezone).

### Anti-goals (a failure even if it works)
- Any automatic popup, permission prompt, notification, sound, or dialog on new-tab open.
- Any telemetry, analytics, crash reporting, update pings, prefetching, remote fonts/icons/scripts, or background network requests.
- Any core feature that becomes unusable offline or if a third-party service is down (online widgets must keep cached data and degrade gracefully).
- A settings screen that requires reading documentation to understand what leaves the device.

## 2. Constraints and decisions from the conversation

| Topic | Decision |
| --- | --- |
| Platform | Chrome, Manifest V3, personal unpacked build (`chrome://extensions` → Load unpacked) |
| Stack | WXT 0.21 + React 19 + TypeScript + Tailwind CSS 4, pnpm, Biome, Vitest, Playwright (dev) |
| Language | English + Persian, switchable at runtime with full RTL/LTR; catalog architecture open to more locales |
| Calendars | Gregorian and Jalali (Persian) both shown; primary follows language by default |
| Theme | Auto (system) / Light / Dark |
| Palettes | 4 built-in: Lapis & Brass (default), Dusk Glass, Golestan, Porcelain Ink |
| Layout | 12-column grid with free widget rectangles; drag to move, corner handle to resize, hide; collision push-down |
| Time & place | Clock timezone preference (local or any IANA zone); weather city + units; optional sync of clock timezone when saving a weather city |
| Network posture | Local-first, zero telemetry/ads; online data widgets (weather, markets, RSS) are opt-in and fetch directly from source; RSS uses per-origin optional host permission |
| Storage | `chrome.storage.local` + IndexedDB for the custom wallpaper; JSON export/import; no Chrome Sync |
| Visual direction | Blend of boards **A (Dusk Glass)** and **C (Golestan Modern)** — “Lapis Dusk” — now with light and dark expressions |
| Widgets | Search, quick links/bookmarks, clock & date, weather, calendar, RSS reading, markets, pet, mood |
| Name | Raha |

## 3. Approaches considered

### 3.1 Visual direction
Three live HTML boards were shown and compared (`design/boards/`):
- **A · Dusk Glass** — wallpaper-first frosted bento, misty teal dusk, saffron + celadon accents. Warm, atmospheric, modern.
- **B · Porcelain Editorial** — light, serif/grotesk, hairline rules, lapis accent. Crisp and fast, but no wallpaper atmosphere.
- **C · Golestan Modern** — lapis night smoked glass, brass hairlines, subtle girih pattern, Persian-first RTL identity.
- **Chosen: A + C blend** — A's wallpaper-first bento and frosted glass with C's lapis-night / brass / ivory palette, hairline accents and restrained geometric texture. Revision 2 extends it: **dark** is the original blend; **light** is “Porcelain Glass” — milky frosted cards, ink text and the same palette accents over brighter dawn-toned scenes.

### 3.2 Technical approach
- **Chosen: WXT + React + TypeScript + Tailwind 4.** WXT handles MV3 entrypoints, manifest, new-tab override and builds with little config; React 19 gives predictable state for the dashboard; Tailwind tokens keep the visual system tight.
- Rejected: plain Vite + CRXJS (more manifest glue for no benefit), WXT + Svelte/Preact (smaller bundle but less familiar ecosystem here), any UI kit / daisyUI (we want a bespoke look and no inherited bloat).
- **Theme & palette engine:** CSS custom properties on `<html>` (`data-theme`, `data-palette`) + Tailwind theme mapping; tiny React providers resolve `auto` via `prefers-color-scheme` and persist settings. Palette CSS blocks set accent + wallpaper scene tokens (`--wp-*`) for both themes, so 5 wallpaper scenes × 4 palettes × 2 themes render from one code path, fully offline.
- **Grid layout engine:** custom pointer-driven grid editor (no dnd-kit) + pure collision solver. Widgets have `{x, y, w, h}` rects; moving/resizing computes a resolved layout by pushing colliding widgets down; keyboard arrows nudge/resize. Rejected dnd-kit: it is a sortable/reorder tool, not a 2D grid layout engine.
- **Online data:** direct browser fetches to keyless, CORS-enabled public APIs (Open-Meteo, Frankfurter) and user-added RSS feeds, each gated behind an explicit opt-in. Rejected: a proxy backend (defeats local-first and adds ops), RSS-to-JSON proxies (leak feed reading to a third party), scraping Toman/gold (fragile, possibly against terms).
- **RSS:** direct fetch with an optional host permission requested for the feed's own origin when the person adds it. Rejected: install-time `https://*/*` (scary, violates minimal permissions).
- **Bookmarks:** optional `bookmarks` permission requested only when the person flips “Show Chrome bookmarks”.
- **Time:** `Intl.DateTimeFormat` with `timeZone` + `formatToParts` for zoned clock/date parts, `jalaali-js` for Jalali arithmetic, `Intl.supportedValuesOf('timeZone')` for the timezone picker. No timezone library.
- **Storage:** local-only versioned slices; no `chrome.storage.sync`; backup by JSON export/import.

## 4. Design language — “Lapis Dusk”

### 4.1 Character
A quiet room with two lights on.
- **Dark (default blend):** deep lapis and teal night, smoked-glass cards with a thin accent light along the top edge, ivory text.
- **Light (“Porcelain Glass”):** brighter dawn-toned wallpapers, milky frosted cards with ink text, accent hairlines and soft cool shadows. Not board B's newspaper layout — still the same bento and cards, just daylight.
- One decorative idea only — a faint girih pattern in the wallpaper/background layer when a wallpaper includes it — never inside cards. Cards stay disciplined and legible.

### 4.2 Theme tokens (structure)

Structural tokens live on `:root[data-theme="dark"]` / `:root[data-theme="light"]`.

| Token | Dark | Light |
| --- | --- | --- |
| `--text` | `#F4ECDD` (ivory) | `#16232C` (ink) |
| `--text-muted` | `#A5B3BC` | `#4E606C` |
| `--text-faint` | `#8FA1AB` | `#647580` |
| `--surface-card` | `linear-gradient(158deg, rgba(18,42,61,.80), rgba(9,26,40,.66))` | `linear-gradient(158deg, rgba(255,255,255,.78), rgba(243,246,243,.62))` |
| `--surface-solid` | `#0D2233` | `#F7F9F6` |
| `--surface-raised` | `#12304A` | `#FFFFFF` |
| `--surface-input` | `rgba(255,255,255,.055)` | `rgba(255,255,255,.62)` |
| `--surface-glass` (search pill) | `rgba(6,20,32,.62)` | `rgba(255,255,255,.66)` |
| `--line` | `rgb(var(--accent-rgb) / .22)` | `rgb(var(--accent-rgb) / .32)` |
| `--line-soft` | `rgba(255,255,255,.08)` | `rgba(22,35,44,.10)` |
| `--shadow-card` | `0 20px 48px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.06)` | `0 18px 44px rgba(24,38,50,.14), inset 0 1px 0 rgba(255,255,255,.75)` |
| `--sheen` | `rgba(255,255,255,.055)` | `rgba(255,255,255,.35)` |
| `--overlay-veil` (dim soft/medium/deep) | `rgba(3,10,17, .26/.42/.58)` | `rgba(240,242,236, .22/.38/.56)` |
| `--positive` / `--negative` | `#7FC8B2` / `#F09286` | `#157A62` / `#B23B2E` |
| `--scrollbar` | `rgba(255,255,255,.18)` | `rgba(22,35,44,.22)` |

Notes:
- Body text never below 12px; meta never below 11px in dark, 11.5px in light.
- Light cards stay readable over busy wallpapers thanks to the light veil + blur + 62–78% card opacity; alpha values are verified against the lightest and darkest bundled wallpapers in both directions.

### 4.3 Built-in palettes

Each palette defines, for dark and light: accent fill, `--on-accent` text, accent for text/icons (`--accent-strong`), RGB triplet for hairlines, semantic overrides if needed, and wallpaper scene tokens (`--wp-sky-a`, `--wp-sky-b`, `--wp-glow-1`, `--wp-glow-2`, `--wp-far`, `--wp-mid`, `--wp-near`, `--wp-pattern`, plus `--wp-pattern-opacity`). Accent fills are shared across themes so a palette keeps its identity; `--accent-strong` and scene tokens have per-theme values for contrast.

| Palette | Accent fill / on-accent | Accent text dark / light | World (dark → light) |
| --- | --- | --- | --- |
| **Lapis & Brass** (default) | `#D6A548` / `#1B1408` | `#ECC67D` / `#7A5410` | lapis-night sky, brass glow, brass girih → porcelain-blue dawn, soft blue glow, lapis-tinted pattern |
| **Dusk Glass** | `#F2A65A` / `#24160A` | `#F7C085` / `#8F4A12` | teal midnight, saffron + celadon glows → sea-mist morning, warm peach glow, celadon accents |
| **Golestan** | `#E2B25C` / `#1D1508` | `#F0CC86` / `#805A16` | garden teal-night, brass + pomegranate hints → cream garden, sage + terracotta hints |
| **Porcelain Ink** | `#3B63E0` / `#FFFFFF` | `#9DB7FF` / `#1F3FB0` | graphite ink, cool blue glow → porcelain white, pale blue haze, lapis accents |

- Positive/negative semantics: dark uses mint/pomegranate pastels; light uses deep teal/rust that pass contrast on light surfaces.
- Focus ring: 2px `--accent` with 2px offset; selected mood/today cell use accent gradient with `--on-accent` text.
- Hairlines, card borders, selected states, sparkline highlight and icons derive from `--accent`. Wallpaper gradients/glows use the palette's scene tokens.
- A Vitest contrast check validates text/accent pairings for every palette × theme.

### 4.4 Typography
- **Manrope** (variable, latin subset) — English UI and Latin numerals; weights 300–800.
- **Vazirmatn** (variable, arabic + latin subsets) — Persian UI, Persian digits and bilingual spans.
- **Lalezar** (arabic subset, 400) — only the «رها» wordmark in Settings. Never body copy.
- All fonts bundled locally from Fontsource (OFL); no Google Fonts, no runtime fetch.
- Scale: clock `clamp(56px, 6.8cqw, 110px)` inside its card (container query) weight 300; card title 15px/700; body 13px/1.55 (Persian 13px/1.75); labels 12px/600; meta 11–11.5px; tabular numerals for time and rates. Lalezar only in Settings wordmark.
- Persian uses ZWNJ correctly; digits are Persian in `fa` and Latin in `en`, isolated with `dir="ltr"`/`<bdi>` inside RTL text. Dates/numbers always go through locale helpers.

### 4.5 Layout and grid

- Canvas: full-bleed wallpaper; content `max-width: 1280px`, centered, padding `clamp(20px, 4vw, 64px)`; top spacing 22px, bottom 24px.
- Search pill centered above the grid: 640px max width, 54px tall.
- **Bento grid:** 12 columns, column gap 14px, row unit 64px, gap 14px. A widget at `(x, y, w, h)` renders at `grid-column: x+1 / span w`, `grid-row: y+1 / span h`; pixel size for `h` rows = `h × 64 + (h − 1) × 14`. Maximum rows = 24; the grid grows to `max(bottom) + 1` rows (minimum 10). `grid-auto-flow` is irrelevant because positions are explicit.
- Default layout (10 rows tall on desktop; 4-col widgets are ~4/12 of 1280 ≈ 417px wide):

| Widget | x | y | w | h | Min w×h | Max w×h |
| --- | --- | --- | --- | --- | --- | --- |
| clock | 0 | 0 | 4 | 3 | 3×2 | 12×4 |
| weather | 4 | 0 | 4 | 3 | 3×2 | 8×4 |
| calendar | 8 | 0 | 4 | 6 | 3×5 | 6×8 |
| links | 0 | 3 | 4 | 3 | 3×2 | 12×5 |
| reading | 4 | 3 | 4 | 7 | 3×4 | 12×10 |
| markets | 0 | 6 | 4 | 4 | 3×3 | 8×6 |
| companion | 8 | 6 | 4 | 4 | 3×3 | 8×5 |

- Rendered heights for default sizes: 3u = 220px, 4u = 298px, 6u = 454px, 7u = 532px; grid total = 10u = 766px. With search + paddings the 1440×900 view looks like the boards.
- Widgets must tolerate any rect inside their min/max: cards use `container-type: size` + container queries; lists scroll internally (`overflow-y: auto`, thin scrollbar) when content exceeds height; clock/weather/companion use fluid type (`clamp` + `cqw/cqh`) and hide secondary details at short heights via container queries.
- Breakpoints:
  - **≥ 900px:** explicit 12-column grid (columns scale with viewport; widgets/tiles use fluid type and container queries). Layout editing enabled.
  - **< 900px:** single-column stack ordered by `(y, x)`; each card gets `min-height` from its `h`; layout editing controls are hidden with a short note (“Layout editing is available on wider windows”). Positions are preserved for when the window widens.
- Glass card recipe (both themes): radius 22px, `--surface-card`, 1px `--line`, `backdrop-filter: blur(20px) saturate(112%)`, top hairline gradient (transparent → `--accent` 55% → transparent, 1px), inner top-end radial sheen, `--shadow-card`. `@supports not (backdrop-filter: blur(1px))` falls back to opaque card colors. No `transition-all` on container-query-sized elements.
- Primary buttons: accent gradient fill, `--on-accent` text, 999px pill; ghost buttons: 26px pill, `--surface-input` + `--line`; icon-only controls 28–32px.
- Restraint: the girih pattern lives only in the wallpaper layer; no decorative gradients inside content areas, no eyebrows/kickers, no numbered labels.

### 4.6 Motion
- New-tab open: **no entrance animation** — the page must feel instant every time it is opened.
- User-triggered only: 150ms hover/focus color shifts, 180ms dialog/popover fade + 6px rise, layout drag/resize (dragged card follows the pointer snapped to cells; other cards transition 140ms to their pushed positions; disabled during drag-resize), pet heart burst (≤900ms), refresh spin, mood pop. `prefers-reduced-motion` removes transforms/animations but keeps state changes immediate.

### 4.7 Wallpapers and appearance
- Five bundled wallpaper **scenes**, generated in code from palette + theme tokens (SVG/CSS, no external images):
  1. **Lapis Night** (default; scene `ambient`) — layered gradient with two soft glows; optional girih pattern in the upper corner.
  2. **Dusk Glass** (`dusk`) — misty ridges over a lake with a soft moon/sun disc and horizon line (from board A).
  3. **Golestan** (`golestan`) — deeper garden field, horizon glow, girih tile pattern across a corner (optional).
  4. **Saffron Dawn** (`dawn`) — horizon bands with a low sun disc and warm/cool gradient, no pattern.
  5. **Minimal** (`minimal`) — calm two-tone gradient with a few sparse dots/stars in dark, paper-quiet clarity in light.
- Appearance settings (live preview, persisted immediately):
  - **Theme:** Auto (default; follows `prefers-color-scheme` and listens for changes) / Light / Dark.
  - **Palette:** 4 swatch cards (Lapis & Brass, Dusk Glass, Golestan, Porcelain Ink).
  - **Wallpaper:** 5 scene thumbnails rendered with the active palette + theme, plus **Custom** upload slot.
  - **Backdrop dim:** Soft / Medium / Deep (maps to `--overlay-veil` per theme).
  - **Girih pattern:** toggle, enabled only for scenes that include it (`ambient`, `golestan`), stored in settings; the scene token `--wp-pattern-opacity` controls its strength.
- Custom wallpaper: single slot; accepted `image/png|jpeg|webp|avif` ≤ 12 MB; drawn to canvas, resized to ≤ 2560px on the long edge, exported as WebP (quality 0.86) or JPEG fallback; stored as Blob in IndexedDB (`raha` db, store `wallpapers`, key `custom`), rendered via object URL (`background-size: cover; background-position: center`). Preview + Replace/Remove in Appearance. The theme veil + card surfaces keep text readable over any upload.
- Uploaded wallpapers are included in export as base64; bundled wallpapers are code and not exported.

### 4.8 RTL, bilingual and future locales
- `document.documentElement.lang/dir` follows the active language; all layout uses CSS logical properties so `fa` mirrors without separate stylesheets; directional icons flip via `rtl:-scale-x-100`.
- Language setting: `auto` (default: `navigator.language` starts with `fa` → Persian, else English), `en`, `fa`. Switching updates instantly without reload.
- Locale registry: `src/lib/i18n/locales.ts` lists locales (`en`, `fa`) with catalog, direction and number/calendar preferences. `messages.en.ts` defines the key/type shape; every other catalog must satisfy it; tests fail on missing/extra keys, empty values or mismatched placeholders. Adding a locale later = one catalog file + registry entry + locale-specific date labels where needed.
- Persian copy is friendly and informal but clean; no tanween, ellipses as `…`.
- Numbers, dates, relative times localized through helpers (`Intl.NumberFormat`, `Intl.DateTimeFormat`, `jalaali-js`).

### 4.9 Accessibility
- Native `<dialog>` for modals (focus containment, Escape, focus restore), labelled inputs, semantic buttons, `aria-pressed` on toggles/faces, `aria-live="polite"` only for non-intrusive status inside dialogs/widgets, visible 2px accent focus ring with 2px offset, hit targets ≥32px.
- Grid edit mode is fully keyboard operable: focus a widget shell, arrows move by one cell, Shift+arrows resize by one cell (when the rect still fits min/max and rows ≤ 24), `H` hides, `Escape` leaves edit mode; instructions are shown in the helper strip and via `aria-describedby`.
- Pet/hearts and decorative art are `aria-hidden`; buttons carry localized labels; mood faces have visible tooltips/labels.
- Contrast checked for both themes × 4 palettes; color is never the only signal (icons/text accompany it).

## 5. Product specification

### 5.1 Page structure
```
┌────────────────────────────── new tab page ─────────────────────────────┐
│ (wallpaper scene · accent/palette tokens · dim veil · optional pattern) │
│                                  [top-end ghost: Edit layout · Settings] │
│                        [ search pill  (centered) ]                       │
│  ┌──────────┬──────────┬──────────┐                                     │
│  │ clock    │ weather  │ calendar │   free bento grid, 12 cols,         │
│  ├──────────┼──────────┼──────────┤   explicit (x,y,w,h) per widget     │
│  │ links    │ reading  │          │                                     │
│  ├──────────┼──────────┼──────────┤                                     │
│  │ markets  │          │ companion│                                     │
│  └──────────┴──────────┴──────────┘                                     │
└─────────────────────────────────────────────────────────────────────────┘
```
- Top-end page controls: two small ghost icon buttons (“Edit layout”, “Settings”) at low opacity at rest, full on hover/focus-visible.
- No navbar, no footer, no welcome banner, no cookie/update/feedback bubbles. The wordmark lives in Settings.

### 5.2 Search bar
- 640×54px glass pill: search icon (accent) → input → engine chip (dot + localized engine name; opens a menu) → key hint (`⌘K` / `Ctrl K`, hidden while typing).
- Engines: DuckDuckGo (default), Google, Brave, Startpage, Ecosia, Bing, Wikipedia, Custom (`https://…%s…`, validated). Choosing in the chip menu changes the default engine and persists it.
- Bangs override the engine for one search: `!g` Google, `!d` DuckDuckGo, `!b` Brave, `!w` Wikipedia, `!yt` YouTube, `!gh` GitHub. Typing `!` shows a one-line hint strip under the bar (no popup).
- Input resolution (pure, tested): `https://…` or `http://…` → navigate directly; no-spaces string that looks like a host (`example.com`, `localhost:5173`, `sub.domain.co/path`) → prepend `https://`; otherwise search with the selected engine/bang. `%s` is URL-encoded.
- Page-level shortcuts (when focus is not in an input/dialog): `/` or `Ctrl/Cmd+K` focuses and selects the input; `Escape` clears/blurs. No remote autocomplete, no history suggestions, no persisted search history.
- Navigation uses top-level `window.location.assign(url)`; searching leaves Raha and does not open extra tabs.

### 5.3 Widgets

Common rules: every widget handles loading, empty, stale and error states inside its own card; failures never blank another widget. Header config controls are subtle ghost icon/chip buttons, clearly visible on hover/focus. Widget-specific settings open in a dialog from a header control; geometry edits happen in the page's edit mode. Each widget registers an id, localized name/description, icon, min/max/default rect, and a component that adapts to its container.

#### Clock & date (`clock`) — offline
- Top row: greeting pill (sun/moon icon; `Good morning`/`صبح بخیر`, periods by the hour in the clock's timezone; optional first name from settings) and a muted timezone label on the opposite side, e.g. `GMT+3:30` for local or `Tehran · GMT+3:30` when a zone is chosen.
- Big time: localized digits (`fa` Persian digits), weight 300, tabular, ivory/ink per theme; follows 24h/12h setting (12h adds small AM/PM or ق.ظ/ب.ظ). Optional seconds appended smaller at reduced opacity; updates every second or on the minute boundary respectively.
- Bottom: primary date + accent dot + secondary calendar date (en: `Saturday, 26 December` • `۵ دی ۱۴۰۵`; fa: `شنبه ۵ دی ۱۴۰۵` • `26 December 2026`), wrapped in bidi-safe spans.
- Clock dialog: **Time zone** searchable select — “Local time (GMT+3:30)” default plus every IANA zone from `Intl.supportedValuesOf('timeZone')`, shown as `City — GMT+…` (searchable by city/region and offset); 24-hour time toggle; show seconds toggle; show greeting toggle. Compact summary chip shown in dialog and aria labels.
- **Effective timezone:** `clock.timezone === 'local'` → system zone; otherwise the chosen IANA zone. Clock, calendar “today”, companion day keys and relative-day math all use it via `zonedParts(now, tz)` helpers (`Intl.DateTimeFormat(...).formatToParts`). Weather uses its own city local time from the API for daily min/max only. Changing the timezone updates the page immediately.

#### Weather (`weather`) — online data, opt-in
- Off state: icon + “Today's weather, without the tracking” + “Open-Meteo · no account, no location access” + primary button **Set up city**. Off state never fetches.
- Setup dialog: **City** search input (≥2 characters; debounced 350ms or Enter → Open-Meteo geocoding, only while this dialog is open and the person types; results list with name, admin1, country; keyboard navigable), **Units** °C / °F segmented control, checkbox **Also set the clock to this city's time zone** (unchecked by default; sets `clock.timezone = city.timezone` on save), **Save** (stores city, enables weather, closes), **Turn off** (keeps city, disables fetching and display). Note in dialog: data from Open-Meteo; city stored on this device only. Changing city/units changes the cache key and refetches.
- Active card: place name + pin (truncates), condition label; big temperature (fluid `cqw`); condition art (sun, sun-cloud, cloud, fog, rain, snow, thunder; minimal night variant); high/low/feels-like line; footer wind + humidity. Header has a refresh icon (spins while fetching) and a small edit (pencil) icon to reopen the dialog. Compact heights drop the footer detail via container queries.
- Data: `GET https://api.open-meteo.com/v1/forecast?latitude&longitude&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1` (+ `temperature_unit=fahrenheit&wind_speed_unit=mph` when imperial). Cache `{ key, fetchedAt, data }` in `raha.cache.weather`; TTL 20 min. On mount: render cache immediately if present (even stale, with subtle stale dot), refetch in background when stale/expired; failure with cache keeps cache + stale marker; failure without cache shows inline error + **Retry**. Manual refresh in header.
- WMO code map (pure, tested): 0 clear; 1–2 partly cloudy; 3 overcast; 45/48 fog; 51–57 drizzle; 61–67 rain; 71–77 snow; 80–82 showers; 85–86 snow showers; 95–99 thunder; unknown → “—”. Labels localized.

#### Calendar (`calendar`) — offline
- Month card for the primary calendar (Gregorian in `en`, Jalali in `fa`; setting `calendarPrimary: auto | gregorian | jalali`).
- Header: primary month title (`December 2026` / `دی ۱۴۰۵`), sub line with secondary month span (e.g. `آذر – دی ۱۴۰۵` or `Dec 2026 – Jan 2027`), Today chip + prev/next chevrons.
- Weekday header: Monday-first in `en`, Saturday-first in `fa` (auto rule for both calendars in that language). 5–6 rows; primary day number is the main figure, secondary calendar day is a tiny muted number underneath. Today (in the effective timezone) gets the accent gradient cell with `--on-accent` text; leading/trailing days are dimmed. Font sizes scale with container height so 5- and 6-row months both fit without clipping.
- Clicking a cell selects it (local state); footer shows the selected day's full primary date and full secondary date, both isolated. Today resets view + selection to today. Prev/next move months in the primary calendar. If the calendar is short (min h=5), the footer collapses to the selected day only.
- No events, no OAuth, no holidays in v1. Pure grid builders tested for Gregorian and Jalali across leap years and week starts.

#### Quick links (`links`) — offline; optional bookmarks
- Header: title + ghost **Edit** button. Content scrolls internally when the rect is small.
- Tiles: 56–58px rounded glass tiles (size adapts to width via container queries; more per row when wider) with 24px site icon and 11.5px label. Icon = Chrome favicon service (`_favicon/?pageUrl=…&size=64` via runtime URL; `favicon` permission) with a letter-tile fallback on error or when not running as an extension. When a widget is very narrow (w=3), tiles shrink to 48px; very short heights still show at least one row with internal scroll.
- Default shortcuts (editable): Gmail, GitHub, YouTube, Wikipedia, DuckDuckGo. Stored locally; nothing from browsing history.
- Edit dialog: list of shortcuts with icon preview, Title, URL, move up/down, delete; add row (Title optional + URL); validation: only `http:`/`https:`, auto-add `https://` when missing, inline errors; Save persists, Cancel discards; empty list shows in-card state “Add your first shortcut”.
- Chrome bookmarks section in the dialog: switch **Show Chrome bookmarks**. Turning on calls `chrome.permissions.request({permissions:['bookmarks']})` directly from the click; if granted, bookmarks from the Bookmarks bar (recursive, capped at 24) are appended after manual shortcuts with a subtle divider; turning off removes the permission and hides them. Declined or later-revoked permission turns the toggle back off with an inline note; manual shortcuts keep working. Bookmark change events refresh the list while the page is open. Lock line shown when off: “Chrome bookmarks stay off until you turn them on”.

#### Reading / RSS (`reading`) — online data, opt-in by adding feeds
- Empty state: icon + “Your feeds, without the algorithm.” + **Add a feed** button opening the manager. No default feeds, nothing fetched until a feed is added.
- Feed manager dialog:
  - Add form: URL (https only) + optional title + **Add feed**. On submit, request host permission for the feed origin (`chrome.permissions.request({origins:[origin + '/*']})`) inside the click; declined → inline note “Raha needs permission to read {host}. Nothing is added.”; granted → fetch + parse; valid → save feed + first items cache; invalid/unreachable → remove permission if unused + inline error. Suggested starter feeds (BBC World, Hacker News, The Verge, BBC Persian) are one-click chips that fill the same flow.
  - Feed list: title/url, status dot (ok / error with message / never fetched), last updated relative time, per-feed refresh, remove. Removing revokes the origin permission when no other feed uses that origin.
  - Note: “Feeds are fetched directly from their sites; nothing passes through a Raha server.”
- Active card: header with feed count chip (opens manager) + refresh control; items sorted newest first across feeds, capped by `news.maxItems` (default 6 for tall layouts; card shows what fits and scrolls), each: source dot + feed title + relative time, 16.5px title (2 lines max), optional summary (2 lines, plain text). Clicking opens the article in a new tab (`target=_blank rel=noopener noreferrer`).
- Fetch/parse: `fetch(url, {cache:'no-store', credentials:'omit', redirect:'follow'})` with 12s AbortController timeout. `DOMParser` detects RSS 2.0 (`<rss><channel><item>`), RSS 1.0/RDF and Atom (`<feed><entry>`). Fields: title (plain, ≤200 chars), link (http/https only; Atom alternate), id (guid/id/hash of link+title), published ISO (null allowed), summary (HTML stripped via textContent, whitespace collapsed, ≤240 chars). XML parse errors → error. No HTML injection.
- Cache `raha.cache.feeds`: `{ [feedId]: { fetchedAt, items, error? } }`; TTL 15 min. On mount render cached items instantly; refresh stale feeds in background (max 2 concurrent); failures keep that feed's old items and mark stale; all-failed with no cache → card error + Retry; partial failures show cached items + subtle inline count icon, details in the manager. Feeds refresh only while a new-tab page is open and stale — no background worker.
- Permission model: manifest declares `optional_host_permissions: ["https://*/*"]`; runtime requests only exact feed origins. Feed hosts are listed in Settings › Privacy.

#### Markets (`markets`) — online data, opt-in
- Off state: “ECB reference rates, no API key or account” + **Turn on markets** button (enables and fetches immediately). No request before that click.
- Active card: header title + muted local update time; rows = configured pairs (max 4): pair code + localized currency name, 14-day sparkline (SVG polyline, positive mint/teal, negative coral/rust), rate (4 decimals under 10, else 2; tabular, isolated LTR), change pill with sign and `%`. Footer: “Base USD” + “ECB daily · {latest date}”. Rows scroll inside short cards; sparklines hide when the card is narrower than ~260px or per container query.
- Edit dialog: base currency select, up to 4 quote selects (distinct, not equal to base; defaults EUR, GBP, JPY); add/remove pair rows; Turn off; Save. Changing selections while enabled refetches on save.
- Data: `GET https://api.frankfurter.dev/v1/{start}..{today}?base={BASE}&symbols={Q1,Q2,…}` with `start = today − 20 days`; response `rates` is date→{quote: rate} using ECB business days. Per quote: latest date/value, previous available date/value → `changePct = (latest / prev − 1) × 100`; sparkline from up to last 14 values; footer date = latest date. Currencies: `GET https://api.frankfurter.dev/v1/currencies` cached 7 days + `Intl.DisplayNames` localized names with code fallback.
- Cache `raha.cache.markets` keyed by `base|symbols`: TTL 6 h. Cache-first mount, background refetch when stale; failure keeps cache + stale marker; no cache → inline error + Retry. Manual refresh in header. Only fiat majors; IRR/Toman, gold and crypto deferred.

#### Companion — pet & mood (`companion`) — offline
- One card combining pet and mood as in the boards: art side (button, aria-label “Pet {name}”) and copy side (speech bubble, name + status, prompt, five mood faces, caption). Adapts to rect: at w≥6 the art grows; at h≤3 the caption/secondary line hides and art shrinks.
- Art: inline SVG clay-style cat (from the boards) with accent collar; `useId` gradient ids; no external assets. Default name `Mochi` / `موچی` (localized default, editable). Hover lifts the cat 2px; clicking triggers a short heart burst (≤5 hearts, 900ms, skipped when reduced motion) and increments `pets`; bubble temporarily shows a warm one-liner for 2.5s then returns.
- Speech bubble lines by time of day in the effective timezone (morning / afternoon / evening / night) and, if today's mood is low (1–2), a gentle check-in. No guilt, no breaking streaks, no notifications/badges.
- Mood: five face buttons 1–5 (Low, Meh, Okay, Good, Great / بد، بی‌حوصله، معمولی، خوب، عالی) with tooltips and `aria-pressed`; clicking saves today's mood under the effective-timezone date key (`YYYY-MM-DD`) and updates the caption `{Mood} · Day {n} together` (n = whole calendar days since `adoptedAt` in the same timezone + 1). Mood can be changed during the day. Seven tiny dots show the last 7 effective-timezone days (filled intensity = mood, outline = none), hidden in short cards.
- State `raha.companion`: `{ moodHistory: Record<dateKey, 1..5>, pets, lastPettedAt?, adoptedAt }`; name lives in settings. Prune entries older than 730 days on save (pure helper tested).

### 5.4 Page controls, grid editing and dialogs

**Top-end ghost controls:** **Edit layout** and **Settings**; low opacity at rest, clearly visible on hover/focus-visible.

**Edit layout mode (≥ 900px):**
- Entering edit mode: grid shows a faint 12-column guide (vertical lines + row rhythm), cards get an accent dashed outline and a compact edit overlay: a drag grip chip at the top-start (“Move” with GripVertical icon), a hide button (EyeOff) at the top-end, and a resize handle at the bottom-end corner (diagonal grip). Widget content gets `pointer-events: none` and selects nothing, so dragging anywhere on the card moves it; keyboard input still works through the focused shell. A helper strip under the search bar explains: “Drag to move · pull the corner to resize · arrow keys nudge, Shift+arrows resize · Esc when done”. The top button becomes **Done**; leaving commits (changes are already committed live).
- **Moving:** pointerdown on a card shell (not on hide/resize) records the grab offset; pointermove maps pointer to grid coordinates and computes a candidate top-left `(x, y)` clamped to `0..cols−w`, `0..MAX_ROWS−h`; a pure `resolveLayout` places the active widget and pushes colliding widgets down. The preview resolved layout is applied live to all cards with CSS transitions on the non-dragged ones; the dragged card snaps cell by cell with no transition. Invalid resolves (pushing past row 24) show a danger outline and are ignored until a valid cell (on pointerup invalid → revert). Pointer capture keeps the drag smooth; the page does not scroll while dragging (drag-offset stabilised on start, no auto-scroll needed for the default 10-row layout; max rows bounded).
- **Resizing:** pointerdown on the corner handle; pointermove computes `w = clamp(round((px − left + gap) / (colW + gap)), minW, maxW)`, same for `h` from row height; candidate keeps top-left fixed; `resolveLayout` pushes colliding widgets down; live preview; invalid → ignored; pointerup commits valid rect. Resize cursor `nwse-resize` (mirrors in RTL automatically via logical positioning; handle stays at inline-end/block-end).
- **Hiding:** EyeOff sets `visible=false` in the layout; card fades/collapses out; helper text mentions hidden widgets can be re-enabled in Settings › Widgets. No confirmation dialog for hiding.
- **Keyboard:** the card shell is focusable in edit mode with `role="group"`, `aria-label="Edit {widget}"`; Arrow keys move ±1 cell (if resolve valid), Shift+Arrow resizes ±1 cell within min/max, `H` hides, `Escape` exits edit mode. Instructions linked via `aria-describedby`.
- **Collision rule (push-down only, no compaction):** `resolveLayout(layout, activeId, candidate)` sets the active rect to candidate, then repeats until stable: for each other visible widget overlapping the active widget or any already-pushed widget (processed in ascending y then x), move that widget so its top is one row below the bottom of the rect it collided with (x, w, h unchanged; allow it to cascade into others); fail if any bottom exceeds `MAX_ROWS` (24). Gaps left by moved widgets stay (no automatic compaction). Pure and unit-tested.
- Hiding/ showing a widget: hidden widgets don't occupy cells; re-enabling in Settings › Widgets places it via `findSpot(layout, rect)` — the top-most free spot scanning row by row (preferring the last remembered rect if still free) — resolved with push-down if needed.
- **Below 900px:** edit-mode controls are hidden; the page stacks widgets in `(y, x)` order and Settings › Widgets still allows hiding/showing. A short note appears in Settings › Widgets.

**Widget settings dialogs:**
- Clock: timezone picker, 24h, seconds, greeting.
- Weather: city search, units, clock-timezone sync, turn off.
- Links: shortcuts editor + Chrome bookmarks switch.
- Reading: feed manager (add/remove/refresh, starter chips).
- Markets: base/quotes editor, turn off.
- Companion: pet name (≤24 chars).
All are native `<dialog>` modals with a title, close X, scrollable body, footer actions (ghost Cancel/secondary + accent primary), inline field errors, Escape/backdrop close, focus restore. No nested modals, no toasts — feedback is immediate UI change or inline status.

**Settings dialog** (native `<dialog>`, 920×640 max, sidebar tabs, scrollable content):
- **General:** Language (Auto / English / فارسی), Your name (optional, 24 chars, for the clock greeting), Primary calendar (Auto / Gregorian / Jalali). Note under language explains locale is switchable anytime.
- **Appearance:** Theme (Auto/Light/Dark), Palette swatches (4), Wallpaper thumbnails (5 scenes + Custom upload with preview/replace/remove), Backdrop dim (Soft/Medium/Deep), Girih pattern toggle (available for scenes that support it). All changes apply live and persist.
- **Widgets:** list of all widgets with localized name, icon and one-line description; eye toggle for visibility (hidden widgets dimmed, re-enabling places them on the grid); “Reset layout” button. Note: “On narrow windows widgets stack in reading order; layout editing works from 900px wide.”
- **Privacy & network:** plain-language statement (“Raha works offline. No analytics, accounts or ads — ever.”), table of outbound requests (same as §6.2), toggles for weather/markets (mirrors widget off states), feed hosts list, “Clear online caches” button.
- **Data:** Export backup, Import backup, Reset everything (with confirmation dialogs). Shows the last export time (local metadata) if any.

**Copy rules:** plain, warm, specific; sentence case; button labels name the action; errors say what failed and what to try; no marketing/promo strings anywhere; all strings via i18n catalogs.

### 5.5 First run
- No onboarding, no wizard, no tour, no permission prompts.
- Immediate render of default layout: clock/date, calendar, quick links (5 defaults), companion ready; weather and markets show compact off-states with one-line explanation + enable button; reading has the empty “Add a feed” state. Theme defaults to Auto, palette Lapis & Brass, wallpaper Lapis Night, clock timezone Local. All defaults live in code and localize at render time.

## 6. Privacy, permissions and network model

### 6.1 Manifest
```json
{
  "manifest_version": 3,
  "permissions": ["storage", "favicon"],
  "optional_permissions": ["bookmarks"],
  "optional_host_permissions": ["https://*/*"],
  "chrome_url_overrides": { "newtab": "newtab.html" }
}
```
- No `host_permissions`, no `tabs`, `history`, `cookies`, `management`, `geolocation`; no background service worker, no content scripts, no remote code.
- `storage` — local settings/data. `favicon` — Chrome's local favicon URL for shortcut tiles.
- `bookmarks` — requested only from the Quick links dialog toggle; manual shortcuts work without it.
- `https://*/*` optional hosts — used only to request the exact origin of an RSS feed the person adds. Weather and markets need no host permission because Open-Meteo and Frankfurter send `Access-Control-Allow-Origin: *`; verified against the built extension during implementation. Fallback if a browser rejects that: add only those two API origins as optional host permissions requested when the person enables the feature — never install-time.

### 6.2 Outbound requests (complete list)
| Trigger | Destination | Data sent | When |
| --- | --- | --- | --- |
| Search submit | chosen search engine | query string | only on Enter |
| Weather enabled & stale | `api.open-meteo.com` | lat/lon of chosen city, units | new-tab open, ≥20 min after last success, or manual refresh |
| City search in weather dialog | `geocoding-api.open-meteo.com` | typed city text | only while that dialog is open and typing/submitting |
| Markets enabled & stale | `api.frankfurter.dev` | base + quote codes, date range | new-tab open, ≥6 h after last success, or manual refresh |
| RSS feed added/refresh | that feed's origin only | plain GET of the feed URL | on add, when stale (≥15 min) while a tab is open, or manual refresh |
| Shortcut icons | Chrome favicon service (`_favicon`) | page URL of saved shortcut | when tiles render, handled by Chrome |
| Clicking a link/article | target site | normal navigation | only on click |

- **No telemetry of any kind**: no analytics, event logging, crash reporting, heatmaps, accounts, ads, remote config, fonts, icons or scripts. Network code is confined to `lib/online.ts` + `features/{weather,markets,reading}/api` and is only invoked after the corresponding opt-in/action.
- Fresh install + fresh page = zero extension-originated fetches; only Chrome's own favicon lookups for the five default shortcuts may occur. Automated test spies on `fetch` and asserts zero calls.
- All fetches HTTPS, `credentials: 'omit'`, timeouts, typed errors; RSS requires `https:`; import refuses `javascript:`, `data:`, `file:`, `chrome:`, etc.
- CSP stays the MV3 default; no `eval`, no inline scripts; feed/import text rendered as React text only, never `dangerouslySetInnerHTML`.

### 6.3 Data at rest and backup
- Everything stays in `chrome.storage.local` + IndexedDB on this profile. No sync.
- Export format:
```json
{
  "app": "raha",
  "schema": 1,
  "exportedAt": "2026-12-26T12:00:00.000Z",
  "data": {
    "settings": {},
    "layout": {},
    "links": {},
    "feeds": {},
    "companion": {},
    "wallpaper": { "mime": "image/webp", "dataBase64": "…", "width": 2560, "height": 1440 }
  }
}
```
- Caches (weather, markets, feed items, currencies list) are excluded from backups. Settings include theme, palette, wallpaper id, dim, pattern, language, name, calendar primary, clock settings (timezone/format/seconds/greeting), weather (enabled, city, units), markets (enabled, base, quotes), reading maxItems, companion name.
- Import accepts only `app: "raha"`, `schema: 1`, bounded sizes (file ≤ 12 MB, wallpaper ≤ 4 MB, bounded strings/arrays/enums/URL schemes); invalid files are rejected with a clear message and leave existing data untouched. Import runs only after a confirmation dialog listing what will be replaced.

## 7. Architecture

### 7.1 Tooling
- **WXT 0.21**, React 19 (`@wxt-dev/module-react`), TypeScript strict, Tailwind CSS 4 (`@tailwindcss/vite`), tokens in CSS.
- **lucide-react** for UI icons; **jalaali-js** for Jalali conversion. No dnd-kit, no state library, no UI kit.
- **Biome 2** (lint + format), **Vitest** (+ jsdom for small DOM-dependent helpers if needed), **Playwright** (dev dependency, Chromium smoke + screenshots + extension loading). Scripts: `dev`, `build`, `zip`, `typecheck`, `lint`, `format`, `test`, `check`, `smoke`.
- pnpm + Node 24. No runtime dependencies beyond the above.

### 7.2 Directory plan
```
entrypoints/newtab/{index.html, main.tsx}
src/
  app/            App.tsx, Providers (settings/locale/theme), PageControls, ErrorBoundary
  components/ui/  Button, IconButton, Dialog, ConfirmDialog, Switch, Field, Select, NumberStepper? (keep minimal)
  features/
    appearance/   theme.ts, palettes.ts, ThemeProvider.tsx, WallpaperLayer.tsx, WallpaperPicker.tsx, UploadWallpaper.tsx, wallpaper-store.ts, scenes/*.tsx (5 scenes)
    layout/       grid-engine.ts (pure), layout-defaults.ts, layout-store.ts, BentoGrid.tsx, EditOverlay.tsx, useGridEdit.ts, widget-registry.tsx
    search/       SearchBar.tsx, EngineMenu.tsx, resolve-query.ts, engines.ts
    clock/        ClockCard.tsx, ClockDialog.tsx, clock-logic.ts
    calendar/     CalendarCard.tsx, gregorian.ts, jalali.ts, calendar-logic.ts
    weather/      WeatherCard.tsx, WeatherDialog.tsx, weather-api.ts, wmo.ts, weather-store.ts, WeatherArt.tsx
    links/        LinksCard.tsx, LinksDialog.tsx, bookmarks.ts, favicon.ts, link-utils.ts
    reading/      ReadingCard.tsx, FeedsDialog.tsx, rss-parser.ts, feeds-api.ts, feeds-store.ts
    markets/      MarketsCard.tsx, MarketsDialog.tsx, frankfurter.ts, markets-store.ts, Sparkline.tsx
    companion/    CompanionCard.tsx, CompanionDialog.tsx, CatArt.tsx, MoodFaces.tsx, companion-logic.ts
    settings/     SettingsDialog.tsx, GeneralPanel.tsx, AppearancePanel.tsx, WidgetsPanel.tsx, PrivacyPanel.tsx, DataPanel.tsx
    backup/       export-backup.ts, import-backup.ts, backup-schema.ts
  lib/
    storage.ts    typed versioned slices over chrome.storage.local (+ preview fallback, onChanged, keys)
    idb.ts        tiny IndexedDB helper for custom wallpaper
    online.ts     fetchWithTimeout + typed NetworkError (only entry point for non-favicon fetches)
    time.ts       zonedParts(date, tz), effectiveTimeZone(settings), dateKey, timezone list/labels
    i18n/         index.tsx, locales.ts, messages.en.ts, messages.fa.ts, format.ts
    hooks/        useStorageSlice, useContainer? (small set)
    url.ts        safe HTTP URL normalization, host, uid
  styles/         fonts.css, theme.css (tokens, palettes, scene tokens), app.css (grain, scrollbars, focus, helpers)
  assets/fonts/   woff2 files + OFL license files
  test/           vitest setup + fixtures (rss xml, frankfurter json, weather json)
tests/            e2e smoke + screenshots (Playwright)
design/boards/    approved reference boards
docs/design.md    this document, docs/screenshots later
wxt.config.ts, tsconfig.json, biome.json, package.json, README.md
```
- No background entrypoint. Extension APIs are wrapped in small modules with fallbacks so the UI can run as a normal web page in tests/preview (`?preview=1` may seed demo data + mock network; never active in the extension).
- WXT alias `@` → `src`.

### 7.3 State and storage slices
Keys (prefix `raha.`, each JSON object carries `version: 1`):
- `raha.settings` — settings below
- `raha.layout` — `{ order: string[]; widgets: Record<WidgetId, { x: number; y: number; w: number; h: number; visible: boolean }> }` (order kept for stacking/tie-breaks and mobile fallback; positions are authoritative on desktop)
- `raha.links` — `{ items: Shortcut[] }` (manual only; bookmarks live in Chrome)
- `raha.feeds` — `{ items: Feed[] }`
- `raha.companion` — `{ adoptedAt, moodHistory, pets, lastPettedAt? }`
- Caches: `raha.cache.weather`, `raha.cache.markets`, `raha.cache.feeds`, `raha.cache.currencies`
- Wallpaper blob: IndexedDB `raha` → store `wallpapers` → key `custom` (`{ blob, width, height }`); settings `appearance.wallpaperId: 'ambient' | 'dusk' | 'golestan' | 'dawn' | 'minimal' | 'custom'`
- Small UI-only prefs in `raha.ui` if needed (last export time, calendar view; never backed up).

```ts
type ThemeMode = 'auto' | 'light' | 'dark'
type PaletteId = 'lapis' | 'dusk' | 'golestan' | 'porcelain'
type SceneId = 'ambient' | 'dusk' | 'golestan' | 'dawn' | 'minimal'
type Language = 'auto' | 'en' | 'fa'
type Dim = 'soft' | 'medium' | 'deep'
type SearchEngineId = 'duckduckgo' | 'google' | 'brave' | 'startpage' | 'ecosia' | 'bing' | 'wikipedia' | 'custom'
type CalendarPrimary = 'auto' | 'gregorian' | 'jalali'
type WidgetId = 'clock' | 'weather' | 'calendar' | 'links' | 'reading' | 'markets' | 'companion'

interface Settings {
  version: 1
  language: Language
  userName: string
  calendarPrimary: CalendarPrimary
  clock: { timezone: 'local' | string; use24h: boolean; showSeconds: boolean; showGreeting: boolean }
  search: { engine: SearchEngineId; customTemplate: string }
  appearance: { theme: ThemeMode; palette: PaletteId; wallpaperId: SceneId | 'custom'; dim: Dim; pattern: boolean }
  weather: { enabled: boolean; city: City | null; units: 'metric' | 'imperial' }
  markets: { enabled: boolean; base: string; quotes: string[] }
  reading: { maxItems: number }
  companion: { name: string }
  links: { showBookmarks: boolean }
}
interface City { name: string; admin1?: string; country: string; countryCode?: string; latitude: number; longitude: number; timezone: string }
interface Shortcut { id: string; title: string; url: string }
interface Feed { id: string; url: string; origin: string; title?: string; addedAt: string }
```
- `lib/storage.ts`: `readSlice<T>(key, normalize, fallback)`, `writeSlice(key, value)`, `useStorageSlice(key, normalize, fallback)` (loads once, subscribes to `chrome.storage.onChanged` for cross-tab sync, write-through setter). Every read and every import passes through a `normalize*` function (coerces/clamps/drops invalid data, falls back per field; tested).
- Preview fallback when `chrome.storage` is absent: localStorage-backed store with the same interface.

### 7.4 Widget registry and grid engine
- `widget-registry.tsx`: `WidgetId → { id, icon, titleKey, descriptionKey, defaultRect, minSize, maxSize, render }`. Defaults in `layout-defaults.ts` (the §4.5 table); `normalizeLayout` guarantees every widget has a valid rect (size clamped, inside grid, no overlaps — overlaps re-resolved by the engine or fall back to default), visibility set, no unknown ids.
- `grid-engine.ts` (pure, fully tested):
  - types `Rect {x,y,w,h}`, `LayoutState`; constants `COLS = 12`, `MAX_ROWS = 24`, `UNIT = 64`, `GAP = 14`.
  - `rectsOverlap(a,b)`, `bottom(rect)`, `isValidRect(id, rect)`, `clampCandidate(id, rect)`.
  - `resolveLayout(state, activeId, candidate) → { ok: true, widgets } | { ok: false, reason }`: push-down algorithm from §5.4.
  - `moveWidget`, `resizeWidget` (return resolved state or failure), `findSpot(state, id, rect)`, `toggleVisibility`, `resetLayout`, `normalizeLayout`.
  - `fitToViewport(containerWidth)`: columns/gaps stay 12; column width = `(containerWidth − 11*GAP) / 12`.
- `BentoGrid.tsx`: computes resolved layout (committed state while idle, preview state while dragging/resizing), renders sortable-free explicit-position grid; wrapper `<div role="group" style={{ gridColumn, gridRow }}>`; passes `isEditing`, callbacks. On `<900px` switches to stacked CSS.
- `useGridEdit.ts`: pointer drag/resize state machine (`idle → dragging | resizing → idle`), pointer capture, snap math, keyboard handler, hide/Escape, live preview via `resolveLayout`, commit/revert, setting `data-dragging` cursor.
- During edit mode, widget content is inert visually (`pointer-events:none`, `user-select:none`) but no interactive controls are meant to be used then; helper strip + Done button are outside the grid.

### 7.5 Theme, palettes, wallpapers, time
- `ThemeProvider` resolves `theme` (`auto` via `matchMedia('(prefers-color-scheme: light)')` + listener) and sets `data-theme="dark|light"`, `data-palette="<id>"`, `data-pattern="on|off"` on `<html>`; also updates `<meta name="theme-color">`. Palette/scene colors live in CSS (`styles/theme.css` as `[data-theme][data-palette]` blocks); TS only holds palette metadata (id, label keys, accent sample hex for swatches) and scene metadata (id, label keys, pattern support).
- `WallpaperLayer` renders the active scene component (each uses `--wp-*` tokens: gradients, SVG paths, girih pattern) plus veil, vignette and grain; custom wallpaper uses object URL + veil.
- `scenes/`: `AmbientScene`, `DuskScene`, `GolestanScene`, `DawnScene`, `MinimalScene`; each pure presentational SVG/CSS, `aria-hidden`, responsive via `preserveAspectRatio="xMidYMid slice"`; thumbnails reuse the same components inside small scaled wrappers.
- `features/appearance/upload.ts`: validate file, `createImageBitmap`, canvas resize (long edge ≤ 2560), `canvas.toBlob('image/webp', 0.86)` with JPEG fallback, store in IndexedDB, update settings, revoke old object URL.
- `lib/time.ts`: `getEffectiveTimeZone(settings)`, `zonedParts(date, tz)` → `{ year, month, day, hour, minute, second, weekday, dateKey }`, `formatZonedTime(...)`, `dateKeyToLocalDate` helpers, `daysBetween(dateKeyA, dateKeyB)`, `addDaysToKey`, timezone label/offset formatting (`GMT+3:30`), `listTimeZones()` sorted with offsets. All pure given `now` and `tz`; tested across DST boundaries and cross-midnight cases (e.g. `America/New_York`, `Asia/Tehran`, `Pacific/Kiritimati`).

### 7.6 i18n and formatting
- `messages.en.ts` defines the key shape; `messages.fa.ts` must satisfy it. `t(key, vars?)` with dot paths and `{var}` interpolation. `useI18n()` returns `{ lang, dir, isFa, t, n, fmt }`. `resolveLanguage(setting)` + effect setting `<html lang dir>`.
- Tests: key parity, no empty strings, placeholder parity, and no Persian literals outside i18n catalogs (scan). Locale registry allows adding catalogs later.
- Date/number helpers: `formatNumber`, `formatPercent`, digit localization (`toLocaleDigits`), relative time via `Intl.RelativeTimeFormat`; components wrap numeric runs in `<bdi>`/`dir="ltr"` where they sit inside RTL text.

### 7.7 Online services (pure core + thin UI)
- `lib/online.ts`: `fetchWithTimeout(url, { timeoutMs = 12000, signal })` → `fetch(url, { credentials: 'omit', cache: 'no-store', redirect: 'follow', signal })`; typed `NetworkError` mapped to localized message keys at UI; `readJson`/`readText` helpers.
- **weather-api.ts**: `searchCities(query, signal)` → `City[]` (geocoding URL with `count=6&language=en&format=json`; normalizes fields + `timezone`); `buildForecastUrl(city, units)`; `parseForecast(json)`; `wmoToCondition(code)`; cache helpers.
- **frankfurter.ts**: `buildSeriesUrl(base, quotes, today)`, `parseSeries(json, quotes)`, `parseCurrencies(json)`, `computeChange(latest, prev)`; fixtures covering weekend/holiday gaps, single data point, missing quote, zero/invalid values.
- **rss-parser.ts**: `parseFeed(xmlText)` → `{ title?, items }`, `stripHtml`, `resolveItemLink`, `safeIsoDate`; fixtures for RSS 2.0, Atom, RDF, CDATA, malformed XML, javascript: links.
- **links/favicon.ts**: `faviconUrl(url)`, `letterTile(url)` (initial + stable tint).
- **companion-logic.ts**: `dayNumber`, `lastSevenDays`, `pruneMoodHistory`, `bubbleLine(timeOfDay, todayMood)`, `moodLabelKey`.
- Cache freshness helpers pure (`isFresh(fetchedAt, now, ttl)`), shared in `lib/cache.ts` if reused.

### 7.8 Backup
- `export-backup.ts`: read slices + custom wallpaper Blob (FileReader → base64) → object per §6.3 → pretty JSON download (`raha-backup-YYYY-MM-DD.json`), store last export time in `raha.ui`.
- `import-backup.ts` + `backup-schema.ts`: size guard, `JSON.parse` try/catch, strict validation + normalization (bounded strings/arrays, enums, URL schemes, rect bounds/no-overlap sanitized, base64 mime/size, IANA timezone validity via `Intl.DateTimeFormat` try/catch, currency codes uppercase 3 letters); return `{ ok, data, summary }` or `{ ok:false, errors }`. Confirmation dialog lists counts; on confirm write all slices + wallpaper blob, then reload state.
- `resetEverything()`: remove all `raha.*` storage keys, clear IndexedDB database, reset in-memory stores to defaults.

## 8. Build plan

Each milestone ends with `pnpm typecheck && pnpm lint && pnpm test && pnpm build` green and a visual check.

1. **M0 — Scaffold & foundation**
   - git init, `.gitignore`, pnpm project; install WXT + React + TS + Tailwind 4 + lucide-react + jalaali-js; dev deps Biome, Vitest, Playwright (Chromium install attempted; use if available).
   - `wxt.config.ts` manifest (permissions exactly per §6.1), tsconfig, biome config, scripts; copy fonts + OFL licenses into `src/assets/fonts`; base `theme.css` with dark/light structural tokens, 4 palette blocks, scene tokens; minimal newtab rendering a wallpaper + shell; verify `wxt build` output and generated manifest; commit checkpoints (git) as work progresses.
2. **M1 — Design system, appearance, layout core**
   - i18n catalogues (en/fa) + locale provider + formatting/time helpers; ThemeProvider + appearance settings store; 5 wallpaper scenes + WallpaperLayer + custom upload (IndexedDB) + AppearancePanel with live preview; UI primitives (Dialog, ConfirmDialog, Button, IconButton, Switch, Select, Field).
   - Grid engine + tests; default layout; BentoGrid; edit mode (drag/resize/hide/keyboard, live preview, helper strip, Done); WidgetsPanel; top-level page controls; storage slices + normalizers.
3. **M2 — Local widgets**
   - Search bar (engines, bangs, resolution, shortcuts); ClockCard + ClockDialog (timezone search, 24h, seconds, greeting); CalendarCard (Gregorian + Jalali grids, dual labels, selection, today via effective timezone); LinksCard + LinksDialog + favicon fallback + optional bookmarks; CompanionCard + CompanionDialog + CatArt + MoodFaces + logic.
   - RTL + responsive passes for these; container-query sizing for 3–12 col widths.
4. **M3 — Online data widgets (opt-in)**
   - online helper; Weather (off state, city dialog + geocoding, units, sync timezone option, forecast, cache, states); Markets (off state, dialog, Frankfurter series + currencies, sparkline, cache, states); Reading (empty state, feed manager, permission request/removal, parser, fetch/cache, states). PrivacyPanel wiring + cache clearing.
   - Permission/fetch flows verified in real extension context (Playwright) plus preview mode for UI.
5. **M4 — Settings depth, backup, polish**
   - GeneralPanel, AppearancePanel final, WidgetsPanel, PrivacyPanel final copy (en/fa), DataPanel with export/import/reset + validation + confirmation dialogs; backup/schema tests.
   - All empty/loading/stale/error states; a11y pass (dialog semantics, keyboard grid, aria labels, reduced motion); container-query edge sizes (min/max rects); Persian copy review; consistent formatting.
6. **M5 — Verification & handoff**
   - Unit tests complete (engine, calendar/Jalali, timezones, search, RSS, Frankfurter, weather maps, normalizers, backup schema, i18n parity, palette contrast, manifest invariants).
   - Playwright: load built extension (Chromium persistent context; fallback `?preview=1` if headless extension loading unavailable), fresh-load zero-fetch assertion, language switch LTR/RTL, theme/palette switch, drag/resize/hide persist after reload, weather/markets/feed flows (mocked routes or real calls), export/import round-trip; screenshots at 1440×900 and 1280×800 for both themes and languages (at least: Lapis Brass dark, Porcelain Ink light, Dusk dark, Golestan light; edit mode; dialogs; empty/error states).
   - README: what it is, load-unpacked steps, features, privacy/network table, customization, timezone/city, scripts, project structure, verification notes; final report with proved vs needs-eyeball checklist.

## 9. Verification plan
- **Static:** `tsc --noEmit`, Biome lint/format, build. Inspect generated manifest (permissions exactly `storage`, `favicon`; `optional_permissions: ["bookmarks"]`; `optional_host_permissions: ["https://*/*"]`; newtab override). Scan bundle for unexpected remote URLs (`https?://`), analytics SDKs, eval.
- **Unit (Vitest):** grid engine (overlap, push-down cascades, resize, bounds/reject, hidden show/findSpot, normalize, keyboard moves); calendar/Jalali (leap years, month lengths, week starts, dual labels); timezones (DST, cross-midnight date keys, effective timezone, offset labels); search resolution & engines/bangs; RSS parser (RSS2/Atom/RDF/malformed/CDATA/unsafe links); Frankfurter series (gaps, change math, sparkline, malformed); weather WMO map + forecast parse + URLs; storage normalizers + backup schema validation/summary; i18n key/placeholder parity + no stray Persian strings; palette contrast pairs; manifest invariant.
- **E2E (Playwright/Chromium):** fresh load has no console errors and zero `fetch` calls; web search URL resolution (stub navigation); theme/palette/wallpaper switch updates `data-*` + screenshots; language switch flips `dir/lang`; timezone change updates clock/calendar today; edit mode drag moves a widget and pushes a colliding one, resize enforces min/max, hide persists, reload retains layout; export download JSON shape, import invalid file rejected, valid round-trip restores state; weather/markets enable flows call only expected URLs (route interception for deterministic tests + one real API smoke check if network allows); feed add asks permission (real extension check) / preview mock.
- **Network checks:** fresh default page issues no requests to third-party APIs; enabling weather calls only Open-Meteo; enabling markets only Frankfurter; adding a feed requests that origin and fetches only that URL; no request occurs while a feature is off or at rest.
- **Visual checklist:** 1440×900 and 1280×800; dark + light; all 4 palettes; scenes (ambient, dusk, golestan, dawn, minimal) + custom upload; English LTR + Persian RTL; edit mode ghost/preview/resize/hide; calendar 5- and 6-row months in both calendars; clock 12h/24h + seconds + Persian digits; weather off/setup/active/error/stale; markets off/active/error; reading empty/active/stale/error; quick links editor + bookmarks state; feed manager; settings tabs × languages; companion with/without mood + hearts; small/large widget rects (min/max) for overflow/scroll behavior.
- **Only the user can verify:** loading unpacked in their own Chrome profile, real new-tab behavior, permission prompt wording, native favicon caching, readability on their display. README + final message will list exact steps.

## 10. Calls made by the builder

Defaults chosen; flag any you want changed before or during the build:
1. **Themes**: Auto (follow OS) is the default; both light and dark are first-class and use the same palette accent. Light cards are milky glass over dawn-toned scenes, not board B's newspaper layout.
2. **Palettes**: four built-in — Lapis & Brass (default), Dusk Glass, Golestan, Porcelain Ink. No free-form hex picker in v1; the palette layer makes adding one later cheap. Accent fills stay the same across light/dark; text-safe accent tones and scene colors are per-theme.
3. **Wallpapers**: five scenes driven by palette+theme tokens (Lapis Night/ambient, Dusk Glass, Golestan, Saffron Dawn, Minimal) + one custom upload slot. The girih pattern is a toggle only where the scene supports it.
4. **Grid**: 12 columns, 64px row unit, 14px gap, 24-row cap, push-down collision without compaction, no automatic compaction after moving away; layout editing from 900px wide (stacked below that). Default layout and min/max sizes as in §4.5.
5. **Clock**: local timezone by default, any IANA timezone selectable; the effective timezone drives clock, calendar “today” and companion day keys. Weather's own city timezone is used only for weather's daily data unless the person ticks “Also set the clock to this city's time zone”.
6. **Weather**: single saved city + °C/°F; city typed/searched, never geolocation. **Markets**: ECB fiat reference rates via Frankfurter, base + up to 4 quote currencies; Toman/IRR, gold and crypto left out of v1 (no trustworthy keyless source) — say if you'd prefer a manual-rate watchlist instead. **RSS**: no default feeds, starter suggestions only, per-feed origin permission.
7. **Pet + mood remain one `companion` card** as in the boards; default name Mochi / موچی, editable.
8. **Search** defaults to DuckDuckGo; engines/bangs per §5.2; no remote suggestions.
9. **Default shortcuts**: Gmail, GitHub, YouTube, Wikipedia, DuckDuckGo (editable; no bookmarks read until opted in).
10. **Backup** includes the custom wallpaper (base64) and excludes caches; import replaces all Raha data after confirmation.
11. **No background service worker**: feeds/weather/markets refresh only while a new-tab page is open and stale.
12. **Manifest/network**: weather and markets rely on CORS-enabled APIs with no host permission; if the real extension rejects that, only those exact API origins become optional host permissions requested when enabling the feature.

## 11. Implementation notes (post-build)

Status: implemented and verified against Revision 2. Automated checks: 138 unit tests and 15 Playwright tests (see `docs/TESTING.md` for the exact coverage).

Small deltas made while building:

- `Settings` gained `links: { showBookmarks: boolean }` so the bookmark-permission toggle can persist; it defaults to `false` and is included in backups.
- The page button is labelled “Layout”; edit overlays (Move chip, hide button, resize handle) float on the card edges so they never cover widget content.
- Default pet names live in the message catalogs (`companion.defaultName`); settings normalization picks the language-appropriate default on first run.
- Import validation requires all five data slices (settings, layout, links, feeds, companion) to be present and structurally valid; individual fields are then normalized. Backup wallpaper mime types are restricted to WebP, JPEG and PNG.
- Reading caches up to 30 items per feed; the card shows `reading.maxItems` (default 6). Markets derives the 14-day sparkline and daily change from Frankfurter’s date-range series.
- Weather and markets were verified against the live APIs from the loaded extension origin without host permissions (CORS `*`), so no optional host permission is needed for them.
- Added the opt-in **Network** widget (IP + latency from `api.ipmyp.ir`, 5-minute cache, optional host permission for that origin because the endpoint has no CORS headers) as an eighth widget.
- Default layout keeps 10 rows: calendar moved/shrunk to 4×5 and reading to 4×6 in three 4-column stacks so Network at 4×2 fits at 1440×900 without scrolling; existing saved layouts normalize by adding Network and may reset layout to adopt it.
- Quick links wraps into two or three balanced rows (default five links as 3+2) instead of a single row; Persian bookmark wording consistently uses **بوک‌مارک**.
- Grid pointer drag and resize math now mirrors for RTL (`layout/pointer-math.ts`), with unit and Playwright coverage.
- Companion gained a cat/dog/cockatiel switch (`DogArt`, `CockatielArt`, `settings.companion.kind`), eight randomized click replies with a no-immediate-repeat guard, hearts only after a click, and a responsive layout that scales the pet fluidly, centers wide cards and switches to a vertical stack for narrow-tall boxes.
- Weekend days are configurable in Settings › General (`settings.weekendDays`); calendar weekday headers and day cells with `data-weekend` use accent colours.
- Markets gained a source switch: **Iran market** (default) reads `https://nerkh.jahankhahan.shop/data/live.json` in Toman with up to four selected assets from 28 supported currencies/gold/coins/crypto and a 10-minute cache (requires optional host permission for that origin because it has no CORS headers); **Global (ECB)** keeps Frankfurter series/sparklines/currencies. This supersedes the v1 exclusion of Toman/gold/crypto in §3/§5.
- Added four vivid palettes — **Sakura**, **Emerald**, **Ultraviolet** and **Crimson** — with dark/light token sets and contrast-checked accent pairs, bringing the built-in palette count to eight (supersedes the four-palette scope in §4.3).
