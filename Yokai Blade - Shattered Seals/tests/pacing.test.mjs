import assert from 'node:assert/strict';
import { createWorld, step, makeRng, bossCountdown, pickupTargets } from '../src/sim.js';
import { difficulty } from '../src/difficulty.js';

// the swarm cap stays bounded even late in a run
const sc = { interval: 1.6, maxEnemies: 26 };
assert.ok(difficulty(3600, sc).maxEnemies <= 62);
assert.ok(difficulty(3600, sc).interval >= 0.55);

// bubbles stay plentiful near the player and grow with the tier
{
  const w = createWorld({ blades: { count: 0 }, player: { maxHp: 1e9 } }, makeRng(3), { scatter: false });
  w.spawnTimer = 1e9; w.rivalTimer = 1e9; w.bossTimer = 1e9;
  for (let i = 0; i < 100; i++) step(w, { x: 0, y: 0 }, 0.1);
  const near = w.pickups.filter((k) => Math.hypot(k.x - w.player.x, k.y - w.player.y) < 1100).length;
  assert.ok(near >= pickupTargets(w).local, `near=${near}`);
  w.tier = 4;
  assert.ok(pickupTargets(w).local > w.cfg.pickups.local);
}

// boss countdown: warns 10s ahead, then the bar is replaced by the boss
{
  const w = createWorld({ boss: { time: 15 }, blades: { count: 0 }, player: { maxHp: 1e9 } }, makeRng(3), { scatter: false });
  w.spawnTimer = 1e9; w.rivalTimer = 1e9;
  let warned = false;
  for (let i = 0; i < 60; i++) { step(w, { x: 0, y: 0 }, 0.1); if (w.events.some((e) => e.type === 'bosswarn')) warned = true; }
  const cd = bossCountdown(w);
  assert.ok(warned && cd.warning && cd.frac > 0.3 && cd.frac < 0.7);
  for (let i = 0; i < 100; i++) step(w, { x: 0, y: 0 }, 0.1);
  assert.equal(bossCountdown(w), null);
}
console.log('pacing tests passed');
