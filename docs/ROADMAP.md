# Roadmap and known gaps

A working list for future sessions. Nothing here is promised; any item must respect the non-negotiables in `../AGENTS.md` (minimal permissions, zero telemetry, opt-in network, i18n, docs in the same commit). When you start an item, add/update tests and move user-visible changes into `CHANGELOG.md`.

## 1. Small fixes / maintenance (good first tasks)

- [ ] **Backup wallpaper >4 MB edge case:** `createBackup()` currently omits a custom wallpaper larger than 4 MB and downgrades the backup copy's `wallpaperId` to `ambient`. Either re-encode until ≤4 MB when saving/backing up, raise the import cap, or surface a warning in Data › Export. Add a test for a >4 MB fixture (mock/oversized blob) and document the final rule in `DATA-MODEL.md`.
- [ ] **Storage migration kit:** add a tiny `migrate` step before normalizers and a fixture test pattern for old versions before the first breaking shape change (see `DATA-MODEL.md` §11).
- [ ] **CI workflow (GitHub Actions or similar):** `pnpm install --frozen-lockfile`, `pnpm exec playwright install chromium`, `pnpm check`, `pnpm build`, `pnpm e2e`. Cache pnpm store and Playwright browsers. Document any secrets-free requirements.
- [ ] **Run `pnpm zip` once** and record the artifact path/size in `DEVELOPMENT.md`; confirm WXT zip excludes `src/**/*.md`-like extras if needed (currently default WXT zip).
- [ ] **Smoke `pnpm dev`** on a normal desktop and note any WXT/browser caveats in `DEVELOPMENT.md`.
- [ ] **Localize default shortcut titles:** default links are Latin brands in fa UI; either map `default:*` ids to catalog labels or keep as brand names and document the choice. Ensure user-edited titles remain data.
- [ ] **Docs drift check:** grep for outdated test counts and line references after changes; consider a script that asserts counts in CONTEXT/TESTING/AGENTS match `vitest`/`playwright` output.
- [ ] **Watch file sizes:** `src` is ~10k lines of TS/TSX + ~4k lines CSS; keep an eye on files growing unwieldy (`BentoGrid.tsx`, `widgets.css`, `dialogs.css`, message catalogs). Splitting message catalogs by feature (still imported into the same typed object) could help.
- [ ] **Accessibility audit:** run axe/Lighthouse once, fix findings; add a lightweight automated a11y smoke test if feasible without adding heavy deps.

## 2. UX polish (low-risk, high value)

- [ ] **Grid edit mode feedback:** optional short fade/FLIP for pushed cards (grid track changes don’t animate natively); optional snapping sound? (no — keep quiet); drag auto-scroll when the grid grows beyond the viewport (currently editing is bounded to 24 rows; default 10 rows fits 900 px).
- [ ] **Calendar keyboard navigation:** roving tabindex with arrow keys/Home/End/PageUp/PageDown inside the month grid (currently every cell is a tab stop).
- [ ] **Search:** optional clear (×) button while typing; remember last chosen engine only (already); optional bang hint for engine selection; consider a “feeling quiet?” placeholder rotation (careful: no distracting animation).
- [ ] **Quick links:** optional drag reorder in dialog (currently up/down buttons), bookmark folder picker, per-shortcut custom icon upload? (adds IDB/data model); cap handling at min card heights.
- [ ] **Weather:** hourly strip / 7-day range in a larger size; multiple saved cities; “last updated 5 min ago” explicit label on hover; prefers-reduced-motion doesn’t affect weather refresh icon spin? (it currently becomes static via global rule — good).
- [ ] **Reading:** mark-as-read or “new since last visit” dots; per-feed “open site” link; grouped by source view for tall cards; OPML import/export; show error detail per feed in the dialog row (currently status dot + status label only).
- [ ] **Markets:** compact mode when card is 3 cols wide already hides sparklines; add a tiny converter input (amount × rate) as an optional expanded view? Keep offline format; currency order editing; last-updated relative label.
- [ ] **Companion:** optional daily reminder? (no notifications allowed by design — keep in-page only); more pet art/expressions as inline SVG; mood note line; export of mood CSV? (backup already includes data).
- [ ] **Wallpapers:** `prefers-reduced-transparency` / low-power toggle for glass blur (fall back to opaque cards), upload quality/size display, more scenes.
- [ ] **Settings:** searchable settings? unlikely needed; shortcut cheat-sheet in General/About; “open data folder” not possible without downloads permission.
- [ ] **Toasts avoidance:** keep inline feedback; if adding transient status, prefer `role="status"` text within the affected panel.

## 3. Feature candidates (bigger)

### 3.1 Markets: Iran market follow-ups
- [ ] **History / sparkline for Iran market:** `nerkh.jahankhahan.shop/data/live.json` returns a single latest snapshot plus `change`; add a trend view only if the provider exposes history (or optionally accumulate local snapshots with a clear cache label).
- [ ] **Asset metadata polish:** add explicit units/karat labels or grouping (currencies / gold & coins / crypto) if the provider publishes them; keep the supported list synced with API keys.
- [ ] **Additional providers:** any new keyless provider should follow the Markets source pattern (own cache, TTL, Privacy panel rows, optional host permission when CORS is absent).

### 3.2 More widgets (follow `ARCHITECTURE.md` §11.1)
- [ ] **Tasks / notes / habits** local-only boards (the reference extension’s productivity widgets). Note current scope explicitly excluded them; adding one is a new approved feature, not a default.
- [x] **Pomodoro / focus timer and ambient sound studio** (implemented as Focus Mode; notifications are opt-in from Focus settings, page title updates while active, audio is local Web Audio synthesis). Follow-ups: licensed sample packs via the voice-builder seam, richer generative soundscapes, exportable focus history.
- [ ] **World clock / second timezone** option within the clock widget.
- [ ] **World holidays / events in calendar** (offline holiday data or ICS subscription; calendar events via ICS URL would need optional host permission).
- [ ] **RSS “podcast”/media attachments**? Likely out of scope for a quiet new tab.
- [ ] **Weather extra data** (UV, sunrise/sunset already fetched partially) — enrichment within existing endpoint params.

### 3.3 Personalization
- [ ] **Custom accent picker** (hex/HSL) with contrast guardrails: generate accent/on-accent/strong tokens dynamically; update contrast test; this extends the palette system (currently built-in palettes only).
- [ ] **More built-in palettes/scenes**; light-theme-specific illustration art; user-authored wallpapers via SVG? (security risk — sanitize or keep raster only).
- [ ] **Multiple custom wallpapers** with a picker (IDB store supports arbitrary keys already; backup schema would need a list).
- [ ] **Font size / density scale** for accessibility and large monitors.
- [ ] **Additional locales** (e.g., Arabic, Spanish, German, French) using the locale recipe; RTL for Arabic is supported by the dir machinery; check Persian-specific assumptions in calendar names and digit conversion.

### 3.4 Data and portability
- [ ] **Chrome Sync toggle** (opt-in) for settings/layout/links? Must be clearly labeled that Chrome Sync passes through Google and must not include mood/notes unless explicit; storage abstraction would need a sync backend for selected slices.
- [ ] **Selective import/export** (e.g., links/feeds via OPML; settings only) while keeping replace-all as default.
- [ ] **Encrypted backups** (password-derived key via WebCrypto) for people who store backups in cloud drives; offline only.
- [ ] **Compression/size warnings:** show backup size estimate and wallpaper handling in Data panel.

### 3.5 Distribution
- [ ] **Chrome Web Store preparation:** privacy policy page, store listing copy, screenshots (docs/screenshots + store-specific sizes), permission justifications (`storage`, `favicon`, optional `bookmarks`, optional host for RSS), single-purpose description, developer account, zip upload. Check store policies on optional host permissions and remote data. Decide whether users can understand RSS host prompt.
- [ ] **Firefox build via WXT:** WXT supports Firefox; check `chrome.*` Promise APIs / `browser` differences in `lib/browser.ts`, manifest v2/v3 differences, `_favicon` availability (Firefox lacks Chrome’s `_favicon` endpoint — would need letter tiles or another local approach), `chrome_url_overrides`, and optional host permissions UX. No code was tested on Firefox yet.
- [ ] **Renaming / branding kit:** if the name changes, update icons, manifest, README/docs and settings brand; keep package name.

## 4. Technical improvements

- [ ] **Enable hook-deps lint?** Currently `useExhaustiveDependencies` is off due to deliberate derived-key effects. Refactor effects (e.g., extract fetch logic into a custom hook with explicit params) and turn the rule back on for new code, or document exceptions per file.
- [ ] **Split large modules:** `messages.en.ts`/`fa.ts` are flat large objects (fine for type safety); `BentoGrid.tsx`, `widgets.css`, `dialogs.css` are the biggest files. Consider extracting pure edit-mode state machine/hook from BentoGrid.
- [ ] **Transition/animation polish for grid pushes** (FLIP) without breaking pointer math.
- [ ] **Network error rendering:** surface a small retry tooltip/last-updated label; keep inline only.
- [ ] **Content Security:** keep CSP default; if adding markdown/rich text, never use `dangerouslySetInnerHTML`; consider sanitizing feed HTML further only if summaries become rich.
- [ ] **Performance:** measure initial render with Playwright trace/Lighthouse; the 412 KB JS bundle includes React/lucide icons; verify tree-shaking of lucide imports (currently named imports) and consider lazy-loading dialog panels or non-default widgets if startup cost grows. Current budget is informal (~660 KB total incl. fonts).
- [ ] **Unit test gaps:** grid engine random/property-based fuzz for `normalizeLayout`/`resolveLayout` invariants; more RSS edge cases (namespaced XML, invalid dates, duplicate guids); Frankfurter response with negative/zero rates; backup fuzz.
- [ ] **E2E gaps:** two tabs open concurrently editing layout/settings (storage sync); backup import with wallpaper in the real extension; permission prompt flows in a headed browser profile manually; screenshot baseline comparison (optional, pixel diffs are brittle across fonts/OS).
- [ ] **Preview tooling:** optional `?preview=1` demo seed (currently only via init script); dev-only debug panel to inspect slices (must never ship in extension). Not required.

## 5. Suggested order for the next sessions

1. Backup wallpaper edge case + migration kit note + CI workflow (small, reduces risk).
2. One UX polish item with visible benefit: calendar keyboard roving, localized default link titles, or push animation (pick with the user).
3. Ask the user which bigger capability matters most: **Iran-market history/sparkline**, **tasks/notes**, **store publication**, or **Firefox support**. Each is a small project of its own; write a plan/design delta before building.
4. Re-run `pnpm check && pnpm e2e`, verify visuals in preview/temporary screenshots, update `CONTEXT.md`/`CHANGELOG.md` (and the README overview if needed), commit. Refresh committed `docs/screenshots/` only if explicitly requested.

## 6. Definition of done for any roadmap item

- [ ] Behaviour implemented following the recipes and non-negotiables.
- [ ] Unit tests for pure logic and/or E2E tests for the flow; zero-network invariant still tested if online-related.
- [ ] `pnpm format`, `pnpm check`, `pnpm e2e` green; zero lint diagnostics.
- [ ] Docs updated in the same commit (`WIDGETS.md`, `DATA-MODEL.md`, `ARCHITECTURE.md`, `DESIGN-SYSTEM.md`, `TESTING.md`, `CONTEXT.md`, `CHANGELOG.md`, plus `DECISIONS.md` if a decision changed) and test counts synced.
- [ ] Visual checks done in preview/temporary screenshots; committed `docs/screenshots/` left untouched unless a refresh was explicitly requested; new manual checks added to `TESTING.md`/`CONTEXT.md` if the change cannot be automated.
- [ ] `docs/CONTEXT.md` snapshot date, state, and ready-to-paste prompt still make sense for the next session.
