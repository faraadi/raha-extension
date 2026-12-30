# Raha documentation

Start here when you pick the project up again, or jump straight to the document for your task.

## New session? Read in this order

1. [`AGENTS.md`](../AGENTS.md) — short operating manual and non-negotiables.
2. [`CONTEXT.md`](CONTEXT.md) — where the project stands, what is verified, what is open, and a ready-to-paste prompt for the next session.
3. [`ARCHITECTURE.md`](ARCHITECTURE.md) — how the extension works and where to change what.
4. The topic document for your task (below).

## Task router

| You want to… | Read first | Then |
| --- | --- | --- |
| Understand the whole codebase quickly | [`ARCHITECTURE.md`](ARCHITECTURE.md) | [`src/README.md`](../src/README.md), [`src/features/README.md`](../src/features/README.md) |
| Add or change a widget | [`ARCHITECTURE.md` §Recipes](ARCHITECTURE.md#recipes) | [`WIDGETS.md`](WIDGETS.md), [`DATA-MODEL.md`](DATA-MODEL.md) |
| Change Focus Mode, timer, ambient sounds or mixes | [`WIDGETS.md`](WIDGETS.md) (Focus Mode section) + [`ARCHITECTURE.md`](ARCHITECTURE.md) (Focus/audio) | [`DATA-MODEL.md`](DATA-MODEL.md) §9.1, [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md), audio tests |
| Change colours, fonts, spacing, scenes, dark/light | [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md) | [`src/styles/README.md`](../src/styles/README.md), contrast test |
| Add/adjust storage, settings, caches or backups | [`DATA-MODEL.md`](DATA-MODEL.md) | [`ARCHITECTURE.md`](ARCHITECTURE.md), [`TESTING.md`](TESTING.md) |
| Add an online data source or permission | [`WIDGETS.md`](WIDGETS.md) + [`ARCHITECTURE.md` §Online data](ARCHITECTURE.md#online-data-pipeline) | Privacy panel rows, tests |
| Add a language, search engine, bang, palette, scene | [`ARCHITECTURE.md` §Recipes](ARCHITECTURE.md#recipes) | [`DEVELOPMENT.md`](DEVELOPMENT.md) |
| Set up tooling, preview mode, Playwright, icons | [`DEVELOPMENT.md`](DEVELOPMENT.md) | [`TESTING.md`](TESTING.md) |
| Write or fix tests | [`TESTING.md`](TESTING.md) | [`tests/README.md`](../tests/README.md) |
| Know why something is the way it is | [`DECISIONS.md`](DECISIONS.md) | [`design.md`](design.md) |
| Pick the next feature / clean up debt | [`ROADMAP.md`](ROADMAP.md) | [`CONTEXT.md`](CONTEXT.md) |
| See what the approved design was | [`design.md`](design.md) | [`superpowers/plans/2026-12-26-raha-newtab.md`](superpowers/plans/2026-12-26-raha-newtab.md) |

## Document index

| File | Purpose | Status |
| --- | --- | --- |
| [`../README.md`](../README.md) | Clean user-facing overview, highlights, Chrome install and development quickstart | Living |
| [`../AGENTS.md`](../AGENTS.md) | Coding-session rules, commands, gotchas, doc-update map | Living |
| [`CONTEXT.md`](CONTEXT.md) | Handoff snapshot: current state, verified vs manual, open threads | Update each session |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Runtime architecture, data flow, modules, recipes | Living |
| [`DATA-MODEL.md`](DATA-MODEL.md) | Settings, layout, stores, caches, IndexedDB, backup schema, constants | Update with schema |
| [`WIDGETS.md`](WIDGETS.md) | Behaviour reference for every widget and settings panel | Update with widgets |
| [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md) | Theme/palette/scene tokens, typography, layout, component rules, a11y | Update with visuals |
| [`DEVELOPMENT.md`](DEVELOPMENT.md) | Setup, preview mode, extension testing, recipes, debugging, icons | Update with tooling |
| [`TESTING.md`](TESTING.md) | Unit/E2E map, fixtures, how to write tests, manual checklist | Update with tests |
| [`DECISIONS.md`](DECISIONS.md) | Decision log with rationale and consequences | Append when deciding |
| [`ROADMAP.md`](ROADMAP.md) | Candidate features, known gaps, suggested order | Living |
| [`design.md`](design.md) | Approved Revision 2 design specification + post-build notes (§11) | Historical + notes |
| [`superpowers/plans/2026-12-26-raha-newtab.md`](superpowers/plans/2026-12-26-raha-newtab.md) | Original implementation plan (task list used to build 0.1.0) | Historical |
| [`screenshots/`](screenshots/) | 24 curated screenshots covering themes, palettes, locales, edit mode, dialogs | Refresh with `pnpm screenshots` only when explicitly requested |
| [`../CHANGELOG.md`](../CHANGELOG.md) | Version history | Update per release |
| [`../src/README.md`](../src/README.md) | Source tree conventions and module map | Living |
| [`../src/features/README.md`](../src/features/README.md) | Feature folder pattern, feature map, dependency rules | Living |
| [`../src/styles/README.md`](../src/styles/README.md) | CSS layers, tokens, container-query rules, breakpoints | Living |
| [`../tests/README.md`](../tests/README.md) | Test layout, commands, browser setup, patterns | Living |
| [`../design/boards/`](../design/boards/) | Original visual-direction boards (A/B/C) that led to the A+C blend | Historical |

## Keeping docs honest

Docs live in the same repo as the code and are expected to change in the same commit when behaviour changes. Use this checklist:

- New or changed outbound request → `PrivacyPanel.tsx` + `WIDGETS.md` + `CONTEXT.md`.
- New setting, cache key, store or backup field → `DATA-MODEL.md`; update the Settings snippet in `design.md` only when adding a post-build note.
- New widget, size rule or default rect → `WIDGETS.md`, `ARCHITECTURE.md` (default table + recipes), `DATA-MODEL.md` (layout limits).
- New palette, scene, font, CSS breakpoint → `DESIGN-SYSTEM.md`, contrast test. Do not regenerate committed `docs/screenshots/` for routine UI tweaks; refresh only when explicitly requested.
- Test counts or scripts in `AGENTS.md`, `TESTING.md`, `CONTEXT.md` must match the actual run. If you add tests, update the counts in the same commit. `README.md` stays a high-level overview and does not list test counts.
- Never document a manual check as automated; list it under "Only you can verify" in `CONTEXT.md` and `TESTING.md`.
