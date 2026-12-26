import assert from 'node:assert/strict';
import { createWorld, step, spawnEnemy, makeRng, movePlayer, formatTime, updatePickups, addPickup, dropBlades, despawnFar } from '../src/sim.js';
import { createRing } from '../src/blades.js';

const still = { x: 0, y: 0 };
const bare = (cfg = {}) => { const w = createWorld(cfg, makeRng(3), { scatter: false }); w.spawnTimer = 1e9; w.pickupTimer = 1e9; return w; };
const enemy = (o) => ({ id: 50, type: 'slime', x: 0, y: 0, r: 24, hp: 20, maxHp: 20, speed: 0, damage: 10, knockback: 0, flash: 0, kx: 0, ky: 0, lastHit: {}, ring: createRing({ count: 0 }), ...o });

// no hard boundary; diagonal normalised; far things despawn
{
  const w = bare({ player: { speed: 100 } });
  for (let i = 0; i < 100; i++) movePlayer(w, { x: 1, y: 0 }, 1);
  assert.equal(w.player.x, 10000);
  w.enemies.push(enemy({ x: 10000, y: 0 }), enemy({ x: 13000, y: 30 }), enemy({ type: 'rival', x: 13000, y: 0 }));
  despawnFar(w);
  assert.equal(w.enemies.length, 2); // far regular enemy recycled, rival kept
  const v = bare({ player: { speed: 100 } });
  movePlayer(v, { x: 1, y: 1 }, 1);
  assert.ok(Math.abs(Math.hypot(v.player.x, v.player.y) - 100) < 1e-9);
}

// enemies spawn outside the view, armed with their own blade ring, and chase
{
  const w = bare({ blades: { count: 0 } });
  const e = spawnEnemy(w, 360, 640, 'brute');
  assert.ok(Math.abs(e.x) > 360 || Math.abs(e.y) > 640);
  assert.equal(e.ring.count, w.cfg.brute.blades);
  const d0 = Math.hypot(e.x, e.y);
  for (let i = 0; i < 10; i++) step(w, still, 0.05);
  assert.ok(Math.hypot(e.x, e.y) < d0);
}

// player blade hits an unarmed enemy body, per-blade cooldown, then kills it and it drops blades
{
  const w = bare({ blades: { count: 1, orbitRadius: 100, spinSpeed: 0, damage: 10 } });
  const e = enemy({ x: 100, y: 0 });
  w.enemies.push(e);
  step(w, still, 0.01);
  assert.equal(e.hp, 10);
  step(w, still, 0.01);
  assert.equal(e.hp, 10);
  for (let i = 0; i < 30; i++) step(w, still, 0.01);
  assert.equal(w.enemies.length, 0);
  assert.equal(w.kills, 1);
  assert.equal(w.pickups.length, w.cfg.pickups.bonusDrop);
}

// blade vs blade: both break
{
  const w = bare({ blades: { count: 1, orbitRadius: 80, spinSpeed: 0 } });
  // enemy at (160,0) with one blade pointing back at the player (angle PI) → overlaps player's blade at (80,0)
  const e = enemy({ x: 170, y: 0, r: 20, ring: createRing({ count: 1, orbit: 60, spin: 0, length: 46, angle: Math.PI }) });
  w.enemies.push(e);
  step(w, still, 0.001);
  assert.equal(w.player.ring.count, 0);
  assert.equal(e.ring.count, 0);
  assert.ok(w.events.some((ev) => ev.type === 'clash'));
  assert.equal(w.broken, 1);
}

// enemy blade on the warrior's body hurts; i-frames; at 0 HP you respawn instead of game over
{
  const w = bare({ blades: { count: 10 }, player: { maxHp: 20, iframes: 0.5, respawnKeep: 0.5, respawnMin: 3 } });
  w.player.ring.count = 0; w.player.ring.slots.length = 0; // no blades in the way for this test
  const e = enemy({ x: 75, y: 0, r: 20, ring: createRing({ count: 1, orbit: 50, spin: 0, length: 46, damage: 10, angle: Math.PI }) });
  w.enemies.push(e);
  step(w, still, 0.01);
  assert.equal(w.player.hp, 10);
  e.x = 75; e.kx = 0;
  step(w, still, 0.01);
  assert.equal(w.player.hp, 10);
  // give 10 blades, then die: keep half, drop the rest as bubbles, full HP, invulnerable
  for (let i = 0; i < 10; i++) w.player.ring.count++;
  w.player.ring.count = 10; w.player.ring.slots.length = 0;
  w.player.invuln = 0; e.x = 300; e.kx = 0;
  w.player.hp = 5;
  const before = w.pickups.length;
  w.enemies[0].x = 30; w.enemies[0].y = 0;
  step(w, still, 0.01);
  assert.equal(w.over, false);
  assert.equal(w.deaths, 1);
  assert.equal(w.player.hp, w.player.maxHp);
  assert.equal(w.player.ring.count, 5);
  assert.equal(w.pickups.length - before, 5);
  assert.ok(w.player.invuln > 2);
  assert.ok(w.events.some((ev) => ev.type === 'respawn'));
}

// Respawn creates a four-second calm bubble: enemies neither pursue nor deal contact damage.
{
  const w = bare({ blades: { count: 0 }, player: { maxHp: 100, iframes: 0.05, respawnInvuln: 0.05, respawnPeace: 4 } });
  const e = enemy({ x: 0, y: 0, speed: 120, r: 24, ring: createRing({ count: 0 }) });
  w.enemies.push(e); w.player.hp = 5;
  step(w, still, 0.01); // lethal touch → safe respawn
  assert.equal(w.deaths, 1);
  assert.equal(w.player.peaceT, 4);
  e.x = w.player.x; e.y = w.player.y;
  const frozen = { x: e.x, y: e.y };
  for (let i = 0; i < 39; i++) step(w, still, 0.1);
  assert.ok(w.player.peaceT > 0);
  assert.equal(w.player.hp, w.player.maxHp);
  assert.equal(e.x, frozen.x); assert.equal(e.y, frozen.y); // they don't even chase
  step(w, still, 0.1); step(w, still, 0.1);
  assert.equal(w.player.peaceT, 0);
  assert.ok(w.player.hp < w.player.maxHp); // threat resumes after the grace period
}

// loose blades get picked up and join the ring
{
  const w = bare({ blades: { count: 2 } });
  addPickup(w, 60, 0); addPickup(w, 900, 0);
  w.pickups.forEach((k) => (k.age = 1));
  for (let i = 0; i < 30; i++) updatePickups(w, 0.03);
  assert.equal(w.player.ring.count, 3);
  assert.equal(w.pickups.length, 1);
  assert.equal(w.peakBlades, 3);
}

// default world scatters starting pickups
assert.ok(createWorld({}, makeRng(1)).pickups.length > 20);
assert.equal(formatTime(125.7), '2:05');
console.log('sim tests passed');
