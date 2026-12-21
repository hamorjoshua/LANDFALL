# LANDFALL

*Construct trade routes that profit in both directions.*

Plan a trading voyage one port at a time, retrace it in reverse and deliver three orders over thirty sailing days.

**Playable prototype · Paper Theatre** · Solo, portrait first, with a wider two-column layout for desktop.

Play illustrated cards from a hand of four, preview the return trades and sail home along the same route in reverse. Fill three orders and return with £48 by day 30. The standard order is **Wine first**. Choose **Cloth first** to switch the first two deadlines. On wine-first deal **0** the River Mill planner finishes on day 30 with £51.

## Play

Use Node.js 22.18 or later. From the repository root, run `npm ci` and `npm run dev`. Open the local address Vite prints. The book opens the rules, the ledger shows your actions and deal number, and the circular arrow starts another game. Undo revises selections until a draw or commitment.

Tap a card to lift it. The red arrow shows the outward trade and the teal arrow shows the return trade. Trade or pass to add a port to the route. Tap the Pilot and mark up to two cards in hand to discard with it. Tap a pile to inspect its contents, or **Orders** for deadlines and prices.

At the Exchange, tapping a charter pays for it immediately. At home, **Add a card** reserves a purchase until **Shuffle & deal**. The new card is dealt first. The ship follows the plotted course, including any ports passed automatically on the return. You can play your next card while it sails. Reduced motion places the cards and ship directly in their final positions.

Progress saves locally after each action. **New game** replaces the current save and lets you enter a deal number from 0 to 4294967295 or leave it blank. The opening deck is fixed. The number controls the subsequent shuffles. Repeat the same actions to reproduce the same draws.

## Build and install

Run `npm run build` and `npm run preview` to test the production build. Serve `dist/` over HTTPS or localhost for offline play. After the first online load completes, reopen offline to check the cache. In Safari on iPhone, use Share → Add to Home Screen. Each installation keeps its own save. Load an available update from the banner.

The project follows the TypeScript and Vite layout of PLIMSOLL, HARGREAVES and KUKULCAN. The pure rules live in `src/engine/`, the interactive board and save handling in `src/ui/`, and the manifest, scoped service worker and update code in `src/frame/`. The build generates icons and iPhone launch images from `public/icon-512.png`. Both fonts and their licenses ship locally. All asset paths are relative to the app.

The Pages workflow builds and tests pushes to `main` and supports a manual run. Select GitHub Actions as the Pages source before publishing.

## Artwork

Seven overlapping paper strips form the sea. They drift sideways and rise at different rates while the islands, routes and tap targets stay in the same 390 by 260 chart coordinates. The sea stays mounted between plays so a tap never resets the tide. Reduce Motion stops the sea, the rocking ship and the fold and deal animations.

The 2 by 4 sheet `shores.webp` supplies the headlands, terraces and cliffs beneath the ports. Sailmaker and Mill open on existing shores. Weavers adds a small island in the middle channel. When changing the coast in `src/ui/art.ts`, check the shipping lanes in `src/ui/navigation.ts` so the ship and dotted routes stay in the water.

The 4 by 3 sheets `islands.webp` and `stock.webp` contain the harbour models and cargo. The 4 by 4 sheet `faces.webp` contains close-up portraits and the compass back. The ship sails independently using `brig.webp`. The order of these sheets is defined in `src/ui/art.ts`. Open a new game to see the harbours unfold. On the opening hand, play Vineyard and pass, then make a barrel at the Cooperage to see the timber token flip over.

The service worker caches the illustrations in `public/art/` for offline play. The production build checks the Apple touch icon, browser icon, manifest icons, launch screens, illustrations and their cache entries before deployment.

## Verify the rules

- `npm test` checks the game engine against recorded plays, verifies Python-compatible seeded shuffles across a save and reload, and tracks every card between draw, hand, route and set-aside piles.
- `python3 -m unittest discover` runs the Python replay and trial tests.
- `python3 scripts/export_fixtures.py` regenerates `test/fixtures.json` from the Python player. Review any differences before committing them.
- `npm run balance` runs the full Python shuffle study. The app itself needs no Python process.

## Design and evidence

- [Rules and turn sequence](DESIGN.md)
- [Original four-voyage season](DESIGN.md#a-season-you-can-replay)
- [Cloth first, a different order schedule](DESIGN.md#cloth-first)
- [What happens if you skip the support charters](DESIGN.md#are-the-two-support-charters-worth-buying)
- [Shuffle trials and limitations](DESIGN.md#shuffle-trials)
- [Adaptive player, replay tests and reproducible results](TRIALS.md)
