# Reef Rumble

A portrait 3D clan battle. Two coral-reef clans face each other across the sand: grow nests, let the creatures march, cast sea powers and knock down the rival shell castle.

## Play
- Tap an empty pad to build a nest or a cannon. Nests hatch their creature by themselves. Tap a nest, cannon or the castle again to raise it, up to three stars.
- Diggers bring pearls, which pay for everything. Hold the giant clams in the middle for extra pearls.
- When the card bar is full, pick one of three upgrade cards.
- Powers and champion: drag from the button onto the reef, or tap the button and then the spot. Keys 1, 2 and 3 do the same.
- Charge / Hold (Space) decides whether the army marches or gathers at home.
- After 195 seconds the Riptide starts: castles crumble, and the one with the weaker army crumbles much faster, so no battle drags on.

## Content
Five reefs with their own floor plan and eight battles each, the last against the reef's chief; 10 creatures, 6 champions, 6 powers, 8 army hats; creature levels, 6 castle upgrades, treasure clams, daily gift and missions; an endless league with trophies and a leaderboard. From the second loss in a row on a level its rival eases off by 5.5 percent per loss, up to 25 percent.

## Tactics
- Counter ring: Swift beats Ranged, Ranged beats Heavy, Heavy beats Swift (x1.75 damage, x0.55 the other way). Buildings and champions stand outside it.
- Nests of the same creature slow each other down by 45 percent each. Nests of all three types give a Full Reef: +15 percent health and attack for new hatchlings.
- A nest can be changed to another creature and keeps its stars. Green and red arrows show what counters the rival now.
- Each rival leans on one type, shown on the Battle button. Rivals pick nests and switch them to answer your army.

## Code
- `game.js` boot, input, main loop, first-battle hand
- `src/data.js` all content and curves
- `src/sim.js` rules and rival AI, no DOM or drawing
- `src/save.js` progress through `lib`
- `src/kit.js`, `src/models.js` procedural toon models and their shader
- `src/view.js` world, effects, camera and portraits (Three.js from jsDelivr)
- `src/ui.js` HUD and menus, `src/audio.js` sound

## Settings
`game_config.json`: `clanColor`, `rivalPower`, `pearlRate`, `gemScale`.

## Buildings and finale
Each building has its own shape, material and badge: castle (round, marble and gold, crown), nest (brown basket with eggs, creature type), cannon (square grey fort, cannon). When the rival castle falls, `startFilm` in `src/view.js` runs a slow-motion blast of about five seconds; a tap skips it. Build and level sounds are synthesised in `src/audio.js` (`knock`).

## Menus and music
Music loops inside each track between two matching moments (`LOOP` in `src/audio.js`), blended so there is no gap. The home map can be browsed past the current level: locked reefs show what they unlock (`ahead`, `peek` in `src/ui.js`). Daily gifts uses the `bg_gift` painting.

## Speed
- Slow work comes in small steps: `warmUp` in `game.js` and `prep` in `src/view.js` are generators. On the map they run between frames under a short veil (`travel`), and spare moments prepare the neighbouring reefs. Menu pictures are drawn a few per frame (`pic`, `stock` in `src/ui.js`).
- Reefs, seabeds, buildings and creature batches are cached; `Batch` in `src/kit.js` writes straight into its buffers and only sends what is used.
- The canvas never has more dots than the screen. `View.tune` lowers them when frames are slow, then turns on the light look (`goLite`): simpler shapes, shadows painted on the sand, no edge smoothing, fewer particles, 30 frames a second on the map. It starts there on phones with 4 GB of memory or less and is remembered in the save (`lite`). Add `?lite` to the address to see it.
