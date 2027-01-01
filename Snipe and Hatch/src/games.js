// Three quick mini games on the island next to the base. Each one pays cash and clovers. They run inside the same 3D scene as the walk.
import { MINIS } from './data.js';
import * as P from './save.js';
import { Geo } from './kit.js';
import { BY, ROWS } from './base.js';
const R = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), back = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), ease = t => t * t * (3 - 2 * t);
const GX = -67, AX = -79, AZ = 42, TX = -55, TZ = 47.5;
const leafs = (g, z, d, c, o) => { for (const [x, y] of [[-.55, .5], [.55, .5], [-.55, -.45], [.55, -.45]]) g.box(x, y, z, 1, .9, d, c, o); g.box(0, -1.15, z, .26, .7, d * .8, '#2f8f28', o); };
const MODEL = {
  target(k) {
    const g = new Geo(), C = [['#ffffff', '#ff4d4d', '#ffffff', '#ff4d4d'], ['#ffb21c', '#fff0a0', '#ffb21c', '#fff6c8'], ['#ffffff', '#46c02a', '#eaffdc', '#46c02a'], ['#2b2440', '#ff4d4d', '#2b2440', '#2b2440']][k], o = k === 1 ? { k: 2 } : {};
    [2.7, 2.05, 1.4].forEach((w, i) => { g.box(0, 0, i * .12, w, w * .68, .3, C[i], o); g.box(0, 0, i * .12 + .025, w * .68, w, .3, C[i], o); }); g.box(0, -1.7, -.05, .3, 1, .2, '#c4733a');
    if (k === 0 || k === 1) g.box(0, 0, .4, .6, .6, .2, C[3], o); if (k === 2) { const l = new Geo(); leafs(l, .44, .16, '#2fb52a'); g.p.push(...l.p.map((v, i) => i % 3 < 2 ? v * .62 : v)); const b = g.n.length / 3; g.n.push(...l.n); g.c.push(...l.c); g.f.push(...l.f); g.k.push(...l.k); g.l.push(...l.l); g.i.push(...l.i.map(v => v + b)); }
    if (k === 3) { for (const a of [-.785, .785]) g.box(0, 0, .42, 1.7, .4, .2, '#ff4d4d', { r: [0, 0, a], k: 2 }); } return g.build(1);
  },
  coin() { const g = new Geo(); g.box(0, 0, 0, 1.5, 1.05, .32, '#ffb21c', { k: 2 }); g.box(0, 0, 0, 1.05, 1.5, .38, '#ffb21c', { k: 2 }); g.box(0, 0, 0, .5, .8, .5, '#fff3b0', { k: 2 }); return g.build(1); },
  clover() { const g = new Geo(); leafs(g, 0, .4, '#46d02c', { k: 2 }); return g.build(1); },
  gem() { const g = new Geo(); g.box(0, 0, 0, 1.3, 1.3, 1.3, '#59e8ff', { r: [.6, .78, 0], k: 2 }); g.box(0, 0, 0, 1, 1, 1, '#ffffff', { r: [.2, .3, .7], k: 2 }); return g.build(1); },
  spot(c) { const g = new Geo(); for (const [z, w, d] of [[0, 2.2, 1.5], [.925, 1.5, .35], [-.925, 1.5, .35]]) g.box(0, 0, z, w, .04, d, c, { k: 2 }); return g.build(1); },
};
export class Mini {
  constructor(hunt, k) {
    this.h = hunt; this.v = hunt.v; this.k = k; this.d = MINIS[k]; this.phase = 'count'; this.t = 0; this.n = 4; this.left = this.d.time; this.score = 0; this.combo = 0; this.top = 0; this.items = []; this.next = 0; this.cool = 0; this.stun = 0; this.kick = 0; this.hx = 0; this.age = 0; const m = hunt.me; m.vx = m.vz = m.vy = m.y = m.amp = 0;
    if (k === 'g0') { m.x = GX; m.z = 17.8; m.yaw = Math.PI; } if (k === 'g1') { m.x = AX; m.z = AZ; m.yaw = 0; } if (k === 'g2') { m.x = TX; m.z = 29; m.yaw = 0; this.deal(); }
  }
  get mult() { return this.k === 'g2' ? 1 : Math.min(4, 1 + Math.floor(this.combo / 6)); }
  mesh(k, a) { return this.v.herd.mesh('m' + k + (a === undefined ? '' : a), () => MODEL[k](a)); }
  win(v, x, y, z) { this.combo++; this.top = Math.max(this.top, this.combo); const n = v * this.mult; this.score += n; const s = this.v.project(x, y, z); this.h.emit('mhit', { n, x: s[0], y: s[1], v, combo: this.combo, mult: this.mult, up: this.combo % 6 === 0 && this.combo < 19 }); }
  bad(x, y, z, n = 4) { this.combo = 0; this.score = Math.max(0, this.score - n); this.v.shake = .8; const s = this.v.project(x, y, z); this.h.emit('mbad', { n, x: s[0], y: s[1] }); }
  end() { if (this.phase === 'end') return; this.phase = 'end'; this.t = 0; this.h.stick = [0, 0]; this.h.emit('mend', P.miniPay(this.k, this.score)); }
  update(dt) {
    this.t += dt; this.age += dt; const h = this.h, v = this.v, m = h.me;
    if (this.phase === 'count') { const n = Math.max(0, 3 - Math.floor(this.t / .55)); if (n !== this.n) { this.n = n; h.emit('mcount', n); } if (n === 0) { this.phase = 'play'; this.t = 0; } }
    if (this.phase === 'play' && this.d.time) { const a = this.left; this.left = Math.max(0, a - dt); if (Math.ceil(a) !== Math.ceil(this.left) && this.left < 4 && this.left > 0) h.emit('mtick'); if (!this.left) this.end(); }
    this[this.k](dt, this.phase === 'play');
    v.man.position.set(m.x, BY + .12 + Math.abs(Math.sin(m.ph)) * m.amp * .22, m.z); v.man.rotation.set(-this.kick * .12, m.yaw + (this.stun > 0 ? Math.sin(this.age * 40) * .2 : 0), 0); v.man.scale.setScalar(1.25); v.step(m.ph, m.amp); v.glider.visible = false; v.arrow.visible = false; this.kick = Math.max(0, this.kick - dt * 7);
  }
  tap(x, y) { if (this.phase === 'play') { if (this.k === 'g0') this.shoot(x, y); if (this.k === 'g2') this.pick(x, y); } }
  cam(x, y, z, lx, ly, lz, dt, fov = 60) { const h = this.h, q = Math.min(1, dt * 6); h.cp.lerp(h.tmp.set(x, y, z), q); h.cl.lerp(h.tmp.set(lx, ly, lz), q); this.fov = fov; this.v.focus(lx, BY, lz, 30); }

  // Target Gallery: tap what slides and pops along the shelves
  g0(dt, on) {
    const v = this.v, q = 1 - this.left / this.d.time; this.cam(GX, BY + 7.6, 27.5, GX, BY + 6.1, 2, dt); this.cool -= dt; this.next -= dt;
    if (on && this.next <= 0) { this.next = R(.85, .6) - q * .34; const r = Math.floor(R(4)), W = 6 + r * .9, k = R() < .14 + q * .06 ? 3 : R() < .13 ? 1 : R() < .16 ? 2 : 0, slide = R() < .55, d = R() < .5 ? 1 : -1, x = slide ? -d * (W + 3) : R(W - 1, 1 - W); if (slide || !this.items.some(o => o.r === r && Math.abs(o.x - x) < 3.2)) this.items.push({ r, k, x, W, vx: slide ? d * (R(5.4, 3.4) + q * 3 + (k === 1 ? 2 : 0)) : 0, l: slide ? 9 : 2 - q * .6, a: 0, hit: 0 }); }
    for (const o of this.items) { o.a += dt; o.x += o.vx * dt; if (o.hit) o.hit += dt * 5; const [z, y] = ROWS[o.r], s = Math.min(1, o.a * 6, (o.l - o.a) * 7); if (s < 0 || Math.abs(o.x) > o.W + 3.2 || o.hit > 2) { o.dead = 1; continue; } v.herd.add(this.mesh('target', o.k), GX + o.x, BY + y + 1.65 - (1 - s) * 1.2 + (o.vx ? Math.abs(Math.sin(o.a * 7)) * .18 : 0), z, 1.12, o.hit ? o.hit * 5 : Math.sin(o.a * 3) * .1, 0, 0, 0, o.hit ? Math.max(0, 1.2 - o.hit) : 0, Math.max(.04, o.hit ? 1 - o.hit * .48 : s)); }
    this.items = this.items.filter(o => !o.dead);
  }
  shoot(x, y) {
    if (this.cool > 0) return; this.cool = .13; const v = this.v, m = this.h.me; let b = null, bd = 1e9; for (const o of this.items) { if (o.hit) continue; const [z, h] = ROWS[o.r], c = v.project(GX + o.x, BY + h + 1.65, z), e = v.project(GX + o.x + 1.5, BY + h + 1.65, z), d = Math.hypot(c[0] - x, c[1] - y); if (d < Math.max(50, (e[0] - c[0]) * 1.3) && d < bd) { bd = d; b = o; } }
    const tx = b ? b.x : (x - 360) / 360 * 8, z = b ? ROWS[b.r][0] : -8, ty = b ? ROWS[b.r][1] + 1.65 : clamp(7 + (640 - y) / 640 * 14, 1, 15); m.yaw = Math.atan2(tx + GX - m.x, z - m.z); this.kick = 1; const sx = m.x + Math.sin(m.yaw) * 4.4, sz = m.z + Math.cos(m.yaw) * 4.4; for (let i = 0; i < 12; i++) { const t = i / 12; v.bit(sx + (GX + tx - sx) * t, BY + 2.6 + (ty - 2.6) * t, sz + (z - sz) * t, 0, 0, 0, i % 2 ? '#3dffe0' : '#ffffff', .16 + t * .1, .2, 0); }
    this.h.emit('mshot'); const X = GX + tx, Y = BY + ty; if (!b) { this.combo = 0; v.burst(X, Y, z + .4, 6, ['#ffffff'], 4, .2, .4); return; }
    b.hit = .01; v.burst(X, Y, z + .5, 18, [['#ff4d4d', '#ffffff'], ['#ffd23f', '#fff6b0'], ['#46d02c', '#ffffff'], ['#2b2440', '#ff4d4d']][b.k], 9, .4, .7); if (b.k === 3) this.bad(X, Y, z); else this.win([1, 3, 2][b.k], X, Y, z);
  }

  // Clover Rain: run under what falls, stay out of the red spots
  g1(dt, on) {
    const h = this.h, v = this.v, m = h.me, q = 1 - this.left / this.d.time; this.cam(AX, BY + 18.5, AZ + 21, AX, BY + 2.4, AZ - .6, dt); this.stun = Math.max(0, this.stun - dt);
    let jx = h.stick[0] + h.keys[0], jy = h.stick[1] + h.keys[1]; const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; } if (this.stun || this.phase === 'end') jx = jy = 0; const k = Math.min(1, dt * 13); m.vx += (jx * 16 - m.vx) * k; m.vz += (-jy * 16 - m.vz) * k; m.x += m.vx * dt; m.z += m.vz * dt; const dx = m.x - AX, dz = m.z - AZ, d = Math.hypot(dx, dz); if (d > 7.4) { m.x = AX + dx / d * 7.4; m.z = AZ + dz / d * 7.4; }
    const sp = Math.hypot(m.vx, m.vz); if (sp > 1) { let a = Math.atan2(m.vx, m.vz) - m.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); m.yaw += a * Math.min(1, dt * 14); } m.ph += sp * dt * .82; m.amp += (Math.min(1, sp / 11) - m.amp) * k;
    this.next -= dt; if (on && this.next <= 0) { this.next = R(.62, .42) - q * .22; const a = R(6.28), r = Math.sqrt(R()) * 7, k = R() < .2 + q * .16 ? 3 : R() < .08 ? 2 : R() < .5 ? 1 : 0; let x = Math.cos(a) * r, z = Math.sin(a) * r; if (k === 3 && R() < .5) { x = clamp(m.x - AX + R(1.5, -1.5), -6, 6); z = clamp(m.z - AZ + R(1.5, -1.5), -6, 6); } this.items.push({ n: this.made = (this.made || 0) + 1, k, x: AX + x, z: AZ + z, y: 19, vy: k === 3 ? 11 + q * 5 : 8 + q * 5, a: R(6) }); }
    for (const o of this.items) {
      o.a += dt; o.y -= o.vy * dt; const near = Math.hypot(o.x - m.x, o.z - m.z), bad = o.k === 3; v.herd.add(this.mesh('spot', bad ? '#ff3f3f' : '#2c8f26'), o.x, BY + (bad ? .43 : .36) + (o.n % 4) * .015, o.z, (bad ? 1.35 : .85) * (1.25 - o.y / 32), 0);
      if (o.y < 4.2 && o.y > .2 && near < (bad ? 1.75 : 2.15) && this.phase !== 'end') { o.dead = 1; if (bad) { this.stun = .8; v.burst(m.x, BY + 4, m.z, 24, ['#ffe45c', '#5d5780'], 9, .4, .7); this.bad(m.x, BY + 5, m.z); } else { v.burst(o.x, BY + o.y, o.z, 12, [['#46d02c', '#d7ffd9'], ['#ffd23f', '#fff6b0'], ['#59e8ff', '#ffffff']][o.k], 7, .32, .6); this.win([1, 1, 5][o.k], o.x, BY + 4, o.z); } continue; }
      if (o.y < .6) { o.dead = 1; v.burst(o.x, BY + .5, o.z, bad ? 14 : 5, bad ? ['#ffe45c', '#5d5780'] : ['#ffffff'], bad ? 7 : 3, .28, .45); if (!bad && on) this.combo = 0; continue; }
      if (bad) v.herd.add(v.storm(), o.x, BY + o.y + .8, o.z, 1.15, Math.sin(o.a * 9) * .2); else v.herd.add(this.mesh(['clover', 'coin', 'gem'][o.k]), o.x, BY + o.y, o.z, o.k === 2 ? 1.05 : .95, o.a * 3.4, 0, 0, 0, 0, 1, .15);
    }
    this.items = this.items.filter(o => !o.dead);
  }

  // Lucky Eggs: follow the egg that hides the clover while they swap places, faster every round
  deal() { const n = this.score > 3 ? 4 : 3; this.eggs = Array.from({ length: n }, (_, i) => ({ p: i, x: this.slot(i, n), z: 0, up: 0, w: 0 })); this.win0 = Math.floor(R(n)); this.st = 'show'; this.st0 = 0; this.swaps = 3 + Math.min(7, this.score); this.sw = null; this.chosen = -1; }
  slot(i, n) { return (i - (n - 1) / 2) * (n > 3 ? 2.45 : 3.1); }
  g2(dt, on) {
    const v = this.v, E = this.eggs, n = E.length; this.cam(TX, BY + 9.4, 33.6, TX, BY + 4.6, TZ, dt); if (on) this.st0 += dt; const t = this.st0, D = Math.max(.17, .5 - this.score * .042), up = (i, on2) => { E[i].up += ((on2 ? 1 : 0) - E[i].up) * Math.min(1, dt * 11); };
    if (this.st === 'show') { E.forEach((_, i) => up(i, i === this.win0 && t > .15 && t < 1.05)); if (t > 1.4) { this.st = 'mix'; this.st0 = 0; } }
    if (this.st === 'mix') { E.forEach((_, i) => up(i, false)); if (!this.sw && this.swaps > 0) { const a = Math.floor(R(n)); let b = Math.floor(R(n - 1)); if (b >= a) b++; this.sw = [a, b, 0, E[a].x, E[b].x]; this.swaps--; this.h.emit('mswap'); } if (this.sw) { const w = this.sw; w[2] = Math.min(1, w[2] + dt / D); const e = ease(w[2]), [a, b] = w; E[a].x = w[3] + (w[4] - w[3]) * e; E[b].x = w[4] + (w[3] - w[4]) * e; E[a].z = Math.sin(e * 3.1416) * 1.5; E[b].z = -E[a].z; if (w[2] >= 1) { E[a].x = w[4]; E[b].x = w[3]; E[a].z = E[b].z = 0; this.sw = null; } } else { this.st = 'pick'; this.st0 = 0; this.h.emit('mpick'); } }
    if (this.st === 'open') {
      const ok = this.chosen === this.win0; up(this.chosen, true); if (!ok && t > .55) up(this.win0, true);
      if (t > .22 && !this.told) { this.told = 1; const o = E[ok ? this.win0 : this.chosen], x = TX + o.x, y = BY + 5; if (ok) { this.score++; this.combo++; v.burst(x, y - 1, TZ - 1, 34, ['#46d02c', '#ffd23f', '#ffffff'], 9, .35, 1); const s = v.project(x, y + 2, TZ); this.h.emit('mhit', { n: 1, x: s[0], y: s[1], v: 3, combo: this.score, mult: 1, word: this.score % 3 === 0 }); } else { v.shake = .6; const s = v.project(x, y + 2, TZ); this.h.emit('mbad', { n: 0, x: s[0], y: s[1] }); } }
      if (ok && t > 1.15) { if (this.score >= 10) this.end(); else this.deal(); } if (!ok && t > 1.7) this.end();
    }
    const y = BY + 3.2; E.forEach((o, i) => { const s = n > 3 ? .74 : .92; v.herd.add(v.egg(4), TX + o.x, y + back(clamp(o.up, 0, 1)) * 2.7, TZ - o.z, s, i * 1.3, 0, 0, 0, 0, 1 + (this.st === 'pick' ? Math.sin(this.age * 5 + i) * .025 : 0), this.st === 'pick' ? Math.sin(this.age * 6 + i * 2) * .03 : 0); if (i === this.win0 && o.up > .04) v.herd.add(this.mesh('clover'), TX + o.x, y + 1.35 + Math.sin(this.age * 4) * .1, TZ - o.z - .2, .95, Math.PI + Math.sin(this.age * 2) * .3); });
  }
  pick(x, y) { if (this.st !== 'pick') return; let b = -1, bd = 130; this.eggs.forEach((o, i) => { const s = this.v.project(TX + o.x, BY + 4.6, TZ), d = Math.hypot(s[0] - x, (s[1] - y) * .7); if (d < bd) { bd = d; b = i; } }); if (b < 0) return; this.chosen = b; this.st = 'open'; this.st0 = 0; this.told = 0; this.h.emit('mtap'); }
}
