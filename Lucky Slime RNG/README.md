# Lucky Slime RNG

Portrait 3D luck game. Roll for slimes on lucky reels: a clover multiplies luck and spins again, a slime ends the chain. Slimes fight enemies for coins, coins buy upgrades and open sixteen floating islands, goop pays for rebirths.

- `game.js` boot, input, loop, events
- `src/data.js` slimes, zones, upgrades, items, events (all balance numbers)
- `src/save.js` state, economy, rolling, fusing, rebirth, quests, gifts
- `src/play.js` walking, team fights, pick-ups, reveal camera
- `src/roll.js` the reels
- `src/ui.js` HUD, menus, reveal titles
- `src/view.js` renderer, portraits, automatic detail level
- `src/world.js` sixteen island layouts; `src/scenery.js` landmarks, lamps, fences, props and flyers
- `src/heroes.js` costumes; `src/foes.js` enemies; `src/models.js` slimes and items; `src/kit.js` shapes and materials
- `src/audio.js` music and effects

Config (`game_config.json`): `luckScale`, `coinScale`, `rollSpeed`, `hood` (hero colour). Leaderboard score: rarest roll as "1 in N", higher is better.
Controls: touch joystick bottom left, drag to look, pinch to zoom; PC: WASD, Space to roll, drag, wheel. Edit mode: tap to change outfit.

Weak devices: `src/view.js` has six quality levels. The first is guessed from the device, then adjusted to the measured frame time and remembered. Levels 3 to 5 use the cheap shader (`fastMat` in `src/kit.js`), 4 and 5 also the light islands (`zoneJob(i, lite)` in `src/world.js`), which keep the same obstacles. Neighbour islands are built a few milliseconds per frame.
