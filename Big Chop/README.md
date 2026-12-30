# Big Chop

A portrait 3D arcade-idle game about a thumb-sized gardener who slices bus-sized vegetables and feeds hungry mice. Drag anywhere (or WASD / arrows) to walk. Stand at the lever to chop, tap or press Space to chop faster.

## Loop
- **Chop**: giant vegetables roll in on ruler rails and slices flood the cutting board. Tapping heats the blade; a full bar starts Chop Frenzy with double slices. Once a helper keeps the board full, extra chops earn tips from the crowd.
- **Carry and cook**: scoop up a wobbling tower of slices, drop it at the kitchen, bring the dishes to the counter, collect the cash.
- **Build**: stand on pads. 40 per garden, then endless Renown (+10% prices).
- **Zones**: home yard, two more yards with their own vegetable and knife, the snail post (bulk orders) and the wild patch.
- **Six gardens**, each with its own floor plan, vegetables, dishes and palette: Picnic Patch, Terracotta Court, Shell Cove, Mushroom Hollow (night), Frost Pantry (frozen vegetables) and Rainbow Orchard.
- **Surprises**: jumbo and golden vegetables, golden hour, VIP mice, slice-stealing snails, fireflies, coin purses and dewdrops lying around, and a treasure hunt every few minutes: a magpie drops up to six lost things, each pays cash, finding all of them within 75 seconds pays a bonus.

## Reasons to return
Mice keep earning while you are away. A daily gift that never resets, three daily orders and a chest, one champion vegetable a day, an album with three tiers, outfits, three stars per garden and a leaderboard of slices carried. There is no energy, no timer that blocks play and no penalty for missing a day.

## Code
- `game.js` boot, input, main loop, event wiring, edit mode.
- `src/data.js` all content and cost tables. `src/save.js` progress, prices, daily systems.
- `src/layout.js` the floor plan of every garden: yards, rails, gates and pad spots. Rules, routes, fences and paint all follow it.
- `src/sim.js` rules without DOM or rendering, plus the guide that points to the next useful step.
- Saves store pads by index: add new pads at the end of `PADS`, place them in `ORDER` and give them a spot in `layout.js`.
- `src/kit.js` toon model kit, instancing and shader. `src/veg.js` vegetables and their cut faces. `src/models.js` characters and props. `src/view.js` scene, slices, crowds, effects.
- `src/ui.js` HUD and menus. `src/audio.js` music and effects.

`game_config.json` tunes shirt color, walking speed and cash. In edit mode, drag pans and a tap changes the shirt. Progress uses `lib.saveUserGameState`; if loading fails, that visit never overwrites stored progress.
