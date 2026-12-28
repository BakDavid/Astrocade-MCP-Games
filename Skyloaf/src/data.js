// Every content table lives here: islands, crops, pads, gear, outfits, orders and gifts.

// kind picks the plant or animal shape; a/b/c are its main, second and accent colors. units = portions of bread one plant gives.
const F = (id, name, kind, a, b, c, tier, size) => ({ id, name, kind, a, b, c, tier, size, units: [.5, .5, 8, 20, 60][tier], hold: [0, 0, 1.1, .74, 0][tier] });

// price = [first bakery, second bakery] per portion. grow stretches the cost of everything on the island.
// feat: cross = gusts turn halfway, whirl = little twisters that hoard wheat, sheep = woolly obstacles, storm = lightning that pops the crop.
export const BAYS = [
  { name: 'Buttercup Rise', dish: ['loaf', 'croissant'], price: [2, 6], grow: 1, sky: ['#48b9e6', '#bdeef2'], grass: ['#8ccb4a', '#74b53c'], soil: '#b98350', ground: '#efcf9e', cloud: '#ffffff', tree: ['#4f9e4a', '#93d35c'], coats: ['#ff8a5c', '#ff7a4e', '#ffa06b'], feat: {},
    fish: [F('wheat', 'Golden Wheat', 'wheat', '#ffc93c', '#b7b64a', '#f0a728', 0, 1), F('barley', 'Honey Barley', 'barley', '#f2a53a', '#a9b24b', '#ffd98a', 1, 1), F('giant', 'Giant Wheat', 'giant', '#ffb42a', '#86a63c', '#ffe08a', 2, 1.5), F('clover', 'Sugar Clover', 'star', '#ff7fb5', '#5fae4e', '#fff0a8', 3, 1.25), F('fluff', 'Fluffernut', 'sheep', '#fff6e6', '#5b4a63', '#ffb9c9', 4, 1.9)] },
  { name: 'Blossom Drift', dish: ['bun', 'donut'], price: [11, 34], grow: 1.9, sky: ['#7fb4f0', '#ffd9e8'], grass: ['#a5d47a', '#8bc067'], soil: '#a9787a', ground: '#f6d3c4', cloud: '#fff3f8', tree: ['#f07fb0', '#ffc0da'], coats: ['#4fb8c9', '#66cbd9', '#3da3b8'], feat: { cross: 1, sheep: 3 },
    fish: [F('rye', 'Pink Rye', 'wheat', '#ff9cc0', '#9db866', '#e86f9e', 0, 1), F('oats', 'Cloud Oats', 'oat', '#fff1d8', '#a6bd6a', '#f3c98e', 1, 1), F('peachkin', 'Peach Pumpkin', 'pumpkin', '#ffa66b', '#6fae55', '#ff8451', 2, 1.5), F('candy', 'Candy Bloom', 'flower', '#ff6fae', '#5fae6a', '#fff3b0', 3, 1.25), F('rosabel', 'Rosabel', 'hare', '#ffe3ec', '#ff9cbc', '#ffffff', 4, 1.9)] },
  { name: 'Amber Terrace', dish: ['pretzel', 'pie'], price: [62, 190], grow: 3.1, sky: ['#f08a5a', '#ffe0a3'], grass: ['#d6b04a', '#c39a3d'], soil: '#9c5a44', ground: '#eec08a', cloud: '#fff0dc', tree: ['#d9622e', '#ffab42'], coats: ['#5a6fd8', '#7287ea', '#475bc2'], feat: { whirl: 2 },
    fish: [F('spelt', 'Amber Spelt', 'wheat', '#ff9a34', '#b58f3a', '#e0702a', 0, 1), F('millet', 'Red Millet', 'millet', '#e2553f', '#a99a45', '#ff9476', 1, 1), F('maize', 'Giant Maize', 'corn', '#ffd23f', '#7fa53d', '#fff0a0', 2, 1.45), F('poppy', 'Fire Poppy', 'flower', '#ff4f3a', '#7c9e45', '#ffd23a', 3, 1.3), F('cinder', 'Cinder', 'fox', '#f5793a', '#fff1de', '#6a3a34', 4, 1.9)] },
  { name: 'Moonmill', dish: ['croissant', 'cake'], price: [340, 1050], grow: 4.8, night: 1, sky: ['#28306f', '#6f6bb8'], grass: ['#4f7f8c', '#41707f'], soil: '#5c4f7a', ground: '#b9a4c4', cloud: '#c9c8f2', tree: ['#3a5c8c', '#7fa6d6'], coats: ['#ffb13d', '#ffc466', '#f59a27'], feat: { sheep: 4, whirl: 1 },
    fish: [F('moonwheat', 'Moonwheat', 'wheat', '#cfe6ff', '#6aa0b0', '#8fb8f5', 0, 1), F('dream', 'Dream Oats', 'oat', '#d7b8ff', '#6f97ab', '#f3e4ff', 1, 1), F('gourd', 'Lantern Gourd', 'pumpkin', '#ffb13d', '#5a9a8a', '#ffe27a', 2, 1.5), F('starlily', 'Star Lily', 'star', '#fff08a', '#6fb0a6', '#ffffff', 3, 1.3), F('hoot', 'Old Hoot', 'owl', '#8a78c9', '#efe6ff', '#ffc23a', 4, 2)] },
  { name: 'Thunder Reach', dish: ['pretzel', 'donut'], price: [1900, 5800], grow: 7, sky: ['#5c7391', '#c3d3d8'], grass: ['#6fae8a', '#5c9c7a'], soil: '#6f6577', ground: '#d8c3a8', cloud: '#cdd6e6', tree: ['#3f7f78', '#79bfa3'], coats: ['#ffd02e', '#ffdc5c', '#f5bd17'], feat: { storm: 1 },
    fish: [F('stormw', 'Storm Wheat', 'wheat', '#4fd0c4', '#7a9f7f', '#2fa39c', 0, 1), F('spark', 'Spark Barley', 'barley', '#ffe04a', '#8aa06a', '#fff6b8', 1, 1), F('popmaize', 'Popcorn Maize', 'corn', '#ffe9a8', '#5f9a62', '#ffffff', 2, 1.45), F('volt', 'Volt Thistle', 'star', '#8f6bff', '#5fa07f', '#e9ff6b', 3, 1.3), F('rumble', 'Rumble', 'ram', '#7f8db0', '#4a4660', '#ffd23a', 4, 2)] },
  { name: 'Aurora Crown', dish: ['bun', 'cake'], price: [10500, 32000], grow: 10, night: 1, sky: ['#17224f', '#2c5a86'], grass: ['#4c9a92', '#3f8782'], soil: '#4f4a80', ground: '#a9b4d8', cloud: '#8fb4d6', tree: ['#5a4fb0', '#8fe0cf'], coats: ['#ff6f91', '#ff8aa6', '#ec567b'], feat: { cross: 1, whirl: 2, storm: 1 },
    fish: [F('auroraw', 'Aurora Wheat', 'wheat', '#6dffc0', '#5aa0a8', '#3fd0e8', 0, 1), F('frostm', 'Frost Millet', 'millet', '#d9f4ff', '#6aa6b8', '#9fd6ff', 1, 1), F('crystal', 'Crystal Wheat', 'giant', '#a98bff', '#5a9aa8', '#e6dcff', 2, 1.5), F('prism', 'Prism Bloom', 'flower', '#ff7ae0', '#5fb0a0', '#fff36b', 3, 1.3), F('nimbus', 'Nimbus', 'whale', '#e6f2ff', '#ffffff', '#9fb8ec', 4, 4.2)] },
];
export const FISH = {}; BAYS.forEach((b, i) => b.fish.forEach(f => { f.bay = i; FISH[f.id] = f; }));
BAYS.forEach(b => { b.dish.push('honey', 'hamper'); b.price.push(Math.round(b.price[1] * 1.6), Math.round(b.price[1] * 2.3)); });

// Layout, in units on one grid. Fields are z < 0. side = where the travellers queue. 0 is the home bakery, 1 the patisserie to the
// south, 2 the honey house to the east with its own field, 3 the airship dock to the south-west, which loads hampers in bulk.
export const KITCHENS = [
  { pit: [4.5, 4.5], tray: [0, 7], counter: [-8.3, 7], cash: [-5.5, 10.7], side: -1 },
  { pit: [-4.5, 19.3], tray: [0, 23], counter: [8.3, 23], cash: [5.5, 26.7], side: 1 },
  { pit: [16.5, 4.5], tray: [20.5, 7], counter: [28.3, 7], cash: [25.5, 10.7], side: 1 },
  { pit: [-16.5, 19.3], tray: [-20.5, 23], counter: [-28.3, 23], cash: [-25.5, 26.7], side: -1 },
];
// Islands: rects are [x0, x1, z0, z1] of solid ground. s = the zone that opens it (0 home, 4 the sunflower terrace).
export const ISLANDS = [
  { s: 0, rects: [[-9, 9, -1, 13], [-14.4, 14.4, -20.4, .4]] }, { s: 1, rects: [[-9, 9, 16, 29]] }, { s: 2, rects: [[12, 29, 0, 13], [16.6, 30.4, -20.4, .8]] },
  { s: 3, rects: [[-29, -12, 16, 29]] }, { s: 4, rects: [[-31.4, -16.6, -20.4, .4]] },
];
// Bridges join islands a and b. p and q are where you step on and off.
export const BRIDGES = [
  { s: 1, a: 0, b: 1, p: [0, 11.6], q: [0, 17.4] }, { s: 2, a: 0, b: 2, p: [7.6, 10], q: [13.4, 10] }, { s: 3, a: 1, b: 3, p: [-7.6, 23], q: [-13.4, 23] },
  { s: 4, a: 0, b: 4, p: [-13, -9], q: [-18, -9] }, { s: 2, a: 0, b: 2, p: [13, -9], q: [18, -9] },
];
// Fields: [x0, x1, z0, z1], in the order home, honey house, terrace
export const FIELDS = [{ s: 0, k: 0, r: [-13.4, 13.4, -19.4, -1.8] }, { s: 2, k: 2, r: [17.6, 29.4, -19.4, -1.8] }, { s: 4, k: 0, r: [-30.4, -17.6, -19.4, -1.2] }];

// Costs are for the first island. Saves store pads by index, so new ones go at the end; ORDER says when each appears.
export const PADS = [
  { k: 'net', name: 'Bigger scythe', at: [-4.4, 3], cost: 20 },
  { k: 'fisher', s: 0, name: 'Farmhand', at: [7.6, 3], cost: 70 },
  { k: 'belt', s: 0, name: 'Belt', at: [-4, 7], cost: 130 },
  { k: 'cook', s: 0, name: 'Hotter oven', at: [4.5, 8.6], cost: 220 },
  { k: 'gate', s: 1, name: 'Patisserie', at: [0, 10.6], cost: 380 },
  { k: 'net', name: 'Bigger scythe', at: [-4.4, 3], cost: 480 },
  { k: 'belt', s: 1, name: 'Belt', at: [4, 23], cost: 600 },
  { k: 'fisher', s: 1, name: 'Farmhand', at: [-7, 26.8], cost: 760 },
  { k: 'price', s: 0, name: 'Better recipe', at: [-1.5, 3], cost: 950 },
  { k: 'cashier', name: 'Cashier', at: [-2.7, 10.6], cost: 1150 },
  { k: 'cook', s: 1, name: 'Hotter oven', at: [-4.5, 23.4], cost: 1600 },
  { k: 'fisher', s: 0, name: 'Farmhand', at: [7.6, 3], cost: 3000 },
  { k: 'price', s: 1, name: 'Better recipe', at: [4.5, 18.6], cost: 4500 },
  { k: 'net', name: 'Bigger scythe', at: [-4.4, 3], cost: 5100 },
  { k: 'cook', s: 0, name: 'Hotter oven', at: [4.5, 8.6], cost: 9700 },
  { k: 'fisher', s: 1, name: 'Farmhand', at: [-7, 26.8], cost: 10900 },
  { k: 'cook', s: 1, name: 'Hotter oven', at: [-4.5, 23.4], cost: 13300 },
  { k: 'tower', name: 'Great windmill', at: [0, 26.8], cost: 21000 },
  { k: 'ship', name: 'Fly onward', at: [2.7, 10.6], cost: 24000 },
  { k: 'gate', s: 2, name: 'Honey house', at: [6.4, 10.6], cost: 2600 },
  { k: 'belt', s: 2, name: 'Belt', at: [24.4, 7], cost: 3600 },
  { k: 'fisher', s: 2, name: 'Farmhand', at: [13.8, 7], cost: 4000 },
  { k: 'cook', s: 2, name: 'Hotter oven', at: [16.5, 8.6], cost: 5800 },
  { k: 'price', s: 2, name: 'Better recipe', at: [22, 3], cost: 10300 },
  { k: 'reef', name: 'Sun Terrace', at: [-7.3, 3], cost: 1300 },
  { k: 'gate', s: 3, name: 'Airship dock', at: [-7, 20.2], cost: 6900 },
  { k: 'belt', s: 3, name: 'Belt', at: [-24.4, 23], cost: 7800 },
  { k: 'fisher', s: 3, name: 'Farmhand', at: [-13.8, 26.8], cost: 8700 },
  { k: 'cook', s: 3, name: 'Faster packing', at: [-16.5, 23.4], cost: 11900 },
  { k: 'fisher', s: 2, name: 'Farmhand', at: [13.8, 7], cost: 14700 },
  { k: 'cook', s: 2, name: 'Hotter oven', at: [16.5, 8.6], cost: 15900 },
  { k: 'price', s: 3, name: 'Better hampers', at: [-24.5, 18.6], cost: 17100 },
  { k: 'fisher', s: 3, name: 'Farmhand', at: [-13.8, 26.8], cost: 18600 },
  { k: 'cook', s: 3, name: 'Faster packing', at: [-16.5, 23.4], cost: 19800 },
  { k: 'nets', name: 'Wind nets', at: [1.4, 3], cost: 430 },
  { k: 'sock', name: 'Windsock', at: [1.4, 3], cost: 4800 },
];
export const ORDER = [0, 1, 2, 3, 4, 34, 5, 6, 7, 8, 9, 24, 10, 19, 20, 11, 21, 12, 35, 13, 22, 25, 26, 27, 14, 23, 15, 28, 16, 29, 30, 31, 32, 33, 17, 18];
export const RENOWN = { k: 'renown', name: 'Renown', at: [0, 10.6], cost: 20000 };

// Permanent upgrades bought with sugar stars.
export const GEAR = [
  { k: 'fins', name: 'Winged boots', g: 0, max: 8, val: l => '+' + l * 6 + '% speed', cost: l => 4 + l * 4 },
  { k: 'hoop', name: 'Long blade', g: 0, max: 8, val: l => '+' + l * 7 + '% reach', cost: l => 5 + l * 5 },
  { k: 'pack', name: 'Deep basket', g: 0, max: 10, val: l => '+' + l * 12 + '% load', cost: l => 5 + l * 5 },
  { k: 'crew', name: 'Early risers', g: 1, max: 10, val: l => '+' + l * 8 + '% speed', cost: l => 6 + l * 5 },
  { k: 'night', name: 'Night bakers', g: 1, max: 10, val: l => 2 + l + 'h away pay', cost: l => 4 + l * 5 },
  { k: 'kite', name: 'Wind kite', g: 2, max: 10, val: l => '+' + l * 20 + '% wind', cost: l => 5 + l * 5 },
  { k: 'tips', name: 'Tip jar', g: 2, max: 20, val: l => '+' + l * 6 + '% cash', cost: l => 6 + l * 4 },
  { k: 'lure', name: 'Lucky clover', g: 2, max: 8, val: l => '+' + l * 20 + '% rare', cost: l => 6 + l * 6 },
];

// Outfits: some cost sugar stars, some are earned by playing on different days, one by befriending every sky beast.
// tier colors the card; trail = sparkles left behind while moving.
export const OUTFITS = [
  { id: 'miller', name: 'Little Miller', hat: 'straw', coat: '#3fa7d6', trim: '#fff2d8', fur: '#fff7e8', acc: '#e8453c', pants: '#6b4a3a', tier: 0 },
  { id: 'baker', name: 'Baker', hat: 'baker', coat: '#fff7ea', trim: '#ff9a5c', fur: '#ffffff', acc: '#ff7a4e', pants: '#8a5a44', tier: 0, pearls: 12 },
  { id: 'bee', name: 'Honey Bee', hat: 'bee', coat: '#ffc62e', trim: '#4a3340', fur: '#fff6d8', acc: '#ff9a2e', pants: '#4a3340', tier: 1, days: 2 },
  { id: 'aviator', name: 'Aviator', hat: 'aviator', coat: '#9a5f3a', trim: '#ffe6bd', fur: '#ffe6bd', acc: '#e8453c', pants: '#c9a676', tier: 1, pearls: 30 },
  { id: 'lamb', name: 'Little Lamb', hat: 'lamb', coat: '#fff8ee', trim: '#ffb0c4', fur: '#ffffff', acc: '#7fcf6a', pants: '#5b4a63', tier: 1, days: 4 },
  { id: 'post', name: 'Sky Courier', hat: 'post', coat: '#3657b8', trim: '#ffd257', fur: '#eef3ff', acc: '#ffd257', pants: '#27407f', tier: 1, pearls: 45 },
  { id: 'sun', name: 'Sunflower', hat: 'sun', coat: '#6fb84a', trim: '#ffd23a', fur: '#e9ffd0', acc: '#ff9a2e', pants: '#4a7f36', tier: 2, pearls: 70, trail: ['#ffd23a', '#fff3a8'] },
  { id: 'crow', name: 'Scarecrow', hat: 'crow', coat: '#a5583a', trim: '#ffcf4a', fur: '#ffdf8a', acc: '#6a8f3f', pants: '#4f6796', tier: 2, days: 7, trail: ['#ffcf4a', '#e8a53a'] },
  { id: 'balloon', name: 'Balloonist', hat: 'top', coat: '#8a3f8f', trim: '#ffd257', fur: '#fff4dc', acc: '#33b8a8', pants: '#3b2f55', tier: 2, pearls: 95, trail: ['#ffd257', '#c98be0'] },
  { id: 'king', name: 'Croissant King', hat: 'croissant', coat: '#d6343f', trim: '#ffd98a', fur: '#ffffff', acc: '#ffb347', pants: '#fff2d8', tier: 2, pearls: 120, trail: ['#ffc26b', '#fff0c8'] },
  { id: 'owl', name: 'Night Owl', hat: 'owl', coat: '#6f5bb5', trim: '#ffc23a', fur: '#efe6ff', acc: '#ffc23a', pants: '#453a78', tier: 2, pearls: 140, trail: ['#cfc0ff', '#ffffff'] },
  { id: 'storm', name: 'Storm Rider', hat: 'storm', coat: '#2f4a6b', trim: '#ffe04a', fur: '#cfe0f0', acc: '#4fe0f0', pants: '#23344f', tier: 3, pearls: 170, trail: ['#ffe04a', '#8ff0ff', '#ffffff'] },
  { id: 'witch', name: 'Moon Baker', hat: 'witch', coat: '#3b2f8a', trim: '#ffe27a', fur: '#d9d0ff', acc: '#ff8ad0', pants: '#2a2160', tier: 3, days: 14, trail: ['#ffe27a', '#b79bff', '#ff9ae0'] },
  { id: 'griffin', name: 'Griffin', hat: 'griffin', coat: '#e8a23a', trim: '#ffffff', fur: '#fff6e0', acc: '#e85a3c', pants: '#b5702a', tier: 3, pearls: 240, trail: ['#fff0c0', '#ffc24a', '#ff8a5a'] },
  { id: 'crown', name: 'Harvest Monarch', hat: 'crown', coat: '#ffb92e', trim: '#fff6d0', fur: '#ffffff', acc: '#2fa36b', pants: '#2f7a55', tier: 4, legends: 6, trail: ['#ffd23a', '#ffffff', '#7dff9b'] },
];

// Seven gifts that wait for the player: missing a day never resets them.
export const GIFTS = [{ p: 3 }, { m: 6 }, { p: 5 }, { m: 10 }, { p: 8 }, { m: 16 }, { p: 20 }];
export const ORDERS = [
  { k: 'fish', name: 'Gather wheat', n: l => 300 + l * 50 }, { k: 'serve', name: 'Serve travellers', n: l => 60 + l * 10 }, { k: 'big', name: 'Cut giant crops', n: l => 8 + Math.min(20, l) },
  { k: 'gold', name: 'Gather golden wheat', n: l => 25 + Math.min(60, l * 3) }, { k: 'rare', name: 'Find rare blooms', n: l => 2 + Math.min(4, l >> 2) }, { k: 'vip', name: 'Serve VIP guests', n: l => 2 + Math.min(4, l >> 2) }, { k: 'pad', name: 'Build or upgrade', n: () => 2 },
  { k: 'wind', name: 'Catch flying wheat', n: l => 30 + Math.min(120, l * 6) },
];
export const ALBUM = [[1, 400, 3000], [1, 400, 3000], [1, 25, 150], [1, 5, 20], [1, 3, 7]];
export const ALBUM_PEARLS = [[1, 3, 8], [1, 3, 8], [2, 5, 10], [4, 8, 15], [10, 15, 30]];
export const STARS = [400, 2500, 12000], STAR_PEARLS = [5, 12, 25];
export const needXp = l => Math.round(25 * Math.pow(1.17, l - 1) + l * 12);
export const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) { n = Math.floor(n); let i = 0; while (n >= 999.5 && i < SUFFIX.length - 1 && (i || n >= 1000)) { n /= 1000; i++; } if (!i) return '' + n; const t = n.toFixed(n < 9.995 ? 2 : n < 99.95 ? 1 : 0); return (t.includes('.') ? t.replace(/\.?0+$/, '') : t) + SUFFIX[i]; }
