// Pure blade-ring system shared by the player and blade-spinning enemies.
// A ring is a set of curved blades fanned out radially around an owner. Each blade
// is a "slot" with a stable id and an angular offset that eases toward even spacing,
// so the ring stays symmetric when blades are gained or broken.

export const HIT_COOLDOWN = 0.22;     // per blade, per enemy body
export const FLASH_TIME = 0.12;
export const REDISTRIBUTE_RATE = 12;
export const BLADE_THICK = 8;
const TAU = Math.PI * 2;

export const wrap = (a) => ((a % TAU) + TAU) % TAU;
const angDiff = (from, to) => { let d = wrap(to - from); if (d > Math.PI) d -= TAU; return d; };
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function easeOutBack(t) { const c = 1.7; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; }

/**
 * Blade rarities. Rarer blades come several to a bubble, hit harder and survive
 * more clashes (durability) before shattering.
 */
export const TIERS = [
  { name: 'common', amount: 1, damage: 1, dur: 1, size: 1 },
  { name: 'rare', amount: 3, damage: 1.7, dur: 2, size: 1.08 },
  { name: 'epic', amount: 5, damage: 2.6, dur: 3, size: 1.16 },
  { name: 'legendary', amount: 8, damage: 4, dur: 5, size: 1.25 },
  { name: 'mythic', amount: 3, damage: 7, dur: 10, size: 1.38 }, // only from crates, piñatas and bosses
];

export function createRing({ count = 0, orbit = 80, spin = 3, length = 50, damage = 10, angle = 0 } = {}) {
  const ring = { count, orbit, spin, length, damage, angle, slots: [], nextSlotId: 1 };
  for (let i = 0; i < count; i++) ring.slots.push({ id: ring.nextSlotId++, off: (i * TAU) / count, pop: 1, tier: 0, dur: 1 });
  return ring;
}

/** Radius actually used: the ring widens a little as it fills up so blades never overlap. */
export function ringRadius(ring) {
  const minForSpacing = ring.count > 1 ? (ring.count * (BLADE_THICK * 3.2)) / TAU : 0;
  return Math.max(ring.orbit + Math.min(80, Math.max(0, ring.count - 6) * 4), minForSpacing);
}

/** Make the slot list match ring.count. New blades go into the widest gap. */
export function ensureSlots(ring) {
  const s = ring.slots;
  while (s.length > ring.count) s.pop();
  while (s.length < ring.count) {
    if (!s.length) { s.push({ id: ring.nextSlotId++, off: 0, pop: 0, tier: 0, dur: 1 }); continue; }
    const sorted = [...s].sort((a, b) => wrap(a.off) - wrap(b.off));
    let best = 0, bestGap = -1;
    for (let i = 0; i < sorted.length; i++) {
      const a = wrap(sorted[i].off), b = wrap(sorted[(i + 1) % sorted.length].off);
      const gap = i === sorted.length - 1 ? b + TAU - a : b - a;
      if (gap > bestGap) { bestGap = gap; best = a + gap / 2; }
    }
    s.push({ id: ring.nextSlotId++, off: wrap(best), pop: 0, tier: 0, dur: 1 });
  }
  return s;
}

/** Add n blades of a tier (they slot into the widest gaps). Returns how many were added. */
export function addBlades(ring, n = 1, tier = 0, max = Infinity) {
  const add = Math.max(0, Math.min(n, max - ring.count));
  for (let i = 0; i < add; i++) {
    ring.count++;
    ensureSlots(ring);
    const sl = ring.slots[ring.slots.length - 1];
    sl.tier = tier; sl.dur = TIERS[tier].dur;
  }
  return add;
}

/** Damage dealt by one slot. */
export function slotDamage(ring, slot) { return ring.damage * TIERS[slot.tier || 0].damage; }

/** Keep only the best `keep` blades (highest tier first); returns the tiers removed. */
export function trimToBest(ring, keep) {
  const order = [...ring.slots].sort((a, b) => (b.tier || 0) - (a.tier || 0));
  const removed = order.slice(keep);
  for (const sl of removed) removeSlot(ring, sl.id);
  return removed.map((sl) => sl.tier || 0);
}

export function removeSlot(ring, id) {
  const i = ring.slots.findIndex((s) => s.id === id);
  if (i < 0) return false;
  ring.slots.splice(i, 1);
  ring.count = ring.slots.length;
  return true;
}

/** Even-spacing targets that keep the current order and best match current offsets. */
export function slotTargets(ring) {
  const s = ensureSlots(ring);
  const n = s.length;
  const t = new Map();
  if (!n) return t;
  const base = s[0].off;
  const order = [...s].sort((a, b) => wrap(a.off - base) - wrap(b.off - base));
  let mean = 0;
  order.forEach((sl, i) => { mean += angDiff((i * TAU) / n, sl.off - base); });
  mean /= n;
  order.forEach((sl, i) => t.set(sl.id, base + mean + (i * TAU) / n));
  return t;
}

export function updateRing(ring, dt) {
  ring.angle = wrap(ring.angle + ring.spin * dt);
  const targets = slotTargets(ring);
  const k = 1 - Math.exp(-REDISTRIBUTE_RATE * dt);
  for (const sl of ring.slots) {
    sl.off = wrap(sl.off + angDiff(sl.off, targets.get(sl.id)) * k);
    sl.pop = Math.min(1, sl.pop + dt * 4);
  }
}

/** Centre of each blade on the ring, with its outward angle. */
export function ringPositions(owner, ring) {
  const R = ringRadius(ring);
  return ensureSlots(ring).map((sl) => {
    const a = ring.angle + sl.off;
    const r = R * (0.4 + 0.6 * easeOutBack(sl.pop));
    return { id: sl.id, x: owner.x + Math.cos(a) * r, y: owner.y + Math.sin(a) * r, a, pop: sl.pop, tier: sl.tier || 0, slot: sl };
  });
}

/** Hitbox per blade: a capsule pointing radially outward, sized to the visible metal. */
export function ringHitbox(owner, ring) {
  const half = ring.length * 0.45;
  return ringPositions(owner, ring).map((b) => {
    const ux = Math.cos(b.a), uy = Math.sin(b.a);
    const h = half * Math.min(1, b.pop + 0.2);
    return { ...b, ax: b.x - ux * h, ay: b.y - uy * h, bx: b.x + ux * h, by: b.y + uy * h, thick: BLADE_THICK };
  });
}

/** Outer reach of a ring from its owner's centre. */
export function ringReach(ring) { return ring.count ? ringRadius(ring) + ring.length * 0.45 + BLADE_THICK : 0; }

export function segClosest(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  const x = ax + dx * t, y = ay + dy * t;
  return { x, y, d: Math.hypot(x - px, y - py) };
}
export function segDist(px, py, ax, ay, bx, by) { return segClosest(px, py, ax, ay, bx, by).d; }

function cross(ax, ay, bx, by, cx, cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }

/** Minimum distance between two segments (0 if they cross). */
export function segSegDist(s, t) {
  const d1 = cross(s.ax, s.ay, s.bx, s.by, t.ax, t.ay), d2 = cross(s.ax, s.ay, s.bx, s.by, t.bx, t.by);
  const d3 = cross(t.ax, t.ay, t.bx, t.by, s.ax, s.ay), d4 = cross(t.ax, t.ay, t.bx, t.by, s.bx, s.by);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
  return Math.min(
    segDist(t.ax, t.ay, s.ax, s.ay, s.bx, s.by), segDist(t.bx, t.by, s.ax, s.ay, s.bx, s.by),
    segDist(s.ax, s.ay, t.ax, t.ay, t.bx, t.by), segDist(s.bx, s.by, t.ax, t.ay, t.bx, t.by));
}
