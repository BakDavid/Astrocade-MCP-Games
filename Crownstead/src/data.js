// All content and cost tables of Crownstead.
export const fmt = n => { n = Math.floor(n); if (n < 1000) return '' + n; const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi']; let i = 0; while (n >= 1000 && i < 6) { n /= 1000; i++; } return (n >= 100 ? Math.floor(n) : n >= 10 ? Math.floor(n * 10) / 10 : Math.floor(n * 100) / 100) + u[i]; };

// ---- the town: a square palisade with four gates. Every gate has a road, a spiked barricade and two tower sites.
export const TOWN = 12, FENCE = 15.4, END = 38, GAP = 1.75, HALL = 2.1;
export const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]];               // north, west, south, east
export const onGate = (g, u, o = 0) => { const d = DIRS[g]; return [d[0] * u - d[1] * o, d[1] * u + d[0] * o]; };
export const site = (g, s) => onGate(g, 9.7, s ? 3.7 : -3.7);
export const CORNER = { forge: [9.4, -9.4], barracks: [-9.4, -9.4], squire: [9.4, 9.4], bank: [-9.4, 9.4] }, CHEST = [3.5, 3.5];
export const ZONES = { mine: [19.4, -19.4], shrine: [-19.4, -19.4], siege: [-19.4, 19.4], stable: [19.4, 19.4] };
export const MINE_PILE = [17.1, -16.1];

// ---- the king's bow. One arrow a shot, one more for every rebuilt hall
export const SHOT = { range: 8.5, cd: .46, speed: 27, pierce: 3, dmg: 1 };

// ---- towers. dmg and rate at level 1; each level multiplies damage by LVL
export const LVL = [0, 1, 2.2, 4.6];
export const TOWERS = {
  bolt: { name: 'Ballista', tag: 'Pierces', dmg: 13, cd: .85, range: 18, n: 3 },
  frost: { name: 'Frost Cannon', tag: 'Slows', dmg: 7, cd: 1.35, range: 16, r: 2.1, slow: 2.4 },
  flame: { name: 'Fire Drake', tag: 'Burns', dmg: 5.2, cd: .2, range: 12.5, n: 6 },
  mortar: { name: 'Bombard', tag: 'Blasts', dmg: 24, cd: 2.3, range: 22, r: 2.5, realm: 1 },
  storm: { name: 'Storm Spire', tag: 'Chains', dmg: 14, cd: 1.15, range: 16, n: 6, realm: 2 },
};

// ---- building pads in the order they are offered. w: first wave they show. Costs are first-realm prices
const P = (k, c, w = 1, g, s) => ({ k, c, w, g, s });
export const PADS = [
  P('tower', 14, 1, 0, 0), P('tower', 40, 1, 0, 1), P('squire', 75, 2), P('fence', 95, 2, 0), P('tower', 120, 3, 1, 0), P('hall', 190, 3), P('tower', 230, 4, 1, 1), P('tower', 280, 4, 0, 0),
  P('barracks', 340, 4), P('fence', 390, 5, 1), P('mine', 460, 5), P('tower', 520, 5, 0, 1), P('tower', 580, 7, 2, 0), P('tower', 680, 7, 2, 1), P('forge', 800, 7), P('fence', 860, 8, 2), P('tower', 950, 8, 1, 0),
  P('shrine', 1020, 8), P('squire', 1080, 9), P('tower', 1160, 9, 1, 1), P('barracks', 1260, 10), P('tower', 1340, 12, 3, 0), P('tower', 1450, 12, 3, 1), P('siege', 1610, 12), P('fence', 1700, 12, 3), P('tower', 1820, 13, 2, 0), P('tower', 1940, 14, 2, 1),
  P('hall', 2100, 14), P('stable', 2300, 15), P('fence', 2400, 15, 0), P('mine', 2500, 16), P('tower', 2700, 16, 3, 0), P('tower', 2900, 17, 3, 1), P('forge', 3200, 18), P('squire', 3300, 18), P('tower', 3500, 19, 0, 0), P('fence', 3600, 19, 1),
  P('tower', 3800, 20, 0, 1), P('siege', 4000, 21), P('tower', 4200, 21, 1, 0), P('fence', 4300, 22, 2), P('tower', 4500, 23, 1, 1), P('stable', 4700, 24), P('tower', 4900, 24, 2, 0), P('fence', 5000, 25, 3), P('tower', 5400, 26, 2, 1), P('barracks', 5600, 26), P('tower', 5900, 27, 3, 0), P('forge', 6200, 28), P('tower', 6500, 28, 3, 1),
];
export const RENOWN = 7500;
export const padAt = p => { if (p.k === 'fence') return onGate(p.g, TOWN + 1.5, 3.4); if (p.k === 'tower') return onGate(p.g, 7, p.s ? 3.7 : -3.7); if (p.k === 'hall') return [-3.4, 3.3]; if (p.k === 'renown') return [-3.4, 3.3]; if (ZONES[p.k]) { const z = ZONES[p.k]; return [z[0] * .76, z[1] * .76]; } const c = CORNER[p.k]; return [c[0] * .67, c[1] * .67]; };
export const PADNAME = { squire: 'Squire hired', barracks: 'Archers join', forge: 'Forge lit', hall: 'Hall raised', mine: 'Gold mine', shrine: 'Moon shrine', siege: 'Trebuchet', stable: 'Royal stables', renown: 'Renown' };
export const FENCEHP = [0, 170, 430, 1000, 2300], HALLHP = [600, 1500, 3400];

// ---- enemies. hp, dmg in grunts; v coins; u spacing in the queue
export const FOES = {
  grunt: { hp: 1, v: 1, sp: 2.5, dmg: 1, gap: .82, s: 1 },
  runner: { hp: .6, v: 1, sp: 4.6, dmg: .8, gap: .75, s: .8 },
  shield: { hp: 1.9, v: 2, sp: 2.2, dmg: 1, gap: .95, s: 1.05, guard: 1 },
  archer: { hp: .9, v: 2, sp: 2.4, dmg: 1.4, gap: .85, s: 1, far: 5.5 },
  bomber: { hp: 1.3, v: 3, sp: 3.1, dmg: 14, gap: 1, s: 1, bomb: 1 },
  shaman: { hp: 2.4, v: 4, sp: 2, dmg: .7, gap: 1.1, s: 1.1, heal: 1 },
  rider: { hp: 2.6, v: 3, sp: 5, dmg: 1.8, gap: 1.3, s: 1, lunge: 3 },          // wolf rider: a hard first blow
  drummer: { hp: 2.4, v: 4, sp: 2.3, dmg: .5, gap: 1.2, s: 1.05, drum: 1, far: 2.5 }, // speeds up everyone near him
  mole: { hp: 1.6, v: 3, sp: 2.7, dmg: 1.6, gap: 1, s: 1, dig: 1 },                // tunnels under the wall
  balloon: { hp: 2.2, v: 4, sp: 1.9, dmg: 3, gap: 1.3, s: .95, fly: 1 },           // flies over it and bombs towers
  catapult: { hp: 10, v: 12, sp: 1.6, dmg: 5, gap: 2.8, s: 1, big: 1, siege: 9 },  // stops far out and stuns towers
  ram: { hp: 14, v: 12, sp: 1.4, dmg: 13, gap: 3, s: 1, big: 1, guard: 1, ram: 1 }, // breaks barricades, shrugs off bolts
  brute: { hp: 13, v: 9, sp: 1.7, dmg: 5, gap: 1.9, s: 1, big: 1 },
  captain: { hp: 62, v: 60, sp: 1.8, dmg: 7, gap: 2.6, s: 1, big: 2 },
  boss: { hp: 190, v: 420, sp: 1.6, dmg: 9, gap: 4, s: 1, big: 3 },
};
// ---- every wave is an army of its own. m: who marches and how often, u: engines, w: the wave it first shows in the first realm
export const BANDS = [
  { n: 'Goblin horde', m: { grunt: 10, runner: 3 }, w: 1 },
  { n: 'Fast runners', k: 'runner', m: { runner: 8, grunt: 4 }, w: 2, tip: 'Quick but weak' },
  { n: 'Goblin archers', k: 'archer', m: { archer: 6, grunt: 6 }, w: 3, tip: 'They shoot from afar' },
  { n: 'Shield wall', k: 'shield', m: { shield: 6, archer: 3, grunt: 3 }, w: 6, tip: 'Bolts bounce off' },
  { n: 'Wolf riders', k: 'rider', m: { rider: 6, grunt: 5 }, w: 7, tip: 'Their first hit is hard' },
  { n: 'Boom squad', k: 'bomber', m: { bomber: 3.5, grunt: 7, runner: 2 }, w: 9, tip: 'Stop them before the wall' },
  { n: 'Catapults', k: 'catapult', u: 'catapult', m: { grunt: 7, archer: 3, shield: 2 }, w: 11, tip: 'They stun towers. Go get them!' },
  { n: 'Air raid', k: 'balloon', m: { balloon: 4, grunt: 7 }, w: 13, tip: 'They fly over the walls' },
  { n: 'Battering rams', k: 'ram', u: 'ram', m: { grunt: 7, shield: 3 }, w: 16, tip: 'They crush barricades' },
  { n: 'War drums', k: 'drummer', m: { drummer: 1.2, grunt: 8, rider: 2 }, w: 17, tip: 'Drummers speed up the horde' },
  { n: 'Tunnelers', k: 'mole', m: { mole: 5, grunt: 5, archer: 2 }, w: 19, tip: 'They dig under the walls' },
  { n: 'Dark rites', k: 'shaman', m: { shaman: 1.3, shield: 4, grunt: 6 }, w: 21, tip: 'Shamans heal the horde' },
];
// ---- realms: palette, roads, who debuts and who rules
export const REALMS = [
  { name: 'Greenmeadow', cap: 'Redcap', grass: '#35ab76', dark: '#2a9468', road: '#e3c49c', cliff: '#e9c79b', cliff2: '#8d8794', hood: ['#e52a33', '#d61f2b', '#f03a3a'], skin: '#8fce5a', tree: ['#1f6f63', '#27856f'], wood: '#8a5638', kind: 'pine', debut: 'runner', open: [0, 1, 2, 3], boss: { id: 'grub', name: 'Grubtusk', atk: ['leap', 'slam', 'summon'] }, price: 1, dear: 1, tough: 1 },
  { name: 'Amberwood', cap: 'Thornhood', grass: '#c9a24a', dark: '#b58c3c', road: '#efdcb4', cliff: '#c98f5e', cliff2: '#7d5a52', hood: ['#7a3fc4', '#6a33b0', '#8b4fd6'], skin: '#e0b05a', tree: ['#e0662f', '#f09a34'], wood: '#75492f', kind: 'round', debut: 'shield', open: [1, 3, 0, 2], boss: { id: 'briar', name: 'Old Briarback', atk: ['charge', 'slam', 'barrage'] }, price: 30, dear: 1.1, tough: 1.22 },
  { name: 'Frostfell', cap: 'Frosthood', grass: '#e2eefb', dark: '#c8dcf3', road: '#b9a99c', cliff: '#a9c4e6', cliff2: '#6d86b4', hood: ['#d9343f', '#c22a3a', '#ea4650'], skin: '#7fc4d8', tree: ['#2f7a86', '#3b929a'], wood: '#6d5146', kind: 'snowpine', debut: 'archer', open: [2, 0, 3, 1], snow: 1, boss: { id: 'maw', name: 'Frostmaw', atk: ['barrage', 'leap', 'roar'] }, price: 900, dear: 1.2, tough: 1.48 },
  { name: 'Sunscar', cap: 'Dunehood', grass: '#ecc57c', dark: '#dfb266', road: '#fbe7bd', cliff: '#e08f55', cliff2: '#a85a3e', hood: ['#1f8f9c', '#187a88', '#2ba3ae'], skin: '#d98a4e', tree: ['#4c9a4a', '#5fb056'], wood: '#a56c3f', kind: 'cactus', debut: 'bomber', open: [3, 2, 1, 0], boss: { id: 'sting', name: 'Queen Sandsting', atk: ['charge', 'barrage', 'summon'] }, price: 27000, dear: 1.3, tough: 1.8 },
  { name: 'Gloomfen', cap: 'Bogcap', grass: '#3d7a72', dark: '#33685f', road: '#8f8a78', cliff: '#4e6a78', cliff2: '#33475c', hood: ['#e0459a', '#c93589', '#ee5cab'], skin: '#a6d86a', tree: ['#2c5a6a', '#38707c'], wood: '#5f4a4a', kind: 'willow', debut: 'shaman', open: [0, 2, 1, 3], night: 1, boss: { id: 'bog', name: 'The Bogmother', atk: ['leap', 'summon', 'barrage'] }, price: 8e5, dear: 1.4, tough: 2.15 },
  { name: 'Emberreach', cap: 'Cinderhood', grass: '#6a4a52', dark: '#5a3d47', road: '#c79a7a', cliff: '#5b3b46', cliff2: '#38242f', hood: ['#ff7a1a', '#f0660c', '#ff8f33'], skin: '#8d6fb0', tree: ['#3b2a35', '#4a3440'], wood: '#54363a', kind: 'dead', debut: 'brute', open: [1, 2, 3, 0], ember: 1, night: 1, boss: { id: 'wyrm', name: 'Cinderwyrm', atk: ['barrage', 'charge', 'roar', 'leap'] }, price: 2.4e7, dear: 1.5, tough: 2.55 },
];
export const ROADWAVE = [1, 3, 7, 12], WAVES = 30, STARS = [10, 20, 30];
export const bossWave = w => w % 5 ? '' : w % 30 === 0 || (w > 30 && w % 10 === 0) ? 'boss' : 'captain';

// ---- royal decrees: pick one of three after every captain. sh: icon sheet
export const DECREES = [
  { id: 'arrows', name: 'Sharp Bolts', text: '+15% tower damage', sh: 'd', i: 3 }, { id: 'wall', name: 'Iron Spikes', text: '+35% barricades', sh: 'd', i: 4 }, { id: 'haste', name: 'Quick Hands', text: '+10% tower speed', sh: 'd', i: 5 },
  { id: 'edge', name: 'Keen Arrowheads', text: '+30% king damage', sh: 'd', i: 6 }, { id: 'bow', name: 'Longbows', text: '+50% archer damage', sh: 'd', i: 7 }, { id: 'crit', name: 'Lucky Strike', text: '+7% critical', sh: 'd', i: 8 },
  { id: 'gold', name: 'Royal Mint', text: '+12% coins', sh: 'g', i: 5 }, { id: 'heart', name: 'Stout Heart', text: '+25% king health', sh: 'g', i: 3 }, { id: 'horn', name: 'War Cry', text: '+20% skill charge', sh: 'g', i: 6 },
];
export const SKILLS = [
  { id: 'slam', name: 'Royal Slam', text: 'Blasts everything nearby', i: 0, need: 0 }, { id: 'frost', name: 'Winter Horn', text: 'Freezes the whole horde', i: 1, need: 1 }, { id: 'meteor', name: 'Starfall', text: 'Rains fire on the horde', i: 2, need: 3 },
];

// ---- permanent upgrades, bought with rubies
const pc = v => l => '+' + l * v + '%';
export const GEAR = [
  { k: 'sword', name: 'Royal Bow', unit: 'damage', g: 0, max: 20, val: pc(10), cost: l => 4 + l * 3 }, { k: 'heart', name: 'Royal Armor', unit: 'health', g: 0, max: 15, val: pc(12), cost: l => 4 + l * 3 }, { k: 'boots', name: 'Swift Boots', unit: 'speed', g: 0, max: 8, val: pc(6), cost: l => 5 + l * 4 }, { k: 'horn', name: 'War Horn', unit: 'charge', g: 0, max: 10, val: pc(8), cost: l => 5 + l * 4 },
  { k: 'tower', name: 'Master Builder', unit: 'towers', g: 1, max: 20, val: pc(6), cost: l => 5 + l * 4 }, { k: 'night', name: 'Night Watch', unit: 'away pay', g: 1, max: 10, val: l => 2 + l + 'h', cost: l => 5 + l * 3 },
  { k: 'purse', name: 'Golden Purse', unit: 'coins', g: 2, max: 20, val: pc(6), cost: l => 5 + l * 4 }, { k: 'magnet', name: 'Coin Magnet', unit: 'reach', g: 2, max: 10, val: pc(12), cost: l => 4 + l * 3 },
];
export const OUTFITS = [
  { id: 'king', name: 'Young King', tier: 0, hat: 'crown', coat: '#2f6fe0', trim: '#ffd23a', fur: '#fff6e6', pants: '#4b3a5e', acc: '#d92f45', boot: '#5a3428' },
  { id: 'ranger', name: 'Greenwood Ranger', tier: 0, rubies: 15, hat: 'ranger', coat: '#3f9a4a', trim: '#e8c66a', fur: '#cfe8a8', pants: '#5b4632', acc: '#2a6b3c', boot: '#6a4527' },
  { id: 'jester', name: 'Lucky Jester', tier: 1, rubies: 30, hat: 'jester', coat: '#e03a6a', trim: '#ffd23a', fur: '#fff3e2', pants: '#3a55c8', acc: '#3a55c8', boot: '#ffb41f' },
  { id: 'knight', name: 'Iron Knight', tier: 1, rubies: 45, hat: 'knight', coat: '#9fb0cc', trim: '#e3ebf8', fur: '#c9d5e9', pants: '#5c6a88', acc: '#e8453c', boot: '#6f7f9f' },
  { id: 'pharaoh', name: 'Sun Pharaoh', tier: 1, days: 2, hat: 'pharaoh', coat: '#fff1cf', trim: '#ffc21f', fur: '#2a8fd0', pants: '#e9d3a0', acc: '#1f6fb8', boot: '#c98a2e' },
  { id: 'samurai', name: 'Crimson Shogun', tier: 2, rubies: 80, hat: 'samurai', coat: '#c3263a', trim: '#ffc83d', fur: '#2a2f4a', pants: '#2a2f4a', acc: '#1f2440', boot: '#2a2036', trail: ['#ff9aa8', '#ffd3dc'] },
  { id: 'lion', name: 'Lionheart', tier: 2, days: 4, hat: 'lion', coat: '#e9a23a', trim: '#fff0c4', fur: '#b8602a', pants: '#8a4a26', acc: '#c9302f', boot: '#7a3f22', trail: ['#ffd36a', '#fff0b8'] },
  { id: 'paladin', name: 'Dawn Paladin', tier: 2, rubies: 120, hat: 'paladin', coat: '#f4f7ff', trim: '#ffcf4a', fur: '#dfe8fa', pants: '#8fa3cc', acc: '#3f8fe8', boot: '#c9a040', trail: ['#fff6c4', '#ffffff'] },
  { id: 'frost', name: 'Winter Sovereign', tier: 3, days: 7, hat: 'frost', coat: '#4aa8e8', trim: '#e4fbff', fur: '#ffffff', pants: '#2f5fae', acc: '#1f4fa0', boot: '#cfeeff', trail: ['#bff2ff', '#ffffff', '#7fd4ff'] },
  { id: 'phoenix', name: 'Phoenix Regent', tier: 3, rubies: 200, hat: 'phoenix', coat: '#e8432a', trim: '#ffcf3a', fur: '#ffb02e', pants: '#8a2436', acc: '#ff7a1f', boot: '#7a2a2a', trail: ['#ff7a1f', '#ffd23a', '#ff4d2e'] },
  { id: 'shade', name: 'Night Reaper', tier: 3, days: 14, hat: 'shade', coat: '#4b3a7e', trim: '#b98cff', fur: '#2a2148', pants: '#2a2148', acc: '#7fffd4', boot: '#1f1a34', trail: ['#b98cff', '#7fffd4'] },
  { id: 'wyrm', name: 'Wyrmking', tier: 4, bosses: 6, hat: 'wyrm', coat: '#7a1f3a', trim: '#ffb41f', fur: '#ff7a3a', pants: '#3a1a2e', acc: '#ff9a2e', boot: '#2e1626', trail: ['#ff5a1f', '#ffd23a', '#c93aff'] },
];
export const GIFTS = [{ m: 6 }, { r: 4 }, { m: 10 }, { r: 6 }, { m: 16 }, { r: 8 }, { r: 20 }];
const N = (a, b, m) => l => Math.min(m, a + b * l);
export const ORDERS = [
  { k: 'kill', name: 'Beat goblins', n: N(150, 40, 900) }, { k: 'brute', name: 'Topple brutes', n: N(5, 2, 40) }, { k: 'wave', name: 'Clear waves', n: N(5, 1, 15) }, { k: 'coin', name: 'Grab coins', n: N(150, 40, 900) },
  { k: 'captain', name: 'Beat captains', n: N(1, .25, 4) }, { k: 'skill', name: 'Use your skill', n: N(4, 1, 15) }, { k: 'build', name: 'Finish buildings', n: N(3, .4, 8) }, { k: 'rally', name: 'Rally towers (s)', n: N(60, 15, 300) },
];
// ---- monster book: kills needed for each of three stars, and the rubies they pay
export const BOOK = [
  ...REALMS.map((r, i) => ({ id: 'g' + i, name: r.cap, k: 'grunt', r: i, t: 0 })), { id: 'runner', name: 'Imp Runner', k: 'runner', r: 0, t: 0 }, { id: 'shield', name: 'Shieldling', k: 'shield', r: 0, t: 0 }, { id: 'archer', name: 'Archer', k: 'archer', r: 0, t: 0 }, { id: 'bomber', name: 'Boomer', k: 'bomber', r: 0, t: 0 }, { id: 'shaman', name: 'Shaman', k: 'shaman', r: 0, t: 0 }, { id: 'rider', name: 'Wolf Rider', k: 'rider', r: 0, t: 0 }, { id: 'balloon', name: 'Balloonist', k: 'balloon', r: 0, t: 0 }, { id: 'drummer', name: 'Drummer', k: 'drummer', r: 0, t: 0 }, { id: 'mole', name: 'Tunneler', k: 'mole', r: 0, t: 0 },
  { id: 'brute', name: 'Shield Brute', k: 'brute', r: 0, t: 1 }, { id: 'catapult', name: 'Catapult', k: 'catapult', r: 0, t: 1 }, { id: 'ram', name: 'Battering Ram', k: 'ram', r: 0, t: 1 }, { id: 'captain', name: 'Captain', k: 'captain', r: 0, t: 2 }, ...REALMS.map((r, i) => ({ id: 'b' + i, name: r.boss.name, k: 'boss', r: i, t: 3 })),
];
export const NEED = [[100, 800, 5000], [10, 80, 500], [2, 12, 50], [1, 3, 10]], BOOKPAY = [[1, 3, 6], [1, 3, 6], [2, 4, 8], [5, 8, 15]];
export const needXp = l => Math.round(40 * Math.pow(l, 1.5) + 40 * l);
