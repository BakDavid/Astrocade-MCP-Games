// Rules of one bay. No DOM or rendering, so it can be played headlessly by the bot that checks pacing.
import { BAYS, KITCHENS, LAND, GATES, SEA, PADS, ORDER, RENOWN, STARS, STAR_PEARLS, needXp } from './data.js';
import * as P from './save.js';
const { sin, cos, min, max, hypot, abs, PI, floor } = Math, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
export const BELT = 1.35;
export const near = (a, b, r) => hypot(a.x - b[0], a.z - b[1]) < r;

export class Sim {
  constructor(bay, emit) {
    this.bay = bay; this.emit = emit || (() => {}); this.B = BAYS[bay]; this.st = P.S.bays[bay]; this.t = 0;
    this.p = { x: 1.5, z: 3.4, dir: 0, moving: false, swim: false, net: [], units: 0, carry: 0, kind: 0, stun: 0, still: 0 };
    this.k = [0, 1, 2, 3].map(s => ({ s, raw: 0, cook: 0, out: 0, stock: 0, pile: 0, serve: 0, belt: 0, line: [], ride: 0, want: this.want(s), vip: false, n: 0, front: 0 }));
    this.crew = []; this.schools = []; this.fish = []; this.tide = 0; this.nextTide = rnd(110, 80); this.legend = null; this.legendT = 14; this.payT = 0; this.bg = 0;
    this.floes = Array.from({ length: this.B.feat.floes || 0 }, (_, i) => ({ x: -9 + i * 6.4 + rnd(1.5), z: -6.5 - (i % 2) * 5 - rnd(1.5), r: 1.25 + (i % 3) * .25, a: rnd(6) }));
    this.sharks = Array.from({ length: this.B.feat.sharks || 0 }, (_, i) => ({ x: i ? 10 : -10, z: -13, dir: 0, cd: 0, hunt: 0, tx: 0, tz: -12 }));
    this.zones(); this.spawn(); this.hire(true);
  }
  open(s) { return s === 0 || P.built(this.bay, 'gate', s) > 0; }
  want(s) { return s === 3 ? 36 + 6 * this.bay : 1 + floor(rnd(3 + this.bay)); }
  // Walkable ground and water as overlapping rectangles [x0, x1, z0, z1]
  zones() {
    const X = LAND.x - 1.3, reef = P.built(this.bay, 'reef') > 0, w = this.open(2); this.seaL = w ? SEA.west : -SEA.x; this.seaR = reef ? SEA.reef : SEA.x;
    this.area = [[this.seaL, this.seaR, SEA.z, .1], [-X, X, -1, LAND.gate - .8]];
    if (this.open(1)) this.area.push([-X, X, LAND.gate + .8, LAND.end - .8], [-1.5, 1.5, LAND.gate - 2, LAND.gate + 2]);
    if (w) this.area.push([-LAND.wide + 1.3, -LAND.x - .8, -1, LAND.gate - .8], [-LAND.x - 2, -LAND.x + 2, 8.5, 11.5]);
    if (this.open(3)) this.area.push([LAND.x + .8, LAND.wide - 1.3, LAND.gate + .8, LAND.end - .8], [LAND.x - 2, LAND.x + 2, 19.5, 22.5]);
  }
  inside(x, z) { return this.area.some(a => x >= a[0] && x <= a[1] && z >= a[2] && z <= a[3]); }
  // ---- fish
  spawn() {
    const dens = window.gameConfig && window.gameConfig.fishDensity || 1;
    // Three waters: the bay, the west shore and the reef, where big and rare fish are more common
    const fill = (w, m, per, lo, hi) => { if (this.schools.some(c => c.w === w)) return; const b = this.schools.length, n = Math.round(m * per * dens), first = this.fish.length; for (let i = 0; i < m; i++) this.schools.push({ w, lo, hi, x: rnd(hi, lo), z: -2.4 - (i * (w ? 3.9 : 1.55)) % 16.2, v: (i % 2 ? 1 : -1) * rnd(1.15, .7), ph: rnd(6) }); for (let i = 0; i < n; i++) this.fish.push(this.roll({ s: b + i % m, i: first + i, x: 0, z: 0, dir: 0, grow: 1, dead: 0, hold: 0, fx: 0, fz: 0 })); for (let i = first; i < this.fish.length; i++) this.place(this.fish[i], 0); };
    fill(0, 11, 20.5, -14, 14); if (this.open(2)) fill(1, 5, 18, -28, -15); if (P.built(this.bay, 'reef')) fill(2, 5, 19, 18, 30);
  }
  roll(f) {
    const r = Math.random(), w = this.schools[f.s].w, reef = w === 2, rare = (reef ? .02 : .006) * (1 + .2 * P.gear('lure')); const many = (sp, n) => this.fish.reduce((q, o) => q + (o !== f && o.sp === sp && this.schools[o.s].w === w ? 1 : 0), 0) >= n;
    f.sp = f.s % 3 === 1 ? 1 : 0; if (r < rare) { if (!many(3, 2)) f.sp = 3; } else if (r < rare + (reef ? .1 : .035) && !many(2, reef ? 8 : w ? 3 : 6)) f.sp = 2;
    f.gold = this.tide > 0 && f.sp < 2 && Math.random() < .6; const a = rnd(6.3), q = Math.sqrt(Math.random()); f.ox = cos(a) * q * 3.6; f.oz = sin(a) * q * 1.3; f.ph = rnd(6.3); f.hold = 0; f.fx = f.fz = 0; return f;
  }
  place(f, dt) {
    const c = this.schools[f.s], w = this.t * 1.3 + f.ph, x = c.x + f.ox + sin(w) * .3 + f.fx, z = min(-1, max(SEA.z - .4, c.z + sin(this.t * .35 + c.ph) * .7 + f.oz + cos(w * .8) * .22 + f.fz));
    if (dt) { const dx = x - f.x, dz = z - f.z; if (abs(dx) < 3) { const a = Math.atan2(c.v * 1.2 + dx / dt * .5, dz / dt * .5); f.dir += Math.atan2(sin(a - f.dir), cos(a - f.dir)) * min(1, dt * 7); } } else f.dir = c.v > 0 ? PI / 2 : -PI / 2;
    f.x = x; f.z = z;
  }
  swimFish(dt) {
    for (const c of this.schools) { c.x += c.v * dt * (this.tide > 0 ? 1.35 : 1); if (c.x > c.hi) c.v = -abs(c.v); else if (c.x < c.lo) c.v = abs(c.v); }
    const p = this.p, R = this.netR(), nx = p.x + sin(p.dir) * R * .75, nz = p.z + cos(p.dir) * R * .75, fast = p.swim; this.mouth = [nx, nz, R];
    for (const f of this.fish) {
      if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0) { this.roll(f); f.grow = 0; } this.place(f, 0); continue; }
      if (f.grow < 1) f.grow = min(1, f.grow + dt * 2.2);
      const dx = f.x - nx, dz = f.z - nz, d = hypot(dx, dz) || 1;
      if (fast && d < R + 1.5) { const k = dt * (f.sp === 3 ? 2.9 : f.sp === 2 ? 1.7 : 1.1) * (d < R ? .3 : 1); f.fx += dx / d * k; f.fz += dz / d * k; } else { const k = Math.exp(-dt * .9); f.fx *= k; f.fz *= k; }
      this.place(f, dt);
      if (fast && d < R && f.grow > .6 && p.net.length < P.netCap() && p.stun <= 0) { f.hold += dt; if (f.hold >= this.B.fish[f.sp].hold) this.take(f); } else if (f.hold > 0) f.hold = max(0, f.hold - dt);
    }
  }
  netR() { return (1.35 + .055 * P.netLevel()) * (1 + .07 * P.gear('hoop')); }
  take(f) {
    const sp = this.B.fish[f.sp], units = f.gold ? 5 : sp.units, first = !P.S.album[sp.id]; this.p.net.push({ sp: f.sp, gold: f.gold, u: units }); this.p.units += units; f.dead = rnd(5, 2.5);
    P.S.fish++; P.S.album[sp.id] = (P.S.album[sp.id] || 0) + 1; let done = P.order('fish'); if (f.sp === 2) done = P.order('big') || done; if (f.sp === 3) done = P.order('rare') || done; if (f.gold) done = P.order('gold') || done;
    this.emit('catch', { f, sp, first, full: this.p.net.length >= P.netCap() }); if (done) this.emit('order'); P.touch();
  }
  // ---- today's legend: stay close while it dashes about
  doLegend(dt) {
    const p = this.p;
    if (!this.legend) { if (!P.legendHere(this.bay) || (this.bay === 0 && !this.st.b[1])) return; this.legendT -= dt; if (this.legendT > 0) return; this.legend = { x: -14, z: -11, dir: PI / 2, tx: 0, tz: -9, hp: 1, dash: 0, r: 2.6 }; this.emit('legend', this.B.fish[4]); return; }
    const l = this.legend; l.dash -= dt; const dx = l.tx - l.x, dz = l.tz - l.z, d = hypot(dx, dz), close = p.swim && hypot(p.x - l.x, p.z - l.z) < this.netR() + l.r;
    if (d < 1 || l.dash <= 0) { l.dash = close ? rnd(1.7, 1.1) : rnd(4, 2.5); l.tx = rnd(12, -12); l.tz = rnd(-4, -16); }
    const v = close ? 3.9 : 2, a = Math.atan2(dx, dz); l.dir += Math.atan2(sin(a - l.dir), cos(a - l.dir)) * min(1, dt * 3.4); l.x += sin(l.dir) * v * dt; l.z = min(-3, max(-17, l.z + cos(l.dir) * v * dt));
    l.hp = min(1, l.hp + (close ? -.12 : .025) * dt); l.close = close;
    if (l.hp <= 0) { const sp = this.B.fish[4], first = !P.S.album[sp.id]; P.S.album[sp.id] = (P.S.album[sp.id] || 0) + 1; P.S.leg = P.today(); P.S.fish++; const pearls = first ? 20 : 12; P.S.pearls += pearls; this.legend = null; P.touch(); this.emit('legendCaught', { sp, first, pearls, x: l.x, z: l.z }); }
  }
  doSharks(dt) {
    const p = this.p;
    for (const s of this.sharks) {
      s.cd -= dt; const d = hypot(p.x - s.x, p.z - s.z); if (s.cd <= 0 && p.swim && p.net.length > 3 && d < 6) { s.hunt = 1; s.tx = p.x; s.tz = p.z; } else { s.hunt = 0; if (hypot(s.tx - s.x, s.tz - s.z) < 1.2) { s.tx = rnd(13, -13); s.tz = rnd(-5, -17); } }
      const a = Math.atan2(s.tx - s.x, s.tz - s.z), v = s.hunt ? 3.7 : 1.9; s.dir += Math.atan2(sin(a - s.dir), cos(a - s.dir)) * min(1, dt * 2.6); s.x += sin(s.dir) * v * dt; s.z = min(-2.6, s.z + cos(s.dir) * v * dt);
      if (s.hunt && d < 1.5) { const lost = p.net.splice(0, Math.ceil(p.net.length * .35)); p.units = p.net.reduce((n, f) => n + f.u, 0); p.stun = .7; s.cd = 9; s.tx = -s.x; s.tz = -16; this.emit('bite', { n: lost.length, x: p.x, z: p.z }); }
    }
  }
  // ---- captain
  move(dt, mx, mz) {
    const p = this.p, m = hypot(mx, mz); p.stun -= dt; p.moving = m > .08 && p.stun <= 0; const was = p.swim; p.swim = p.z < -.35;
    if (p.moving) {
      const v = (p.swim ? 5 : 6) * (1 + .06 * P.gear('fins')) * (window.gameConfig && window.gameConfig.walkSpeed || 1) * min(1, m); const nx = p.x + mx / m * v * dt, nz = p.z + mz / m * v * dt; if (this.inside(nx, nz)) { p.x = nx; p.z = nz; } else if (this.inside(nx, p.z)) p.x = nx; else if (this.inside(p.x, nz)) p.z = nz; const a = Math.atan2(mx, mz); p.dir += Math.atan2(sin(a - p.dir), cos(a - p.dir)) * min(1, dt * 12); p.still = 0;
    } else p.still += dt;
    if (this.B.feat.current && p.z < -7 && p.z > -12.5) p.x += dt * 1.5;
    if (was !== p.swim) this.emit(p.swim ? 'dive' : 'land', p);
    const push = (x, z, r) => { const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz) || .01; if (d < r) { p.x = x + dx / d * r; p.z = z + dz / d * r; } };
    for (const f of this.floes) push(f.x, f.z, f.r + .6); for (let s = 0; s < 4; s++) if (this.open(s)) push(...KITCHENS[s].pit, 1.15);
    if (!this.inside(p.x, p.z)) { let bd = 1e9, bx = 0, bz = 0; for (const a of this.area) { const x = max(a[0], min(a[1], p.x)), z = max(a[2], min(a[3], p.z)), d = hypot(x - p.x, z - p.z); if (d < bd) { bd = d; bx = x; bz = z; } } p.x = bx; p.z = bz; }
  }
  act(dt) {
    const p = this.p;
    for (const k of this.k) {
      if (!this.open(k.s)) continue; const L = KITCHENS[k.s];
      if (p.net.length && near(p, L.pit, 2.5) && k.raw < this.rawCap(k.s)) { p.drop = (p.drop || 0) + dt * max(16, p.net.length * 2.2); while (p.drop >= 1 && p.net.length) { p.drop--; const f = p.net.pop(); p.units -= f.u; k.raw += f.u; this.emit('drop', { s: k.s, f }); } }
      const cap = this.carryCap();
      if (k.out >= 1 && near(p, L.tray, 1.5) && (!p.carry || p.kind === k.s) && p.carry < cap && !(P.built(this.bay, 'belt', k.s) && k.stock > 15)) { const n = min(cap - p.carry, k.out, this.beat('pick', dt, max(14, k.out))); if (n >= 1) { p.kind = k.s; p.carry += floor(n); k.out -= floor(n); this.emit('pick', { s: k.s, n: floor(n) }); } }
      if (p.carry && p.kind === k.s && near(p, [L.counter[0] - L.side * 1.3, L.counter[1]], 1.7)) { const n = min(p.carry, this.beat('give', dt, max(14, p.carry * 1.6))); if (n >= 1) { p.carry -= floor(n); k.stock += floor(n); this.emit('give', { s: k.s, n: floor(n) }); } }
      if (k.pile > 0 && (near(p, L.cash, 1.5) || P.built(this.bay, 'cashier'))) { const auto = !near(p, L.cash, 1.5); k.pt = (k.pt || 0) + dt; if (k.pt > (auto ? 1.1 : .07)) { k.pt = 0; const n = Math.ceil(auto ? k.pile : max(k.pile * .3, min(k.pile, this.B.price[0] * 3))); k.pile -= min(n, k.pile); P.S.cash += n; this.emit('cash', { s: k.s, n, auto }); } }
    }
    // Standing on a pad pays for it, faster the longer you stay
    const pad = this.pads().find(q => near(p, q.at, 1.05)); if (!pad || (p.still < .12 && !near(p, pad.at, .6))) { this.payT = 0; return; }
    const left = pad.cost - pad.paid; if (P.S.cash <= 0 || left <= 0) return; this.payT += dt;
    const n = min(left, floor(P.S.cash), Math.ceil(pad.cost * dt * min(2.2, .55 + this.payT * 1.6))); if (n <= 0) return; P.S.cash -= n; this.st.paid[pad.i] = pad.paid + n; this.emit('pay', { pad, n, f: (pad.paid + n) / pad.cost }); if (pad.paid + n >= pad.cost) this.build(pad);
  }
  beat(k, dt, rate) { const a = (this['_' + k] || 0) + dt * rate, n = floor(a); this['_' + k] = a - n; return n; }
  rawCap(s) { return 70 + 6 * P.netCap() + 80 * P.built(this.bay, 'cook', s); }
  carryCap() { return Math.round(16 + P.netCap() * 1.5); }
  scale() { return this.B.price[0] / 2 * this.B.grow; }
  pads() {
    const out = [], b = this.st.b, most = b[4] ? 3 : 2;
    for (const i of ORDER) { const q = PADS[i]; if (out.length >= most || (!b[4] && i > 4)) break; if (b[i] || (q.k === 'ship' && this.bay === BAYS.length - 1) || (q.s && q.k !== 'gate' && !this.open(q.s)) || (q.s === 3 && !this.open(1)) || out.some(o => o.at[0] === q.at[0] && o.at[1] === q.at[1])) continue; out.push({ ...q, i, cost: Math.round(q.cost * this.scale()), paid: this.st.paid[i] || 0 }); }
    if (!out.length || (b[17] && out.length < most)) out.push({ ...RENOWN, i: 99, cost: Math.round(RENOWN.cost * this.scale() * Math.pow(1.32, this.st.ren)), paid: this.st.paid[99] || 0 });
    return out;
  }
  build(pad) {
    delete this.st.paid[pad.i]; if (pad.i === 99) this.st.ren++; else this.st.b[pad.i] = 1; if (P.order('pad')) this.emit('order');
    if (pad.k === 'tower') P.S.pearls += 10; if (pad.k === 'ship' && P.S.bays.length === this.bay + 1) P.S.bays.push(P.newBay()); if (pad.k === 'gate' || pad.k === 'reef') { this.zones(); this.spawn(); } this.hire(); P.touch(); this.emit('build', pad);
  }
  // ---- crew
  hire(first) {
    for (let s = 0; s < 4; s++) { const have = this.crew.filter(c => c.s === s).length; for (let i = have; i < P.built(this.bay, 'fisher', s); i++) this.crew.push({ s, x: s === 2 ? -11 : first ? rnd(6, -6) : s === 3 ? 11 : s ? 6 : -7.2, z: first ? -4 - i * 3 : s === 3 || s === 1 ? 24 : 2, dir: PI, load: 0, mode: 0, path: null, wait: 0, i: this.crew.length, sp: 0 }); }
  }
  doCrew(dt) {
    const v = P.crewSpeed() * dt;
    for (const c of this.crew) {
      const cap = P.crewLoad(this.bay, c.s), L = KITCHENS[c.s]; c.swim = c.z < -.35;
      if (c.wait > 0) { c.wait -= dt; if (c.mode === 1) { c.load = min(cap, c.load + dt * cap / 1.6); c.dir += dt * 1.6; for (const f of this.fish) if (f.dead <= 0 && f.sp < 2 && hypot(f.x - c.x, f.z - c.z) < 1.5 && Math.random() < dt * 5) { f.dead = rnd(4, 2); c.sp = f.sp; } } if (c.mode === 0 && c.load > 0) { const k = this.k[c.s], n = min(c.load, dt * cap / .5); if (k.raw < this.rawCap(c.s) + 40) { c.load = max(0, c.load - n); k.raw += n; if (Math.random() < dt * 14) this.emit('drop', { s: c.s, f: { sp: c.sp }, x: c.x, z: c.z }); } } if (c.wait > 0) continue; if (c.mode === 0) c.load = 0; c.path = null; }
      if (!c.path) { if (c.mode === 0) { c.mode = 1; const q = [c.s === 2 ? rnd(-11, -25) : rnd(9, -9), rnd(-3.5, -9)]; c.path = [[[-1.2, 1.5], q], [[1.4, 15.5], [1.4, 12], [2.6, 1], q], [[-15.5, 1.5], q], [[11, 20.3], [7, 20.3], [1.4, 15.5], [1.4, 12], [2.6, 1], q]][c.s]; if (c.z < 0) c.path = [q]; } else { c.mode = 0; const at = [L.pit[0] + .6 - c.i % 2, L.pit[1] - 2]; c.path = [[[-3.5, .6], at], [[2.6, .5], [-1.2, 11], [-1.2, 15.5], [L.pit[0] - 1.9, L.pit[1] - .6]], [[L.pit[0], .6], at], [[2.6, .5], [-1.2, 11], [-1.2, 15.5], [6.8, 20.4], [11, 20.4], [L.pit[0] - 1.9, L.pit[1] - .4]]][c.s]; } }
      const q = c.path[0], dx = q[0] - c.x, dz = q[1] - c.z, d = hypot(dx, dz); if (d < v + .05) { c.x = q[0]; c.z = q[1]; c.path.shift(); if (!c.path.length) c.wait = c.mode === 1 ? 1.6 : .55; } else { c.x += dx / d * v; c.z += dz / d * v; if (c.z < 0) for (const f of this.floes) { const ex = c.x - f.x, ez = c.z - f.z, e = hypot(ex, ez) || .01, m = f.r + .75; if (e < m) { c.x = f.x + ex / e * m - ez / e * v * .7; c.z = f.z + ez / e * m + ex / e * v * .7; if (hypot(q[0] - f.x, q[1] - f.z) < m + .3) c.path[0] = [c.x, c.z]; } } const a = Math.atan2(dx, dz); c.dir += Math.atan2(sin(a - c.dir), cos(a - c.dir)) * min(1, dt * 9); }
    }
  }
  // ---- kitchens and guests
  doKitchens(dt) {
    for (const k of this.k) {
      if (!this.open(k.s)) continue; k.hot = k.raw >= 1;
      if (k.raw >= 1 && k.out < 240) { // The last portions cook slower, so a small supply gives a steady stream instead of bursts and gaps
        k.cook += dt * min(P.cookRate(this.bay, k.s), .9 + .3 * this.bay + k.raw * .3) * (this.p.net.length || !near(this.p, KITCHENS[k.s].pit, 2.6) ? 1 : 1.6); const n = min(floor(k.cook), floor(k.raw)); if (n > 0) { k.cook -= n; k.raw -= n; k.out += n; this.emit('cook', { s: k.s, n }); } } else k.cook = min(k.cook, 1);
      // Portions ride the belt in small stacks, so the flow stays visible however little there is
      if (P.built(this.bay, 'belt', k.s)) {
        k.belt += dt; if (k.out >= 1 && k.belt > (k.out < 4 ? .42 : .24) && k.stock + k.ride < 60) { const n = min(floor(k.out), 1 + floor(k.out / 5), 8); k.belt = 0; k.out -= n; k.ride += n; k.line.push({ u: 0, n }); }
        for (const q of k.line) q.u += dt / BELT; while (k.line.length && k.line[0].u >= 1) { const q = k.line.shift(); k.ride -= q.n; k.stock += q.n; }
      }
      // A guest waits for the whole order, or takes what there is after a moment
      k.serve -= dt; k.late = k.stock >= 1 && k.serve <= 0 ? (k.late || 0) + dt : 0;
      if (k.stock >= 1 && k.serve <= 0 && (k.stock >= k.want || k.s === 3 || k.vip || k.late > 1.6)) {
        const n = min(k.want, floor(k.stock)); k.stock -= n; k.want -= n; k.serve = .1; const pay = n * P.price(this.bay, k.s) * (k.vip ? 3 : 1); k.pile += pay; P.S.served += n; this.st.served += n; P.addXp(n * (1 + k.s) * (1 + .35 * this.bay));
        if (k.want <= 0) { const vip = k.vip; k.n++; k.serve = .3; if (k.s === 3) k.serve = 3.4; k.vip = k.s < 3 && k.n % 45 === 30; k.want = k.vip ? 24 + 12 * this.bay : this.want(k.s); let done = P.order('serve'); if (vip) { P.S.pearls++; done = P.order('vip') || done; } this.emit('served', { s: k.s, vip }); if (k.s === 3) k.gone = 3.4; if (done) this.emit('order'); }
      }
    }
    while (P.S.xp >= needXp(P.S.lvl)) { P.S.xp -= needXp(P.S.lvl); P.S.lvl++; const pearls = 2 + (P.S.lvl % 5 === 0 ? 5 : 0); P.S.pearls += pearls; P.touch(); this.emit('level', { lvl: P.S.lvl, pearls }); }
    if (this.st.star < STARS.length && this.st.served >= STARS[this.st.star]) { const pearls = STAR_PEARLS[this.st.star++]; P.S.pearls += pearls; P.touch(); this.emit('star', { n: this.st.star, pearls }); }
  }
  step(dt, mx = 0, mz = 0) {
    this.t += dt; this.move(dt, mx, mz); this.swimFish(dt); this.act(dt); this.doCrew(dt); this.doKitchens(dt); this.doSharks(dt); this.doLegend(dt);
    if (this.tide > 0) { this.tide -= dt; if (this.tide <= 0) { for (const f of this.fish) if (f.gold) f.gold = false; this.nextTide = rnd(210, 160); this.emit('tideEnd'); } }
    else if (this.st.b[1]) { this.nextTide -= dt; if (this.nextTide <= 0) { this.tide = 22; for (const f of this.fish) if (f.sp < 2 && Math.random() < .6) f.gold = true; this.emit('tide'); } }
    this.bg += dt; if (this.bg > 1) { let r = 0; P.S.bays.forEach((_, i) => { if (i !== this.bay) r += P.autoRate(i); }); P.S.cash += r * .35 * this.bg; this.bg = 0; }
  }
  // Which yard a point is in: 0 and 1 in the middle, 2 west, 3 east. Water counts as the yard whose shore it touches.
  yard(x, z) { return z < LAND.gate ? (x < -LAND.x ? 2 : 0) : x > LAND.x ? 3 : 1; }
  // Straight line, or the next gate on the way
  route(at) {
    const p = this.p, to = this.yard(at[0], at[1]); let from = this.yard(p.x, p.z); if (p.z < .5 && (to === 0 || to === 2)) return at; if (p.z < .5) from = 0; if (at[1] < 0 && from !== 1 && from !== 3) return at; if (from === to) return at;
    const g = from === 2 || (from === 0 && to === 2) ? GATES[1] : from === 3 || (from === 1 && to === 3) ? GATES[2] : GATES[0], d = from === g.a ? 1 : -1, off = g.x ? p.x - g.at[0] : p.z - g.at[1], c = abs(off) > 1.2; const o = c ? 0 : off * .5, m = (c ? -1.6 : 1.4) * d;
    return g.x ? [g.at[0] + o, g.at[1] + m] : [g.at[0] + m, g.at[1] + o];
  }
  // Where a sensible captain would go next. Drives the guide arrow, and the bot that checks pacing.
  guide() {
    const p = this.p, S = P.S, cap = P.netCap(), pads = this.pads(), can = pads.find(q => q.cost - q.paid <= S.cash), L = KITCHENS;
    if (p.carry) return { at: [L[p.kind].counter[0] - L[p.kind].side * 1.3, L[p.kind].counter[1]], k: 'counter' };
    const full = p.net.length >= cap * .97 || (p.net.length > cap * .3 && this.sharks.some(q => q.hunt)); if (p.net.length && (full || !p.swim)) { let s = 0, best = 1e9; for (const k of this.k) { if (!this.open(k.s)) continue; const v = (k.raw + k.out * .5) / P.cookRate(this.bay, k.s) / (1 + k.s * .6) + hypot(L[k.s].pit[0] - p.x, L[k.s].pit[1] - p.z) * .25; if (v < best) { best = v; s = k.s; } } const at = L[s].pit; return { at: [at[0], at[1] - 1.7], k: 'pit' }; }
    if (!p.swim || !p.net.length) {
      if (can) return { at: can.at, k: 'pad' };
      for (const k of this.k) if (this.open(k.s) && k.pile > 0 && !P.built(this.bay, 'cashier') && (k.pile + S.cash >= min(...pads.map(q => q.cost - q.paid)) || k.pile > S.cash * .5 + 8)) return { at: L[k.s].cash, k: 'cash' };
      for (const k of [...this.k].reverse()) if (this.open(k.s) && !P.built(this.bay, 'belt', k.s)) { if (k.out >= min(10, this.carryCap()) || (k.out >= 1 && k.raw < 1)) return { at: L[k.s].tray, k: 'tray' }; if (k.raw >= 1 && k.out + k.raw >= 8 && p.z > 1) return { at: L[k.s].tray, k: 'tray', wait: true }; }
    }
    let best = this.schools[0], bd = 1e9; for (const c of this.schools) { const d = hypot(c.x - p.x, c.z - p.z) + (c.x > this.seaR - 1.5 || c.x < this.seaL + 1.5 ? 25 : 0); if (d < bd) { bd = d; best = c; } } return { at: [best.x, min(-2, best.z)], k: 'fish' };
  }
}
