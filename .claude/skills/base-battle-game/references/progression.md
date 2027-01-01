# Progression and menus

Contents: layers, levels, creature cards, upgrades, return systems, league, pages.

## Layers

| Time | Reward |
|---|---|
| seconds | pearls, kills, a new nest star |
| 20 to 40 s | upgrade card |
| one battle | stars, gems, creature cards |
| 2 to 5 battles | creature level, castle upgrade, treasure clam, mission |
| 8 levels | chief beaten, champion joins, new world |
| days | hats, league rank, daily gift |

## Levels

Five worlds of eight, the last against the chief. `makeLevel(n)` is seeded, so a level is the same every try and costs no download. New creatures arrive after clearing level 1, 3, 6, 9, 13, 18 and 23, new powers after 4, 10, 16 and 25: close together early, when players decide whether to stay.

Stars come from castle health left: over 66% gives 3, over 30% gives 2.

## Creature cards and upgrades

- Creatures level up with cards plus gems: 2, 4, 8, 14, 22, 32, 45, 60, 80 cards, +12% each. `drawCard` leans to the deck and to creatures that lag behind, so the army grows broad and counters stay possible.
- Deck of up to five creatures.
- Six castle upgrades, price `base * g^level`. A win pays `80 + 22n + 0.5n²`, a loss 30% of that, a replay of a cleared level half. Income upgrades must stay weak: diggers gain only 3% per level.
- One value function per upgrade is shared by rules and menu, so shown numbers are never wrong.

## Return systems

- **Treasure clams** from stars, chiefs, missions and gifts. None are sold.
- **Daily gift**: seven steps, the seventh much bigger. Missing a day never resets it.
- **Missions**: three at a time, each pays a clam.
- **Hats** for the whole army at 8, 20, 34, 50, 68, 88 and 108 stars out of 120. Looks only.
- **Red dots** only when something can be claimed or bought now.
- No energy, no waiting timers, no purchases needed.

## League

Endless rivals whose strength follows trophies, seven ranks, a leaderboard. It uses random worlds and chiefs, so it needs no extra content.

## Pages

- **Home**: the chosen world plays a live battle behind the menu. World name, big arrows, dots, seven level buttons plus the chief, one huge Battle button with the rival's type. Locked worlds can be browsed and show "Up ahead" with what they unlock (`ahead`, `peek` in `src/ui.js`).
- **Army, Champions, Hats**: live figure on a stage with light rays, one clear action, the choices in a grid below. Champions shows six champions ("pick 1") and six powers ("pick 2") on one screen.
- **Castle**: six upgrades with picture, value now and price.
- **Missions**: large showpiece on top, three cream cards with round pictures and progress bars.
- **Daily gifts**: today's gift large on top, a wooden board with seven days, the seventh full width.
- `more(e)` adds a bouncing arrow to any page that continues below.
