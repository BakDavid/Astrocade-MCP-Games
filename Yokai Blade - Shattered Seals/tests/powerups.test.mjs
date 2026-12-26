import assert from 'node:assert/strict';
import { createWorld, makeRng, spawnPowerup, updatePowerups, movePlayer, playerDamageMultiplier, respawnPlayer, step } from '../src/sim.js';

const cfg = {
  player: { speed: 100, maxHp: 100, hpRegen: 0, regenDelay: 0, dashSpeed: 200 },
  powerups: { spawnEvery: 24, lifetime: 10, duration: 12, speedMultiplier: 1.55, damageMultiplier: 1.8, regenPerSecond: 16, instantHeal: 12 },
};
const quiet = (world) => { world.spawnTimer = 1e9; world.pickupTimer = 1e9; world.powerupTimer = 1e9; world.rivalTimer = 1e9; world.propTimer = 1e9; world.pinataTimer = 1e9; };

// Spawns are distinct, announced, and capped to keep the arena tidy.
{
  const world = createWorld(cfg, makeRng(4), { scatter: false });
  const first = spawnPowerup(world, 'speed');
  assert.equal(first.type, 'speed');
  assert.ok(Math.hypot(first.x, first.y) >= 220 && Math.hypot(first.x, first.y) <= 280);
  assert.equal(world.events.at(-1).type, 'powerupspawn');
  for (let i = 0; i < 3; i++) assert.ok(spawnPowerup(world, 'regen'));
  assert.equal(spawnPowerup(world, 'damage'), null);
}

// Picking up speed grants the configured timer and boosts both walking and dashes.
{
  const world = createWorld(cfg, makeRng(7), { scatter: false }); quiet(world);
  world.powerups.push({ id: 1, type: 'speed', x: 0, y: 0, r: 28, age: 0, life: 10 });
  updatePowerups(world, 0.1);
  assert.equal(world.player.buffs.speed, 12);
  assert.ok(world.events.some((event) => event.type === 'powerup' && event.powerup === 'speed'));
  movePlayer(world, { x: 1, y: 0 }, 0.1);
  assert.equal(world.player.x, 15.5);
  world.player.dashT = 0.2; world.player.dashX = 1; world.player.dashY = 0;
  movePlayer(world, { x: 0, y: 0 }, 0.1);
  assert.equal(world.player.x, 46.5);
}

// Damage buff affects player blade damage; regeneration gives a pickup heal and timed healing.
{
  const world = createWorld(cfg, makeRng(9), { scatter: false }); quiet(world);
  world.powerups.push({ id: 2, type: 'damage', x: 0, y: 0, r: 28, age: 0, life: 10 });
  updatePowerups(world, 0.1);
  assert.equal(playerDamageMultiplier(world), 1.8);
  world.powerups.push({ id: 3, type: 'regen', x: 0, y: 0, r: 28, age: 0, life: 10 });
  world.player.hp = 50;
  updatePowerups(world, 0.1);
  assert.equal(world.player.hp, 62);
  // Only the regeneration buff heals while the player is otherwise idle.
  world.player.buffs.damage = 0;
  world.player.buffs.regen = 1;
  const before = world.player.hp;
  quiet(world);
  step(world, { x: 0, y: 0 }, 0.1);
  assert.ok(Math.abs(world.player.hp - (before + 1.6)) < 1e-8);
}

// Buffs expire cleanly and are cleared when the warrior respawns.
{
  const world = createWorld(cfg, makeRng(11), { scatter: false }); quiet(world);
  world.player.buffs = { speed: 0.1, damage: 0.2, regen: 0.3 };
  updatePowerups(world, 0.3);
  assert.deepEqual(world.player.buffs, { speed: 0, damage: 0, regen: 0 });
  world.player.buffs = { speed: 4, damage: 5, regen: 6 };
  respawnPlayer(world);
  assert.deepEqual(world.player.buffs, { speed: 0, damage: 0, regen: 0 });
}

// Expired ground pickups disappear without being collected.
{
  const world = createWorld(cfg, makeRng(13), { scatter: false }); quiet(world);
  world.powerups.push({ id: 4, type: 'speed', x: 800, y: 800, r: 28, age: 0, life: 0.2 });
  updatePowerups(world, 0.2);
  assert.equal(world.powerups.length, 0);
  assert.equal(world.player.buffs.speed, 0);
}

console.log('powerup tests passed');
