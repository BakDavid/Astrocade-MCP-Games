// Scenery: the eight stepped terraces of the range, the ground below the base, mountains and clouds.
import { Geo, rng, toyMat } from './kit.js';
import { ZONES, halfW, zoneZ, floorY, DEPTH, RISE } from './data.js';
const T = window.THREE;
export function plant(g, kind, x, y, z, Z, r, big = 1) {
  const s = (.8 + r() * .5) * big, B = (dx, dy, dz, w, h, d, c, o) => g.box(x + dx * s, y + dy * s, z + dz * s, w * s, h * s, d * s, c, o);
  if (kind === 'leaf') { B(0, 1.4, 0, .9, 2.8, .9, Z.trunk); B(0, 3.8, 0, 4, 2.2, 4, Z.leaf, { side: '#2f8f28' }); B(.3, 5.4, -.2, 2.6, 1.3, 2.6, '#5fce3a', { side: '#3fae2c' }); B(-1.6, 3.2, 1.45, 1.6, 1.4, 1.6, '#4dbb30'); }
  if (kind === 'acacia') { B(0, 2, 0, .7, 4, .7, Z.trunk); B(.8, 3.6, 0, 1.8, .5, .5, Z.trunk, { r: [0, 0, .5] }); B(0, 4.6, 0, 5.4, .9, 4.6, Z.leaf, { side: '#6f9a24' }); B(.4, 5.4, .2, 3.2, .8, 2.8, '#a8cf3a', { side: '#8fb52e' }); }
  if (kind === 'coral') { const c = r() < .5 ? Z.leaf : '#ffb02e'; B(0, 1.2, 0, .8, 2.4, .8, c); B(1, 2.2, 0, 1.6, .6, .6, c); B(1.6, 3.2, 0, .6, 2, .6, c); B(-.9, 1.8, .3, 1.2, .6, .6, c); B(-1.3, 2.8, .3, .6, 2, .6, c); B(0, 3.2, 0, .6, 1.6, .6, c); }
  if (kind === 'pine') { B(0, .8, 0, .8, 1.6, .8, Z.trunk); B(0, 2.1, 0, 3.8, 1.2, 3.8, '#ffffff', { side: Z.leaf }); B(0, 3.4, 0, 2.8, 1.3, 2.8, '#ffffff', { side: '#6fb8d9' }); B(0, 4.8, 0, 1.6, 1.5, 1.6, '#ffffff', { side: Z.leaf }); }
  if (kind === 'candy') { const c = ['#ff4f9a', '#5fd6ff', '#ffd23f'][Math.floor(r() * 3)]; B(0, 2, 0, .4, 4, .4, '#ffffff'); B(0, 5, 0, 3, 3, .9, c); B(0, 5, 0, 2, 2, 1.05, '#ffffff'); B(0, 5, 0, 1, 1, 1.2, c); }
  if (kind === 'ember') { B(0, 1.8, 0, 1.6, 3.6, 1.6, '#3a2830'); B(.2, 4.4, 0, 1, 2, 1, '#2b1d24'); B(0, .5, 0, 2.6, 1, 2.6, '#4a323c'); B(0, 2.4, 0, 1.7, .4, 1.7, Z.leaf, { k: 2 }); B(.2, 5.5, 0, .6, .4, .6, '#ffc23a', { k: 2 }); }
  if (kind === 'crystal') { const c = r() < .5 ? Z.leaf : '#ff7ae0'; B(0, 2, 0, 1.2, 4.2, 1.2, c, { r: [0, .4, .1], k: 2 }); B(1, 1.2, .3, .8, 2.6, .8, '#c9a6ff', { r: [0, 0, -.45] }); B(-.9, 1, -.3, .7, 2.2, .7, c, { r: [0, 0, .5], k: 2 }); }
  if (kind === 'star') { const c = r() < .5 ? '#ff5fd2' : Z.trunk; B(0, 1.3, 0, .7, 2.6, .7, '#dfe6ff'); B(0, 3, 0, 3.6, .9, 3.6, c, { side: c, k: 2 }); B(0, 3.8, 0, 2.2, .8, 2.2, c, { k: 2 }); B(1, 3.5, 1, .6, .2, .6, '#ffffff', { k: 2 }); }
}
export function terrace(i) {
  const g = new Geo(), Z = ZONES[i], r = rng(i + 11), w = halfW(i), z0 = zoneZ(i), y = floorY(i), zc = z0 - DEPTH / 2, trees = [], occ = [];
  g.box(0, y - 6, zc, w * 2, 12, DEPTH, Z.a, { k: 1, side: Z.cliff });
  // The step up to this terrace: uneven brick columns with dark cave mouths
  for (let x = -w; x < w; x += 4) { const h = RISE - .6 + Math.floor(r() * 3) * .5; if (i) g.box(x + 2, y - RISE + h / 2, z0 + .4 + r() * .8, 4, h, 2, r() < .2 ? Z.a : Z.cliff, { k: 3, side: Z.cliff }); if (r() < .3 && i) g.box(x + 2, y + .5, z0 - .6, 3.4, 1, 1.4, Z.a, { side: Z.leaf }); }
  if (i) for (let q = 0; q < 2; q++) { const x = (q ? 1 : -1) * w * (.3 + r() * .4); g.box(x, y - RISE + 1.7, z0 + 1.6, 4, 3.4, .5, '#15101f'); g.pair(0, 0, 0, 0, 0, 0, '#000'); for (const s of [-1, 1]) g.box(x + s * 2.4, y - RISE + 1.8, z0 + 1.8, .9, 3.8, .9, Z.a); g.box(x, y - RISE + 3.9, z0 + 1.8, 5.8, .8, .9, Z.a); }
  // Side walls rise in blocks
  for (const s of [-1, 1]) for (let q = 0; q < 5; q++) for (let c = 0; c < 2; c++) { const h = 6 + c * 6 + r() * 5; g.box(s * (w + 3 + c * 7 + (q & 1) * .14), y + h / 2 - 3, z0 - 4 - q * 8, 8, h + 6, 8.1 + c * .1, Z.a, { k: 1, side: Z.cliff }); let top = y + h; if (r() < .4) { plant(g, Z.tree, s * (w + 3 + c * 7), y + h, z0 - 4 - q * 8, Z, r); top += 6; } occ.push([s * (w + 3 + c * 7), z0 - 4 - q * 8, 4, 4, top]); }
  const n = 11 + i; for (let q = 0; q < n; q++) { const edge = q % 3 === 0; const x = edge ? (r() < .5 ? -1 : 1) * (w - 3 - r() * 4) : (r() * 2 - 1) * (w - 4), z = edge ? z0 - 4 - r() * 32 : r() < .75 ? z0 - DEPTH + 3 + r() * 3 : z0 - 8 - r() * 26; if (trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 5)) continue; trees.push([x, z]); occ.push([x, z, 2.6, 2.6, y + 7]); plant(g, Z.tree, x, y, z, Z, r); }
  for (let q = 0; q < 16; q++) { const x = (r() * 2 - 1) * (w - 2), z = z0 - 2 - r() * 36, c = i === 0 ? ['#ffffff', '#ffd23f', '#ff7ab8'][q % 3] : i === 5 ? '#ff7a1a' : i === 7 ? '#ffe45c' : Z.leaf; g.box(x, y + .25, z, .4, .5, .4, c, { k: i > 4 ? 2 : 0 }); if (q % 4 === 0) g.box(x + 2, y + .35, z, 1.4, .7, 1.2, Z.cliff); }
  if (i === 2) for (let q = 0; q < 3; q++) g.box((r() * 2 - 1) * w * .6, y + .06, z0 - 10 - q * 10, 12, .14, 7, '#ffe6b0');
  if (i === 5) for (let q = 0; q < 4; q++) g.box((r() * 2 - 1) * w * .7, y + .05, z0 - 7 - q * 8, 9, .14, 3, '#ff6a1f', { k: 2 });
  const m = g.build(); m.trees = trees; m.occ = occ; return m;
}
export function ground() {
  const g = new Geo();
  // The ground at the foot of the cliff
  g.box(0, -6, -2, 70, 12, 56, '#6fd63a', { k: 1, side: '#8a5a34' }); const r = rng(5); for (const s of [-1, 1]) for (let q = 0; q < 6; q++) { const h = 5 + r() * 8; g.box(s * 34, h / 2, 20 - q * 9, 12, h, 9, '#6fd63a', { k: 1, side: '#8a5a34' }); } return g.build();
}
// A blocky mountain: shrinking, slightly shifted steps with snow on the upper ones
function peak(g, x, y, z, w, h, r, C = [['#6f86d6', '#8fa5ea'], ['#7c8fdd', '#9db0f0'], ['#5f9fc4', '#86c0de']][Math.floor(r() * 3)]) { let t = y; [[1, .34], [.76, .26], [.54, .2], [.34, .14], [.17, .09]].forEach(([k, q], i) => { const d = h * q, W = w * k, ox = (r() - .5) * w * .12, oz = (r() - .5) * w * .12; g.box(x + ox, t + d / 2, z + oz, W, d, W, i > 1 ? '#ffffff' : C[1], { side: i > 2 ? '#f2f7ff' : C[i % 2] }); if (i === 2) g.box(x + ox, t + d * .8, z + oz, W + .8, d * .42, W + .8, '#ffffff'); t += d; }); }
export function backdrop() { const g = new Geo(), r = rng(3), z = zoneZ(8) - 8; g.box(0, 18, z - 24, 420, 34, 60, '#4b5cc4', { k: 1, side: '#3d4bb0' }); for (let q = 0; q < 15; q++) peak(g, (q - 7) * 27 + (r() - .5) * 10, 30, z - 16 - r() * 22, 34 + r() * 14, 48 + r() * 46, r, q % 2 ? ['#4b5cc4', '#6a7be0'] : ['#5a62cf', '#7d84ea']); return g.build(); }
export function clouds() { const g = new Geo(), r = rng(8); for (let q = 0; q < 26; q++) { const x = (r() * 2 - 1) * 330, y = 78 + r() * 90, z = -80 - r() * 420, s = 5 + r() * 7; g.box(x, y, z, s * 3, s * .9, s * 1.6, '#ffffff'); g.box(x + s * .4, y + s * .7, z, s * 1.7, s * .8, s * 1.3, '#ffffff'); g.box(x - s * 1.06, y + s * .4, z, s, s * .6, s * 1.1, '#f4f9ff'); } return g.build(); }


// Everything beside and behind the map: water, blocky hills in the colours of the nearest zone, mountains, floating islands
const inner = z => z > -30 ? 104 : halfW(Math.min(7, Math.floor((-30 - z) / DEPTH))) + 24;
const landZone = z => ZONES[z > -30 ? 0 : Math.min(7, Math.floor((-30 - z) / DEPTH))];
// Built in sections, so the ones out of view are skipped. Faces that point away from the map are left out
export function land(s) {
  let g = new Geo(); const out = [], cutOff = () => { if (g.i.length) out.push(g.build()); g = new Geo(); g.away = s > 0 ? 0 : 1; }, r = rng(s > 0 ? 41 : 42), W = 22, hill = (x, z, c, Z) => {
    const far = c > 4, h = far ? 40 + r() * 40 + (c - 5) * 12 : 8 + c * 5 + r() * 13, y = -14, t = y + h; if (!far && r() < .16) return;
    if (far) { g.box(x, y + 17.8, z, W, 35.6, W, Z.a, { k: 1, side: Z.cliff, skip: [3] }); if (r() < .62) peak(g, x + (r() - .5) * 8, y + 14, z + (r() - .5) * 8, W * (1.1 + r() * .5), h + 10, r); else plant(g, Z.tree, x, y + 36, z, Z, r, 2.6); return; }
    g.box(x, y + h / 2, z, W, h, W, Z.a, { k: 1, side: Z.cliff, skip: [2, 3] }); const lip = .3 + ((c & 1) * 2 + (Math.round(z / W) & 1)) * .16; g.box(x, t - .9, z, W + lip, 1.9, W + lip, Z.a, { k: 1, side: Z.a });
    if (!far) { const n = r() < .75 ? 1 + Math.floor(r() * 2) : 0; for (let i = 0; i < n; i++) plant(g, Z.tree, x + (r() - .5) * 13, t, z + (r() - .5) * 13, Z, r, 1.7 + r() * 1.1); if (r() < .3) g.box(x + (r() - .5) * 12, t + 1.2, z + (r() - .5) * 12, 4, 2.6, 3.4, Z.cliff); }
  };
  g.box(s * 260, -16, -40, 520, 4, 860, '#35aef0', { k: 1, side: '#2b8fd0' });
  cutOff(); for (let z = 330, n = 0; z > -400; z -= W, n++) { if (n && n % 4 === 0) cutOff(); for (let c = 0; c < 8; c++) hill(s * (inner(z) + 11 + c * W), z, c, landZone(z)); } cutOff(); g.away = -1;
  for (let z = 190, c = 1; z < 340; z += W, c++) for (let q = 0; q < 5; q++) hill(s * (11 + q * W), z, c, ZONES[0]);
  cutOff(); return out;
}
function isle(g, x, y, z, s, Z, r, kind) {
  g.box(x, y - s * .14, z, s * 2, s * .28, s * 1.7, Z.a, { k: 1, side: Z.a }); g.box(x, y - s * .5, z, s * 1.8, s * .5, s * 1.5, Z.cliff, { k: 3 }); g.box(x + s * .1, y - s * .95, z, s * 1.2, s * .5, s, Z.cliff, { k: 3 }); g.box(x + s * .16, y - s * 1.35, z, s * .6, s * .5, s * .5, Z.cliff, { k: 3 });
  const B = (dx, dy, dz, w, h, d, c, o) => g.box(x + dx, y + dy, z + dz, w, h, d, c, o), f = x > 0 ? -1 : 1;
  if (kind === 1) { B(0, 5, 0, 7, 10, 7, '#fff0d6', { k: 3 }); B(0, 11, 0, 8.6, 2.4, 8.6, '#ff5a4d'); B(0, 13.2, 0, 5.4, 2.2, 5.4, '#ff7a5f'); B(f * 3.6, 2.2, 0, .3, 4.4, 2.6, '#8a5a34'); B(f * 3.6, 6.8, 0, .3, 2, 2, '#8fe9ff', { k: 2 }); }
  if (kind === 2) { for (const q of [-1, 1]) { B(q * 5, 5, 0, 4, 10, 4, '#c9b6ff', { k: 3 }); B(q * 5, 11, 0, 5, 2, 5, '#8f55f0'); B(q * 5, 13, 0, 2.6, 2.6, 2.6, '#8f55f0'); B(q * 5, 15.4, 0, .5, 3, .5, '#ffffff'); B(q * 5 + 1.2, 16.2, 0, 2.2, 1.3, .3, '#ff5fae'); } B(0, 3.4, 0, 8, 6.8, 3, '#dccfff', { k: 3 }); B(0, 2.4, 1.2, 3, 4.8, 1, '#4a3178'); }
  if (kind === 3) { B(f * s * .98, -s * .7, 0, 1, s * 1.7, 4, '#7fe0ff', { k: 2 }); B(0, .15, 0, s * 1.8, .4, 4, '#7fe0ff', { k: 2 }); B(f * s, -s * 1.6, 0, 3, 1.4, 6, '#ffffff', { k: 2 }); }
  for (let q = 0; q < 3; q++) plant(g, Z.tree, x + (q - 1) * s * .62, y, z + (q % 2 ? -1 : 1) * s * .55, Z, r, .9 + s * .06);
}
export function isles() {
  const g = new Geo(), r = rng(77), Q = [[78, 30, 96, 12, 2, 0], [96, 44, 40, 11, 1, 0], [84, 38, -8, 9, 3, 0], [112, 50, 140, 12, 3, 4], [-78, 32, 104, 12, 1, 0], [-120, 46, 74, 13, 3, 4], [-118, 42, -14, 12, 2, 0], [-60, 46, 186, 12, 2, 4], [54, 40, 196, 11, 3, 0], [88, 34, -92, 10, 3, 1], [-92, 40, -118, 11, 1, 1], [104, 52, -176, 12, 2, 3], [-112, 50, -214, 12, 3, 4], [122, 62, -262, 13, 1, 5], [-126, 66, -300, 13, 2, 6]];
  for (const [x, y, z, s, k, b] of Q) isle(g, x, y, z, s, ZONES[b], r, k); return g.build();
}
export function balloon(c, d) { const g = new Geo(); [[4, 1.4], [6.6, 1.8], [8, 2.6], [7.4, 2], [5.4, 1.4], [3, .9]].reduce((y, [w, h], i) => { g.box(0, y + h / 2, 0, w, h, w, i % 2 ? d : c); return y + h; }, 4.6); g.pair(1, 3.4, 1, .14, 3, .14, '#fff0d6'); g.pair(1, 3.4, -1, .14, 3, .14, '#fff0d6'); g.box(0, 1.2, 0, 2.8, 1.8, 2.8, '#c4733a', { k: 3 }); g.box(0, 2.2, 0, 3.2, .4, 3.2, '#ffd9a0'); return g.build(); }
