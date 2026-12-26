import assert from 'node:assert/strict';
import { decorChunk, DECOR_CHUNK, DECOR_CHUNKS } from '../src/sim.js';
assert.deepEqual(decorChunk(3, -7), decorChunk(3, -7)); // deterministic
assert.notDeepEqual(decorChunk(3, 2), decorChunk(4, 2));
for (const d of decorChunk(5, 5)) assert.ok(d.x >= 5 * DECOR_CHUNK && d.x < 6 * DECOR_CHUNK);
// the field repeats: chunk n and chunk n + DECOR_CHUNKS hold the same layout, shifted by one world
const a = decorChunk(1, 2), b = decorChunk(1 + DECOR_CHUNKS, 2 - DECOR_CHUNKS);
assert.equal(a.length, b.length);
a.forEach((d, i) => { assert.ok(Math.abs(b[i].x - d.x - DECOR_CHUNKS * DECOR_CHUNK) < 1e-6); assert.equal(b[i].kind, d.kind); });
console.log('decor tests passed');
