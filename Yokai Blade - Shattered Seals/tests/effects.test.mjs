import assert from 'node:assert/strict';
import { createEffects, emitHit, emitKill, updateEffects, updateTrails, MAX_PARTICLES, TRAIL_TIME } from '../src/effects.js';
const fx = createEffects();
for (let i = 0; i < 200; i++) { emitHit(fx, { x: 0, y: 0, dirX: 1, dirY: 0, enemy: 'slime' }); emitKill(fx, { x: 0, y: 0, enemy: 'brute', r: 38 }); }
assert.ok(fx.parts.length <= MAX_PARTICLES);
assert.ok(fx.shake > 0 && fx.shake <= 14);
for (let i = 0; i < 60; i++) updateEffects(fx, 1 / 60);
assert.equal(fx.parts.length, 0); assert.equal(fx.rings.length, 0); assert.equal(fx.shake, 0);
// trails keep only recent history and drop removed blades
for (let i = 0; i < 30; i++) updateTrails(fx, [{ id: 1, x: i, y: 0 }, { id: 2, x: 0, y: i }], i / 60);
const tr = fx.trails.get(1);
assert.ok(tr[tr.length - 1].t - tr[0].t <= TRAIL_TIME + 1e-9);
updateTrails(fx, [{ id: 1, x: 0, y: 0 }], 1);
assert.ok(!fx.trails.has(2));
console.log('effects tests passed');
