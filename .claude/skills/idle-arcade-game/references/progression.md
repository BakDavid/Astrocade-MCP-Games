# Progression

Contents: core loop, first minutes, pad ladder, zones, worlds, two currencies, reasons to return, pacing targets.

## Core loop

Gather -> carry -> process -> carry -> serve -> collect cash -> stand on a pad to build. The player does every step by hand first, then buys a helper that removes the step they are most tired of. Each purchase therefore feels like relief, and frees the player to gather, which stays the fun part and is never fully automated away.

What makes it satisfying:
- Gathering is a sweep through a dense crowd of targets, not one at a time. Big and rare targets take a moment longer and are worth far more (1, 8, 20, 60 portions).
- Stacks grow visibly on the character and at every station.
- Paying is standing still: cash streams into the pad and speeds up. Partial payment is kept, so nothing is ever lost.
- The queue looks endless, so demand is never the limit.

## First minutes (first world, bot times)

| Pad | Cost | Built at |
|---|---|---|
| Bigger net | 20 | 0:20 |
| Fisher and belt | 70, 130 | about 2:00 |
| Hotter grill | 220 | 3:20 |
| Second kitchen | 380 | 4:10 |
| Next net | 480 | 5:10 |

So: the first purchase within half a minute, the first automation around two minutes, the first new area before five. A guide arrow points to the next useful step until the first three pads are built, and afterwards only when the player stands idle. There is no text tutorial.

## Pad ladder

- 34 pads per world in the first world's prices: 20 up to 16,000. The next few pads cost roughly 1.2 to 1.8 times the last, with cheap ones mixed in so there is often a quick win near.
- Up to three pads are offered at once, so the player chooses. Before the first gate, keep it simpler.
- Types: capacity, helper, belt, faster station (two levels), better recipe (+50% price), new area, cashier, landmark, ship. The same spot is reused for later levels of the same pad.
- After the last pad comes endless Renown: +10% prices, each costing 1.32 times the last. There is always something to buy.
- In the save, pads are stored by index. Append new ones to the end of `PADS` and place them with `ORDER`, or existing players' progress breaks.

## Zones inside a world

Polar Catch has six: grill yard, bay water, second kitchen, coral reef, smokehouse, sled dock. Each one changes something:
- a pricier product (second kitchen: about 3 times the first)
- a richer gathering ground (reef: more big and rare fish)
- its own shore and queue (smokehouse)
- different demand (sled dock: bulk crates instead of a queue)

Show the locked area behind a gate from early on, so the player can see what they are saving for.

## Worlds

Six, each about 5.5 times the prices of the last, with costs also growing by a stretch factor: 1, 1.9, 3.1, 4.8, 7, 10. Each world has its own targets, products, palette, weather and one twist (floes, currents, night, sharks). Twists annoy or excite but never destroy progress. Earlier worlds keep earning.

## Two currencies

- **Cash** (soft): pads only, inflates by world. Format with K, M, B, T.
- **Pearls** (hard, earned only by playing): permanent upgrades and outfits, carried across worlds. Sources: levels (2, plus 5 every fifth level), stars, daily orders, gifts, the album, legends, VIPs.

Permanent upgrades have 8 to 20 levels and start at 4 to 6 pearls, so the first one is affordable in the first session. Groups: the captain (speed, reach, load), the crew (speed, away pay), fortune (cash, rare chance).

## Moments that break the rhythm

- A golden tide every couple of minutes: a short burst of high-value targets.
- A VIP guest every 45th.
- One legendary creature per day, needing a short chase.

## Reasons to come back

- **Away pay**: quarter rate for up to 2 hours, up to 12 with upgrades. Show it as a warm welcome. Hold the clock until it is collected, so closing the game cannot lose it.
- **Daily gift**: seven steps that wait for the player. A missed day never resets them.
- **Three daily orders** and a chest for finishing all three.
- **One legend per day**, moving between opened worlds.
- **Album**: 30 species, three tiers each, permanent +1% cash per tier claimed.
- **Outfits** at 2, 4, 7 and 14 days played; one for catching every legend.
- **Stars** per world at 400, 2,500 and 12,000 served, and a leaderboard on lifetime catch.

Put a red dot on the HUD button whenever something can be claimed.

## Pacing targets

- The bot finishes a world in roughly 45 to 55 minutes, and all six in about 5 hours.
- A pad about every 1 to 3 minutes. A gap over 5 minutes is a hole: add a cheaper pad, or raise income there.
- Every world should finish with no stuck reports.
- If tuning, change the cost table first and rates second, then rerun every world, since prices carry forward.
