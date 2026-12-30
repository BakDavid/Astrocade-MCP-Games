// Every content table lives here: gardens, vegetables, pads, gear, outfits, orders and gifts.

// kind picks the body and the look of the cut face. a = skin, b = second skin color, c = flesh, d = core or seeds.
// tier 0 to 2 = the three rails of a garden, 3 = grows wild in the patch and suits every kitchen, 4 = the champion of the day.
const V = (id, name, kind, a, b, c, d, tier) => ({ id, name, kind, a, b, c, d, tier });

// price = [first, second, third kitchen, dock] per portion. grow stretches the cost of everything in the garden.
// feat: thief = snails that nibble the mat, fly = fireflies that heat the blade, ice = frozen vegetables that must be cracked first.
export const BAYS = [
  { name: 'Picnic Patch', dish: ['roll', 'soup', 'juice'], price: [2, 6], grow: 1, lawn: ['#8fd14f', '#74b93d'], floor: ['#fff6ea', '#f0605a', 'gingham'], wood: ['#d99a5b', '#b9733c'], fence: ['#ff5a4e', '#ffc93a', '#3fb6e8', '#5cc96a'], tree: ['daisy', '#ffffff', '#ffc62e'], sky: ['#8fd14f', '#d8f5a8'], coats: ['#ff7a5c', '#ffc23a', '#58b8e0', '#8fd15a'], feat: {},
    fish: [V('cuke', 'Cucumber', 'cucumber', '#3f9d3c', '#2a7a30', '#cbe88e', '#e6f6b8', 0), V('tomato', 'Tomato', 'tomato', '#f0432f', '#d92c22', '#ff8a6a', '#ffd76a', 1), V('carrot', 'Carrot', 'carrot', '#ff8a24', '#ef6f12', '#ffa94a', '#ffd08a', 2), V('button', 'Button Mushroom', 'mushroom', '#f3e2c8', '#d9bd96', '#fffaf0', '#b98f68', 3), V('gherkin', 'Sir Gherkin', 'cucumber', '#5fb83a', '#2f8a34', '#eaf8b8', '#ffffff', 4)] },
  { name: 'Terracotta Court', dish: ['taco', 'salad', 'skewer'], price: [11, 34], grow: 1.9, lawn: ['#e9b572', '#d99c58'], floor: ['#f3c9a0', '#d9744a', 'tile'], wood: ['#c98552', '#a45f38'], fence: ['#2fb5a5', '#fff3dc', '#e8553a', '#fff3dc'], tree: ['cactus', '#4faa5c', '#ff6fa0'], sky: ['#e9b572', '#ffe9bd'], coats: ['#2fb5a5', '#ffd04a', '#f06a8a', '#fff3dc'], feat: { thief: 1 },
    fish: [V('pepper', 'Bell Pepper', 'pepper', '#ffcf1f', '#f5b40a', '#fff0a0', '#fffbe0', 0), V('avo', 'Avocado', 'avocado', '#3d6b34', '#2c5230', '#dff08a', '#9a5a34', 1), V('corn', 'Sweetcorn', 'corn', '#ffd640', '#f7b91c', '#fff3b8', '#f0dca0', 2), V('cherryp', 'Cherry Pepper', 'pepper', '#e8323a', '#c41f2f', '#ff9a90', '#fff0c8', 3), V('donpep', 'Don Pepper', 'pepper', '#ff6a1f', '#e04a12', '#ffc48a', '#fff4d8', 4)] },
  { name: 'Shell Cove', dish: ['pizza', 'roll', 'soup'], price: [62, 190], grow: 3.1, lawn: ['#f7dc9c', '#ecc880'], floor: ['#e8f7f5', '#4fc0cf', 'plank'], wood: ['#8fc7cc', '#5f9fa8'], fence: ['#ffffff', '#ff7f6a', '#ffffff', '#3f9fd8'], tree: ['shell', '#ffb3a0', '#fff0dc'], sky: ['#48c5d4', '#c4f2ec'], coats: ['#3f9fd8', '#ff7f6a', '#ffd45a', '#ffffff'], feat: { thief: 2 },
    fish: [V('egg', 'Aubergine', 'eggplant', '#6a3a94', '#532a7a', '#f6efcf', '#d3b983', 0), V('radish', 'Radish', 'radish', '#f0407a', '#d42a64', '#ffffff', '#ffd3e0', 1), V('yam', 'Sweet Potato', 'potato', '#d9653a', '#b84e2a', '#ffb35a', '#ffce8a', 2), V('lime', 'Sea Lime', 'lemon', '#9bd62e', '#7dbb1c', '#e4f59a', '#ffffff', 3), V('auber', 'Baron Aubergine', 'eggplant', '#a044b8', '#7a2c96', '#fff3dc', '#e0b890', 4)] },
  { name: 'Mushroom Hollow', dish: ['soup', 'burger', 'pizza'], price: [340, 1050], grow: 4.8, night: 1, lawn: ['#4a7a6c', '#3b685e'], floor: ['#c8a987', '#a27b5e', 'log'], wood: ['#8a6a54', '#664a3c'], fence: ['#ffb13d', '#8a6bd8', '#ffb13d', '#e8605a'], tree: ['mushroom', '#e8505a', '#fff0dc'], sky: ['#2c4a5c', '#6a8f8c'], coats: ['#ffb13d', '#b58be8', '#e8605a', '#7fd6c0'], feat: { fly: 4 },
    fish: [V('pumpkin', 'Pumpkin', 'pumpkin', '#ff8f1f', '#e8720c', '#ffb84a', '#fff0c0', 0), V('beet', 'Beetroot', 'beet', '#a02a5c', '#7d1d48', '#d63a78', '#f08ab0', 1), V('onion', 'Red Onion', 'onion', '#b03a80', '#8f2a68', '#fbeaf4', '#d98ac0', 2), V('garlic', 'Moon Garlic', 'onion', '#f3eefc', '#d8cdec', '#ffffff', '#c8b8e8', 3), V('jack', 'Old Jack', 'pumpkin', '#ff6a1a', '#d14c0a', '#ffd25a', '#fff6c8', 4)] },
  { name: 'Frost Pantry', dish: ['pie', 'juice', 'burger'], price: [1900, 5800], grow: 7, lawn: ['#e4f1fa', '#c9dff0'], floor: ['#fff4ee', '#7fb2e0', 'knit'], wood: ['#a8745a', '#835442'], fence: ['#e8455a', '#ffffff', '#3f8fd0', '#ffffff'], tree: ['pine', '#4f9e8c', '#ffffff'], sky: ['#9fcbe8', '#eaf6ff'], coats: ['#e8455a', '#3f8fd0', '#ffd257', '#5cb88a'], feat: { ice: 1, thief: 1 },
    fish: [V('leek', 'Leek', 'leek', '#f3f6dc', '#5fa84a', '#e6f2b8', '#b8d880', 0), V('cabbage', 'Red Cabbage', 'cabbage', '#7d4aa8', '#653a90', '#f0dcf8', '#a86fd0', 1), V('turnip', 'Turnip', 'radish', '#c76fb8', '#fbf4ec', '#ffffff', '#f3dcee', 2), V('sprout', 'Snow Sprout', 'cabbage', '#8fd07a', '#6fb85e', '#f0fbd8', '#b8e09a', 3), V('leekon', 'Leek the Great', 'leek', '#ffffff', '#3f9a5c', '#eefbd0', '#a0d070', 4)] },
  { name: 'Rainbow Orchard', dish: ['salad', 'pie', 'juice'], price: [10500, 32000], grow: 10, lawn: ['#7ad6a8', '#5fc294'], floor: ['#fff3fb', '#ff9ad0', 'confetti'], wood: ['#c78ae0', '#9a62c0'], fence: ['#ff5f8f', '#ffb84a', '#5fd07a', '#5aa8ff'], tree: ['candy', '#ff8ac0', '#fff27a'], sky: ['#ff9ad0', '#ffe6f5'], coats: ['#ff5f8f', '#ffd23a', '#5fd07a', '#5aa8ff'], feat: { fly: 3, ice: 1, thief: 2 },
    fish: [V('melon', 'Watermelon', 'watermelon', '#4fb84a', '#22803a', '#ff4f5e', '#2c2a2a', 0), V('dragon', 'Dragonfruit', 'dragon', '#ff3f9a', '#6fd06a', '#fffafd', '#33303a', 1), V('kiwi', 'Kiwi', 'kiwi', '#a5753f', '#8a5e30', '#8fd63a', '#22301a', 2), V('star', 'Star Fruit', 'star', '#ffe14a', '#f5b92a', '#fff6b0', '#d9a83a', 3), V('kingm', 'King Melon', 'watermelon', '#ffd23a', '#e89a1a', '#ff5f8f', '#3a2a2a', 4)] },
];
export const FISH = {}; BAYS.forEach((b, i) => b.fish.forEach(f => { f.bay = i; FISH[f.id] = f; }));
BAYS.forEach(b => { b.dish.push('crate'); b.price.push(Math.round(b.price[1] * 1.6), Math.round(b.price[1] * 2.3)); });

// Costs are for the first garden. Saves store pads by index, so new ones go at the end (their spots are in layout.js); ORDER says when each appears.
export const PADS = [
  { k: 'net', name: 'Bigger stack', cost: 20 },
  { k: 'fisher', s: 0, name: 'Porter', cost: 60 },
  { k: 'belt', s: 0, name: 'Counter belt', cost: 130 },
  { k: 'blade', s: 0, name: 'Sharper knife', cost: 210 },
  { k: 'gate', s: 1, name: 'South yard', cost: 380 },
  { k: 'net', name: 'Bigger stack', cost: 480 },
  { k: 'fisher', s: 1, name: 'Porter', cost: 600 },
  { k: 'belt', s: 1, name: 'Counter belt', cost: 760 },
  { k: 'cook', s: 0, name: 'Faster chef', cost: 300 },
  { k: 'cashier', name: 'Cashier', cost: 1150 },
  { k: 'auto', s: 0, name: 'Wind-up lever', cost: 900 },
  { k: 'price', s: 0, name: 'Better recipe', cost: 1000 },
  { k: 'reef', name: 'Wild patch', cost: 1400 },
  { k: 'cook', s: 1, name: 'Faster chef', cost: 1700 },
  { k: 'blade', s: 1, name: 'Sharper knife', cost: 2000 },
  { k: 'gate', s: 2, name: 'East yard', cost: 2600 },
  { k: 'auto', s: 1, name: 'Wind-up lever', cost: 2900 },
  { k: 'fisher', s: 2, name: 'Porter', cost: 3400 },
  { k: 'belt', s: 2, name: 'Counter belt', cost: 3800 },
  { k: 'wheel', s: 0, name: 'Paddle wheel', cost: 4300 },
  { k: 'price', s: 1, name: 'Better recipe', cost: 4700 },
  { k: 'net', name: 'Bigger stack', cost: 5200 },
  { k: 'cook', s: 2, name: 'Faster chef', cost: 5800 },
  { k: 'gate', s: 3, name: 'Snail post', cost: 6900 },
  { k: 'belt', s: 3, name: 'Loading belt', cost: 7800 },
  { k: 'fisher', s: 3, name: 'Porter', cost: 8400 },
  { k: 'auto', s: 2, name: 'Wind-up lever', cost: 9000 },
  { k: 'cook', s: 0, name: 'Faster chef', cost: 9700 },
  { k: 'price', s: 2, name: 'Better recipe', cost: 10300 },
  { k: 'wheel', s: 1, name: 'Paddle wheel', cost: 10900 },
  { k: 'cook', s: 3, name: 'Faster packing', cost: 11900 },
  { k: 'cook', s: 1, name: 'Faster chef', cost: 12900 },
  { k: 'blade', s: 2, name: 'Sharper knife', cost: 13800 },
  { k: 'fisher', s: 0, name: 'Porter', cost: 14600 },
  { k: 'wheel', s: 2, name: 'Paddle wheel', cost: 15500 },
  { k: 'cook', s: 2, name: 'Faster chef', cost: 16400 },
  { k: 'price', s: 3, name: 'Better crates', cost: 17400 },
  { k: 'fisher', s: 3, name: 'Porter', cost: 18600 },
  { k: 'tower', name: 'Golden cucumber', cost: 21000 },
  { k: 'ship', name: 'Next garden', cost: 24000 },
];
export const ORDER = [0, 1, 2, 3, 8, 4, 5, 6, 7, 10, 11, 9, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39];
export const RENOWN = { k: 'renown', name: 'Renown', cost: 20000 };

// Permanent upgrades bought with dewdrops.
export const GEAR = [
  { k: 'fins', name: 'Spring boots', g: 0, max: 8, val: l => '+' + l * 6 + '% speed', cost: l => 4 + l * 4 },
  { k: 'hoop', name: 'Long arms', g: 0, max: 8, val: l => '+' + l * 10 + '% reach', cost: l => 5 + l * 4 },
  { k: 'pack', name: 'Tall towers', g: 0, max: 10, val: l => '+' + l * 12 + '% load', cost: l => 5 + l * 5 },
  { k: 'kite', name: 'Hot blade', g: 0, max: 10, val: l => '+' + l * 12 + '% frenzy', cost: l => 5 + l * 5 },
  { k: 'crew', name: 'Quick paws', g: 1, max: 10, val: l => '+' + l * 8 + '% speed', cost: l => 6 + l * 5 },
  { k: 'night', name: 'Night shift', g: 1, max: 10, val: l => 2 + l + 'h away pay', cost: l => 4 + l * 5 },
  { k: 'tips', name: 'Tip jar', g: 2, max: 20, val: l => '+' + l * 6 + '% cash', cost: l => 6 + l * 4 },
  { k: 'lure', name: 'Lucky ladybug', g: 2, max: 8, val: l => '+' + l * 20 + '% golden', cost: l => 6 + l * 6 },
];

// Outfits: some cost dewdrops, some are earned by playing on different days, one by slicing every champion.
// tier colors the card; trail = sparkles left behind while moving.
export const OUTFITS = [
  { id: 'acorn', name: 'Little Acorn', hat: 'acorn', coat: '#fff6ea', trim: '#ffd9b0', acc: '#e8453f', pants: '#4a9a45', tier: 0 },
  { id: 'chef', name: 'Head Chef', hat: 'chef', coat: '#fffaf0', trim: '#f0605a', acc: '#f0605a', pants: '#3d4a5c', tier: 0, pearls: 12 },
  { id: 'lady', name: 'Ladybug', hat: 'lady', coat: '#ee3b3b', trim: '#2b2a33', acc: '#2b2a33', pants: '#2b2a33', tier: 1, days: 2 },
  { id: 'pea', name: 'Pea Pod', hat: 'pea', coat: '#6fc04a', trim: '#cdf08a', acc: '#3f8f38', pants: '#3f8f38', tier: 1, pearls: 30 },
  { id: 'shroom', name: 'Toadstool', hat: 'shroom', coat: '#fff4e2', trim: '#e8404a', acc: '#e8404a', pants: '#b98f68', tier: 1, days: 4 },
  { id: 'ninja', name: 'Sushi Master', hat: 'ninja', coat: '#2c4a86', trim: '#ffffff', acc: '#e8404a', pants: '#1f2f5c', tier: 1, pearls: 45 },
  { id: 'carrot', name: 'Carrot Top', hat: 'carrot', coat: '#ff8a24', trim: '#ffd08a', acc: '#4fae3f', pants: '#d9630c', tier: 2, pearls: 70, trail: ['#ff9a3a', '#8fe06a'] },
  { id: 'cactus', name: 'Prickles', hat: 'cactus', coat: '#4faa5c', trim: '#d6f5b0', acc: '#ff6fa0', pants: '#d9744a', tier: 2, days: 7, trail: ['#ff6fa0', '#a8f08a'] },
  { id: 'thimble', name: 'Thimble Knight', hat: 'thimble', coat: '#b9c6da', trim: '#ffd257', acc: '#d6343f', pants: '#5a6a86', tier: 2, pearls: 95, trail: ['#ffffff', '#bfe0ff'] },
  { id: 'daisy', name: 'Daisy', hat: 'daisy', coat: '#ffd23a', trim: '#ffffff', acc: '#5cb84a', pants: '#5cb84a', tier: 2, pearls: 120, trail: ['#ffffff', '#ffe27a'] },
  { id: 'egg', name: 'Eggshell', hat: 'egg', coat: '#ffc93a', trim: '#fffaf0', acc: '#ff8a24', pants: '#ff9a3a', tier: 2, pearls: 140, trail: ['#fff6d8', '#ffc93a'] },
  { id: 'chili', name: 'Dragon Chili', hat: 'chili', coat: '#d6242f', trim: '#ffb02e', acc: '#4fae3f', pants: '#8a1626', tier: 3, pearls: 170, trail: ['#ff5a1f', '#ffb02e', '#ffe27a'] },
  { id: 'wizard', name: 'Garlic Wizard', hat: 'wizard', coat: '#6a4ac0', trim: '#ffe27a', acc: '#f3eefc', pants: '#46308a', tier: 3, days: 14, trail: ['#ffe27a', '#c9a8ff', '#ffffff'] },
  { id: 'melon', name: 'Melon Pirate', hat: 'pirate', coat: '#2f9a4f', trim: '#ff5f6e', acc: '#2b2a33', pants: '#1f6a3a', tier: 3, pearls: 240, trail: ['#ff5f6e', '#7de08a', '#ffffff'] },
  { id: 'crown', name: 'Garden Monarch', hat: 'crown', coat: '#ffb92e', trim: '#fff6d0', acc: '#d6343f', pants: '#8a2a5c', tier: 4, legends: 6, trail: ['#ffd23a', '#ffffff', '#ff8ab0'] },
];

// Seven gifts that wait for the player: missing a day never resets them.
export const GIFTS = [{ p: 3 }, { m: 6 }, { p: 5 }, { m: 10 }, { p: 8 }, { m: 16 }, { p: 20 }];
export const ORDERS = [
  { k: 'fish', name: 'Carry slices', n: l => 300 + l * 60 }, { k: 'serve', name: 'Serve mice', n: l => 60 + l * 10 }, { k: 'big', name: 'Finish jumbo veg', n: l => 3 + Math.min(9, l >> 1) },
  { k: 'gold', name: 'Carry golden slices', n: l => 30 + Math.min(120, l * 5) }, { k: 'veg', name: 'Finish vegetables', n: l => 12 + Math.min(30, l) }, { k: 'vip', name: 'Serve VIP guests', n: l => 2 + Math.min(4, l >> 2) }, { k: 'pad', name: 'Build or upgrade', n: () => 2 },
  { k: 'frenzy', name: 'Start a frenzy', n: l => 3 + Math.min(9, l >> 1) }, { k: 'find', name: 'Find lost treasures', n: l => 5 + Math.min(7, l >> 2) },
];
export const ALBUM = [[1, 1000, 8000], [1, 1000, 8000], [1, 1000, 8000], [1, 300, 2500], [1, 3, 7]];
export const ALBUM_PEARLS = [[1, 3, 8], [1, 3, 8], [2, 5, 10], [4, 8, 15], [10, 15, 30]];
export const STARS = [400, 2500, 12000], STAR_PEARLS = [5, 12, 25];
export const needXp = l => Math.round(25 * Math.pow(1.17, l - 1) + l * 12);
export const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) { n = Math.floor(n); let i = 0; while (n >= 999.5 && i < SUFFIX.length - 1 && (i || n >= 1000)) { n /= 1000; i++; } if (!i) return '' + n; const t = n.toFixed(n < 9.995 ? 2 : n < 99.95 ? 1 : 0); return (t.includes('.') ? t.replace(/\.?0+$/, '') : t) + SUFFIX[i]; }
