# Raha — a quieter new tab

<p>
  <img src="public/icon/128.png" width="96" alt="Raha icon" align="left" hspace="14" />
  A calm, customizable, bilingual Chrome new-tab extension.<br />
  Local-first by design — no ads, no accounts, no telemetry.
</p>

<br clear="left" />

Raha replaces Chrome's default new tab with a quiet poster-almanac dashboard: colour-blocked plates, editorial type and illustrated wallpapers holding the information you check every day, arranged exactly how you like it. Everything is stored on your device, and online widgets only make requests after you turn them on.

![Raha in Lapis & Brass dark theme](docs/screenshots/03-lapis-dark-en.png)

## Highlights

- **Make it yours.** Drag widgets anywhere on a 12-column grid, resize them, hide what you don't need, and keep the layout that works for you.
- **Calm by default.** No unsolicited popups, onboarding tours, notifications or clutter. Desktop notifications are off until you turn them on in Focus settings, and the page opens instantly.
- **Light, dark and automatic themes** with eight palettes, five offline wallpaper scenes, a custom wallpaper slot, four font choices and three global text sizes.
- **English and Persian** with instant switching, full RTL layout and Gregorian + Jalali calendars side by side.
- **Focus Mode & ambient sound studio.** A full-screen Pomodoro and focus space with 25/5/15-minute defaults, a long break every four sessions, timestamp-accurate countdown, auto-start options, task linking, daily goals and weekly stats. Mix 26 locally synthesized ambient sounds across nature, cozy, focus and study categories, save your own mixes, and keep listening while moving around the app. No audio downloads, accounts or network requests.
- **Useful widgets:** search, quick links with optional Chrome bookmarks, clock & date, weather, calendar with configurable week start and weekend days, RSS/Atom reader, Iran market and global currency rates, network IP/latency, notes & tasks (a persistent note tab and a to-do list tab), and a cat, dog or cockatiel companion with daily mood check-ins.
- **Private by default.** Settings, links, feeds, moods, notes, tasks, focus sessions, sound mixes and layouts live in local Chrome storage. Online features are opt-in, and every outbound request is listed in the app under **Settings › Privacy & network**.

| Dusk Glass, dark | Porcelain Ink, light |
| --- | --- |
| ![Dusk Glass dark](docs/screenshots/04-dusk-dark-en.png) | ![Porcelain Ink light](docs/screenshots/05-porcelain-light-en.png) |
| **Golestan, Persian RTL, dark** | **Layout edit mode** |
| ![Golestan dark Persian](docs/screenshots/06-golestan-dark-fa.png) | ![Edit mode](docs/screenshots/08-edit-mode-dark.png) |

## Install in Chrome

Requirements: [Node.js](https://nodejs.org/) 24+, [pnpm](https://pnpm.io/) and Chrome or Chromium 109+.

```bash
pnpm install
pnpm build
```

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the `.output/chrome-mv3` folder.
4. Open a new tab — Raha is now your new tab.

To update after pulling changes, run `pnpm install && pnpm build`, then press the reload button on Raha's card in `chrome://extensions`.

To go back to Chrome's default new tab, disable or remove the extension. No other browser settings are changed.

## Run in development

```bash
pnpm install
pnpm dev
```

`pnpm dev` starts WXT's development mode with live reload in Chrome. If your Chrome setup ignores the development launch, use the **Install in Chrome** steps above after running `pnpm build`.

Other useful commands:

```bash
pnpm test      # unit tests
pnpm e2e       # Playwright end-to-end tests (run pnpm build first)
pnpm check     # typecheck, lint, unit tests and production build
```

End-to-end tests need Playwright's Chromium once: `pnpm exec playwright install chromium`.

To preview the built page without installing the extension, serve `.output/chrome-mv3` locally:

```bash
node tests/e2e/serve.mjs .output/chrome-mv3 4173
# open http://127.0.0.1:4173/newtab.html
```

## Built with

WXT, React, TypeScript and Tailwind CSS. Runtime dependencies are kept small — React, lucide-react and jalaali-js.

## Documentation

The user-facing overview lives here. Technical details are in [`docs/`](docs/README.md):

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — how the app is put together
- [`docs/WIDGETS.md`](docs/WIDGETS.md) — widget behaviour and online data
- [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) — themes, palettes and visual rules
- [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) — setup, preview mode and recipes
- [`docs/TESTING.md`](docs/TESTING.md) — test coverage and manual checks
- [`AGENTS.md`](AGENTS.md) — working conventions for future coding sessions

## Credits

- Bundled fonts (SIL Open Font License): **Instrument Serif**, **Manrope**, **Vazirmatn**, **Lalezar** via Fontsource.
- Icons: [Lucide](https://lucide.dev). Jalali conversion: [jalaali-js](https://github.com/jalaali/jalaali-js).
- Weather data: [Open-Meteo](https://open-meteo.com). Iran market data: `nerkh.jahankhahan.shop`. Global currency data: [Frankfurter](https://frankfurter.dev) / European Central Bank reference rates. Network info: `api.ipmyp.ir`. Focus ambient sounds and the completion chime are original procedural Web Audio synthesis bundled as code; no recorded or third-party audio is downloaded or hosted.

## License

[MIT](LICENSE) © Raha contributors

Made with 🩷
