import assert from 'node:assert/strict';
import { createCutscene, updateCutscene, ADVANCE_AT, END_AT } from '../src/cutscene.js';

const cs = createCutscene(10, 20, 1, 'boss_frost_shogun', 1);
assert.equal(cs.img, 'boss_frost_shogun');
assert.equal(cs.seals, 1);
assert.deepEqual(updateCutscene(cs, 0.5), ['slash0']);
const middle = updateCutscene(cs, 2.7);
for (const cue of ['slash1', 'slash2', 'slash3', 'slash4', 'explode', 'advance']) assert.ok(middle.includes(cue));
assert.ok(cs.t >= ADVANCE_AT && cs.t < END_AT);
assert.deepEqual(updateCutscene(cs, END_AT - cs.t + 0.1), ['end']);
assert.deepEqual(updateCutscene(cs, 0.1), []);
console.log('cutscene tests passed');
