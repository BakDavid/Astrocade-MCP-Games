import re,sys
p='Zombie Roadblock/src/data.js'; s=open('Hold the Bridge/src/data.js',encoding='utf8').read()
head='''// All content tables: worlds, weapons, heroes, zombies, upgrades, boss trophies and the level generator.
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
  { id: 'turret', name: 'Turrets',   max: 40,  base: 100, grow: 1.21, val: l => l ? .05 + l * .009 : 0, show: l => l ? (l >= 12 ? '2' : '1') + ' \\u00b7 ' + Math.round(5 + l * .9) + '%' : 'None' },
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
'''
i=s.index('export const upCost'); s=head+s[i:]
a=s.index('export const UNIFORMS'); b=s.index('// Rank-up picks')
s=s[:a]+'''export const UNIFORMS = [
  { name: 'Road Crew',    stars: 0,   color: null, a: '#ffd58a', b: '#b8481a' },
  { name: 'Shark Attack', stars: 12,  color: 0x4f8fe0, a: '#bff0ff', b: '#1f5fb8' },
  { name: 'Quarterbacks', stars: 30,  color: 0xe8342f, a: '#ffe08a', b: '#a81d2c' },
  { name: 'Night Chefs',  stars: 55,  color: 0xffffff, a: '#ffc6a0', b: '#c2402c' },
  { name: 'Hazmat Team',  stars: 85,  color: 0xffd21f, a: '#c8ff9a', b: '#3a7a1c' },
  { name: 'Pumpkin Heads', stars: 120, color: 0xff7a14, a: '#d0a6ff', b: '#4a1f8a' },
  { name: 'Moonwalkers',  stars: 160, color: 0xf2f5ff, a: '#8fb8ff', b: '#2a2a7a' },
  { name: 'Vampire Lords', stars: 210, color: 0xb01230, a: '#ff9db0', b: '#3a0a3a' },
];

'''+s[b:]
def rep(o,n,c=1):
    global s
    if s.count(o)<1: sys.exit('missing: '+o[:80])
    s=s.replace(o,n) if c==0 else s.replace(o,n,c)
rep("text: 'Hunts enemies'","text: 'Hunts zombies'"); rep("text: 'Slows close enemies'","text: 'Slows close zombies'"); rep("name: 'Frost Nova'","name: 'Cryo Blast'"); rep("text: 'Adds soldiers'","text: 'Adds crew'"); rep("text: 'Guards the squad'","text: 'Guards the crew'")
rep("name: 'Statue Damage'","name: 'Cocoon Smash'"); rep("name: 'Giant Damage'","name: 'Boss Slayer'"); rep("name: 'Hero Charge',  per: 30 },","name: 'Hero Charge',  per: 30 },\n  { id: 'wall',   name: 'Barricade',    text: 'Repairs and grows' },\n  { id: 'cure',   name: 'Antidote',     text: 'More bitten come back' },")
rep("`Defeat ${n} enemies`","`Drop ${n} zombies`"); rep("`Free ${n} statues`","`Burst ${n} cocoons`"); rep("`Topple ${n} giants`","`Topple ${n} giants`"); rep("  { id: 'wins', ","  { id: 'cured',   text: n => `Cure ${n} bitten`,      base: 15,  step: 1.25 },\n  { id: 'wins', ")
rep("const LAYOUTS = ['classic', 'mirror', 'twin', 'classic', 'ambush', 'pincer', 'mirror', 'twin', 'ambush', 'classic'];\n","")
rep("  twin:   [[8,","  flank:  [[9, 24], [13, 40], [22, 90], [30, 240], [40, 420], [50, 560], [60, 760], [80, 1150]],\n  twin:   [[8,")
rep("along(HP[layout] || HP.main, L)","along(HP[layout === 'flankr' ? 'flank' : layout] || HP.main, L)")
rep("(L < 4 ? 'classic' : LAYOUTS[step])","(L < 4 ? 'classic' : world.order[step])")
rep("  const cols = layout === 'pincer' ? 8 : 7;","  const edge = layout === 'flank' ? LANE.left : layout === 'flankr' ? LANE.right : 0, cols = layout === 'pincer' ? 8 : edge ? 4 : 7;")
rep("* (isBoss ? .88 : 1)); // average per wave","* (isBoss ? .88 : 1) * (layout[0] === 'f' ? .66 : 1)); // average per wave")
rep("(r() < .5 ? LANE.left : LANE.right) : 0)","(r() < .5 ? LANE.left : LANE.right) : edge)")
rep("* .6 : (c - 3) * .6;","* .6 : edge ? edge + (c - 1.5) * .6 : (c - 3) * .6;")
rep("rows > 4 && layout !== 'pincer')","rows > 4 && cols === 7)")
rep("type: L < 2 && !last ? 'brute' : 'giant', w: wv","type: last && step === 4 && !i && opts.waves === undefined ? 'champ' : L < 2 && !last ? 'brute' : 'giant', w: wv")
rep("const g = L > 1 && last ? 2 : 1;","const g = L > 1 && last && step !== 4 ? 2 : 1;")
rep("x: layout === 'pincer' ? LANE.left : 0, type: 'boss'","x: layout === 'pincer' ? LANE.left : edge, type: 'boss'")
rep("  return { L, wi,","  lanes.left = lanes.left; if (layout === 'flank') Object.assign(lanes, { left: 'horde', mid: 'gates', right: 'statue' }); else if (layout === 'flankr') Object.assign(lanes, { left: 'statue', mid: 'gates', right: 'horde' });\n  // Blood Moon: the last two waves of some levels come under a red sky. Faster zombies, double coins.\n  const moon = opts.moon !== undefined ? opts.moon : opts.waves === undefined && (L === 3 || (L > 5 && (step === 3 || step === 7)) || (L > CAMPAIGN && r() < .4));\n  return { L, wi, moon,")
rep("lanes.left = lanes.left; ","")
rep("bossName: world.boss,","bossExtra: world.extra, bossName: world.boss, champName: world.champ,")
open(p,'w',encoding='utf8',newline='\n').write(s)
s=open(p,encoding='utf8').read()
rep("'splitter', 'ghost', 'slinger', 'brute']","'splitter', 'digger', 'spitter', 'screamer', 'brute']")
# turrets, the barricade and cured crew make this crew stronger than the original squad, so zombies toughen with them
rep("  main:   [[1, 5], [2, 3.5], [3, 10], [4, 12], [5, 13], [7, 26], [10, 42], [14, 84], [20, 104], [25, 240], [30, 380], [40, 620], [50, 800], [60, 1050], [80, 1500]],","  main:   [[1, 5], [2, 4], [3, 11], [4, 14], [5, 18], [7, 34], [10, 27], [14, 105], [20, 112], [25, 330], [30, 460], [40, 980], [50, 1450], [60, 2100], [80, 3000]],")
rep("pincer: [[6, 14], [16, 54], [26, 180], [36, 340], [46, 430], [56, 520], [66, 1000], [80, 1400]]","pincer: [[6, 20], [16, 80], [26, 270], [36, 560], [46, 760], [56, 980], [66, 1900], [80, 2700]]")
rep("flank:  [[9, 24], [13, 40], [22, 90], [30, 240], [40, 420], [50, 560], [60, 760], [80, 1150]]","flank:  [[9, 40], [13, 72], [22, 190], [30, 480], [40, 900], [50, 1250], [60, 1800], [80, 2700]]")
rep("twin:   [[8, 4.8], [18, 14.3], [28, 50], [38, 63], [48, 80], [58, 126], [68, 210], [80, 228]]","twin:   [[8, 6.5], [18, 21], [28, 75], [38, 105], [48, 145], [58, 240], [68, 390], [80, 430]]")
open(p,'w',encoding='utf8',newline='\n').write(s)
