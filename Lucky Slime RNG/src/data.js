// All content and numbers. No DOM and no rendering here, so the balance bot can load it.
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'De'];
export function fmt(n) { if (!(n > 0)) return '0'; if (n < 1000) return n < 10 && n % 1 > .05 ? n.toFixed(1) : String(Math.floor(n + 1e-9)); let e = 0; while (n >= 999.5 && e < SUF.length - 1) { n /= 1000; e++; } return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : String(Math.round(n))) + SUF[e]; }
export const full = n => n < 1e15 ? Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') : fmt(n);

// Rarity bands: name, colour, first odds
export const BANDS = [['Common', '#ffffff', 0], ['Uncommon', '#8dff6e', 20], ['Rare', '#5cc8ff', 1e3], ['Epic', '#d59bff', 5e4], ['Legendary', '#ffc53d', 5e6], ['Mythic', '#ff6f91', 1e9], ['Secret', '#6dffe9', 1e12]];
export const band = o => { let i = 0; while (i < BANDS.length - 1 && o >= BANDS[i + 1][2]) i++; return i; };

// name, body colour, second colour, face, features (built in models.js)
const RAW = [
  ['Gloop', '#59d93b', '#c9ff7a', 'smile', ''], ['Sprout', '#8be04a', '#e6ff9a', 'happy', 'leaf'], ['Puddle', '#3fb2ff', '#bff0ff', 'smile', 'drop'], ['Blush', '#ff8fc0', '#ffd9ea', 'uwu', 'cheeks heart'], ['Pebble', '#9aa3b5', '#d9dfea', 'flat', 'stones'],
  ['Toadie', '#f4e3c8', '#ffffff', 'happy', 'mushroom'], ['Bumble', '#ffc928', '#fff0a0', 'open', 'bee'], ['Mittens', '#ffb26b', '#fff1dc', 'cat', 'catears whiskers'], ['Clovey', '#37c46a', '#b5ffce', 'happy', 'clover'], ['Peachy', '#ffa07a', '#ffe0b8', 'uwu', 'peach cheeks'],
  ['Flopsy', '#f3f0ff', '#ffffff', 'cat', 'bunny cheeks'], ['Cocoa', '#8a5536', '#d8a67a', 'smile', 'mug'], ['Prickle', '#3fae5a', '#b4f08a', 'open', 'cactus'], ['Splash', '#26c6da', '#c8fbff', 'happy', 'fins'], ['Frostbit', '#9fe4ff', '#ffffff', 'flat', 'ice'],
  ['Berry', '#ff3f5e', '#ffb0b8', 'smile', 'berry'], ['Bandit', '#7d8597', '#e2e7f0', 'cool', 'mask tail'], ['Turtlo', '#7fd068', '#e6ffc4', 'happy', 'shell'], ['Melon', '#ff5f6d', '#8fe06a', 'open', 'melon'], ['Wicky', '#fff0c9', '#ffffff', 'uwu', 'candle'],
  ['Honeypot', '#ffab1a', '#ffe58a', 'happy', 'honey'], ['Boo', '#e8ecff', '#ffffff', 'ooh', 'ghost'], ['Croak', '#53c22b', '#e9ffb0', 'wide', 'frog'], ['Sprinkles', '#d98a4e', '#ffd9ae', 'happy', 'donut'], ['Bolt', '#ffe02e', '#fffbc2', 'angry', 'bolt'],
  ['Souffle', '#ffe6bd', '#ffffff', 'smile', 'chef'], ['Patchy', '#e0574f', '#ffc2b0', 'open', 'pirate'], ['Cogsworth', '#c98b4b', '#ffe0a8', 'flat', 'gears'], ['Magma', '#3a2a30', '#ff7a1a', 'angry', 'magma'], ['Gemmy', '#a56bff', '#ecd7ff', 'happy', 'gems'],
  ['Wizzle', '#5a63f0', '#c2ccff', 'smile', 'wizard'], ['Axo', '#ff9ecb', '#ffe3f0', 'wide', 'gills cheeks'], ['Beepo', '#b9c6d8', '#f4f8ff', 'robot', 'robot'], ['Sundae', '#ffd3e4', '#ffffff', 'uwu', 'sundae'], ['Bjorn', '#6fc0d8', '#d5f6ff', 'angry', 'viking'],
  ['Disco', '#c7d4ff', '#ffffff', 'cool', 'disco'], ['Sir Jelly', '#8fa4c4', '#dfe9ff', 'flat', 'knight'], ['Puffy', '#ffbe3f', '#fff4cf', 'ooh', 'puffer'], ['Sakura', '#ffa9cf', '#ffeef6', 'uwu', 'blossom'], ['Grimmy', '#4b3f78', '#a99be8', 'glow', 'hood'],
  ['Drako', '#e2342f', '#ffc04a', 'angry', 'dragon'], ['Seraph', '#fff3c4', '#ffffff', 'happy', 'halo wings'], ['Impy', '#b5203f', '#ff8a8a', 'angry', 'imp'], ['Saturno', '#f0a35a', '#ffe2b8', 'smile', 'ring'], ['Fenix', '#ff6a1f', '#ffe14a', 'open', 'flame wingsf'],
  ['Kingsley', '#7a3df0', '#d9bfff', 'smile', 'crown cape'], ['Prismo', '#7df0ff', '#ffffff', 'glow', 'prism'], ['Eclipse', '#17122e', '#ff9a3d', 'glow', 'corona'], ['Galaxia', '#2b1f7a', '#ff7ae0', 'glow', 'galaxy ring'], ['Origin', '#ffd84a', '#ffffff', 'glow', 'antlers halo corona'],
];
const nice = n => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 2)); return Math.round(n / p) * p; };
export const SPECIES = RAW.map(([name, c, d, face, parts], i) => { const odds = i < 4 ? [2, 4, 9, 18][i] : nice(18 * Math.pow(2.08, i - 3) * (1 + .13 * Math.sin(i * 2.4))); return { name, c, d, face, parts: parts ? parts.split(' ') : [], odds, pow: 3 * Math.pow(odds / 2, .5), band: band(odds) }; });
export const SIZES = [{ name: '', s: 1, pow: 1, p: 1 }, { name: 'BIG', s: 1.45, pow: 2.2, p: .1, c: '#8dff6e' }, { name: 'HUGE', s: 2.1, pow: 5, p: .012, c: '#ffb13d' }];
export const FINS = [{ name: '', pow: 1, p: 1, c: '#ffffff' }, { name: 'SHINY', pow: 3, p: .03, c: '#ffe45c' }, { name: 'RAINBOW', pow: 9, p: .003, c: '#ff8ae2' }, { name: 'COSMIC', pow: 35, p: .0002, c: '#a78bff' }];
// One number names a collected slime: species, finish and size
export const key = (id, f, s) => id * 12 + f * 3 + s, unkey = k => ({ id: Math.floor(k / 12), f: Math.floor(k % 12 / 3), s: k % 3 });
export const oddsOf = k => { const u = unkey(k); return SPECIES[u.id].odds * Math.round(1 / FINS[u.f].p) * Math.round(1 / SIZES[u.s].p); };
export const powOf = k => { const u = unkey(k); return SPECIES[u.id].pow * FINS[u.f].pow * SIZES[u.s].pow; };
export const nameOf = k => { const u = unkey(k); return [FINS[u.f].name, SIZES[u.s].name, SPECIES[u.id].name].filter(Boolean).join(' '); };

// Lucky clovers on the reel: multiplier, weight, colour
export const CLOVERS = [[2, 56, '#3fd84a'], [3, 25, '#29d3d8'], [5, 12, '#b04dff'], [10, 5, '#ff4d3d'], [25, 1.7, '#3557ff'], [100, .3, '#ffc42e']], CLOVER_P = .3;
export const DICE = [{ k: 'gold', name: 'Golden die', every: l => 11 - l, luck: 5, ic: 'dgold' }, { k: 'dia', name: 'Diamond die', every: l => 66 - 6 * l, luck: 30, ic: 'ddia' }, { k: 'cosm', name: 'Galaxy die', every: l => 330 - 30 * l, luck: 250, ic: 'dcos' }];

// Zones: price, enemy health and coins. Every owned zone doubles luck
const Z = (name, foe, cost, sky, tint) => ({ name, foe, cost, sky, tint });
export const ZONES = [
  Z('Clover Meadow', 'Thistle', 0, ['#2f9dff', '#c9f1ff'], '#9dff7a'), Z('Mushroom Hollow', 'Snailor', 1500, ['#5a63d8', '#ffd0e6'], '#ff9ad2'), Z('Honey Canyon', 'Stingo', 3.5e4, ['#ff9d3d', '#fff0b0'], '#ffd23f'), Z('Frost Lagoon', 'Brrbear', 1.1e6, ['#3f8fe0', '#e6fbff'], '#9fe9ff'), Z('Candy Dunes', 'Gumcrab', 5e7, ['#ff7ac0', '#ffe9d0'], '#ff9ade'), Z('Ember Forge', 'Cindor', 3e9, ['#3a1626', '#ff7a3d'], '#ff9a4d'),
  Z('Coral Cove', 'Spikefin', 1.2e11, ['#0f7fc8', '#a8fff0'], '#6affdc'), Z('Crystal Deep', 'Shardling', 5e12, ['#1d1656', '#8f6bff'], '#c69bff'), Z('Jungle Temple', 'Tikkor', 2e14, ['#1f8f7a', '#f2ffc0'], '#b6f04a'), Z('Storm Peaks', 'Grumbolt', 6e15, ['#22305e', '#9fb8e6'], '#a9cfff'), Z('Pumpkin Patch', 'Jackling', 1.6e17, ['#2a1450', '#ff9a5a'], '#ffa03a'),
  Z('Neon Arcade', 'Glitchbot', 4e18, ['#0d0a35', '#ff3fc0'], '#4dffe6'), Z('Clockwork Yard', 'Tickbot', 9e19, ['#8a6a4a', '#ffeac0'], '#ffcf6a'), Z('Dragon Roost', 'Drakling', 1.8e21, ['#6a1f3a', '#ffc08a'], '#ff7a5a'), Z('Toy Kingdom', 'Springo', 3.5e22, ['#3fa8ff', '#fff0f8'], '#ffe14a'), Z('Star Throne', 'Voideye', 7e23, ['#05031c', '#5a37c9'], '#d3b5ff'),
];
export const LASTZ = ZONES.length - 1;
// Models, layouts and scenery are listed in the order they were made; this puts them on the map. OLDZ moves saves from the ten-zone version to the same islands
export const ORDER = [0, 1, 2, 3, 4, 5, 10, 6, 11, 7, 12, 8, 13, 14, 15, 9], OLDZ = [0, 1, 2, 3, 4, 5, 7, 9, 11, 15];
export const foeHp = z => 10 * Math.pow(11, Math.min(8, z)) * Math.pow(5.5, Math.max(0, z - 8)), foeCoin = z => 4 * Math.pow(9, z), foeGoop = z => z < 2 ? 0 : Math.pow(2.1, z - 2);
export const BOSS = { hp: 18, coin: 26, goop: 12 }, GOLDFOE = .03;

// Skill tree. col and row place the node, from is the node that opens it
const lvl = (b, g) => l => b * Math.pow(g, l), pct = v => '+' + Math.round((v - 1) * 100) + '%';
export const UPS = [
  { k: 'auto', name: 'Auto Roll', ic: 'droll', col: 2, row: 0, max: 1, cost: () => 30, v: l => l ? 'On' : 'Off' },
  { k: 'luck', name: 'Luck', ic: 'clover', col: 1, row: 1, from: 'auto', max: 40, cost: lvl(60, 2.9), v: l => 'x' + fmt(Math.pow(1.2, l) + .0001) },
  { k: 'slots', name: 'Team size', ic: 'slot', col: 2, row: 1, from: 'auto', max: 5, cost: l => [400, 3e4, 4e6, 2e9, 4e12][l], v: l => 3 + l + ' slimes' },
  { k: 'coin', name: 'Coin income', ic: 'coin', col: 3, row: 1, from: 'auto', max: 40, cost: lvl(90, 2.8), v: l => pct(Math.pow(1.15, l)) },
  { k: 'speed', name: 'Quick roll', ic: 'bolt', col: 0, row: 2, from: 'luck', max: 8, cost: lvl(500, 9), v: l => (1 / Math.pow(.9, l)).toFixed(1) + 'x speed' },
  { k: 'gold', name: 'Golden die', ic: 'dgold', col: 1, row: 2, from: 'luck', max: 5, cost: lvl(2500, 45), v: l => l ? 'x5 luck, every ' + (11 - l) : 'Locked' },
  { k: 'power', name: 'Slime power', ic: 'sword', col: 2, row: 2, from: 'slots', max: 40, cost: lvl(150, 2.7), v: l => pct(Math.pow(1.15, l)) },
  { k: 'foes', name: 'More enemies', ic: 'foe', col: 3, row: 2, from: 'coin', max: 5, cost: lvl(1200, 24), v: l => 5 + l + ' at once' },
  { k: 'walk', name: 'Fast shoes', ic: 'shoe', col: 4, row: 2, from: 'coin', max: 5, cost: lvl(800, 14), v: l => pct(1 + .1 * l) },
  { k: 'clov', name: 'Clover chance', ic: 'clover', col: 0, row: 3, from: 'speed', max: 6, cost: lvl(2e4, 22), v: l => Math.round((CLOVER_P + .025 * l) * 100) + '%' },
  { k: 'dia', name: 'Diamond die', ic: 'ddia', col: 1, row: 3, from: 'gold', max: 5, cost: lvl(2.5e6, 90), v: l => l ? 'x30 luck, every ' + (66 - 6 * l) : 'Locked' },
  { k: 'big', name: 'Big slimes', ic: 'dbig', col: 2, row: 3, from: 'power', max: 10, cost: lvl(1e5, 9), v: l => Math.round(10 * (1 + .15 * l)) + '% chance' },
  { k: 'goop', name: 'Goop drops', ic: 'goop', col: 3, row: 3, from: 'foes', max: 8, cost: lvl(5e4, 13), v: l => l ? pct(Math.pow(1.35, l - 1)).replace('+0%', 'On') : 'Locked' },
  { k: 'boss', name: 'Boss call', ic: 'crown', col: 4, row: 3, from: 'walk', max: 5, cost: lvl(2e5, 16), v: l => 'every ' + (25 - 3 * l) },
  { k: 'reel', name: 'Extra reel', ic: 'droll', col: 0, row: 4, from: 'clov', max: 2, cost: l => [4e8, 2e13][l], v: l => 1 + l + (l ? ' reels' : ' reel') },
  { k: 'cosm', name: 'Galaxy die', ic: 'dcos', col: 1, row: 4, from: 'dia', max: 5, cost: lvl(8e9, 120), v: l => l ? 'x250 luck, every ' + (330 - 30 * l) : 'Locked' },
  { k: 'shiny', name: 'Shiny slimes', ic: 'dshiny', col: 2, row: 4, from: 'big', max: 10, cost: lvl(3e7, 11), v: l => (3 * (1 + .2 * l)).toFixed(1) + '% chance' },
  { k: 'haste', name: 'Attack speed', ic: 'sword', col: 3, row: 4, from: 'goop', max: 10, cost: lvl(6e6, 11), v: l => pct(1 + .1 * l) },
  { k: 'night', name: 'Night shift', ic: 'moon', col: 4, row: 4, from: 'boss', max: 6, cost: lvl(1e6, 14), v: l => 2 + 2 * l + ' hours away' },
];
export const UP = Object.fromEntries(UPS.map(u => [u.k, u]));

// Items: potions run three minutes, dice change the next roll
export const ITEMS = [{ k: 'pluck', name: 'Luck potion', sub: 'x2 luck, 3 min', ic: 'pluck', t: 180, star: 8 }, { k: 'pcoin', name: 'Coin potion', sub: 'x2 coins, 3 min', ic: 'pcoin', t: 180, star: 8 }, { k: 'pspeed', name: 'Turbo potion', sub: 'x1.6 roll speed, 3 min', ic: 'pspeed', t: 180, star: 8 }, { k: 'dbig', name: 'Giant die', sub: 'Next slime is HUGE', ic: 'dbig', star: 20 }, { k: 'dshiny', name: 'Prism die', sub: 'Next slime is SHINY or better', ic: 'dshiny', star: 25 }];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.k, i]));
export const FUSE = 4; // equal slimes needed for one fusion

// Sky events run on the wall clock, the same for everyone: 90 seconds in every 4 minutes
export const EVENTS = [{ k: 'luck', name: 'Clover Rain', sub: 'x2 luck', c: '#2fae3e', sky: ['#1fae7a', '#d9ffb8'] }, { k: 'coin', name: 'Gold Rush', sub: 'x3 coins', c: '#e08a0a', sky: ['#ff9d2e', '#fff3b8'] }, { k: 'shiny', name: 'Prism Hour', sub: 'x5 shiny', c: '#c03fd0', sky: ['#b04df0', '#ffd0f0'] }, { k: 'speed', name: 'Quick Hands', sub: 'x1.5 roll speed', c: '#2c7fe8', sky: ['#1f7bff', '#c8f6ff'] }];
export function eventNow(t = Date.now()) { const P = 240, s = t / 1000, n = Math.floor(s / P), at = s - n * P, i = (n * 7 + (n >> 2)) % 4, nx = ((n + 1) * 7 + (n + 1 >> 2)) % 4; return at < 90 ? { e: EVENTS[i], left: 90 - at } : { e: null, next: EVENTS[nx], left: P - at }; }

export const FITS = [{ id: 'scout', name: 'Leaf Scout', cost: 0 }, { id: 'miner', name: 'Miner', cost: 40 }, { id: 'frog', name: 'Frog Hoodie', cost: 70 }, { id: 'chef', name: 'Chef', cost: 100 }, { id: 'astro', name: 'Astronaut', cost: 150 }, { id: 'wizard', name: 'Wizard', cost: 220 }, { id: 'ninja', name: 'Shadow', cost: 300 }, { id: 'king', name: 'Slime King', cost: 500 }];
export const GIFTS = [{ s: 15 }, { i: 'pluck', n: 2 }, { s: 25 }, { i: 'pcoin', n: 3 }, { i: 'dbig', n: 1 }, { s: 50 }, { s: 80, i: 'dshiny', n: 2 }];
export const QUESTS = [{ k: 'roll', t: n => `Roll ${n} times`, n: l => 20 + 15 * l, ic: 'droll' }, { k: 'kill', t: n => `Defeat ${n} enemies`, n: l => 25 + 20 * l, ic: 'sword' }, { k: 'clover', t: n => `Land ${n} clovers`, n: l => 8 + 5 * l, ic: 'clover' }, { k: 'pick', t: n => `Pick up ${n} clovers`, n: l => 4 + 2 * l, ic: 'clover' }, { k: 'big', t: n => `Roll ${n} big slimes`, n: l => 3 + 2 * l, ic: 'dbig' }, { k: 'boss', t: n => `Defeat ${n} bosses`, n: l => 1 + l, ic: 'crown' }, { k: 'fuse', t: n => `Fuse ${n} slimes`, n: l => 2 + l, ic: 'pot' }, { k: 'chest', t: n => `Open ${n} chests`, n: l => 1 + Math.floor(l / 2), ic: 'gift' }];
