# Battle design

Contents: the loop, base, counters, rival AI, maps, powers and champion, cards, ending, difficulty, tutorial.

## The loop

Two bases face each other up a portrait map, player at the bottom. Diggers bring pearls; pearls buy nests, cannons, upgrades and swaps. Nests hatch creatures that march and fight alone. A battle lasts one to four minutes.

The player always has one of these to decide: build or upgrade, which type, hold or charge, where to cast. Keep the hands busy with choices, not with steering units.

## Base

Four nest pads, two cannon pads, one castle, all upgradable to three stars. Tap an empty pad to build, a building to upgrade it or change the nest to another creature. A changed nest keeps its stars, so adapting never feels like a loss. The game slows to a quarter while a panel is open and to about half while aiming a power.

A giant clam in the middle pays the side that holds it. It pulls both armies into a fight early.

## Counters (the cure for spam)

`TYPES`, `vs`, `CROWD`, `TRIO` in `src/data.js`:
- Ring of three: Swift beats Ranged beats Heavy beats Swift. x1.75 damage one way, x0.55 the other. Buildings and champions stand outside it.
- Nests of the same creature slow each other by 45% each.
- All three types at once: +15% health and attack.
- Green and red arrows in the build panel show what counters the rival now; three type badges under each health bar show who has what.

All four are needed. Check with the bot: at skill .7 the mixed army finished 40 levels in 72 battles with no level failed. Spamming one creature took 118 to 171 and got stuck on 1 to 3 levels. A new game should show a gap like that.

## Rival AI

`think` and `choose` in `src/sim.js`. The rival plays by the same rules as the player. `wit` (0 to 1, rising with level) sets how well it picks. It leans on one type, shown on the Battle button beforehand, and later swaps nests to answer the player's army, with a "Rival adapts!" message so it feels fair.

## Maps

Each world needs its own floor plan and hazard, not a recolour: one wide lane; two lanes with two clams; crossing path with hot vents; a cannon to capture; currents that push armies. Lanes, rocks, clams and hazards are data in `REEFS`, so rules and drawing share them.

## Powers and champion

Six powers, bring two. Each does a different job: blast, heal, trap, area rain, chain hits, freeze. Drag from the button or tap then tap. Cooldown 20 to 30 s, first use after 9 s.

One champion every 55 s, first after 32 s. World bosses join as champions once beaten: the boss is also the reward.

## Cards

Kills and time fill a bar; pick one of three, one reroll per battle. Cards for a creature appear only when it has a nest. Each creature has one trait card that changes how it plays.

## Ending

After 195 s the Riptide makes both castles crumble, much faster for the weaker army. No battle drags on, and the stronger side wins it.

## Difficulty

`powerAt` in `src/data.js` is the rival strength curve, eased at the start. Bosses get a slightly weaker army and a tougher castle. `mercyAt`: from the second loss in a row the rival eases off 5.5% per loss, at most 25%, and the result page says which type to answer with. Tune with bots, never by feel.

## Tutorial

`guide` in `game.js`, with `UI.hand` and `UI.ringCard` in `src/ui.js`. No text pages; a hand points at the next useful tap and leaves once it is done.

| Battle | Teaches | Made easy by |
|---|---|---|
| 1 | build a nest, drag a power, pick a card, upgrade | weak castle, slow rival, one power |
| 2 | who beats who (one picture card) | rival's type shown before the battle |
| 3 | the champion | hand appears when it is ready |

Rules: point at what the player can afford now, prefer the option with the green arrow, one step at a time, stop when the player has done it once. Following only the hand must win battle 1.
