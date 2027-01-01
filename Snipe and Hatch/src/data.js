// All content and number tables. No DOM and no rendering, so the economy can be simulated in Node.
export const DEPTH = 40, RISE = 5, FIRST = -30;
export const ZONES = [
  { name: 'Clover Meadow', a: '#6fd63a', cliff: '#8a5a34', leaf: '#3fae2c', trunk: '#8b5a2b', tree: 'leaf', tint: '#7ee04a' },
  { name: 'Sunny Savanna', a: '#ffc53d', cliff: '#c9692c', leaf: '#8fb52e', trunk: '#7a4a24', tree: 'acacia', tint: '#ffc53d' },
  { name: 'Coral Lagoon', a: '#2fd3d0', cliff: '#e98a9c', leaf: '#ff6f91', trunk: '#ffd9a0', tree: 'coral', tint: '#35dcd8' },
  { name: 'Frost Fields', a: '#e6f6ff', cliff: '#7fb4e6', leaf: '#5fa8c9', trunk: '#6b5648', tree: 'pine', tint: '#cfefff' },
  { name: 'Candy Hills', a: '#ff9ad2', cliff: '#a45cd6', leaf: '#ff4f9a', trunk: '#ffffff', tree: 'candy', tint: '#ff8fcf' },
  { name: 'Ember Rocks', a: '#5a3a42', cliff: '#ff6a1f', leaf: '#ff7a1a', trunk: '#2b1d24', tree: 'ember', tint: '#ff7a2b' },
  { name: 'Crystal Caverns', a: '#8d63ff', cliff: '#4a2fb0', leaf: '#63f0ff', trunk: '#d59bff', tree: 'crystal', tint: '#a27cff' },
  { name: 'Starfall Peak', a: '#24307e', cliff: '#121a4d', leaf: '#ffe45c', trunk: '#49f2c2', tree: 'star', tint: '#5d7bff' },
];
export const halfW = i => 27 + 7 * i, zoneZ = i => FIRST - DEPTH * i, floorY = i => RISE * i;
export const zoneAt = z => Math.floor((FIRST - z) / DEPTH);

// Species: five per zone, from common to the zone's legend. m = model recipe, read by creatures.js
const Q = (c, c2, c3, o = {}) => Object.assign({ t: 'quad', c, c2, c3 }, o);
const raw = [
  ['Bunny', Q('#f4efe6', '#ffb7c5', '#ffffff', { b: [1.2, 1.1, 1.5], l: [.36, .4], h: [1.1, 1, .95], ear: 'long', tail: 'puff', hop: 1 })], ['Sheep', Q('#ffffff', '#4a4350', '#f0e8dc', { b: [1.7, 1.5, 2.1], l: [.36, .7], h: [.85, .9, .95], hc: '#4a4350', ear: 'flop', wool: 1, tail: 'puff' })], ['Pig', Q('#ff9fb4', '#ff7d9a', '#ffc2cf', { b: [1.6, 1.3, 2.1], l: [.42, .6], h: [1.2, 1.1, .9], sn: [.6, .45, .25], ear: 'point', tail: 'curl' })], ['Fox', Q('#ff8a2b', '#fff3e0', '#3a2a2a', { b: [1.1, 1, 2], l: [.34, .8], lc: '#3a2a2a', h: [1.1, .95, .9], sn: [.45, .4, .55], ear: 'point', tail: 'bush' })], ['Royal Stag', Q('#b8743a', '#ffe9c4', '#ffd23f', { b: [1.3, 1.3, 2.3], l: [.36, 1.5], n: [.6, 1.1], h: [.9, .85, 1], sn: [.5, .45, .4], ear: 'flop', horn: 'antler', tail: 'puff', s: 1.25 })],
  ['Warthog', Q('#a5673f', '#7a4427', '#fff3da', { b: [1.5, 1.3, 2.1], l: [.36, .7], h: [1.1, 1, 1.1], sn: [.6, .5, .4], ear: 'point', horn: 'tusk', mane: 'ridge', tail: 'thin' })], ['Zebra', Q('#ffffff', '#2b2733', '#2b2733', { b: [1.3, 1.3, 2.3], l: [.36, 1.3], n: [.6, .9], h: [.85, .8, 1.2], sc: '#2b2733', ear: 'point', mane: 'ridge', pat: 'stripe', tail: 'thin' })], ['Giraffe', Q('#ffd35c', '#b4662a', '#b4662a', { b: [1.3, 1.4, 2], l: [.36, 1.8], n: [.6, 2.6], h: [.85, .8, 1.1], ear: 'flop', horn: 'nub', pat: 'spot', tail: 'thin', s: .95 })], ['Lion', Q('#f7b13c', '#fff0c9', '#a5481c', { b: [1.4, 1.3, 2.3], l: [.46, .9], h: [1.2, 1.1, .9], sn: [.6, .45, .35], ear: 'round', mane: 'full', tail: 'tuft', s: 1.1 })], ['Elephant', Q('#8fa3bd', '#ffb3c0', '#ffffff', { b: [2.2, 2, 2.7], l: [.7, 1.1], h: [1.5, 1.5, 1.2], ear: 'big', horn: 'tusk', trunk: 1, tail: 'thin', s: 1.25 })],
  ['Crab', { t: 'crab', c: '#ff5a4d', c2: '#ffb199', c3: '#ffffff' }], ['Turtle', Q('#7ddc7a', '#2f8f5b', '#ffe08a', { b: [1.7, .5, 2.1], l: [.5, .4], h: [.8, .75, .85], shell: 1, tail: 'thin' })], ['Flamingo', { t: 'bird', c: '#ff7fb0', c2: '#ffd1e3', c3: '#3a2a3a', b: [1.1, 1, 1.5], l: 1.8, n: 1.5, beak: [.3, .3, .6] }], ['Axolotl', Q('#ffb3d9', '#ff5fa2', '#ffffff', { b: [1.1, .9, 2.2], l: [.32, .4], h: [1.4, 1, 1], gill: 1, tail: 'fin' })], ['Sea Dragon', Q('#1fb6c9', '#ffe27a', '#ff6fa8', { b: [1.3, 1.2, 2.7], l: [.46, .8], n: [.7, 1.4], h: [1, .9, 1.2], horn: 'swept', mane: 'spike', wing: 'fin', tail: 'fin', s: 1.3 })],
  ['Penguin', { t: 'bird', c: '#2f3c58', c2: '#ffffff', c3: '#ffa62b', b: [1.3, 1.7, 1.1], l: .25, n: 0, beak: [.4, .25, .4], up: 1 }], ['Husky', Q('#6f86a6', '#ffffff', '#2c3a52', { b: [1.2, 1.1, 2], l: [.4, .9], lc: '#ffffff', h: [1.1, 1, .85], sn: [.5, .45, .5], ear: 'point', tail: 'bush' })], ['Polar Bear', Q('#ffffff', '#dfeaf4', '#2f3440', { b: [1.9, 1.7, 2.6], l: [.62, .9], h: [1.2, 1.1, 1], sn: [.6, .5, .5], ear: 'round', tail: 'puff', s: 1.1 })], ['Yak', Q('#6b4532', '#4b2e22', '#ffe9c4', { b: [1.9, 1.7, 2.4], l: [.5, .8], h: [1.2, 1.1, 1], sn: [.8, .5, .35], ear: 'flop', horn: 'bull', skirt: 1, tail: 'tuft', s: 1.1 })], ['Mammoth', Q('#8c5a3c', '#6d412a', '#fff6e0', { b: [2.3, 2.2, 2.7], l: [.75, 1.1], h: [1.6, 1.6, 1.2], ear: 'flop', horn: 'bigtusk', trunk: 1, skirt: 1, crest: 1, tail: 'tuft', s: 1.3 })],
  ['Gummy Bear', Q('#ff4d6d', '#ff8fa3', '#ffd6de', { b: [1.5, 1.5, 1.6], l: [.55, .6], h: [1.3, 1.2, 1], sn: [.5, .4, .25], ear: 'round', tail: 'puff' })], ['Choco Cow', Q('#fff1dc', '#6b3a22', '#ff9fc4', { b: [1.7, 1.5, 2.3], l: [.44, .8], h: [1.1, 1, .9], sn: [.9, .5, .35], sc: '#ff9fc4', ear: 'flop', horn: 'nub', pat: 'spot', tail: 'tuft' })], ['Jelly Frog', { t: 'frog', c: '#5fe08a', c2: '#d7ffd9', c3: '#ff6fb5' }], ['Cotton Llama', Q('#ffc7ec', '#a8e6ff', '#ffffff', { b: [1.5, 1.4, 2], l: [.4, 1], n: [.75, 1.5], h: [.9, .85, .95], sn: [.55, .4, .3], ear: 'long', wool: 1, tail: 'puff' })], ['Sugar Unicorn', Q('#ffffff', '#ff8fd0', '#8fe3ff', { b: [1.3, 1.3, 2.2], l: [.4, 1.3], n: [.65, 1.1], h: [.9, .85, 1.2], ear: 'point', horn: 'uni', mane: 'rain', wing: 'feather', tail: 'rain', s: 1.25 })],
  ['Coal Gecko', Q('#3b3440', '#ff7a1a', '#ffc23a', { b: [1.1, .7, 2.2], l: [.34, .4], h: [1.1, .8, 1.1], mane: 'spike', glow: 1, tail: 'long' })], ['Ash Wolf', Q('#4a4552', '#ff6a1f', '#ff9d3a', { b: [1.3, 1.2, 2.2], l: [.4, 1], h: [1.1, 1, .9], sn: [.5, .45, .6], ear: 'point', mane: 'ridge', glow: 1, tail: 'bush' })], ['Lava Bull', Q('#54262a', '#ff5a1f', '#ffd9a0', { b: [1.9, 1.7, 2.4], l: [.5, .9], h: [1.2, 1.1, 1], sn: [.8, .5, .3], ear: 'flop', horn: 'bull', pat: 'crack', glow: 1, tail: 'tuft', s: 1.1 })], ['Cinder Rhino', Q('#6a5a62', '#ff7a2b', '#ffe0b0', { b: [2, 1.8, 2.7], l: [.6, .8], h: [1.2, 1.1, 1.4], ear: 'point', horn: 'rhino', pat: 'crack', glow: 1, tail: 'thin', s: 1.15 })], ['Phoenix', { t: 'bird', c: '#ff5a1f', c2: '#ffd23f', c3: '#ffea8a', b: [1.3, 1.3, 1.8], l: .9, n: .7, beak: [.3, .3, .5], wing: 1, glow: 1, s: 1.35 }],
  ['Geode Turtle', Q('#6f7fa8', '#8b5cff', '#63f0ff', { b: [1.8, .5, 2.2], l: [.52, .45], h: [.85, .8, .9], shell: 2, glow: 1, tail: 'thin' })], ['Crystal Deer', Q('#bfa6ff', '#ffffff', '#63f0ff', { b: [1.2, 1.2, 2.1], l: [.34, 1.4], n: [.55, 1], h: [.85, .8, 1], ear: 'flop', horn: 'antler', glow: 1, tail: 'puff' })], ['Prism Panther', Q('#33246b', '#ff5fd2', '#63f0ff', { b: [1.2, 1.1, 2.4], l: [.4, .9], h: [1.1, .95, .9], sn: [.5, .4, .3], ear: 'round', pat: 'stripe', glow: 1, tail: 'long' })], ['Quartz Gorilla', Q('#7a86b8', '#dff3ff', '#ff8fe0', { b: [1.9, 1.7, 1.6], l: [.75, 1.2], h: [1.2, 1.1, 1], sn: [.8, .5, .25], mane: 'spike', glow: 1, s: 1.15 })], ['Gem Dragon', Q('#7a35e0', '#63f0ff', '#ffd23f', { b: [1.6, 1.5, 2.6], l: [.55, .9], n: [.8, 1.2], h: [1.2, 1, 1.3], horn: 'swept', mane: 'spike', wing: 'bat', glow: 1, tail: 'long', s: 1.35 })],
  ['Moon Rabbit', Q('#cfd6ff', '#7d8bff', '#fff6b0', { b: [1.2, 1.1, 1.5], l: [.36, .5], h: [1.1, 1, .95], ear: 'long', glow: 1, pat: 'spot', tail: 'puff', hop: 1 })], ['Comet Fox', Q('#3a53d9', '#7ff4ff', '#ffffff', { b: [1.1, 1, 2], l: [.34, .8], h: [1.1, .95, .9], sn: [.45, .4, .5], ear: 'point', glow: 1, tail: 'bush' })], ['Void Bear', Q('#2a1b52', '#ff5fd2', '#ffffff', { b: [1.9, 1.7, 2.5], l: [.62, .9], h: [1.3, 1.2, 1], sn: [.6, .5, .4], ear: 'round', pat: 'spot', glow: 1, tail: 'puff', s: 1.1 })], ['Star Tiger', Q('#ffd84a', '#5a2bd0', '#ffffff', { b: [1.5, 1.4, 2.5], l: [.52, .9], h: [1.3, 1.15, .95], sn: [.65, .45, .35], ear: 'round', pat: 'stripe', glow: 1, tail: 'long', s: 1.15 })], ['Galaxy Dragon', Q('#1a1f6b', '#49f2c2', '#ff6fe0', { b: [1.7, 1.6, 2.8], l: [.58, 1], n: [.85, 1.5], h: [1.3, 1.1, 1.4], horn: 'swept', mane: 'spike', wing: 'bat', glow: 1, tail: 'long', s: 1.5 })],
];
const ODDS = [2, 4, 8, 20, 80], ZODDS = [1, 4, 15, 60, 250, 1000, 5000, 25000], PAY = [1, 1.6, 2.6, 5, 15];
export const WEIGHT = [48, 27, 15, 7.5, 2.5];
export const SPECIES = raw.map(([name, m], i) => { const z = Math.floor(i / 5), k = i % 5; return { i, name, m, z, k, odds: ODDS[k] * ZODDS[z], pay: PAY[k] * Math.pow(6, z), s: (m.s || 1), kg: [6, 60, 90, 25, 160][k] * (1 + z * .4) }; });
export const RAR = ['#ffffff', '#7dff7a', '#5cc8ff', '#d08bff', '#ffd23f'];

// Egg sizes: luck score needed, income multiplier, size on screen
export const SIZES = [
  { name: 'NORMAL', at: 1, pay: 1, s: 1, c: '#ffffff' }, { name: 'BIG', at: 12, pay: 1.5, s: 1.45, c: '#8dff6e' }, { name: 'LARGE', at: 80, pay: 2.3, s: 2.1, c: '#5cc8ff' },
  { name: 'HUGE', at: 600, pay: 3.6, s: 3, c: '#c77dff' }, { name: 'MASSIVE', at: 6000, pay: 5.6, s: 4.3, c: '#ffb52e' }, { name: 'GIGANTIC', at: 8e4, pay: 9, s: 6, c: '#ff5a4d' },
  { name: 'COLOSSAL', at: 2e6, pay: 14, s: 8.4, c: '#ff5fd2' }, { name: 'TITAN', at: 1.5e8, pay: 23, s: 12, c: '#59f5ff' }, { name: 'MYTHIC', at: 5e10, pay: 40, s: 17, c: '#fff27a' }];
export const MUTS = [
  { name: '', pay: 1, odds: 1, p: 0 }, { name: 'Golden', pay: 2, odds: 12, p: .06, c: '#ffd23f' }, { name: 'Frosty', pay: 2.5, odds: 20, p: .04, c: '#9fe8ff' }, { name: 'Toxic', pay: 3.5, odds: 35, p: .025, c: '#9dff3a' },
  { name: 'Lava', pay: 5, odds: 60, p: .015, c: '#ff7a2b' }, { name: 'Shadow', pay: 7, odds: 110, p: .009, c: '#b07bff' }, { name: 'Neon', pay: 10, odds: 200, p: .005, c: '#3dffe0' }, { name: 'Rainbow', pay: 16, odds: 500, p: .002, c: '#ff7ad9' }, { name: 'Cosmic', pay: 30, odds: 1500, p: .0007, c: '#8f9bff' }];

export const RIFLES = [
  { name: 'Pea Popper', cost: 0, dice: 3, c: ['#ff9d2e', '#3ec1b8', '#4a4a5e'], len: 2.2 }, { name: 'Twig Shot', cost: 450, dice: 3, c: ['#a8672f', '#7ed957', '#5b3a22'], len: 2.5 },
  { name: 'Coral Lance', cost: 1.4e4, dice: 4, c: ['#ff6f91', '#ffe9c4', '#2fb9c9'], len: 2.7 }, { name: 'Frost Piercer', cost: 4e5, dice: 4, c: ['#dff4ff', '#4aa3ff', '#2f4f8f'], len: 2.9 },
  { name: 'Candy Cannon', cost: 1.1e7, dice: 5, c: ['#ff5fae', '#ffffff', '#8fe3ff'], len: 2.7, fat: 1 }, { name: 'Magma Rail', cost: 3e8, dice: 5, c: ['#3b2b33', '#ff7a1a', '#ffd23f'], len: 3.2, glow: 1 },
  { name: 'Prism Beam', cost: 8e9, dice: 6, c: ['#6a3df0', '#63f0ff', '#ff8fe0'], len: 3.2, glow: 1 }, { name: 'Star Splitter', cost: 2.2e11, dice: 6, c: ['#1f2a78', '#ffe45c', '#49f2c2'], len: 3.5, glow: 1 },
  { name: 'Comet Crown', cost: 6e12, dice: 7, c: ['#ffd23f', '#ff4d6d', '#ffffff'], len: 3.5, fat: 1, glow: 1 }, { name: 'Infinity Eye', cost: 1.8e14, dice: 8, c: ['#12131f', '#ff3df0', '#3dffe0'], len: 3.8, fat: 1, glow: 1 }];
export const reach = r => Math.min(ZONES.length, r + 1);

// Workshop. v = value shown for a level
export const UPS = [
  { k: 'gold', name: 'Golden Dice', ic: 'gdie', max: 25, cost: l => 120 * Math.pow(2.05, l), v: l => Math.round(goldChance(l) * 100) + '%' },
  { k: 'mag', name: 'Dice Magnet', ic: 'magnet', max: 15, cost: l => 90 * Math.pow(2.9, l), v: l => '+' + l * 10 + '%' },
  { k: 'food', name: 'Tasty Food', ic: 'food', max: 999, cost: l => 60 * Math.pow(1.5, l), v: l => 'x' + (1 + l * .12).toFixed(2) },
  { k: 'die', name: 'Extra Die', ic: 'die', max: 4, cost: l => 4000 * Math.pow(90, l), v: l => '+' + l },
  { k: 'night', name: 'Night Shift', ic: 'moon', max: 10, cost: l => 300 * Math.pow(3.6, l), v: l => 2 + l + 'h' }];
export const goldChance = l => .05 + l * .03;
export const PENS0 = 4, PENS = 12, penCost = n => 250 * Math.pow(16, n - PENS0);

export const FITS = [
  { id: 'ranger', name: 'Ranger', cost: 0, c: ['#ff7a2b', '#2f6f86', '#ffe0b8', '#3b4a6b'], hat: 'cap' }, { id: 'frog', name: 'Hopper', cost: 60, c: ['#5fd04a', '#2f8f3a', '#ffe0b8', '#2f6f3a'], hat: 'frog' },
  { id: 'chef', name: 'Chef', cost: 90, c: ['#ffffff', '#e8413f', '#e8b488', '#33384a'], hat: 'chef' }, { id: 'diver', name: 'Diver', cost: 140, c: ['#ffd23f', '#1f6fc9', '#c98a5a', '#1f3f7a'], hat: 'dome' },
  { id: 'viking', name: 'Viking', cost: 200, c: ['#8a5a34', '#c9ced8', '#ffe0b8', '#54382a'], hat: 'viking' }, { id: 'wizard', name: 'Wizard', cost: 280, c: ['#6a3df0', '#ffd23f', '#e8b488', '#3a2490'], hat: 'wizard' },
  { id: 'robot', name: 'Robot', cost: 380, c: ['#c3cfdd', '#3dffe0', '#8fa0b5', '#5a6a80'], hat: 'robot' }, { id: 'king', name: 'Star King', cost: 600, c: ['#e8315a', '#ffd23f', '#c98a5a', '#ffffff'], hat: 'crown' }];

// Weather runs on the wall clock, so everybody sees the same thing: 100 seconds in every 4 minutes
export const EVERY = 240, LASTS = 100;
export const EVENTS = [
  { k: 'mut', m: 1, name: 'Golden Hour', c: '#ffd23f', sky: ['#ffb54a', '#fff0b8'] }, { k: 'luck', name: 'Lucky Stars', sub: 'x5 luck', c: '#8dff6e', sky: ['#1f2f86', '#7f7bff'] }, { k: 'mut', m: 2, name: 'Blizzard', c: '#9fe8ff', sky: ['#7fb0dc', '#eaf6ff'] },
  { k: 'rare', name: 'Stampede', sub: 'Rare animals', c: '#ff9d5c', sky: ['#4aa8f0', '#ffd9a8'] }, { k: 'mut', m: 4, name: 'Lava Rain', c: '#ff7a2b', sky: ['#7a2330', '#ffa04a'] }, { k: 'mut', m: 3, name: 'Toxic Fog', c: '#9dff3a', sky: ['#3f8f5a', '#d9ff8a'] }, { k: 'mut', m: 7, name: 'Rainbow Sky', c: '#ff7ad9', sky: ['#7a6bff', '#ffb3e6'] }];
export function eventNow(t = Date.now()) { const s = t / 1000, n = Math.floor(s / EVERY), left = LASTS - (s - n * EVERY); const e = EVENTS[n % EVENTS.length]; return left > 0 ? { e, left, n } : { e: null, next: EVENTS[(n + 1) % EVENTS.length], left: EVERY - (s - n * EVERY), n }; }

export const GIFTS = [{ m: 6 }, { c: 15 }, { m: 12 }, { c: 25 }, { m: 25 }, { c: 40 }, { m: 60, c: 80 }];
export const QUESTS = [
  { k: 'catch', t: n => 'Catch ' + n + ' animals', n: l => 5 + l * 2, ic: 'paw' }, { k: 'dice', t: n => 'Collect ' + n + ' dice', n: l => 15 + l * 8, ic: 'die' }, { k: 'gold', t: n => 'Roll ' + n + ' golden dice', n: l => 4 + l * 2, ic: 'gdie' },
  { k: 'bull', t: n => 'Hit ' + n + ' bullseyes', n: l => 3 + l, ic: 'quest' }, { k: 'mut', t: n => 'Catch ' + n + ' mutations', n: l => 1 + Math.floor(l / 2), ic: 'clover' }, { k: 'huge', t: n => 'Hatch ' + n + ' HUGE or bigger', n: l => 1 + Math.floor(l / 2), ic: 'book' }, { k: 'pet', t: n => 'Pet ' + n + ' zoo animals', n: l => 6 + l * 2, ic: 'paw' }, { k: 'mini', t: n => 'Play ' + n + ' mini games', n: l => 2 + Math.floor(l / 3), ic: 'die' }];
// Mini games in the base. medals = scores for one, two and three stars
export const MINIS = {
  g0: { name: 'Target Gallery', tip: 'Tap the targets!', sub: 'Leave the black ones', time: 25, medals: [20, 70, 130] },
  g1: { name: 'Clover Rain', tip: 'Catch what falls!', sub: 'Dodge the storm clouds', time: 25, medals: [12, 30, 50] },
  g2: { name: 'Lucky Eggs', tip: 'Follow the clover!', sub: 'Then tap its egg', time: 0, medals: [2, 4, 7] } };
const U = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) { if (n < 1000) return n < 10 && n % 1 > .05 ? n.toFixed(1) : String(Math.floor(n)); let u = 0; while (n >= 999.5 && u < U.length - 1) { n /= 1000; u++; } return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.round(n)).toString().replace(/\.?0+$/, m => m.indexOf('.') >= 0 ? '' : m) + U[u]; }
export const full = n => n < 1e9 ? Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ',') : fmt(n);
