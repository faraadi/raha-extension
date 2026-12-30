# Design system: Calm editorial (current) / Ruznameh archive

## Revision 4 · Calm editorial redesign (2026-12-30) — current

Raha's current visual language is a quiet editorial notebook, implemented as a `calm.css` layer over the earlier Ruznameh tokens and components. It supersedes the Ruznameh appearance descriptions in §0, §2–§6, §8 and §9 wherever they conflict; functional, accessibility, permission, data and layout rules remain unchanged.

- **Canvas and surfaces:** flat warm paper canvas (`--calm-surface` light `#fbfaf7`, dark `#171a20`) tinted by the active palette or custom accent, with a subtle drafting dot grid (scene-specific rule/dot variants for Dusk, Golestan, Dawn; flat for Minimal). Cards are flat matte neutral surfaces with 1 px hairline borders, uniform 16 px radii, no plate colour blocking, no leaf corners and no card shadows. Dialogs and floating menus keep `--shadow-pop`/`--calm-shadow-float`; main-page controls and search are solid flat surfaces without backdrop blur.
- **Editorial typography:** the Orbit/Manrope/Vazirmatn UI stays small and functional; display serif Instrument Serif (and Lalezar/Vazirmatn fallback) is reserved for masthead wordmark, clock, temperature, calendar month title, reading headlines, companion name, network/stat values and empty-state titles. Persian clock/temperature/timer numerals use Vazirmatn 500 for a calmer large-number look.
- **Top bar:** transparent Orbit mark + serif "Raha" wordmark + tagline, flat rounded search field, flat neutral Focus/Layout/Settings controls; a 1 px hairline separates the top area from the grid. No hard offset shadows, no paper tickets, no hover-all group effect.
- **Brand mark:** **Orbit** (`BrandMark.tsx`, `public/icon/icon.svg`): a warm paper rounded tile with a thin charcoal ring, a background-coloured gap at the upper-right and an amber dot in the gap. Mirrors in RTL. Token-coloured in the UI; fixed `#f6eedb`/`#1c1710`/`#e2a63e` in the extension icon and 16/32/48/128 PNGs.
- **Custom accent colour:** `appearance.customColor` (`#rgb`/`#rrggbb` or `null`) overrides accent and `--wp-*` palette tokens at runtime via `custom-color.ts`; `deriveCustomTokens` mixes toward white/black until `accent-strong` on dark calm surfaces, `accent-ink` on paper/light surfaces, and `accent`/`on-accent` all meet WCAG AA (4.5:1). The Appearance panel offers a native colour picker, hex field with validation and reset-to-palette control.
- **Focus Mode:** uses the same canvas/dot grid, flat neutral 16 px cards, segmented tabs, Orbit header, editorial timer/stat typography, neutral sound cards with tinted SVG art, custom accent support and a matching focus settings dialog. Layout, 44 px mobile targets, RTL and all Focus behaviour are preserved from the Ruznameh implementation.
- **Motion and accessibility:** feedback-only motion (no page entrance animations), focus rings on neutral surfaces, contrast verified for structural tokens/palettes and for custom accent derivations; mobile 390 px layouts have no horizontal overflow.

Tokens live in `theme.css` (`--calm-*`), with `custom-color.ts` producing derived properties. The Ruznameh sections below remain as history for the earlier visual revision.


The earlier revision described below is **Ruznameh**: a modern Persian poster almanac (historical; superseded by Revision 4 above). The new tab reads like a printed broadsheet pasted on a vivid illustrated wall. Warm **paper** sheets carry the calendar, links and markets; deep **ink** plates carry the clock, reading and notes; bright **accent** plates carry weather and network; a tinted paper **wash** carries the companion. Latin display text is set in the editorial serif **Instrument Serif**, Persian display text in **Lalezar**, and UI/body text in **Manrope** and **Vazirmatn**. A paper masthead, paper search ticket and paper control tabs sit on top, with bold flat wallpapers (sun disc, pointed arch, cypress silhouettes, dawn arcs, star lattice) visible around and between the plates.

This supersedes the earlier Lapis Dusk and Sahar Almanac passes. The original boards remain in [`../design/boards/`](../design/boards/) as history. `docs/design.md` Revision 3 records the change.

**Source of truth:** `src/styles/theme.css` for colour and plate tokens, `src/features/appearance/palettes.ts` for palette and scene metadata, `src/features/appearance/scenes.tsx` + `src/styles/wallpaper.css` for wallpapers, `src/features/weather/WeatherArt.tsx` for weather glyphs, `src/features/focus/SoundArt.tsx` + `src/styles/focus.css` for Focus Mode and sound artwork, and the component CSS files listed below. If a value here disagrees with `theme.css`, the CSS wins and this doc should be updated.

## 0. Direction, dials and reasons

**Design Read:** Reading this as a personal new-tab almanac for a bilingual (English/Persian) reader who wants calm focus with a strong printed identity, in a modern Persian poster-almanac style, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

- **ENERGY 2 (confident, not loud):** the colour-blocked plates, editorial serif and illustrated wallpapers make the page say hello immediately, while motion and copy stay quiet.
- **RHYTHM 2 (consistent frame, varied plates):** every widget shares the same leaf-cut folio silhouette, but each owns a different plate colour and internal composition: clock masthead, weather medallion, calendar grid, journal, ledger, network readout, companion portrait.
- **MOTION 1 (feedback only):** hover, press, focus, dialog materialize and user-triggered pet hearts. Nothing moves on new-tab open and nothing loops.

One-line reasons for the major decisions (R-31):

- **Colour blocking (paper, ink, accent, wash):** flat colour plates give each widget a clear role and make the grid read like a composed poster mosaic instead of eight identical cards. Paper and ink are neutral cores; brass/saffron is the single accent; semantic green/red appears only on market changes. Wallpaper scenes add palette-specific illustration colour outside the plates.
- **Theme worlds:** night uses deep ink-plum plates and paper sheets glowing against a saturated poster wall; day uses ultramarine ink plates, warm vellum paper and the same bright wallpapers. Both themes keep high contrast and feel finished, not inverted.
- **Typography:** Instrument Serif brings high-contrast editorial display to the clock, temperatures, headlines, titles and IP readout; Lalezar is the matching bold Persian display voice (and automatically renders Persian display text through the shared `--font-display` stack); Manrope and Vazirmatn handle dense UI and Persian body text. All fonts are bundled locally under OFL, with no remote requests.
- **Leaf corners:** the asymmetric folio corner (large at inline-start-start and inline-end-end, small at the other two) is the repeated shape motif, borrowed from the pointed corner of a Persian arch and mirrored automatically in RTL. Cards use a bolder 30 px / 5 px ratio so the silhouette reads clearly around solid colour plates.
- **Masthead and paper tickets:** a localized wordmark and tagline on a paper ticket, a paper search ticket with a hard offset accent shadow, and paper control tabs establish the almanac/newspaper identity at the top of the page and stay legible over any wallpaper.
- **Brand mark (historical Daily Folio; now Orbit):** see Revision 4 above for the current Orbit mark. Daily Folio was a warm-paper leaf-cut tile holding a smaller ink page and accent sun seal.
- **No glass, no blur:** frosted panels over gradients became a generic AI-dashboard default and flattened hierarchy. Plates are opaque and matte; only dialogs and menus use a soft elevation shadow. The hard offset shadows on the masthead, search and control hover are a print-registration device, not elevation.
- **Restrained accent:** the accent lives in interactive intent (primary button, active tab, selected/today cell, active mood), the weather/network plates, and the clock's sun-and-ripple ornament. Paper and ink carry everything else, so the accent still signals action.
- **Poster wallpapers:** flat layered sun disc, arch, cypress, ridges, dawn arcs and star lattice are drawn from the product's Persian setting. They stay visible in the page margins, top band and 14 px grid gaps, so the page has a recognisable world even though cards cover most of it.
- **Custom weather glyphs:** filled and heavy-stroke SVG art replaces thin generic outline icons on the accent plate, matching the poster weight; Lucide remains for small functional controls where a clear glyph is faster than a label.
- **Bento dashboard:** the free-form 12-column grid is the product's core structure (the reader arranges their own widgets), not a landing-page template. Plates vary colour and internal rhythm while sharing one silhouette and type system.
- **Motion:** motion answers a user action only, keeping new-tab opening instant and calm; durations are 120-200 ms on `cubic-bezier(0.2, 0, 0, 1)`, switches use a short spring, and reduced-motion is supported.

## 1. CSS architecture

`src/styles/index.css` is imported once from `main.tsx`:

```css
@import "tailwindcss";
@import "./fonts.css";
@import "./theme.css";
@import "./base.css";
@import "./wallpaper.css";
@import "./layout.css";
@import "./widgets.css";
@import "./dialogs.css";
@import "./focus.css";
```

| File | Owns |
| --- | --- |
| `fonts.css` | `@font-face` declarations for bundled woff2 files in `src/assets/fonts/` (OFL licenses alongside): Instrument Serif latin 400 (display serif), Fraunces latin variable 100-900, Lora latin variable 400-700, Manrope latin variable 200-800, DM Sans latin variable 100-1000, Vazirmatn arabic + latin variable 100-900, Rubik arabic + latin variable 300-900, Lalezar arabic 400 (Persian display). |
| `theme.css` | All colour, surface, plate, paper, shadow and wallpaper-scene tokens for `[data-theme]` × `[data-palette]`; sets `color-scheme`. No selectors other than `:root[...]` token blocks. |
| `base.css` | Base reset, font stacks and `--font-display` / `--font-ui` / easing variables, focus ring, utilities, buttons (`.btn`, `.icon-btn`, `.chip`), forms, `.switch`, `.segmented`, native `.dialog` + panel/head/body/foot/sections, `.form-grid`/`.form-stack`, keyframes, mobile 44 px tap targets, reduced-motion/contrast blocks. |
| `wallpaper.css` | `.wallpaper-layer`, `.wp-scene` per scene, artwork SVG positioning, `.wp-pattern`, `.wp-custom`, `.wp-veil` (by `data-dim`), `.wp-vignette`, `.wp-grain`, `.wp-thumb` thumbnails. |
| `layout.css` | `.page`, `.page-inner`, masthead/top grid (`.top-area`, `.masthead`, `.page-controls`/`.top-ctrl`), paper search ticket (`.search-*`, `.engine-*`, `.bang-*`, `.custom-engine`), edit helper, `.bento-wrap`/`.bento-grid` variables and grid, `.widget-shell` container, `.grid-guide`, edit overlays, `.glass-card` base (legacy class name for the paper folio surface), `.widget-card`, crash screen. |
| `widgets.css` | Shared widget internals, the plate system (ink, accent, paper, wash overrides scoped to card children), all widget-specific styles + container queries + mobile controls. |
| `dialogs.css` | Dialog content styles (time zone list, city list, link edit rows, quote rows, feed rows), settings layout/nav/tabs/panels, palette/scene cards, widget toggles, privacy table, import errors. |
| `focus.css` | Focus Mode overlay shell, token-driven poster backdrop, paper tickets/header/tablist, Focus/Sounds/Stats plate layouts, circular dial, task picker, sound dock/mixer, sound cards and SVG art token palettes, mix cards/save form, stats cards/weekly chart, notes focus badge, Focus settings dialog spacing and mobile 44 px / single-column rules. |

Tailwind v4 is used mainly as reset/preflight; nearly all styling is hand-written semantic CSS. There is no `tailwind.config`, no CSS-in-JS and no inline theme colours in JSX except palette preview swatches and generated wallpaper/pet SVG illustration colours.

## 2. Tokens

### 2.1 Structural theme tokens (`:root[data-theme="dark"]` / `light`)

`:root, :root[data-theme="dark"]` defines the night set; `:root[data-theme="light"]` overrides for day. `ThemeProvider` sets `data-theme` to the resolved value (`auto` → `prefers-color-scheme`); before JS, the `:root` default renders dark.

| Group | Tokens | Night (dark) | Day (light) |
| --- | --- | --- | --- |
| Text | `--text` / `--text-muted` / `--text-faint` | `#fbf2e0` / `#cec4e4` / `#aaa0c2` | `#1c1710` / `#5b5040` / `#736651` |
| Theme surfaces | `--surface-solid` / `--surface-raised` | `#171233` / `#221b47` | `#f8f1e0` / `#fffaf0` |
| Translucent controls | `--surface-input` / `--surface-chip` | `rgba(251,242,224,.07)` / `.07` | `rgba(28,23,16,.055)` / `rgba(255,255,255,.55)` |
| Hairlines | `--line` (derived), `--line-soft` | `rgb(accent / .42)`, `rgba(251,242,224,.14)` | `rgb(accent / .52)`, `rgba(28,23,16,.14)` |
| Elevation | `--shadow-pop` | `0 24px 64px rgba(5,3,18,.55)` | `0 24px 60px rgba(40,28,10,.22)` |
| Semantics | `--positive`, `--negative`, `--positive-bg`, `--negative-bg`, `--danger*`, `--heart` | `#7de0b9`, `#ff9f8e`, heart `#ff8f82` | `#0d6b52`, `#a63325`, heart `#d9503f` |
| Focus and scrims | `--focus-ring`, `--dialog-backdrop`, `--tab-active-bg`, `--edit-chip-bg` | cream ring, `rgba(8,6,24,.72)` scrim, `#1b1638` chip | ink ring, `rgba(28,23,16,.44)` scrim, `#fff9ea` chip |
| Overlays | `--veil-soft/medium/deep`, `--vignette`, `--grain-opacity` | `rgba(8,6,26,.16/.30/.46)`, grain `.12` | `rgba(246,238,219,.12/.24/.38)`, grain `.08` |
| Scene opacity | `--pattern-opacity` | `.36` | `.28` |
| Fallback | `--bg-fallback` | `#120e2b` | `#d8c9ab` |

### 2.2 Plate and paper tokens

Every structural block carries the same shared paper palette and its own ink-plate palette:

| Group | Tokens | Night (dark) | Day (light) |
| --- | --- | --- | --- |
| Paper | `--paper`, `--paper-raised`, `--paper-ink`, `--paper-ink-muted`, `--paper-ink-faint` | `#f6eedb`, `#fff9ea`, `#1c1710`, `#5b5040`, `#736651` | same |
| Paper lines and inputs | `--paper-line` / `--paper-line-soft` / `--paper-input` / `--paper-placeholder` | `rgba(28,23,16,.22)` / `.11` / `.055` / `.5` | same |
| Paper semantics | `--paper-positive`, `--paper-negative`, `--paper-*-bg`, `--paper-positive` / negative | `#0d6b52`, `#a63325`, 12% tints | same |
| Ink plate | `--plate-ink`, `--plate-ink-text`, `--plate-ink-muted`, `--plate-ink-faint` | `#14102f`, `#fff5e1`, `#d3c8e8`, `#b2a7cc` | `#1d2b7c`, `#fff6e4`, `#d6d9fb`, `#bcc2ee` |
| Ink plate lines and inputs | `--plate-ink-line` / `--plate-ink-line-strong` / `--plate-ink-input` | `rgba(255,245,225,.20)` / `.36` / `.085` | `rgba(255,246,228,.24)` / `.42` / `.11` |
| Ink plate semantics | `--plate-ink-positive`, `--plate-ink-negative` (+ bg) | `#7de0b9`, `#ff9f8e` | `#8df0c7`, `#ffb0a1` |

Accent plates use each palette's `--accent` fill with `--on-accent` text. The companion wash is `color-mix(in srgb, var(--accent) 14%, var(--paper))` with paper-ink tokens.

**Plate assignment:**

| Widget | Plate | Scoped tokens |
| --- | --- | --- |
| `clock`, `reading`, `notes` | Ink plate (night `#14102f` / day ultramarine `#1d2b7c`) | ink text, lines, inputs, semantics, focus ring; accent-strong = 58% accent mixed into plate text; placeholder uses `--plate-ink-muted` |
| `weather`, `network` | Accent plate (`--accent` fill, `--on-accent` text) | on-accent text, 32% on-accent lines, 13% on-accent inputs, primary button inverted, focus ring on-accent |
| `calendar`, `links`, `markets` | Paper plate (`--paper`) | paper ink, lines, inputs, semantics, accent-strong = `--accent-ink`, focus ring paper-ink |
| `companion` | Wash plate (`14%` accent in paper) | paper ink, lines, inputs, semantics, accent-strong = `--accent-ink`, muted/faint both paper-ink-muted for contrast on any accent tint |
| Focus Mode timer, active mixer, today stat | Ink plate | ink text/lines/inputs/semantics, accent-strong = 58% accent mixed into ink text, focus ring ink text |
| Focus Mode paper plates (sound dock, library, mixes, week, task stats, goal) | Paper plate | paper ink/lines/inputs/semantics, accent-strong = `--accent-ink`, focus ring paper ink |
| Focus Mode sessions stat | Accent plate (`--accent`) | on-accent text and 32%/13% translucent lines/inputs; progress bar and buttons use accent/paper tokens on the surrounding plates |

To keep dialogs on the theme surface, plate tokens are declared on each card's direct non-dialog children (`.clock-card > :not(dialog)`, etc.) and never on the card element itself; `.glass-card` paints the base paper plate. Dialogs rendered inside cards inherit only the global theme tokens.

### 2.3 Palettes (`[data-palette]`)

Each palette block exists for dark and light in `theme.css`; `PALETTES` in `palettes.ts` holds id, label/description keys and three preview swatches per theme. Every palette adds `--accent-ink` for dark readable accent text on paper (also used by the paper search bar).

| Id | Accent fill | On-accent | Accent-ink (on paper) | Night → day scene world |
| --- | --- | --- | --- | --- |
| `lapis` **Lapis & Brass** (default) | `#e2a63e` | `#1b1204` | `#7c4f0a` | ultramarine night `#101a6b→#0a1040`, turquoise arch, cobalt hills, brass sun → blue-to-saffron dawn `#7fb2e5→#f3c98b` with ultramarine arch and teal hills |
| `dusk` **Dusk Glass** | `#f2a55c` | `#241608` | `#8b4a14` | deep teal `#04222c→#0d5560`, teal ridges, saffron sun → sea-mist-to-warm `#8eddd3→#ffe0a8` |
| `golestan` **Golestan** | `#e4b45e` | `#1d1508` | `#7f5814` | garden green `#0e2b24→#184d3c`, cypress, pomegranate hints → green-to-gold morning `#b8d68b→#f5d78a` |
| `porcelain` **Porcelain Ink** | `#3d63e6` | `#ffffff` | `#1e3eb0` | graphite blue `#0b1026→#1d2c54`, cobalt arch → blue haze `#c9d8f5→#8fa9ef` |
| `sakura` **Sakura** | `#f25c9a` | `#2a0b1a` | `#a11d62` | plum `#2a1038→#6b1d4b`, pink arch → blossom `#ffd1e0→#ffe9c7` |
| `emerald` **Emerald** | `#34d399` | `#04261b` | `#047056` | jade night `#04231e→#0d4d40`, mint arch → mint-to-sand `#a8e6d0→#f3e6a8` |
| `violet` **Ultraviolet** | `#7c3aed` | `#ffffff` | `#5b21b6` | indigo `#120a3a→#3e1e9e`, lavender arch → violet-to-blush `#c4b5fd→#ffd1e8` |
| `crimson` **Crimson** | `#e11d48` | `#ffffff` | `#9f1239` | ruby `#2a0710→#7a1029`, coral arch → blush-to-amber `#f7a8b8→#ffd9a8` |

Scene tokens per palette × theme: `--wp-sky-a`, `--wp-sky-b`, `--wp-glow-1`, `--wp-glow-2`, `--wp-far`, `--wp-mid`, `--wp-near`, `--wp-pattern`, `--wp-disc`.

`tests/unit/theme-contrast.test.ts` parses `theme.css` directly inside the current 179 tests: structural text/muted/faint/positive/negative on `--surface-solid`; `paper-ink`/muted/faint/positive/negative on `--paper`; `plate-ink-text`/muted/faint/positive/negative on `--plate-ink`; and per palette `accent`/`on-accent`, `accent-strong`/surface and `accent-ink`/paper must all reach ≥4.5:1. Current worst cases: day `--text-faint` at 4.98:1, paper faint at 4.85:1, palette accent-ink on paper at 5.26:1 (emerald), crimson accent/on-accent at 4.70:1. If you change tokens, keep these passing rather than loosening them.

### 2.4 Wallpaper scenes

All scenes live in `src/features/appearance/scenes.tsx` (pure SVG/CSS, no images, no network) and are styled by `wallpaper.css` with `--wp-*` tokens. They render at any size, including inside `.wp-thumb` settings previews. `WallpaperLayer` stacks scene → veil (`data-dim`) → vignette → grain.

| Id | Name (en / fa keys) | Character | Pattern layer? |
| --- | --- | --- | --- |
| `ambient` (default) | Lapis Night / شب لاجوردی | Poster sky with a large sun disc and ring in the upper end, a wide pointed arch with a second inner arch, layered hills, side cypress silhouettes and small diamonds; optional star lattice | Yes |
| `dusk` | Dusk Glass / شیشهٔ غروب | Low sun disc with ring, three bold ridge/water bands with a pattern-coloured horizon stroke and reflection bars, side cypress | No |
| `golestan` | Golestan / گلستان | Sun disc and ring, bold cypress group, garden hill, a pointed gate with inner arch and sun disc, star lattice over a wider fade | Yes |
| `dawn` | Saffron Dawn / سپیدهٔ زعفرانی | Large rising sun semicircle on the horizon, three dawn arcs, three bold hill bands, side cypress | No |
| `minimal` | Minimal / مینیمال | Flat two-colour sky, large sun disc with ring, one pointed-arch outline, thin horizon line and 36 deterministic star dots | No |

- **Girih pattern (`GirihPattern`)**: inline SVG viewBox 0 0 1440 900, `preserveAspectRatio="xMidYMid slice"`, `<pattern>` 132 px tile (two rotated squares forming an eight-point star, centre diamond, circle, spokes and corner connectors) with 1.5 px stroke `var(--wp-pattern)`, radial fade mask from the top inline-start corner. Unique ids via `useId().replace(/[^a-zA-Z0-9]/g, '')`. CSS sets `opacity: var(--pattern-opacity)` and mirrors horizontally with `scaleX(-1)` when `html[dir="rtl"]`. `pattern` setting is gated by `sceneSupportsPattern(wallpaperId)`.
- **Custom wallpaper** (`wp-custom`): `background-size: cover; background-position: center`, rendered over the theme veil/vignette/grain. Upload pipeline lives in `appearance/upload.ts` (see `ARCHITECTURE.md` §4).
- Scene art uses only `--wp-*` tokens; the only literal colours are the white/grey/black mask stops inside `GirihPattern`. Veil opacities are lighter than before so the poster colours stay visible around the opaque plates.

## 3. Typography

- **Instrument Serif** (latin 400): Latin display serif for clock time, weather temperature, calendar title and day numerals, reading headlines, widget titles, dialog titles, settings section titles, privacy lead, network IP readout, companion name, masthead wordmark and settings wordmark.
- **Lalezar** (arabic 400): Persian display voice. The shared display stack `--font-display: "Instrument Serif", "Lalezar", "Vazirmatn", serif` falls through to Lalezar for Persian glyphs automatically, so Persian clock time, Persian titles, names and wordmarks render in Lalezar. Never used for body copy.
- **Manrope** (latin variable 200-800): Latin UI, labels, buttons, metadata, market tables and Latin numerals where tabular clarity matters.
- **Vazirmatn** (arabic + latin variable 100-900): Persian UI and body text, Persian digits; `html[lang="fa"] body` switches the stack to Vazirmatn first and sets line-height 1.7. Persian `.clock-time` uses Lalezar via the display stack.
- **Optional bundled presets:** Fraunces (latin variable 100-900, expressive display serif), Lora (latin variable 400-700, text serif), DM Sans (latin variable 100-1000, geometric sans) and Rubik (arabic + latin variable 300-900, rounded sans covering Persian glyphs). Lora and Fraunces fall back to Lalezar/Vazirmatn for Persian; DM Sans and Rubik fall back to Vazirmatn.
- All fonts are bundled woff2 files with OFL license texts in `src/assets/fonts/licenses/`: Instrument Serif, Fraunces, Lora, Manrope, DM Sans, Vazirmatn, Rubik, Lalezar. No Google Fonts or remote font requests. Base font size 13 px; body line-height 1.5 (Latin) / 1.7 (Persian).
- Type scale in use: clock `clamp(64px, 27cqw, 136px)` display serif, line-height 0.8 (0.9 in Persian); weather temperature `clamp(64px, 20cqw, 96px)` display serif; calendar title `clamp(25px, 6.5cqw, 33px)`, day numerals `clamp(15px, 4.4cqh, 20px)`; reading lead headline `clamp(24px, 6.5cqw, 30px)`, other stories `clamp(19px, 5cqw, 23px)`; widget titles 21 px display; dialog titles 26 px display; settings section titles 20 px display; privacy lead 24 px display; companion name 28 px display; network IP `clamp(25px, 6.4cqw, 35px)` display; masthead wordmark 30 px (32 px Persian Lalezar); widget empty titles 20 px display; body 11.5-13 px UI; labels 12 px/700 muted; meta 10-11.5 px.
- **Mixed-direction text:** numeric runs, code/currency pairs and URLs use `<bdi className="ltr">` or `dir="ltr"` (clock time, market rates/change, pair codes, URLs). Persian digits come from `toLocaleDigits` / `Intl` formatting, never hardcoded (the i18n test forbids Persian code points outside `lib/i18n`).
- **Typography settings:** Settings › Appearance › Typography offers **Font** (`editorial` default pairing, `manrope`, `vazirmatn`, `instrument`, `lora`, `fraunces`, `dmsans`, `rubik`) and **Text size** (`small` 0.9, `default` 1, `large` 1.1). `ThemeProvider` writes `data-font` and `data-font-size` on `<html>`; `base.css` maps them to `--font-ui`, `--font-display`, `--font-display-weight`, `--font-clock-leading`, `--font-temp-leading` and `--font-scale`. Every `font-size` declaration multiplies its base value by `--font-scale` through `calc()`; preset display weights switch sans presets to 700 and keep the serif/Lalezar pair at 400 (600 for the Persian instrument fallback). Persian body text always uses the selected `--font-ui` stack with Vazirmatn fallback.
- No all-caps tracked labels, no eyebrows, no text baked into images. Missing numeric values render as the en dash `–`, never the em dash. Caption copy stays minimal: labels, actions and errors, with empty/off states reduced to an icon and action button where possible.

## 4. Layout metrics and breakpoints

### Page, masthead and grid

- `.page` min-height 100dvh; `.page-inner` max-width **1408 px**, `margin: 0 auto`, padding `18px clamp(20px, 4vw, 64px) 24px`. At 1440×900 the default 10-row layout plus the masthead strip fits without page scroll.
- `.top-area` is a three-column grid (`auto minmax(0,1fr) auto`, gap 18 px, min-height 54 px, margin-bottom 14 px):
  - **Masthead**: paper ticket with leaf corners 18 px / 4 px, 1.5 px ink border, hard 3 px accent offset shadow. In the current Revision 4 calm design it is a transparent lockup with the Orbit mark (`BrandMark.tsx`, 38 px in the masthead) and serif wordmark; the historical Ruznameh masthead used the Daily Folio mark on a paper ticket.
  - **Search**: paper ticket in the middle column, max-width 680 px, height 54 px, leaf corners 24 px / 8 px, 1.5 px ink border, hard 4 px accent offset shadow (mirrored in RTL), accent-ink focus offset, search icon in accent-ink, input 15 px/500 with paper placeholder, engine chip as a paper raised tag, key hint as a 5 px-radius keycap (hidden ≤560 px).
  - **Page controls**: paper tabs with leaf corners 12 px / 3 px, 1.5 px ink border, 36 px tall, lift with a 2 px accent offset on hover; Done in edit mode is the primary accent button.
- `@media (max-width: 1120px)`: top area becomes two rows (`masthead controls` / `search search`), search loses its max-width. `@media (max-width: 899px)`: stacked layout and 44 px controls; search padding/gap tighten. `@media (max-width: 420px)`: masthead tagline hides, the mark shrinks to 32 px and the wordmark shrinks to 27 px.
- `.bento-grid`: 12 columns `minmax(0,1fr)`, `grid-auto-rows: 64px`, gap 14 px. Row height for `h` rows = `h × 64 + (h − 1) × 14` px. Default layout is three 4-column stacks of 10 rows: clock/links/markets (0-3, 3-6, 6-10), weather/calendar/network (0-3, 3-8, 8-10), reading/companion/notes (0-4, 4-7, 7-10).
- Widget shells carry inline `--h` and grid placement. `.widget-shell` has `container-type: size`, so each widget sizes itself from its card. `.glass-card` fills the shell (`width/height: 100%`), padding `20px 22px`, leaf corners 30 px / 5 px, 1.5 px border, flat matte plate, no blur or shadow.
- `@media (max-width: 899px)`: grid becomes a single-column flex stack in reading order; each shell keeps its explicit height from `--h`; grid guide, edit helper and edit controls hide; interactive controls grow to at least 44 px tap targets (masthead controls, search engine chip, icon buttons, chips, calendar controls, mood faces, inputs, segmented options, dialog rows, switches via a 44 px hit box). No horizontal overflow at 390 px.
- Edit overlays: Move chip and Hide button sit centred on the card's top edge (`top: -11px`, 26 px tall); the resize handle sits on the bottom edge (`bottom: -11px`, 30 × 30). `.widget-shell.is-editing` gets a 2 px dashed paper outline offset 5 px; dragging raises z-index to 20 and shows a solid 3 px accent ring + pop shadow.

### Dialog widths and breakpoints

- `.dialog` is a full-viewport native dialog with a dim scrim, no blur; `.dialog-panel` widths `sm` 430 px, `md` 560 px, `lg` 740 px, `xl` 960 px; max height `min(88dvh, 800px)`; `SettingsDialog` height `min(640px, 84dvh)`. Panel: solid `--surface-solid`, leaf corners 30 px / 6 px, 1.5 px text-tinted border, `--shadow-pop`, 200 ms rise/scale enter. Settings breakpoint ≤720 px turns the sidebar into a horizontal scroller; link edit rows below 640 px use a 3-row grid (preview + fields, actions row below).

### Container queries (per widget, measured on `.widget-shell`)

| Scope | Query | Effect |
| --- | --- | --- |
| Generic empty states | `max-height: 245px` | hides `.empty-icon`, tightens gaps and lowers body/title size so 2-3 row cards fit |
| Clock | `max-height: 190px` | compacts padding, hides top row and sun-ripple ornament, smaller clock/date |
| Clock | `max-width: 290px` | reduces clock/date/timezone size, hides the pencil icon, shrinks greeting |
| Weather | `max-height: 195px` / `162px` | compacts padding/temp/medallion; hides the facts row at 162 px |
| Weather | `max-width: 300px` | smaller meta text/gaps |
| Calendar | `max-height: 410px` / `345px` | compacts padding/footer, smaller title; hides footer |
| Calendar | `max-width: 320px` | reduces padding/title/Today button |
| Calendar | weekend styling | headers and day cells with `data-weekend="true"` use `--accent-strong` (today keeps `--on-accent`) |
| Quick links | `max-height: 240px` | compacts padding/gaps, 42 px tiles, tighter rows and note |
| Quick links | `max-height: 205px` | hides lock note |
| Quick links | `max-width: 330px` | tighter grid gaps, 10 px labels, smaller favicon/letter |
| Network | `max-height: 180px` / `max-width: 300px` | compacts padding/gap/IP; shrinks IP and latency values |
| Reading | `max-height: 330px` | hides snippets, compact rows and smaller lead/other titles |
| Markets | `max-width: 330px` | hides sparkline column (2-column rows) |
| Markets | `max-height: 230px` | compacts padding/rows/footer |
| Companion | `max-width: 360px` | compact row, 25 px mood buttons, smaller bubble/labels/edit button, fluid art capped at 128 px |
| Companion | `max-height: 260px` / `205px` | hides hint/dots and tightens rows; then hides bubble/labels/caption and caps art at 88 px |
| Companion | `max-width: 340px` and `min-height: 280px` | centered vertical layout: fluid pet on top, info underneath, pencil pinned to the head's inline-end |
| Notes | `max-height: 245px` | compact padding/gap, shorter tabs, tighter task rows, hides the task-empty icon |
| Notes | `max-width: 330px` | header wraps (title + tabs), delete button stays 26 px |
| Notes | touch targets | ≤899 px: tabs, task rows, input, add and delete buttons at 44 px |

Rules when editing: use `cqw`/`cqh` only on descendants of `.widget-shell`; never put `container-type` on `.glass-card`; never use `transition: all` on a `cq`-sized element; always check min w×h and wide/tall extremes. Mobile 44 px rules live in media queries at the end of `base.css`, `layout.css`, `widgets.css`, `dialogs.css` and `focus.css`, after container queries.

### Focus Mode layout

- **Shell:** `.focus-shell` is a full-screen flex column, max-width 1340 px, padding `18px clamp(16px,4vw,48px) 40px`, over a fixed `.focus-backdrop` poster scene built from `--wp-*` tokens (sun `--wp-disc`, pattern ring, arch `--wp-far`, layered hills `--wp-far/mid/near`, cypress silhouettes) plus `--veil-soft` and the shared `.wp-grain`. No new raw colours: palette switches paint the whole atmosphere.
- **Header & tabs:** paper ticket back button and settings icon, centered paper Focus brand with `BrandMark` (30 px) and Instrument Serif/Lalezar heading, hard accent offset shadow (mirrored in RTL). Tablist uses paper folio tabs; active tab is flat accent fill with `--on-accent` text and ink offset shadow.
- **Focus view:** two-column grid `minmax(0,1.5fr) minmax(290px,0.85fr)` (single column ≤980 px). Timer plate is an ink plate with phase segmented control, circular 320 viewBox dial (ring 10 px, accent or positive-ink progress, accent sun marker), countdown `clamp(44px,10.5vw,88px)` display serif, cycle dots, 46 px round controls, accent primary button, and task select. Sound dock is a paper plate with now-playing folio chips, master transport, master volume, compact per-sound rows and quick-mix chips plus a full-width Open sound library button.
- **Sounds view:** library/mixes column plus sticky 280–330 px ink active-mixer panel (single column ≤1040 px with the mixer ordered first). Sound cards are paper-raised folio cards with 16:10 SVG poster art, serif name, muted description, heart favorite, folio play button, range volume, mute button and a static “Playing” dot label. Card art gets category palettes via CSS tokens (`--art-bg/ink/accent/soft`): Nature uses `--wp-mid` wash/positive accent, Cozy uses accent wash/accent-ink, Ambient switches to an ink plate with accent, Study uses a `--wp-far` wash.
- **Stats view:** three stat plates (ink today, accent sessions, paper goal with accent progress bar), then paper seven-day bar chart (goal line, today bar in `--accent-ink`, bars in mixed accent-ink) and task-focus paper plate.
- **Breakpoints:** ≤1040 px sounds becomes one column with mixer first; ≤980 px timer becomes one column; ≤900 px stats become 2 columns then 1 at ≤720 px; ≤720 px tightens padding/dial (286 px)/cards (1 column); ≤420 px back button becomes icon-only 44 px and tab labels share the row; ≤330 px compact mixer rows wrap their range. ≤899 px raises all interactive controls to ≥44 px.

## 5. Materials and components

- **Folio cards and plates**: base `.glass-card` (legacy class name, no glass effect) paints paper, leaf corners 30 px / 5 px, 1.5 px border, no blur, no shadow, padding `20px 22px`. Plate overrides live in `widgets.css`: clock/reading/notes ink, weather/network accent, calendar/links/markets paper, companion 14% accent wash. All plate borders are 1.5 px in a tone of that plate. No cards use `backdrop-filter`. Notes & tasks draws its tabs like the shared segmented control (active tab accent fill with `--on-accent` text), textarea/input from the input tokens, checked task boxes accent-filled with a check glyph and completed text struck through in muted ink.
- **Buttons (`.btn`)**: radius 8 px, 1.5 px border, 36 px md / 30 px sm (44 px tap height on mobile), 13/12 px 700 weight. Primary is flat accent with `--on-accent` and a 2 px accent-tinted key edge; ghost is surface-input + line-soft; quiet is transparent muted; danger and dangerGhost are reserved for destructive confirmations. Pressing applies 1 px translate and 0.985 scale. On accent plates primary buttons invert to on-accent fill with accent text. `.icon-btn` is a 32 px rounded-square ghost icon button (29 px in `.widget-actions`), 44 px on mobile.
- **Chips (`.chip`)**: 27 px tall, 6 px radius, 1.5 px line-soft border, surface-chip, 700 weight.
- **Pills/badges:** `.pill-badge` is plain inline greeting metadata (icon + text), not a capsule; `.data-flag` is an inline warning icon in accent-strong for stale/partial states.
- **Inputs:** `.input`/`.select` 38 px tall, 8 px radius, 1.5 px line-soft border, surface-input, focus uses the local focus-ring colour and a 3 px 22% ring. Labels 12 px/700 muted; hints 11.5 px faint; field errors 11.5 px negative. Dialog errors/success use state stripes and tinted boxes.
- **Switch:** 40 × 24 px pill, 17 px thumb, accent fill + `--on-accent` thumb when on; spring thumb slide; RTL mirrors; 44 px hit box on mobile.
- **Segmented:** radius 10 px container with 7 px options; active option is flat accent + on-accent; 44 px tall on mobile.
- **Dialogs and settings:** solid theme surface, 30 px / 6 px leaf corners, 1.5 px text-tinted border, pop shadow, 26 px display title; paper in the day theme, deep ink in the night theme. Sidebar tabs 36 px (44 px mobile) with a functional 4 px accent bar plus background/border change for the active section; display wordmark 40 px; sections separated by hairlines with 20 px display titles; palette cards leaf 16 px / 4 px with leaf-cut swatch bars; scene thumbnails leaf 16 px / 4 px showing the real poster scenes; request table in a leaf-cut hairline container.
- **Masthead, search and controls:** paper tickets with ink borders and hard offset accent shadows (print registration, mirrored in RTL). The search ticket is the only place a hard offset accent shadow doubles as a focus state; controls lift on hover and press down on click.
- **Brand mark (`BrandMark.tsx`):** currently the **Orbit** mark (paper rounded tile, ink ring, background gap circle, accent dot) on a 64 px grid; 38 px in the masthead, 40 px beside the settings wordmark, 34 px in Focus header. It uses live CSS tokens and mirrors horizontally in RTL. The standalone extension icon (`public/icon/icon.svg`) uses the same geometry with fixed default colours (`#f6eedb`, `#1c1710`, `#e2a63e`) because browser icons do not inherit page tokens.
- **Clock ornament:** four concentric SVG circles anchored at the card's inline-end bottom corner, with the smallest filled as a sun disc, in the scoped bright accent at 55% opacity; hidden in short clock cards. It is the single decorative focal accent on the cards.
- **Weather art:** custom bold SVG glyphs (`WeatherArt.tsx`: filled sun disc and rays, crescent moon, chunky cloud, fog, drizzle, rain, snow, thunder) drawn in `currentColor` with 3.4 px strokes inside a neutral-tinted medallion on the accent plate. Lucide remains for functional controls and small icons.
- **Companion:** cat/dog/cockatiel inline art on a raised paper medallion, paper sticker bubble, leaf-cut mood buttons with accent fill for the active mood, and a seven-day strip of vertical ticks. Hearts use `--heart`.
- **Focus Mode pieces:** paper folio tickets for back/settings/tabs/transport and chips; ink timer/mixer/today plates with scoped ink tokens and accent primary/segmented states; paper sound cards with unique 160×100 inline SVG art (`SoundArt`, 26 scenes built from flat token-coloured shapes, no images or gradients), folio play/favorite/mute controls, range inputs using `accent-color: var(--accent)`; mix cards with active accent-ink border and hard offset accent shadow; stat plates with display serif values and accessible progress bars; no glass, blur or glow. Countdown ring and goal bars transition with state; the playing flag is a static dot + text (no looping animation).
- **Scrollbars:** `.scroll-thin` (6 px, token-coloured thumb, transparent track) on lists, dialog bodies, settings content and timezone lists.

## 6. Motion

- **No entrance animation on page load.** Opening a tab feels instant.
- Durations are 120-200 ms on colour, border, background, transform, opacity; 250 ms on veil changes; 900 ms pet hearts; dialogs 200 ms `dialog-in`; search menus `pop-in` 160 ms on `cubic-bezier(0.2, 0, 0, 1)`. Switch thumbs use `cubic-bezier(0.34, 1.35, 0.64, 1)`. `transition-all` is never used on container-query-sized elements.
- Press feedback: buttons translate/scale on `:active`; icon and mood buttons scale; link tiles lift 2 px on hover and compress on press; paper tabs lift with an offset shadow on hover. Feedback only, no decorative loops.
- Pet hearts animate from the pet button with per-heart `--hx/--hy` offsets; the global `prefers-reduced-motion: reduce` block in `base.css` shortens everything to ~0 ms. `prefers-contrast: more` strengthens plate and paper borders. There is no `backdrop-filter` anywhere, so reduced transparency needs no special fallback.
- Grid previews during drag/resize snap live without CSS transitions (see ARCHITECTURE §5).

## 7. RTL and accessibility rules

- Layout uses logical properties almost everywhere (`inset-inline-start/end`, `padding-inline`, `margin-inline-start`, `border-start-start-radius`, `border-end-end-radius`, etc.). Leaf corners mirror automatically. Physical exceptions are deliberate: girih pattern `scaleX(-1)`, brand mark `scaleX(-1)` in RTL, heart origin coordinates, directional chevrons swapped in JS, RTL resize-handle cursor (`nesw-resize`), medallion centering transforms, and the intentional RTL mirror of hard offset shadows on the masthead, search pill and control hover.
- `dir="ltr"`/`.ltr` wraps clock time, URLs, network IPs, numeric quotes, rate/change values, market pair codes and engine/bang shortcuts.
- Focus: `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px }`; each plate and paper surface scopes `--focus-ring` to a high-contrast ink/cream/on-accent colour for that surface. Never remove focus outlines without a replacement.
- Native semantics preserved: `<section>` cards, `<button>` controls, `<a>` links, `<nav>` settings tabs, `<dialog>` modals, `<fieldset>` segmented groups; documented BentoGrid drag surface keeps `role="group"`, `tabIndex`, keyboard and ARIA labels. Masthead and settings brand are a decorative `BrandMark` plus plain text (brand name and tagline), not a fake link.
- Decorative scenes, clock rings, weather glyphs and pet art are `aria-hidden`; standalone icon buttons have `aria-label` + `title`; warnings have `role="img"` + label; dialogs use titles and status/alert roles.
- Touch targets at ≤899 px: at least 44 × 44 px for masthead controls, search engine chip, icon buttons, chips, calendar controls, mood faces, inputs, segmented options, dialog options and switches. Focus Mode adds 44 px minimums for back/settings/tab/transport/chip controls, sound play/favorite/mute buttons, mix mute/remove/delete controls, task/search inputs and primary buttons. Verified at 390 × 844 in English light and Persian dark, 390 px settings and clock dialog, Focus Mode focus/sounds/stats views, and 820 × 1000: no horizontal overflow.
- Keyboard: Search (`/`, `Ctrl/Cmd+K`, Escape clear/blur); edit mode drag/resize/nudge/hide; dialogs close on Escape and restore focus; switches/segmented/mood expose state. Calendar cells are buttons (roving tabindex remains a roadmap item).
- Contrast: `theme-contrast.test.ts` checks structural, paper, ink-plate and palette accent pairs including `accent-ink` on paper; all pass ≥4.5:1. Accent plates use only full on-accent text; companion scopes faint text to paper-ink-muted, which stays ≥5.53:1 on every 14% accent wash.

## 8. Adding visual things

- **New palette:** follow `ARCHITECTURE.md` §11.2; add both theme blocks in `theme.css` with `--accent`, `--accent-rgb`, `--accent-strong`, `--accent-ink`, `--on-accent` and all `--wp-*` scene tokens; metadata + preview in `palettes.ts`; catalog keys; update `DATA-MODEL.md`. Keep accent/on-accent ≥4.5, accent-strong on surface ≥4.5 and accent-ink on paper ≥4.5.
- **New scene:** follow `ARCHITECTURE.md` §11.3; add component + CSS using only `--wp-*` tokens; draw bold flat poster shapes (not blurred orb gradients); add metadata/catalog keys; if it supports the pattern, render `<GirihPattern />` only when `pattern` is true and set `supportsPattern: true`; check both full-screen and `.wp-thumb`.
- **New widget / plate:** choose a plate role (ink, accent, paper, wash) and declare scoped tokens on the card's direct non-dialog children, never on the card/wrapper that contains a `<dialog>`. Prefix classes with the widget name, add container queries near its section, and verify every allowed size in both themes and directions. Use tokens only; no raw hex; no blur; reserve the accent for action/selection/focal ornament.
- **Icons and art:** keep Lucide for functional controls; draw bespoke illustration in `currentColor` or `--wp-*` tokens. No decorative dots without state.
- **Copy:** all UI strings go through `t()`; no em dash in UI copy or new docs; missing values use en dash `–`. No fabricated data.
- **App icon:** `public/icon/icon.svg` is the Orbit mark (paper rounded tile, ink ring, background-colour gap and accent dot) on a 512 px grid with fixed colours (`#f6eedb`, `#1c1710`, `#e2a63e`); render the 16/32/48/128 PNGs with `pnpm icons` (ImageMagick) or Chromium. The masthead, settings and Focus brand use `BrandMark.tsx`, which keeps the same geometry with live CSS tokens and mirrors in RTL. `index.html` points the document favicon at `/icon/32.png`.

## 9. Visual verification

- **Screenshot policy:** `docs/screenshots/` is a curated reference snapshot, not a per-change artifact. Do not regenerate it for routine UI tweaks; use temporary preview captures for visual checks and leave committed screenshots untouched unless the user explicitly asks to refresh them.
- `pnpm screenshots` refreshes the 24 files in `docs/screenshots/` only when explicitly requested (needs the preview server, see `DEVELOPMENT.md`). It seeds demo data and captures first-run light/dark, Lapis dark, Dusk dark, Porcelain light, Golestan dark/light Persian, Sakura dark, Emerald light, Ultraviolet dark Persian, Crimson light, edit mode, five settings tabs, six dialogs and a 1280×800 view. The committed 24 images predate the Notes & tasks widget (refresh is opt-in); the Notes widget was verified with temporary preview captures at 1440×900 and 390×844, light/dark, English/Persian, at min/default/max sizes with zero console/page errors.
- Additional narrow checks: 390×844 first run in English light and Persian dark, 820×1000 tablet, plus settings and clock dialog at 390 px, auditing `document.documentElement.scrollWidth <= innerWidth` and every enabled control at ≥44×44 px. The custom masthead tagline hides below 420 px; Notes tabs, task rows, input, add and delete buttons measure 44 px at 390×844.
- Automated evidence: `pnpm check` (TypeScript, Biome zero diagnostics, 179 Vitest unit tests including paper/plate/accent contrast, production build) and `pnpm e2e` (26 Playwright tests including the unpacked extension, RTL layout drag/resize, notes/tasks persistence and Focus Mode/sound/task/stats/RTL mobile flows). Focus Mode was verified with temporary preview captures at 1440×900 and 390×844 in English light/dark and Persian dark; committed `docs/screenshots/` were left untouched per policy and predate both Notes & tasks and Focus Mode.
- When reviewing, check: 1440×900 and 1280×800; light and dark; English LTR and Persian RTL; all eight palettes (accent plates and wallpapers shift dramatically with each palette); every wallpaper scene and custom upload; edit mode at minimum sizes; 6-week calendar; stale/loading/error states; reduced motion; and that wallpapers remain visible around the plates with legible paper/ink contrast.
