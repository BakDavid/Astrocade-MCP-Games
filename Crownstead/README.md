# Crownstead

A portrait 3D town-defence arcade game. A young king holds a palisade town against marching goblin hordes, sweeps up their gold, and spends it on building pads.

## Play
- Drag anywhere to walk (WASD or arrows on a keyboard). The king shoots his bow by himself at the nearest enemy in range, also while walking. Each arrow passes through up to three enemies, and every rebuilt hall adds one more arrow per shot.
- Walk over coins to collect them. Stand still on a pad to pay for it.
- **Rally:** stand near a tower and it fires twice as fast. Leave the town for long during a wave and the towers wind down to a tenth of their speed; goblins near a king outside the barricades leave the road to swarm him.
- Stand by a barricade to mend it. Tap the round button (Space) for the royal power once it is charged.
- A captain comes every 5th wave, then pick one of three royal decrees. The realm's ruler comes at wave 30, and beating it opens the next realm.
- Barricades and hall are rebuilt after every wave. If the hall falls, only the wave restarts. If the king is knocked out, he drops a quarter of his coins around him.

- **Every wave is its own army:** archers, shield walls, wolf riders, bombers, catapults (stun towers from far out), balloons (fly over the walls), battering rams, war drummers (speed up the horde), tunnelers (surface inside the town) and shamans. A card announces each newcomer.
- The horde grows stronger while the town holds easily and eases off after a fall. Dark-hooded veterans join from wave 8.

## Content
Six realms with their own look, horde and ruler; 13 kinds of enemies besides them; five towers with three levels; gold mine, moon shrine, trebuchet and stables outside the walls; squires, archers and knights; rubies, 8 gear upgrades, 3 royal powers, 12 outfits; daily gift and orders, monster book, away pay, leaderboard of goblins beaten.

## Code
- `game.js` boot, input, main loop, event wiring
- `src/data.js` all content and cost tables
- `src/sim.js` rules, no DOM or drawing
- `src/save.js` progress through `lib`
- `src/models.js` procedural toon models and their shader
- `src/view.js` world, effects and camera (Three.js from jsDelivr)
- `src/ui.js` HUD and menus, `src/audio.js` sound
