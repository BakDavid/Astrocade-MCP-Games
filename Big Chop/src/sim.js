// Rules of one garden. No DOM or rendering, so it can be played headlessly by the bot that checks pacing.
import { BAYS, PADS, ORDER, RENOWN, STARS, STAR_PEARLS, needXp } from './data.js';
import { use, region, KITCHENS, LINES, ROOMS, GATES, WILD, AT, RENOWN_AT, START } from './layout.js';
import * as P from './save.js';
const { sin, cos, min, max, hypot, abs, PI, floor, ceil, round } = Math, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const turn = (from, to, k) => from + Math.atan2(sin(to - from), cos(to - from)) * min(1, k), clamp = (v, a, b) => max(a, min(b, v));
export const BELT = 1.35, FEED = 2.2, WHACK = .3, CELL = .8;
export const near = (a, b, r) => hypot(a.x - b[0], a.z - b[1]) < r;
const DISCS = 230; // most slices drawn on one mat; beyond that a slice stands for several

export class Sim {
  constructor(bay, emit) {
    use(bay); this.bay = bay; this.emit = emit || (() => {}); this.B = BAYS[bay]; this.st = P.S.bays[bay]; this.t = 0;
    // net = slices carried, each { v: which vegetable, n: slices, u: portions, g: golden }. carry = finished dishes
    this.p = { x: START[0], z: START[1], dir: PI, moving: false, net: [], load: 0, carry: 0, kind: 0, still: 0, at: -1, on: -1, cd: 0, swing: 0, patch: false };
    this.heat = 0; this.cool = 0; this.frenzy = 0; this.combo = 0;
    this.k = KITCHENS.map((_, s) => ({ s, raw: 0, cook: 0, out: 0, stock: 0, pile: 0, serve: 0, belt: 0, line: [], ride: 0, want: this.want(s), vip: false, n: 0, feed: [], fed: 0 }));
    this.tide = 0; this.nextTide = rnd(110, 80); this.legend = null; this.legendT = 25; this.payT = 0; this.bg = 0; this.crew = []; this.goal = null;
    this.l = LINES.map((L, s) => ({ s, veg: null, roll: 0, loose: [], n: 0, h: new Uint16Array(160), cd: 0, knife: 9, lever: 9, full: 0 })); for (const l of this.l) this.next(l);
    this.thieves = Array.from({ length: this.B.feat.thief || 0 }, (_, i) => ({ on: 0, cd: 26 + i * 15, x: 0, z: 0, dir: 0, got: [], n: 0, l: 0, t: 0 }));
    this.flies = Array.from({ length: this.B.feat.fly || 0 }, (_, i) => ({ x: rnd(7, -7), z: rnd(10, -7), tx: 0, tz: 0, off: 4 + i * 3, i }));
    this.finds = []; this.nextFind = rnd(45, 25); this.hunt = null; this.nextHunt = rnd(170, 130);
    this.wild = []; this.zones(); this.hire();
  }
  open(s) { return s === 0 || (s === 4 ? P.built(this.bay, 'reef') > 0 : P.built(this.bay, 'gate', s) > 0); }
  want(s) { return s === 3 ? 30 + 20 * this.bay : 1 + floor(Math.random() * (3 + this.bay)); }
  // Walkable ground: open rooms and the gates between them. Opening the patch also plants it
  zones() {
    this.area = ROOMS.filter(o => this.open(o.s)).map(o => o.r); for (const g of GATES) if (this.open(g.s)) this.area.push(g.p[0] === g.q[0] ? [g.p[0] - 1.3, g.p[0] + 1.3, min(g.p[1], g.q[1]), max(g.p[1], g.q[1])] : [min(g.p[0], g.q[0]), max(g.p[0], g.q[0]), g.p[1] - 1.3, g.p[1] + 1.3]);
    if (this.open(4) && !this.wild.length) { const [x0, x1, z0, z1] = WILD, nx = round((x1 - x0) / 2.75), nz = max(3, round((z1 - z0) / 2.5)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) this.wild.push({ x: x0 + 1.2 + (x1 - x0 - 3.2) * i / (nx - 1) + (j % 2) * .9 + rnd(.3, -.3), z: z0 + 1.2 + (z1 - z0 - 2.4) * j / (nz - 1) + rnd(.3, -.3), dir: rnd(6.3), hp: 1, hit: 0, rest: 0, grow: 1, dead: 0, big: Math.random() < .14, ph: rnd(6) }); }
  }
  inside(x, z) { return this.area.some(a => x >= a[0] && x <= a[1] && z >= a[2] && z <= a[3]); }
  // ---- the rails: a vegetable rolls in, is cut slice by slice, and the next one follows
  next(l) {
    const F = this.B.fish, r = Math.random(), first = l.s === 0 && this.bay === 0 && !this.st.b[0], v = { v: l.s, sp: F[l.s], gold: this.tide > 0 ? Math.random() < .7 : !first && Math.random() < .06 * (1 + .2 * P.gear('lure')), jumbo: !first && r < .16, cuts: 14, ice: 0, champ: false };
    if (l.s === 0 && this.legendDue) { Object.assign(v, { sp: F[4], gold: true, jumbo: true, cuts: 60, champ: true }); this.legendDue = false; this.legend = { hp: 1, close: false, sp: F[4], x: LINES[0].at[0], z: LINES[0].at[1] }; this.emit('legend', F[4]); }
    else if (this.B.feat.ice && Math.random() < .4) v.ice = 4;
    v.left = v.cuts; v.iced = v.ice; l.veg = v; l.roll = v.champ ? 2.2 : .85; l.long = l.roll;
  }
  // One stroke of the knife. who: 0 = player, 1 = helper or machine
  chop(l, who) {
    const v = l.veg; if (!v || l.roll > 0) return false; const cap = P.matCap() * (this.frenzy > 0 && !who ? 1.6 : 1); let tip = 0; if (l.n >= cap && !v.champ) { if (!who && P.built(this.bay, 'auto', l.s)) tip = max(1, P.autoRate(this.bay) * .09 * (this.frenzy > 0 ? 2 : 1)); // With a helper keeping the board full, extra slices fly straight to the crowd for tips
      // The champion can always be cut, even onto a full board
      else { l.full = 1; if (!who) this.emit('matfull', l); return false; } }
    l.knife = 0; if (!who) l.lever = 0; const L = LINES[l.s];
    if (v.ice > 0) { v.ice--; const gem = !v.ice && Math.random() < .06; if (gem) P.S.pearls++; this.emit('crack', { l, v, done: !v.ice, gem }); return true; }
    v.left--; const hot = this.frenzy > 0 && !who, n = round(P.perCut(this.bay, l.s) * (v.jumbo ? 2 : 1) * (hot ? 2 : 1)), room = tip ? 0 : v.champ ? clamp(round(cap - l.n), 0, n) : n, k = clamp(round(n / max(1, P.perCut(this.bay, l.s) / 6)), 3, 11), at = 1 - (v.left + .5) / v.cuts;
    for (let i = 0; i < k; i++) { const q = floor(room / k) + (i < room % k ? 1 : 0); if (q) this.spill(l, { v: l.s, n: q, u: q * .5 * (v.gold ? 5 : 1), g: v.gold }, L.at[0], 1.6 + rnd(1), L.at[1], .16); }
    if (tip) P.S.cash += tip; this.emit('chop', { l, v, n: room, tip, hot, who, u: at }); if (this.legend && v.champ) this.legend.hp = v.left / v.cuts;
    if (v.left <= 0) {
      P.S.veg = (P.S.veg || 0) + 1; let done = P.order('veg'); if (v.jumbo && !v.champ) done = P.order('big') || done; if (done) this.emit('order'); this.emit('vegDone', { l, v });
      if (v.champ) { const sp = v.sp, first = !P.S.album[sp.id]; P.S.album[sp.id] = (P.S.album[sp.id] || 0) + 1; P.S.leg = P.today(); const pearls = first ? 20 : 12; P.S.pearls += pearls; this.legend = null; P.touch(); this.emit('legendCaught', { sp, first, pearls, x: L.at[0], z: L.at[1] + 2 }); }
      this.next(l);
    }
    return true;
  }
  // Throw a slice from x, z so that it lands somewhere on the mat, in a loose heap around the middle
  spill(l, q, x, y, z, wait = 0) {
    const m = LINES[l.s].mat, d = LINES[l.s].d; l.n += q.n;
    if (l.loose.length >= DISCS) { const o = l.loose[floor(rnd(l.loose.length))]; if (o.g === q.g) { o.n += q.n; o.u += q.u; return; } }
    const g = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1, tx = clamp((m[0] + m[1]) / 2 + g() * (m[1] - m[0]) * .5 - d[0] * -.4, m[0] + .4, m[1] - .4), tz = clamp((m[2] + m[3]) / 2 + g() * (m[3] - m[2]) * .5, m[2] + .4, m[3] - .4), T = rnd(.72, .5);
    l.loose.push(Object.assign(q, { x, y, z, vx: (tx - x) / T, vz: (tz - z) / T, vy: 13 * T - y / T, t: -wait * Math.random(), down: false, ph: rnd(6.3), tilt: rnd(.5, -.5), c: 0 }));
  }
  cell(l, x, z) { const m = LINES[l.s].mat; return clamp(floor((x - m[0]) / CELL), 0, 11) + clamp(floor((z - m[2]) / CELL), 0, 11) * 12; }
  lift(l, i) { const o = l.loose[i]; if (o.down) l.h[o.c]--; l.loose[i] = l.loose[l.loose.length - 1]; l.loose.pop(); }
  // Take up to n slices of a disc. Returns what was taken
  part(l, i, n) { const o = l.loose[i]; if (o.n <= n) { l.n -= o.n; this.lift(l, i); return { v: o.v, n: o.n, u: o.u, g: o.g, x: o.x, y: o.y, z: o.z }; } const u = o.u * n / o.n; o.n -= n; o.u -= u; l.n -= n; return { v: o.v, n, u, g: o.g, x: o.x, y: o.y, z: o.z }; }
  doLines(dt) {
    const p = this.p, reach = 1.45 * (1 + .1 * P.gear('hoop')), cap = P.netCap(); let room = p.carry ? 0 : cap - p.load, budget = this.beat('grab', dt, max(34, cap * .9)); p.on = -1;
    for (const l of this.l) {
      if (!this.open(l.s)) continue; const m = LINES[l.s].mat; l.knife += dt; l.lever += dt; l.full = max(0, l.full - dt); if (l.roll > 0) l.roll -= dt;
      if (p.x > m[0] - 1 && p.x < m[1] + 1 && p.z > m[2] - 1 && p.z < m[3] + 1) p.on = l.s;
      for (let i = l.loose.length - 1; i >= 0; i--) {
        const o = l.loose[i]; if (!o) continue; o.t += dt; if (o.t < 0) continue;
        if (!o.down) { o.vy -= 26 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; const c = this.cell(l, o.x, o.z), y = .08 + min(1.5, l.h[c] * .085); if (o.y <= y && o.vy < 0) { o.y = y; o.down = true; o.c = c; l.h[c]++; o.x = clamp(o.x, m[0] + .3, m[1] - .3); o.z = clamp(o.z, m[2] + .3, m[3] - .3); } }
        else { const y = .08 + min(1.5, l.h[o.c] * .085); if (o.y > y) o.y = max(y, o.y - dt * 3); }
        if (p.on === l.s && room > 0 && budget > 0 && o.t > .35 && hypot(o.x - p.x, o.z - p.z) < reach) { const q = this.part(l, i, min(room, max(1, budget))); room -= q.n; budget -= q.n; this.take(q); }
      }
      // Machines: the wind-up lever keeps the mat half full, the paddle wheel feeds the kitchen
      if (P.built(this.bay, 'auto', l.s)) { l.cd -= dt; if (l.cd <= 0 && l.n < P.matCap() * .55) { l.cd = 1; if (this.chop(l, 1)) l.lever = 0; } }
      const k = this.k[l.s]; if (P.built(this.bay, 'wheel', l.s)) {
        k.fed += dt * P.wheelRate(this.bay); if (l.loose.length && k.fed >= 1 && k.raw < this.rawCap(l.s) && k.feed.length < 14) { let left = floor(k.fed), u = 0, g = false; while (left > .01 && l.loose.length) { const o = l.loose[l.loose.length - 1]; if (o.t < .8) break; const q = this.part(l, l.loose.length - 1, max(1, ceil(left / (o.u / o.n)))); left -= q.u; u += q.u; g = q.g; } if (u) { k.feed.push({ t: 0, u, g }); k.fed = 0; } } k.fed = min(k.fed, 3);
      }
      for (const q of k.feed) q.t += dt / FEED; while (k.feed.length && k.feed[0].t >= 1) k.raw += k.feed.shift().u;
    }
  }
  take(o) {
    const F = this.B.fish, sp = F[o.v], first = !P.S.album[sp.id], p = this.p, last = p.net[p.net.length - 1]; p.load += o.n;
    if (last && last.v === o.v && last.g === o.g && p.net.length > 150) { last.n += o.n; last.u += o.u; } else p.net.push({ v: o.v, n: o.n, u: o.u, g: o.g });
    P.S.fish += o.n; P.S.album[sp.id] = (P.S.album[sp.id] || 0) + o.n; let done = P.order('fish', o.n); if (o.g) done = P.order('gold', o.n) || done; const full = p.load >= P.netCap();
    this.emit('catch', { o, sp, first, full }); if (done) this.emit('order'); P.touch();
  }
  // ---- the player's own chopping: standing at the lever chops steadily, tapping chops as fast as you can tap
  lever() { const p = this.p; for (const l of this.l) if (this.open(l.s) && near(p, LINES[l.s].lever, 1.45)) return l.s; return -1; }
  tap() { const s = this.lever(); if (s < 0) return false; if (this.p.cd > .5 - .075) return true; const l = this.l[s]; if (this.chop(l, 0)) { this.p.cd = .55; this.cool = 1.1; if (this.frenzy <= 0) { this.heat = min(1, this.heat + .05); this.combo++; } } return true; }
  doLever(dt) {
    const p = this.p; p.at = this.lever(); p.cd -= dt * (this.frenzy > 0 ? 4.4 : 1); this.cool -= dt;
    if (p.at >= 0 && !p.moving && p.cd <= 0) { if (this.chop(this.l[p.at], 0)) { this.cool = max(this.cool, .8); if (this.frenzy <= 0) this.heat = min(1, this.heat + .012); } p.cd = .55; }
    if (this.frenzy > 0) { this.frenzy -= dt * (p.at >= 0 ? 1 : .35); this.heat = max(0, this.frenzy / P.frenzyLen()); if (this.frenzy <= 0) { this.heat = 0; this.combo = 0; } }
    else if (this.heat >= 1) { if (p.at >= 0) { this.frenzy = P.frenzyLen(); if (P.order('frenzy')) this.emit('order'); this.emit('frenzy', this.l[p.at]); } }
    else if (this.cool <= 0) { this.heat = max(0, this.heat - dt * .035); this.combo = 0; }
  }
  // ---- wild patch: whole vegetables to run through. What they drop suits every kitchen
  doPatch(dt) {
    const p = this.p; p.patch = this.open(4) && p.x > WILD[0] - .4 && p.x < WILD[1] + .4 && p.z > WILD[2] - .4 && p.z < WILD[3] + .4; if (!this.wild.length) return; let hit = false; p.swing = max(0, p.swing - dt); const R = 1.55 * (1 + .1 * P.gear('hoop')), can = p.patch && !p.carry && p.load < P.netCap();
    for (const w of this.wild) {
      if (w.dead > 0) { w.dead -= dt; if (w.dead <= 0) { if (hypot(w.x - p.x, w.z - p.z) < 2) w.dead = 1.5; else { w.grow = 0; w.hp = 1; w.big = Math.random() < .14; w.g = this.tide > 0 || Math.random() < .04 * (1 + .2 * P.gear('lure')); } } continue; }
      w.grow = min(1, w.grow + dt); w.hit = max(0, w.hit - dt * 4); w.rest += dt; if (w.rest > 2) w.hp = min(1, w.hp + dt * .4);
      if (can && p.swing <= 0 && w.grow > .8 && hypot(w.x - p.x, w.z - p.z) < R + (w.big ? .4 : 0)) {
        hit = true; w.hit = 1; w.rest = 0; w.hp -= w.big ? .2 : .5; if (w.hp > .01) continue; w.dead = rnd(17, 11);
        const n = max(3, round(P.netCap() * .07)) * (w.big ? 4 : 1), room = P.netCap() - p.load, q = min(n, room), k = min(5, q); for (let i = 0; i < k; i++) { const c = floor(q / k) + (i < q % k ? 1 : 0); this.take({ v: 3, n: c, u: c * .75 * (w.g ? 5 : 1), g: !!w.g, x: w.x + rnd(.5, -.5), y: .5 + i * .2, z: w.z + rnd(.5, -.5) }); } this.emit('smash', { w, n: q });
      }
    }
    if (hit) { p.swing = WHACK; this.emit('whack', p); }
  }
  // ---- snails nibble the mat until you bump them; then everything comes back golden. Fireflies heat the knife
  doCritters(dt) {
    const p = this.p;
    for (const s of this.thieves) {
      if (!s.on) { s.cd -= dt; if (s.cd > 0) continue; const o = this.l.filter(l => this.open(l.s) && l.n > 20); s.cd = 4; if (!o.length) continue; const l = o[floor(rnd(o.length))], m = LINES[l.s].mat; Object.assign(s, { on: 1, l: l.s, x: m[0] - .5, z: m[3] + .8, t: 0, got: [], n: 0, go: false, bite: 0 }); this.emit('thief', s); }
      s.t += dt; const l = this.l[s.l], m = LINES[s.l].mat, out = s.t > 20 || s.got.length > 26; let tx = m[0] - 1, tz = m[3] + 2; if (out) { if (hypot(tx - s.x, tz - s.z) < .5) { s.on = 0; s.cd = rnd(45, 30); this.emit('gone', s); continue; } } else { tx = (m[0] + m[1]) / 2 + sin(s.t * .5) * 2; tz = (m[2] + m[3]) / 2 + cos(s.t * .7) * 1.6; }
      const dx = tx - s.x, dz = tz - s.z, d = hypot(dx, dz) || 1, v = min(d, dt * (out ? 1.9 : 1.2)); s.x += dx / d * v; s.z += dz / d * v; s.dir = turn(s.dir, Math.atan2(dx, dz), dt * 4);
      if (!out && (s.bite -= dt) <= 0) { s.bite = .4; const i = l.loose.findIndex(o => o.down && hypot(o.x - s.x, o.z - s.z) < 1.2); if (i >= 0) { const q = this.part(l, i, 1e9); s.got.push(q); s.n += q.n; this.emit('nibble', s); } }
      if (hypot(p.x - s.x, p.z - s.z) < 1.35) { for (const q of s.got) this.spill(l, { v: q.v, n: q.n, u: q.g ? q.u * 2 : q.u * 5, g: true }, s.x, 1, s.z); this.emit('bump', { x: s.x, z: s.z, n: s.n }); if (!s.n) P.S.cash += round(P.price(this.bay, 0) * 5); s.on = 0; s.cd = rnd(50, 34); P.touch(); }
    }
    for (const f of this.flies) {
      if (f.off > 0) { f.off -= dt; if (f.off <= 0) { const r = ROOMS.filter(o => o.s < 3 && this.open(o.s)); const q = r[floor(rnd(r.length))].r; f.r = q; f.x = f.tx = rnd(q[1] - 1, q[0] + 1); f.z = f.tz = rnd(q[3] - 1, q[2] + 1); } continue; }
      const dx = f.tx - f.x, dz = f.tz - f.z, d = hypot(dx, dz); if (d < .4) { f.tx = clamp(f.x + rnd(5, -5), f.r[0] + 1, f.r[1] - 1); f.tz = clamp(f.z + rnd(5, -5), f.r[2] + 1, f.r[3] - 1); } else { f.x += dx / d * dt * 1.3; f.z += dz / d * dt * 1.3; }
      if (this.frenzy <= 0 && this.heat < 1 && hypot(p.x - f.x, p.z - f.z) < 1.2) { this.heat = min(1, this.heat + .34); this.cool = 20; f.off = rnd(16, 9); this.emit('fly', f); }
    }
  }
  // ---- lost things: a purse or a dewdrop turns up now and then, and every few minutes a magpie drops a handful to hunt for
  spot(r, gap) {
    const seg = (x, z, a, b, w) => x > min(a[0], b[0]) - w && x < max(a[0], b[0]) + w && z > min(a[1], b[1]) - w && z < max(a[1], b[1]) + w, by = (x, z, a, d) => hypot(x - a[0], z - a[1]) < d;
    for (let i = 0; i < 60; i++) {
      const x = rnd(r[1] - 1.2, r[0] + 1.2), z = rnd(r[3] - 1.2, r[2] + 1.2); if (hypot(x - this.p.x, z - this.p.z) < 3.5 || this.finds.some(f => hypot(f.x - x, f.z - z) < gap) || AT.some(a => by(x, z, a, 1.7)) || GATES.some(g => by(x, z, g.p, 1.8) || by(x, z, g.q, 1.8))) continue;
      if (KITCHENS.some(k => by(x, z, k.pit, 2.4) || by(x, z, k.cash, 1.5) || seg(x, z, k.tray, k.counter, 1.3)) || LINES.some(l => seg(x, z, [l.mat[0], l.mat[2]], [l.mat[1], l.mat[3]], .8) || seg(x, z, l.feed[0], l.feed[1], 1.2) || by(x, z, l.lever, 1.6) || by(x, z, l.helper, 1.4) || by(x, z, l.arm, 1.2))) continue;
      return { x, z };
    }
    return null;
  }
  worth(n) { return ceil(max(P.price(this.bay, 0) * 15, P.autoRate(this.bay) * 6) * n); }
  doFinds(dt) {
    if (!this.st.b[1]) return; const p = this.p, open = ROOMS.filter(o => this.open(o.s)), h = this.hunt;
    if ((this.nextFind -= dt) <= 0) { this.nextFind = rnd(75, 45); const q = this.finds.filter(f => !f.hunt).length < 3 && this.spot(open[floor(rnd(open.length))].r, 3); if (q) this.finds.push({ ...q, k: Math.random() < .3 ? 7 : 6, t: 0, hunt: false }); }
    if (h) { h.t -= dt; if (h.t <= 0) { this.finds = this.finds.filter(f => !f.hunt); this.hunt = null; this.nextHunt = rnd(320, 240); this.emit('huntEnd', h); } }
    else if (this.tide <= 0 && !(this.legend && this.legend.close) && (this.nextHunt -= dt) <= 0) {
      const n = min(6, 3 + open.length), rooms = open.map(o => [Math.random(), o.r]).sort((a, b) => a[0] - b[0]), got = [], kinds = [0, 1, 2, 3, 4, 5].map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < n; i++) { const q = this.spot(rooms[i % rooms.length][1], 4) || this.spot(ROOMS[0].r, 2); if (!q) continue; const f = { ...q, k: kinds[i][1], t: -.7 - i * .3, hunt: true }; this.finds.push(f); got.push(f); }
      if (got.length < 3) { this.finds = this.finds.filter(f => !f.hunt); this.nextHunt = 30; } else { this.hunt = { t: 75, long: 75, all: got, n: 0 }; this.emit('hunt', this.hunt); }
    }
    for (let i = this.finds.length - 1; i >= 0; i--) {
      const f = this.finds[i]; f.t += dt; if (f.t < .3 || hypot(f.x - p.x, f.z - p.z) > 1.35) continue; this.finds.splice(i, 1); f.got = true;
      const pearl = f.k === 7 ? 1 : 0, cash = pearl ? 0 : this.worth(1); P.S.pearls += pearl; P.S.cash += cash; if (f.hunt && this.hunt) this.hunt.n++; if (P.order('find')) this.emit('order'); P.touch(); this.emit('find', { f, pearl, cash, n: this.hunt ? this.hunt.n : 0 });
      if (f.hunt && this.hunt && this.hunt.n >= this.hunt.all.length) { const cash = this.worth(5), pearls = 3; P.S.cash += cash; P.S.pearls += pearls; this.hunt = null; this.nextHunt = rnd(320, 240); this.emit('huntWon', { cash, pearls }); }
    }
  }
  // The closest treasure of the running hunt
  trail() { let b = null, bd = 1e9; for (const f of this.finds) if (f.hunt && f.t > 0) { const d = hypot(f.x - this.p.x, f.z - this.p.z) + (region(f.x, f.z) === region(this.p.x, this.p.z) ? 0 : 20) - (f === this.near ? 2 : 0); if (d < bd) { bd = d; b = f; } } this.near = b; return b && { at: [b.x, b.z], k: 'find' }; }
  // ---- walking
  move(dt, mx, mz) {
    const p = this.p, m = hypot(mx, mz); p.moving = m > .12;
    if (p.moving) { const a = Math.atan2(mx, mz), v = (p.patch && p.swing > 0 ? 4.9 : 6.1) * (1 + .06 * P.gear('fins')) * (window.gameConfig && window.gameConfig.walkSpeed || 1) * min(1, m), nx = p.x + mx / m * v * dt, nz = p.z + mz / m * v * dt; if (this.inside(nx, nz)) { p.x = nx; p.z = nz; } else if (this.inside(nx, p.z)) p.x = nx; else if (this.inside(p.x, nz)) p.z = nz; p.dir = turn(p.dir, a, dt * 12); p.still = 0; }
    else { p.still += dt; if (p.at >= 0) { const L = LINES[p.at]; p.dir = turn(p.dir, Math.atan2(L.at[0] - p.x, L.at[1] - p.z), dt * 8); } }
    for (let s = 0; s < 4; s++) if (this.open(s)) { const [x, z] = KITCHENS[s].pit, dx = p.x - x, dz = p.z - z, d = hypot(dx, dz) || .01; if (d < 1.2) { p.x = x + dx / d * 1.2; p.z = z + dz / d * 1.2; } }
    if (!this.inside(p.x, p.z)) { let bd = 1e9, bx = 0, bz = 0; for (const a of this.area) { const x = clamp(p.x, a[0], a[1]), z = clamp(p.z, a[2], a[3]), d = hypot(x - p.x, z - p.z); if (d < bd) { bd = d; bx = x; bz = z; } } p.x = bx; p.z = bz; }
  }
  fits(s, v) { return s === 3 || v === s || v === 3; }
  act(dt) {
    const p = this.p;
    for (const k of this.k) {
      if (!this.open(k.s)) continue; const L = KITCHENS[k.s];
      if (p.net.length && near(p, L.pit, 2.6) && p.net.some(q => this.fits(k.s, q.v))) { p.drop = (p.drop || 0) + dt * max(24, p.net.length * 2.2); while (p.drop >= 1) { p.drop--; let i = p.net.length - 1; while (i >= 0 && !this.fits(k.s, p.net[i].v)) i--; if (i < 0) break; const f = p.net.splice(i, 1)[0]; p.load -= f.n; k.raw += f.u; this.emit('drop', { s: k.s, f }); } }
      const cap = this.carryCap();
      if (!p.net.length && k.out >= 1 && near(p, L.tray, 1.5) && (!p.carry || p.kind === k.s) && p.carry < cap && !P.built(this.bay, 'belt', k.s)) { // a belt clears its own tray
        const n = floor(min(cap - p.carry, k.out, this.beat('pick', dt, max(14, k.out)))); if (n >= 1) { p.kind = k.s; p.carry += n; k.out -= n; this.emit('pick', { s: k.s, n }); } }
      if (p.carry && p.kind === k.s && near(p, [L.counter[0] - L.side * 1.3, L.counter[1]], 1.7)) { const n = floor(min(p.carry, this.beat('give', dt, max(14, p.carry * 1.6)))); if (n >= 1) { p.carry -= n; k.stock += n; this.emit('give', { s: k.s, n }); } }
      if (k.pile > 0 && (near(p, L.cash, 1.5) || P.built(this.bay, 'cashier'))) { const auto = !near(p, L.cash, 1.5); k.pt = (k.pt || 0) + dt; if (k.pt > (auto ? 1.1 : .07)) { k.pt = 0; const n = ceil(auto ? k.pile : max(k.pile * .3, min(k.pile, this.B.price[0] * 3))); k.pile -= min(n, k.pile); P.S.cash += n; this.emit('cash', { s: k.s, n, auto }); } }
    }
    // Standing on a pad pays for it, faster the longer you stay
    const pad = this.pads().find(q => near(p, q.at, 1.05)); if (!pad || (p.still < .12 && !near(p, pad.at, .6))) { this.payT = 0; return; }
    const left = pad.cost - pad.paid; if (P.S.cash < 1 || left <= 0) return; this.payT += dt;
    const n = min(left, floor(P.S.cash), ceil(pad.cost * dt * min(2.2, .55 + this.payT * 1.6))); if (n <= 0) return; P.S.cash -= n; this.st.paid[pad.i] = pad.paid + n; this.emit('pay', { pad, n, f: (pad.paid + n) / pad.cost }); if (pad.paid + n >= pad.cost) this.build(pad);
  }
  beat(k, dt, rate) { const a = (this['_' + k] || 0) + dt * rate, n = floor(a); this['_' + k] = a - n; return n; }
  rawCap(s) { return 70 + 3 * P.netCap() + 80 * P.built(this.bay, 'cook', s); }
  carryCap() { return round(16 + P.netCap() * .75); }
  scale() { return this.B.price[0] / 2 * this.B.grow; }
  pads() {
    const out = [], b = this.st.b, most = b[4] ? 3 : 2;
    for (const i of ORDER) { const q = PADS[i], at = AT[i]; if (out.length >= most || (!b[4] && ORDER.indexOf(i) > ORDER.indexOf(4))) break; if (b[i] || (q.k === 'ship' && this.bay === BAYS.length - 1) || (q.s && q.k !== 'gate' && !this.open(q.s)) || (q.s === 3 && !this.open(1)) || (q.k === 'gate' && !this.open(GATES[q.s - 1].a)) || out.some(o => abs(o.at[0] - at[0]) < 2.4 && abs(o.at[1] - at[1]) < 2.4)) continue; out.push({ ...q, at, i, cost: round(q.cost * this.scale()), paid: this.st.paid[i] || 0 }); }
    if (!out.length || (b[37] && out.length < most)) out.push({ ...RENOWN, at: RENOWN_AT, i: 99, cost: round(RENOWN.cost * this.scale() * Math.pow(1.32, this.st.ren)), paid: this.st.paid[99] || 0 });
    return out;
  }
  build(pad) {
    delete this.st.paid[pad.i]; if (pad.i === 99) this.st.ren++; else this.st.b[pad.i] = 1; if (P.order('pad')) this.emit('order');
    if (pad.k === 'tower') P.S.pearls += 10; if (pad.k === 'ship' && P.S.bays.length === this.bay + 1) P.S.bays.push(P.newBay()); if (pad.k === 'gate' || pad.k === 'reef') this.zones(); this.hire(); P.touch(); this.emit('build', pad);
  }
  // ---- porters: fetch slices from their mat, cut some themselves when it is empty, and carry them to their kitchen
  hire() { for (let s = 0; s < 4; s++) { const have = this.crew.filter(c => c.s === s).length, L = KITCHENS[s]; for (let i = have; i < P.built(this.bay, 'fisher', s); i++) this.crew.push({ s, x: L.pit[0] + 2 * L.side * (i ? -1 : 1), z: L.pit[1] + 2, dir: PI, load: 0, mode: 0, to: null, wait: 0, i: this.crew.length, cut: 0, v: s === 3 ? 1 : s, g: false }); } }
  doCrew(dt) {
    const v = P.crewSpeed() * dt;
    for (const c of this.crew) {
      const cap = P.crewLoad(this.bay, c.s), L = KITCHENS[c.s], l = this.l[c.s === 3 ? 1 : c.s], m = LINES[l.s].mat, k = this.k[c.s];
      if (c.busy) {
        if (c.mode === 1) { // At the mat: scoop, or pull the lever if there is nothing to scoop
          c.wait -= dt; c.cut -= dt; const need = cap - c.load; let i = l.loose.length - 1; if (need > .4 && i >= 0 && l.loose[i].t > .5) { const o = l.loose[i], q = this.part(l, i, max(1, ceil(min(need, dt * cap * 1.6) / (o.u / o.n)))); c.load += q.u; c.g = q.g; if (Math.random() < .5) this.emit('scoop', { c, q }); } else if (i < 0 && c.cut <= 0) { c.cut = .75; this.chop(l, 1); }
          if (c.load >= cap - .4 || (c.wait <= 0 && c.load > cap * .5) || c.wait < -9) { c.busy = false; c.mode = 0; c.to = this.side(c.s, 1.75, c.i % 2 ? .5 : -.5); }
        } else { if (k.raw < this.rawCap(c.s) + 40) { const n = min(c.load, dt * cap / .5); c.load -= n; k.raw += n; if (Math.random() < dt * 14) this.emit('drop', { s: c.s, f: { v: c.v, g: c.g }, x: c.x, z: c.z }); } if (c.load < .01) { c.load = 0; c.busy = false; c.to = null; } }
        if (c.busy) continue;
      }
      if (!c.to) { c.mode = 1; const u = rnd(.45, .1); c.to = [clamp(L.pit[0], m[0] + .6, m[1] - .6) * (1 - u) + rnd(m[1] - .8, m[0] + .8) * u, clamp(L.pit[1], m[2] + .8, m[3] - .5) * (1 - u) + rnd(m[3] - .6, m[2] + .8) * u]; }
      const q = this.route(c.to, c), dx = q[0] - c.x, dz = q[1] - c.z, d = hypot(dx, dz); if (d < v + .05) { c.x = q[0]; c.z = q[1]; if (q === c.to) { c.busy = true; c.wait = 2.2; c.cut = .3; } } else {
        c.x += dx / d * v; c.z += dz / d * v; c.dir = turn(c.dir, Math.atan2(dx, dz), dt * 9);
        for (const o of KITCHENS) { const ex = c.x - o.pit[0], ez = c.z - o.pit[1], e = hypot(ex, ez) || .01, r = 1.35; if (e < r) { c.x = o.pit[0] + ex / e * r - ez / e * v * .7; c.z = o.pit[1] + ez / e * r + ex / e * v * .7; if (hypot(q[0] - o.pit[0], q[1] - o.pit[1]) < r + .3 && q === c.to) c.to = [c.x, c.z]; } }
      }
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
        if (k.want <= 0) { const vip = k.vip; k.n++; k.serve = .3; if (k.s === 3) k.serve = 3.4; k.vip = k.s < 3 && k.n % 45 === 30; k.want = k.vip ? 24 + 12 * this.bay : this.want(k.s); let done = P.order('serve'); if (vip) { P.S.pearls++; done = P.order('vip') || done; } this.emit('served', { s: k.s, vip }); if (done) this.emit('order'); }
      }
    }
    while (P.S.xp >= needXp(P.S.lvl)) { P.S.xp -= needXp(P.S.lvl); P.S.lvl++; const pearls = 2 + (P.S.lvl % 5 === 0 ? 5 : 0); P.S.pearls += pearls; P.touch(); this.emit('level', { lvl: P.S.lvl, pearls }); }
    if (this.st.star < STARS.length && this.st.served >= STARS[this.st.star]) { const pearls = STAR_PEARLS[this.st.star++]; P.S.pearls += pearls; P.touch(); this.emit('star', { n: this.st.star, pearls }); }
  }
  step(dt, mx = 0, mz = 0) {
    this.t += dt; this.move(dt, mx, mz); this.doLever(dt); this.doLines(dt); this.doPatch(dt); this.act(dt); this.doCrew(dt); this.doKitchens(dt); this.doCritters(dt); this.doFinds(dt);
    // Today's champion is announced once the first porter works, then takes the place of the next vegetable at home
    if (!this.legend && !this.legendDue && P.legendHere(this.bay) && (this.bay > 0 || this.st.b[1])) { this.legendT -= dt; if (this.legendT <= 0) this.legendDue = true; } if (this.legend) this.legend.close = near(this.p, LINES[0].lever, 6) || this.p.on === 0;
    // Golden hour: everything on the rails turns gold
    if (this.tide > 0) { this.tide -= dt; if (this.tide <= 0) { this.nextTide = rnd(210, 160); this.emit('tideEnd'); } }
    else if (this.st.b[1]) { this.nextTide -= dt; if (this.nextTide <= 0) { this.tide = 22; for (const l of this.l) if (l.veg) l.veg.gold = true; for (const w of this.wild) w.g = true; this.emit('tide'); } }
    this.bg += dt; if (this.bg > 1) { let r = 0; P.S.bays.forEach((_, i) => { if (i !== this.bay) r += P.autoRate(i); }); P.S.cash += r * .35 * this.bg; this.bg = 0; }
  }
  // Where to stand at kitchen s when coming from its mat: r away from the middle, a little to one side
  side(s, r, off = 0) { const L = KITCHENS[s], m = LINES[s === 3 ? 1 : s].mat, w = s === 3 ? L.tray : [(m[0] + m[1]) / 2, (m[2] + m[3]) / 2], a = Math.atan2(w[0] - L.pit[0], w[1] - L.pit[1]) + off; return [L.pit[0] + sin(a) * r, L.pit[1] + cos(a) * r]; }
  // Straight line, or the next gate on the shortest way there. Rooms form a small tree, so a breadth-first search is enough.
  route(at, who = this.p) {
    const from = region(who.x, who.z), to = region(at[0], at[1]);
    const on = GATES.find(b => this.open(b.s) && (b.p[0] === b.q[0] ? abs(who.x - b.p[0]) < 1.6 && who.z > min(b.p[1], b.q[1]) + .3 && who.z < max(b.p[1], b.q[1]) - .3 : abs(who.z - b.p[1]) < 1.6 && who.x > min(b.p[0], b.q[0]) + .3 && who.x < max(b.p[0], b.q[0]) - .3)), exit = on && (on.b === from ? on.q : on.p);
    if (from === to) return exit || at; const seen = { [from]: 1 }, open = [[from, null]];
    while (open.length) {
      const [n, first] = open.shift();
      for (const b of GATES.filter(b => this.open(b.s) && (b.a === n || b.b === n))) { const m = b.a === n ? b.b : b.a; if (seen[m]) continue; const go = first || { b, back: b.b === n }; if (m === to) { if (on && go.b !== on) return exit; const A = go.back ? go.b.q : go.b.p, Z = go.back ? go.b.p : go.b.q, along = A[0] === Z[0], off = along ? abs(who.x - A[0]) : abs(who.z - A[1]), s = along ? (who.z - A[1]) * Math.sign(Z[1] - A[1]) : (who.x - A[0]) * Math.sign(Z[0] - A[0]); return s > -.4 && off < 1.1 ? Z : A; } seen[m] = 1; open.push([m, go]); }
    }
    return at;
  }
  // Where a sensible gardener would go next. Drives the guide arrow, and the bot that checks pacing.
  guide() {
    const p = this.p, S = P.S, cap = P.netCap(), pads = this.pads(), can = pads.find(q => q.cost - q.paid <= S.cash), L = KITCHENS, far = a => hypot(a[0] - p.x, a[1] - p.z), wait = k => (k.raw + k.out * .5) / P.cookRate(this.bay, k.s);
    if (p.carry) return { at: [L[p.kind].counter[0] - L[p.kind].side * 1.3, L[p.kind].counter[1]], k: 'counter' };
    const g = this.goal; if (p.net.length && (p.load >= cap * .97 || !g || g.mode === 'go' || (g.s < 3 ? this.l[g.s].n < 1 && g.mode === 'mat' : !p.patch))) {
      if (g) g.mode = 'go'; const v = p.net[p.net.length - 1].v; let s = v < 3 ? v : 0, best = 1e9; for (const k of this.k) { if (!this.open(k.s) || !this.fits(k.s, v)) continue; const c = wait(k) / (1 + k.s * .6) + far(L[k.s].pit) * .25; if (c < best) { best = c; s = k.s; } } return { at: this.side(s, 1.7), k: 'pit' }; }
    if (!p.net.length) {
      if (g && g.mode === 'go') this.goal = null; if (can) return { at: can.at, k: 'pad' };
      for (const k of this.k) if (this.open(k.s) && k.pile > 0 && !P.built(this.bay, 'cashier') && (k.pile + S.cash >= min(...pads.map(q => q.cost - q.paid)) || k.pile > S.cash * .5 + 8)) return { at: L[k.s].cash, k: 'cash' };
      for (const k of [...this.k].reverse()) if (this.open(k.s) && !P.built(this.bay, 'belt', k.s)) { if (k.out >= min(10, this.carryCap()) || (k.out >= 1 && k.raw < 1)) return { at: L[k.s].tray, k: 'tray' }; if (k.raw >= 1 && k.out + k.raw >= 8 && far(L[k.s].pit) < 6) return { at: L[k.s].tray, k: 'tray', wait: true }; }
    }
    // Pick a rail: a good price, a kitchen that is not swamped, not too far away
    if (!this.goal) { let s = 0, best = -1; for (let i = 0; i < 4; i++) { if (i === 3 ? !this.open(4) || !this.open(3) : !this.open(i)) continue; const at = i === 3 ? GATES[3].q : LINES[i].lever, v = P.price(this.bay, i) / (1 + wait(this.k[i]) / 10) / (1 + far(at) / 25) * (i === 3 ? .6 : 1); if (v > best) { best = v; s = i; } } this.goal = { s, mode: 'chop' }; }
    const q = this.goal; if (q.s === 3) { if (!p.patch) return { at: [(WILD[0] + WILD[1]) / 2, (WILD[2] + WILD[3]) / 2], k: 'fish' }; let b = null, bd = 1e9; for (const w of this.wild) if (w.dead <= 0 && w.grow > .8) { const d = hypot(w.x - p.x, w.z - p.z); if (d < bd) { bd = d; b = w; } } return { at: b ? [clamp(b.x, WILD[0] + .4, WILD[1] - .4), clamp(b.z, WILD[2] + .4, WILD[3] - .4)] : [(WILD[0] + WILD[1]) / 2, (WILD[2] + WILD[3]) / 2], k: 'fish' }; }
    const l = this.l[q.s], need = min(cap - p.load, P.matCap() * .8); if (q.mode === 'chop' && l.n >= need) q.mode = 'mat'; if (q.mode === 'mat' && l.n < 1) q.mode = 'chop';
    if (q.mode === 'chop') return { at: LINES[q.s].lever, k: 'lever', s: q.s }; let b = null, bd = 1e9; for (const o of l.loose) if (o.down) { const d = hypot(o.x - p.x, o.z - p.z) + (o === this.aim ? -.8 : 0); if (d < bd) { bd = d; b = o; } } this.aim = b; const m = LINES[q.s].mat; return { at: b ? [b.x, b.z] : [(m[0] + m[1]) / 2, (m[2] + m[3]) / 2], k: 'fish' };
  }
}
