// All content tables: worlds, weapons, heroes, enemies, upgrades and the level generator.
export const LANE = { left: -3.95, mid: 0, right: 3.95 };

// power is damage per second per soldier. keep is how much of a shot survives each kill.
export const WEAPONS = [
  { id: 'pistol',  name: 'Popper',      power: 2.2, rate: 3.2, range: 20, speed: 34, spread: .02, keep: .5, color: 0x6fe9ff, uniform: 0x2f8df5 },
  { id: 'rifle',   name: 'Ranger',      power: 3.8, rate: 5,   range: 22, speed: 40, spread: .02, keep: .6, color: 0x4ff0ff, uniform: 0x2476e8 },
  { id: 'shotgun', name: 'Scattergun',  power: 5.6, rate: 2.6, range: 17, speed: 34, spread: .13, keep: .6, color: 0xffd45a, uniform: 0x18a08e, shots: 1.7 },
  { id: 'minigun', name: 'Minigun',     power: 7.2, rate: 9,   range: 23, speed: 44, spread: .045, keep: .65, color: 0x35ffe2, uniform: 0x1d5fd0 },
  { id: 'flamer',  name: 'Dragon Breath', power: 9.5, rate: 8, range: 15, speed: 22, spread: .1, keep: .85, color: 0xff8a2a, uniform: 0xd9582b, wide: .5 },
  { id: 'frost',   name: 'Frost Cannon', power: 9,  rate: 5,   range: 22, speed: 34, spread: .03, keep: .7, color: 0xc2f4ff, uniform: 0x49b6e6, slow: 1.6 },
  { id: 'laser',   name: 'Prism Laser', power: 12,  rate: 7,   range: 27, speed: 58, spread: .012, keep: .9, color: 0xff4fe0, uniform: 0x7a4be8 },
  { id: 'rocket',  name: 'Rocketeer',   power: 13,  rate: 2.6, range: 25, speed: 30, spread: .03, keep: 0, color: 0xffa63d, uniform: 0x3e8f3a, splash: 1.5 },
  { id: 'tesla',   name: 'Storm Coil',  power: 18,  rate: 5,   range: 23, speed: 48, spread: .03, keep: .6, color: 0x9fa8ff, uniform: 0x3b3fae, chain: 3 },
  { id: 'plasma',  name: 'Plasma Mech', power: 25,  rate: 5,   range: 27, speed: 42, spread: .03, keep: .8, color: 0x7dff6a, uniform: 0x1fa35b, splash: .8 },
  { id: 'rail',    name: 'Golden Rail', power: 34,  rate: 4,   range: 36, speed: 80, spread: .006, keep: 1, color: 0xffe35c, uniform: 0xe0a21a },
];
export const WI = Object.fromEntries(WEAPONS.map((w, i) => [w.id, i]));

export const ENEMIES = {
  grunt:   { hp: 1,   speed: 1,   r: .27, scale: 1,    kills: 1, coin: 1 },
  runner:  { hp: .8,  speed: 2.3, r: .25, scale: .88,  kills: 1, coin: 1 },
  shield:  { hp: 4,   speed: .95, r: .32, scale: 1.12, kills: 1, coin: 2 },
  bomber:  { hp: 1.6, speed: 1.1, r: .3,  scale: 1.05, kills: 4, coin: 2 },
  splitter:{ hp: 2.5, speed: .95, r: .36, scale: 1.3,  kills: 2, coin: 2 },
  ghost:   { hp: 1.8, speed: 1.2, r: .27, scale: 1,    kills: 1, coin: 2 },
  slinger: { hp: 1.8, speed: .9,  r: .28, scale: 1.02, kills: 1, coin: 2 },
  brute:   { hp: 16,  speed: .85, r: .5,  scale: 1.85, kills: 3, coin: 6 },
  thief:   { hp: 26,  speed: 1,   r: .42, scale: 1.35, kills: 0, coin: 0 },
  giant:   { hp: 85,  speed: .8,  r: .95, scale: 3.4,  kills: 3, coin: 30, big: true },
  boss:    { hp: 320, speed: .8,  r: 1.3, scale: 4.6,  kills: 4, coin: 120, big: true },
};

export const WORLDS = [
  { name: 'Frost Harbor',   fresh: 'runner',  boss: 'Grumbo',        attacks: ['slam', 'summon'],
    sky: 0x8fd3f0, fog: 0x4d9cc6, water: 0x1670a8, water2: 0x3ca6d6, deck: 0xdfe8f0, deck2: 0xc3d0dd, rail: 0xc0453f, enemy: 0xe2342f, skin: 0xf2b48c, bossC: 0xd98d78, prop: 'ice' },
  { name: 'Scorched Dunes', fresh: 'shield',  boss: 'Sandmaw',       attacks: ['barrage', 'summon'],
    sky: 0xffd99a, fog: 0xe8b06c, water: 0xd49a50, water2: 0xeebf74, deck: 0xf2dfb8, deck2: 0xdcc190, rail: 0x2d8c8c, enemy: 0x8f3fc4, skin: 0xd9a06b, bossC: 0xb98048, prop: 'desert' },
  { name: 'Lost Jungle',    fresh: 'bomber',  boss: 'Vinefist',      attacks: ['slam', 'sweep'],
    sky: 0xa9ecc0, fog: 0x4f9e74, water: 0x1f7a6a, water2: 0x3fb394, deck: 0xcfc6a2, deck2: 0xaea47d, rail: 0x7a4a2a, enemy: 0xef7a1a, skin: 0x9ccf6a, bossC: 0x6fa24a, prop: 'jungle' },
  { name: 'Magma Forge',    fresh: 'splitter', boss: 'Cinderjaw',    attacks: ['barrage', 'sweep', 'summon'],
    sky: 0x5a2230, fog: 0x7c2c2a, water: 0xf2541b, water2: 0xffb52e, deck: 0x74666c, deck2: 0x5b4e56, rail: 0xffa530, enemy: 0x3f7fd6, skin: 0xd8d4e6, bossC: 0x8b4a48, prop: 'lava' },
  { name: 'Hollow Moor',    fresh: 'ghost',   boss: 'The Undertaker', attacks: ['summon', 'slam', 'barrier'],
    sky: 0x4a3f78, fog: 0x3d3566, water: 0x2a2450, water2: 0x54489a, deck: 0xa39bb8, deck2: 0x857c9e, rail: 0x3b3350, enemy: 0x57c23c, skin: 0xd6e8b8, bossC: 0x84a878, prop: 'grave' },
  { name: 'Sugar Shores',   fresh: 'slinger', boss: 'King Gumball',  attacks: ['barrage', 'slam', 'summon'],
    sky: 0xffcfe6, fog: 0xf59cc6, water: 0xf07fb8, water2: 0xffb9d9, deck: 0xfff3e2, deck2: 0xf9d8c4, rail: 0x57c9c0, enemy: 0x7a3d24, skin: 0xffd9a8, bossC: 0xe884b8, prop: 'candy' },
  { name: 'Neon District',  fresh: 'brute',   boss: 'Overclock',     attacks: ['sweep', 'barrage', 'barrier'],
    sky: 0x1b1440, fog: 0x2a1a5e, water: 0x120c33, water2: 0x4a22a0, deck: 0x4d4a78, deck2: 0x3c3963, rail: 0x20f0e0, enemy: 0xff2f7e, skin: 0xb8c4e8, bossC: 0x7a6fc0, prop: 'neon' },
  { name: 'Starfall Base',  fresh: 'brute',   boss: 'Void Emperor',  attacks: ['sweep', 'slam', 'summon', 'barrage', 'barrier'],
    sky: 0x0d1030, fog: 0x1c2256, water: 0x0b0e2a, water2: 0x2b3a8c, deck: 0xc9cee0, deck2: 0xa7adc6, rail: 0xffc53d, enemy: 0x12b5a0, skin: 0xc7a6f0, bossC: 0x6b57b8, prop: 'space' },
];
export const LEVELS_PER_WORLD = 10;
export const CAMPAIGN = WORLDS.length * LEVELS_PER_WORLD;

export const HEROES = [
  { id: 'sarge', name: 'Sarge',   unlock: 0,  skill: 'Airstrike',   cd: 24, color: 0x3d8b46, hair: 0xf2f2f2, passive: 'dmg',  text: 'Bombs carpet the horde', pt: 'Damage' },
  { id: 'nika',  name: 'Nika',    unlock: 5,  skill: 'Blizzard',    cd: 26, color: 0x4fc3ee, hair: 0xeaf8ff, passive: 'crit', text: 'Freezes every enemy', pt: 'Crit' },
  { id: 'patch', name: 'Patch',   unlock: 12, skill: 'Reinforce',   cd: 30, color: 0xe8536b, hair: 0x8a4a2a, passive: 'men',  text: 'Calls in fresh soldiers', pt: 'Starting squad' },
  { id: 'ember', name: 'Ember',   unlock: 20, skill: 'Firewall',    cd: 26, color: 0xf2782a, hair: 0xd8301f, passive: 'rate', text: 'Burns a line across the bridge', pt: 'Fire rate' },
  { id: 'volt',  name: 'Volt',    unlock: 30, skill: 'Chain Storm', cd: 24, color: 0x6a5cf0, hair: 0xffe04a, passive: 'dmg',  text: 'Lightning leaps between enemies', pt: 'Damage' },
  { id: 'titan', name: 'Titan',   unlock: 40, skill: 'Dome',        cd: 30, color: 0x8a94a6, hair: 0x30343c, passive: 'men',  text: 'Nothing gets through', pt: 'Starting squad' },
  { id: 'shade', name: 'Shade',   unlock: 50, skill: 'Overdrive',   cd: 28, color: 0x3a2f55, hair: 0xb06bff, passive: 'rate', text: 'Triple fire rate', pt: 'Fire rate' },
  { id: 'nova',  name: 'Nova',    unlock: 65, skill: 'Black Hole',  cd: 32, color: 0xe64fd0, hair: 0x5af0ff, passive: 'crit', text: 'Crushes everything it pulls in', pt: 'Crit' },
];
export const HI = Object.fromEntries(HEROES.map((h, i) => [h.id, i]));

// Coin upgrades. The value functions are the single source of truth for sim and UI.
export const UPGRADES = [
  { id: 'dmg',  name: 'Damage',      max: 200, base: 60,  grow: 1.13, val: l => 1 + l * .07,  show: l => '+' + Math.round(l * 7) + '%' },
  { id: 'men',  name: 'Squad size',  max: 40,  base: 90,  grow: 1.24, val: l => 3 + l,         show: l => String(3 + l) },
  { id: 'rate', name: 'Fire rate',   max: 40,  base: 80,  grow: 1.2,  val: l => 1 + l * .025, show: l => '+' + (l * 2.5).toFixed(l % 2 ? 1 : 0) + '%' },
  { id: 'crit', name: 'Critical',    max: 30,  base: 110, grow: 1.23, val: l => l * .015,     show: l => (l * 1.5).toFixed(l % 2 ? 1 : 0) + '%' },
  { id: 'armor', name: 'Armor',      max: 25,  base: 120, grow: 1.26, val: l => l * .02,      show: l => (l * 2) + '%' },
  { id: 'loot', name: 'Coin bonus',  max: 100, base: 70,  grow: 1.15, val: l => 1 + l * .05,  show: l => '+' + (l * 5) + '%' },
];
export const upCost = (u, l) => Math.round(u.base * Math.pow(u.grow, l) / 5) * 5;
export const UI_ = Object.fromEntries(UPGRADES.map((u, i) => [u.id, i]));

// Card collection (weapons and heroes).
export const cardsNeed = l => [2, 4, 8, 14, 22, 32, 45, 60, 80][l - 1] || 80 + (l - 9) * 25;
export const cardsCost = l => Math.round(120 * Math.pow(1.55, l - 1) / 10) * 10;
export const weaponMul = l => 1 + (l - 1) * .12;
export const heroPassive = (h, l) => ({ dmg: .08, crit: .02, men: 2, rate: .04 })[h.passive] * (1 + (l - 1) * .5);
export const heroSkillMul = l => 1 + (l - 1) * .22;

export const UNIFORMS = [
  { name: 'Blue Company', stars: 0,   color: null },
  { name: 'Lime Squad',   stars: 12,  color: 0x7ccf1c },
  { name: 'Tangerine',    stars: 30,  color: 0xff8a1f },
  { name: 'Bubblegum',    stars: 55,  color: 0xff62b0 },
  { name: 'Royal Guard',  stars: 85,  color: 0x7b3ff2 },
  { name: 'Arctic Ops',   stars: 120, color: 0xeaf6ff },
  { name: 'Night Shift',  stars: 160, color: 0x2a2f45 },
  { name: 'Solid Gold',   stars: 210, color: 0xffc21f },
];

// Rank-up picks. Gadgets (g) fight on their own; each perk has five ranks and the fifth is a big jump.
export const PERKS = [
  { id: 'drone',  g: 1, name: 'Gun Drone',    text: 'A drone hunts the nearest enemy', max: 'Drones fire twice as hard' },
  { id: 'mortar', g: 1, name: 'Mortar Crew',  text: 'Shells rain on the horde', max: 'Giant shells' },
  { id: 'storm',  g: 1, name: 'Storm Rod',    text: 'Lightning strikes the front rank', max: 'Lightning never rests' },
  { id: 'mine',   g: 1, name: 'Mine Layer',   text: 'Drops mines ahead of the squad', max: 'Mega mines' },
  { id: 'saw',    g: 1, name: 'Saw Ring',     text: 'Blades circle the squad', max: 'Blades of steel' },
  { id: 'frost',  g: 1, name: 'Frost Nova',   text: 'Pulses that chill close enemies', max: 'Deep freeze' },
  { id: 'medic',  g: 1, name: 'Field Medic',  text: 'New soldiers keep arriving', max: 'Double recruits' },
  { id: 'dmg',    name: 'Hollow Points', text: '+25% damage', max: '+50% damage' },
  { id: 'rate',   name: 'Fast Hands',    text: '+18% fire rate', max: '+36% fire rate' },
  { id: 'men',    name: 'Fresh Boots',   text: 'Reinforcements join now', max: 'A platoon joins now' },
  { id: 'crit',   name: 'Keen Eye',      text: '+10% critical', max: '+20% critical' },
  { id: 'gate',   name: 'Recruiter',     text: 'Gates give +1 more', max: 'Gates give +2 more' },
  { id: 'armor',  name: 'Plating',       text: '+10% armor', max: '+20% armor' },
  { id: 'pierce', name: 'Drill Rounds',  text: 'Shots cut deeper', max: 'Shots cut much deeper' },
  { id: 'boom',   name: 'Volatile',      text: 'Kills may explode', max: 'Kills explode often' },
  { id: 'skill',  name: 'Commander',     text: 'Hero skill charges 30% faster', max: 'Charges 60% faster' },
  { id: 'chisel', name: 'Chisel',        text: '+50% damage to statues', max: '+100% damage to statues' },
  { id: 'giant',  name: 'Giant Slayer',  text: '+40% damage to giants', max: '+80% damage to giants' },
];

export const MISSIONS = [
  { id: 'kills',   text: n => `Defeat ${n} enemies`,   base: 400, step: 1.35 },
  { id: 'gates',   text: n => `Pass ${n} gates`,       base: 40,  step: 1.25 },
  { id: 'statues', text: n => `Free ${n} statues`,     base: 6,   step: 1.25 },
  { id: 'giants',  text: n => `Topple ${n} giants`,    base: 4,   step: 1.25 },
  { id: 'skills',  text: n => `Use ${n} hero skills`,  base: 6,   step: 1.2 },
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
const LAYOUTS = ['classic', 'mirror', 'twin', 'classic', 'ambush', 'pincer', 'mirror', 'twin', 'ambush', 'classic'];

export const clearCoins = L => Math.round((60 + 14 * L + .35 * L * L) / 5) * 5;
// Enemy toughness by level, found by a bot searching for a fair win rate with typical upgrades. Interpolated on a log scale.
const CURVE = [[1, .9], [3, 1.15], [5, 1.7], [8, 2.4], [10, 2.8], [15, 5.2], [20, 9.5], [30, 23], [45, 60], [60, 105], [80, 175]];
const late = L => Math.max(0, Math.min(1, (L - 10) / 50));
// Per-level toughness for the multi-wave battles, measured by bots playing each level with typical upgrades.
const TUNE = [2.77, 1.62, 4.08, 3.77, 3.31, 3.69, 4.3, 2.78, 3.89, 3.69, 6.61, 8.53, 4.66, 6.13, 5.01, 4.05, 4.62, 2.93, 3.33, 2.27, 4.64, 5.65, 4.99, 4.08, 4.27, 5.6, 4.69, 3.84, 5.71, 3.49, 3.2, 2.62, 2.02, 2.32, 3.01, 2.62, 2.7, 2.19, 2.85, 1.71, 1.66, 1.81, 1.57, 1.57, 2.3, 2.4, 1.54, 1.58, 2.05, 1.16, 1.73, 1.78, 1.86, 1.42, 1.65, 1.55, 1.81, 1.57, 2.0, 1.46, 1.42, 1.89, 1.41, 1.68, 1.79, 1.81, 1.79, 1.57, 1.41, 1.38, 1.33, 1.39, 1.46, 1.6, 1.65, 2.27, 1.95, 1.39, 1.55, 1.32];
const LAYOUT_HP = { classic: () => 1.15, mirror: () => 1, ambush: L => 1 - .22 * late(L), twin: L => .78 - .36 * late(L), pincer: L => .5 - .29 * late(L) };
export function hpAt(L) {
  if (L >= 80) return 175 * Math.pow(1.03, L - 80);
  let i = 0; while (CURVE[i + 1][0] < L) i++;
  const [a, x] = CURVE[i], [b, y] = CURVE[i + 1];
  return x * Math.pow(y / x, (L - a) / (b - a));
}

// Everything the simulation needs for one level. L starts at 1 and may exceed the campaign (nightmare).
export function makeLevel(L, opts = {}) {
  const r = rng(L * 7919 + (opts.seed || 0));
  const wi = opts.world !== undefined ? opts.world : Math.floor((L - 1) / LEVELS_PER_WORLD) % WORLDS.length;
  const step = (L - 1) % LEVELS_PER_WORLD;            // 0..9 inside the world
  const world = WORLDS[wi];
  const isBoss = opts.boss !== undefined ? opts.boss : step === 9;
  let layout = opts.layout || (L < 4 ? 'classic' : LAYOUTS[step]);
  if (L === 4) layout = 'mirror';
  const eff = Math.min(L, 80);
  const count = opts.count || Math.round((L < 2 ? 96 : 104 + 27 * Math.pow(eff, .55)) * (.94 + .12 * r()) * (isBoss ? .88 : 1)); // average per wave
  const cols = layout === 'pincer' ? 8 : 7;

  // Unit mix: unlocked specials, with the world's own debut unit most common.
  const pool = [];
  if (L >= 3) pool.push(['runner', .8]);
  for (let i = 1; i <= Math.min(wi, 7); i++) pool.push([WORLDS[i].fresh, .7]);
  if (L >= 7) pool.push(['brute', .5]);
  if (L >= 3) pool.push([world.fresh, 1.6]);
  if (L > CAMPAIGN) for (const t of ['shield', 'bomber', 'splitter', 'ghost', 'slinger', 'brute']) pool.push([t, .6]);
  const pick = () => { let s = 0; for (const p of pool) s += p[1]; let v = r() * s; for (const p of pool) if ((v -= p[1]) <= 0) return p[0]; return 'grunt'; };

  // A level is a battle of several waves. Each wave is bigger and tougher and ends with something large.
  const waves = opts.waves || (L < 5 ? 3 : L < 25 ? 4 : 5), queue = []; let z = 0;
  const density = .1 + .2 * Math.min(1, eff / 50), side = () => (layout === 'pincer' ? (r() < .5 ? LANE.left : LANE.right) : 0);
  const laneX = c => layout === 'pincer' ? (c < 4 ? LANE.left : LANE.right) + ((c % 4) - 1.5) * .6 : (c - 3) * .6;
  for (let wv = 0; wv < waves; wv++) {
    let left = Math.round(count * (waves === 1 ? 1 : (.62 + .76 * wv / (waves - 1)))), block = 0; const last = wv === waves - 1;
    const blocks = L < 3 ? 2 : 2 + Math.floor(r() * 2) + (eff > 30 ? 1 : 0), size = Math.ceil(left / blocks);
    while (left > 0 && block < 8) {
      const n = Math.min(left, size), rows = Math.ceil(n / cols), feature = pool.length ? pick() : 'grunt', style = Math.floor(r() * 5), chance = Math.min(.5, density * (1.2 + r()) * (.7 + .3 * wv));
      for (let i = 0; i < rows; i++) for (let c = 0; c < cols && left > 0; c++) {
        let type = 'grunt';
        if (style === 4 && rows > 4 && layout !== 'pincer') { const e = Math.min(i, rows - 1 - i); if (Math.abs(c - 3) > e + .5) continue; }                // arrowheads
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
      if (block === blocks - 1 && !(last && isBoss)) { const g = L > 1 && last ? 2 : 1; for (let i = 0; i < g; i++) { queue.push({ z: z - 1.2 - i * 2.6, x: side(), type: L < 2 && !last ? 'brute' : 'giant', w: wv }); } z -= 2.6 * g; }
      z -= 3.5 + r() * 2.5 + (L < 4 ? 2 : 0); block++;
    }
    if (last && isBoss) queue.push({ z: z - 2, x: layout === 'pincer' ? LANE.left : 0, type: 'boss', w: wv });
    if (L > 2 && wv > 0 && wv % 2 === (L % 2)) queue.push({ z: z + 8, x: side(), type: 'thief', w: wv });
    z -= 7;
  }
  queue.sort((a, b) => b.z - a.z);
  const total = queue.filter(q => q.type !== 'thief').length, picks = L < 2 ? 3 : waves + (L < 5 ? 1 : 3);

  const ladder = LADDERS[wi].map(id => WI[id]);
  const statues = [];
  const hp = (.8 + .42 * late(L)) * hpAt(L) * (L < 6 ? 1 : LAYOUT_HP[layout](L)) * (isBoss ? 1.2 : 1) * (opts.waves === 1 ? 1 : TUNE[L - 1] || 1.1) * (opts.hpk || 1);
  const mult = [15, 95, 420, 1250, 2600];
  ladder.forEach((w, i) => statues.push({ kind: 'weapon', weapon: w, hp: Math.max(5, Math.round(mult[i] * hp * (L < 3 ? .75 : 1))) }));
  const extras = ['nuke', 'men', 'freeze', 'men', 'nuke'];
  for (let i = 0; i < 12; i++) statues.push({ kind: extras[(i + L) % 5], hp: Math.round((mult[Math.min(4, ladder.length)] * .6) * hp * Math.pow(1.45, i)) });

  const lanes = layout === 'mirror' ? { left: 'gates', mid: 'horde', right: 'statue' }
    : layout === 'twin' ? { left: 'charge', mid: 'horde', right: 'gates' }
    : layout === 'pincer' ? { left: 'horde', mid: 'gates', right: 'horde' }
    : layout === 'ambush' ? { left: 'statue', mid: 'horde', right: 'raid' }
    : { left: 'statue', mid: 'horde', right: 'gates' };

  return { L, wi, step, layout, lanes, queue, total, waves, picks, grow: opts.waves === 1 ? 1 : opts.grow || 2.1, bites: [1, 1, 1.4, 1.9, 2.5], statues, ladder, hp, isBoss,
    march: 1 + eff * .004, gateValue: 2 + Math.floor(eff / 14), gateSeed: L * 31 + (opts.seed || 0),
    bossAttacks: world.attacks, bossName: world.boss, coin: 1 + eff * .055,
    stars: [0, Math.round(20 + eff * 1.2)] };
}
