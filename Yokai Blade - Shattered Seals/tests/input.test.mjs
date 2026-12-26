import assert from 'node:assert/strict';
import { joystickVector, JOY_RADIUS } from '../src/input.js';

const mag = (v) => Math.hypot(v.x, v.y);
assert.equal(mag(joystickVector(3, 0)), 0);                          // dead zone
assert.ok(mag(joystickVector(JOY_RADIUS * 0.15, 0)) > 0.5);           // small nudge already moves well
assert.ok(Math.abs(mag(joystickVector(0, -JOY_RADIUS * 0.45)) - 1) < 1e-9); // full speed at under half throw
assert.ok(Math.abs(mag(joystickVector(JOY_RADIUS, JOY_RADIUS)) - 1) < 1e-9); // never exceeds 1
const v = joystickVector(-40, 0);
assert.ok(v.x < 0 && v.y === 0);                                      // direction preserved
console.log('input tests passed');
