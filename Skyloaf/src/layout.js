// The floor plan of every world: where its bakeries, fields, islets and bridges are. The rest of the game reads the plan that
// use(world) selected through the live exports below, so rules, scenery and paint always agree.
// Zones: 0 home bakery, 1 patisserie, 2 honey house with its own field, 3 airship dock, 4 the sunflower terrace.
import { PADS } from './data.js';
const M = 1.1; // from the rim of a yard to where you can walk

// Yard templates. u runs away from the counter, v down from the top edge, h is half the width.
const SLOTS = {
  classic: h => ({ pit: [h - 4.5, 4.5], tray: [0, 7], cash: [3.5 - h, 10.7], net: [-4.4, 3], price: [-1.5, 3], nets: [1.4, 3], w: [-7.3, 3], fisher: [h - 1.4, 3], belt: [-4, 7], cook: [h - 4.5, 8.6], cashier: [-2.7, 10.6], a: [0, 10.6], ship: [2.7, 10.6], e: [6.4, 10.6], g: [-4.4, 3], tower: [0, 10.6] }),
  side: h => ({ pit: [h - 4.5, 3.3], tray: [0, 7], cash: [3.5 - h, 10.7], price: [4.5 - h, 2.6], fisher: [h - 2, 10.8], belt: [-4, 7], cook: [h - 4.5, 7.4], g: [h - 2, 4.2], tower: [0, 10.8] }),
  // Oven, tray and counter in one long row
  line: h => ({ pit: [h - 3.4, 5.4], tray: [h - 7.8, 5.4], cash: [3.5 - h, 8.5], w: [-7.4, 1.8], net: [-4.6, 1.8], price: [-1.8, 1.8], nets: [1, 1.8], fisher: [3.8, 1.8], belt: [-3.4, 5.4], cashier: [-3.6, 8.4], a: [-.7, 8.4], ship: [2.2, 8.4], cook: [5.1, 8.4], e: [8, 8.4] }),
  // Narrow and deep
  tall: h => ({ pit: [h - 4, 4.5], tray: [1.5, 8.5], cash: [3.5 - h, 12.4], net: [-4.6, 2.6], price: [-1.7, 2.6], nets: [-1.7, 5.5], w: [-4.6, 5.5], fisher: [4.7, 8.4], belt: [-2.6, 8.5], cook: [3, 11.6], cashier: [-.7, 12.3], a: [-1.6, 15.2], ship: [1.3, 15.2], e: [4.3, 15.2] }),
};
// kind, x0, x1, z0, z1, side the travellers queue on, flip: upside down, for yards whose crop lies to the south
function yard(kind, x0, x1, z0, z1, side, flip) {
  const h = (x1 - x0) / 2, cx = (x0 + x1) / 2, d = z1 - z0, q = SLOTS[kind](h), at = {}; for (const k in q) at[k] = [cx - side * q[k][0], z0 + (flip ? d - q[k][1] : q[k][1])];
  return { r: [x0, x1, z0, z1], side, near: flip ? 1 : -1, at, pit: at.pit, tray: at.tray, counter: [cx + side * (h - .7), at.tray[1]], cash: at.cash };
}
// Bridges run from the rim of island a to the rim of island b. s is the zone that opens them.
const down = (s, a, b, x, z0, z1) => ({ s, a, b, p: [x, z0 - 1.4 * Math.sign(z1 - z0)], q: [x, z1 + 1.4 * Math.sign(z1 - z0)] }), across = (s, a, b, z, x0, x1) => ({ s, a, b, p: [x0 - 1.4 * Math.sign(x1 - x0), z], q: [x1 + 1.4 * Math.sign(x1 - x0), z] });

// yards: one per bakery. fields: i = island, k = the oven its wind nets feed, rich = more giant and rare crops. links: open ground that
// joins a yard to a field. isl: extra islets that are open from the start. farm: fields each bakery's hands mow. trip: seconds per round.
// pads: build spots that differ from the template, as a position or as yard number + slot name.
// mill, sock, ferry: where the great windmill, the windsock and the balloon to the next world stand. trees: [island, x, z, size].
const PLANS = [
  { // Buttercup Rise: one broad meadow above the bakery
    yards: [yard('classic', -9, 9, 0, 13, -1), yard('side', -9, 9, 16, 29, 1), yard('classic', 12, 29, 0, 13, 1), yard('side', -29, -12, 16, 29, -1)],
    fields: [{ i: 0, k: 0, r: [-13.4, 13.4, -19.4, -1.8] }, { i: 2, k: 2, r: [17.6, 29.4, -19.4, -1.8] }, { i: 4, k: 0, rich: 1, r: [-30.4, -17.6, -19.4, -1.2] }],
    links: [[0, -7.9, 7.9, -2.2, 1.5], [2, 17.6, 27.9, -2.2, 1.5]],
    bridges: [down(1, 0, 1, 0, 13, 16), across(2, 0, 2, 10, 9, 12), across(3, 1, 3, 23, -9, -12), across(4, 0, 4, -9, -14.4, -16.6), across(2, 0, 2, -9, 14.4, 16.6)],
    farm: [[0], [0], [1], [0]], trip: [8, 17, 8, 24], mill: [14.7, 17.1], sock: [8.5, .5], ferry: [11, 4.4], trees: [[0, -13, -1.1, .62], [0, 13.2, -19.2, .8], [4, -30.3, -19.2, .9]] },
  { // Blossom Drift: two orchards south of the bakery with a tree lane between them
    yards: [yard('classic', -9, 9, 0, 13, 1, 1), yard('classic', -30, -12, 0, 13, -1, 1), yard('classic', -9, 9, -16, -3, 1), yard('side', -29.5, -12.5, -16, -3, -1)],
    fields: [{ i: 0, k: 0, r: [-14.6, -2.2, 15.4, 32] }, { i: 0, k: 0, r: [2.2, 14.6, 15.4, 32] }, { i: 2, k: 2, r: [-8, 8, -31, -17.8] }, { i: 4, k: 1, rich: 1, r: [-32.4, -18.6, 17.4, 32] }],
    links: [[0, -7.9, 7.9, 11.5, 15.8], [0, -2.6, 2.6, 15, 32], [2, -7.9, 7.9, -18.2, -14.5]],
    bridges: [across(1, 0, 1, 6.2, -9, -12), down(2, 0, 2, -6.4, 0, -3), down(3, 1, 3, -17.3, 0, -3), across(4, 0, 4, 24, -15.6, -17.6)],
    farm: [[1, 0], [0], [2], [0]], trip: [8.5, 15.5, 7.5, 22], mill: [17, -20], sock: [-8.5, 12.4], ferry: [-10.6, 2], pads: { gate1: [-7.7, 6.2], gate3: [-17.3, 2.6] }, trees: [[0, 0, 20, .8], [0, 0, 24.5, .8], [0, 0, 29, .8], [4, -32.2, 17.2, .8]] },
  { // Amber Terrace: steps that climb east and north, and a bakery laid out in one long line
    yards: [yard('line', -10, 10, 0, 10.8, -1), yard('side', -10, 8, 14, 27, -1), yard('classic', -11, 8, -16, -3, -1), yard('side', 11.5, 28.5, 18.5, 31.5, 1)],
    fields: [{ i: 0, k: 0, r: [11.6, 29, -4, 14] }, { i: 0, k: 0, r: [15, 32.4, -13.6, -4] }, { i: 2, k: 2, r: [-10, 6.4, -30, -17.8] }, { i: 4, k: 0, rich: 1, r: [18.4, 35.8, -30, -17.6] }],
    links: [[0, 8.5, 12, 1.1, 9.7], [0, 15.1, 28.9, -4.6, -3.4], [2, -9.9, 6.4, -18.2, -14.5]],
    bridges: [down(1, 0, 1, -1, 10.8, 14), down(2, 0, 2, 6.5, 0, -3), across(3, 1, 3, 21.5, 8, 11.5), down(4, 0, 4, 25, -14.6, -16.6)],
    farm: [[0], [0], [2], [0]], trip: [8, 17, 7.5, 24], mill: [12.6, -20.5], sock: [9.5, .5], ferry: [-12.4, 1], pads: { gate2: [7.1, 1.8], reef: '0e' }, trees: [[0, 13, -3.4, .7], [0, 28.8, 13.8, .7], [4, 18.6, -29.8, .8]] },
  { // Moonmill: a crescent of moonwheat curls around a tall mill house
    yards: [yard('tall', -7, 7, 0, 17, -1), yard('side', -12, 6, 20.5, 33.5, 1), yard('classic', -34, -16, -15, -2, -1), yard('side', -32, -15, 20.5, 33.5, -1)],
    fields: [{ i: 0, k: 0, r: [-12, 18, -11.6, -1.4] }, { i: 0, k: 0, r: [9, 18, -1.4, 18.6] }, { i: 2, k: 2, r: [-33, -17, -29.4, -16.8] }, { i: 4, k: 0, rich: 1, r: [22.4, 36.4, -11.6, 4] }],
    links: [[0, -5.9, 5.9, -1.8, 1.5], [0, 5.5, 9.4, 1.1, 15.9], [0, 9.1, 17.9, -2, -.8], [2, -32.9, -17.1, -17.2, -13.5]],
    bridges: [down(1, 0, 1, -3.5, 17, 20.5), across(2, 0, 2, -6, -13, -16), across(3, 1, 3, 28, -12, -15), across(4, 0, 4, -4, 19, 21.4)],
    farm: [[1, 0], [1], [2], [1]], trip: [7.5, 15.5, 7.5, 23], mill: [24, 12], sock: [-6.5, .5], ferry: [-9.5, 2.2], pads: { gate2: '0w', reef: '0e' }, trees: [[0, -12, -11.4, .7], [0, 17.8, 18.4, .7], [4, 36.2, 3.8, .8]] },
  { // Thunder Reach: the storm broke the meadow into islets, joined in a loop by rope bridges
    yards: [yard('classic', -9, 9, 0, 13, 1), yard('classic', 11, 29, -20, -7, 1), yard('classic', -9, 9, 17, 30, 1), yard('side', 11.5, 28.5, -36.5, -23.5, 1)],
    fields: [{ i: 5, k: 0, r: [-7, 7, -18.4, -4.4] }, { i: 6, k: 0, r: [-25.6, -11.4, -18.4, -6] }, { i: 7, k: 0, r: [-26.4, -13.4, -1, 12] }, { i: 2, k: 2, r: [-26, -10.6, 18, 29.6] }, { i: 4, k: 1, rich: 1, r: [-8, 8, -36, -22.8] }],
    links: [[2, -11, -7.5, 18.1, 28.9]], isl: [0, 0, 0],
    bridges: [down(0, 0, 5, 0, 0, -3.4), across(0, 0, 7, 10, -9, -12.4), across(0, 5, 6, -12, -8, -10.4), down(0, 6, 7, -19.5, -5, -2), across(1, 5, 1, -12, 8, 11), down(2, 0, 2, 0, 13, 17), down(3, 1, 3, 20, -20, -23.5), down(4, 5, 4, 0, -19.4, -21.8)],
    farm: [[0, 2], [0], [3], [0]], trip: [10.5, 10.5, 8.5, 21], mill: [16, 15.9], sock: [8.5, .5], ferry: [-10.7, 4.4], pads: { gate1: '0w', gate2: '0a', reef: '0e' }, trees: [[5, 7, -18.2, .7], [6, -25.4, -18.2, .9], [7, -26.2, 11.8, .8], [4, -7.8, -35.8, .8]] },
  { // Aurora Crown: one great field in the middle, with a bakery on every side of it
    yards: [yard('line', -10, 10, 12, 22.8, -1), yard('side', -9, 9, -28, -15, 1, 1), yard('classic', 16, 34, -10, 3, 1, 1), yard('side', -33, -16, -6.5, 6.5, -1)],
    fields: [{ i: 0, k: 0, r: [-12, 12, -10.4, 10.2] }, { i: 2, k: 2, r: [17, 33, 5, 17] }, { i: 4, k: 1, rich: 1, r: [-29.6, -14.2, -27, -13] }],
    links: [[0, -8.9, 8.9, 9.8, 13.5], [2, 17.1, 32.9, 1.5, 5.4]],
    bridges: [down(1, 0, 1, 0, -11.4, -15), across(2, 0, 2, -5, 13, 16), across(3, 0, 3, 0, -13, -16), across(4, 1, 4, -22.5, -9, -13.2)],
    farm: [[0], [0], [1], [0]], trip: [8.5, 10.5, 7.5, 12], mill: [14.6, 22.5], sock: [9.5, 12.5], ferry: [12, 15], pads: { gate3: '0w', reef: '1g' }, trees: [[0, -11.9, -10.3, .7], [0, 11.9, 10.1, .7], [4, -29.4, -26.8, .8]] },
];

// Corner points around a union of overlapping rectangles
function around(rects) {
  const q = v => Math.round(v * 100) / 100, uniq = a => [...new Set(a.map(q))].sort((a, b) => a - b), X = uniq(rects.flatMap(r => [r[0], r[1]])), Z = uniq(rects.flatMap(r => [r[2], r[3]])), full = (i, j) => { if (i < 0 || j < 0 || i >= X.length - 1 || j >= Z.length - 1) return false; const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; return rects.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]); };
  const next = {}, add = (a, b, c, d) => { next[a + ',' + b] = [c, d]; }; for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) if (full(i, j)) { if (!full(i, j - 1)) add(i, j, i + 1, j); if (!full(i + 1, j)) add(i + 1, j, i + 1, j + 1); if (!full(i, j + 1)) add(i + 1, j + 1, i, j + 1); if (!full(i - 1, j)) add(i, j + 1, i, j); }
  const first = Object.keys(next)[0].split(',').map(Number), loop = [first]; for (let p = next[first]; p[0] !== first[0] || p[1] !== first[1]; p = next[p]) loop.push(p);
  return loop.filter((p, i) => { const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length]; return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1])); }).map(p => [X[p[0]], Z[p[1]]]);
}

export let KITCHENS, ISLANDS, BRIDGES, FIELDS, LINKS, PLAN, AT, PARENT, BOUNDS; let now = -1;
const NAMED = { net: 'net', cashier: 'cashier', nets: 'nets', sock: 'nets', ship: 'ship', reef: 'w' };
export function use(bay) {
  if (bay === now) return; now = bay; const P = PLAN = PLANS[bay]; KITCHENS = P.yards; BRIDGES = P.bridges;
  ISLANDS = [0, 1, 2, 3, 4, ...(P.isl || []).map((_, i) => 5 + i)].map(i => ({ s: i > 4 ? P.isl[i - 5] : i, rects: [], walk: [] }));
  FIELDS = P.fields.map(f => ({ ...f, s: ISLANDS[f.i].s })); LINKS = P.links.map(l => ({ i: l[0], s: ISLANDS[l[0]].s, r: l.slice(1) }));
  P.yards.forEach((y, i) => { const [a, b, c, d] = y.r; ISLANDS[i].rects.push(y.r); ISLANDS[i].walk.push([a + M, b - M, c + M, d - M]); });
  for (const f of FIELDS) { const [a, b, c, d] = f.r; ISLANDS[f.i].rects.push([a - 1, b + 1, c - 1, d + 1]); ISLANDS[f.i].walk.push(f.r); }
  for (const l of LINKS) { const [a, b, c, d] = l.r, tall = d - c > b - a; ISLANDS[l.i].rects.push(!tall ? [a - M, b + M, c, d] : [a, b, c - M, d + M]); ISLANDS[l.i].walk.push(l.r); }
  for (const o of ISLANDS) o.pts = around(o.rects);
  PARENT = [0, 1, 2, 3, 4].map(s => { const b = BRIDGES.find(q => q.s === s && s); return b ? ISLANDS[b.a].s : 0; });
  const home = KITCHENS[0].at; const spot = v => typeof v === 'string' ? KITCHENS[+v[0]].at[v.slice(1)] : v, own = P.pads || {}; AT = PADS.map(q => own[q.k + (q.k === 'gate' ? q.s : '')] ? spot(own[q.k + (q.k === 'gate' ? q.s : '')]) : q.k === 'gate' ? (q.s === 1 ? home.a : q.s === 2 ? home.e : KITCHENS[1].at.g) : q.k === 'tower' ? KITCHENS[1].at.tower : q.s === undefined ? home[NAMED[q.k]] : KITCHENS[q.s].at[q.k]); AT[99] = home.a;
  const all = ISLANDS.flatMap(o => o.rects), lo = i => Math.min(...all.map(r => r[i])) - 2, hi = i => Math.max(...all.map(r => r[i])) + 2; BOUNDS = [lo(0), hi(1), lo(2), hi(3)];
}
export const trip = (bay, s) => PLANS[bay].trip[s];
use(0);
