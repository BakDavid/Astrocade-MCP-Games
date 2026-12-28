# Hold the Bridge

A portrait 3D lane shooter. Drag (or use A/D and the arrow keys) to move a squad that fires on its own. Every second is a choice between three lanes:

- **Gates** add soldiers, fire rate, power or coins. Red gates start negative and climb while you shoot them.
- **Bronze statues** count down as they are hit. Every step costs about 1.5 times the last: weapons for the whole squad, with boosts in between (fire rate, damage, crit, soldiers, hero skill, shield, bomb, freeze).
- **The bridge** carries the horde. Front-rank enemies break away and sprint. If the squad is badly hurt it rallies once every 14 seconds, and one Second Wind saves it from the first wipe.

Battles run 2 to 6 minutes in 6 or 7 growing waves. Kills fill the rank bar; every rank pauses for a pick of three (7 gadgets such as drones, saws and storms, plus stat boosts, 5 ranks each). Treasure Runners carry bonus coins, and winning in a row pays up to 40% more.

## Content
80 campaign levels in 8 worlds, then endless Nightmare levels with rising toughness. Five lane layouts, 11 enemy types, 8 bosses with telegraphed attacks, 11 weapons, 8 heroes with active skills, 8 squad costumes (cosmetic, unlocked with stars), 6 upgrades, weapon and hero cards, chests, missions, a daily gift, and Last Stand (endless waves, the same picks, leaderboard ranked by enemies defeated).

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

## Interface art
`ui_icons` is one 8 x 4 atlas of painted icons (order listed in `ICONS` in `src/ui.js`), used by the menus and by the gate labels. `chest_closed` and `chest_open` are used by the chest opening. Text uses Lilita One from jsDelivr with a system fallback.
The game waits on a Play button once loaded. Menu pages scroll by touch or by dragging with a mouse; worlds change with the arrows or a swipe, and locked worlds can be previewed. The Endless page keeps records, one-time rewards every five waves (`mile` in `src/save.js`) and the leaderboard.

Bosses live in `src/boss.js`: eight sculpted characters with their own proportions and surface materials on one spring-driven rig (elbows, wrist, legs, head, jaw, cape). At range they throw and slam; then they charge the squad and fight it hand to hand (`moveBoss` in `src/sim.js`) before leaping back. `boss_faces` holds their pre-rendered menu portraits: render it again if a model changes. Enemy toughness per level is the `HP` table in `src/data.js`. Club giants charge and hammer the squad (`moveBig`). Two rules in `src/sim.js` keep a full squad under pressure: soldiers past 100 add firepower at a lower rate (`force`), and a wave that never got close makes the next one tougher, up to a limit (`answer`).

Graphics: `STEPS` in `src/view.js` lists six detail levels. The game guesses one from the device, times a few frames behind the loading screen (`bench`) and steps down in play if the frame rate drops (`pace`). Lighter models come from `simplify` in `src/sculpt.js` and are swapped in between fights. Open the page with `#q0` to `#q5` to force a level.

Controls: drag, or A / D / arrow keys to move; tap the hero button or Space for the skill; Esc pauses. Tips follow the input in use (`body.pc`).
