import assert from 'node:assert/strict';
import { createWorld, step, makeRng, addPickup, updatePickups, resolveClashes, findSafeSpot, respawnPlayer } from '../src/sim.js';
import { createRing, TIERS, addBlades, slotDamage, trimToBest } from '../src/blades.js';

const bare = (cfg = {}) => { const w = createWorld(cfg, makeRng(5), { scatter: false }); w.spawnTimer = 1e9; w.pickupTimer = 1e9; w.rivalTimer = 1e9; w.bossTimer = 1e9; return w; };

// a rare bubble gives several stronger blades
{
  const w = bare({ blades: { count: 2 } });
  addPickup(w, 40, 0, 0, 0, 2); w.pickups[0].age = 1;
  for (let i = 0; i < 20; i++) updatePickups(w, 0.03);
  assert.equal(w.player.ring.count, 2 + TIERS[2].amount);
  const epic = w.player.ring.slots.filter((s) => s.tier === 2);
  assert.equal(epic.length, TIERS[2].amount);
  assert.ok(slotDamage(w.player.ring, epic[0]) > slotDamage(w.player.ring, w.player.ring.slots[0]));
}

// durability: a legendary blade survives several clashes, a common one does not
{
  const w = bare({ blades: { count: 0, orbitRadius: 80, spinSpeed: 0 } });
  addBlades(w.player.ring, 1, 3);
  w.player.ring.slots[0].pop = 1;
  const mk = () => ({ id: 9, type: 'slime', x: 170, y: 0, r: 20, hp: 99, maxHp: 99, speed: 0, damage: 1, knockback: 0, flash: 0, kx: 0, ky: 0, lastHit: {},
    ring: createRing({ count: 1, orbit: 60, spin: 0, length: 46, angle: Math.PI }) });
  for (let i = 0; i < 3; i++) {
    const e = mk(); w.enemies = [e];
    w.time += 1; resolveClashes(w);
    assert.equal(e.ring.count, 0, 'enemy common blade shatters');
  }
  assert.equal(w.player.ring.count, 1, 'legendary blade still standing');
  assert.equal(w.player.ring.slots[0].dur, TIERS[3].dur - 3);
}

// respawn keeps the best blades and lands nearby with enough room to recover
{
  const w = bare({ blades: { count: 0 }, player: { respawnKeep: 0.5, respawnMin: 1 } });
  const deathSpot = { x: w.player.x, y: w.player.y };
  addBlades(w.player.ring, 6, 0); addBlades(w.player.ring, 2, 3);
  // a crowd right where we stand, open ground elsewhere
  for (let i = 0; i < 30; i++) w.enemies.push({ id: 100 + i, type: 'slime', x: (i % 6) * 40, y: Math.floor(i / 6) * 40, r: 20, hp: 9, maxHp: 9, speed: 0, damage: 1, knockback: 1, flash: 0, kx: 0, ky: 0, lastHit: {}, ring: createRing({ count: 2 }) });
  respawnPlayer(w);
  assert.equal(w.player.ring.count, 4);
  assert.equal(w.player.ring.slots.filter((s) => s.tier === 3).length, 2, 'legendaries kept');
  const nearest = Math.min(...w.enemies.map((e) => Math.hypot(e.x - w.player.x, e.y - w.player.y)));
  const returnDistance = Math.hypot(w.player.x - deathSpot.x, w.player.y - deathSpot.y);
  assert.ok(nearest > 100, `peace window protects a nearby respawn spot (${nearest.toFixed(0)}px)`);
  assert.ok(returnDistance <= 420, `death loot remains close enough to recover (${returnDistance.toFixed(0)}px)`);
  assert.equal(w.player.peaceT, w.cfg.player.respawnPeace);
}
// trimToBest
{
  const r = createRing({ count: 0 });
  addBlades(r, 3, 0); addBlades(r, 1, 2);
  assert.deepEqual(trimToBest(r, 2).sort(), [0, 0]);
  assert.ok(r.slots.some((s) => s.tier === 2));
}
// stamina: dash spends it, it refills
{
  const w = bare({ player: { stamina: 100, dashCost: 40, staminaRegen: 50, staminaDelay: 0, dashCooldown: 0 } });
  step(w, { x: 1, y: 0, dash: true }, 0.01); assert.ok(w.player.stamina < 61);
  step(w, { x: 1, y: 0, dash: true }, 0.01);
  step(w, { x: 1, y: 0, dash: true }, 0.01); // not enough left
  assert.ok(w.player.stamina >= 0 && w.player.stamina < 40);
  for (let i = 0; i < 30; i++) step(w, { x: 0, y: 0 }, 0.1);
  assert.equal(w.player.stamina, 100);
}
console.log('rarity tests passed');

// health regenerates after a few seconds without damage
{
  const { createWorld: cw, regenHealth, makeRng: mr } = await import('../src/sim.js');
  const w = cw({ player: { maxHp: 100, hpRegen: 10, regenDelay: 3 } }, mr(1), { scatter: false });
  w.player.hp = 50; w.player.sinceHurt = 0;
  regenHealth(w, 2); assert.equal(w.player.hp, 50); // still waiting
  regenHealth(w, 2); assert.ok(w.player.hp > 50);
  for (let i = 0; i < 20; i++) regenHealth(w, 1);
  assert.equal(w.player.hp, 100);
  console.log('regen tests passed');
}
