// Combat juice: particles, impact flashes, shockwaves, blade trails, screen shake.
// Pure data + update (no DOM), drawn by render.js.

export const MAX_PARTICLES = 450;
export const TRAIL_TIME = 0.22; // seconds of blade history kept for the glow trail
export const ENEMY_COLORS = { slime: '#ff4d4f', bat: '#a66bff', brute: '#8bd650', rival: '#ff8a2b', boss: '#d94dff' };

export function createEffects() { return { parts: [], rings: [], texts: [], shake: 0, trails: new Map() }; }

export function emitText(fx, x, y, text, color, size = 34, life = 0.9) {
  if (fx.texts.length < 30) fx.texts.push({ x, y, text, color, size, t: 0, life });
}

function push(fx, p) { if (fx.parts.length < MAX_PARTICLES) fx.parts.push(p); }

/** Blade impact: a quick white flash plus sparks thrown along the blade's travel. */
export function emitHit(fx, ev, rng = Math.random) {
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.14, r0: 6, r1: 30, w: 10, color: '#ffffff', fill: true });
  const base = Math.atan2(ev.dirY ?? 0, ev.dirX ?? 1);
  for (let i = 0; i < 7; i++) {
    const a = base + (rng() - 0.5) * 1.6, sp = 320 + rng() * 380;
    push(fx, { x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.18 + rng() * 0.12,
      size: 3 + rng() * 2, color: rng() < 0.6 ? '#fff6c2' : '#ffffff', kind: 'spark', drag: 7 });
  }
  const col = ENEMY_COLORS[ev.enemy] || '#ffffff';
  for (let i = 0; i < 3; i++) {
    const a = rng() * Math.PI * 2, sp = 80 + rng() * 140;
    push(fx, { x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.3, size: 4 + rng() * 3, color: col, kind: 'blob', drag: 5 });
  }
}

/** Enemy defeated: shockwave ring, coloured chunks, star pop and a touch of screen shake. */
export function emitKill(fx, ev, rng = Math.random) {
  const col = ENEMY_COLORS[ev.enemy] || '#ffffff';
  const r = ev.r || 24;
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.32, r0: r * 0.6, r1: r * 2.4, w: 8, color: '#ffffff' });
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.2, r0: r * 0.2, r1: r * 1.3, w: 0, color: col, fill: true });
  const n = 10 + Math.round(r / 6);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.4, sp = 160 + rng() * 260;
    push(fx, { x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.35 + rng() * 0.2,
      size: 5 + rng() * (r / 5), color: col, kind: 'blob', drag: 6 });
  }
  for (let i = 0; i < 5; i++) {
    const a = rng() * Math.PI * 2, sp = 250 + rng() * 250;
    push(fx, { x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.25, size: 4, color: '#ffe066', kind: 'spark', drag: 6 });
  }
  fx.shake = Math.min(14, fx.shake + 2 + r / 10);
}

/** Two blades shatter: a bright clang flash, sparks and spinning shards in both colours. */
export function emitClash(fx, ev, mineColor, theirColor, rng = Math.random) {
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.18, r0: 8, r1: 46, w: 0, color: '#ffffff', fill: true });
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.3, r0: 14, r1: 70, w: 7, color: '#fff2b3' });
  for (let i = 0; i < 12; i++) {
    const a = rng() * Math.PI * 2, sp = 380 + rng() * 420;
    push(fx, { x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.2 + rng() * 0.15,
      size: 3 + rng() * 2, color: rng() < 0.5 ? '#ffffff' : '#ffe066', kind: 'spark', drag: 6 });
  }
  for (let i = 0; i < 8; i++) {
    const a = rng() * Math.PI * 2, sp = 160 + rng() * 260;
    push(fx, { x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.45 + rng() * 0.2,
      size: 7 + rng() * 6, color: i % 2 ? mineColor : theirColor, kind: 'shard', drag: 4, rot: rng() * 6.28, spin: (rng() - 0.5) * 30 });
  }
  fx.shake = Math.min(14, fx.shake + 5);
}

/** Bubble pops: a quick rim flash and a few droplets. */
export function emitPickup(fx, ev, rng = Math.random) {
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.22, r0: 24, r1: 48, w: 5, color: '#bfe9ff' });
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.25, r0: 6, r1: 30, w: 4, color: '#ffc83d' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rng() * 0.4, sp = 160 + rng() * 120;
    push(fx, { x: ev.x + Math.cos(a) * 24, y: ev.y + Math.sin(a) * 24, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.3,
      size: 3 + rng() * 2, color: '#d8f3ff', kind: 'blob', drag: 6 });
  }
}

export function emitDash(fx, ev, rng = Math.random) {
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.25, r0: 14, r1: 50, w: 6, color: '#ffffff' });
  for (let i = 0; i < 8; i++) {
    const a = Math.atan2(-ev.dy, -ev.dx) + (rng() - 0.5) * 1.4, sp = 200 + rng() * 260;
    push(fx, { x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.25, size: 4, color: '#e8f6ff', kind: 'spark', drag: 6 });
  }
}

/** Crate splinters or piñata confetti. */
export function emitPropBreak(fx, ev, rng = Math.random) {
  const pin = ev.kind === 'pinata';
  const cols = pin ? ['#ff5ce1', '#ffd23f', '#3fd9ff', '#a65bff', '#5fe36b'] : ['#9a6a3a', '#c48a4a', '#6b4422', '#ffd23f'];
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.35, r0: 20, r1: pin ? 160 : 90, w: 8, color: pin ? '#ff9cf0' : '#fff2b3' });
  for (let i = 0; i < (pin ? 40 : 16); i++) {
    const a = rng() * Math.PI * 2, sp = 180 + rng() * (pin ? 520 : 300);
    push(fx, { x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.6 + rng() * 0.5,
      size: pin ? 5 + rng() * 5 : 6 + rng() * 6, color: cols[i % cols.length], kind: 'shard', drag: 3, rot: rng() * 6.28, spin: (rng() - 0.5) * 24 });
  }
  fx.shake = Math.min(14, fx.shake + (pin ? 8 : 4));
}

export function emitRespawn(fx, ev) {
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.5, r0: 30, r1: 450, w: 14, color: '#bfe9ff' });
  fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.3, r0: 10, r1: 90, w: 0, color: '#ffffff', fill: true });
  fx.shake = Math.min(14, fx.shake + 10);
}

export function updateEffects(fx, dt) {
  const parts = fx.parts;
  let j = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    p.t += dt;
    if (p.t >= p.life) continue;
    const d = Math.exp(-p.drag * dt);
    p.vx *= d; p.vy *= d;
    p.x += p.vx * dt; p.y += p.vy * dt;
    parts[j++] = p;
  }
  parts.length = j;
  fx.rings = fx.rings.filter((r) => (r.t += dt) < r.life);
  fx.texts = fx.texts.filter((tx) => (tx.t += dt) < tx.life);
  fx.shake = Math.max(0, fx.shake - dt * 40);
}

/** Records recent world positions of each blade; forgets blades that no longer exist. */
export function updateTrails(fx, positions, time) {
  const seen = new Set();
  for (const b of positions) {
    seen.add(b.id);
    let tr = fx.trails.get(b.id);
    if (!tr) { tr = []; fx.trails.set(b.id, tr); }
    tr.push({ x: b.x, y: b.y, t: time });
    while (tr.length && time - tr[0].t > TRAIL_TIME) tr.shift();
    if (tr.length > 40) tr.splice(0, tr.length - 40);
  }
  for (const id of fx.trails.keys()) if (!seen.has(id)) fx.trails.delete(id);
}

/** Shift everything by (dx,dy) when the warrior wraps around the world edge. */
export function shiftEffects(fx, dx, dy) {
  for (const p of fx.parts) { p.x += dx; p.y += dy; }
  for (const r of fx.rings) { r.x += dx; r.y += dy; }
  for (const tx of fx.texts) { tx.x += dx; tx.y += dy; }
  for (const tr of fx.trails.values()) for (const q of tr) { q.x += dx; q.y += dy; }
}

export function clearEffects(fx) { fx.parts.length = 0; fx.rings.length = 0; fx.texts.length = 0; fx.shake = 0; fx.trails.clear(); }
