import assert from 'node:assert/strict';
import { createWorld, step, makeRng, spawnBoss, dropBlades, updateBossSpawns, advanceArea, addProp, resolvePropHits } from '../src/sim.js';

const bare = (cfg = {}) => { const w = createWorld(cfg, makeRng(4), { scatter: false }); w.spawnTimer = 1e9; w.pickupTimer = 1e9; w.rivalTimer = 1e9; w.bossTimer = 1e9; return w; };

// dash: fast burst, invulnerable, then cooldown
{
  const w = bare({ player: { speed: 100, dashSpeed: 1000, dashTime: 0.2, dashCooldown: 1 } });
  step(w, { x: 1, y: 0, dash: true }, 0.1);
  assert.ok(w.player.x > 90, 'dash moves far');
  assert.ok(w.player.invuln > 0);
  assert.ok(w.events.some((e) => e.type === 'dash'));
  step(w, { x: 0, y: 0 }, 0.1); step(w, { x: 0, y: 0 }, 0.1);
  const x = w.player.x;
  step(w, { x: 1, y: 0, dash: true }, 0.1); // on cooldown → normal speed
  assert.ok(w.player.x - x < 11);
  // dash with no input uses the last move direction
  const v = bare({ player: { dashSpeed: 1000, dashTime: 0.1 } });
  step(v, { x: 0, y: -1 }, 0.01);
  const y0 = v.player.y;
  step(v, { x: 0, y: 0, dash: true }, 0.1);
  assert.ok(v.player.y < y0 - 50);
}

// boss spawns after its timer, charges, regrows blades and drops a hoard
{
  const w = createWorld({ boss: { time: 1, chargeEvery: 0.5, regen: 0.2 }, player: { maxHp: 1e9 }, blades: { count: 0 } }, makeRng(2), { scatter: false });
  w.spawnTimer = 1e9; w.rivalTimer = 1e9;
  for (let i = 0; i < 12; i++) step(w, { x: 0, y: 0 }, 0.1);
  const boss = w.enemies.find((e) => e.type === 'boss');
  assert.ok(boss, 'boss spawned');
  const phases = new Set();
  boss.ring.count = 2; boss.ring.slots.length = 2;
  for (let i = 0; i < 40; i++) { step(w, { x: 0, y: 0 }, 0.05); phases.add(boss.phase); }
  assert.ok(phases.has('wind') && phases.has('charge'));
  assert.ok(boss.ring.count > 2, 'boss regrew blades');
  // only one boss at a time
  for (let i = 0; i < 20; i++) step(w, { x: 0, y: 0 }, 0.1);
  assert.equal(w.enemies.filter((e) => e.type === 'boss').length, 1);
}
{
  const w = bare({ boss: { awakenAfter: 45 }, blades: { count: 1, orbitRadius: 100, spinSpeed: 0, damage: 1e5 } });
  const normal = spawnBoss(w);
  normal.x = 100 + normal.r * 0.5; normal.y = 0; normal.ring.count = 0; normal.ring.slots.length = 0;
  const normalHp = normal.maxHp;
  dropBlades(w, normal);
  assert.equal(w.bossesDefeated, 0, 'the first form does not complete the region');
  assert.equal(w.bossStage, 1);
  assert.equal(w.bossTimer, 45);
  assert.ok(w.events.some((e) => e.type === 'bossdead' && !e.final));
  assert.ok(w.pickups.length >= 4, 'first defeat gives a small reward');

  w.enemies = []; w.events.length = 0; w.bossTimer = 10.01; w.bossTimerMax = 45;
  updateBossSpawns(w, 0.02, { hw: 400, hh: 680 });
  assert.ok(w.events.some((e) => e.type === 'bosswarn' && e.awakened), 'awakening gets a warning event');
  w.events.length = 0; w.bossTimer = 0;
  updateBossSpawns(w, 0.01, { hw: 400, hh: 680 });
  const awakened = w.enemies.find((e) => e.type === 'boss');
  assert.ok(awakened?.awakened, 'same warlord returns in awakened form');
  assert.ok(w.events.some((e) => e.type === 'bossspawn' && e.awakened), 'awakening is marked on its spawn event');
  assert.ok(awakened.maxHp > normalHp && awakened.ring.count > normal.ring.count);
  awakened.ring.count = 0; awakened.ring.slots.length = 0;
  dropBlades(w, awakened);
  assert.equal(w.bossStage, 0);
  assert.equal(w.bossesDefeated, 1);
  assert.equal(w.bossLevel, 1);
  assert.ok(w.events.some((e) => e.type === 'bossdead' && e.final && e.awakened));
  assert.ok(w.hoard >= w.cfg.boss.drop);
  w.enemies.push({ id: 5, type: 'slime', x: 0, y: 0, r: 1, hp: 1, maxHp: 1, ring: { count: 0, slots: [] } });
  advanceArea(w);
  assert.equal(w.area, 1);
  assert.equal(w.enemies.length, 0);
  assert.ok(w.pickups.some((k) => k.tier === 4));
  assert.ok(w.pickups.length >= w.cfg.boss.drop);
  assert.ok(w.events.some((e) => e.type === 'areastart'));
}

// boss blades are reinforced and it whirls + summons minions
{
  const w = bare({ boss: { chargeEvery: 0.2 } });
  const b = spawnBoss(w);
  assert.ok(b.ring.slots.every((sl) => sl.dur >= 1.7));
  b.phaseT = 0; let whirl = false;
  for (let i = 0; i < 80 && !whirl; i++) { step(w, { x: 0, y: 0 }, 0.05); whirl = b.phase === 'whirl'; }
  assert.ok(whirl);
  assert.ok(w.enemies.filter((e) => e.type !== 'boss').length >= 3);
}

// crates and piñatas break into loot; piñatas always hold a mythic bubble
{
  const w = bare({ blades: { count: 1, orbitRadius: 100, spinSpeed: 0, damage: 1000 } });
  addProp(w, 'pinata', 100, 40);
  w.player.ring.slots[0].pop = 1;
  resolvePropHits(w);
  assert.equal(w.props.length, 0);
  assert.ok(w.pickups.some((k) => k.tier === 4 && k.amount === 3));
  const v = bare({ blades: { count: 1, orbitRadius: 100, spinSpeed: 0, damage: 1000 } });
  addProp(v, 'crate', 100, 30);
  resolvePropHits(v);
  assert.ok(v.pickups.length >= 4);
}
console.log('dash+boss tests passed');

// each biome brings its own boss with its own name and modifiers
{
  const { BIOMES } = await import('../src/biomes.js');
  const names = new Set();
  for (let area = 0; area < BIOMES.length; area++) {
    const w = createWorld({}, makeRng(1), { scatter: false });
    w.area = area;
    const b = spawnBoss(w);
    names.add(b.name);
    assert.equal(b.pal, BIOMES[area].boss.pal);
    assert.equal(b.ring.count, w.cfg.boss.blades + BIOMES[area].boss.mods.blades);
    for (const t of ['slime', 'bat', 'brute']) assert.ok(BIOMES[area].enemies[t].img);
  }
  assert.equal(names.size, BIOMES.length);
  console.log('biome boss tests passed');
}
