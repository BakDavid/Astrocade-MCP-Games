import assert from 'node:assert/strict';
import { createWorld, makeRng, advanceArea, respawnPlayer, step } from '../src/sim.js';

// Each biome gets a gentler local difficulty clock while the HUD's lifetime clock keeps running.
{
  const world = createWorld({ boss: { time: 1e6 }, spawn: { interval: 1e9 } }, makeRng(21), { scatter: false });
  world.time = 245;
  world.regionTime = 119.9;
  world.tier = 0;
  world.spawnTimer = 1e9; world.rivalTimer = 1e9; world.powerupTimer = 1e9;
  step(world, { x: 0, y: 0 }, 0.1);
  assert.equal(world.tier, 1, 'local tier advances at the biome threshold');
  const totalTime = world.time;
  advanceArea(world);
  assert.equal(world.area, 1);
  assert.equal(world.time, totalTime, 'lifetime timer is preserved across regions');
  assert.equal(world.regionTime, 0, 'new region gets a fresh difficulty ramp');
  assert.equal(world.tier, 0);
  world.spawnTimer = 1e9; world.rivalTimer = 1e9; world.powerupTimer = 1e9;
  step(world, { x: 0, y: 0 }, 0.1);
  assert.equal(world.tier, 0, 'a later biome does not inherit the prior region’s high tier');
}

// Death keeps the current ice-region/boss stage, retains most blades, and returns near dropped loot.
{
  const world = createWorld({ blades: { count: 12 } }, makeRng(22), { scatter: false });
  world.area = 1; world.bossStage = 1; world.bossTimer = 24;
  const deathSpot = { x: world.player.x, y: world.player.y };
  respawnPlayer(world);
  assert.equal(world.area, 1, 'death does not send the player back to the first biome');
  assert.equal(world.bossStage, 1, 'the awakened boss stage is preserved');
  assert.equal(world.bossTimer, 24, 'boss progress is preserved');
  assert.equal(world.player.ring.count, 8, 'the player keeps most blades on respawn');
  assert.equal(world.player.peaceT, world.cfg.player.respawnPeace);
  assert.ok(Math.hypot(world.player.x - deathSpot.x, world.player.y - deathSpot.y) <= 420);
  assert.equal(world.pickups.length, 4, 'lost blades drop near the point of defeat');
}

console.log('progression recovery tests passed');
