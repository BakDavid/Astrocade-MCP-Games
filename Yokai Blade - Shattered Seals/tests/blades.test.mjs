import assert from 'node:assert/strict';
import { createRing, updateRing, ringPositions, addBlades, removeSlot, segSegDist, ringRadius } from '../src/blades.js';

const TAU = Math.PI * 2;
const owner = { x: 0, y: 0 };
const gaps = (ring) => {
  const a = ringPositions(owner, ring).map((b) => ((b.a % TAU) + TAU) % TAU).sort((x, y) => x - y);
  return a.map((v, i) => (i === a.length - 1 ? a[0] + TAU - v : a[i + 1] - v));
};
const settle = (ring) => { for (let i = 0; i < 150; i++) updateRing(ring, 1 / 60); };

// gaining and breaking blades always settles back into a symmetric circle
for (let n = 1; n <= 12; n++) {
  const r = createRing({ count: 3, orbit: 80, spin: 3 });
  while (r.count < n) addBlades(r, 1);
  while (r.count > n) removeSlot(r, r.slots[Math.floor(r.slots.length / 2)].id);
  settle(r);
  for (const g of gaps(r)) assert.ok(Math.abs(g - TAU / n) < 1e-3, `n=${n}`);
  for (const b of ringPositions(owner, r)) assert.ok(Math.abs(Math.hypot(b.x, b.y) - ringRadius(r)) < 1e-6);
}

// removing a specific blade keeps the others
{
  const r = createRing({ count: 4 });
  const id = r.slots[1].id;
  assert.ok(removeSlot(r, id));
  assert.equal(r.count, 3);
  assert.ok(!r.slots.some((s) => s.id === id));
}

// segment distance
assert.equal(segSegDist({ ax: -1, ay: 0, bx: 1, by: 0 }, { ax: 0, ay: -1, bx: 0, by: 1 }), 0);
assert.ok(Math.abs(segSegDist({ ax: 0, ay: 0, bx: 1, by: 0 }, { ax: 0, ay: 3, bx: 1, by: 3 }) - 3) < 1e-9);
console.log('blade tests passed');
