// The base: a walled yard on the cliff above the terraces. Shooting range at the front, shops around the plaza, the zoo behind.
import { Geo, rng } from './kit.js';
import { ZONES, PENS } from './data.js';
import { plant } from './world.js';
export const BY = 27.6, EDGE = [-29.6, 29.6, 16, 141], PEN = 13, penAt = i => [((i % 3) - 1) * 18, 80 + Math.floor(i / 3) * 17];
// Walk onto a pad to use it. s = side of the yard the stall stands on
export const PADS = [
  { k: 'range', x: 0, z: 21, r: 3, name: 'Shooting range', ic: 'quest', c: '#ff4d4d' },
  { k: 'rifles', s: -1, z: 35, name: 'Rifles', ic: 'rifle', c: '#ff8a3c', npc: 'viking' }, { k: 'ups', s: 1, z: 35, name: 'Upgrades', ic: 'magnet', c: '#3f9bff', npc: 'robot' },
  { k: 'fits', s: -1, z: 49, name: 'Outfits', ic: 'coat', c: '#ff5fae', npc: 'chef' }, { k: 'gift', s: 1, z: 49, name: 'Daily gift', ic: 'gift', c: '#ffc53d' },
  { k: 'quests', s: -1, z: 63, name: 'Quests', ic: 'quest', c: '#5fd04a', npc: 'frog' }, { k: 'reb', s: 1, z: 63, name: 'Rebirth', ic: 'reb', c: '#a06bff', npc: 'wizard' },
  { k: 'g0', mini: 1, x: -67, z: 20, r: 2.7, name: 'Target Gallery', ic: 'quest', c: '#ff5a4d' }, { k: 'g1', mini: 1, x: -79, z: 42, r: 2.7, name: 'Clover Rain', ic: 'clover', c: '#46c02a' }, { k: 'g2', mini: 1, x: -55, z: 40, r: 2.7, name: 'Lucky Eggs', ic: 'gdie', c: '#ffb52e' },
];
// Where the player can stand: the yard, the bridge and the mini game island
const AREAS = [EDGE, [-46, -29, 21.2, 26.8], [-91, -43.4, 15, 54]];
for (const p of PADS) if (p.s) { p.x = p.s * 17.5; p.r = 2.7; p.sx = p.s * 26; }
// Solid boxes: x, z, half width, half depth
export const SOLID = PADS.filter(p => p.s).map(p => [p.sx, p.z, 4.2, 4.4]).concat([[0, 59, 3.6, 3.6], [-14, 18, 2.4, 2], [14, 18, 2.4, 2], [-55, 47.5, 5.2, 2.6]], Array.from({ length: PENS }, (_, i) => [...penAt(i), PEN / 2 + .3, PEN / 2 + .3]));
export function push(o, r) {
  for (const [x, z, w, d] of SOLID) { const dx = o.x - x, dz = o.z - z, ox = w + r - Math.abs(dx), oz = d + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) o.x += dx < 0 ? -ox : ox; else o.z += dz < 0 ? -oz : oz; } }
  let b = null, bd = 1e9; for (const [a, c, e, f] of AREAS) { const x = Math.max(a, Math.min(c, o.x)), z = Math.max(e, Math.min(f, o.z)), d = Math.hypot(x - o.x, z - o.z); if (d < bd) { bd = d; b = [x, z]; } } o.x = b[0]; o.z = b[1];
}
// How far the camera can sit behind the player (0 to 1) before a stall or the egg gets in the way
const TALL = SOLID.slice(0, 7).map(b => [...b, 8.4]).concat([[-34, 16, 3.4, 4, 11], [-34, 87, 3.4, 59, 10], [-67, 3, 13, 11.4, 18], [-44, 19.4, .9, .9, 8], [-44, 28.6, .9, .9, 8], [-55, 49, 5.4, 4, 10]]);
export function clearView(x0, y0, z0, x1, y1, z1) { for (let t = .3; t <= 1; t += .05) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t; for (const [a, b, w, d, h] of TALL) if (y < h && Math.abs(x - a) < w + .7 && Math.abs(z - b) < d + .7) return Math.max(.3, t - .06); } return 1; }
export function yard() {
  const g = new Geo(), r = rng(21), y = BY, G = '#6fd63a', C = '#8a5a34', flat = (x, z, w, d, c, h = .08) => g.box(x, y + h / 2, z, w, h, d, c, { k: 1 });
  g.box(0, y - 16, 78, 64, 32, 132, G, { k: 1, side: '#b86a38' }); g.box(0, y - .84, 12.2, 65, 1.8, 1.3, '#fff0d6');
  // Paths: a red carpet to the range, the plaza, the zoo lanes
  flat(0, 49, 32, 42, '#f0d29a'); flat(0, 21, 12, 14, '#f0d29a', .08); flat(0, 28, 6, 18, '#ff6a5a', .15); flat(0, 108, 62, 68, '#e9c98f', .06);
  // Hedge walls with trees on top
  for (const s of [-1, 1]) for (let q = 0; q < 17; q++) { const h = 3 + r() * 4; if (s < 0 && q === 1) continue; g.box(s * (34 + r()), y + h / 2 - 1, 16 + q * 8, 6, h + 2, 8, G, { k: 1, side: q % 2 ? '#4fae2f' : '#5bbd36' }); if (r() < .55) plant(g, 'leaf', s * 34, y + h, 16 + q * 8, ZONES[0], r); }
  for (let q = 0; q < 9; q++) { const h = 5 + r() * 5; g.box((q - 4) * 8, y + h / 2 - 1, 146, 8, h + 2, 7, G, { k: 1, side: q % 2 ? '#4fae2f' : '#5bbd36' }); if (q % 2) plant(g, 'leaf', (q - 4) * 8, y + h, 146, ZONES[0], r); }
  // The range: a low rail at the cliff, lane posts, target boards and flags
  g.box(0, y + 1.5, 13.6, 62, .4, .5, '#a8672f'); g.box(0, y + .7, 13.6, 62, .3, .4, '#a8672f'); for (let q = -5; q <= 5; q++) { g.box(q * 6, y + 1, 13.6, .8, 2, .8, C); g.box(q * 6, y + 2.2, 13.6, 1.1, .5, 1.1, '#3ec1b8'); }
  for (const s of [-1, 1]) {
    g.box(s * 7, y + 5, 14, .6, 10, .6, '#ffffff'); g.box(s * 5.5, y + 8.7, 14, 2.6, 2, .16, '#ff5a4d'); g.box(s * 5.5, y + 8.7, 14, .9, .9, .24, '#ffffff');
    g.box(s * 14, y + .9, 17, 4.6, 1.8, 1, '#c4733a', { k: 3 }); g.box(s * 14, y + 1.9, 17, 5, .3, 1.4, '#ffd9a0');
    g.box(s * 22, y + 2.6, 15, .5, 5.2, .5, C); [[4.2, '#ffffff'], [3.2, '#ff4d4d'], [2.2, '#ffffff'], [1.1, '#ff4d4d']].forEach(([w, c], i) => g.box(s * 22, y + 5, 15.3 + i * .1, w, w, .3, c));
  }
  // A golden egg on the plaza
  g.box(0, y + .5, 59, 7, 1, 7, '#fff0d6', { k: 1, side: '#d9b98a' }); g.box(0, y + 1.3, 59, 5, .8, 5, '#ffd9a0', { side: '#c99a62' }); [[2, 1], [2.9, 1.1], [3.3, 1.2], [2.9, 1], [2.1, .8], [1.1, .5]].reduce((h, [w, t]) => { g.box(0, y + h + t / 2, 59, w, t, w, '#ffcf33'); return h + t; }, 1.7); g.box(1.1, y + 4.2, 60.7, .7, .7, .1, '#fff6b0', { k: 2 }); g.box(-.8, y + 5.6, 60.4, .6, .6, .2, '#fff6b0', { k: 2 });
  for (const [x, z] of [[-9, 40], [9, 40], [-9, 58], [9, 58]]) { g.box(x, y + .5, z, 2.4, 1, 2.4, '#c4733a', { k: 3 }); g.box(x, y + 1.6, z, 2.2, 1.4, 2.2, '#4dbb30'); [[-.6, -.5, '#ff7ab8'], [.6, .4, '#ffd23f'], [.4, -.6, '#ffffff'], [-.5, .6, '#ff5a4d']].forEach(([a, b, c]) => g.box(x + a, y + 2.4, z + b, .5, .4, .5, c)); }
  // Zoo gate posts
  for (const s of [-1, 1]) { g.box(s * 14.4, y + 2, 71.6, 1.6, 4, 1.6, '#c4733a', { k: 3 }); g.box(s * 14.4, y + 4.4, 71.6, 2.2, .8, 2.2, '#ffb52e'); g.box(s * 14.4, y + 5.3, 71.6, 1, 1, 1, '#fff27a', { k: 2 }); }
  park(g, y, r); for (const p of PADS) stall(g, p, y); return g.build();
}
// The mini game island: a target gallery, a clover arena and the lucky egg table, reached over a bridge
function park(g, y, r) {
  const G = '#8fe05a', B = (x, dy, z, w, h, d, c, o) => g.box(x, y + dy, z, w, h, d, c, o);
  B(-37, -.3, 24, 14, .7, 7.6, '#d99a5a', { k: 1, side: '#8a5a34' }); for (const s of [-1, 1]) { B(-37, 1.5, 24 + s * 3.7, 14, .35, .35, '#fff0d6'); for (let q = 0; q < 4; q++) B(-42.4 + q * 3.6, .8, 24 + s * 3.7, .5, 1.8, .5, '#c4733a'); }
  for (const s of [-1, 1]) { B(-44, 3.4, 24 + s * 4.6, 1.4, 6.8, 1.4, '#ff5fae', { k: 3 }); B(-44, 7.2, 24 + s * 4.6, 2, 1, 2, '#ffe45c', { k: 2 }); } B(-44, 6.2, 24, 1, 1.6, 8, '#8f55f0'); for (let q = 0; q < 5; q++) B(-43.4, 6.2, 21 + q * 1.5, .3, .7, .7, q % 2 ? '#5cf0ff' : '#ffe45c', { k: 2 });
  B(-67, -2, 23, 52, 4, 66, G, { k: 1, side: '#5bbd36' }); B(-67, -8, 23, 47, 9, 60, '#b86a38', { k: 3 }); B(-66, -16, 24, 34, 9, 44, '#a35a2e', { k: 3 }); B(-65, -23, 25, 18, 8, 24, '#8a4a26', { k: 3 });
  B(-55, .05, 24, 24, .1, 6, '#f0d29a', { k: 1 }); B(-67, .07, 24, 6, .14, 14, '#f0d29a', { k: 1 }); B(-74, .1, 31, 18, .2, 5, '#f0d29a', { k: 1 }); B(-55, .07, 34, 6, .14, 16, '#f0d29a', { k: 1 });
  // Low fence, lamps and trees round the edge
  for (let q = 0; q < 11; q++) { const x = -91.5 + q * 4.9; B(x, .9, 55.4, .7, 1.8, .7, q % 2 ? '#ff8a3c' : '#3ec1b8'); } B(-67, 1.3, 55.4, 50, .35, .35, '#ffffff'); for (const x of [-92.4, -41.6]) for (let q = 0; q < 9; q++) { const z = 15 + q * 5; if (x > -50 && z > 17 && z < 32) continue; B(x, .9, z, .7, 1.8, .7, q % 2 ? '#ff8a3c' : '#3ec1b8'); if (!(x > -50 && z < 17)) B(x, 1.3, z + (q < 8 ? 2.5 : 0), .35, .35, 5, '#ffffff'); }
  for (const [x, z] of [[-89, 17], [-45, 17], [-89, 30], [-45, 34], [-67, 53], [-45, 53]]) plant(g, 'leaf', x, y, z, ZONES[0], r); for (const [x, z] of [[-60, 31], [-73, 17], [-61, 17]]) { B(x, 2.4, z, .4, 4.8, .4, '#4a4a6a'); B(x, 5, z, 1.2, 1.2, 1.2, '#fff27a', { k: 2 }); }
  // Gallery: a striped back wall, four shelves and a counter
  for (let q = 0; q < 9; q++) B(-67 + (q - 4) * 2.8, 7.5, -8.6, 2.8, 16, 1, q % 2 ? '#3b55c9' : '#4b6bea'); for (const s of [-1, 1]) { B(-67 + s * 12.6, 8, -1, 1.2, 17, 17, '#ff5a4d', { k: 3 }); B(-67 + s * 12.6, 17, -1, 1.8, 1, 17.6, '#ffe45c'); } B(-67, 16.4, -7.6, 26, 2.6, 1.2, '#ff5a4d'); for (let q = 0; q < 12; q++) B(-67 + (q - 5.5) * 2.1, 16.4, -6.9, .8, .8, .4, q % 2 ? '#ffffff' : '#ffe45c', { k: 2 });
  ROWS.forEach(([z, h], i) => { B(-67, h - .45, z, 24, .5, 1.6, '#d99a5a'); B(-67, h - .8, z + .7, 24, .9, .3, ['#ffb52e', '#3ec1b8', '#ff5fae', '#8f55f0'][i]); }); B(-67, .9, 14, 20, 1.8, 1.6, '#c4733a', { k: 3 }); B(-67, 1.9, 14, 20.6, .3, 2.2, '#ffd9a0');
  // Arena
  const round = (c, top, k, L) => { for (const [z0, z1, w] of L) for (const q of z0 ? [-1, 1] : [1]) B(-79, top / 2, z0 ? 42 + q * (z0 + z1) / 2 : 42, w, top, z0 ? z1 - z0 : z1 * 2, c, { k }); }; round('#fff0d6', .13, 0, [[0, 6, 17.6], [6, 7.8, 15.6], [7.8, 8.8, 12]]); round('#5fd04a', .22, 1, [[0, 5.5, 16.4], [5.5, 7.2, 14.4], [7.2, 8.2, 11]]); for (const a of [-1, 1]) for (const b of [-1, 1]) { B(-79 + a * 8.8, 1.6, 42 + b * 8.8, .9, 3.2, .9, '#ffffff'); B(-79 + a * 8.8, 3.7, 42 + b * 8.8, 1.7, 1.7, 1.7, '#46c02a', { k: 2 }); }
  // Lucky egg table
  B(-55, 1.4, 47.5, 10.4, 2.8, 4.4, '#8f55f0', { k: 3 }); B(-55, 2.9, 47.5, 11.2, .4, 5.2, '#ffd23f'); B(-55, 3.12, 47.5, 10.2, .12, 4.2, '#2f9e6a'); for (const s of [-1, 1]) B(-55 + s * 5.6, 4.6, 51.6, .5, 9.2, .5, '#ffffff'); for (let q = 0; q < 8; q++) B(-55 + (q - 3.5) * 1.6, 9.3, 50.6, 1.6, .4, 4.6, q % 2 ? '#ffffff' : '#ffb52e', { r: [-.14, 0, 0] });
}
// Shelves of the gallery: z, height
export const ROWS = [[6, 1.7], [2, 5], [-2, 8.3], [-6, 11.8]];
function stall(g, p, y) {
  const ring = (x, z, w, c) => { g.box(x, y + .15, z, w, .22, w, '#ffffff'); g.box(x, y + .2, z, w - .7, .24, w - .7, c, { k: 2 }); }; ring(p.x, p.z, p.r * 2 - .4, p.c);
  if (p.mini) return; if (p.k === 'range') { g.box(p.x, y + .26, p.z, 3.6, .24, 3.6, '#ffffff'); g.box(p.x, y + .32, p.z, 2, .24, 2, p.c, { k: 2 }); return; }
  const x = p.sx, z = p.z, s = p.s, B = (dx, dy, dz, w, h, d, c, o) => g.box(x + s * dx, y + dy, z + dz, w, h, d, c, o);
  B(3, 3.4, 0, .8, 6.8, 8.4, p.c, { k: 3 });
  if (p.k === 'gift') { B(0, .3, 0, 7, .6, 7.4, '#fff0d6'); B(0, 2.6, 0, 4.4, 4, 4.4, '#ff4f7d'); B(0, 5, 0, 5, 1, 5, '#ff6a94'); B(0, 3, 0, 4.6, 5.2, 1, '#ffe45c'); B(0, 3, 0, 1, 5.2, 4.6, '#ffe45c'); for (const a of [-1, 1]) { B(a * .1, 6.3, a * 1.1, .8, 1.3, 1.8, '#ffe45c'); } B(0, 6, 0, 1, 1, 1, '#ffc02a'); return; }
  if (p.k === 'reb') { B(0, .4, 0, 7, .8, 7.6, '#4a3178'); for (const a of [-1, 1]) B(0, 4, a * 3, 1.4, 6.4, 1.4, '#7a4be0', { k: 3 }); B(0, 7.6, 0, 1.6, 1.4, 8, '#7a4be0', { k: 3 }); B(.2, 3.8, 0, .3, 6.2, 4.8, '#c79bff', { k: 2 }); B(-.05, 3.8, 0, .3, 4.4, 3, '#f0dcff', { k: 2 }); return; }
  // Market stall: counter, posts and a striped awning
  B(-3, 1, 0, 1.4, 2, 8, '#c4733a', { k: 3 }); B(-3, 2.1, 0, 1.9, .3, 8.4, '#ffd9a0'); for (const a of [-1, 1]) B(-3.2, 3.4, a * 3.9, .4, 6.8, .4, '#ffffff'); for (let q = 0; q < 6; q++) B(-.7, 7, (q - 2.5) * 1.5, 7.4, .4, 1.5, q % 2 ? '#ffffff' : p.c, { r: [0, 0, s * .12] }); for (let q = 0; q < 6; q++) B(-4.3, 6.1, (q - 2.5) * 1.5, .2, .9, 1.5, q % 2 ? '#ffffff' : p.c);
  if (p.k === 'ups') { B(-3, 3, -2.4, .5, 1.5, .5, '#ff5a4d'); B(-3, 3, -1.2, .5, 1.5, .5, '#ff5a4d'); B(-3, 3.8, -1.8, .5, .5, 1.7, '#ff5a4d'); B(-3, 2.45, -2.4, .6, .4, .6, '#ffffff'); B(-3, 2.45, -1.2, .6, .4, .6, '#ffffff'); B(-3, 2.9, 2.2, 1.2, 1.2, 1.2, '#ffd23f', { k: 2 }); }
  if (p.k === 'fits') { [['#ff7a2b', 2.6], ['#6a3df0', 1.4]].forEach(([c, a]) => { B(-3, 2.8, a, .9, .9, .9, c); B(-3, 3.3, a, 1.2, .2, 1.2, c); }); B(-3, 2.6, -2.4, 1, .7, 1.6, '#3ec1b8'); }
  if (p.k === 'quests') { B(-3, 4, -2.4, .3, 2.6, 2.6, '#ffffff'); B(-3.2, 4, -2.4, .3, 1.7, 1.7, '#ff4d4d'); B(-3.4, 4, -2.4, .3, .8, .8, '#ffffff'); B(-3, 2.4, 2.2, 1.2, .2, 1.8, '#fffbe6'); }
}
const LAWN = ['#6fd63a', '#ffc53d', '#35d6d2', '#e6f6ff', '#ff9ad2', '#ffb07a', '#a98bff', '#5d6ff0', '#8de05a', '#ffd76a', '#7fe3ff', '#ffb0dc'];
export function pen(i, open) {
  const g = new Geo(), [x, z] = penAt(i), h = PEN / 2, c = open ? LAWN[i] : '#b59a78', y = BY; g.box(x, y + .15, z, PEN, .5, PEN, c, { k: 1, side: '#8a5a34' });
  if (open) { for (const s of [-1, 1]) { g.box(x + s * h, y + 1.05, z, .4, .4, PEN, '#ffffff'); g.box(x + s * h, y + .6, z, .3, .3, PEN, '#a8672f'); g.box(x, y + 1.05, z + s * h, PEN, .4, .4, '#ffffff'); g.box(x, y + .6, z + s * h, PEN, .3, .3, '#a8672f'); } for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (a || b) { g.box(x + a * h, y + .9, z + b * h, .7, 1.7, .7, '#ff8a3c'); g.box(x + a * h, y + 1.9, z + b * h, .9, .4, .9, '#ffffff'); } g.box(x + h - 2, y + .7, z - h + 1.8, 2.2, .7, 1.4, '#5c7cfa'); g.box(x + h - 2, y + 1, z - h + 1.8, 1.8, .2, 1, '#8fe9ff', { k: 2 }); }
  else for (const a of [-1, 1]) g.box(x, y + .6, z, PEN * .9, .5, 1, '#8a6a48', { r: [0, a * .78, 0] });
  return g.build();
}
export function arrow() { const g = new Geo(), o = { k: 2 }; g.box(0, 1.6, 0, .9, 2, .9, '#ffe45c', o); [[2.6, 0], [1.8, -.5], [1, -1]].forEach(([w, y]) => g.box(0, y + .3, 0, w, .5, .9, '#ffe45c', o)); return g.build(); }
