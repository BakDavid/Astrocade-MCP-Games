// Every content table lives here: bays, fish, pads, gear, outfits, orders and gifts.

// kind picks the body shape; a/b/c are back, belly and fin colors. units = portions one fish gives.
const F = (id, name, kind, a, b, c, tier, size) => ({ id, name, kind, a, b, c, tier, size, units: [1, 1, 8, 20, 60][tier], hold: [0, 0, .7, .5, 0][tier] });
export const TIERS = ['Common', 'Common', 'Big', 'Rare', 'Legend'];

// price = [first kitchen, second kitchen] per portion. grow stretches the cost of everything in the bay.
export const BAYS = [
  { name: 'Salmon Shore', dish: ['steak', 'bowl'], price: [2, 6], grow: 1, water: ['#2f86d6', '#1c62b4'], snow: '#e3ecfb', ground: '#d9a184', tree: ['#7fa6c4', '#dcecf8'], coats: ['#f5b62a', '#f0a01e', '#ffc93f'], feat: {},
    fish: [F('salmon', 'Frost Salmon', 'fish', '#51618f', '#d4dcee', '#3f4f80', 0, 1), F('herring', 'Silver Herring', 'fish', '#7f9cc4', '#f1f6ff', '#5f7dab', 1, .85), F('tuna', 'Blue Tuna', 'fish', '#29549c', '#c9d9f2', '#f2c33c', 2, 2.1), F('ruby', 'Ruby Trout', 'fish', '#e2435a', '#ffd9c9', '#a81f45', 3, 1.25), F('ironjaw', 'Old Ironjaw', 'pike', '#4b6a5c', '#dfe5c4', '#c98a34', 4, 4.4)] },
  { name: 'Crab Cove', dish: ['skewer', 'bowl'], price: [11, 34], grow: 1.9, water: ['#1fa3a8', '#0f7585'], snow: '#e2f3f3', ground: '#d8a578', tree: ['#5fa593', '#dff5ee'], coats: ['#ef5d4c', '#f57f55', '#e8455f'], feat: { floes: 3 },
    fish: [F('snowcrab', 'Snow Crab', 'crab', '#f07a4e', '#ffe2c8', '#d9572f', 0, .95), F('cod', 'Ice Cod', 'fish', '#8b9d7a', '#f3f0d8', '#6d8060', 1, 1), F('kingcrab', 'King Crab', 'crab', '#c9283b', '#ffb29a', '#8f1730', 2, 1.9), F('candycrab', 'Candy Crab', 'crab', '#ff7fc0', '#fff0f8', '#53d6e8', 3, 1.2), F('emperor', 'Crab Emperor', 'crab', '#6b3fc4', '#ffd45c', '#f2a51d', 4, 3.7)] },
  { name: 'Sunset Sound', dish: ['skewer', 'roll'], price: [62, 190], grow: 3.1, water: ['#5b74cf', '#3f4ca6'], snow: '#fbe6e4', ground: '#cf8f7c', tree: ['#b0799f', '#ffe3e6'], coats: ['#4f7df0', '#6b95ff', '#3b62cf'], feat: { current: 1 },
    fish: [F('shrimp', 'Coral Shrimp', 'shrimp', '#ff8a72', '#ffe0cf', '#ef5a55', 0, 1), F('snapper', 'Sunset Snapper', 'fish', '#ff6f4d', '#ffe39e', '#d93f56', 1, 1), F('sunfish', 'Drift Sunfish', 'puffer', '#6d86b8', '#eaf0ff', '#4c6397', 2, 1.8), F('prawn', 'Royal Prawn', 'shrimp', '#8b4df0', '#ffd66b', '#ffb52e', 3, 1.4), F('solara', 'Solara', 'puffer', '#ffb52e', '#fff3b8', '#ff7a2e', 4, 3.6)] },
  { name: 'Lantern Strait', dish: ['roll', 'bowl'], price: [340, 1050], grow: 4.8, night: 1, water: ['#253f8f', '#16245f'], snow: '#a9b8e6', ground: '#a98aa6', tree: ['#3d5796', '#a9c0ee'], coats: ['#ff9e3d', '#ffb963', '#f58427'], feat: { floes: 4 },
    fish: [F('squid', 'Glow Squid', 'squid', '#6ff0e0', '#eafffb', '#38b9d9', 0, 1), F('lantern', 'Lanternfish', 'fish', '#e6ff6b', '#fbffd9', '#7dc93a', 1, .95), F('manta', 'Night Manta', 'ray', '#6a5be8', '#e6e1ff', '#9f94ff', 2, 1.9), F('starjelly', 'Star Jelly', 'jelly', '#ff9af5', '#fff0fe', '#c06bff', 3, 1.35), F('kraken', 'Little Kraken', 'squid', '#ff5a8a', '#ffd9e2', '#b8286a', 4, 3.6)] },
  { name: 'Shark Lagoon', dish: ['steak', 'skewer'], price: [1900, 5800], grow: 7, water: ['#18a7d8', '#0b76b4'], snow: '#eaf5fb', ground: '#e3bd86', tree: ['#4fa8a0', '#eafff8'], coats: ['#3fc48a', '#5fdba2', '#2ba673'], feat: { sharks: 2 },
    fish: [F('puffer', 'Spike Puffer', 'puffer', '#ffc53d', '#fff6da', '#ef8a2b', 0, .95), F('angel', 'Stripe Angel', 'fish', '#30364f', '#ffe15c', '#f6f8ff', 1, 1), F('swordfish', 'Swordfish', 'sword', '#3558a8', '#d8e6ff', '#24407f', 2, 2), F('goldray', 'Golden Ray', 'ray', '#ffc22e', '#fff4c4', '#ff9d1f', 3, 1.4), F('mega', 'Megashark', 'shark', '#5d7390', '#eef4fb', '#465a75', 4, 4.2)] },
  { name: 'Aurora Deep', dish: ['roll', 'cake'], price: [10500, 32000], grow: 10, night: 1, water: ['#234a8c', '#142a63'], snow: '#b4c9ee', ground: '#9c9cc9', tree: ['#3a7f8e', '#a8f0dc'], coats: ['#e557c8', '#f07fdb', '#c93fae'], feat: { sharks: 1, floes: 3, current: 1 },
    fish: [F('koi', 'Aurora Koi', 'fish', '#4dffb8', '#f0fff8', '#36b0ff', 0, 1), F('frostray', 'Frost Ray', 'ray', '#9fe3ff', '#ffffff', '#5db7ff', 1, .9), F('narwhal', 'Narwhal', 'sword', '#8fa6cf', '#f4f8ff', '#f7d98a', 2, 2.1), F('prism', 'Prism Koi', 'fish', '#ff6bd6', '#fff36b', '#5affea', 3, 1.4), F('whale', 'The White Whale', 'whale', '#eaf2ff', '#ffffff', '#b9cdf0', 4, 4.8)] },
];
export const FISH = {}; BAYS.forEach((b, i) => b.fish.forEach(f => { f.bay = i; FISH[f.id] = f; }));

BAYS.forEach(b => { b.dish.push('smoked', 'crate'); b.price.push(Math.round(b.price[1] * 1.6), Math.round(b.price[1] * 2.3)); });

// Layout, in units on one grid; water is z < 0. side = where the crowd stands. Kitchens 0-1 are the middle yards,
// 2 is the smokehouse to the west, 3 the sled dock to the east, which loads crates in bulk instead of feeding a crowd.
export const KITCHENS = [
  { pit: [-4.5, 4.5], tray: [0, 7], counter: [8.3, 7], cash: [5.5, 11], side: 1 },
  { pit: [4.5, 18], tray: [0, 21], counter: [-8.3, 21], cash: [-5.5, 25], side: -1 },
  { pit: [-13.5, 4.5], tray: [-18, 7], counter: [-26.3, 7], cash: [-23.5, 11], side: -1 },
  { pit: [13.5, 18], tray: [18, 21], counter: [26.3, 21], cash: [23.5, 25], side: 1 },
];
export const LAND = { x: 9, gate: 14, end: 27.5, wide: 27 }, SEA = { x: 14.6, west: -29, reef: 31, wall: 15.4, z: -19 };
// Gates between yards. x = the fence runs along x. a and b are the yards on its low and high side.
export const GATES = [{ s: 1, at: [0, 14], x: true, a: 0, b: 1 }, { s: 2, at: [-9, 10], x: false, a: 2, b: 0 }, { s: 3, at: [9, 21], x: false, a: 1, b: 3 }];

// Costs are for the first bay. Saves store pads by index, so new ones go at the end; ORDER says when each appears.
export const PADS = [
  { k: 'net', name: 'Bigger net', at: [4.4, 3], cost: 20 },
  { k: 'fisher', s: 0, name: 'Fisher', at: [-7.3, 3], cost: 70 },
  { k: 'belt', s: 0, name: 'Belt', at: [4, 7], cost: 130 },
  { k: 'cook', s: 0, name: 'Hotter grill', at: [-4.5, 8], cost: 220 },
  { k: 'gate', s: 1, name: 'New kitchen', at: [0, 11], cost: 380 },
  { k: 'net', name: 'Bigger net', at: [4.4, 3], cost: 480 },
  { k: 'belt', s: 1, name: 'Belt', at: [-4, 21], cost: 600 },
  { k: 'fisher', s: 1, name: 'Fisher', at: [7, 25], cost: 760 },
  { k: 'price', s: 0, name: 'Better recipe', at: [1.5, 3], cost: 950 },
  { k: 'cashier', name: 'Cashier', at: [2.6, 11], cost: 1150 },
  { k: 'cook', s: 1, name: 'Hotter fire', at: [4.5, 21], cost: 1600 },
  { k: 'fisher', s: 0, name: 'Fisher', at: [-7.3, 3], cost: 2300 },
  { k: 'price', s: 1, name: 'Better recipe', at: [-4.5, 17], cost: 3400 },
  { k: 'net', name: 'Bigger net', at: [4.4, 3], cost: 3800 },
  { k: 'cook', s: 0, name: 'Hotter grill', at: [-4.5, 8], cost: 6800 },
  { k: 'fisher', s: 1, name: 'Fisher', at: [7, 25], cost: 7600 },
  { k: 'cook', s: 1, name: 'Hotter fire', at: [4.5, 21], cost: 9000 },
  { k: 'tower', name: 'Lighthouse', at: [0, 25], cost: 14000 },
  { k: 'ship', name: 'Set sail', at: [-3.2, 11], cost: 16000 },
  { k: 'gate', s: 2, name: 'Smokehouse', at: [-6.9, 10], cost: 2000 },
  { k: 'belt', s: 2, name: 'Belt', at: [-22, 7], cost: 2700 },
  { k: 'fisher', s: 2, name: 'Fisher', at: [-10.7, 3], cost: 3000 },
  { k: 'cook', s: 2, name: 'Hotter smoke', at: [-13.5, 8], cost: 4300 },
  { k: 'price', s: 2, name: 'Better recipe', at: [-19.5, 3], cost: 7200 },
  { k: 'reef', name: 'Coral Reef', at: [7.3, 3], cost: 1300 },
  { k: 'gate', s: 3, name: 'Sled dock', at: [7, 21], cost: 5000 },
  { k: 'belt', s: 3, name: 'Belt', at: [22, 21], cost: 5600 },
  { k: 'fisher', s: 3, name: 'Fisher', at: [11, 25], cost: 6200 },
  { k: 'cook', s: 3, name: 'Faster packing', at: [13.5, 21], cost: 8200 },
  { k: 'fisher', s: 2, name: 'Fisher', at: [-10.7, 3], cost: 9800 },
  { k: 'cook', s: 2, name: 'Hotter smoke', at: [-13.5, 8], cost: 10600 },
  { k: 'price', s: 3, name: 'Better crates', at: [22.5, 17], cost: 11400 },
  { k: 'fisher', s: 3, name: 'Fisher', at: [11, 25], cost: 12400 },
  { k: 'cook', s: 3, name: 'Faster packing', at: [13.5, 21], cost: 13200 },
];
export const ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 24, 10, 19, 20, 11, 21, 12, 13, 22, 25, 26, 27, 14, 23, 15, 28, 16, 29, 30, 31, 32, 33, 17, 18];
export const RENOWN = { k: 'renown', name: 'Renown', at: [0, 11], cost: 20000 };

// Permanent upgrades bought with pearls.
export const GEAR = [
  { k: 'fins', name: 'Swift fins', g: 0, max: 8, val: l => '+' + l * 6 + '% speed', cost: l => 4 + l * 4 },
  { k: 'hoop', name: 'Wide hoop', g: 0, max: 8, val: l => '+' + l * 7 + '% net width', cost: l => 5 + l * 5 },
  { k: 'pack', name: 'Deep net', g: 0, max: 10, val: l => '+' + l * 12 + '% load', cost: l => 5 + l * 5 },
  { k: 'tips', name: 'Tip jar', g: 2, max: 20, val: l => '+' + l * 6 + '% cash', cost: l => 6 + l * 4 },
  { k: 'crew', name: 'Crew boots', g: 1, max: 10, val: l => '+' + l * 8 + '% speed', cost: l => 6 + l * 5 },
  { k: 'night', name: 'Night shift', g: 1, max: 10, val: l => 2 + l + 'h away pay', cost: l => 4 + l * 5 },
  { k: 'lure', name: 'Rare lure', g: 2, max: 8, val: l => '+' + l * 20 + '% rare', cost: l => 6 + l * 6 },
];

// Outfits: some cost pearls, some are earned by playing on different days, one by catching every legend.
// tier colors the card; trail = sparkles left behind while moving.
export const OUTFITS = [
  { id: 'scout', name: 'Snow Scout', hat: 'fur', coat: '#f4f6fb', trim: '#7d8db0', fur: '#ffffff', acc: '#2f9fe8', pants: '#3f4f78', tier: 0 },
  { id: 'red', name: 'Red Parka', hat: 'pom', coat: '#e8453c', trim: '#ffffff', fur: '#ffe9d6', acc: '#ffd257', pants: '#4a3b52', tier: 0, pearls: 12 },
  { id: 'penguin', name: 'Penguin', hat: 'penguin', coat: '#2c3654', trim: '#ffb02e', fur: '#ffffff', acc: '#ff6a4d', pants: '#ffb02e', tier: 1, days: 2 },
  { id: 'captain', name: 'Captain', hat: 'captain', coat: '#2a4fa8', trim: '#ffd257', fur: '#f4f6fb', acc: '#e8453c', pants: '#f4f6fb', tier: 1, pearls: 30 },
  { id: 'fox', name: 'Fox Hood', hat: 'fox', coat: '#f07a2b', trim: '#5a3326', fur: '#fff1de', acc: '#4cc3a0', pants: '#5a3326', tier: 1, days: 4 },
  { id: 'diver', name: 'Deep Diver', hat: 'diver', coat: '#e0a63a', trim: '#8a5a2b', fur: '#ffe2a0', acc: '#39b9c9', pants: '#c98b2c', tier: 1, pearls: 45 },
  { id: 'bear', name: 'Polar Bear', hat: 'bear', coat: '#e6eefb', trim: '#6fa8ff', fur: '#ffffff', acc: '#3f7fe8', pants: '#d5e2f7', tier: 2, pearls: 70, trail: ['#ffffff', '#bfe0ff'] },
  { id: 'viking', name: 'Viking', hat: 'viking', coat: '#7a5236', trim: '#ffcf4a', fur: '#e6c79c', acc: '#c9283b', pants: '#4b3a34', tier: 2, days: 7, trail: ['#ffcf4a', '#ff8a4a'] },
  { id: 'pirate', name: 'Pirate King', hat: 'pirate', coat: '#a3243b', trim: '#ffd257', fur: '#fff4dc', acc: '#22283f', pants: '#2b3048', tier: 2, pearls: 95, trail: ['#ffd257', '#fff3b0'] },
  { id: 'chef', name: 'Head Chef', hat: 'chef', coat: '#ffffff', trim: '#e8453c', fur: '#ffffff', acc: '#e8453c', pants: '#4a5674', tier: 2, pearls: 120, trail: ['#ff8a5a', '#ffe27a'] },
  { id: 'shark', name: 'Shark Suit', hat: 'shark', coat: '#5b82b5', trim: '#dfeafa', fur: '#ffffff', acc: '#ff6a5a', pants: '#46648f', tier: 2, pearls: 140, trail: ['#7fd4ff', '#ffffff'] },
  { id: 'astro', name: 'Ice Astronaut', hat: 'astro', coat: '#f2f5fc', trim: '#ff7a2e', fur: '#cfdaf0', acc: '#3f8cff', pants: '#dde5f5', tier: 3, pearls: 170, trail: ['#7fd4ff', '#ffffff', '#ff9d5a'] },
  { id: 'wizard', name: 'Aurora Mage', hat: 'wizard', coat: '#6b46d6', trim: '#5affd0', fur: '#cfd6ff', acc: '#ff7ae0', pants: '#3f2a86', tier: 3, days: 14, trail: ['#5affd0', '#c38bff', '#ff8ae6'] },
  { id: 'dragon', name: 'Frost Dragon', hat: 'dragon', coat: '#2fb8a8', trim: '#ffe27a', fur: '#d8fff2', acc: '#ff6a6a', pants: '#1f8d86', tier: 3, pearls: 240, trail: ['#7dffe4', '#e0fffa', '#4fc8ff'] },
  { id: 'crown', name: 'Legend', hat: 'crown', coat: '#ffc22e', trim: '#fff6d0', fur: '#ffffff', acc: '#d6284f', pants: '#a3243b', tier: 4, legends: 6, trail: ['#ffd23a', '#ffffff', '#ff9d1f'] },
];

// Seven gifts that wait for the player: missing a day never resets them.
export const GIFTS = [{ p: 3 }, { m: 6 }, { p: 5 }, { m: 10 }, { p: 8 }, { m: 16 }, { p: 20 }];

export const ORDERS = [
  { k: 'fish', name: 'Catch fish', n: l => 150 + l * 25 }, { k: 'serve', name: 'Serve guests', n: l => 60 + l * 10 }, { k: 'big', name: 'Catch big fish', n: l => 8 + Math.min(20, l) },
  { k: 'gold', name: 'Catch golden fish', n: l => 25 + Math.min(60, l * 3) }, { k: 'rare', name: 'Catch rare fish', n: l => 2 + Math.min(4, l >> 2) }, { k: 'vip', name: 'Feed VIP guests', n: l => 2 + Math.min(4, l >> 2) }, { k: 'pad', name: 'Build or upgrade', n: () => 2 },
];
export const ALBUM = [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 5, 20], [1, 3, 7]].map((t, i) => i < 2 ? [1, 200, 1500] : i === 2 ? [1, 25, 150] : t);
export const ALBUM_PEARLS = [[1, 3, 8], [1, 3, 8], [2, 5, 10], [4, 8, 15], [10, 15, 30]];
export const STARS = [400, 2500, 12000], STAR_PEARLS = [5, 12, 25];
export const needXp = l => Math.round(25 * Math.pow(1.17, l - 1) + l * 12);
export const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) { n = Math.floor(n); let i = 0; while (n >= 999.5 && i < SUFFIX.length - 1 && (i || n >= 1000)) { n /= 1000; i++; } if (!i) return '' + n; const t = n.toFixed(n < 9.995 ? 2 : n < 99.95 ? 1 : 0); return (t.includes('.') ? t.replace(/\.?0+$/, '') : t) + SUFFIX[i]; }
