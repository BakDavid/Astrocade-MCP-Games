// All content and numbers. No DOM and no rendering here.
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
export function fmt(n) { if (!(n > 0)) return '0'; if (n < 1000) return String(Math.floor(n + 1e-9)); let e = 0; while (n >= 999.5 && e < SUF.length - 1) { n /= 1000; e++; } return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : String(Math.round(n))) + SUF[e]; }

// Places: pay is the value of a whole job, tough how stubborn the goo is, goo the stain colours, floor area is in levels.js
const P = (name, lic, sky, goo, trash, tint) => ({ name, lic, sky, goo, trash, tint });
const RED = '#e0162b', DARK = '#8e0f24', CATCH = '#ff3b1f';
export const PLACES = [
  P('Back Alley', 0, ['#1a1f5c', '#6a4aa8'], [RED, DARK], ['bag', 'bottle', 'bone', 'peel', 'can'], '#ffd23f'),
  P('Pizza Parlor', 900, ['#3a1d5e', '#ff8a5c'], [CATCH, RED, '#ffb52e'], ['pizza', 'bone', 'can', 'bag', 'shoe'], '#ff7a4d'),
  P('Sleepy Motel', 4200, ['#161a4f', '#c04fa0'], [RED, DARK, '#7a4a2a'], ['skull', 'bone', 'shoe', 'bottle', 'bag'], '#ff7ad0'),
  P('Lost Subway', 23000, ['#101a3a', '#2f7fa0'], [RED, '#2c3140', '#5fae2e'], ['paper', 'can', 'bone', 'peel', 'ribs'], '#4fd8ff'),
  P('Goldman Bank', 130000, ['#14233f', '#4f9a8a'], [RED, DARK, '#d9a11a'], ['paper', 'money', 'bone', 'skull', 'glass'], '#7dffb0'),
  P('Creaky Manor', 690000, ['#1a1038', '#7a3fa8'], [DARK, RED, '#6a2fa0'], ['skull', 'ribs', 'bone', 'glass', 'book'], '#c98bff'),
  P('Lucky Casino', 3.7e+06, ['#2a0f45', '#ff4f8a'], [RED, '#ff3fa8', '#ffb52e'], ['chips', 'bottle', 'glass', 'bone', 'money'], '#ffd23f'),
  P('Dino Museum', 2e+07, ['#123048', '#e0a860'], [RED, '#7a4a2a', DARK], ['ribs', 'skull', 'bone', 'vase', 'book'], '#ffb86a'),
  P('Party Yacht', 1.1e+08, ['#0f2f6a', '#ff9a7a'], [RED, '#2c3140', '#ff3fa8'], ['bottle', 'fish', 'glass', 'bone', 'pizza'], '#5fe0ff'),
  P('Secret Lab', 5.7e+08, ['#0a1a2a', '#2fae7a'], ['#4fe03a', RED, '#b04df0'], ['flask', 'skull', 'bone', 'can', 'ribs'], '#8dff6e'),
];
export const payOf = p => 150 * Math.pow(3.55, p), toughOf = p => Math.pow(1.6, p);

// Three cases per place: title, twist, who did it (look in models.js) and what really happened
export const TWIST = { '': '', dark: 'Blackout', coons: 'Raccoon gang', rush: 'Rush job', blobs: 'Goo crawlers', boss: 'Boss goo' };
const C = (title, tw, who, name, line) => ({ title, tw, who, name, line });
export const CASES = [
  [C('The Midnight Mess', '', 'coon', 'Rocco Raccoon', 'He only wanted the jam donuts. All two hundred.'), C('Lights Out', 'dark', 'mime', 'Silent Pierre', 'He slipped on a real banana. Nobody believed him.'), C('The Thing in the Bin', 'boss', 'goo', 'Gary the Goo', 'Three weeks of leftovers learned how to walk.')],
  [C('Extra Sauce', '', 'chef', 'Chef Luigino', 'One sneeze. Ninety litres of tomato sauce.'), C('Raccoon Takeaway', 'coons', 'coon', 'The Crust Gang', 'They ordered by phone and paid in acorns.'), C('Dough or Die', 'boss', 'gran', 'Granny Pepper', 'Her secret recipe grew legs.')],
  [C('Do Not Disturb', '', 'vamp', 'Count Snackula', 'It was beetroot juice. He is a vegetarian.'), C('Room Service', 'rush', 'maid', 'Mister Feather', 'He dusted so hard the pillows exploded.'), C('The Bed Bug', 'boss', 'bug', 'Sir Bitesalot', 'He checked in and never checked out.')],
  [C('Mind the Gap', '', 'busk', 'Banjo Bill', 'The crowd threw tomatoes. Many tomatoes.'), C('Dark Tunnel', 'dark', 'mole', 'Molly Mole', 'She took the wrong exit and brought the floor.'), C('The Last Train', 'boss', 'goo', 'Slime Express', 'It had a valid ticket.')],
  [C('Painted Notes', '', 'robber', 'Fingers McGee', 'The dye pack won.'), C('Inside Job', 'blobs', 'banker', 'Mister Pennyworth', 'He hid his jelly collection in the vault.'), C('Heavy Withdrawal', 'boss', 'pig', 'The Piggy Bank', 'It was full. Very, very full.')],
  [C('The Butler Did It', '', 'butler', 'Jeeves', 'Yes, really. With the gravy boat.'), C('Seance Gone Wrong', 'dark', 'ghost', 'Aunt Wilma', 'She came back for her favourite spoon.'), C('Dinner for One', 'boss', 'vamp', 'Count Snackula', 'The beetroot supply ran out.')],
  [C('House Always Wins', '', 'clown', 'Lucky Larry', 'The cream pie was loaded.'), C('Bad Beat', 'coons', 'coon', 'Ace Raccoon', 'Five aces, all of them sticky.'), C('Jackpot!', 'boss', 'robot', 'Slotbot 777', 'It paid out everything. Including the plumbing.')],
  [C('Night at the Bones', '', 'dino', 'Rex the Guide', 'He tripped over his own tail. Since the Jurassic.'), C('The Curse', 'dark', 'mummy', 'King Tutti', 'He came undone in front of everybody.'), C('Extinct Again', 'boss', 'dino', 'Mama Rex', 'Somebody put her egg on a shelf.')],
  [C('Cocktail Hour', '', 'pirate', 'Captain Crumb', 'He tried to open the punch with a cannon.'), C('Man Overboard', 'rush', 'fish', 'Finn', 'He climbed on board to complain about the music.'), C('Deep Trouble', 'boss', 'squid', 'Inky', 'She just wanted to dance. With everyone.')],
  [C('Sample 51', '', 'alien', 'Zorb', 'He asked for directions. Loudly.'), C('Containment', 'blobs', 'sci', 'Doctor Oops', 'She pressed the button that says do not press.'), C('The Original Goo', 'boss', 'goo', 'Gary, Grown Up', 'You should have mopped the corners.')],
];
// Where each case plays
export const SPOTS = [['Back Alley', 'The Rooftops', 'The Scrapyard'], ['Pizza Parlor', 'Food Truck Park', 'Pizza Factory'], ['Motel Rooms', 'Pool Courtyard', 'The Giant Bed'], ['The Platform', 'Mole Tunnels', 'The Snow Train'], ['Bank Hall', 'Sky Office', 'The Gold Vault'], ['The Manor', 'The Graveyard', 'Castle Banquet'], ['Casino Floor', 'Saloon Street', 'Inside the Pinball'], ['The Museum', 'The Lost Tomb', 'Jungle Dig'], ['The Yacht', 'Fishing Docks', 'The Sea Floor'], ['Desert Lab', 'Toxic Ring', 'Moon Base']];
export const CLUES = ['Muddy footprint', 'Torn note', 'Lucky coin', 'Broken glasses', 'Strange key', 'Gold tooth', 'Warm donut', 'Lost glove', 'Old photo', 'Red button'];

// Tools: cost, reach, power, look
const W = (id, name, cost, r, pow, c) => ({ id, name, cost, r, pow, c });
export const TOOLS = [W('mop', 'Old Mop', 0, 1.15, 1, '#e8edf5'), W('squee', 'Big Squeegee', 420, 1.4, 1.5, '#5fd6ff'), W('brush', 'Turbo Brush', 3200, 1.62, 2.3, '#ff9a3d'), W('foam', 'Foam Cannon', 1.8e4, 1.85, 3.6, '#ffffff'), W('steam', 'Steam Jet', 9e4, 2.1, 5.6, '#dff6ff'), W('bubble', 'Bubble Blaster', 4.2e5, 2.35, 8.6, '#ff9ae8'), W('laser', 'Laser Mop', 2.2e6, 2.65, 13.5, '#ff4f6a'), W('tidal', 'Tidal Wave', 1.2e7, 2.95, 21, '#3fa8ff'), W('hole', 'Black Hole Vac', 6.5e7, 3.3, 33, '#a06bff'), W('star', 'Star Scrubber', 3.6e8, 3.8, 54, '#ffe45c')];

const lvl = (b, g) => l => b * Math.pow(g, l), pct = v => '+' + Math.round((v - 1) * 100) + '%';
export const UPS = [
  { k: 'pack', name: 'Backpack', ic: 'pack', max: 12, cost: lvl(120, 2.3), v: l => 6 + 2 * l + ' items' },
  { k: 'tank', name: 'Soap tank', ic: 'bucket', max: 12, cost: lvl(150, 2.3), v: l => Math.round(100 * (1 + .22 * l)) + ' soap' },
  { k: 'walk', name: 'Quick shoes', ic: 'shoe', max: 8, cost: lvl(200, 3.3), v: l => pct(1 + .06 * l) + ' speed' },
  { k: 'cash', name: 'Better rates', ic: 'cash', max: 25, cost: lvl(250, 2.15), v: l => pct(1 + .12 * l) + ' cash' },
  { k: 'mag', name: 'Magnet belt', ic: 'mag', max: 8, cost: lvl(300, 2.9), v: l => pct(1 + .18 * l) + ' reach' },
  { k: 'fren', name: 'Frenzy', ic: 'bolt', max: 10, cost: lvl(500, 2.8), v: l => 6 + .6 * l < 10 ? (6 + .6 * l).toFixed(1) + ' seconds' : Math.round(6 + .6 * l) + ' seconds' },
  { k: 'pal', name: 'Pal training', ic: 'bot', max: 20, cost: lvl(600, 2.25), v: l => pct(1 + .15 * l) + ' pal power' },
  { k: 'night', name: 'Night contracts', ic: 'moon', max: 8, cost: lvl(900, 3.2), v: l => 2 + l + ' hours away' },
];
export const UP = Object.fromEntries(UPS.map(u => [u.k, u]));

// Pals come out of crates. kind is the body builder, job mop or grab
export const RAR = [['Common', '#dfe6f5', 1], ['Uncommon', '#8dff6e', 1.6], ['Rare', '#5cc8ff', 2.6], ['Epic', '#d59bff', 4.4], ['Legendary', '#ffc53d', 8], ['Secret', '#ff6f91', 16]];
const A = (name, r, kind, job, c, d, o = '') => ({ name, r, kind, job, c, d, o });
export const PALS = [
  A('Dusty', 0, 'vac', 'mop', '#3fc7b5', '#ffffff'), A('Quackers', 0, 'bird', 'grab', '#ffd23f', '#ff8a1f'), A('Oinkle', 0, 'quad', 'grab', '#ff9ab8', '#ffc9d8', 'pig'), A('Sudsy', 0, 'blob', 'mop', '#8fdcff', '#ffffff'),
  A('Bandit', 1, 'quad', 'grab', '#8a93a8', '#2b2f45', 'coon'), A('Shelly', 1, 'blob', 'mop', '#9fe06a', '#c9803f', 'shell'), A('Waddles', 1, 'bird', 'mop', '#2b3350', '#ffffff', 'peng'), A('Zoomba', 1, 'vac', 'mop', '#ff5f6d', '#ffe45c'),
  A('Mittens', 2, 'quad', 'grab', '#ffb26b', '#fff1dc', 'cat'), A('Mopus', 2, 'blob', 'mop', '#b06bff', '#ffb0f4', 'octo'), A('Buzz', 2, 'fly', 'grab', '#ffc928', '#2b2130', 'bee'),
  A('Boo Boo', 3, 'fly', 'mop', '#eef2ff', '#b9c6ff', 'ghost'), A('Sherlock', 3, 'quad', 'grab', '#c98b4b', '#5a3a26', 'dog'), A('Vaczilla', 3, 'vac', 'mop', '#55cf32', '#ffe45c', 'spike'),
  A('Saucer', 4, 'fly', 'grab', '#b9c6d8', '#4fffb0', 'ufo'), A('Ember', 4, 'quad', 'mop', '#ff4f2e', '#ffd24a', 'drag'),
  A('Goldie Vac', 5, 'vac', 'mop', '#ffc42e', '#ffffff', 'crown'), A('Cosmo', 5, 'fly', 'grab', '#3a2b9a', '#ff8ae2', 'star'),
];
export const palPow = (i, l) => RAR[PALS[i].r][2] * (1 + .35 * (l - 1)), palNeed = l => 1 + l; // copies needed for the next level
// Crates: price in cash (share of one job) or donuts, chance per rarity
export const CRATES = [{ k: 'box', name: 'Cardboard box', cash: .55, p: [62, 28, 8.5, 1.4, .1, 0] }, { k: 'steel', name: 'Evidence locker', don: 30, p: [0, 52, 34, 11.5, 2.2, .3] }, { k: 'gold', name: 'Golden safe', don: 90, p: [0, 0, 58, 32, 8.5, 1.5] }];
export const PITY = 15;

// The wheel. w is the weight, all prizes are in-game only
export const WHEEL = [{ k: 'cash', n: .5, w: 22, c: '#55cf32' }, { k: 'don', n: 5, w: 20, c: '#ff7ac0' }, { k: 'boost', n: 1, w: 16, c: '#3f9fff' }, { k: 'cash', n: 1.5, w: 14, c: '#ffc21a' }, { k: 'box', n: 1, w: 12, c: '#b0763a' }, { k: 'don', n: 15, w: 9, c: '#e85cc4' }, { k: 'steel', n: 1, w: 5, c: '#8f9bd0' }, { k: 'jack', n: 8, w: 2, c: '#ff4f5e' }];

// Surprises during a job
export const EVENTS = [{ k: 'coons', name: 'Raccoon raid!', sub: 'Catch them', ic: 'coon', t: 22, c: '#ff9a3d' }, { k: 'ghost', name: 'Ghost!', sub: 'Chase it', ic: 'ghost', t: 22, c: '#6af0e0' }, { k: 'rain', name: 'Cash rain!', sub: 'Grab it', ic: 'cash', t: 13, c: '#8dff6e' }, { k: 'gold', name: 'Golden goo!', sub: 'x3 cash', ic: 'star', t: 16, c: '#ffd23f' }, { k: 'thief', name: 'The thief is back!', sub: 'Catch him', ic: 'cuff', t: 24, c: '#ff6a5a' }, { k: 'disco', name: 'Robot party!', sub: 'Free helpers', ic: 'bot', t: 18, c: '#d59bff' }];

export const FITS = [{ id: 'crew', name: 'Cleaner', cost: 0 }, { id: 'detec', name: 'Detective', cost: 30 }, { id: 'frog', name: 'Frog Suit', cost: 60 }, { id: 'pirate', name: 'Pirate', cost: 90 }, { id: 'banana', name: 'Banana', cost: 130 }, { id: 'astro', name: 'Astronaut', cost: 180 }, { id: 'ninja', name: 'Ninja', cost: 240 }, { id: 'king', name: 'Clean King', cost: 400 }];
export const GIFTS = [{ d: 10 }, { s: 1 }, { b: 2 }, { d: 20 }, { s: 2 }, { c: 'steel' }, { d: 40, c: 'gold' }];
export const QUESTS = [{ k: 'goo', t: n => `Mop ${n} m\u00b2 of goo`, n: l => 300 + 220 * l, ic: 'drop' }, { k: 'trash', t: n => `Dump ${n} items`, n: l => 20 + 14 * l, ic: 'bag' }, { k: 'clue', t: n => `Find ${n} clues`, n: l => 3 + l, ic: 'glass' }, { k: 'job', t: n => `Finish ${n} jobs`, n: l => 2 + Math.floor(l / 2), ic: 'van' }, { k: 'smash', t: n => `Smash ${n} boxes`, n: l => 8 + 5 * l, ic: 'crate' }, { k: 'event', t: n => `Win ${n} surprises`, n: l => 1 + Math.floor(l / 2), ic: 'ghost' }, { k: 'crate', t: n => `Open ${n} crates`, n: l => 2 + l, ic: 'crate' }, { k: 'frenzy', t: n => `Go frenzy ${n} times`, n: l => 2 + l, ic: 'bolt' }];
