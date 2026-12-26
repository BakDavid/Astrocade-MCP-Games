import assert from 'node:assert/strict';
import { difficulty, enemyWeights, pickEnemyType } from '../src/difficulty.js';
import { createWorld, step, makeRng } from '../src/sim.js';

const sc = { interval: 1.2, maxEnemies: 40 };
const d0 = difficulty(10, sc), d1 = difficulty(130, sc), d3 = difficulty(400, sc);
assert.equal(d0.tier, 0); assert.equal(d1.tier, 1); assert.equal(d3.tier, 3);
assert.ok(d1.interval < d0.interval && d3.interval < d1.interval);
assert.ok(d1.hpMult > d0.hpMult && d1.speedMult > d0.speedMult);
assert.ok(d3.maxEnemies > d0.maxEnemies);
// stronger enemies only appear later
assert.equal(enemyWeights(5).bat, 0); assert.equal(enemyWeights(5).brute, 0);
assert.ok(enemyWeights(40).bat > 0); assert.equal(enemyWeights(40).brute, 0);
assert.ok(enemyWeights(250).brute > 0);
const rng = makeRng(9);
for (let i = 0; i < 100; i++) assert.equal(pickEnemyType(5, rng), 'slime');

// tier-up event fires and spawned enemies get scaled hp
{
  const w = createWorld({ blades: { count: 0 }, player: { maxHp: 1e9 } }, makeRng(2));
  let tierEvents = 0;
  for (let i = 0; i < 1300; i++) { step(w, { x: 0, y: 0 }, 0.1); if (w.events.some((e) => e.type === 'tierup')) tierEvents++; w.enemies.length = 0; }
  assert.equal(tierEvents, 1); // first measured ramp at 120s
  w.spawnTimer = 0; step(w, { x: 0, y: 0 }, 0.01);
  const e = w.enemies[0];
  assert.ok(e.maxHp > w.cfg[e.type].hp);
}
console.log('difficulty tests passed');
