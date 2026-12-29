# Skyloaf

A portrait 3D arcade-idle game about a bakery on floating islands. Drag anywhere (or WASD / arrows) to walk. Mow wheat with the scythe, bring it to the oven, carry the bread to the counter, collect the cash and stand on pads to build.

## Loop
- **Mow**: walk into ripe crops and the scythe swings by itself. Giant and rare crops take several cuts (small bar above them) and are worth much more.
- **Wind**: a gust crosses the islands every few seconds. The gauge on the left shows its direction and counts down to the next one. Gusts bend the fields, tear bundles loose and speed up baking. Wheat caught in the air counts double, more with the Wind kite. Wind nets catch what would blow away, the Windsock makes gusts longer.
- **Zones**: home bakery and field, patisserie, honey house, sunflower terrace, airship dock (bulk crates instead of a queue).
- **Pads**: 36 per world, then endless Renown (+10% prices).
- **Six worlds**, each with its own floor plan: a broad meadow, twin orchards with a tree lane, stepped terraces, a crescent field, storm-split islets and one great field ringed by bakeries. Each also has its own crops, bakes, colors and twist: cross winds, sheep, twisters that gather wheat for you, lightning that turns wheat golden, night.
- **Golden gale** every few minutes; a **VIP** guest every 45th.

## Reasons to return
Bakers keep earning while away (quarter rate, up to 2 to 12 hours). A daily gift that never resets, three daily orders and a chest, one sky beast a day to befriend, a 30-entry album with three tiers, 15 outfits, three stars per world and a leaderboard of wheat gathered. There is no energy, no timer that blocks play and no penalty for missing a day.

## Code
- `game.js` boot, input, main loop, event wiring, edit mode.
- `src/data.js` all content and cost tables. `src/save.js` progress, prices, daily systems.
- `src/layout.js` the floor plan of every world: yards, fields, bridges and pad spots. Rules, routes, fences and paint all follow it.
- `src/sim.js` rules without DOM or rendering, plus the guide that points to the next useful step.
- Saves store pads by index: add new pads at the end of `PADS` and place them in `ORDER`.
- `src/models.js` toon model kit, instancing and shader. `src/view.js` scene, crops, wind, crowds, effects.
- `src/ui.js` HUD and menus. `src/audio.js` music, chimes and synthesised effects.

`game_config.json` tunes shirt color, crop amount, speed, cash and wind lines. In edit mode, drag pans and a tap changes the shirt. Progress uses `lib.saveUserGameState`; if loading fails, that visit never overwrites stored progress.
