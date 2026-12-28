# Battle design

Contents: the loop, lanes, layouts, waves, enemies, bosses, rank-ups, difficulty, fairness, feel.

## The loop

Drag left and right; the squad fires by itself. Three lanes compete for attention:

| Lane | Gives | Risk of staying |
|---|---|---|
| Gates | soldiers, fire rate, power, coins | the horde gets close |
| Statues | a stronger weapon for everyone, boosts between | no new soldiers |
| Horde (the bridge) | safety, coins, rank progress | the squad stops growing |

One squad, one position, so every gain costs something. Keep that tension in any theme.

## Layouts

`LAYOUTS` in `src/data.js` gives each of a world's ten levels a layout. Levels 1 to 3 are always classic, level 4 introduces mirror.
- **classic**: statues, horde, gates. **mirror**: swapped sides.
- **twin**: a lane of red gates that climb while shot, instead of statues. Weapon gates sit among them.
- **ambush**: a second attack replaces the gates.
- **pincer**: hordes on both sides, gates in the middle.

A new layout needs its own health curve and a check that every skill and gadget aims correctly.

**Shootable gates block shots at those behind.** So they stand 7 units apart, each weapon gate has 14 clear units in front, and a missed weapon gate hands its progress to the next. At half that spacing a small squad could not finish one.

## Waves

- 7 waves (6 on level 1), each bigger and tougher, separated by short gaps and ending in a giant.
- Blocks vary by formation: peppered, ranks, mixed, flanks, arrowheads.
- Front-rank enemies break away and sprint so there is always something close.
- A Treasure Runner carries bonus coins every second wave.
- The next group is always visible up the bridge. Never show an empty bridge.

## Enemies

Eleven types in `ENEMIES`. Each needs one job and one silhouette: grunt (mass), runner (speed), shield (soaks), bomber (explodes), splitter, ghost, slinger (ranged), brute, thief, giant, boss. Each world debuts one, most common there, and keeps earlier ones at lower rates.

**Giants** (`moveBig`) charge at close range, then swing with a circle on the ground as warning. A hit costs about 9% of the squad, so it hurts a big squad and does not end a small one.

**Bosses** (`src/boss.js`, `moveBoss`) come every tenth level. Each has 2 to 5 attacks from slam, sweep, barrage, summon, barrier. From range they throw and slam, then charge and fight hand to hand, then leap back. They rage below 45% health. Each has its own proportions, materials and a staged death (stagger, crack, knee, collapse, reward).

## Rank-ups

Kills fill a bar; each rank pauses for a pick of three. 18 perks: 7 gadgets that act alone (drone, mortar, storm, mines, saws, frost, medic) and 11 stat boosts, five ranks each with a bigger jump at five. At most four gadgets per battle. Early picks always offer a gadget, owned perks appear more often, and 12% are epic (two ranks at once). This is where most replay value comes from.

## Difficulty

- `HP` in `src/data.js` is a table of enemy toughness per level, interpolated on a log scale, with separate curves for layouts that hand out fewer upgrades. Tune the table with bots, never by guessing a formula.
- Statue cost follows the firepower players have at that level (`GUN`), not enemy health, and rises about 1.5x per step.
- **Two brakes on runaway power** in `src/sim.js`. `force`: soldiers past 100 count 65%. `answer`: a wave that never got close makes the next one tougher, up to 5x, phased in over levels 1 to 4. A struggling player is never punished.
- Skills and gadgets scale from the squad's own damage so they stay useful all game.

## Fairness

- **Rally**: heavy losses in a short time push the horde back, at most every 14 seconds.
- **Second Wind**: the first wipe brings back about a third of the best squad size. One per battle, and it limits the level to 1 star.
- Losing still pays coins earned, so the retry is stronger.

## Feel

Hit flash, puff and pop for every kill; short freeze and shake for heavy hits; slow motion on Second Wind; floating numbers only for gains; vibration by importance; music switches for bosses. Big moments get a banner with a portrait, not a sentence.
