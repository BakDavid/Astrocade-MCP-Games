# Polar Catch

A portrait 3D arcade-idle game. Drag anywhere (or WASD / arrows) to walk and swim. Net shoals of fish, haul them to the kitchen, carry the cooked stack to the counter, collect the cash and stand on pads to build.

## Loop
- **Net**: swim into fish to scoop them. Big and rare fish take a moment longer and are worth more portions.
- **Zones**: each bay has six. Grill yard and bay water at the start, then a second kitchen, the coral reef (more big and rare fish), the smokehouse with its own shore, and the sled dock, which loads crates in bulk instead of feeding a queue.
- **Pads**: 34 per bay (nets, fishers, belts, hotter fires, recipes, gates, reef, cashier, lighthouse, ship), then endless Renown (+10% prices).
- **Six bays** with their own fish, dishes, colors and twist: ice floes, currents, night water, sharks that bite the net.
- **Golden tide** every few minutes; a **VIP** guest every 45th.

## Reasons to return
Crew keep earning while away (quarter rate, up to 2 to 12 hours). A daily gift that never resets, three daily orders and a chest, one legendary fish a day that moves between bays, a 30-species album with three tiers, outfits for days played, three stars per bay, and a leaderboard of fish caught. There is no energy, no timer that blocks play and no penalty for missing a day.

## Code
- `game.js` boot, input, main loop, event wiring, edit mode.
- `src/data.js` all content and cost tables. `src/save.js` progress, prices, daily systems.
- `src/sim.js` rules without DOM or rendering, plus the guide that points to the next useful step.
- Saves store pads by index: add new pads at the end of `PADS` and place them in `ORDER`.
- `src/models.js` toon model kit, instancing and shader. `src/view.js` scene, crowds, stacks, effects.
- `src/ui.js` HUD and menus. `src/audio.js` music, chimes and synthesised effects.

`game_config.json` tunes coat color, fish amount, speed, cash and snowfall. In edit mode, drag pans and a tap changes the scout coat. Progress uses `lib.saveUserGameState`; if loading fails, that visit never overwrites stored progress.
