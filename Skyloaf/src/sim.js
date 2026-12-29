// Rules of one island chain. No DOM or rendering, so it can be played headlessly by the bot that checks pacing.
import { BAYS, PADS, ORDER, RENOWN, STARS, STAR_PEARLS, needXp } from './data.js';
import { use, KITCHENS, ISLANDS, BRIDGES, FIELDS, PLAN, AT, PARENT } from './layout.js';
import * as P from './save.js';
const { sin, cos, min, max, hypot, abs, PI, floor, ceil } = Math, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const turn = (from, to, k) => from + Math.atan2(sin(to - from), cos(to - from)) * min(1, k), clamp = (v, a, b) => max(a, min(b, v));
export const BELT = 1.35, SWING = .36, GUST = 5.5;
export const near = (a, b, r) => hypot(a.x - b[0], a.z - b[1]) < r;

export class Sim {
  constructor(bay, emit) {
    use(bay); this.bay = bay; this.emit = emit || (() => {}); this.B = BAYS[bay]; this.st = P.S.bays[bay]; this.t = 0;
    const S0 = KITCHENS[0]; this.p = { x: S0.tray[0], z: S0.tray[1] + 2.2, dir: PI, moving: false, swim: false, net: [], units: 0, carry: 0, kind: 0, stun: 0, still: 0, swing: 0, cut: true };
    this.k = [0, 1, 2, 3].map(s => ({ s, raw: 0, cook: 0, out: 0, stock: 0, pile: 0, serve: 0, belt: 0, line: [], ride: 0, want: this.want(s), vip: false, n: 0 }));
    this.crew = []; this.fish = []; this.loose = []; this.tide = 0; this.nextTide = rnd(110, 80); this.legend = null; this.legendT = 14; this.payT = 0; this.bg = 0;
    // The wind: a = heading, v = strength 0 to 1, left = time the gust still blows, next = time until the next one
    this.wind = { a: rnd(6.3), v: 0, left: 0, next: 20, len: GUST, turned: true, rip: 0, wait: 20 };
    this.sheep = Array.from({ length: this.B.feat.sheep || 0 }, (_, i) => { const F = this.home()[i % this.home().length], q = this.spot(F, 2); return { F, x: q[0], z: q[1], dir: rnd(6), tx: q[0], tz: q[1], wait: rnd(4), r: .85 }; });
    this.whirls = Array.from({ length: this.B.feat.whirl || 0 }, (_, i) => ({ F: FIELDS[0], x: 0, z: 0, tx: 0, tz: 0, n: 0, on: 0, cd: 12 + i * 9 }));
    this.bolt = null; this.boltT = 14; this.zones(); this.spawn(); this.hire(true);
  }
  open(s) { return s === 0 || (s === 4 ? P.built(this.bay, 'reef') > 0 : P.built(this.bay, 'gate', s) > 0); }
  want(s) { return s === 3 ? 36 + 6 * this.bay : 1 + floor(rnd(3 + this.bay)); }
  // Walkable ground as overlapping rectangles [x0, x1, z0, z1]
  zones() {
    this.area = ISLANDS.filter(o => this.open(o.s)).flatMap(o => o.walk);
    for (const b of BRIDGES) if (this.open(b.s)) { const z = b.p[0] === b.q[0]; this.area.push([min(b.p[0], b.q[0]) - (z ? 1.3 : 1), max(b.p[0], b.q[0]) + (z ? 1.3 : 1), min(b.p[1], b.q[1]) - (z ? 1 : 1.3), max(b.p[1], b.q[1]) + (z ? 1 : 1.3)]); }
    this.trunks = PLAN.trees.filter(q => this.inside(q[1], q[2]));
    // Doorways: where two pieces of ground overlap. Routes run from doorway to doorway.
    const A = this.area; this.doors = A.map((a, i) => A.map((c, j) => ({ j, r: [max(a[0], c[0]), min(a[1], c[1]), max(a[2], c[2]), min(a[3], c[3])] })).filter(d => d.j !== i && d.r[1] - d.r[0] > .15 && d.r[3] - d.r[2] > .15).map(d => { const r = d.r, u = min(.35, (r[1] - r[0]) / 3), v = min(.35, (r[3] - r[2]) / 3); return { j: d.j, r: [r[0] + u, r[1] - u, r[2] + v, r[3] - v] }; }));
  }
  home() { return FIELDS.filter(f => f.s === 0); }
  spot(F, m = 1.5) { const r = F.r; return [rnd(r[1] - m, r[0] + m), rnd(r[3] - m, r[2] + m)]; }
  inField(x, z, m = 1.2) { return FIELDS.some(F => this.open(F.s) && x > F.r[0] - m && x < F.r[1] + m && z > F.r[2] - m && z < F.r[3] + m); }
  // The open field a point is in, or else the nearest one
  fieldAt(x, z) { let b = 0, bd = 1e9; FIELDS.forEach((F, i) => { if (!this.open(F.s)) return; const d = hypot(x - clamp(x, F.r[0], F.r[1]), z - clamp(z, F.r[2], F.r[3])); if (d < bd) { bd = d; b = i; } }); return b; }
  inside(x, z) { return this.area.some(a => x >= a[0] && x <= a[1] && z >= a[2] && z <= a[3]); }
  // ---- crops: a jittered grid of clumps in every open field
  spawn() {
    const step = 1.06 / Math.sqrt(window.gameConfig && window.gameConfig.cropDensity || 1);
    FIELDS.forEach((F, w) => {
      if (!this.open(F.s) || this.fish.some(f => f.w === w)) return; const [x0, x1, z0, z1] = F.r; let row = 0;
      for (let z = z0; z <= z1; z += step, row++) for (let x = x0 + (row % 2) * step * .5; x <= x1; x += step) {
        const f = { w, x: x + rnd(.24, -.24), z: z + rnd(.24, -.24), ph: rnd(6.3), dir: rnd(6.3), s: rnd(1.12, .9), grow: 1, dead: 0, hold: 0, rest: 0, bx: 0, bz: 0, hit: 0, sp: 0, gold: false }; f.band = sin(f.x * .33 + w * 2) + sin(f.z * .42 + f.x * .12) > .55 ? 1 : 0; this.fish.push(f); this.roll(f);
      }
    });
    this.cells = []; FIELDS.forEach((F, w) => { if (this.open(F.s)) for (let x = F.r[0] + 1.7; x < F.r[1]; x += 3.4) for (let z = F.r[2] + 1.7; z < F.r[3]; z += 3.4) this.cells.push({ x, z, w, n: 0 }); }); this.count();
  }
  count() { for (const c of this.cells) c.n = 0; for (const f of this.fish) if (f.dead <= 0 && f.grow > .7) for (const c of this.cells) if (abs(c.x - f.x) < 1.7 && abs(c.z - f.z) < 1.7) { c.n += f.sp === 3 ? 12 : f.sp === 2 ? 6 : f.gold ? 3 : 1; break; } }
  roll(f) {
    const r = Math.random(), rich = !!FIELDS[f.w].rich, rare = (rich ? .008 : .0022) * (1 + .2 * P.gear('lure')), many = (sp, n) => this.fish.reduce((q, o) => q + (o !== f && o.sp === sp && o.w === f.w ? 1 : 0), 0) >= n;
    f.sp = f.band; if (r < rare) { if (!many(3, 2)) f.sp = 3; } else if (r < rare + (rich ? .05 : .014) && !many(2, rich ? 9 : FIELDS[f.w].s ? 3 : ceil(6 / this.home().length))) f.sp = 2; f.gold = this.tide > 0 && f.sp < 2 && Math.random() < .6; f.hold = 0;
  }
  netR() { return (1.5 + .06 * P.netLevel()) * (1 + .07 * P.gear('hoop')); }
  growCrops(dt) {
    const p = this.p;
    for (const f of this.fish) {
      if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0) { if (hypot(f.x - p.x, f.z - p.z) < 2.5) f.dead = 1.5; else { this.roll(f); f.grow = 0; } } continue; }
      if (f.grow < 1) f.grow = min(1, f.grow + dt * .8); f.hit = max(0, f.hit - dt * 4); if (f.hold > 0 && (f.rest += dt) > 1.2) f.hold = max(0, f.hold - dt * .5);
    }
    if ((this.cellT = (this.cellT || 0) - dt) <= 0) { this.cellT = .4; this.count(); }
  }
  // The scythe swings by itself whenever something ripe is in reach and there is room in the basket
  mow(dt) {
    const p = this.p, R = this.netR(), full = p.net.length >= P.netCap(), cx = p.x + sin(p.dir) * R * .5, cz = p.z + cos(p.dir) * R * .5, ripe = f => f.dead <= 0 && f.grow > .7;
    if (p.swing > 0) {
      p.swing -= dt; if (!p.cut && p.swing < SWING * .55) {
        p.cut = true; let n = 0, big = false; for (const f of this.fish) { if (!ripe(f) || abs(f.x - cx) > R + .5 || hypot(f.x - cx, f.z - cz) > R + (f.sp === 2 ? .45 : 0)) continue; const sp = this.B.fish[f.sp]; n++; f.hit = 1; f.rest = 0; if (sp.hold) { f.hold += SWING; big = true; if (f.hold < sp.hold) continue; } this.fell(f, (f.x - p.x) * .8, (f.z - p.z) * .8); }
        if (n) this.emit('cut', { n, big, x: cx, z: cz, R });
      }
    } else if (p.swim && !full && p.stun <= 0 && this.fish.some(f => ripe(f) && abs(f.x - cx) < R + .3 && hypot(f.x - cx, f.z - cz) < R + .1)) { p.swing = SWING; p.cut = false; p.arm = p.arm === 1 ? -1 : 1; this.emit('swing', p); }
  }
  // Cut wheat pops loose. It lies there until someone walks by, or until the wind takes it.
  fell(f, vx = 0, vz = 0, air = false) { const sp = this.B.fish[f.sp]; this.drop({ x: f.x, z: f.z, sp: f.sp, gold: f.gold, u: f.gold ? 2.5 : sp.units, w: f.w }, vx, vz, air); f.dead = rnd(17, 11); f.hold = 0; }
  drop(q, vx, vz, air) { if (this.loose.length > 150) { const i = this.loose.findIndex(o => o.sp < 2 && !o.gold); this.loose.splice(max(0, i), 1); } this.loose.push(Object.assign(q, { y: .6, vx: vx + rnd(.8, -.8), vy: air ? 4.5 : 3.4, vz: vz + rnd(.8, -.8), t: 0, air, down: false, ph: rnd(6.3), life: 60 })); }
  doLoose(dt) {
    const p = this.p, W = this.wind, wx = sin(W.a) * 5 * W.v, wz = cos(W.a) * 5 * W.v, cap = P.netCap(), reach = 1.75 + (this.netR() - 1.5) * .7, nets = P.built(this.bay, 'nets') > 0;
    this.loose = this.loose.filter(o => {
      o.t += dt; o.life -= dt; if (o.life <= 0) return false;
      if (W.v > .35 && o.sp < 2 && o.t > .5 && !o.net) { // Airborne: rides the gust in a lazy swirl
        if (!o.air) { o.air = true; o.down = false; o.vy = 3.2; } const k = min(1, dt * 2.4), s = this.t * 3 + o.ph; o.vx += (wx * (.75 + .25 * sin(o.ph * 3)) + cos(s) * 1.5 - o.vx) * k; o.vz += (wz * (.75 + .25 * sin(o.ph * 3)) + sin(s) * 1.5 - o.vz) * k; o.vy += ((1.15 + .45 * sin(s * .8) - o.y) * 5 - o.vy) * min(1, dt * 5); o.life = max(o.life, 25);
      } else if (!o.down) { o.vy -= 13 * dt; }
      o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; if (o.y <= .1 && !o.down && o.vy < 0) { o.y = .1; o.down = true; o.air = false; o.vx = o.vz = o.vy = 0; }
      // At the edge of the field it is caught by the wind nets, or gathers in a drift against the hedge
      const r = FIELDS[o.w].r, x0 = r[0] - .3, x1 = r[1] + .3, z0 = r[2] - .3, z1 = r[3] + .3; if (o.x < x0 || o.x > x1 || o.z < z0 || o.z > z1) { if (nets && o.air) { const k = this.k[FIELDS[o.w].k]; if (k.raw < this.rawCap(k.s) + 40) k.raw += o.u; this.emit('netted', o); return false; } o.x = clamp(o.x, x0, x1); o.z = clamp(o.z, z0, z1); o.vx *= .2; o.vz *= .2; }
      const d = hypot(o.x - p.x, o.z - p.z); if (o.t > .24 && p.net.length < cap && p.stun <= 0 && d < reach + (o.air ? .45 : 0)) { this.take(o); return false; } return true;
    });
  }
  take(o) {
    const sp = this.B.fish[o.sp], first = !P.S.album[sp.id], wind = o.air && o.t > .5, u = o.u * (wind ? P.windMult() : 1); this.p.net.push({ sp: o.sp, gold: o.gold, u }); this.p.units += u; P.S.fish++; P.S.album[sp.id] = (P.S.album[sp.id] || 0) + 1;
    let done = P.order('fish'); if (o.sp === 2) done = P.order('big') || done; if (o.sp === 3) done = P.order('rare') || done; if (o.gold) done = P.order('gold') || done; if (wind) done = P.order('wind') || done;
    this.emit('catch', { f: o, sp, first, wind, full: this.p.net.length >= P.netCap() }); if (done) this.emit('order'); P.touch();
  }
  // ---- weather
  gust(gold) { const W = this.wind; W.a = rnd(6.3); W.len = (gold ? 22 : GUST) + (P.built(this.bay, 'sock') ? 2 : 0); W.left = W.len; W.turned = !this.B.feat.cross; this.emit('gust', W); }
  doWind(dt) {
    const W = this.wind, p = this.p;
    if (W.left > 0) {
      W.left -= dt; W.v = min(1, W.v + dt * 1.8); if (!W.turned && W.left < W.len * .5) { W.turned = true; W.a += 2.1; this.emit('turn', W); } if (W.left <= 0) { W.wait = W.next = rnd(19, 13) * (P.built(this.bay, 'sock') ? .65 : 1); }
      // It tears ripe ears loose near the player, so there is always something in the air to chase
      W.rip += dt * (this.tide > 0 ? 9 : 7) * (p.swim ? 1 : .35); while (W.rip > 1) { W.rip--; const a = rnd(6.3), r = rnd(9, 1.5), R = FIELDS[this.fieldAt(p.x, p.z)].r, x = clamp(p.x, R[0], R[1]) + sin(a) * r - sin(W.a) * 3, z = clamp(p.z, R[2], R[3]) + cos(a) * r - cos(W.a) * 3; const f = this.fish.find(q => q.dead <= 0 && q.grow > .7 && q.sp < 2 && abs(q.x - x) < .8 && abs(q.z - z) < .8); if (f) this.fell(f, sin(W.a) * 3, cos(W.a) * 3, true); }
    } else { W.v = max(0, W.v - dt * 1.4); W.next -= dt * (P.S.fish < 20 ? .5 : 1); if (W.next <= 0) this.gust(); }
    // Twisters hoard loose wheat. Run through one and it all bursts out around you, still flying.
    for (const w of this.whirls) {
      if (!w.on) { w.cd -= dt; if (w.cd <= 0) { w.on = .01; w.n = 6; const H = this.home(); w.F = H[floor(rnd(H.length))]; [w.x, w.z] = this.spot(w.F, 2); [w.tx, w.tz] = this.spot(w.F, 2); } continue; }
      w.on = min(1, w.on + dt); const dx = w.tx - w.x, dz = w.tz - w.z, d = hypot(dx, dz); if (d < .8) [w.tx, w.tz] = this.spot(w.F, 2); else { w.x += dx / d * 2 * dt; w.z += dz / d * 2 * dt; }
      if (w.n < 34) { this.loose = this.loose.filter(o => { if (o.sp > 1 || o.gold || o.t < .8 || hypot(o.x - w.x, o.z - w.z) > 2.2) return true; w.n++; return false; }); w.rip = (w.rip || 0) + dt * 3; if (w.rip > 1) { w.rip = 0; const f = this.fish.find(q => q.dead <= 0 && q.grow > .7 && q.sp < 2 && !q.gold && hypot(q.x - w.x, q.z - w.z) < 1.6); if (f) { f.dead = rnd(17, 11); w.n++; } } }
      if (p.swim && hypot(p.x - w.x, p.z - w.z) < 1.5 && p.net.length < P.netCap()) { for (let i = 0; i < w.n; i++) { const a = i * 2.4; this.drop({ x: w.x + sin(a) * .5, z: w.z + cos(a) * .5, sp: i % 3 ? 0 : 1, gold: false, u: .5, w: FIELDS.indexOf(w.F) }, sin(a) * rnd(5, 2), cos(a) * rnd(5, 2), true); } this.emit('whirl', { x: w.x, z: w.z, n: w.n }); w.on = 0; w.cd = rnd(20, 13); }
    }
    // Lightning gives a warning ring, then pops the crop golden. Standing in it only spills some wheat.
    if (this.B.feat.storm) {
      if (this.bolt) { const b = this.bolt; b.t -= dt; if (b.t <= 0) { this.bolt = null; this.boltT = rnd(13, 8); for (const f of this.fish) if (f.sp < 2 && f.dead <= 0 && hypot(f.x - b.x, f.z - b.z) < b.r) { f.gold = true; f.hit = 1; } const hurt = p.swim && hypot(p.x - b.x, p.z - b.z) < 1.5; if (hurt) { p.stun = .8; const n = Math.ceil(p.net.length * .25); for (const q of p.net.splice(0, n)) { const a = rnd(6.3); this.drop({ x: p.x, z: p.z, sp: q.sp, gold: q.gold, u: q.u, w: this.fieldAt(p.x, p.z) }, sin(a) * 4, cos(a) * 4, false); } p.units = p.net.reduce((s, q) => s + q.u, 0); } this.emit('bolt', { ...b, hurt }); } }
      else if (p.swim) { this.boltT -= dt; if (this.boltT <= 0) { const a = rnd(6.3), r = rnd(7, 3), R = FIELDS[this.fieldAt(p.x, p.z)].r; this.bolt = { x: clamp(p.x + sin(a) * r, R[0] + 1.5, R[1] - 1.5), z: clamp(p.z + cos(a) * r, R[2] + 1.5, R[3] - 1.5), t: 1.5, r: 2.5 }; this.emit('mark', this.bolt); } }
    }
    for (const s of this.sheep) { s.wait -= dt; const dx = s.tx - s.x, dz = s.tz - s.z, d = hypot(dx, dz); s.go = s.wait <= 0 && d > .4; if (s.wait > 0) continue; if (d < .4) { s.wait = rnd(6, 2); const R = s.F.r; s.tx = clamp(s.x + rnd(6, -6), R[0] + 1.5, R[1] - 1.5); s.tz = clamp(s.z + rnd(5, -5), R[2] + 2, R[3] - 2); continue; } s.dir = turn(s.dir, Math.atan2(dx, dz), dt * 4); s.x += dx / d * dt * 1.1; s.z += dz / d * dt * 1.1; }
  }
  // ---- today's sky beast: stay close while it bounds about and it becomes a friend
  doLegend(dt) {
    const p = this.p;
    if (!this.legend) { if (!P.legendHere(this.bay) || (this.bay === 0 && !this.st.b[1])) return; this.legendT -= dt; if (this.legendT > 0) return; const F = this.home().reduce((a, f) => (f.r[1] - f.r[0]) * (f.r[3] - f.r[2]) > (a.r[1] - a.r[0]) * (a.r[3] - a.r[2]) ? f : a), q = this.spot(F, 2); this.legend = { F, x: F.r[0] + 1.4, z: q[1], dir: PI / 2, tx: q[0], tz: q[1], hp: 1, dash: 0, r: 2.6, hop: 0 }; this.emit('legend', this.B.fish[4]); return; }
    const l = this.legend; l.dash -= dt; const dx = l.tx - l.x, dz = l.tz - l.z, d = hypot(dx, dz), close = p.swim && hypot(p.x - l.x, p.z - l.z) < this.netR() + l.r;
    if (d < 1 || l.dash <= 0) { l.dash = close ? rnd(1.7, 1.1) : rnd(4, 2.5); [l.tx, l.tz] = this.spot(l.F, 1.5); }
    const v = close ? 3.9 : 2; l.dir = turn(l.dir, Math.atan2(dx, dz), dt * 3.4); l.x = clamp(l.x + sin(l.dir) * v * dt, l.F.r[0] + .8, l.F.r[1] - .8); l.z = clamp(l.z + cos(l.dir) * v * dt, l.F.r[2] + 1.2, l.F.r[3] - .8); l.hop += dt * v * 1.6; l.hp = min(1, l.hp + (close ? -.12 : .025) * dt); l.close = close;
    if (l.hp <= 0) { const sp = this.B.fish[4], first = !P.S.album[sp.id]; P.S.album[sp.id] = (P.S.album[sp.id] || 0) + 1; P.S.leg = P.today(); const pearls = first ? 20 : 12; P.S.pearls += pearls; this.legend = null; P.touch(); this.emit('legendCaught', { sp, first, pearls, x: l.x, z: l.z }); }
  }
  // ---- the baker
  move(dt, mx, mz) {
    const p = this.p, m = hypot(mx, mz); p.stun -= dt; p.moving = m > .08 && p.stun <= 0; const was = p.swim; p.swim = this.inField(p.x, p.z);
    if (p.moving) {
      const W = this.wind, a = Math.atan2(mx, mz), v = (p.swim ? p.swing > 0 ? 4.7 : 5.4 : 6) * (1 + .06 * P.gear('fins')) * (p.swim ? 1 + .16 * W.v * cos(a - W.a) : 1) * (window.gameConfig && window.gameConfig.walkSpeed || 1) * min(1, m), nx = p.x + mx / m * v * dt, nz = p.z + mz / m * v * dt;
      if (this.inside(nx, nz)) { p.x = nx; p.z = nz; } else if (this.inside(nx, p.z)) p.x = nx; else if (this.inside(p.x, nz)) p.z = nz; p.dir = turn(p.dir, a, dt * 12); p.still = 0;
    } else p.still += dt;
    if (was !== p.swim) this.emit(p.swim ? 'field' : 'land', p);
    const push = (x, z, r) => { const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz) || .01; if (d < r) { p.x = x + dx / d * r; p.z = z + dz / d * r; } };
    for (const f of this.sheep) push(f.x, f.z, f.r + .4); for (const q of this.trunks) push(q[1], q[2], .75); for (let s = 0; s < 4; s++) if (this.open(s)) push(...KITCHENS[s].pit, 1.15);
    if (!this.inside(p.x, p.z)) { let bd = 1e9, bx = 0, bz = 0; for (const a of this.area) { const x = clamp(p.x, a[0], a[1]), z = clamp(p.z, a[2], a[3]), d = hypot(x - p.x, z - p.z); if (d < bd) { bd = d; bx = x; bz = z; } } p.x = bx; p.z = bz; }
  }
  act(dt) {
    const p = this.p;
    for (const k of this.k) {
      if (!this.open(k.s)) continue; const L = KITCHENS[k.s];
      if (p.net.length && near(p, L.pit, 2.5)) { p.drop = (p.drop || 0) + dt * max(26, p.net.length * 2.4); while (p.drop >= 1 && p.net.length) { p.drop--; const f = p.net.pop(); p.units -= f.u; k.raw += f.u; this.emit('drop', { s: k.s, f }); } }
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
  rawCap(s) { return 70 + 3 * P.netCap() + 80 * P.built(this.bay, 'cook', s); }
  carryCap() { return Math.round(16 + P.netCap() * .75); }
  scale() { return this.B.price[0] / 2 * this.B.grow; }
  pads() {
    const out = [], b = this.st.b, most = b[4] ? 3 : 2;
    for (const i of ORDER) { const q = PADS[i]; if (out.length >= most || (!b[4] && i > 4)) break; if (b[i] || (q.k === 'ship' && this.bay === BAYS.length - 1) || (q.s && q.k !== 'gate' && !this.open(q.s)) || (q.k === 'gate' && !this.open(PARENT[q.s])) || (q.k === 'reef' && !this.open(PARENT[4])) || out.some(o => o.at === AT[i])) continue; out.push({ ...q, i, at: AT[i], cost: Math.round(q.cost * this.scale()), paid: this.st.paid[i] || 0 }); }
    if (!out.length || (b[17] && out.length < most && !out.some(o => o.at === AT[99]))) out.push({ ...RENOWN, i: 99, at: AT[99], cost: Math.round(RENOWN.cost * this.scale() * Math.pow(1.32, this.st.ren)), paid: this.st.paid[99] || 0 });
    return out;
  }
  build(pad) {
    delete this.st.paid[pad.i]; if (pad.i === 99) this.st.ren++; else this.st.b[pad.i] = 1; if (P.order('pad')) this.emit('order');
    if (pad.k === 'tower') P.S.pearls += 10; if (pad.k === 'ship' && P.S.bays.length === this.bay + 1) P.S.bays.push(P.newBay()); if (pad.k === 'gate' || pad.k === 'reef') { this.zones(); this.spawn(); } this.hire(); P.touch(); this.emit('build', pad);
  }
  // ---- farmhands: walk to the field, mow a patch, carry it to their own oven
  hire() { for (let s = 0; s < 4; s++) { const have = this.crew.filter(c => c.s === s).length, L = KITCHENS[s]; for (let i = have; i < P.built(this.bay, 'fisher', s); i++) this.crew.push({ s, x: L.pit[0] + 2 * L.side * (i ? -1 : 1), z: L.pit[1] - 2 * L.near, dir: PI, load: 0, mode: 0, to: null, wait: 0, i: this.crew.length, sp: 0, swing: 0 }); } }
  doCrew(dt) {
    const v = P.crewSpeed() * dt;
    for (const c of this.crew) {
      const cap = P.crewLoad(this.bay, c.s), L = KITCHENS[c.s];
      if (c.wait > 0) {
        c.wait -= dt; if (c.mode === 1) { c.load = min(cap, c.load + dt * cap / 1.6); c.dir += dt * 1.6; c.swing = (c.swing + dt / SWING) % 1; for (const f of this.fish) if (f.dead <= 0 && f.sp < 2 && abs(f.x - c.x) < 1.6 && hypot(f.x - c.x, f.z - c.z) < 1.6 && Math.random() < dt * 4) { f.dead = rnd(15, 9); c.sp = f.sp; this.emit('chaff', f); } }
        if (c.mode === 0 && c.load > 0) { const k = this.k[c.s], n = min(c.load, dt * cap / .5); if (k.raw < this.rawCap(c.s) + 40) { c.load = max(0, c.load - n); k.raw += n; if (Math.random() < dt * 14) this.emit('drop', { s: c.s, f: { sp: c.sp }, x: c.x, z: c.z }); } }
        if (c.wait > 0) continue; if (c.mode === 0) c.load = 0; c.to = null; c.swing = 0;
      }
      if (!c.to) { if (c.mode === 0) { c.mode = 1; let b = null, bd = 1e9; for (let i = 0; i < 9; i++) { const list = PLAN.farm[c.s], [x, z] = this.spot(FIELDS[list[floor(rnd(list.length))]]), n = -this.fish.reduce((q, f) => q + (f.dead <= 0 && abs(f.x - x) < 1.6 && abs(f.z - z) < 1.6 ? 1 : 0), 0) + hypot(x - L.pit[0], z - L.pit[1]) * .6; if (n < bd) { bd = n; b = [x, z]; } } c.to = b; } else { c.mode = 0; c.to = [L.pit[0] + (c.i % 2 ? .7 : -.7), L.pit[1] + 1.8 * L.near]; } }
      const q = this.route(c.to, c), dx = q[0] - c.x, dz = q[1] - c.z, d = hypot(dx, dz); if (d < v + .05) { c.x = q[0]; c.z = q[1]; if (q === c.to) c.wait = c.mode === 1 ? 1.6 : .55; } else {
        c.x += dx / d * v; c.z += dz / d * v; const a = Math.atan2(dx, dz); c.dir = turn(c.dir, a, dt * 9);
        for (const f of [...this.sheep, ...KITCHENS.map(o => ({ x: o.pit[0], z: o.pit[1], r: .95 }))]) { const ex = c.x - f.x, ez = c.z - f.z, e = hypot(ex, ez) || .01, m = f.r + .45; if (e < m) { c.x = f.x + ex / e * m - ez / e * v * .7; c.z = f.z + ez / e * m + ex / e * v * .7; if (hypot(q[0] - f.x, q[1] - f.z) < m + .3 && q === c.to) c.to = [c.x, c.z]; } }
      }
    }
  }
  // ---- ovens and travellers
  doKitchens(dt) {
    for (const k of this.k) {
      if (!this.open(k.s)) continue; k.hot = k.raw >= 1;
      if (k.raw >= 1 && k.out < 240) { // The last portions bake slower, so a small supply gives a steady stream instead of bursts and gaps. Wind turns the mill faster.
        k.cook += dt * min(P.cookRate(this.bay, k.s), .9 + .3 * this.bay + k.raw * .3) * (1 + .6 * this.wind.v) * (this.p.net.length || !near(this.p, KITCHENS[k.s].pit, 2.6) ? 1 : 1.6); const n = min(floor(k.cook), floor(k.raw)); if (n > 0) { k.cook -= n; k.raw -= n; k.out += n; this.emit('cook', { s: k.s, n }); } } else k.cook = min(k.cook, 1);
      // Portions ride the belt in small stacks, so the flow stays visible however little there is
      if (P.built(this.bay, 'belt', k.s)) {
        k.belt += dt; if (k.out >= 1 && k.belt > (k.out < 4 ? .42 : .24) && k.stock + k.ride < 60) { const n = min(floor(k.out), 1 + floor(k.out / 5), 8); k.belt = 0; k.out -= n; k.ride += n; k.line.push({ u: 0, n }); }
        for (const q of k.line) q.u += dt / BELT; while (k.line.length && k.line[0].u >= 1) { const q = k.line.shift(); k.ride -= q.n; k.stock += q.n; }
      }
      // A guest waits for the whole order, or takes what there is after a moment
      k.serve -= dt; k.late = k.stock >= 1 && k.serve <= 0 ? (k.late || 0) + dt : 0;
      if (k.stock >= 1 && k.serve <= 0 && (k.stock >= k.want || k.s === 3 || k.vip || k.late > 1.6)) {
        const n = min(k.want, floor(k.stock)); k.stock -= n; k.want -= n; k.serve = .1; const pay = n * P.price(this.bay, k.s) * (k.vip ? 3 : 1); k.pile += pay; P.S.served += n; this.st.served += n; P.addXp(n * (1 + k.s) * (1 + .35 * this.bay));
        if (k.want <= 0) { const vip = k.vip; k.n++; k.serve = .3; if (k.s === 3) k.serve = 3.4; k.vip = k.s < 3 && k.n % 45 === 30; k.want = k.vip ? 24 + 12 * this.bay : this.want(k.s); let done = P.order('serve'); if (vip) { P.S.pearls++; done = P.order('vip') || done; } this.emit('served', { s: k.s, vip }); if (done) this.emit('order'); }
      }
    }
    while (P.S.xp >= needXp(P.S.lvl)) { P.S.xp -= needXp(P.S.lvl); P.S.lvl++; const pearls = 2 + (P.S.lvl % 5 === 0 ? 5 : 0); P.S.pearls += pearls; P.touch(); this.emit('level', { lvl: P.S.lvl, pearls }); }
    if (this.st.star < STARS.length && this.st.served >= STARS[this.st.star]) { const pearls = STAR_PEARLS[this.st.star++]; P.S.pearls += pearls; P.touch(); this.emit('star', { n: this.st.star, pearls }); }
  }
  step(dt, mx = 0, mz = 0) {
    this.t += dt; this.doWind(dt); this.move(dt, mx, mz); this.growCrops(dt); this.mow(dt); this.doLoose(dt); this.act(dt); this.doCrew(dt); this.doKitchens(dt); this.doLegend(dt);
    // Golden gale: a long gust that turns the crop golden
    if (this.tide > 0) { this.tide -= dt; if (this.tide <= 0) { for (const f of this.fish) f.gold = false; this.nextTide = rnd(210, 160); this.emit('tideEnd'); } }
    else if (this.st.b[1]) { this.nextTide -= dt; if (this.nextTide <= 0) { this.tide = 22; for (const f of this.fish) if (f.sp < 2 && Math.random() < .6) f.gold = true; this.gust(true); this.emit('tide'); } }
    this.bg += dt; if (this.bg > 1) { let r = 0; P.S.bays.forEach((_, i) => { if (i !== this.bay) r += P.autoRate(i); }); P.S.cash += r * .35 * this.bg; this.bg = 0; }
  }
  clear(x0, z0, x1, z1) { const n = ceil(hypot(x1 - x0, z1 - z0) / .45); for (let i = 1; i < n; i++) if (!this.inside(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; }
  // The next point to walk to: straight there if the ground allows, else the first doorway on the shortest way
  route(at, who = this.p) {
    const x = who.x, z = who.z, A = this.area; if (this.clear(x, z, at[0], at[1])) return at;
    const gap = (r, a, b) => hypot(a - clamp(a, r[0], r[1]), b - clamp(b, r[2], r[3])), near = (a, b) => { const l = A.map((r, i) => i).filter(i => gap(A[i], a, b) < .02); if (l.length) return l; let m = 0; A.forEach((r, i) => { if (gap(r, a, b) < gap(A[m], a, b)) m = i; }); return [m]; };
    const goal = near(at[0], at[1]), open = near(x, z).map(i => ({ i, x, z, d: 0, first: null })), best = {}; let end = null;
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i].d < open[m].d) m = i; const n = open.splice(m, 1)[0]; if (end && n.d >= end.d) break; if (best[n.i] !== undefined && best[n.i] <= n.d) continue; best[n.i] = n.d;
      if (goal.includes(n.i)) { const d = n.d + hypot(at[0] - n.x, at[1] - n.z); if (!end || d < end.d) end = { d, first: n.first }; continue; }
      for (const o of this.doors[n.i]) {
        let bx = 0, bz = 0, bd = 1e9; for (const u of [0, .25, .5, .75, 1]) { const qx = clamp(n.x + (at[0] - n.x) * u, o.r[0], o.r[1]), qz = clamp(n.z + (at[1] - n.z) * u, o.r[2], o.r[3]), d = hypot(qx - n.x, qz - n.z) + hypot(qx - at[0], qz - at[1]); if (d < bd - .001) { bd = d; bx = qx; bz = qz; } }
        const s = hypot(bx - n.x, bz - n.z); open.push({ i: o.j, x: bx, z: bz, d: n.d + s, first: n.first || (s > .3 ? [bx, bz] : null) });
      }
    }
    return end && end.first || at;
  }
  // Where a sensible baker would go next. Drives the guide arrow, and the bot that checks pacing.
  guide() {
    const p = this.p, S = P.S, cap = P.netCap(), pads = this.pads(), can = pads.find(q => q.cost - q.paid <= S.cash), L = KITCHENS;
    if (p.carry) return { at: [L[p.kind].counter[0] - L[p.kind].side * 1.3, L[p.kind].counter[1]], k: 'counter' };
    // An errand across a field is finished first, whatever gets mown on the way
    const E = this.errand; if (E) { const pad = E.k === 'pad' && pads.find(q => q.i === E.i && q.cost - q.paid <= S.cash); if (pad) return { at: pad.at, k: 'pad' }; if (E.k === 'cash' && this.k[E.s].pile > this.B.price[0] && !P.built(this.bay, 'cashier')) return { at: L[E.s].cash, k: 'cash' }; this.errand = null; }
    // Head home when the basket is full, when something can be built, or when the field has been mown thin
    const N = p.net.length, thin = () => { const h = FIELDS[this.fieldAt(p.x, p.z)].s, l = this.cells.filter(c => FIELDS[c.w].s === h); return l.reduce((s, c) => s + min(9, c.n), 0) < l.length * 2.5; }, full = N >= cap * .97 || (can && N > cap * .35) || (N > cap * .5 && thin()); if (p.net.length && (full || !p.swim)) { let s = 0, best = 1e9; for (const k of this.k) { if (!this.open(k.s)) continue; const v = (k.raw + k.out * .5) / P.cookRate(this.bay, k.s) / (1 + k.s * .6) + hypot(L[k.s].pit[0] - p.x, L[k.s].pit[1] - p.z) * .25; if (v < best) { best = v; s = k.s; } } const at = L[s].pit; return { at: [at[0], at[1] + 1.7 * L[s].near], k: 'pit' }; }
    if (!p.swim || !p.net.length) {
      if (can) { this.errand = { k: 'pad', i: can.i }; return { at: can.at, k: 'pad' }; }
      for (const k of this.k) if (this.open(k.s) && k.pile > 0 && !P.built(this.bay, 'cashier') && (k.pile + S.cash >= min(...pads.map(q => q.cost - q.paid)) || k.pile > S.cash * .5 + 8)) { this.errand = { k: 'cash', s: k.s }; return { at: L[k.s].cash, k: 'cash' }; }
      for (const k of [...this.k].reverse()) if (this.open(k.s) && !P.built(this.bay, 'belt', k.s)) { if (k.out >= min(10, this.carryCap()) || (k.out >= 1 && k.raw < 1)) return { at: L[k.s].tray, k: 'tray' }; if (k.raw >= 1 && k.out + k.raw >= 8 && !p.swim) return { at: L[k.s].tray, k: 'tray', wait: true }; }
    }
    // Flying wheat first, then the ripest patch nearby
    if (p.swim && this.wind.v > .4) { let b = null, bd = 6; for (const o of this.loose) if (o.air) { const d = hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } const R = FIELDS[this.fieldAt(p.x, p.z)].r; if (b) return { at: [clamp(b.x, R[0] + .4, R[1] - .4), clamp(b.z, R[2] + .4, R[3] - .4)], k: 'fish' }; }
    const here = this.fieldAt(p.x, p.z); let best = null, bv = -1e9; for (const c of this.cells) { const v = min(9, c.n) * 1.5 - hypot(c.x - p.x, c.z - p.z) * 1.1 - (c.w === here ? 0 : FIELDS[c.w].s === FIELDS[here].s ? 4 : 14) + (c === this.aim ? 2 : 0); if (v > bv) { bv = v; best = c; } } this.aim = best; return { at: [best.x, best.z], k: 'fish' };
  }
}
