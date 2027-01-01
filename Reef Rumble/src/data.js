// All content and curves: units, spells, champions, cards, reefs, levels, upgrades and rewards. No DOM, no drawing.
export const fmt = n => { n = Math.floor(n); return n < 1e4 ? '' + n : n < 1e6 ? (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'K' : (n / 1e6).toFixed(1) + 'M'; };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// every: seconds per hatch, cap: how many one nest keeps alive, at: battle that unlocks it
export const UNITS = {
  crab: { c: 'swift', n: 'Snapper', d: 'Tough and cheap', at: 0, cost: 50, hp: 62, dmg: 10, rate: .8, range: .5, spd: 1.9, every: 2.7, cap: 8, r: .42, trait: ['Shell Guard', 'Blocks the first hits'] },
  shrimp: { c: 'ranged', n: 'Popper', d: 'Shoots far, hits flyers', at: 0, cost: 60, hp: 36, dmg: 9.5, rate: .95, range: 4.2, spd: 1.7, every: 3.4, cap: 6, r: .36, shot: 'bubble', aa: 1, trait: ['Double Pop', 'Fires two shots'] },
  turtle: { c: 'heavy', n: 'Bulwark', d: 'Huge shell, slow feet', at: 0, cost: 80, hp: 250, dmg: 15, rate: 1.3, range: .6, spd: 1.15, every: 7.5, cap: 3, r: .62, trait: ['Spiked Shell', 'Hurts attackers'] },
  manta: { c: 'heavy', n: 'Glider', d: 'Bombs from above', at: 1, cost: 100, hp: 92, dmg: 21, rate: 1.6, range: .9, spd: 2.2, every: 8, cap: 3, r: .7, air: 1, splash: 1.1, trait: ['Big Bombs', 'Much wider blasts'] },
  puffer: { c: 'swift', n: 'Boomer', d: 'Bursts on contact', at: 3, cost: 70, hp: 46, dmg: 58, rate: 1, range: .7, spd: 2.5, every: 4.6, cap: 5, r: .45, splash: 1.8, boom: 1, siege: 1.4, trait: ['Mega Burst', 'Bigger explosion'] },
  horse: { c: 'swift', n: 'Lancer', d: 'Charges in hard', at: 6, cost: 85, hp: 88, dmg: 13, rate: .85, range: .8, spd: 3, every: 5, cap: 5, r: .42, charge: 3.4, trait: ['Stampede', 'Charges again and again'] },
  star: { c: 'ranged', n: 'Mender', d: 'Heals friends', at: 9, cost: 90, hp: 70, dmg: 11, rate: 1.1, range: 3.4, spd: 1.6, every: 9, cap: 2, r: .42, heal: 1, trait: ['Overflow', 'Heals three at once'] },
  jelly: { c: 'ranged', n: 'Zapper', d: 'Chain lightning', at: 13, cost: 110, hp: 80, dmg: 13, rate: 1.35, range: 2.9, spd: 1.7, every: 8, cap: 3, r: .5, air: 1, aa: 1, chain: 3, trait: ['Long Chain', 'Hits three more'] },
  lobster: { c: 'heavy', n: 'Mauler', d: 'Smashes crowds', at: 18, cost: 130, hp: 210, dmg: 27, rate: 1.35, range: .8, spd: 1.5, every: 9.5, cap: 3, r: .6, splash: 1.2, trait: ['Frenzy', 'Attacks much faster'] },
  squid: { c: 'ranged', n: 'Inker', d: 'Shells buildings', at: 23, cost: 130, hp: 60, dmg: 30, rate: 2.6, range: 6, spd: 1.2, every: 10, cap: 3, r: .48, splash: 1.2, shot: 'ink', siege: 2, trait: ['Sticky Ink', 'Slows enemies'] },
};
export const UK = Object.keys(UNITS);
// Counter ring: swift gets under the guns, guns crack heavy shells, heavy shells squash the swift. Buildings and champions stand outside it
export const TYPES = { swift: { n: 'Swift', beats: 'ranged', col: '#ffb52e' }, ranged: { n: 'Ranged', beats: 'heavy', col: '#3fa9ff' }, heavy: { n: 'Heavy', beats: 'swift', col: '#a56bff' } }, TK = Object.keys(TYPES), STRONG = 1.75, WEAK = .55;
export const vs = (a, b) => !a || !b || a === b ? 1 : TYPES[a].beats === b ? STRONG : WEAK;
// Same nests side by side get in each other's way; a clan with all three types fights harder
export const CROWD = .45, TRIO = 1.15;
export const SPELLS = {
  geyser: { n: 'Geyser', d: 'Blasts an area', at: 0, i: 0, cd: 20, r: 2, dmg: 72, col: '#ff8a2e' },
  heal: { n: 'Healing Tide', d: 'Heals your army', at: 0, i: 2, cd: 24, r: 2.6, dmg: 75, own: 1, col: '#6dff8f' },
  whirl: { n: 'Whirlpool', d: 'Drags and traps', at: 4, i: 1, cd: 26, r: 2.7, dmg: 13, col: '#4fb8ff' },
  rain: { n: 'Urchin Rain', d: 'Eight falling bombs', at: 10, i: 3, cd: 30, r: 2.7, dmg: 34, col: '#c07bff' },
  zap: { n: 'Eel Strike', d: 'Shocks six enemies', at: 16, i: 4, cd: 24, r: 2.8, dmg: 105, col: '#ffe14d' },
  freeze: { n: 'Deep Freeze', d: 'Stops them cold', at: 25, i: 5, cd: 28, r: 2.7, dmg: 18, col: '#9fe8ff' },
};
export const SK = Object.keys(SPELLS);
// Champions: the first is yours, the rest are reef chiefs who join after you beat them
export const CHAMPS = [
  { id: 'king', n: 'Big Clawdia', d: 'Spins through crowds', hp: 620, dmg: 34, rate: 1, range: 1, spd: 1.6, r: .85, splash: 1.7, col: '#ff5a3c' },
  { id: 'hermit', n: 'Old Barnacle', d: 'Walking fortress', hp: 1050, dmg: 30, rate: 1.5, range: 1, spd: 1.1, r: 1, splash: 1.5, col: '#3f8dff' },
  { id: 'spike', n: 'Lord Puffington', d: 'Shoots spines all around', hp: 660, dmg: 21, rate: 1.5, range: 3.6, spd: 1.3, r: .95, nova: 3.6, aa: 1, col: '#9a55f0' },
  { id: 'magma', n: 'Scorchtail', d: 'Leaves burning ground', hp: 780, dmg: 48, rate: 1.25, range: 1.1, spd: 1.5, r: .95, splash: 1.8, burn: 1, col: '#14bfae' },
  { id: 'octo', n: 'Captain Inkbeard', d: 'Cannons on every arm', hp: 700, dmg: 40, rate: 1.1, range: 5, spd: 1.2, r: .95, splash: 1.3, shot: 'ink', siege: 1.5, col: '#2f7df0' },
  { id: 'angler', n: 'Queen Abyssa', d: 'Lightning from her lantern', hp: 840, dmg: 38, rate: 1.1, range: 4, spd: 1.4, r: 1, chain: 6, aa: 1, air: 1, col: '#a4dc34' },
];
export const CHAMP_CD = 55;

// Each reef has its own floor plan. lanes run from the player's gate (z 6) to the rival's (z -6); rocks are [x, z, r]
export const REEFS = [
  { n: 'Sunny Shallows', tip: 'One wide lane', sand: '#f3d79a', sand2: '#e7bf78', deep: '#2a9fc4', path: '#fbe9bd', rock: '#e58a6a', rock2: '#f7b08a', weed: ['#ff7fa8', '#ffb347', '#59d0a0'], team: '#3f8dff', light: 0xfff1d0, lanes: [[[0, 6], [0, -6]]], rocks: [[-6.4, 1.6, 2], [6.6, -1.6, 2.1]], clams: [[0, 0]] },
  { n: 'Kelp Maze', tip: 'Two lanes, two pearls', sand: '#c9d08a', sand2: '#a5b565', deep: '#157a72', path: '#e2e3aa', rock: '#5f8f62', rock2: '#8fbf72', weed: ['#3f9a4a', '#7cc84a', '#e8d24a'], team: '#9a55f0', light: 0xf2ffd0, lanes: [[[0, 6.3], [-4.3, 2.6], [-4.3, -2.6], [0, -6.3]], [[0, 6.3], [4.3, 2.6], [4.3, -2.6], [0, -6.3]]], rocks: [[0, 0, 2.3], [0, 2, 1.3], [0, -2, 1.3]], clams: [[-4.3, 0], [4.3, 0]] },
  { n: 'Ember Vents', tip: 'Mind the hot vents', sand: '#a9707a', sand2: '#8a5266', deep: '#5a2348', path: '#c98f86', rock: '#5c3a55', rock2: '#8a5470', weed: ['#ff7a3c', '#ffc14d', '#d94f7a'], team: '#14bfae', light: 0xffd2b0, lanes: [[[0, 6], [2.4, 2.2], [-2.4, -2.2], [0, -6]]], rocks: [[-5.6, 3.1, 2.7], [5.6, -3.1, 2.7]], clams: [[0, 0]], vents: [[2.7, 1.9], [-2.7, -1.9], [5.6, 2.8], [-5.6, -2.8]] },
  { n: 'Shipwreck Bay', tip: 'Capture the old cannon', sand: '#d8c79c', sand2: '#b9a274', deep: '#1c5f86', path: '#ecdfb6', rock: '#7d7f94', rock2: '#a6a9bd', weed: ['#c86a4a', '#5aa9b8', '#e0b04a'], team: '#2f7df0', light: 0xe8f4ff, lanes: [[[0, 6], [-3.4, 1.6], [-3.4, -1.6], [0, -6]], [[0, 6], [3.8, 2], [3.8, -2], [0, -6]]], rocks: [[.6, 2.1, 1.2], [.6, -2.1, 1.2], [6.9, 0, 1.4]], clams: [[4.6, 0]], cannon: [-.2, 0] },
  { n: 'Midnight Trench', tip: 'Currents push armies', sand: '#6a6fa8', sand2: '#525795', deep: '#1a1b4a', path: '#8a8ec4', rock: '#3d3a78', rock2: '#5f59a6', weed: ['#4fe8d8', '#ff6fd8', '#8a7bff'], team: '#a4dc34', light: 0xd8d8ff, dark: 1, lanes: [[[0, 6], [-3.8, 3], [3.8, -3], [0, -6]]], rocks: [[3.9, 2.4, 2.2], [-3.9, -2.4, 2.2], [6.6, 3.6, 1.7], [-6.6, -3.6, 1.7]], clams: [[0, 0]], current: 1 },
];
export const PER = 8, LEVELS = REEFS.length * PER;
// The player's base; the rival's is the same turned half a circle
export const HALL = [0, 10.5], NESTS = [[-4.7, 10.3], [4.7, 10.3], [-4.6, 6.9], [4.6, 6.9]], TOWERS = [[-1.9, 6.5], [1.9, 6.5]], BEDS = [[-2.7, 12.7], [2.7, 12.7]];
export const NEST = { hp: 420, up: [0, 80, 170] }, TOWER = { cost: 70, up: [0, 90, 170], hp: [0, 520, 760, 1050], dmg: [0, 15, 23, 34], rate: .8, range: 5.4 }, HALLS = { hp: 1500, up: [0, 110, 230], dmg: 15, rate: .8, range: 5 };

const NAMES = ['Finn', 'Coralie', 'Bubba', 'Marina', 'Gill', 'Pebble', 'Dorsal', 'Nori', 'Salty', 'Wade', 'Pearl', 'Barney', 'Misty', 'Reefer', 'Tidus', 'Shelly', 'Bosun', 'Kelpie', 'Urchie', 'Splash', 'Drift', 'Mako', 'Sandy', 'Triton', 'Ripley'];
const TITLES = ['the Damp', 'the Bold', 'Sharpfin', 'the Salty', 'Deepdweller', 'Bubblebeard', 'the Slippery', 'Stormshell', 'the Crusty', 'Wavebreaker'];
// Rival strength per battle. Kept as one curve so tests and menus agree
export const powerAt = n => .76 + .034 * n + .00042 * n * n + .36 * Math.min(1, n / 5) * Math.max(.2, 1 - n / 30);
// A level's rival eases off a little from the second loss in a row, so nobody stays stuck
export const mercyAt = f => 1 - Math.min(.25, .055 * Math.max(0, f - 1));
// A rival clan leans on one type, shown before the battle, and carries the others to answer yours
const rivalDeck = (pool, lead, size, R) => { const d = [], add = l => { const o = l.filter(k => !d.includes(k)); if (o.length && d.length < size) d.push(o[Math.floor(R() * o.length)]); }, of = c => pool.filter(k => UNITS[k].c === c); add(of(lead)); add(of(TK.find(c => TYPES[c].beats === lead))); add(of(TYPES[lead].beats)); add(of(lead)); while (d.length < size && pool.some(k => !d.includes(k))) add(pool); return d; };
export function makeLevel(n) {
  const R = rng(n * 7919 + 11), reef = Math.min(REEFS.length - 1, Math.floor(n / PER)), idx = n % PER, boss = idx === PER - 1, pool = UK.filter(k => UNITS[k].at <= n + 1);
  const lead = n ? TK[(n + 1 + (n > 11 ? Math.floor(R() * 3) : 0)) % 3] : 'swift', deck = n ? rivalDeck(pool, lead, Math.min(5, 2 + Math.floor(n / 2)), R) : ['crab'];
  return { n, reef, idx, boss, lead, seed: n * 31 + 5, name: boss ? CHAMPS[reef + 1].n : NAMES[Math.floor(R() * NAMES.length)] + ' ' + TITLES[Math.floor(R() * TITLES.length)], deck, power: powerAt(n) * (boss ? .88 : idx === 4 ? 1.03 : 1), wit: n < 1 ? .1 : Math.min(1, .3 + n * .05), hall: (n < 1 ? .5 : n < 3 ? .75 : 1) + (boss ? .15 : 0), spells: n < 2 ? [] : n < 8 ? ['geyser'] : n < 18 ? ['geyser', 'heal'] : ['rain', 'zap'], champ: boss ? reef + 1 : n > 7 ? Math.floor(R() * Math.min(reef + 1, 5)) : -1, col: boss ? CHAMPS[reef + 1].col : REEFS[reef].team, slots: n < 1 ? 1 : n < 3 ? 2 : n < 7 ? 3 : 4 };
}
// League rivals after the campaign map opens up: strength follows trophies
export const LEAGUES = [['Sandbar', 0, '#d9a066'], ['Coral', 200, '#ff7f6a'], ['Silver Fin', 450, '#c3cede'], ['Golden Shell', 800, '#ffc93c'], ['Pearl', 1250, '#f6d6ff'], ['Trident', 1800, '#4fe8d8'], ['Leviathan', 2500, '#b06bff']];
export const leagueOf = t => { let i = 0; while (i + 1 < LEAGUES.length && t >= LEAGUES[i + 1][1]) i++; return i; };
export function makeRival(tr, seed) {
  const n = Math.min(90, 5 + tr / 44), R = rng(seed + 99), l = makeLevel(Math.min(LEVELS - 1, Math.floor(n))), reef = Math.floor(R() * REEFS.length), boss = R() < .25;
  const lead = TK[Math.floor(R() * 3)], deck = rivalDeck(UK.filter(k => UNITS[k].at <= n + 1), lead, 5, R);
  return { ...l, n: -1, league: 1, lead, reef, boss: false, seed, deck, name: NAMES[Math.floor(R() * NAMES.length)] + ' ' + TITLES[Math.floor(R() * TITLES.length)], power: powerAt(n), wit: Math.min(1, .3 + n * .025), hall: 1, spells: n < 12 ? ['geyser', 'heal'] : ['rain', 'zap'], champ: boss || n > 14 ? Math.floor(R() * CHAMPS.length) : 0, col: REEFS[reef].team, slots: 4 };
}

// Battle cards. u: needs that unit in a nest. w: how often it shows up
export const CARDS = [
  { id: 'prod', n: 'Fast Hatch', u: 1, t: 0, w: 5, max: 4, d: '+30% hatching' }, { id: 'cap', n: 'Big Family', u: 1, t: 0, w: 5, max: 3, d: '+1 per nest' }, { id: 'dmg', n: 'Sharper', u: 1, t: 0, w: 5, max: 4, d: '+25% attack' }, { id: 'hp', n: 'Thick Skin', u: 1, t: 0, w: 5, max: 4, d: '+30% health' },
  { id: 'trait', u: 1, t: 1, w: 4, max: 1 },
  { id: 'worker', n: 'New Digger', t: 0, w: 7, max: 4, d: '+1 pearl digger' }, { id: 'cash', n: 'Pearl Haul', t: 0, w: 4, max: 9, d: '+90 pearls now' }, { id: 'tower', n: 'Hot Cannons', t: 0, w: 3, max: 3, d: '+35% tower attack' }, { id: 'mend', n: 'Rebuild', t: 0, w: 3, max: 9, d: 'Heals all buildings' },
  { id: 'cdr', n: 'Quick Magic', t: 1, w: 3, max: 2, d: '-25% power wait' }, { id: 'nest', n: 'Free Growth', t: 1, w: 4, max: 6, d: 'A nest levels up' }, { id: 'rush', n: 'Fast Fins', t: 1, w: 3, max: 2, d: '+20% army speed' },
  { id: 'might', n: 'Tidal Might', t: 2, w: 1.6, max: 3, d: '+20% army attack' }, { id: 'gold', n: 'Golden Pearls', t: 2, w: 1.6, max: 2, d: '+50% pearls' }, { id: 'call', n: 'Champion Call', t: 2, w: 1.4, max: 2, d: 'Champion ready now' }, { id: 'twin', n: 'Twin Eggs', t: 2, w: 1.4, max: 2, d: '20% hatch double' },
];

// ---- between battles
export const cardNeed = l => [0, 2, 4, 8, 14, 22, 32, 45, 60, 80, 100, 125, 150][l] || 150 + (l - 12) * 30, cardCost = l => Math.round(40 * Math.pow(l, 1.4)), UNIT_GROW = .12, unitMul = l => 1 + UNIT_GROW * (l - 1);
export const UPS = [
  { k: 'hall', n: 'Shell Castle', d: 'Castle health', i: 0, max: 40, base: 60, g: 1.17, f: l => 1 + .08 * l, s: l => '+' + 8 * l + '%' }, { k: 'dig', n: 'Pearl Diggers', d: 'Pearls dug', i: 1, max: 30, base: 80, g: 1.2, f: l => 1 + .03 * l, s: l => '+' + 3 * l + '%' },
  { k: 'start', n: 'Head Start', d: 'Starting pearls', i: 2, max: 20, base: 70, g: 1.24, f: l => 8 * l, s: l => '+' + 8 * l }, { k: 'spell', n: 'Sea Magic', d: 'Power strength', i: 3, max: 40, base: 60, g: 1.17, f: l => 1 + .08 * l, s: l => '+' + 8 * l + '%' },
  { k: 'tower', n: 'Coral Cannons', d: 'Tower attack', i: 4, max: 40, base: 60, g: 1.17, f: l => 1 + .08 * l, s: l => '+' + 8 * l + '%' }, { k: 'coin', n: 'Treasure Nose', d: 'Coins won', i: 5, max: 60, base: 90, g: 1.15, f: l => 1 + .05 * l, s: l => '+' + 5 * l + '%' },
];
export const upCost = (u, l) => Math.round(u.base * Math.pow(u.g, l));
export const winCoins = n => Math.round(80 + 22 * n + .5 * n * n);
// Cards in one stack, by how far the player has come
export const stackAt = n => 2 + Math.floor(n * .5);
// Stacks lean to the deck and to creatures that lag behind, so an army grows broad
export const drawCard = (own, deck, lvl, R = Math.random) => { const w = own.map(k => (deck.includes(k) ? 2.6 : 1) / Math.pow(lvl(k), 1.3)); let r = R() * w.reduce((a, b) => a + b, 0), i = 0; while (i < own.length - 1 && (r -= w[i]) > 0) i++; return own[i]; };
// Hats are worn by the whole army. They unlock with stars won on the map
export const HATS = [{ id: 'none', n: 'Bare Shells', need: 0 }, { id: 'viking', n: 'Vikings', need: 8 }, { id: 'pirate', n: 'Pirates', need: 20 }, { id: 'chef', n: 'Head Chefs', need: 34 }, { id: 'party', n: 'Party Time', need: 50 }, { id: 'wizard', n: 'Sea Wizards', need: 68 }, { id: 'samurai', n: 'Samurai', need: 88 }, { id: 'royal', n: 'Royals', need: 108 }];
export const GIFTS = [{ c: 150 }, { b: 1 }, { c: 300 }, { b: 1 }, { c: 600 }, { b: 2 }, { b: 3, c: 1500 }];
export const MISSIONS = [{ k: 'win', n: g => 'Win ' + g + ' battles', a: 2 }, { k: 'kill', n: g => 'Beat ' + g + ' rivals', a: 90 }, { k: 'cast', n: g => 'Use ' + g + ' powers', a: 12 }, { k: 'clam', n: g => 'Grab ' + g + ' giant pearls', a: 4 }, { k: 'build', n: g => 'Build or grow ' + g + ' nests', a: 14 }, { k: 'champ', n: g => 'Call ' + g + ' champions', a: 4 }, { k: 'raze', n: g => 'Break ' + g + ' buildings', a: 10 }];
