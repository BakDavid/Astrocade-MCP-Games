// The floor plan of every garden: its yards, rails, kitchens, gates and pad spots. Rules, scenery and paint all read the plan that
// use(garden) selected through the live exports below. Zones: 0 home, 1 and 2 more yards with their own rail, 3 the snail post, 4 the wild patch.
import { PADS } from './data.js';

// Yard templates, in units from the middle of the top edge. Vegetables roll in from the north or the east, so their cut face shows.
// at = under the blade, d = the way slices fly, mat = [x0, x1, z0, z1], post = the lever itself, helper = the wind-up mouse, plate = side of the raw pile.
const T = {
  // Knife above, kitchen below. s = side of the queue, m = side of the lever
  north(s, m) {
    const p = -s, near = m === p;
    return { half: 8.4, d: 20.3, at: [p, -.8], dir: [0, 1], mat: p > 0 ? [-3, 5, .5, 6.3] : [-5, 3, .5, 6.3], lever: [m * (near ? 6.9 : 4.9), 1.5], post: [m * (near ? 8.05 : 6.05), 1.3], helper: [-m * (near ? 5.8 : 6.9), .7], arm: [-m * (near ? 4.6 : 5.8), .7], plate: p,
      pit: [p * 4.5, 13.4], tray: [0, 15.9], counter: [s * 8.3, 15.9], cash: [s * 5.5, 19.3], feed: [[p * 4.5, 5.6], [p * 4.5, 12.1]], statue: [p * 6.2, 19.5],
      slots: { net: [s * 4.4, 11.9], fisher: [p * 7.2, 10.1], belt: [s * 4, 15.9], blade: [m * (near ? 7.2 : 5.9), 5.5], cook: [p * 7.1, 16.3], cashier: [s * 2.7, 19.3], auto: [-m * (near ? 6 : 6.9), 1.5], price: [s * 1.5, 11.9], wheel: [p * 1.4, 11.9], ship: [p * 2.8, 19.3], renown: [0, 19.3], tower: [p * 2.8, 19.3] } };
  },
  // Knife on the east side, kitchen on the west
  east(s) {
    const o = { half: 8.4, d: 16.8, at: [9.3, 3.8], dir: [-1, 0], mat: [2.3, 8.2, .8, 6.8], lever: [.4, 2], post: [.4, .9], helper: [-2.6, 1.2], arm: [-1.5, 1.2], plate: -1, pit: [-4.5, 5.9], tray: [0, 11.4], counter: [s * 8.3, 11.4], cash: [s * 5.5, 15], feed: [[2.8, 5.9], [-3.2, 5.9]], statue: s > 0 ? [7.2, 8.4] : [7.3, 15.8] };
    o.slots = s > 0 ? { net: [-7, 9], fisher: [-7, 15.4], belt: [4, 11.4], blade: [-1.7, 5], cook: [-4.2, 9.7], cashier: [2.6, 15.2], auto: [-3.5, 1.4], price: [-.2, 15.2], wheel: [-1.7, 8.6], ship: [-3.4, 15.2], renown: [-3.4, 15.2], tower: [3, 8.4] }
      : { net: [3.6, 12.4], fisher: [6.7, 9.4], belt: [-4, 11.4], blade: [-1.7, 5], cook: [3.6, 9.4], cashier: [-2.6, 15.2], auto: [-3.5, 1.4], price: [.3, 15.2], wheel: [-1.7, 8.6], ship: [6.7, 12.4], renown: [2.4, 15.2], tower: [3.4, 15.2] };
    return o;
  },
  // Broad and shallow: board, kitchen and counter side by side. m = 1 puts the queue on the right
  wide(m) {
    return { half: 12.4, d: 14.6, at: [-6 * m, -.8], dir: [0, 1], mat: m > 0 ? [-10, -2, .5, 6.3] : [2, 10, .5, 6.3], lever: [-.1 * m, 1.5], post: [1.05 * m, 1.3], helper: [-11.8 * m, .9], arm: [-10.8 * m, .9], plate: m, side: m, pit: [6 * m, 5], tray: [2.5 * m, 9.8], counter: [12.3 * m, 9.8], cash: [9.5 * m, 13.2], feed: [[-2.5 * m, 5], [4.7 * m, 5]], statue: [-11.4 * m, 13.4],
      slots: { net: [-6 * m, 9.8], fisher: [10.6 * m, 5], belt: [7 * m, 9.8], blade: [-.5 * m, 7.2], cook: [6 * m, 13], cashier: [3 * m, 13], auto: [-11 * m, 1.5], price: [-6 * m, 12.8], wheel: [-3.2 * m, 9.8], ship: [-3.2 * m, 12.8], renown: [-.1 * m, 13], tower: [-3.2 * m, 12.8] } };
  },
  // One long row with the knife at the east end and the queue at the west end
  row() {
    return { half: 13, d: 12.4, at: [13.9, 4.2], dir: [-1, 0], mat: [6.9, 12.8, 1.2, 7.2], lever: [5, 2.4], post: [5, 1.3], helper: [2, 1.4], arm: [3.1, 1.4], plate: -1, side: -1, pit: [-1, 6.3], tray: [-5.5, 7], counter: [-12.9, 7], cash: [-10, 10.8], feed: [[7.4, 6.3], [.3, 6.3]], statue: [-12.2, .9],
      slots: { net: [-4, 2.6], fisher: [-10.4, 3], belt: [-9.2, 7], blade: [2.5, 10.4], cook: [-.6, 10.4], cashier: [-7, 10.8], auto: [1.2, 2.2], price: [-7, 3], wheel: [5.5, 10.4], ship: [8.6, 10.4], renown: [11.4, 10.4], tower: [8.6, 10.4] } };
  },
  // Narrow and deep. m = side of both the lever and the queue
  tall(m) {
    return { half: 7.4, d: 23, at: [-.9 * m, -.8], dir: [0, 1], mat: m > 0 ? [-4.8, 3, .5, 6.3] : [-3, 4.8, .5, 6.3], lever: [5 * m, 1.5], post: [6.15 * m, 1.3], helper: [-6.6 * m, .7], arm: [-5.6 * m, .7], plate: -m, side: m, pit: [-3 * m, 12.5], tray: [1.2 * m, 17], counter: [7.3 * m, 17], cash: [4.2 * m, 21], feed: [[-3 * m, 5.6], [-3 * m, 11.2]], statue: [-6.4 * m, 21.6],
      slots: { net: [.8 * m, 10.4], fisher: [-5.8 * m, 16.2], belt: [4.6 * m, 17], blade: [5 * m, 5.4], cook: [-2.6 * m, 16.2], cashier: [1.2 * m, 21], auto: [-6 * m, 1.5], price: [3.7 * m, 10.4], wheel: [.8 * m, 13.4], ship: [-1.9 * m, 21], renown: [-1.9 * m, 21], tower: [-1.9 * m, 21] } };
  },
  // The snail post has no knife of its own
  post(s) { return { half: 7.9, d: 13.8, side: s, plate: -s, pit: [-4 * s, 4.7], tray: [0, 8.4], counter: [7.8 * s, 8.4], cash: [4.9 * s, 12], slots: { fisher: [-6.7 * s, 12.2], belt: [3.9 * s, 8.4], cook: [-4 * s, 8.8], price: [4 * s, 4] } }; },
};
const yard = (kind, cx, z0, s, m) => { const q = T[kind](s, m); q.cx = cx; q.z0 = z0; if (!q.side) q.side = s; q.r = [cx - q.half, cx + q.half, z0, z0 + q.d]; return q; };
// Gates: down = through a horizontal edge at x, across = through a vertical edge at z. a is the side you come from.
const down = (s, a, x, z0, z1) => { const k = Math.sign(z1 - z0); return { s, a, b: s, p: [x, z0 - .5 * k], q: [x, z1 + .5 * k], pad: [x, z0 - 1.7 * k] }; }, across = (s, a, z, x0, x1) => { const k = Math.sign(x1 - x0); return { s, a, b: s, p: [x0 - .5 * k, z], q: [x1 + .5 * k, z], pad: [x0 - 1.7 * k, z] }; };
const PLANS = [
  { // Picnic Patch: home in the middle, one yard each way
    y: [yard('north', 0, -8.9, -1, 1), yard('east', 0, 13.6, 1), yard('north', 21, -8.9, 1, 1), yard('post', -20.5, 16.6, -1)], wild: [-29.4, -12.6, -14, 1.4],
    g: [down(1, 0, 0, 11.4, 13.6), across(2, 0, 10, 8.4, 12.6), across(3, 1, 23.2, -8.4, -12.6), across(4, 0, -4.4, -8.4, -12.6)], ship: [10.5, 13.6] },
  { // Terracotta Court: a broad courtyard, a side yard to the west and the wild patch up in the corner
    y: [yard('wide', 0, 0, 1), yard('east', -2, 16.8, 1), yard('north', -25.5, 0, -1, 1), yard('post', -22.5, 22.5, -1)], wild: [16.6, 33.4, -12.6, 3.6],
    g: [down(1, 0, -8.9, 14.6, 16.8), across(2, 0, 8.4, -12.4, -17.1), across(3, 1, 29, -10.4, -14.6), across(4, 0, 2, 12.4, 16.6)], ship: [14.8, 16.2] },
  { // Shell Cove: a long beach walk with two tall yards behind it and the wild patch at the water
    y: [yard('row', 0, 0), yard('north', -6, -22.5, -1, -1), yard('tall', 14, -25.5, 1), yard('post', -27, -25.5, -1)], wild: [-9, 11, 14.6, 28],
    g: [down(1, 0, -1.4, 0, -2.2), across(2, 1, -17, 2.4, 6.6), across(3, 1, -14, -14.4, -19.1), down(4, 0, -3.8, 12.4, 14.6)], ship: [15, 15.5] },
  { // Mushroom Hollow: a deep, narrow burrow with rooms branching off both sides
    y: [yard('tall', 0, 0, -1), yard('row', 6, 25.2), yard('north', 21, -4, 1, 1), yard('post', -19.5, -3.5, -1)], wild: [1, 21, 39.8, 53],
    g: [down(1, 0, 5.6, 23, 25.2), across(2, 0, 8.4, 7.4, 12.6), across(3, 0, 8.1, -7.4, -11.6), down(4, 1, 17.4, 37.6, 39.8)], ship: [10, 22] },
  { // Frost Pantry: a staircase of shelves, every vegetable sliding in from the east
    y: [yard('east', 0, 0, -1), yard('east', 0, -19, -1), yard('row', 3, 19), yard('post', 0, -35, -1)], wild: [12.6, 33, -10, -1.4],
    g: [down(1, 0, -6.9, 0, -2.2), down(2, 0, 5.4, 16.8, 19), down(3, 1, -6.9, -19, -21.2), across(4, 1, -5.6, 8.4, 12.6)], ship: [11, 14] },
  { // Rainbow Orchard: a mirrored courtyard with everything around it
    y: [yard('wide', 0, 0, -1), yard('row', 6, 16.8), yard('tall', -24, -20, -1), yard('post', 24.5, 0, 1)], wild: [-14.2, .4, -17.4, -2.2],
    g: [down(1, 0, 8.9, 14.6, 16.8), across(2, 0, 2, -12.4, -16.6), across(3, 0, 8.6, 12.4, 16.6), down(4, 0, -6, 0, -2.2)], ship: [15, 15.6] },
];

export let KITCHENS, LINES, ROOMS, GATES, WILD, AT, RENOWN_AT, START, SHIP, STATUE, BOUNDS; let now = -1;
export function use(bay) {
  if (bay === now) return; now = bay; const P = PLANS[bay], w = (q, a) => [q.cx + a[0], q.z0 + a[1]];
  KITCHENS = P.y.map(q => ({ pit: w(q, q.pit), tray: w(q, q.tray), counter: w(q, q.counter), cash: w(q, q.cash), side: q.side, plate: q.plate }));
  LINES = P.y.slice(0, 3).map(q => ({ at: w(q, q.at), d: q.dir, mat: [q.cx + q.mat[0], q.cx + q.mat[1], q.z0 + q.mat[2], q.z0 + q.mat[3]], lever: w(q, q.lever), post: w(q, q.post), helper: w(q, q.helper), arm: w(q, q.arm), feed: q.feed.map(a => w(q, a)) }));
  ROOMS = P.y.map((q, s) => ({ s, r: q.r })).concat([{ s: 4, r: P.wild }]); GATES = P.g; WILD = P.wild; SHIP = P.ship; STATUE = w(P.y[1], P.y[1].statue);
  AT = PADS.map(p => p.k === 'gate' ? GATES.find(g => g.s === p.s).pad : p.k === 'reef' ? GATES[3].pad : w(P.y[p.k === 'tower' ? 1 : p.s || 0], P.y[p.k === 'tower' ? 1 : p.s || 0].slots[p.k])); RENOWN_AT = w(P.y[0], P.y[0].slots.renown);
  const L = LINES[0].lever, t = KITCHENS[0].tray; START = [L[0] * .6 + t[0] * .4, L[1] * .55 + t[1] * .45];
  // What the painted ground has to cover: yards, crowds and most of the rails
  const x = [], z = []; for (const o of ROOMS) { x.push(o.r[0], o.r[1]); z.push(o.r[2], o.r[3]); } for (const k of KITCHENS) x.push(k.counter[0] + k.side * 13); for (const l of LINES) { x.push(l.at[0] - l.d[0] * 14); z.push(l.at[1] - l.d[1] * 12); }
  BOUNDS = [Math.min(...x) - 3, Math.max(...x) + 3, Math.min(...z) - 3, Math.max(...z) + 4]; const cut = Math.max(0, BOUNDS[1] - BOUNDS[0] - 88) / 2; BOUNDS[0] += cut; BOUNDS[1] -= cut;
}
// The room a point belongs to, counting the nearest one for points between rooms
export function region(x, z) { let b = 0, bd = 1e9; for (const o of ROOMS) { const d = Math.hypot(Math.max(o.r[0] - x, 0, x - o.r[1]), Math.max(o.r[2] - z, 0, z - o.r[3])); if (d < bd) { bd = d; b = o.s; } } return b; }
use(0);
