# `src/styles/` — CSS guide

All styling lives here as plain CSS imported through `src/styles/index.css` (which is imported once from `src/entrypoints/newtab/main.tsx`). Biome does **not** lint or format CSS; verify changes by building (`pnpm build`) and checking in preview or temporary screenshots plus E2E.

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
@import "./calm.css";
```

| File | What belongs here |
| --- | --- |
| `fonts.css` | `@font-face` rules only: Instrument Serif, Fraunces and Lora latin variable serif faces, Manrope and DM Sans latin variable sans faces, Vazirmatn and Rubik arabic + latin variable faces (1000/900 ranges), and Lalezar 400 arabic (Persian display). Relative URLs into `../assets/fonts/`. |
| `theme.css` | Design tokens only, as `:root`, `:root[data-theme="…"]` and `:root[data-palette="…"][data-theme="…"]` blocks: theme surfaces, shared `--paper*` tokens, per-theme `--plate-ink*` tokens, palette accent/`--accent-ink`/scene tokens, veils, guide lines, `--line` derivation. No component selectors. `tests/unit/theme-contrast.test.ts` parses this file; keep the selector shapes. |
| `base.css` | Global element defaults, `--font-display` / `--font-ui` and easing variables, focus-visible, selection, utilities (`.ltr`, `.bdi`, `.sr-only`, `.brand-mark*`, `.scroll-thin`, `.spin`), buttons/chips/inputs/switch/segmented, native dialog shell and panel, shared dialog section/error/success patterns, `@keyframes spin/dialog-in`, mobile 44 px target rules, reduced-motion/contrast overrides. |
| `wallpaper.css` | Background layers: `.wallpaper-layer`, `.wp-scene` and scene classes (`wp-ambient`, `wp-dusk`, `wp-golestan`, `wp-dawn`, `wp-minimal`, artwork SVG class names, `wp-stars`), `.wp-pattern*`, `.wp-custom`, `.wp-veil`/`--vignette`/`--grain`, `.wp-thumb*`. |
| `layout.css` | Page shell and grid: `.page`, `.page-inner`, top area grid with `.masthead`, `.page-controls`/`.top-ctrl`, paper search ticket (`.search-*`, `.engine-*`, `.bang-*`, `.custom-engine`), `.edit-helper`, `.bento-wrap` / `.bento-grid` variables, `.widget-shell`, `.grid-guide`, edit overlay controls (`.edit-*`, `.resize-handle`), `.glass-card` legacy class for the base paper folio surface, `.widget-card`, empty state, crash screen, `pop-in` keyframes, responsive rules for ≤1120 px, ≤899 px and ≤420 px. |
| `widgets.css` | Shared widget internals (`.widget-head/title/actions`, `.widget-empty*`, `.widget-loading`, `.empty-icon`, `.pill-badge`, `.data-flag`), the colour-plate overrides (ink including `.notes-card`, accent, paper, wash scoped to `> :not(dialog)`), and per-widget sections in this order: Clock, Weather, Calendar, Quick links, Network, Reading, Markets, Companion, Notes & tasks (including their `@container` queries, mobile touch rules and companion heart animation). |
| `dialogs.css` | Dialog-body content patterns (timezone list, weather search/city list/selected chip, link edit rows, market quote rows, feed rows), then the Settings layout/sidebar/tabs/brand/content/sections, appearance palette & scene cards, widget toggle list, privacy table, import errors, and the ≤720 px / ≤640 px responsive rules. |
| `calm.css` | Current calm editorial layer (loaded last): `--calm-*` usage, flat dot-grid canvas/scenes, neutral flat cards, Orbit/serif masthead, editorial typography, custom accent friendly tokens, main-page widget tweaks and the matching Focus Mode/timer/sounds/stats/settings dialog overrides. |
| `focus.css` | Focus Mode overlay: `.top-ctrl-focus` timer state, poster backdrop/scene, paper header/tablist tickets, Focus/Sounds/Stats plates and token scoping (ink timer/mixer/today, paper library/dock/mixes, accent sessions), circular dial, controls, task picker, now-playing chips, active mix rows, chips, sound cards and art token palettes, mix cards/save form, stats cards/weekly chart, notes focus badge, Focus settings dialog spacing, ≤1040/980/900/720/420/330 px rules and mobile 44 px targets. |

## Non-negotiable styling rules

1. **Tokens, not raw colours.** Use `var(--text)`, `var(--text-muted)`, `var(--text-faint)`, `var(--positive)`, `var(--negative)`, `var(--accent)`, `var(--accent-strong)`, `var(--accent-ink)`, `var(--accent-rgb)`, `var(--on-accent)`, `var(--line)`, `var(--line-soft)`, `var(--surface-*)`, `var(--shadow-pop)`, `var(--paper*)`, `var(--plate-ink*)`, `var(--wp-*)`, `var(--veil-*)`, `var(--guide-line*)`, `var(--scrollbar*)`, `var(--danger*)`, `var(--heart)`. Allowed exceptions: `PALETTES[].preview` hex values in TS metadata, SVG illustration gradients inside `CatArt`/`DogArt`/`CockatielArt`/Favicon art, and the white/grey/black mask stops in `GirihPattern`. Need a new colour? Add a token to the appropriate theme/palette block(s) in `theme.css` and check contrast.
2. **RTL through logical properties.** `padding-inline`, `margin-inline-start/end`, `inset-inline-start/end`, `border-inline-start/end`, `text-align: start/end`, `border-start-start-radius`/`border-end-end-radius`. Use `html[dir="rtl"]` only for deliberate mirroring (girih pattern `scaleX(-1)`, brand mark `scaleX(-1)`, switch thumb transform, search pill padding, hard offset shadow direction, links list padding, resize-handle `nesw-resize` cursor). Wrap LTR data inside `<bdi className="ltr">` or `dir="ltr"` in JSX; `.ltr` sets `direction: ltr; unicode-bidi: isolate;`.
3. **`.widget-shell` is the size container.** It has `container-type: size`. Use `cqw`/`cqh` only on descendants; `@container (…)` rules can style descendants of the shell (including the `.glass-card` itself, which is a child). Never put `container-type` on `.glass-card` instead — the shell is also used in stacked mode with an explicit height from `inline --h`.
4. **No `transition: all`** on container-query-sized elements or anything whose `cwq/cqh` sizes change; list explicit properties (`background-color`, `color`, `border-color`, `transform`, `opacity`). The current CSS never uses `transition-all`.
5. **No entrance animations on the page.** Motion is only user-triggered (hover/focus shifts, press feedback, dialog/popover fade, hearts, spinner). All animations/transitions are disabled by the global `prefers-reduced-motion: reduce` block in `base.css`; `prefers-reduced-transparency` makes the search pill solid and `prefers-contrast: more` strengthens borders.
6. **Dose caps (antislop):** there is no `backdrop-filter` anywhere; cards are flat colour plates with no shadow; `--shadow-pop` is for floating layers only (dialogs, menus, dragged card); the hard offset shadows on `.masthead`, `.search-pill` and `.top-ctrl:hover` are print-registration devices, not elevation. Plate tokens are scoped to direct non-dialog children (`> :not(dialog)`) so dialogs inside cards keep theme tokens. The accent is reserved for action, selection, accent plates and the clock ornament, not decorative spines or dots.
7. **Typography scales through `--font-scale`.** Every `font-size` uses `calc(<base> * var(--font-scale))` (including `clamp(...)`) so Settings › Appearance › Text size scales all text. Font presets are declared on `html[data-font="…"]` in `base.css` and set `--font-ui`, `--font-display`, `--font-display-weight`, `--font-clock-leading` and `--font-temp-leading`; use `font-weight: var(--font-display-weight, 400)` on display-font selectors so sans presets stay bold. Add any new font-size with the same `calc()` pattern.
8. **Do not edit token values to fix a single component.** Fix the component or add a scoped variable/class. Palette-specific overrides belong in `theme.css` blocks.
9. **Respect the visible focus ring** (`:focus-visible` 2 px accent outline, 2 px offset). Do not set `outline: none` without a replacement; inputs use a custom border + 3 px ring on `:focus`.
10. **Touch targets:** at ≤899 px all interactive controls are at least 44×44 px (mobile override blocks at the end of `base.css`, `layout.css`, `widgets.css`, `dialogs.css`, `focus.css`). Check stacked layouts for horizontal overflow.

## Layout facts to keep in mind

- Page content: max-width 1408 px, padding `18px clamp(20px, 4vw, 64px) 24px`. Top area is a 3-column grid: paper `.masthead` (Daily Folio mark 36 px + wordmark + tagline, tagline hidden ≤420 px and mark 32 px), paper search ticket (max-width 680 px, height 54 px, leaf corners 24 px / 8 px), paper `.top-ctrl` tabs. Card leaf corners 30 px / 5 px; dialogs 30 px / 6 px; palette/scene cards 16 px / 4 px; tiles 18 px / 6 px; buttons 8 px; chips 6 px; inputs 8 px.
- Grid: 12 columns, rows 64 px, gap 14 px (`.bento-wrap` defines `--row-unit` and `--grid-gap`; if these ever change, update `ROW_UNIT`/`GRID_GAP` in `grid-engine.ts` and tests too). Default layout is 10 rows = `10×64 + 9×14 = 766px` tall; at 1440×900 the page fits without scrolling. Right stack: reading 4 rows, companion 3, notes 3; left and middle stacks unchanged (clock/links/markets, weather/calendar/network).
- Breakpoints: **1120 px** top-area stacks controls under search; **899 px** bento grid becomes a single-column flex stack (edit mode chrome hidden); **720 px** settings sidebar becomes horizontal; **640 px** link edit rows become a 2-row grid; **560 px** hides the search key hint. Container queries (on `.widget-shell`) do the rest per widget: clock 190 px height / 290 px width, weather 195/162 px height / 300 px width, calendar 410/345 px height / 320 px width, links 240 px height (compact two-row layout) / 205 px height (hide note) / 330 px width, network 180 px height / 300 px width, reading 330 px height, markets 330 px width / 230 px height, companion 360 px width / 260 & 205 px height plus the vertical layout at max-width 340 px + min-height 280 px, notes 245 px height (compact padding/tabs/rows, hide task-empty icon) / 330 px width (wrap header, compact delete), and the shared empty-state rule at 245 px height. Calendar weekend colouring uses `data-weekend` tokens in `widgets.css`. Adjust by editing the matching section, not by adding page-level media queries.
- Edit-mode overlay positions rely on the 14 px gap: Move chip and Hide button are 26 px tall sitting at `top: -11px`; the 30 px resize handle sits at `bottom: -11px`. They should not overlap card content; if the gap changes, revisit these offsets.

## Folio card and plate recipe

`.glass-card` in `layout.css` is the legacy class name for the base folio surface: flat `--paper` background, `1.5px solid var(--paper-line)` border, logical leaf corners (30 px at inline-start-start and inline-end-end, 5 px at the other two), no shadow, no blur and no pseudo-element decoration. Direct children sit above the surface (`z-index: 1`). `.widget-card` adds flex-column layout.

`widgets.css` then assigns each widget a plate. Plate overrides paint the card background/border and declare scoped tokens on `> :not(dialog)`:
- Ink: `.clock-card`, `.reading-card`, `.notes-card` (`--plate-ink`, night `#14102f` / day ultramarine `#1d2b7c`; notes also sets `--input-placeholder: var(--plate-ink-muted)`).
- Accent: `.weather-card`, `.network-card` (`--accent` fill, `--on-accent` text; primary buttons inside are inverted via `> :not(dialog) .btn-primary`).
- Paper: `.cal-card`, `.links-card`, `.market-card` (`--paper` + paper-ink tokens, `--accent-strong: var(--accent-ink)`).
- Wash: `.companion-card` (`color-mix(in srgb, var(--accent) 14%, var(--paper))` + paper-ink tokens, muted/faint both paper-ink-muted).

Never declare these variables on the card element itself: dialogs are rendered inside the card and would inherit them instead of theme tokens. Only dialogs, menus and a dragged card use `--shadow-pop`.

`focus.css` repeats the same plate-token pattern on Focus plates (`.focus-timer-plate`, `.focus-mixer-plate`, `.focus-stat-today` use ink tokens; `.focus-plate` defaults to paper tokens; `.focus-stat-sessions` uses on-accent tokens). Focus settings is rendered outside the plates in `FocusMode`, so scoping on plates is safe there. Focus overlay backdrop uses `--wp-*` tokens and shared `.wp-grain` only.

## Adding styles for a change

- New widget: add a section in `widgets.css` with `.widget-head` etc. inherited from the shared rules; choose a plate role and scope its tokens on `> :not(dialog)`; scope every class with the widget prefix; add container queries for its compact sizes; avoid touching other sections.
- New dialog content: put shared form pieces in `base.css`, dialog-specific lists/rows in `dialogs.css`. Use `.dialog-foot-split` + `.dialog-foot-actions` only when there is a destructive action opposite the primary/cancel pair.
- New palette/scene: edit `theme.css` (tokens) and `palettes.ts`/`scenes.tsx` (metadata/components); run `pnpm test` (contrast test).
- New font option: bundle and license the woff2 in `src/assets/fonts/`, add a `FontFamilyId` and meta in `appearance/fonts.ts`, a catalog label key, and a `html[data-font="…"]` variable block in `base.css`.
- Copy: widget empty/off states use an icon plus a direct action button; avoid explanatory captions, hints or marketing lines. Keep only labels, errors, permission denials, data readouts and the short Network source line.
- After visual edits: `pnpm build` and inspect light/dark + en/fa in preview or temporary screenshots; do not regenerate committed `docs/screenshots/` for routine tweaks (refresh only when explicitly requested). `pnpm e2e` covers many DOM/class assumptions; run it before finishing.

See `docs/DESIGN-SYSTEM.md` for the complete visual system reference and `docs/TESTING.md` for contrast/screenshot verification.
