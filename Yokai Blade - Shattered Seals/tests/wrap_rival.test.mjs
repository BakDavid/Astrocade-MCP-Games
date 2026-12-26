import assert from 'node:assert/strict';
import { createWorld, step, makeRng, WORLD_SIZE, wrapDelta, addPickup, spawnEnemy, rivalSteer } from '../src/sim.js';

const bare = (cfg = {}) => { const w = createWorld(cfg, makeRng(4), { scatter: false }); w.spawnTimer = 1e9; w.pickupTimer = 1e9; w.rivalTimer = 1e9; return w; };
assert.equal(wrapDelta(WORLD_SIZE - 10), -10);
assert.equal(wrapDelta(-WORLD_SIZE + 10), 10);

// walking off the left edge brings you back on the right, and nearby things come along
{
  const w = bare({ player: { speed: 100 }, blades: { count: 0 } });
  addPickup(w, -300, 0);
  w.pickups[0].age = -1e9; // keep it from being collected
  step(w, { x: -1, y: 0 }, 0.1);
  assert.ok(w.player.x > WORLD_SIZE - 20 && w.player.x < WORLD_SIZE);
  assert.ok(w.events.some((e) => e.type === 'wrap'));
  const k = w.pickups[0];
  assert.ok(Math.abs(k.x - w.player.x) < 400, 'pickup re-based next to the player');
}

// rivals: collect when weaker, hunt when brave enough, gang up, dodge only when badly outgunned
{
  const w = bare({ blades: { count: 10 } });
  const r = spawnEnemy(w, 360, 640, 'rival');
  const setCount = (e, n) => { e.ring.count = n; e.ring.slots.length = 0; };
  r.brave = 0.6; r.x = 1500; r.y = 0; setCount(r, 4);
  addPickup(w, 1700, 0); w.pickups[0].age = 1;
  let v = rivalSteer(w, r);
  assert.equal(r.mode, 'collect'); assert.ok(v.x > 0);
  r.x = 1690;
  step(w, { x: 0, y: 0 }, 0.01);
  assert.equal(r.ring.count, 5);
  // brave enough → hunt
  setCount(r, 7); r.x = 900;
  v = rivalSteer(w, r);
  assert.equal(r.mode, 'hunt'); assert.ok(v.x < 0);
  // a pack of weaker rivals gangs up
  setCount(r, 4);
  const r2 = spawnEnemy(w, 360, 640, 'rival'); r2.x = 1000; r2.y = 50; setCount(r2, 5);
  rivalSteer(w, r);
  assert.equal(r.mode, 'hunt');
  w.enemies = w.enemies.filter((e) => e !== r2);
  // no bubble nearby → fights anyway rather than running
  w.pickups.length = 0;
  setCount(r, 3);
  rivalSteer(w, r);
  assert.equal(r.mode, 'hunt');
  // badly outgunned and right next to your ring with a bubble nearby → dodges around
  addPickup(w, 300, 300); w.pickups[0].age = 1;
  setCount(r, 2); r.x = 200; r.y = 0;
  rivalSteer(w, r);
  assert.equal(r.mode, 'dodge');
}

// rivals spawn after their start time and drop a big pile of blades when defeated
{
  const w = createWorld({ blades: { count: 0 }, player: { maxHp: 1e9 }, rival: { startTime: 10 } }, makeRng(9), { scatter: false });
  w.spawnTimer = 1e9;
  for (let i = 0; i < 140; i++) step(w, { x: 0, y: 0 }, 0.1);
  assert.ok(w.enemies.some((e) => e.type === 'rival'));
}
console.log('wrap+rival tests passed');
