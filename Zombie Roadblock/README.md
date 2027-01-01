# Zombie Roadblock

Portrait 3D lane shooter. Drag the crew between three lanes: gates add people and power, slime cocoons hold stronger weapons, and the dead keep walking down the road.

- `game.js` starts the game, handles input, results and the draw loop.
- `src/data.js` worlds, enemies, weapons, heroes, upgrades, levels. `src/sim.js` the battle rules, no drawing.
- `src/save.js` progress, trophies, chests, missions. `src/ui.js` menus and HUD. `src/audio.js` sound.
- `src/view.js` renderer. `src/world.js` skies, ground, roadside posts. `src/models.js`, `src/boss.js`, `src/sculpt.js` characters built in code. `src/fall.js` how big zombies fall apart.

Progress: 80 campaign levels over 8 worlds, a boss each 10 levels, Boss Hunt rematches with 5 trophies per boss, Endless, weapon and hero cards, costumes, missions, daily gifts.
Creator settings: enemy health, march speed, coin reward, extra soldiers. Quality drops automatically on slow phones; add `#q0` to `#q5` to the address to force a level.
