# Hold the Bridge

A portrait 3D lane shooter. Drag (or use A/D and the arrow keys) to move a squad that fires on its own. Every second is a choice between three lanes:

- **Gates** add soldiers, fire rate, power or coins. Red gates start negative and climb while you shoot them.
- **Bronze statues** count down as they are hit. Freeing one upgrades the whole squad's weapon. Later statues give soldiers, a nuke or a freeze.
- **The bridge** carries the horde. Front-rank enemies break away and sprint. If the squad is badly hurt it rallies once every 14 seconds, and one Second Wind saves it from the first wipe.

Battles run 1 to 4 minutes in 3 to 5 growing waves. Kills fill the rank bar; every rank pauses for a pick of three (7 gadgets such as drones, saws and storms, plus stat boosts, 5 ranks each). Treasure Runners carry bonus coins, and winning in a row pays up to 40% more.

## Content
80 campaign levels in 8 worlds, then endless Nightmare levels with rising toughness. Five lane layouts, 11 enemy types, 8 bosses with telegraphed attacks, 11 weapons, 8 heroes with active skills, 8 uniforms, 6 upgrades, weapon and hero cards, chests, missions, a daily gift, and Last Stand (endless waves, the same picks, leaderboard ranked by enemies defeated).

## Code
- `game.js` boot, input, main loop, rewards.
- `src/data.js` all content tables, the difficulty curve and the level generator.
- `src/sim.js` rules only, no DOM or rendering, so levels can be simulated headlessly for balancing.
- `src/models.js` procedural character, gear and scenery geometry.
- `src/view.js` Three.js scene, instanced crowds, effects and menu portraits.
- `src/ui.js` menus and HUD. `src/save.js` progress and economy. `src/audio.js` recorded music and effects with pitch variation, ducking and a crowd bed.
- `src/sculpt.js` builds smooth character meshes on the device from blended shapes, at three detail levels.

`game_config.json` tunes enemy health, march speed, coins and extra starting soldiers. Edit mode shows the base with these sliders. Progress is saved with `lib.saveUserGameState`; if loading fails, that session never overwrites stored progress.

A win gives 3 stars with enough survivors, 2 otherwise, 1 if Second Wind was used. Every 10 stars gives a chest. First boss wins give two.
