// All content tables: worlds, weapons, heroes, zombies, upgrades, boss trophies and the level generator.
export const LANE = { left: -3.95, mid: 0, right: 3.95 };

// power is damage per second per survivor. keep is how much of a shot survives each kill. The crew always wears warm colors.
export const WEAPONS = [
  { id: 'pistol',  name: 'Nailer',      power: 2.2, rate: 3.2, range: 20, speed: 34, spread: .02, keep: .5, color: 0xffe08a, uniform: 0xff8a1f },
  { id: 'rifle',   name: 'Hunter',      power: 3.8, rate: 5,   range: 22, speed: 40, spread: .02, keep: .6, color: 0xffd23f, uniform: 0xff7a1a },
  { id: 'shotgun', name: 'Boomstick',   power: 5.6, rate: 2.6, range: 17, speed: 34, spread: .13, keep: .6, color: 0xffb04a, uniform: 0xf2503a, shots: 1.7 },
  { id: 'minigun', name: 'Chaingun',    power: 7.2, rate: 9,   range: 23, speed: 44, spread: .045, keep: .65, color: 0xfff07a, uniform: 0xff9d1a },
  { id: 'flamer',  name: 'Torcher',     power: 9.5, rate: 8, range: 15, speed: 22, spread: .1, keep: .85, color: 0xff8a2a, uniform: 0xe8442a, wide: .5 },
  { id: 'frost',   name: 'Slush Cannon', power: 9,  rate: 5,   range: 22, speed: 34, spread: .03, keep: .7, color: 0x8ff0ff, uniform: 0xff6f91, slow: 1.6 },
  { id: 'laser',   name: 'UV Beam',     power: 12,  rate: 7,   range: 27, speed: 58, spread: .012, keep: .9, color: 0xd27bff, uniform: 0xffb51f },
  { id: 'rocket',  name: 'Fireworks',   power: 13,  rate: 2.6, range: 25, speed: 30, spread: .03, keep: 0, color: 0xff5f8a, uniform: 0xf04438, splash: 1.5 },
  { id: 'tesla',   name: 'Shock Coil',  power: 18,  rate: 5,   range: 23, speed: 48, spread: .03, keep: .6, color: 0x9fd8ff, uniform: 0xff8f2a, chain: 3 },
  { id: 'plasma',  name: 'Goo Blaster', power: 25,  rate: 5,   range: 27, speed: 42, spread: .03, keep: .8, color: 0xff5fd8, uniform: 0xff6a3a, splash: .8 },
  { id: 'rail',    name: 'Golden Gun',  power: 34,  rate: 4,   range: 36, speed: 80, spread: .006, keep: 1, color: 0xffe35c, uniform: 0xffc21f },
];
export const WI = Object.fromEntries(WEAPONS.map((w, i) => [w.id, i]));

export const ENEMIES = {
  grunt:   { hp: 1,   speed: 1,   r: .27, scale: 1,    kills: 1, coin: 1 },
  runner:  { hp: .8,  speed: 2.3, r: .25, scale: .94,  kills: 1, coin: 1 },
  crawler: { hp: .7,  speed: 1.7, r: .27, scale: 1,    kills: 1, coin: 1 },
  shield:  { hp: 4,   speed: .95, r: .32, scale: 1.12, kills: 1, coin: 2 },
  bomber:  { hp: 1.6, speed: 1.1, r: .32, scale: 1.1,  kills: 4, coin: 2 },
  splitter:{ hp: 2.5, speed: .95, r: .36, scale: 1.3,  kills: 2, coin: 2 },
  digger:  { hp: 1.8, speed: 1.2, r: .27, scale: 1.05, kills: 1, coin: 2 },
  spitter: { hp: 1.8, speed: .9,  r: .28, scale: 1.08, kills: 1, coin: 2 },
  screamer:{ hp: 3,   speed: .9,  r: .3,  scale: 1.2,  kills: 1, coin: 3 },
  brute:   { hp: 16,  speed: .85, r: .5,  scale: 1.85, kills: 3, coin: 6 },
  turned:  { hp: 1.3, speed: 1.1, r: .3,  scale: 1.08, kills: 1, coin: 0 },   // a bitten survivor: shoot to cure
  roller:  { hp: 7,   speed: 1,   r: .62, scale: 1,    kills: 2, coin: 0 },   // something heavy a boss sent rolling
  thief:   { hp: 26,  speed: 1,   r: .42, scale: 1.35, kills: 0, coin: 0 },
  giant:   { hp: 85,  speed: .8,  r: .95, scale: 3.4,  kills: 3, coin: 30, big: true },
  champ:   { hp: 190, speed: .85, r: 1.1, scale: 4.1,  kills: 4, coin: 70, big: true },
  boss:    { hp: 350, speed: .8,  r: 1.3, scale: 4.5,  kills: 4, coin: 120, big: true },
};

// bend is the shape of the road ahead: x sideways curve, y drop toward the horizon, z width of an S-curve. order gives each
// world its own run of lane layouts. extra is the attack a boss learns in its second phase.
export const WORLDS = [
  { name: 'Maple Street',   fresh: 'runner',  boss: 'Butcher Bo', champ: 'Big Earl', attacks: ['slam', 'summon'], extra: 'roll', prop: 'suburb', ground: 0, bend: { x: .0012, y: .0050, z: .5 },
    sky: 0x1b1750, fog: 0x7a4a9a, glow: 0xffb45a, land: 0x2f6b4a, land2: 0x4f9a55, deck: 0x6a6684, deck2: 0x55516e, rail: 0xf2ecff, enemy: 0x4d74e0, skin: 0x9be04e, bossC: 0x8fce52, order: ['classic', 'classic', 'classic', 'mirror', 'ambush', 'pincer', 'mirror', 'twin', 'flank', 'classic'] },
  { name: 'Mega Mall',      fresh: 'shield',  boss: 'Mr. Cuddles', champ: 'Greeter Greg', attacks: ['barrage', 'summon'], extra: 'roll', prop: 'mall', ground: 3, bend: { x: -.0030, y: .0046, z: 0 },
    sky: 0x331a5c, fog: 0xd8607a, glow: 0xff6fd0, land: 0x3a3358, land2: 0x4b4470, deck: 0x8d83a6, deck2: 0x756b90, rail: 0xffc62e, enemy: 0xb84ae0, skin: 0x9adf70, bossC: 0xd98a5a, order: ['mirror', 'classic', 'flank', 'twin', 'mirror', 'ambush', 'classic', 'pincer', 'twin', 'mirror'] },
  { name: 'Toxic Works',    fresh: 'bomber',  boss: 'Doctor Sludge', champ: 'Leaky Lou', attacks: ['pool', 'sweep'], extra: 'summon', prop: 'toxic', ground: 1, bend: { x: .0030, y: .0040, z: 0 },
    sky: 0x0f2f3a, fog: 0x3f8a5a, glow: 0xb6ff3a, land: 0x3f9a1a, land2: 0xa8f03a, deck: 0x6d7a84, deck2: 0x56626c, rail: 0xffb52e, enemy: 0x2f8fa8, skin: 0xc9f05a, bossC: 0x9ae04a, order: ['classic', 'flankr', 'mirror', 'pincer', 'classic', 'twin', 'ambush', 'mirror', 'flank', 'classic'] },
  { name: 'Creepy Carnival', fresh: 'splitter', boss: 'Giggles', champ: 'Strongman Stan', attacks: ['barrage', 'sweep', 'summon'], extra: 'roll', prop: 'carnival', ground: 0, bend: { x: 0, y: .0052, z: 1.7 },
    sky: 0x220f4a, fog: 0x8a2f8f, glow: 0xffd23f, land: 0x3f3a78, land2: 0x5a4f9a, deck: 0xb8875a, deck2: 0x97683f, rail: 0xff3f6a, enemy: 0x2fb3c4, skin: 0xa6e25e, bossC: 0xe8f0d8, order: ['twin', 'mirror', 'ambush', 'flank', 'classic', 'pincer', 'flankr', 'mirror', 'classic', 'mirror'] },
  { name: 'Frostbite Pass', fresh: 'digger',  boss: 'Slapshot', champ: 'Cold Carl', attacks: ['roll', 'slam', 'barrier'], extra: 'sweep', prop: 'snow', ground: 2, bend: { x: -.0022, y: .0030, z: 1.0 },
    sky: 0x123062, fog: 0x7fb4e0, glow: 0x8ff0ff, land: 0xb9d8f2, land2: 0xe6f5ff, deck: 0x93a8c4, deck2: 0x7b90ae, rail: 0xb06a3f, enemy: 0x3a59c8, skin: 0x8fe0d0, bossC: 0x9fd8e0, order: ['flank', 'classic', 'twin', 'mirror', 'pincer', 'classic', 'ambush', 'flankr', 'mirror', 'classic'] },
  { name: 'Drowned Docks',  fresh: 'spitter', boss: 'Old Ironside', champ: 'Barnacle Bob', attacks: ['pool', 'slam', 'sweep'], extra: 'summon', prop: 'docks', ground: 1, bend: { x: .0016, y: .0036, z: -1.4 },
    sky: 0x0c2446, fog: 0x2f7f9a, glow: 0x5affd8, land: 0x0f4a6a, land2: 0x2f9ab0, deck: 0xa8845f, deck2: 0x876645, rail: 0xd8c49a, enemy: 0x5a5fd0, skin: 0x6fdcae, bossC: 0x6fc8a0, order: ['mirror', 'twin', 'flankr', 'classic', 'mirror', 'flank', 'pincer', 'ambush', 'twin', 'mirror'] },
  { name: 'Dead Downtown',  fresh: 'brute',   boss: 'The Wrecker', champ: 'Taxi Tony', attacks: ['slam', 'barrage', 'barrier'], extra: 'roll', prop: 'city', ground: 3, bend: { x: -.0036, y: .0044, z: .6 },
    sky: 0x14133a, fog: 0x4a3f9a, glow: 0x4fe6ff, land: 0x25224a, land2: 0x3a3570, deck: 0x5f6484, deck2: 0x4c506e, rail: 0xff9a2a, enemy: 0x3f9f7a, skin: 0xb4dd6a, bossC: 0x9ccf62, order: ['pincer', 'classic', 'ambush', 'twin', 'flank', 'mirror', 'classic', 'flankr', 'pincer', 'classic'] },
  { name: 'Necropolis',     fresh: 'screamer', boss: 'The Rot King', champ: 'Sir Rattles', attacks: ['sweep', 'slam', 'summon', 'pool', 'barrier'], extra: 'roll', prop: 'crypt', ground: 4, bend: { x: .0010, y: .0034, z: 2.2 },
    sky: 0x1a0a30, fog: 0x5a2a8a, glow: 0xc77bff, land: 0x180a30, land2: 0x6a2fb0, deck: 0x8f86a6, deck2: 0x736a8c, rail: 0xe9dfc8, enemy: 0x7a3fd0, skin: 0xc6e6a8, bossC: 0x9fd07a, order: ['classic', 'pincer', 'flank', 'mirror', 'twin', 'ambush', 'flankr', 'pincer', 'mirror', 'classic'] },
];
export const LEVELS_PER_WORLD = 10;
export const CAMPAIGN = WORLDS.length * LEVELS_PER_WORLD;

export const HEROES = [
  { id: 'rosa',   name: 'Rosa',   unlock: 0,  skill: 'Monster Truck', cd: 24, color: 0xe8402f, hair: 0x5a2a1c, passive: 'dmg',  text: 'A monster truck flattens the road' },
  { id: 'scoops', name: 'Scoops', unlock: 5,  skill: 'Deep Freeze',   cd: 26, color: 0x4fc9ee, hair: 0xfff2f8, passive: 'crit', text: 'Freezes every zombie' },
  { id: 'doc',    name: 'Doc',    unlock: 12, skill: 'Cure Bomb',     cd: 30, color: 0x46c26a, hair: 0xd8d8e8, passive: 'men',  text: 'Turns zombies back into crew' },
  { id: 'blaze',  name: 'Blaze',  unlock: 20, skill: 'Firewall',      cd: 26, color: 0xf2b41f, hair: 0xd8301f, passive: 'rate', text: 'Burns a line across the road' },
  { id: 'sparks', name: 'Sparks', unlock: 30, skill: 'Chain Shock',   cd: 24, color: 0x6a5cf0, hair: 0xffe04a, passive: 'dmg',  text: 'Lightning leaps between zombies' },
  { id: 'ox',     name: 'Ox',     unlock: 40, skill: 'Riot Dome',     cd: 30, color: 0x3f5fae, hair: 0x30343c, passive: 'men',  text: 'Nothing gets through' },
  { id: 'dash',   name: 'Dash',   unlock: 50, skill: 'Adrenaline',    cd: 28, color: 0xff4fa0, hair: 0x35e0d0, passive: 'rate', text: 'Triple fire rate' },
  { id: 'nova',   name: 'Prof. Nova', unlock: 65, skill: 'Black Hole', cd: 32, color: 0xf4f0ff, hair: 0xb06bff, passive: 'crit', text: 'Crushes everything it pulls in' },
];
export const HI = Object.fromEntries(HEROES.map((h, i) => [h.id, i]));

// Coin upgrades. The value functions are the single source of truth for sim and UI.
export const UPGRADES = [
  { id: 'dmg',  name: 'Damage',      max: 200, base: 60,  grow: 1.13, val: l => 1 + l * .07,  show: l => '+' + Math.round(l * 7) + '%' },
  { id: 'men',  name: 'Crew size',   max: 40,  base: 90,  grow: 1.24, val: l => 3 + l,         show: l => String(3 + l) },
  { id: 'turret', name: 'Turrets',   max: 40,  base: 100, grow: 1.21, val: l => l ? .05 + l * .009 : 0, show: l => l ? (l >= 12 ? '2' : '1') + ' \u00b7 ' + Math.round(5 + l * .9) + '%' : 'None' },
  { id: 'wall', name: 'Barricade',   max: 50,  base: 80,  grow: 1.18, val: l => 4 + l * 2,     show: l => String(4 + l * 2) },
  { id: 'rate', name: 'Fire rate',   max: 40,  base: 80,  grow: 1.2,  val: l => 1 + l * .025, show: l => '+' + (l * 2.5).toFixed(l % 2 ? 1 : 0) + '%' },
  { id: 'crit', name: 'Critical',    max: 30,  base: 110, grow: 1.23, val: l => l * .015,     show: l => (l * 1.5).toFixed(l % 2 ? 1 : 0) + '%' },
  { id: 'armor', name: 'Armor',      max: 25,  base: 120, grow: 1.26, val: l => l * .02,      show: l => (l * 2) + '%' },
  { id: 'loot', name: 'Coin bonus',  max: 100, base: 70,  grow: 1.15, val: l => 1 + l * .05,  show: l => '+' + (l * 5) + '%' },
];
// Boss trophies: the campaign win hangs a bronze one, tougher rematches in Boss Hunt raise it. Each tier adds a lasting bonus.
export const TROPHIES = [
  { stat: 'dmg', per: .05 }, { stat: 'men', per: 2 }, { stat: 'rate', per: .04 }, { stat: 'loot', per: .1 },
  { stat: 'armor', per: .02 }, { stat: 'crit', per: .02 }, { stat: 'wall', per: 6 }, { stat: 'dmg', per: .1 },
];
export const TIERS = 5;
export const huntLevel = (w, tier) => (w + 1) * 10 + (tier - 1) * (6 + w);   // tier 2 and up
export const huntCoins = (w, tier) => Math.round((200 + 260 * w) * (1 + tier * .5) / 10) * 10;
export const upCost = (u, l) => Math.round(u.base * Math.pow(u.grow, l) / 5) * 5;
export const UI_ = Object.fromEntries(UPGRADES.map((u, i) => [u.id, i]));

// Card collection (weapons and heroes).
export const cardsNeed = l => [2, 4, 8, 14, 22, 32, 45, 60, 80][l - 1] || 80 + (l - 9) * 25;
export const cardsCost = l => Math.round(120 * Math.pow(1.55, l - 1) / 10) * 10;
export const weaponMul = l => 1 + (l - 1) * .12;
export const heroPassive = (h, l) => ({ dmg: .08, crit: .02, men: 2, rate: .04 })[h.passive] * (1 + (l - 1) * .5);
export const heroSkillMul = l => 1 + (l - 1) * .22;

export const UNIFORMS = [
  { name: 'Road Crew',    stars: 0,   color: null, a: '#ffd58a', b: '#b8481a' },
  { name: 'Shark Attack', stars: 12,  color: 0x4f8fe0, a: '#bff0ff', b: '#1f5fb8' },
  { name: 'Quarterbacks', stars: 30,  color: 0xe8342f, a: '#ffe08a', b: '#a81d2c' },
  { name: 'Night Chefs',  stars: 55,  color: 0xffffff, a: '#ffc6a0', b: '#c2402c' },
  { name: 'Hazmat Team',  stars: 85,  color: 0xffd21f, a: '#c8ff9a', b: '#3a7a1c' },
  { name: 'Pumpkin Heads', stars: 120, color: 0xff7a14, a: '#d0a6ff', b: '#4a1f8a' },
  { name: 'Moonwalkers',  stars: 160, color: 0xf2f5ff, a: '#8fb8ff', b: '#2a2a7a' },
  { name: 'Vampire Lords', stars: 210, color: 0xb01230, a: '#ff9db0', b: '#3a0a3a' },
];

// Rank-up picks. Gadgets (g) fight on their own; each perk has five ranks and the fifth is a big jump.
export const PERKS = [
  { id: 'drone',  g: 1, name: 'Gun Drone',  text: 'Hunts zombies' },
  { id: 'mortar', g: 1, name: 'Mortar',     text: 'Shells the horde' },
  { id: 'storm',  g: 1, name: 'Storm',      text: 'Lightning strikes' },
  { id: 'mine',   g: 1, name: 'Mines',      text: 'Blow up on touch' },
  { id: 'saw',    g: 1, name: 'Saw Ring',   text: 'Guards the crew' },
  { id: 'frost',  g: 1, name: 'Cryo Blast', text: 'Slows close zombies' },
  { id: 'medic',  g: 1, name: 'Medic',      text: 'Adds crew' },
  { id: 'dmg',    name: 'Damage',       per: 25 },
  { id: 'rate',   name: 'Fire Rate',    per: 18 },
  { id: 'men',    name: 'Recruits',     per: 18 },
  { id: 'crit',   name: 'Critical',     per: 10 },
  { id: 'gate',   name: 'Gate Bonus',   per: 1, unit: '' },
  { id: 'armor',  name: 'Armor',        per: 10 },
  { id: 'pierce', name: 'Piercing',     text: 'Shots pass through' },
  { id: 'boom',   name: 'Explosive',    text: 'Kills can explode' },
  { id: 'skill',  name: 'Hero Charge',  per: 30 },
  { id: 'wall',   name: 'Barricade',    text: 'Repairs and grows' },
  { id: 'cure',   name: 'Antidote',     text: 'More bitten come back' },
  { id: 'chisel', name: 'Cocoon Smash', per: 50 },
  { id: 'giant',  name: 'Boss Slayer', per: 40 },
];

export const MISSIONS = [
  { id: 'kills',   text: n => `Drop ${n} zombies`,   base: 400, step: 1.35 },
  { id: 'gates',   text: n => `Pass ${n} gates`,       base: 40,  step: 1.25 },
  { id: 'statues', text: n => `Burst ${n} cocoons`,     base: 6,   step: 1.25 },
  { id: 'giants',  text: n => `Topple ${n} giants`,    base: 4,   step: 1.25 },
  { id: 'skills',  text: n => `Use ${n} hero skills`,  base: 6,   step: 1.2 },
  { id: 'cured',   text: n => `Cure ${n} bitten`,      base: 15,  step: 1.25 },
  { id: 'wins',    text: n => `Win ${n} levels`,       base: 3,   step: 1.2 },
];
export const missionGoal = (m, tier) => { const v = m.base * Math.pow(m.step, Math.min(tier, 12)); return v > 100 ? Math.round(v / 50) * 50 : Math.round(v); };
export const missionCoins = tier => 150 + tier * 60;

export const DAILY = [ { coins: 200 }, { coins: 350 }, { chest: 1 }, { coins: 600 }, { coins: 900 }, { chest: 1 }, { chest: 2, coins: 1500 } ];

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Weapon ladders: each world favors a different arsenal.
const LADDERS = [
  ['rifle', 'minigun', 'rocket'],
  ['shotgun', 'minigun', 'laser'],
  ['rifle', 'flamer', 'rocket'],
  ['shotgun', 'frost', 'laser', 'tesla'],
  ['rifle', 'flamer', 'laser', 'tesla'],
  ['minigun', 'frost', 'rocket', 'plasma'],
  ['minigun', 'laser', 'tesla', 'plasma'],
  ['minigun', 'laser', 'plasma', 'rail'],
];

export const clearCoins = L => Math.round((60 + 14 * L + .35 * L * L) / 5) * 5;
// Enemy toughness, measured by bots playing every kind of level until a fair fight was found. Interpolated on a log scale.
// Two-front and charge-gate levels hand out fewer upgrades, so they follow their own curves.
const HP = {
  main:   [[1, 5], [2, 4], [3, 11], [4, 14], [5, 18], [7, 34], [10, 27], [14, 105], [20, 112], [25, 330], [30, 460], [40, 980], [50, 1450], [60, 2100], [80, 3000]],
  pincer: [[6, 20], [16, 80], [26, 270], [36, 560], [46, 760], [56, 980], [66, 1900], [80, 2700]],
  flank:  [[9, 40], [13, 72], [22, 190], [30, 480], [40, 900], [50, 1250], [60, 1800], [80, 2700]],
  twin:   [[8, 6.5], [18, 21], [28, 75], [38, 105], [48, 145], [58, 240], [68, 390], [80, 430]],
};
function along(t, L) { const n = t.length - 1; if (L >= t[n][0]) return t[n][1] * Math.pow(1.03, L - t[n][0]); if (L <= t[0][0]) return t[0][1]; let i = 0; while (t[i + 1][0] < L) i++; const [a, x] = t[i], [b, y] = t[i + 1]; return x * Math.pow(y / x, (L - a) / (b - a)); }
// Raid levels swap the gate lane for a second attack, so their horde is thinner-skinned.
const hpAt = (L, layout) => along(HP[layout === 'flankr' ? 'flank' : layout] || HP.main, L) * (1 + Math.max(0, Math.min(1, (L - 4) / 6))) * (layout === 'ambush' ? (1 - .54 * Math.min(1, L / 17)) * (1 - .2 * Math.max(0, Math.min(1, (L - 45) / 10)) - .15 * Math.max(0, Math.min(1, (L - 60) / 9))) : 1);

// Statue toughness follows the firepower a player normally has at that level, not how tough the enemies are.
const GUN = [[1, 1.4], [5, 2.6], [10, 4.4], [20, 9], [30, 15], [40, 22], [50, 30], [60, 40], [80, 58]];
export const statueHp = L => along(GUN, L);

// Everything the simulation needs for one level. L starts at 1 and may exceed the campaign (nightmare).
export function makeLevel(L, opts = {}) {
  const r = rng(L * 7919 + (opts.seed || 0));
  const wi = opts.world !== undefined ? opts.world : Math.floor((L - 1) / LEVELS_PER_WORLD) % WORLDS.length;
  const step = (L - 1) % LEVELS_PER_WORLD;            // 0..9 inside the world
  const world = WORLDS[wi];
  const isBoss = opts.boss !== undefined ? opts.boss : step === 9;
  let layout = opts.layout || (L < 4 ? 'classic' : world.order[step]);
  if (L === 4) layout = 'mirror';
  const eff = Math.min(L, 80);
  const count = opts.count || Math.round((L < 2 ? 96 : 104 + 27 * Math.pow(eff, .55)) * (.94 + .12 * r()) * (isBoss ? .88 : 1) * (layout[0] === 'f' ? .66 : 1)); // average per wave
  const edge = layout === 'flank' ? LANE.left : layout === 'flankr' ? LANE.right : 0, cols = layout === 'pincer' ? 8 : edge ? 4 : 7;

  // Unit mix: unlocked specials, with the world's own debut unit most common.
  const pool = [];
  if (L >= 3) pool.push(['runner', .8]);
  for (let i = 1; i <= Math.min(wi, 7); i++) pool.push([WORLDS[i].fresh, .7]);
  if (L >= 7) pool.push(['brute', .5]);
  if (L >= 3) pool.push([world.fresh, 1.6]);
  if (L > CAMPAIGN) for (const t of ['shield', 'bomber', 'splitter', 'digger', 'spitter', 'screamer', 'brute']) pool.push([t, .6]);
  const pick = () => { let s = 0; for (const p of pool) s += p[1]; let v = r() * s; for (const p of pool) if ((v -= p[1]) <= 0) return p[0]; return 'grunt'; };

  // A level is a battle of several waves. Each wave is bigger and tougher and ends with something large.
  const waves = opts.waves || (L < 2 ? 6 : 7), queue = []; let z = 0;
  const density = .1 + .2 * Math.min(1, eff / 50), side = () => (layout === 'pincer' ? (r() < .5 ? LANE.left : LANE.right) : edge);
  const laneX = c => layout === 'pincer' ? (c < 4 ? LANE.left : LANE.right) + ((c % 4) - 1.5) * .6 : edge ? edge + (c - 1.5) * .6 : (c - 3) * .6;
  for (let wv = 0; wv < waves; wv++) {
    let left = Math.round(count * (waves === 1 ? 1 : (.62 + .76 * wv / (waves - 1)))), block = 0; const last = wv === waves - 1;
    const blocks = L < 3 ? 2 : 2 + Math.floor(r() * 2) + (eff > 30 ? 1 : 0), size = Math.ceil(left / blocks);
    while (left > 0 && block < 8) {
      const n = Math.min(left, size), rows = Math.ceil(n / cols), feature = pool.length ? pick() : 'grunt', style = Math.floor(r() * 5), chance = Math.min(.5, density * (1.2 + r()) * (.7 + .3 * wv));
      for (let i = 0; i < rows; i++) for (let c = 0; c < cols && left > 0; c++) {
        let type = 'grunt';
        if (style === 4 && rows > 4 && cols === 7) { const e = Math.min(i, rows - 1 - i); if (Math.abs(c - 3) > e + .5) continue; }                // arrowheads
        if (pool.length) {
          if (style === 0) { if (i < 2 && feature === 'shield') type = 'shield'; else if (r() < chance) type = feature; }       // peppered
          else if (style === 1) { if (i % 5 === 4 && feature !== 'brute') type = feature; else if (r() < chance * .35) type = pick(); } // ranks
          else if (style === 2) { if (r() < chance) type = pick(); }                                                               // mixed
          else if (style === 3) { if ((c === 0 || c === cols - 1) && feature !== 'brute') type = feature; }                       // flanks
          else if (r() < chance * .8) type = feature;
        }
        if (type === 'brute' && r() < .72) type = 'grunt';
        queue.push({ z: z - i * .62 - r() * .12, x: laneX(c) + (r() - .5) * .16, type, w: wv }); left--;
      }
      z -= rows * .62;
      if (block === blocks - 1 && !(last && isBoss)) { const g = L > 1 && last && step !== 4 ? 2 : 1; for (let i = 0; i < g; i++) { queue.push({ z: z - 1.2 - i * 2.6, x: side(), type: last && step === 4 && !i && opts.waves === undefined ? 'champ' : L < 2 && !last ? 'brute' : 'giant', w: wv }); } z -= 2.6 * g; }
      z -= 3.5 + r() * 2.5 + (L < 4 ? 2 : 0); block++;
    }
    if (last && isBoss) queue.push({ z: z - 2, x: layout === 'pincer' ? LANE.left : edge, type: 'boss', w: wv });
    if (L > 2 && wv > 0 && wv % 2 === (L % 2)) queue.push({ z: z + 8, x: side(), type: 'thief', w: wv });
    z -= 7;
  }
  queue.sort((a, b) => b.z - a.z);
  const total = queue.filter(q => q.type !== 'thief').length, picks = L < 2 ? 3 : waves + (L < 5 ? 1 : 3);

  const ladder = LADDERS[wi].map(id => WI[id]);
  const statues = [];
  const hp = hpAt(L, layout) * (opts.hpk || 1);
  // The statue lane alternates weapons with squad boosts. Every step costs about 1.5 times the last, so there is never a wall.
  const boosts = ['rate', 'men', 'dmg', 'crit', 'men', 'charge', 'rate', 'dome', 'dmg', 'men', 'nuke', 'crit', 'freeze'], gun = statueHp(L); let cost = 14, bi = L % 2 ? 0 : 1;
  const step2 = (kind, weapon) => { statues.push({ kind, weapon, hp: Math.max(8, Math.round(cost * gun)) }); cost *= statues.length < 14 ? 1.52 : 1.35; };
  const boost = () => step2(boosts[bi++ % boosts.length]);
  ladder.forEach((w, i) => { step2('weapon', w); for (let k = 0; k < (i ? 3 : 2); k++) boost(); }); while (statues.length < 26) boost();

  const lanes = layout === 'mirror' ? { left: 'gates', mid: 'horde', right: 'statue' }
    : layout === 'twin' ? { left: 'charge', mid: 'horde', right: 'gates' }
    : layout === 'pincer' ? { left: 'horde', mid: 'gates', right: 'horde' }
    : layout === 'ambush' ? { left: 'statue', mid: 'horde', right: 'raid' }
    : { left: 'statue', mid: 'horde', right: 'gates' };

  if (layout === 'flank') Object.assign(lanes, { left: 'horde', mid: 'gates', right: 'statue' }); else if (layout === 'flankr') Object.assign(lanes, { left: 'statue', mid: 'gates', right: 'horde' });
  // Blood Moon: the last two waves of some levels come under a red sky. Faster zombies, double coins.
  const moon = opts.moon !== undefined ? opts.moon : opts.waves === undefined && (L === 3 || (L > 5 && (step === 3 || step === 7)) || (L > CAMPAIGN && r() < .4));
  return { L, wi, moon, step, layout, lanes, queue, total, waves, picks, grow: opts.waves === 1 ? 1 : opts.grow || (layout === 'twin' && L < 14 ? 3.1 : 2.4), bites: [1, 1, 1.3, 1.7, 2.1, 2.6, 3], statues, ladder, hp, gun, isBoss,
    march: 1 + eff * .004, gateValue: 2 + Math.floor(eff / 14), gateSeed: L * 31 + (opts.seed || 0),
    bossAttacks: world.attacks, bossExtra: world.extra, bossName: world.boss, champName: world.champ, coin: 1 + eff * .055,
    stars: [0, Math.round(20 + eff * 1.2)] };
}
