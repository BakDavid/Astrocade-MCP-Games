# Progression

Contents: layers, levels and worlds, coins and upgrades, cards and chests, heroes, costumes, return systems, endless, pacing.

## Layers

Something should pay out on every time scale:

| Time | Reward |
|---|---|
| seconds | gates, kills, coins |
| 30 to 60 s | rank-up pick, new weapon |
| one battle (2 to 6 min) | stars, coins, next level |
| 2 to 5 battles | upgrades, chest, mission |
| 10 levels | boss, world, two chests |
| days | heroes, costumes, card levels, daily gift, endless record |

## Levels and worlds

80 levels in 8 worlds of ten, then endless Nightmare levels. Each world changes sky, water, deck, props, enemy colour, debut enemy, weapon ladder and boss. A world must look different at a glance. Levels come from a seeded generator (`makeLevel`), so a level is the same every try and content costs no download.

Stars: 3 for enough survivors, 2 for a win, 1 if Second Wind was used. Winning in a row pays 10% more each time, up to 40%. Replaying a cleared level pays 25% of the clear bonus.

## Coins and upgrades

Six upgrades in `UPGRADES`: damage, squad size, fire rate, critical, armor, coin bonus. Price is `base * grow^level`. Damage and coin bonus grow slowest (1.13, 1.15) and run to 200 and 100 levels, so there is always something to buy. Strong ones grow faster (1.2 to 1.26) and cap at 25 to 40. A clear pays `60 + 14L + 0.35L²`. The first win affords the first upgrade.

One value function per upgrade is shared by rules and menu, so shown numbers are never wrong.

## Cards and chests

Weapons and heroes level up with cards from chests plus coins: 2, 4, 8, 14, 22, 32, 45, 60, 80 cards. Weapon levels add 12% each. A chest holds coins, two weapon stacks and one hero stack, and leans on weapons the player already meets.

Chests come from every 10 stars, first boss wins (2), every third mission, daily gifts and endless milestones. None are sold.

## Heroes and costumes

Eight heroes unlock at levels 0, 5, 12, 20, 30, 40, 50 and 65. Each has one active skill (24 to 32 s) and one passive. Closest together early, when players decide whether to stay.

Costumes are looks only and unlock at total stars 0, 12, 30, 55, 85, 120, 160, 210 out of 240. That gives a reason to replay for 3 stars.

## Return systems

- **Daily gift**: seven steps, the seventh much bigger. Missing a day never resets it.
- **Missions**: three at a time, goals and pay growing.
- **Red dots** only when something can be claimed or bought right now.
- No energy, no waiting timers, no ads or purchases needed to progress.

## Endless (Last Stand)

Endless waves with the same picks, a leaderboard by enemies defeated, and one-time rewards every five waves with boss portraits along the track. The page keeps records, rewards and leaderboard together.

## Pacing reference

Bots needed 108 (stronger bot) to 123 (weaker) attempts for all 80 levels, at most 7 or 8 on one level. Keep a new game near that: some losses, no walls. A battle that takes a bot more than about 5 tries deserves a look.
