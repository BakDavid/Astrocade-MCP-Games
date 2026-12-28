// The Harbor Lights campaign. Each lighthouse records three different kinds of work.
import { ports, capacity, day } from './harbor.js';
const { sin, cos, hypot, min, max, floor } = Math;
export const species = [
  [
    ['Rose salmon', 'fish', 0xe55c56, 0xffe6ca, 0x923453],
    ['Steelhead', 'pike', 0x375795, 0xe1f6ff, 0x21395e],
    ['Sunperch', 'puffer', 0xfbac29, 0xffefb8, 0xf06121],
  ],
  [
    ['Ruby crab', 'crab', 0xe44c32, 0xffc991, 0xac2922],
    ['Blue claw', 'crab', 0x398ce0, 0xbeeaff, 0x244d96],
    ['Crown crab', 'crab', 0x9a52d3, 0xff95be, 0xffae33],
  ],
  [
    ['Bluefin', 'fish', 0x21428b, 0xbce7ff, 0xffc634],
    ['Sailfin', 'sword', 0x137082, 0xc0f4ed, 0x0a3851],
    ['Flare tuna', 'fish', 0xff6856, 0xffdb94, 0x973244],
  ],
  [
    ['Tiger prawn', 'shrimp', 0xf04d32, 0xffcca2, 0xdb4332],
    ['Glass prawn', 'shrimp', 0x4abde0, 0xc1f7ff, 0x328dcc],
    ['Moon jelly', 'jelly', 0xd265dd, 0xffb0e5, 0xa839cb],
  ],
  [
    ['Jade kingfish', 'pike', 0x18ad96, 0xa8ffe1, 0x115676],
    ['Midnight ray', 'ray', 0x48328f, 0x85e0ff, 0x63449a],
    ['Aurora koi', 'fish', 0xff6929, 0xfffadc, 0xb33337],
  ],
].map((a) => a.map(([name, kind, a, b, c]) => ({ name, kind, a, b, c })));
export const dishes = ['steak', 'skewer', 'roll', 'bowl', 'cake'];
export const titles = ['Deckhand', 'Angler', 'Skipper', 'Navigator', 'Captain', 'Admiral'];
export function initialize(s) {
  s.xp ??= 0;
  s.rank ??= 1;
  s.catalog ??= 0;
  s.extra ??= 0;
  s.lastVisit ??= 0;
  for (const p of s.docks) prep(p);
}
export function prep(p) {
  p.tally ??= 0;
  p.shipped ??= 0;
  p.recipe ??= false;
  p.freight ??= false;
  p.lights ??= 0;
  p.cases ??= 0;
  p.rare ??= 0;
  p.hauls ??= 0;
  p.rushMeals ??= 0;
  p.rareHaul ??= 0;
  p.legacyBeacon ??= p.lights === 3;
  p.supply ??= 0;
}
export function quota(p) {
  return [6, 12, 16, 24, 32][p.id];
}
export function targets(p) {
  return [
    p.legacyBeacon
      ? ['Lit', 1, 1]
      : [
          ['Catch', p.tally, 10],
          ['Full nets', p.hauls, 4],
          ['Flare tuna', p.rare, 4],
          ['Rush sales', p.rushMeals, 16],
          ['Rare deliveries', p.rareHaul, 6],
        ][p.id],
    ['Serve by hand', p.hand || 0, [10, 18, 20, 32, 36][p.id]],
    ['Ship meals', p.shipped, quota(p) * [1, 2, 3, 3, 4][p.id]],
  ];
}
export const stars = (p) => targets(p).reduce((n, [, v, q]) => n + Number(v >= q), 0);
export const xpCap = (s) => 24 + 12 * s.rank;
export function addXp(s, n) {
  s.xp += n;
  let up = false;
  while (s.xp >= xpCap(s)) {
    s.xp -= xpCap(s);
    s.rank++;
    up = true;
  }
  return up;
}
export function crewPay(s) {
  const elapsed = Math.min(4 * 3600, Math.max(0, (Date.now() - s.lastVisit) / 1000));
  if (!s.lastVisit || elapsed < 120) return 0;
  return s.docks.reduce(
    (v, p) =>
      v +
      floor(Math.min(180 + 60 * p.id, elapsed * 0.045 * Math.min(p.lv[0], p.lv[2])) * ports[p.id][3]),
    0,
  );
}
export const netRadius = (s) => 54 + s.pack * 6 + min(12, s.rank - 1);
export function makeSchool(id) {
  // Groups travel in different directions. Fish remain in the water after leaving the camera frustum.
  return Array.from({ length: 104 }, (_, i) => ({
    id,
    i,
    kind: i % 16 === 15 ? 2 : i % 8 >= 6 ? 1 : 0,
    rest: 0,
    hold: 0,
    phase: i * 2.399,
    x: -200,
    z: 345,
    dir: 0,
  }));
}
export function swim(list, t, dt, fever) {
  for (const f of list) {
    f.rest = max(0, f.rest - dt);
    f.growth = f.rest ? 0 : min(1, (f.growth ?? 1) + dt * 3.4);
    const school = floor(f.i / 8),
      speed = 0.48 + 0.055 * (school % 4) + 0.04 * f.id;
    const a = t * speed + school * 2.4 + f.id * 0.47,
      k = f.i % 8;
    const u = school % 3,
      r = 28 + k * 1.6;
    const X = (school < 8 ? -192 - 80 * u : -483 - (school % 2) * 118) + sin(a) * 39 + cos(f.phase) * r;
    const Z = 175 + (school % 4) * 87 + cos(a * 1.3) * 48 + sin(f.phase) * 32;
    f.dir = Math.atan2(cos(a) * 39, -sin(a * 1.3) * 62);
    f.x = X;
    f.z = Z;
    f.gold = fever && k % 3 === 0;
  }
}
export function net(s, p, school, x, z, dir, dt, hit) {
  const R = netRadius(s),
    cx = x + sin(dir) * R * 0.58,
    cz = z + cos(dir) * R * 0.58;
  let room = capacity(s) - p.bag - p.plates;
  if (!school.sorted) {
    school.sort((a, b) => b.kind - a.kind);
    school.sorted = true;
  }
  // A trophy inside the hoop takes priority over smaller fish in its school.
  for (const f of school) {
    if (f.rest > 0 || room <= 0) continue;
    if (hypot(f.x - cx, f.z - cz) > R + 9 && hypot(f.x - x, f.z - z) > R * 0.78) {
      f.hold = 0;
      continue;
    }
    f.hold += dt;
    if (f.hold < [0.07, 0.15, p.id >= 2 ? 0.055 : 0.19][f.kind] / (1 + s.pack * 0.18)) continue;
    f.hold = 0;
    f.rest = 5 + (f.i % 4);
    const n = min(room, [1, 3, 5][f.kind] * (f.gold ? 2 : 1));
    room -= n;
    p.bag += n;
    p.tally += n;
    const flag = 1 << (3 * p.id + f.kind),
      discovery = !(s.catalog & flag);
    s.catalog |= flag;
    if (f.kind === 2) {
      p.rare++;
      p.trophy = true;
    }
    if (p.bag === capacity(s)) p.hauls++;
    hit(f, n, discovery);
  }
}
