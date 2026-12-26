// Pure simulation for Blade Arena — no DOM, no window, no lib. The field wraps around
// (a torus WORLD_SIZE wide): walk off the left edge and you come back on the right.
// Every step, all entities are re-based to lie within half a world of the warrior, so
// the rest of the code can use plain coordinate differences.
// The warrior and every enemy spin rings of curved blades. Blades that touch a body
// deal damage; blades that touch each other both shatter. Loose blades lying in the
// field (and dropped by defeated enemies) add to your ring.
import {
  createRing, updateRing, ringHitbox, ringPositions, ringReach, removeSlot, addBlades, slotDamage, trimToBest, TIERS,
  segClosest, segSegDist, ensureSlots, HIT_COOLDOWN, FLASH_TIME,
} from './blades.js';
import { difficulty, pickEnemyType } from './difficulty.js';
import { biomeFor } from './biomes.js';

export { ringPositions, ringHitbox, HIT_COOLDOWN, FLASH_TIME, TIERS };

export const ENEMY_TYPES = ['slime', 'bat', 'brute', 'rival', 'boss'];

/** Rival characters: each has its own look, blade colour and temperament. */
export const RIVAL_SKINS = [
  // brave = blade ratio (theirs / yours) at which they come for you on their own
  { skin: 'bandit', speedMul: 1, brave: 0.6, hpMul: 1, extraBlades: 0 },
  { skin: 'samurai', speedMul: 0.88, brave: 0.3, hpMul: 1.6, extraBlades: 1 }, // aggressive and tough
  { skin: 'kunoichi', speedMul: 1.22, brave: 0.85, hpMul: 0.8, extraBlades: 0 }, // fast, picks her moment
  { skin: 'robot', speedMul: 1, brave: 0.55, hpMul: 1.2, extraBlades: 2 },     // starts well armed
];
export const WORLD_SIZE = 3840; // multiple of the grass tile (640) and decor chunk (640)

export const mod = (v, m) => ((v % m) + m) % m;
/** Shortest signed difference on the wrapped axis. */
export const wrapDelta = (d, W = WORLD_SIZE) => d - W * Math.round(d / W);

export const DEFAULT_CONFIG = {
  player: { speed: 320, radius: 26, maxHp: 100, iframes: 0.6, pickupRadius: 90, maxBlades: 60,
    dashSpeed: 1100, dashTime: 0.18, dashCooldown: 0.25, stamina: 100, dashCost: 40, staminaRegen: 30, staminaDelay: 0.5,
    respawnInvuln: 2.5, respawnPeace: 6, respawnKeep: 0.7, respawnMin: 4, hpRegen: 5, regenDelay: 3 },
  blades: { count: 4, orbitRadius: 78, spinSpeed: 3.4, damage: 10, length: 56 },
  enemyBlades: { length: 46, damage: 10 },
  slime: { hp: 20, speed: 85, radius: 24, damage: 10, knockback: 1, blades: 2, bladeOrbit: 56, bladeSpin: 2.6 },
  bat: { hp: 8, speed: 165, radius: 18, damage: 6, knockback: 1.2, blades: 1, bladeOrbit: 44, bladeSpin: 5 },
  brute: { hp: 90, speed: 55, radius: 38, damage: 18, knockback: 0.3, blades: 5, bladeOrbit: 78, bladeSpin: 1.6 },
  rival: { hp: 40, speed: 255, radius: 26, damage: 8, knockback: 0.6, blades: 2, bladeOrbit: 70, bladeSpin: 3.2,
    maxBlades: 24, startTime: 12, max: 3, interval: 8, bonusDrop: 2 },
  boss: { time: 180, every: 240, awakenAfter: 45, hp: 1800, hpGrowth: 1.45, speed: 80, radius: 70, damage: 30, blades: 14, bladeLength: 76,
    bladeOrbit: 140, bladeSpin: 1.6, bladeDur: 2, regen: 1.6, drop: 16, chargeEvery: 4, chargeSpeed: 520 },
  powerups: { spawnEvery: 24, lifetime: 28, duration: 12, speedMultiplier: 1.55, damageMultiplier: 1.8, regenPerSecond: 16, instantHeal: 12 },
  props: { crates: 4, crateHp: 60, pinataHp: 160, pinataEvery: 35 },
  spawn: { interval: 1.6, maxEnemies: 26 },
  pickups: { min: 30, local: 14, bonusDrop: 1, rare: 0.14, epic: 0.05, legendary: 0.015 },
};

export const DESPAWN_ENEMY = 1900;   // enemies this far from the warrior are recycled
export const MAX_PICKUPS = 90;
export const MAX_POWERUPS = 4;
export const POWERUP_TYPES = ['speed', 'damage', 'regen'];

export function mergeConfig(cfg = {}) {
  const out = {};
  for (const k of Object.keys(DEFAULT_CONFIG)) out[k] = { ...DEFAULT_CONFIG[k], ...(cfg[k] || {}) };
  return out;
}

export function makeRng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

export function createWorld(cfg, rng = Math.random, { scatter = true } = {}) {
  const c = mergeConfig(cfg);
  const b = c.blades;
  const world = {
    cfg: c, rng, time: 0, regionTime: 0,
    player: {
      x: 0, y: 0, r: c.player.radius, speed: c.player.speed, facing: 0, moving: false,
      hp: c.player.maxHp, maxHp: c.player.maxHp, invuln: 0, pickup: c.player.pickupRadius,
      buffs: { speed: 0, damage: 0, regen: 0 },
      ring: createRing({ count: b.count, orbit: b.orbitRadius, spin: b.spinSpeed, length: b.length, damage: b.damage }),
      dashT: 0, dashCd: 0, dirX: 1, dirY: 0, dashX: 1, dashY: 0,
      stamina: c.player.stamina, staminaMax: c.player.stamina, staminaWait: 0, sinceHurt: 99, peaceT: 0,
    },
    enemies: [], pickups: [], powerups: [],
    spawnTimer: 1.0, pickupTimer: 0, powerupTimer: c.powerups.spawnEvery * 0.35, rivalTimer: 0,
    kills: 0, collected: 0, peakBlades: b.count, broken: 0, deaths: 0, bossesDefeated: 0,
    bossTimer: c.boss.time, bossTimerMax: c.boss.time, bossLevel: 0, bossStage: 0,
    props: [], propTimer: 0, pinataTimer: c.props.pinataEvery * 0.5, area: 0, hoard: 0,
    over: false, tier: 0, nextId: 1,
    events: [],
  };
  if (scatter) scatterPickups(world);
  return world;
}

/** Loose blade bubbles at start: a handful near the warrior, the rest further out. */
export function scatterPickups(world) {
  const { rng } = world;
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2, d = 180 + rng() * 360;
    addPickup(world, Math.cos(a) * d, Math.sin(a) * d);
  }
  for (let i = 0; i < 18; i++) {
    const a = rng() * Math.PI * 2, d = 600 + rng() * 1200;
    addPickup(world, Math.cos(a) * d, Math.sin(a) * d, 0, 0, rollTier(world));
  }
}

/** Random rarity for a fresh bubble. */
export function rollTier(world) {
  const r = world.rng(), pc = world.cfg.pickups;
  if (r < pc.legendary) return 3;
  if (r < pc.legendary + pc.epic) return 2;
  if (r < pc.legendary + pc.epic + pc.rare) return 1;
  return 0;
}

export function addPickup(world, x, y, vx = 0, vy = 0, tier = 0, amount = TIERS[tier].amount) {
  world.pickups.push({ x, y, a: world.rng() * Math.PI * 2, vx, vy, pull: false, v: 0, age: 0, tier, amount });
}

export function spawnPowerup(world, type = null) {
  if (world.powerups.length >= MAX_POWERUPS) return null;
  const p = world.player, cfg = world.cfg.powerups;
  const kind = type || POWERUP_TYPES[Math.floor(world.rng() * POWERUP_TYPES.length)];
  // Keep these close enough to read on the playfield, clear of the top HUD at every zoom.
  const a = world.rng() * Math.PI * 2, d = 220 + world.rng() * 60;
  const powerup = { id: world.nextId++, type: kind, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r: 28, age: 0, life: cfg.lifetime };
  world.powerups.push(powerup);
  world.events.push({ type: 'powerupspawn', powerup: kind, x: powerup.x, y: powerup.y });
  return powerup;
}

/** Timed speed/damage/regen pickups; collection is automatic at close range. */
export function updatePowerups(world, dt) {
  const p = world.player, cfg = world.cfg.powerups;
  for (const type of POWERUP_TYPES) p.buffs[type] = Math.max(0, (p.buffs[type] || 0) - dt);
  world.powerupTimer -= dt;
  if (world.powerupTimer <= 0) {
    if (world.powerups.length < MAX_POWERUPS) spawnPowerup(world);
    world.powerupTimer = world.powerups.length >= MAX_POWERUPS ? 3 : cfg.spawnEvery;
  }
  const keep = [];
  for (const item of world.powerups) {
    item.age += dt;
    if (item.age >= item.life) continue;
    const dx = wrapDelta(item.x - p.x), dy = wrapDelta(item.y - p.y);
    if (Math.hypot(dx, dy) <= p.pickup + p.r + item.r) {
      p.buffs[item.type] = cfg.duration;
      if (item.type === 'regen') p.hp = Math.min(p.maxHp, p.hp + cfg.instantHeal);
      world.events.push({ type: 'powerup', powerup: item.type, x: item.x, y: item.y, duration: cfg.duration });
    } else keep.push(item);
  }
  world.powerups = keep;
}

export function playerDamageMultiplier(world) {
  return world.player.buffs?.damage > 0 ? world.cfg.powerups.damageMultiplier : 1;
}

/** Dash: a short invulnerable burst in the move (or last move) direction, on a cooldown. */
export function tryDash(world, input) {
  const p = world.player, c = world.cfg.player;
  if (!input.dash || p.dashCd > 0 || p.stamina < c.dashCost) return false;
  p.stamina -= c.dashCost; p.staminaWait = c.staminaDelay;
  const m = Math.hypot(input.x, input.y);
  if (m > 0.1) { p.dashX = input.x / m; p.dashY = input.y / m; } else { p.dashX = p.dirX; p.dashY = p.dirY; }
  p.dashT = c.dashTime; p.dashCd = c.dashCooldown;
  p.invuln = Math.max(p.invuln, c.dashTime + 0.08);
  world.events.push({ type: 'dash', x: p.x, y: p.y, dx: p.dashX, dy: p.dashY });
  return true;
}

export function movePlayer(world, input, dt) {
  const p = world.player;
  let { x: ix, y: iy } = input;
  const m = Math.hypot(ix, iy);
  if (m > 1) { ix /= m; iy /= m; }
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.staminaWait > 0) p.staminaWait -= dt;
  else p.stamina = Math.min(p.staminaMax, p.stamina + world.cfg.player.staminaRegen * dt);
  const speedBoost = p.buffs?.speed > 0 ? world.cfg.powerups.speedMultiplier : 1;
  if (p.dashT > 0) {
    p.dashT -= dt;
    const sp = world.cfg.player.dashSpeed * speedBoost;
    p.x += p.dashX * sp * dt; p.y += p.dashY * sp * dt;
  } else {
    p.x += ix * p.speed * speedBoost * dt;
    p.y += iy * p.speed * speedBoost * dt;
  }
  if (m > 0.1) { const n = Math.hypot(ix, iy); p.dirX = ix / n; p.dirY = iy / n; }
  p.moving = m > 0.05 || p.dashT > 0;
  if (p.moving && Math.abs(ix) > 0.15) p.facing = ix < 0 ? Math.PI : 0;
}

/** Spawn just outside a view rectangle of half-size (hw,hh) around the player. */
/** Wrap the warrior onto the torus and pull everything else to its nearest copy. */
export function wrapWorld(world) {
  const p = world.player, W = WORLD_SIZE;
  const nx = mod(p.x, W), ny = mod(p.y, W);
  if (nx !== p.x || ny !== p.y) {
    world.events.push({ type: 'wrap', dx: nx - p.x, dy: ny - p.y });
    p.x = nx; p.y = ny;
  }
  for (const list of [world.enemies, world.pickups, world.props, world.powerups]) {
    for (const o of list) { o.x = p.x + wrapDelta(o.x - p.x); o.y = p.y + wrapDelta(o.y - p.y); }
  }
}

export function spawnEnemy(world, hw = 400, hh = 680, type = 'slime', diff = null) {
  const { rng, player, cfg } = world;
  const s = cfg[type];
  const hpM = diff?.hpMult ?? 1, spM = diff?.speedMult ?? 1;
  const side = Math.floor(rng() * 4);
  const pad = s.radius + s.bladeOrbit + 40;
  let x, y;
  if (side === 0) { x = player.x + (rng() * 2 - 1) * hw; y = player.y - hh - pad; }
  else if (side === 1) { x = player.x + (rng() * 2 - 1) * hw; y = player.y + hh + pad; }
  else if (side === 2) { x = player.x - hw - pad; y = player.y + (rng() * 2 - 1) * hh; }
  else { x = player.x + hw + pad; y = player.y + (rng() * 2 - 1) * hh; }
  const hp = Math.round(s.hp * hpM);
  // later tiers and a bigger player ring both mean better-armed enemies
  const pc = player.ring.count;
  const extra = (diff ? Math.floor(diff.tier / 2) : 0) + (type === 'rival' ? Math.floor(pc * 0.35) : Math.floor(pc / 10));
  const e = {
    id: world.nextId++, type, x, y,
    r: s.radius, hp, maxHp: hp, speed: s.speed * spM * (0.92 + rng() * 0.16), damage: s.damage,
    knockback: s.knockback, flash: 0, kx: 0, ky: 0, lastHit: {},
    ring: createRing({ count: s.blades + extra, orbit: s.bladeOrbit, spin: s.bladeSpin * (rng() < 0.5 ? -1 : 1),
      length: type === 'rival' ? cfg.blades.length : cfg.enemyBlades.length, damage: cfg.enemyBlades.damage, angle: rng() * Math.PI * 2 }),
  };
  if (type === 'rival') {
    const sk = RIVAL_SKINS[Math.floor(rng() * RIVAL_SKINS.length)];
    e.skin = sk.skin; e.pal = 'rival_' + sk.skin; e.brave = sk.brave; e.speed *= sk.speedMul;
    e.hp = e.maxHp = Math.round(e.hp * sk.hpMul);
    addBlades(e.ring, sk.extraBlades);
    e.facing = 0; e.moving = true; e.mode = 'collect';
  }
  world.enemies.push(e);
  return e;
}

/** Forget enemies and loose blades that have drifted far off-screen. */
export function despawnFar(world) {
  const p = world.player;
  const far = (o, d) => Math.abs(o.x - p.x) > d || Math.abs(o.y - p.y) > d;
  world.enemies = world.enemies.filter((e) => e.type === 'rival' || e.type === 'boss' || !far(e, DESPAWN_ENEMY));
  if (world.pickups.length > MAX_PICKUPS) world.pickups.splice(0, world.pickups.length - MAX_PICKUPS);
  world.powerups = world.powerups.filter((k) => !far(k, DESPAWN_ENEMY));
}

export function updateEnemies(world, dt) {
  const p = world.player;
  const es = world.enemies;
  // SkulHunter gets four seconds to regroup: enemies don't steer, charge, or body-block.
  // Keep their rings animating so the world still feels alive during the respite.
  if (p.peaceT > 0) {
    for (const e of es) {
      if (e.flash > 0) e.flash -= dt;
      e.kx = 0; e.ky = 0;
      updateRing(e.ring, dt);
      if (e.type === 'boss') {
        e.phase = 'stalk';
        e.phaseT = Math.max(e.phaseT || 0, world.cfg.boss.chargeEvery);
        e.ring.spin = e.baseSpin;
      }
    }
    return;
  }
  for (const e of es) {
    let dx = p.x - e.x, dy = p.y - e.y;
    let speed = e.speed;
    if (e.type === 'rival') { const v = rivalSteer(world, e); dx = v.x; dy = v.y; }
    if (e.type === 'boss') { const v = bossSteer(world, e, dt); dx = v.x; dy = v.y; speed = v.speed; }
    const d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d) * speed * dt + e.kx * dt;
    e.y += (dy / d) * speed * dt + e.ky * dt;
    const damp = Math.exp(-8 * dt);
    e.kx *= damp; e.ky *= damp;
    const pd = Math.hypot(e.x - p.x, e.y - p.y) || 1, minD = e.r + p.r;
    if (pd < minD) { e.x = p.x + ((e.x - p.x) / pd) * minD; e.y = p.y + ((e.y - p.y) / pd) * minD; }
    if (e.flash > 0) e.flash -= dt;
    if (e.type === 'rival' && Math.abs(dx / d) > 0.15) e.facing = dx < 0 ? Math.PI : 0;
    updateRing(e.ring, dt);
  }
  // separation so enemies don't stack; armed enemies keep a little more room
  for (let i = 0; i < es.length; i++) {
    for (let j = i + 1; j < es.length; j++) {
      const a = es[i], b = es[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = a.r + b.r + (a.ring.count && b.ring.count ? 16 : 0);
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < min * min) {
        const d = Math.sqrt(d2), push = (min - d) / 2;
        const nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

/**
 * Rival AI: blade collectors. When they carry at least as many blades as you, they hunt
 * you; otherwise they grab the nearest bubble and keep out of reach of your ring.
 * Returns a steering vector (not normalised).
 */
export function rivalSteer(world, e) {
  const p = world.player;
  const toP = { x: p.x - e.x, y: p.y - e.y };
  const dP = Math.hypot(toP.x, toP.y) || 1;
  const pc = Math.max(1, p.ring.count);
  // rivals near each other gang up when their combined rings rival yours
  let pack = 0;
  for (const o of world.enemies) if (o.type === 'rival' && Math.hypot(o.x - e.x, o.y - e.y) < 700) pack += o.ring.count;
  const ratio = e.ring.count / pc;
  const brave = e.brave ?? 0.6;
  if (e.ring.count >= 2 && (ratio >= brave || pack >= pc * 0.85 || p.ring.count <= 2)) { e.mode = 'hunt'; return toP; }
  let best = null, bd = 750;
  for (const k of world.pickups) {
    if (k.pull) continue;
    const d = Math.hypot(k.x - e.x, k.y - e.y) - (k.tier || 0) * 150; // rarer bubbles are worth a detour
    if (d < bd) { bd = d; best = k; }
  }
  if (best) {
    const tx = best.x - e.x, ty = best.y - e.y;
    // only a badly outgunned rival steps around your ring on the way
    if (ratio < 0.25 && dP < ringReach(p.ring) + ringReach(e.ring) + 80) {
      e.mode = 'dodge';
      const n = Math.hypot(tx, ty) || 1;
      return { x: tx / n - (toP.x / dP) * 1.2, y: ty / n - (toP.y / dP) * 1.2 };
    }
    e.mode = 'collect';
    return { x: tx, y: ty };
  }
  // nothing worth grabbing nearby: fight
  e.mode = 'hunt';
  return toP;
}

/** Rivals scoop up bubbles they touch. */
export function rivalPickups(world) {
  const max = world.cfg.rival.maxBlades;
  const rivals = world.enemies.filter((e) => e.type === 'rival');
  if (!rivals.length) return;
  world.pickups = world.pickups.filter((k) => {
    if (k.pull || k.age < 0.35) return true;
    for (const e of rivals) {
      if (e.ring.count >= max) continue;
      if (Math.hypot(k.x - e.x, k.y - e.y) <= e.r + 26) {
        addBlades(e.ring, k.amount ?? 1, k.tier || 0, max);
        world.events.push({ type: 'rivalpickup', x: k.x, y: k.y, id: e.id });
        return false;
      }
    }
    return true;
  });
}

export function spawnRivals(world, dt, view, diff) {
  const rc = world.cfg.rival;
  if (world.regionTime < rc.startTime) return;
  world.rivalTimer -= dt;
  const cap = Math.min(6, rc.max + Math.floor(diff.tier / 2));
  const count = world.enemies.reduce((n, e) => n + (e.type === 'rival'), 0);
  if (world.rivalTimer > 0 || count >= cap) return;
  world.rivalTimer = rc.interval;
  spawnEnemy(world, view?.hw, view?.hh, 'rival', { ...diff, tier: 0 });
  world.events.push({ type: 'rivalspawn' });
}

/** Boss: slow stalk, then every few seconds a wind-up and a straight charge. Regrows blades. */
/** Boss blades are reinforced: each one survives `boss.bladeDur` clashes. */
function reinforce(e) { for (const sl of e.ring.slots) if (!sl.boss) { sl.boss = true; sl.dur = e.bladeDur; } }

/**
 * Boss AI: stalk → wind-up → charge, and every third cycle a "whirl" (blades spin
 * much faster while it rushes you) that also summons minions. Below 40% HP it enrages:
 * faster regrowth and charges.
 */
export function bossSteer(world, e, dt) {
  const p = world.player, bc = world.cfg.boss;
  const toP = { x: p.x - e.x, y: p.y - e.y };
  const enraged = e.hp < e.maxHp * 0.4;
  if (enraged && !e.enraged) { e.enraged = true; world.events.push({ type: 'bossenrage', x: e.x, y: e.y }); }
  e.regenT = (e.regenT ?? bc.regen) - dt;
  if (e.regenT <= 0) {
    e.regenT = bc.regen * (e.mods?.regen ?? 1) * (enraged ? 0.55 : 1);
    if (e.ring.count < e.maxBlades) { addBlades(e.ring, enraged ? 2 : 1, 0, e.maxBlades); reinforce(e); }
  }
  e.phaseT -= dt;
  if (e.phase === 'stalk' && e.phaseT <= 0) {
    e.cycle = (e.cycle || 0) + 1;
    if (e.cycle % 3 === 0) {
      e.phase = 'whirl'; e.phaseT = 2.6; e.ring.spin = e.baseSpin * 2.8;
      world.events.push({ type: 'bosswhirl', x: e.x, y: e.y });
      const n = 2 + e.level + (e.mods?.summon ?? 0);
      for (let i = 0; i < n; i++) {
        const m = spawnEnemy(world, 0, 0, world.rng() < 0.5 ? 'slime' : 'bat', difficulty(world.regionTime, world.cfg.spawn));
        const a = (i / n) * Math.PI * 2;
        m.x = e.x + Math.cos(a) * (e.r + 120); m.y = e.y + Math.sin(a) * (e.r + 120);
      }
    } else { e.phase = 'wind'; e.phaseT = enraged ? 0.55 : 0.8; world.events.push({ type: 'bosswind', x: e.x, y: e.y }); }
  } else if (e.phase === 'wind' && e.phaseT <= 0) {
    const d = Math.hypot(toP.x, toP.y) || 1;
    e.phase = 'charge'; e.phaseT = 0.8; e.cx = toP.x / d; e.cy = toP.y / d;
  } else if ((e.phase === 'charge' || e.phase === 'whirl') && e.phaseT <= 0) {
    e.phase = 'stalk'; e.phaseT = bc.chargeEvery * (enraged ? 0.6 : 1); e.ring.spin = e.baseSpin;
  }
  if (e.phase === 'wind') return { x: toP.x, y: toP.y, speed: 0 };
  if (e.phase === 'charge') return { x: e.cx, y: e.cy, speed: bc.chargeSpeed * (e.mods?.charge ?? 1) * (enraged ? 1.25 : 1) };
  if (e.phase === 'whirl') return { x: toP.x, y: toP.y, speed: e.speed * 1.7 };
  return { x: toP.x, y: toP.y, speed: e.speed * (enraged ? 1.3 : 1) };
}

export function spawnBoss(world, hw = 400, hh = 680) {
  const bc = world.cfg.boss, p = world.player;
  const bio = biomeFor(world.area).boss, mods = bio.mods;
  const awakened = world.bossStage === 1;
  const power = awakened ? 1.28 : 1;
  const hp = Math.round(bc.hp * Math.pow(bc.hpGrowth, world.bossLevel) * mods.hp * power);
  const blades = bc.blades + world.bossLevel * 2 + mods.blades + (awakened ? 4 : 0);
  const a = world.rng() * Math.PI * 2, d = Math.hypot(hw, hh) + 160;
  const e = {
    id: world.nextId++, type: 'boss', x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d,
    r: bc.radius * (awakened ? 1.05 : 1), hp, maxHp: hp, speed: bc.speed * (awakened ? 1.12 : 1), damage: bc.damage * (awakened ? 1.15 : 1), knockback: 0.08, flash: 0, kx: 0, ky: 0, lastHit: {},
    ring: createRing({ count: blades, orbit: bc.bladeOrbit * (awakened ? 1.08 : 1), spin: bc.bladeSpin * mods.spin * (awakened ? 1.12 : 1), length: bc.bladeLength, damage: bc.damage * (awakened ? 1.15 : 1) }),
    pal: bio.pal, name: bio.name, awakened, mods, maxBlades: blades, phase: 'stalk', phaseT: bc.chargeEvery * (awakened ? 0.85 : 1), level: world.bossLevel + 1,
    bladeDur: bc.bladeDur + Math.floor(world.bossLevel / 2), baseSpin: bc.bladeSpin * mods.spin * (awakened ? 1.12 : 1), cycle: 0,
  };
  reinforce(e);
  world.enemies.push(e);
  world.events.push({ type: 'bossspawn', level: e.level, name: e.name, pal: e.pal, awakened });
  return e;
}

export const BOSS_WARN = 10; // seconds of "incoming" warning

export function updateBossSpawns(world, dt, view) {
  if (world.enemies.some((e) => e.type === 'boss')) return;
  const before = world.bossTimer;
  world.bossTimer -= dt;
  if (before > BOSS_WARN && world.bossTimer <= BOSS_WARN) world.events.push({ type: 'bosswarn', awakened: world.bossStage === 1 });
  if (world.bossTimer <= 0) spawnBoss(world, view?.hw, view?.hh);
}

/** Countdown info for the HUD: null while a boss is alive. */
export function bossCountdown(world) {
  if (world.enemies.some((e) => e.type === 'boss')) return null;
  const left = Math.max(0, world.bossTimer);
  return { left, frac: 1 - left / Math.max(1, world.bossTimerMax), warning: left <= BOSS_WARN, level: world.bossLevel + 1, awakened: world.bossStage === 1 };
}

export const CLASH_COOLDOWN = 0.25;

/** Player blade vs enemy blade: each loses one durability; at zero it shatters. */
export function resolveClashes(world) {
  const p = world.player;
  if (p.peaceT > 0 || !p.ring.count) return;
  const now = world.time;
  const reachP = ringReach(p.ring);
  const ready = (b) => b.pop >= 0.5 && !(now - (b.slot.clashT ?? -9) < CLASH_COOLDOWN);
  for (const e of world.enemies) {
    if (!e.ring.count) continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) > reachP + ringReach(e.ring)) continue;
    let mine = ringHitbox(p, p.ring).filter(ready);
    const theirs = ringHitbox(e, e.ring).filter(ready);
    for (const t of theirs) {
      for (const s of mine) {
        if (segSegDist(s, t) > s.thick + t.thick) continue;
        s.slot.clashT = now; t.slot.clashT = now;
        s.slot.dur = (s.slot.dur ?? 1) - 1; t.slot.dur = (t.slot.dur ?? 1) - 1;
        const brokeMine = s.slot.dur <= 0, brokeTheirs = t.slot.dur <= 0;
        if (brokeMine) removeSlot(p.ring, s.id);
        if (brokeTheirs) removeSlot(e.ring, t.id);
        world.broken += brokeTheirs ? 1 : 0;
        const x = (s.x + t.x) / 2, y = (s.y + t.y) / 2;
        world.events.push({ type: 'clash', x, y, enemy: e.type, pal: e.pal || e.type, brokeMine, brokeTheirs, tierMine: s.tier, tierTheirs: t.tier });
        const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        e.kx = (dx / d) * 420 * (e.knockback ?? 1); e.ky = (dy / d) * 420 * (e.knockback ?? 1);
        mine = mine.filter((m) => m.id !== s.id);
        break;
      }
      if (!p.ring.count) return;
    }
  }
}

/** Player blades on enemy bodies: independent per-blade cooldowns. */
export function resolvePlayerBladeHits(world) {
  const p = world.player;
  const boxes = ringHitbox(p, p.ring);
  const now = world.time;
  const reach = ringReach(p.ring);
  const alive = [];
  for (const e of world.enemies) {
    if (boxes.length && Math.hypot(e.x - p.x, e.y - p.y) <= reach + e.r) {
      for (const s of boxes) {
        if (s.pop < 0.5) continue;
        const last = e.lastHit[s.id];
        if (last !== undefined && now - last < HIT_COOLDOWN) continue;
        const c = segClosest(e.x, e.y, s.ax, s.ay, s.bx, s.by);
        if (c.d > e.r + s.thick) continue;
        e.lastHit[s.id] = now;
        e.hp -= slotDamage(p.ring, s.slot) * playerDamageMultiplier(world);
        e.flash = FLASH_TIME;
        // knockback doesn't stack: a big ring shouldn't juggle enemies out of reach
        const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        const kb = 260 * (e.knockback ?? 1);
        if (Math.hypot(e.kx, e.ky) < kb * 0.5) { e.kx = (dx / d) * kb; e.ky = (dy / d) * kb; }
        const nd = c.d || 1;
        world.events.push({ type: 'hit', x: e.x + ((c.x - e.x) / nd) * e.r * 0.8, y: e.y + ((c.y - e.y) / nd) * e.r * 0.8,
          dirX: -Math.sin(s.a) * Math.sign(p.ring.spin || 1), dirY: Math.cos(s.a) * Math.sign(p.ring.spin || 1), enemy: e.type });
        if (e.hp <= 0) break;
      }
    }
    if (e.hp <= 0) {
      world.kills++;
      world.events.push({ type: 'kill', x: e.x, y: e.y, enemy: e.type, r: e.r });
      dropBlades(world, e);
    } else alive.push(e);
  }
  world.enemies = alive;
}

/** A defeated enemy leaves its surviving blades (plus a bonus) on the floor. */
export function dropBlades(world, e) {
  // surviving rare blades come back as single-blade bubbles of their tier
  const tiers = e.ring.slots.map((sl) => sl.tier || 0);
  const n = Math.min(40, e.ring.count + world.cfg.pickups.bonusDrop + (e.type === 'rival' ? world.cfg.rival.bonusDrop : 0)
    + (e.type === 'boss' ? world.cfg.boss.drop : 0));
  const scatterDropCount = (count) => {
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2 + world.rng() * 0.5, sp = 220 + world.rng() * 160;
      addPickup(world, e.x, e.y, Math.cos(a) * sp, Math.sin(a) * sp, tiers[i] || 0, 1);
    }
  };
  if (e.type === 'boss') {
    if (!e.awakened) {
      // A first defeat starts a quiet delay; the same warlord will rise again in this region.
      world.bossStage = 1;
      world.bossTimer = world.bossTimerMax = world.cfg.boss.awakenAfter;
      scatterDropCount(Math.min(n, Math.max(4, Math.floor(n * 0.4))));
      world.events.push({ type: 'bossdead', x: e.x, y: e.y, level: e.level, pal: e.pal, img: biomeFor(world.area).boss.img, awakened: false, final: false });
      return;
    }
    // The awakened defeat closes the region and releases the full hoard.
    world.bossesDefeated++; world.bossLevel++; world.bossStage = 0;
    world.bossTimer = world.bossTimerMax = world.cfg.boss.every;
    world.hoard = n;
    world.events.push({ type: 'bossdead', x: e.x, y: e.y, level: e.level, pal: e.pal, img: biomeFor(world.area).boss.img, awakened: true, final: true });
    return;
  }
  scatterDropCount(n);
}

/** Health slowly comes back once you have avoided damage for a few seconds. */
export function regenHealth(world, dt) {
  const p = world.player, c = world.cfg.player;
  p.sinceHurt += dt;
  if (p.buffs?.regen > 0 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + world.cfg.powerups.regenPerSecond * dt);
  else if (p.sinceHurt >= c.regenDelay && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + c.hpRegen * dt);
}

function hurtPlayer(world, amount, from) {
  const p = world.player;
  p.sinceHurt = 0;
  p.hp = Math.max(0, p.hp - amount);
  p.invuln = world.cfg.player.iframes;
  world.events.push({ type: 'hurt', x: p.x, y: p.y });
  if (from) {
    const dx = from.x - p.x, dy = from.y - p.y, n = Math.hypot(dx, dy) || 1;
    from.kx = (dx / n) * 520; from.ky = (dy / n) * 520;
  }
  if (p.hp <= 0) respawnPlayer(world);
}

/**
 * No game over: the warrior drops part of the ring as bubbles, heals and carries on,
 * briefly invulnerable, with a shockwave that shoves nearby enemies away.
 */
export function respawnPlayer(world) {
  const p = world.player, c = world.cfg.player;
  const had = p.ring.count;
  const keep = Math.max(c.respawnMin, Math.floor(had * c.respawnKeep));
  const lostTiers = had > keep ? trimToBest(p.ring, keep) : [];
  const nDrop = Math.min(lostTiers.length, 24);
  for (let i = 0; i < nDrop; i++) {
    const a = (i / Math.max(1, nDrop)) * Math.PI * 2, sp = 120 + world.rng() * 120;
    addPickup(world, p.x, p.y, Math.cos(a) * sp, Math.sin(a) * sp, lostTiers[i], 1);
  }
  if (p.ring.count < keep) addBlades(p.ring, keep - p.ring.count);
  p.hp = p.maxHp;
  p.buffs = { speed: 0, damage: 0, regen: 0 };
  p.peaceT = Math.max(0, c.respawnPeace);
  p.sinceHurt = 0;
  p.invuln = Math.max(c.respawnInvuln, p.peaceT);
  p.stamina = p.staminaMax;
  p.dashT = 0;
  world.deaths++;
  const from = { x: p.x, y: p.y };
  const spot = findSafeSpot(world);
  p.x = spot.x; p.y = spot.y;
  for (const e of world.enemies) {
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    const f = e.type === 'boss' ? 400 : 1100;
    if (d < 450) { e.kx = (dx / d) * f; e.ky = (dy / d) * f; }
  }
  world.events.push({ type: 'respawn', x: p.x, y: p.y, fromX: from.x, fromY: from.y, lost: lostTiers.length, keep });
}

/**
 * Respawn point: sample nearby spots and favor the one with the most breathing room,
 * keeping dropped blades and current-region progress close enough to recover.
 */
export function findSafeSpot(world, samples = 36, minDistance = 180, maxDistance = 420) {
  const p = world.player;
  let best = { x: p.x, y: p.y }, bestScore = -Infinity;
  for (let i = 0; i < samples; i++) {
    const a = (i / samples) * Math.PI * 2 + world.rng() * 0.3, d = minDistance + world.rng() * (maxDistance - minDistance);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    let nearest = Infinity, crowd = 0;
    for (const e of world.enemies) {
      const ed = Math.hypot(wrapDelta(e.x - x), wrapDelta(e.y - y)) - ringReach(e.ring);
      nearest = Math.min(nearest, ed);
      if (ed < 600) crowd += 1 + e.ring.count * 0.2 + (e.type === 'boss' ? 10 : 0);
    }
    const score = Math.min(nearest, 1500) - crowd * 60;
    if (score > bestScore) { bestScore = score; best = { x, y }; }
  }
  return best;
}

/** Enemy blades or bodies touching the warrior hurt them (brief invulnerability after). */
export function resolvePlayerDamage(world, dt) {
  const p = world.player;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.peaceT > 0 || p.invuln > 0 || world.over) return;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d <= e.r + p.r + 2) { hurtPlayer(world, e.damage ?? 10, e); return; }
    if (e.ring.count && d <= ringReach(e.ring) + p.r) {
      for (const t of ringHitbox(e, e.ring)) {
        if (t.pop < 0.5) continue;
        if (segClosest(p.x, p.y, t.ax, t.ay, t.bx, t.by).d <= p.r + t.thick) { hurtPlayer(world, slotDamage(e.ring, t.slot), e); return; }
      }
    }
  }
}

/** Loose blades: slide to a stop, get pulled in when close, join the ring on touch. */
export function updatePickups(world, dt) {
  const p = world.player;
  const max = world.cfg.player.maxBlades;
  const keep = [];
  for (const k of world.pickups) {
    k.age += dt;
    const damp = Math.exp(-5 * dt);
    k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= damp; k.vy *= damp;
    const full = p.ring.count >= max;
    const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy);
    if (!full && k.age > 0.35 && !k.pull && d <= p.pickup + p.r) k.pull = true;
    if (k.pull && !full) {
      k.v = Math.min(1400, k.v + 2800 * dt);
      const st = Math.min(d, k.v * dt);
      if (d > 0) { k.x += (dx / d) * st; k.y += (dy / d) * st; }
      if (Math.hypot(p.x - k.x, p.y - k.y) <= p.r * 0.7) {
        const got = addBlades(p.ring, k.amount ?? 1, k.tier || 0, max);
        world.collected += got;
        world.peakBlades = Math.max(world.peakBlades, p.ring.count);
        world.events.push({ type: 'pickup', x: k.x, y: k.y, tier: k.tier || 0, amount: got });
        continue;
      }
    }
    keep.push(k);
  }
  world.pickups = keep;
}

/** Keep the arena stocked with loose blades, appearing a short walk away. */
/** How many bubbles we want overall and close to the player at a given tier (grows over time). */
export function pickupTargets(world) {
  const pc = world.cfg.pickups, t = world.tier;
  return { global: Math.min(90, pc.min + 8 * t), local: Math.min(28, pc.local + 3 * t) };
}

/**
 * Keep bubbles plentiful: top up the area around the player first (so there is always
 * something to grab nearby), then the world as a whole.
 */
export function restockPickups(world, dt) {
  world.pickupTimer -= dt;
  if (world.pickupTimer > 0) return;
  const p = world.player, tg = pickupTargets(world);
  let near = 0;
  for (const k of world.pickups) if (Math.abs(k.x - p.x) < 1100 && Math.abs(k.y - p.y) < 1100) near++;
  if (near >= tg.local && world.pickups.length >= tg.global) { world.pickupTimer = 0.5; return; }
  world.pickupTimer = near < tg.local ? 0.3 : 0.8;
  const a = world.rng() * Math.PI * 2, d = near < tg.local ? 350 + world.rng() * 650 : 900 + world.rng() * 900;
  addPickup(world, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0, 0, rollTier(world));
}

/* ---------------------------------------------------------------- crates & piñatas */

export function addProp(world, kind, x, y) {
  const pc = world.cfg.props;
  const hp = kind === 'pinata' ? pc.pinataHp * (1 + world.area * 0.5) : pc.crateHp * (1 + world.area * 0.3);
  const prop = { id: world.nextId++, kind, x, y, r: kind === 'pinata' ? 40 : 34, hp, maxHp: hp, flash: 0, lastHit: {}, kx: 0, ky: 0, wob: world.rng() * 6 };
  world.props.push(prop);
  return prop;
}

/** Keep a few crates near the player; a piñata shows up every so often. */
export function maintainProps(world, dt) {
  const p = world.player, pc = world.cfg.props;
  world.props = world.props.filter((o) => Math.abs(o.x - p.x) < 2300 && Math.abs(o.y - p.y) < 2300);
  world.propTimer -= dt;
  const crates = world.props.filter((o) => o.kind === 'crate').length;
  if (world.propTimer <= 0 && crates < pc.crates) {
    world.propTimer = 2.5;
    const a = world.rng() * Math.PI * 2, d = 500 + world.rng() * 700;
    addProp(world, 'crate', p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
  }
  world.pinataTimer -= dt;
  if (world.pinataTimer <= 0 && !world.props.some((o) => o.kind === 'pinata')) {
    world.pinataTimer = pc.pinataEvery;
    const a = world.rng() * Math.PI * 2, d = 650 + world.rng() * 350;
    addProp(world, 'pinata', p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
    world.events.push({ type: 'pinataspawn' });
  }
  for (const o of world.props) {
    const damp = Math.exp(-6 * dt);
    o.x += o.kx * dt; o.y += o.ky * dt; o.kx *= damp; o.ky *= damp;
    if (o.flash > 0) o.flash -= dt;
  }
}

/** Your blades smash crates and piñatas (per-blade cooldown, like enemy bodies). */
export function resolvePropHits(world) {
  const p = world.player;
  if (!p.ring.count || !world.props.length) return;
  const boxes = ringHitbox(p, p.ring), reach = ringReach(p.ring), now = world.time;
  const keep = [];
  for (const o of world.props) {
    if (Math.hypot(o.x - p.x, o.y - p.y) <= reach + o.r) {
      for (const s of boxes) {
        if (s.pop < 0.5) continue;
        const last = o.lastHit[s.id];
        if (last !== undefined && now - last < HIT_COOLDOWN) continue;
        const c = segClosest(o.x, o.y, s.ax, s.ay, s.bx, s.by);
        if (c.d > o.r + s.thick) continue;
        o.lastHit[s.id] = now;
        o.hp -= slotDamage(p.ring, s.slot) * playerDamageMultiplier(world);
        o.flash = FLASH_TIME;
        const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1, kb = o.kind === 'pinata' ? 320 : 60;
        o.kx = (dx / d) * kb; o.ky = (dy / d) * kb;
        world.events.push({ type: 'prophit', x: c.x, y: c.y, kind: o.kind });
        if (o.hp <= 0) break;
      }
    }
    if (o.hp <= 0) breakProp(world, o); else keep.push(o);
  }
  world.props = keep;
}

export function breakProp(world, o) {
  const burst = (tier, amount, i, n) => {
    const a = (i / n) * Math.PI * 2 + world.rng() * 0.4, sp = 200 + world.rng() * 180;
    addPickup(world, o.x, o.y, Math.cos(a) * sp, Math.sin(a) * sp, tier, amount);
  };
  if (o.kind === 'pinata') {
    const loot = [[4, 3], [2, 5], [2, 5], [0, 1], [0, 1], [0, 1], [0, 1]];
    loot.forEach(([t, n], i) => burst(t, n, i, loot.length));
  } else {
    const loot = [[0, 1], [0, 1], [0, 1], [rollTier(world), null]];
    if (world.rng() < 0.06) loot.push([4, 1]);
    loot.forEach(([t, n], i) => burst(t, n ?? TIERS[t].amount, i, loot.length));
  }
  world.events.push({ type: 'propbreak', kind: o.kind, x: o.x, y: o.y });
}

/* ---------------------------------------------------------------- areas */

/**
 * After a boss: move to the next area (biome). The arena is cleared and refilled, the
 * warrior is healed, and the boss hoard (including a mythic bubble) lands around them.
 */
export function advanceArea(world) {
  const p = world.player;
  world.area++; world.bossStage = 0; world.regionTime = 0; world.tier = 0;
  world.enemies = [];
  world.pickups = [];
  world.props = [];
  world.powerups = [];
  world.powerupTimer = world.cfg.powerups.spawnEvery * 0.35;
  p.hp = p.maxHp; p.invuln = 4; p.peaceT = 4; p.stamina = p.staminaMax;
  scatterPickups(world);
  const n = Math.max(0, world.hoard);
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n)) * Math.PI * 2, d = 150 + (i % 3) * 45;
    addPickup(world, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0, 0, i < 2 ? 2 : 0, 1);
  }
  addPickup(world, p.x, p.y - 120, 0, 0, 4, 3);
  addPickup(world, p.x, p.y + 120, 0, 0, 3);
  world.hoard = 0;
  world.spawnTimer = 3; world.rivalTimer = 6; world.pinataTimer = 12; world.propTimer = 0;
  world.events.push({ type: 'areastart', area: world.area });
}

export function step(world, input, dt, view) {
  dt = Math.min(dt, 0.11);
  world.events.length = 0;
  if (world.over) return;
  world.time += dt; world.regionTime += dt;
  if (world.player.peaceT > 0) world.player.peaceT = Math.max(0, world.player.peaceT - dt);
  tryDash(world, input);
  movePlayer(world, input, dt);
  wrapWorld(world);
  updateRing(world.player.ring, dt);
  const diff = difficulty(world.regionTime, world.cfg.spawn);
  if (diff.tier > world.tier) { world.tier = diff.tier; world.events.push({ type: 'tierup', tier: diff.tier }); }
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    world.spawnTimer += diff.interval;
    for (let i = 0; i < diff.batch && world.enemies.length < diff.maxEnemies; i++) {
      spawnEnemy(world, view?.hw, view?.hh, pickEnemyType(world.regionTime, world.rng), diff);
    }
  }
  spawnRivals(world, dt, view, diff);
  updateBossSpawns(world, dt, view);
  updateEnemies(world, dt);
  resolveClashes(world);
  resolvePlayerBladeHits(world);
  updatePowerups(world, dt);
  resolvePlayerDamage(world, dt);
  regenHealth(world, dt);
  resolvePropHits(world);
  maintainProps(world, dt);
  updatePickups(world, dt);
  rivalPickups(world);
  restockPickups(world, dt);
  despawnFar(world);
}

export function runStats(world) {
  return { area: world.area, time: world.time, kills: world.kills, blades: world.peakBlades, broken: world.broken, deaths: world.deaths, bosses: world.bossesDefeated };
}

export function formatTime(sec) {
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const DECOR_CHUNK = 640;

function hash2(x, y, seed) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export const DECOR_CHUNKS = WORLD_SIZE / DECOR_CHUNK;

/** Deterministic decorations for one chunk; chunk indices wrap so the field repeats. */
export function decorChunk(cx, cy, seed = 42) {
  const wx = mod(cx, DECOR_CHUNKS), wy = mod(cy, DECOR_CHUNKS);
  const rng = makeRng(hash2(wx, wy, seed) || 1);
  const n = 2 + Math.floor(rng() * 3);
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = (cx + rng()) * DECOR_CHUNK, y = (cy + rng()) * DECOR_CHUNK;
    out.push({ x, y, kind: rng() < 0.55 ? 'bush' : 'rock', size: 50 + rng() * 40, rot: rng() * Math.PI * 2 });
  }
  return out;
}

export { ensureSlots };
