# LANDFALL

*Construct trade routes that profit in both directions.*

Plan a trading voyage one port at a time, retrace it in reverse and deliver three orders over thirty sailing days.

**Playable prototype · Revision 0.2** · Solo, portrait first, with a wider two-column layout for desktop.

Lay out a route by tapping ports, preview the return trades and sail back along the same route in reverse. Fill three orders and return with £48 by day 30. The standard order is **Wine first**. Choose **Cloth first** to switch the first two deadlines. On wine-first deal **0** the River Mill planner finishes on day 30 with £51.

## Play

Use Node.js 22.18 or later. From the repository root, run `npm ci` and `npm run dev`. Open the local address Vite prints. The book opens the rules, the ledger shows your actions and deal number, and the circular arrow starts another game. Undo revises selections until a draw or commitment.

Progress saves locally after each action. **New game** replaces the current save and lets you enter a deal number from 0 to 4294967295 or leave it blank. The opening deck is fixed. The number controls the subsequent shuffles. Repeat the same actions to reproduce the same draws.

## Build and install

Run `npm run build` and `npm run preview` to test the production build. Serve `dist/` over HTTPS or localhost for offline play. After the first online load completes, reopen offline to check the cache. In Safari on iPhone, use Share → Add to Home Screen. Each installation keeps its own save. Load an available update from the banner.

The project follows the TypeScript and Vite layout of PLIMSOLL, HARGREAVES and KUKULCAN. The pure rules live in `src/engine/`, the interactive board and save handling in `src/ui/`, and the manifest, scoped service worker and update code in `src/frame/`. The build generates icons and iPhone launch images from `public/icon-512.png`. Both fonts and their licenses ship locally. All asset paths are relative to the app.

The Pages workflow builds and tests pushes to `main` and supports a manual run. Select GitHub Actions as the Pages source before publishing.

## Artwork

The eleven port labels and the sailing routes share a 390 by 260 coordinate system on the chart. The crew and cargo symbols come from the stock sheet.

The service worker caches the illustrations in `public/art/` for offline play. The production build checks the Apple touch icon, browser icon, manifest icons, launch screens and their cache entries before deployment.

## Verify the rules

- `npm test` checks the game engine against recorded plays and verifies Python-compatible seeded shuffles across a save and reload.
- `python3 -m unittest discover` runs the Python replay and trial tests.
- `python3 scripts/export_fixtures.py` regenerates `test/fixtures.json` from the Python player. Review any differences before committing them.
- `npm run balance` runs the full Python shuffle study. The app itself needs no Python process.

## Design and evidence

- [Rules and turn sequence](DESIGN.md)
- [Original four-voyage season](DESIGN.md#a-season-you-can-replay)
- [Cloth first, a different order schedule](DESIGN.md#cloth-first)
- [Shuffle trials and limitations](DESIGN.md#shuffle-trials)
- [Adaptive player, replay tests and reproducible results](TRIALS.md)
