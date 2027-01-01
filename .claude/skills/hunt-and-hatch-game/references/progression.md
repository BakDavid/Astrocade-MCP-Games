# Luck, economy, reasons to return

Contents: luck, economy, costs, rebirth, collection, return systems, tuning.

All numbers live in `src/data.js`, all rules in `src/save.js`.

## Luck

- Each die collected multiplies luck by 1 to 6; golden count double, rainbow four times. 3 dice at the start, 8 plus extras at the end. Multiplying is the point: one more die is always felt.
- Final score = luck x a random long tail (`rollEgg`): half of all eggs get about 1.7 times the luck, one in a hundred about forty times. A weak round can still explode.
- The score picks one of nine sizes: needed score 1, 12, 80, 600, 6 000, 80 000, 2 million, 150 million, 50 billion; pay x1 to x40. Each tier is about 1.6 times the pay of the one before.
- Eight mutations roll separately, pay x2 to x30, helped a little by luck and a lot by sky events.
- "1 in N" = species odds x score x mutation odds. It is one number players compare, and it is the leaderboard.

## Economy

- Animals pay per second. Zone pay grows 6 times per zone, tool cost about 25 to 30 times. Sizes, mutations, food, pens and finished zones fill the gap.
- Pens are limited (4 to 12). The weakest animal is sold when a better one arrives, so an early catch is never a burden and the player never has to tidy up.
- A catch also pays 12 seconds of its income at once, so the reward is felt immediately.

| Sink | Why |
|---|---|
| 10 rifles | next zone and dice: the main goal |
| Golden dice, magnet, extra die | make the skill part better |
| Food | endless income upgrade |
| Night shift | 2 to 12 hours offline |
| Pens | more animals |
| Outfits | premium currency only |

## Rebirth

Opens at the fifth rifle and moves one rifle further each time. Resets cash, rifles, upgrades and zoo; keeps collection, outfits, clovers, and the night shift. Gives double income, 1.5 times luck, one die (up to five times) and 50 clovers. Bot times:

| Dice collected | First | Fifth | Seventh |
|---|---|---|---|
| 40% | 21 to 25 min | 111 to 121 | not within 4 hours |
| 70% | 13 to 20 | 77 to 94 | 191 to 217 |
| 90% | 15 to 16 | 68 to 70 | 147 to 169 |

The first tools come at about 2, 5 and 10 minutes.

## Collection

40 animals, 5 per zone, the fifth a legend with its own horn call. Silhouettes until found. A finished zone pays +10% income for good. New mutation, new size and new species each pay clovers, so old zones keep some value.

## Return systems

No energy, no timer that blocks play, no punishment for a missed day.

| System | Detail |
|---|---|
| Offline pay | 40% of income, capped by night shift |
| Daily gift | 7 steps, never resets |
| Wanted animal | one a day, from a zone the player can reach |
| Sky events | shared clock, 100 seconds in every 4 minutes, next one announced |
| Quests | three at a time, new ones at once |
| Mini games | first round of each per day pays double |
| Petting | every 90 seconds per animal |
| Leaderboard | rarest catch |

Sky events come from the wall clock, so everybody sees the same without a server.

## Tuning

`node .claude/skills/hunt-and-hatch-game/scripts/bot.mjs "<game>" 4 .7` prints when each tool and rebirth is reached and which sizes appear. Run .4 and .9 as well: weak players must still advance. The bot shoots every 21 seconds without menus or mini games, so people are slower. Look for long gaps between purchases and for tools where every egg is the same size.
