// The rules of Crownstead, free of DOM and drawing so that a bot can play it.
import { SHOT, TOWN, FENCE, END, GAP, HALL, DIRS, onGate, site, CORNER, CHEST, ZONES, MINE_PILE, LVL, TOWERS, PADS, RENOWN, padAt, PADNAME, FENCEHP, HALLHP, FOES, BANDS, REALMS, ROADWAVE, WAVES, STARS, bossWave, DECREES, needXp } from './data.js';
import { S, built, gear, coinMult, order, touch } from './save.js';
const { hypot, min, max, abs, atan2, sin, cos, PI, floor, ceil, pow, round } = Math, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const HP = 1.112, LANES = 7, turn = (a, b, k) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return a + d * min(1, k); };

export class Sim {
  constructor(r, emit) {
    this.r = r; this.R = REALMS[r]; this.st = S.realms[r]; this.emit = emit; this.hallHit = 9; this.t = 0; this.cfg = window.gameConfig || {};
    this.foes = []; this.coins = []; this.shots = []; this.arrows = []; this.haz = []; this.queue = []; this.choice = null; this.boss = null; this.bless = 0; this.blessCd = 0; this.freeze = 0; this.charge = 0; this.siegeT = 3; this.rallyT = 0;
    this.p = { x: 0, z: -TOWN - .1, dir: PI, hp: 1, hit: 9, atk: 0, swing: 9, moving: false, down: 0, horse: 0, still: 0 }; this.p.hp = this.maxHp();
    this.chest = 0; this.pile = 0; this.fence = [0, 1, 2, 3].map(g => ({ g, hp: 0, hit: 9 })); this.hall = 1; this.squires = []; this.archers = []; this.knights = [];
    this.calm = this.st.wave === 1 && !this.st.b[0] ? .1 : 3; this.on = false; this.total = 1; this.killed = 0; this.setup(true);
  }
  lv(k, g, s) { return built(this.r, k, g, s); }
  dec(k) { return this.st.dec[k] || 0; }
  open(g) { return this.st.wave >= ROADWAVE[this.R.open.indexOf(g)]; }
  // The road's sideways bend at distance u from the town centre
  bend(g, u) { return u < FENCE ? 0 : (g % 2 ? 1 : -1) * (this.r % 2 ? -1 : 1) * 3.4 * sin((u - FENCE) * .23) * min(1, (u - FENCE) / 9); }
  road(g, u, o = 0) { return onGate(g, u, this.bend(g, u) + o); }
  maxHp() { return 100 * (1 + .12 * gear('heart')) * (1 + .25 * this.dec('heart')) * (1 + .35 * this.lv('hall')); }
  speed() { return 6.6 * (1 + .06 * gear('boots')) * (this.p.horse > 0 ? 1.4 : 1) * (this.cfg.kingSpeed || 1); }
  dmg() { return 11 * (1 + .1 * gear('sword')) * (1 + .02 * (S.lvl - 1)) * (1 + .3 * this.dec('edge')) * [1, 1.8, 3.2][this.lv('hall')] * (1 + .1 * this.st.ren); }
  crit() { return .04 + .07 * this.dec('crit'); }
  reach() { return 2.4 * (1 + .12 * gear('magnet')); }
  need() { return 42 / (1 + .08 * gear('horn')) / (1 + .2 * this.dec('horn')); }
  rally() { return 4.4 + .5 * this.lv('hall'); }
  hallMax() { return HALLHP[this.lv('hall')] * this.R.tough; }
  fenceMax(g) { return FENCEHP[1 + this.lv('fence', g)] * this.R.tough * (1 + .35 * this.dec('wall')); }
  towerMult() { return (1 + .06 * gear('tower')) * (1 + .15 * this.dec('arrows')) * (1 + .3 * this.lv('forge')) * (1 + .1 * this.st.ren) * (this.cfg.towerPower || 1); }
  hpAt(w) { return 10 * this.R.tough * pow(HP, w - 1) * pow(1.07, this.heat()) * (w > WAVES ? pow(1.03, w - WAVES) : 1) * (this.cfg.hordeStrength || 1); }
  heat() { return clamp(this.st.heat || 0, -8, 12); }
  coinAt(w) { return this.R.price * pow(w > WAVES ? 1.04 : 1.115, w > WAVES ? w - WAVES : w - 1) * (w > WAVES ? 23.5 : 1) * coinMult() * (1 + .12 * this.dec('gold')) * (1 + .1 * this.st.ren); }

  setup(first) {
    const old = this.towers || []; this.towers = [];
    for (let g = 0; g < 4; g++) for (let s = 0; s < 2; s++) { const l = this.lv('tower', g, s), id = '' + g + s; if (l && this.st.t[id]) { const a = site(g, s), o = old.find(q => q.id === id); this.towers.push(o ? Object.assign(o, { l }) : { id, g, s, l, k: this.st.t[id], x: a[0], z: a[1], dir: atan2(DIRS[g][0], DIRS[g][1]), cd: .5, kick: 9, stun: 0, rally: 0, target: null }); } }
    const fill = (a, n, f) => { while (a.length < n) a.push(f(a.length)); };
    fill(this.squires, this.lv('squire') * 2, i => ({ i, x: CORNER.squire[0] - 2, z: CORNER.squire[1] - 2 + i * .4, dir: 0, load: 0, n: 0, moving: false })); fill(this.archers, this.lv('barracks') * 3, i => ({ i, x: CORNER.barracks[0] + 2, z: CORNER.barracks[1] + 2, dir: 0, cd: rnd(1), kick: 9, moving: false })); fill(this.knights, this.lv('stable'), i => ({ i, g: 0, u: 20, out: 1, x: 15, z: 15, dir: 0, hit: 0 }));
    this.posts(); if (first) this.mend();
  }
  // Every open gate gets its own archers, standing left and right of it. They only move when a new road opens or a friend joins
  posts() { const G = this.R.open.filter(g => this.open(g)); for (const a of this.archers) { const j = floor(a.i / G.length), g = G[a.i % G.length]; a.at = onGate(g, TOWN - .75, (j % 2 ? 1 : -1) * (2.75 + floor(j / 2) * .95)); a.g = g; } const id = this.archers.map(a => a.g).join(''); if (this.postId !== undefined && this.postId !== id) this.emit('posts', {}); this.postId = id; }
  mend() { for (const f of this.fence) { f.hp = this.fenceMax(f.g); f.broken = false; } this.hall = this.hallMax(); }

  // ---- waves
  startWave() {
    const w = this.st.wave, R = this.R, gates = R.open.filter(g => this.open(g)), k = bossWave(w), [A, B] = this.bands(w);
    this.queue = []; this.on = true; this.killed = 0; const fresh = w === 1 && this.r === 0, base = round(min(210, 24 + 5.6 * w + this.r * 5) * (this.cfg.hordeSize || 1) * (k ? .66 : 1));
    const heavy = m => { let a = 0, h = 0; for (const q in m) { a += m[q]; h += m[q] * FOES[q].hp; } return h / a; }, n = round(base * clamp(pow(.86 / heavy(A.m), .75), .4, 1.05));
    const pick = m => { let q = 0; for (const c in m) q += m[c]; q = rnd(q); for (const c in m) { q -= m[c]; if (q <= 0) return c; } return 'grunt'; };
    // Platoons take turns on the open roads; the newest road always gets its share
    const size = 18, blocks = ceil(n / size); let t = 0; for (let b = 0; b < blocks; b++) { const g = gates[(b + w) % gates.length], c = min(size, n - b * size), band = b % 3 === 2 ? B : A; for (let i = 0; i < c; i++) this.queue.push({ t: t + floor(i / 2) * .33, g, k: fresh ? 'grunt' : pick(band.m), o: (i % 2 - .5) * 1.05 }); t += (gates.length > 1 ? 2.7 : 4) + (b % gates.length === gates.length - 1 ? 1.2 : 0) - min(1, w * .03); }
    const eng = [A.u, B.u].reduce((L, u, j) => { if (u) for (let i = 0; i < (j ? 1 : 1 + floor((w + this.r * 5) / 11)) && i < 4; i++) L.push(u); return L; }, []), brutes = w < 3 && !this.r ? w > 1 ? 1 : 0 : max(1, floor((w + this.r * 2) / 3.2) + 1 - eng.length); for (let i = 0; i < brutes; i++) this.queue.push({ t: 3 + i * t / brutes, g: gates[(i * 3 + w) % gates.length], k: 'brute', o: 0 }); eng.forEach((u, i) => this.queue.push({ t: 1.5 + i * t / eng.length, g: gates[(i + w) % gates.length], k: u, o: 0 }));
    if (k) this.queue.push({ t: 2, g: gates[(w / 5 + this.r) % gates.length | 0], k, o: 0 });
    this.queue.sort((a, b) => a.t - b.t); this.total = this.queue.length; this.wt = 0; if (fresh) for (const q of this.queue) q.t -= 2; this.near = fresh;
    this.emit('wave', { w, k, band: A, debut: A.k && !S.book[A.k], road: gates.find(g => ROADWAVE[R.open.indexOf(g)] === w && w > 1) });
  }
  // Captains and bosses come without engines. Two armies per wave: the first gives it its name, the second mixes in. New ones debut on their own wave, then they take turns
  bands(w) {
    if (w === 5) return [BANDS[0], BANDS[1]]; const at = b => this.r ? ceil(b.w * (this.r > 1 ? .4 : .8)) : b.w, L = v => { const U = BANDS.filter(b => at(b) <= v), d = this.r ? null : BANDS.find(b => b.w === v); return d || U[(v * 5 + this.r * 3) % U.length]; };
    const U = BANDS.filter(b => at(b) <= w && !(b.u && bossWave(w))); let A = L(w); if (!U.includes(A)) A = U[(U.length + w) % U.length]; if (w > 1 && A === L(w - 1)) A = U[(U.indexOf(A) + 1) % U.length]; const B = U[(U.indexOf(A) + 1 + (w * 7) % max(1, U.length - 1)) % U.length]; return [A, B];
  }
  spawn(q) {
    const F = FOES[q.k], w = this.st.wave, base = this.hpAt(w), hp = base * F.hp * (q.k === 'boss' ? 1 + w * .012 : 1), u = q.u || (this.near && q.t < 3 ? 23 + rnd(1) - q.t * 2 : END - (F.big > 1 ? 4 : 0));
    const e = { k: q.k, F, g: q.g, u, col: q.o, lane: 0, o: q.o, hp, mx: hp, sp: F.sp * rnd(1.06, .94), ph: rnd(6), cd: rnd(1), c: floor(rnd(3)), dir: 0, x: 0, z: 0, slow: 0, stun: 0, burn: 0, bt: 0, hit: 9, swing: 9, dead: false, v: F.v * this.coinAt(w), hunt: 0, tired: 0 };
    if (!F.big && Math.random() < clamp((w - 7) * .025 + this.r * .04, 0, .5)) { e.vet = 1; e.hp = e.mx = hp * 2; e.v *= 1.5; }
    if (F.big) { e.lane = 3; } else { this.li = ((this.li || 0) + 3) % LANES; e.lane = this.li; } if (F.big > 1) { e.act = null; e.at = 3; e.free = false; this.boss = e; this.emit('boss', e); }
    const a = this.road(e.g, e.u, e.o); e.x = a[0]; e.z = a[1]; this.foes.push(e); return e;
  }
  endWave() {
    const w = this.st.wave, k = bossWave(w), st = this.st; this.on = false; this.calm = 5; this.near = false; const worn = this.fence.filter(f => f.hp < this.fenceMax(f.g) * .98).map(f => f.g), low = this.hall / this.hallMax(); st.heat = clamp((st.heat || 0) + (low < .5 ? -1 : low < .85 ? 0 : this.breaches ? .35 : 1), -8, 12); this.breaches = 0; this.mend(); this.towers.forEach(t => { t.stun = t.doom = 0; }); if (worn.length || low < .98) this.emit('repair', { worn, hall: low < .98 }); st.best = max(st.best, w); S.waves++; if (order('wave')) this.emit('order'); if (k && k !== 'boss') { S.rubies += 2; }
    while (st.star < 3 && st.best >= STARS[st.star]) { st.star++; S.rubies += st.star * 3; this.emit('star', { n: st.star, rubies: st.star * 3 }); }
    st.wave++; touch(); this.emit('clear', { w, k }); this.setup();
    if (k) this.offerDecree();
  }
  offerDecree() { const pool = DECREES.filter(d => this.dec(d.id) < 6 && (d.id !== 'bow' || this.lv('barracks'))), out = []; while (out.length < 3) out.push(pool.splice(floor(rnd(pool.length)), 1)[0]); this.choice = { k: 'decree', list: out }; this.emit('choice', this.choice); }
  offerTower(pad, i) { const open = Object.keys(TOWERS).filter(k => !TOWERS[k].realm || this.r >= TOWERS[k].realm), n = this.towers.length, last = this.towers.length ? this.towers[this.towers.length - 1].k : ''; let a = 'bolt', b; if (n === 0) b = 'frost'; else if (n === 1) b = 'flame'; else { const q = open.slice(); a = q.splice(floor(rnd(q.length)), 1)[0]; const z = q.filter(k => k !== last); b = z[floor(rnd(z.length))]; } this.choice = { k: 'tower', list: [a, b], pad, i }; this.emit('choice', this.choice); }
  choose(i) { const c = this.choice; if (!c) return; this.choice = null; if (c.k === 'decree') { const d = c.list[i]; this.st.dec[d.id] = this.dec(d.id) + 1; this.mend(); touch(); this.emit('decree', d); } else { this.st.t['' + c.pad.g + c.pad.s] = c.list[i]; this.finish(c.pad, c.i); } }

  // ---- building
  pads() {
    if (this.choice) return []; const st = this.st, out = [], seen = {}; for (let i = 0; i < PADS.length && out.length < 4; i++) { const p = PADS[i]; if (st.b[i] || p.w > st.wave) continue; const g = p.g === undefined ? undefined : this.R.open[p.g], key = p.k + (g === undefined ? '' : g) + (p.s || 0); if (seen[key]) continue; seen[key] = 1; const q = { ...p, g }, at = padAt(q); if (out.some(o => hypot(o.at[0] - at[0], o.at[1] - at[1]) < 2.6)) continue; out.push({ ...q, i, at, cost: round(p.c * this.R.price * this.R.dear), paid: st.paid[i] || 0 }); }
    if (!out.length && st.b.every(x => x)) { const c = RENOWN * this.R.price * this.R.dear * pow(1.32, st.ren); out.push({ k: 'renown', i: -1, at: padAt({ k: 'renown' }), cost: round(c), paid: st.paid[-1] || 0 }); } return out;
  }
  finish(p, i) { const st = this.st; delete st.paid[i]; if (i < 0) st.ren++; else st.b[i] = 1; touch(); const old = this.fence.map(f => f.hp / this.fenceMax(f.g)); this.postId = undefined; this.setup(); if (p.k === 'hall') { this.hall = this.hallMax(); this.p.hp = this.maxHp(); } if (p.k === 'fence') { this.fence[p.g].hp = this.fenceMax(p.g); this.fence[p.g].broken = false; } else this.fence.forEach((f, j) => { f.hp = max(0, min(1, old[j])) * this.fenceMax(j); });
    if (order('build')) this.emit('order'); this.emit('build', { ...p, name: p.k === 'tower' ? TOWERS[st.t['' + p.g + p.s]].name : p.k === 'fence' ? 'Barricade' : PADNAME[p.k], l: p.k === 'renown' ? st.ren : this.lv(p.k, p.g, p.s) }); }

  // ---- damage
  hurt(e, d, src, push = 0) {
    if (e.dead || e.under || (e.F.fly && (src === 'blast' || src === 'flame' || src === 'knight'))) return; if (e.F.guard && (src === 'bolt' || src === 'arrow')) d *= .4; if (e.F.big > 1 && src === 'king') d *= 1.4; const crit = src !== 'burn' && src !== 'flame' && Math.random() < this.crit(); if (crit) d *= 2.5; e.hp -= d; if (src !== 'burn') e.hit = 0; if (push && !e.F.big) e.u = min(END, e.u + push);
    if (crit && (src === 'king' || Math.random() < .3)) this.emit('crit', { e, d }); if (e.hp <= 0) this.kill(e, src);
  }
  kill(e, src) {
    e.dead = true; this.killed++; S.kills++; const F = e.F, xp = F.big ? [0, 6, 40, 160][F.big] : 1; S.xp += xp; while (S.xp >= needXp(S.lvl)) { S.xp -= needXp(S.lvl); S.lvl++; const r = S.lvl % 5 ? 2 : 7; S.rubies += r; this.emit('level', { lvl: S.lvl, rubies: r }); }
    const id = e.k === 'grunt' ? 'g' + this.r : e.k === 'boss' ? 'b' + this.r : e.k; const first = !S.book[id]; S.book[id] = (S.book[id] || 0) + 1; this.charge = min(1, this.charge + (F.big ? .12 : 1) / this.need() * (F.big ? this.need() : 1));
    let o = order('kill'); if (F.big === 1) o = order('brute') || o; if (F.big === 2) o = order('captain') || o; if (o) this.emit('order');
    const n = F.big ? [0, 6, 18, 40][F.big] : F.v > 2 ? 2 : 1; for (let i = 0; i < n; i++) this.drop(e.x + rnd(.4, -.4) * (F.big || 1) * 1.6, e.z + rnd(.4, -.4) * (F.big || 1) * 1.6, e.v / n);
    if (F.siege) this.haz = this.haz.filter(h => h.own !== e); this.emit('kill', { e, src, first, id });
    if (F.big > 1) { if (this.boss === e) this.boss = null; this.haz = this.haz.filter(h => h.own !== e); if (e.k === 'boss') { const f0 = !this.st.boss; this.st.boss++; const r = f0 ? 15 : 6; S.rubies += r; this.emit('bossDown', { e, first: f0, rubies: r, last: this.r === REALMS.length - 1 }); } else this.emit('captainDown', { e, rubies: 2 }); }
  }
  drop(x, z, v) { if (abs(abs(x) - TOWN) < .7 && abs(z) < TOWN + .7) x += x > 0 ? 1.2 : -1.2; if (abs(abs(z) - TOWN) < .7 && abs(x) < TOWN + .7) z += z > 0 ? 1.2 : -1.2; if (this.coins.length > 170) { const c = this.coins[floor(rnd(this.coins.length))]; c.v += v; return; } this.coins.push({ x, z, v, t: 0, r: rnd(6), own: null }); }
  area(x, z, r, d, src, slow = 0, stun = 0, push = 0) { let n = 0; for (const e of this.foes) if (!e.dead && !e.under && hypot(e.x - x, e.z - z) < r + (e.F.big || 0) * .5) { if (slow) e.slow = max(e.slow, e.F.big > 1 ? slow * .4 : slow); if (stun) e.stun = max(e.stun, e.F.big > 1 ? stun * .3 : stun); this.hurt(e, d, src, push); n++; } return n; }
  hurtKing(d) { const p = this.p; if (p.down > 0 || p.safe > 0) return; p.hp -= d; p.hit = 0; this.emit('hurt', { d }); if (p.hp <= 0) this.knock(); }
  knock() { const p = this.p, lose = S.cash * .25; S.cash -= lose; p.down = 3; p.horse = 0; p.hp = 0; for (let i = 0; i < 16; i++) this.drop(p.x + rnd(2.4, -2.4), p.z + rnd(2.4, -2.4), lose / 16); this.emit('down', {}); }
  hurtFence(g, d) { const f = this.fence[g]; if (f.broken) return; f.hp -= d; f.hit = 0; if (f.hp <= 0) { f.hp = 0; f.broken = true; this.breaches = (this.breaches || 0) + 1; this.emit('breach', { g }); } }
  hurtHall(d) { if (!this.on) return; this.hall -= d; this.hallHit = 0; if (this.hall <= 0) this.fall(); }
  // The town falls: the horde is thrown back and the same wave starts again. Nothing built or earned is lost
  fall() { this.st.falls++; this.st.heat = clamp((this.st.heat || 0) - 2.5, -8, 12); this.breaches = 0; this.foes = []; this.queue = []; this.shots = []; this.haz = []; this.boss = null; this.on = false; this.calm = 6; this.mend(); this.p.hp = this.maxHp(); const pay = 40 * this.coinAt(this.st.wave); for (let i = 0; i < 24; i++) this.drop(cos(i) * rnd(5, 3), sin(i) * rnd(5, 3), pay / 24); touch(); this.emit('fall', { w: this.st.wave }); }

  skill() {
    if (this.charge < 1 || this.p.down > 0) return false; this.charge = 0; const p = this.p, b = this.dmg() * 5 + this.hpAt(this.st.wave) * 1.6; if (order('skill')) this.emit('order');
    if (S.skill === 'frost') { for (const e of this.foes) if (!e.dead) { e.stun = max(e.stun, e.F.big > 1 ? 2 : 5); e.ice = e.stun; this.hurt(e, b * .3, 'skill'); } }
    else if (S.skill === 'meteor') { const L = this.foes.filter(e => !e.dead && e.u < 30); for (let i = 0; i < 12; i++) { const e = L.length ? L[floor(rnd(L.length))] : null, x = e ? e.x : p.x + rnd(6, -6), z = e ? e.z : p.z + rnd(6, -6); this.shots.push({ k: 'meteor', x: x + 5, y: 17, z: z - 5, tx: x, ty: 0, tz: z, t: -i * .13, d: .55, dmg: b * .7, r: 2.7 }); } }
    else { p.safe = .6; this.area(p.x, p.z, 5.6, b, 'skill', 0, 1.6, 2.4); }
    this.emit('skill', { k: S.skill }); return true;
  }

  // ---- movement
  walk(o, mx, mz, v, dt) {
    let x = o.x + mx * v * dt, z = o.z + mz * v * dt; const W = TOWN, b = .62;
    const side = (a, c) => abs(abs(a) - W) < b && abs(c) < W + b && abs(c) > GAP, wall = (a, c) => side(a, c) || side(c, a); // in the palisade, away from a gate
    if (wall(o.x, o.z)) { const q = side(o.z, o.x) ? [o.x, o.z] : [o.z, o.x]; if (abs(q[0]) < GAP + .7) q[0] = Math.sign(q[0]) * (GAP - .05); else q[1] = Math.sign(q[1]) * (abs(q[1]) < W ? W - b - .02 : W + b + .02); if (side(o.z, o.x)) { o.x = q[0]; o.z = q[1]; } else { o.z = q[0]; o.x = q[1]; } x = o.x; z = o.z; }
    if (wall(x, o.z)) x = o.x; if (wall(x, z)) z = o.z;
    const push = (cx, cz, r) => { const dx = x - cx, dz = z - cz, d = hypot(dx, dz); if (d < r && d > .001) { x = cx + dx / d * r; z = cz + dz / d * r; } };
    push(0, 0, HALL); for (const t of this.towers) push(t.x, t.z, 1.15); for (const k in CORNER) if (this.lv(k)) push(CORNER[k][0], CORNER[k][1], 1.75); for (const k in ZONES) if (k !== 'shrine') { if (this.lv(k)) push(ZONES[k][0], ZONES[k][1], 2.5); }
    if (wall(x, z)) { x = o.x; z = o.z; } const d = hypot(x, z); if (d > 34) { x *= 34 / d; z *= 34 / d; } o.x = x; o.z = z;
  }
  // Next point to walk to, through gates and round corners
  route(a, from = this.p) {
    const x = from.x, z = from.z, inn = (u, v) => abs(u) < TOWN && abs(v) < TOWN, i0 = inn(x, z), i1 = inn(a[0], a[1]);
    if (i0 && i1) { const dx = a[0] - x, dz = a[1] - z, L = hypot(dx, dz) || 1, u = clamp(-(x * dx + z * dz) / L / L, 0, 1), cx = x + dx * u, cz = z + dz * u; if (hypot(cx, cz) < HALL + .3 && L > 1.5 && u > 0 && u < 1) { const m = hypot(cx, cz) || 1, s = m < .05 ? [-dz / L, dx / L] : [cx / m, cz / m]; return [s[0] * (HALL + 1.1), s[1] * (HALL + 1.1)]; } return a; }
    if (i0 !== i1) { let best = null, bd = 1e9; const I = i0 ? [x, z] : a, O = i0 ? a : [x, z]; for (const d of DIRS) { const g = [d[0] * TOWN, d[1] * TOWN], l = hypot(g[0] - I[0], g[1] - I[1]) + hypot(g[0] - O[0], g[1] - O[1]) + (O[0] * d[0] + O[1] * d[1] < TOWN ? 9 : 0); if (l < bd) { bd = l; best = d; } } const s = i0 ? 1 : -1, side = abs(best[0] ? z : x), dep = (x * best[0] + z * best[1]) * s, near = i0 ? TOWN - 1.4 : TOWN + 1.4; if (side < GAP - .55 && dep > near * s - .8) return [best[0] * (TOWN + 1.5 * s), best[1] * (TOWN + 1.5 * s)]; const pt = [best[0] * near, best[1] * near]; if (!i0) { const c = this.around([x, z], pt); if (c) return c; } else { const c = this.route(pt, from); return c; } return pt; }
    return this.around([x, z], a) || a;
  }
  around(p, a) { // both outside: does the straight line cut the town? then go round the corners, one or two of them
    const R = TOWN + .7, C = TOWN + 2.2, Q = [[C, C], [C, -C], [-C, -C], [-C, C]], cut = (a, b) => { for (let i = 1; i < 16; i++) if (max(abs(lerp(a[0], b[0], i / 16)), abs(lerp(a[1], b[1], i / 16))) < R) return true; return false; }, len = (a, b) => hypot(a[0] - b[0], a[1] - b[1]); if (!cut(p, a)) return null;
    let best = null, bd = 1e9; for (let i = 0; i < 4; i++) { const q = Q[i]; if (cut(p, q)) continue; const l = len(p, q); let rest = cut(q, a) ? 1e9 : len(q, a), on = a; for (const k of [1, 3]) { const n = Q[(i + k) % 4]; if (!cut(n, a) && len(q, n) + len(n, a) < rest) { rest = len(q, n) + len(n, a); on = n; } } if (l + rest < bd) { bd = l + rest; best = l < .8 ? on : q; } } return best;
  }
  threat(g) { let n = 0; for (const e of this.foes) if (e.g === g && e.u < FENCE + 9) n += e.F.big ? 5 * e.F.big : 1; return n; }

  // ---- one step
  step(dt, mx = 0, mz = 0) {
    if (this.choice) return; this.t += dt; const p = this.p, st = this.st, w = st.wave;
    // Waves
    if (!this.on) { this.calm -= dt; if (this.calm <= 0) this.startWave(); } else { this.wt += dt; while (this.queue.length && this.queue[0].t <= this.wt && this.foes.length < 185) this.spawn(this.queue.shift()); if (!this.queue.length && !this.foes.length) this.endWave(); if (this.choice) return; }
    this.bless = max(0, this.bless - dt); this.blessCd = max(0, this.blessCd - dt); this.hallHit = (this.hallHit || 0) + dt;
    // King
    p.hit += dt; p.swing += dt; p.atk -= dt; p.safe = max(0, (p.safe || 0) - dt); p.horse = max(0, p.horse - dt);
    if (p.down > 0) { p.down -= dt; p.moving = false; if (p.down <= 0) { p.x = 0; p.z = 3.2; p.hp = this.maxHp(); p.safe = 2; p.hit = 9; this.emit('rise', {}); } }
    else {
      const m = hypot(mx, mz); p.moving = m > .12; if (p.moving) { this.walk(p, mx, mz, this.speed(), dt); p.still = 0; } else p.still += dt; if (p.hit > 3) p.hp = min(this.maxHp(), p.hp + this.maxHp() * .16 * dt); if (hypot(p.x, p.z) < 4.6) p.hp = min(this.maxHp(), p.hp + this.maxHp() * .22 * dt);
      // The king is an archer: he looses at the nearest enemy in range, on the move or standing
      let near = null, nd = SHOT.range; for (const e of this.foes) { if (e.dead || e.under) continue; const d = hypot(e.x - p.x, e.z - p.z) - (e.F.big || 0) * .55; if (d < nd) { nd = d; near = e; } } p.aim = near;
      if (near) p.dir = turn(p.dir, atan2(near.x - p.x, near.z - p.z), dt * 16); else if (p.moving) p.dir = turn(p.dir, atan2(mx, mz), dt * 13);
      if (near && p.atk <= 0) { p.atk = SHOT.cd; p.swing = 0; const v = near.moving && nd > 2 ? nd / SHOT.speed * near.sp * .8 : 0, a0 = atan2(near.x + sin(near.dir) * v - p.x, near.z + cos(near.dir) * v - p.z), n = 1 + this.lv('hall'), y = p.horse > 0 ? 2.3 : 1.25; p.dir = a0; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .13, dx = sin(a), dz = cos(a); this.arrows.push({ x: p.x + dx * .7, y, z: p.z + dz * .7, dx, dz, t: 0, d: (SHOT.range + 2) / SHOT.speed, n: SHOT.pierce, ty: near.F.fly ? 3 : .75, dmg: this.dmg() * SHOT.dmg, hit: [] }); } this.emit('loose', { n }); }
      this.pick(dt); this.pay(dt);
      const z = ZONES.shrine; if (this.lv('shrine') && this.blessCd <= 0 && hypot(p.x - z[0], p.z - z[1]) < 2.4) { this.bless = 25; this.blessCd = 70; p.hp = this.maxHp(); this.charge = 1; this.emit('bless', {}); }
      const q = ZONES.stable; if (this.lv('stable') && p.horse < 20 && hypot(p.x - q[0], p.z - q[1]) < 4.2) { if (p.horse <= 0) this.emit('mount', {}); p.horse = 60; }
      for (const f of this.fence) { const a = onGate(f.g, FENCE); if (f.hp < this.fenceMax(f.g) && this.open(f.g) && hypot(p.x - a[0], p.z - a[1]) < 3) { f.hp = min(this.fenceMax(f.g), f.hp + this.fenceMax(f.g) * .05 * dt); f.fix = .3; if (f.broken && f.hp > this.fenceMax(f.g) * .3) { f.broken = false; this.emit('rebuilt', { g: f.g }); } } f.hit += dt; f.fix = max(0, (f.fix || 0) - dt); }
    }
    // A king who leaves his town alone for long costs the towers their courage
    const gone = this.on && p.down <= 0 && w > 2 && max(abs(p.x), abs(p.z)) > FENCE + 5, a0 = this.away || 0; this.away = gone ? min(14, a0 + dt) : p.down > 0 || p.safe > 0 && this.on && a0 > 4 ? a0 : max(0, a0 - dt * 3); if (a0 <= 4 && this.away > 4) this.emit('away', {});
    this.foesStep(dt); this.towersStep(dt); this.shotsStep(dt); this.arrowsStep(dt); this.crewStep(dt); this.hazStep(dt); if (this.foes.some(e => e.dead)) this.foes = this.foes.filter(e => !e.dead);
  }
  // Royal arrows really fly: each one passes through a few enemies in its path
  arrowsStep(dt) {
    this.arrows = this.arrows.filter(q => { q.t += dt; const l = SHOT.speed * dt; for (const e of this.foes) { if (e.dead || e.under || q.hit.includes(e)) continue; const x = e.x - q.x, z = e.z - q.z, u = clamp(x * q.dx + z * q.dz, 0, l); if (hypot(x - q.dx * u, z - q.dz * u) > .5 + (e.F.big || 0) * .4) continue; q.hit.push(e); this.hurt(e, q.dmg, 'king', .3); this.emit('pierce', { x: e.x, z: e.z }); if (--q.n <= 0 || e.F.big > 1) return false; } q.x += q.dx * l; q.z += q.dz * l; return q.t < q.d; });
  }
  pick(dt) {
    const p = this.p, r = this.reach(); let n = 0; this.coins = this.coins.filter(c => { c.t += dt; if (c.t < .35) return true; if (hypot(c.x - p.x, c.z - p.z) < r) { S.cash += c.v; n++; this.emit('coin', c); return false; } return true; }); if (n && order('coin', n)) this.emit('order');
    if (this.chest > .5 && hypot(p.x - CHEST[0], p.z - CHEST[1]) < 1.9) { const k = min(this.chest, max(this.chest * 3 * dt, this.R.price * 30 * dt)); this.chest -= k; S.cash += k; this.emit('loot', { at: CHEST, n: k }); }
    if (this.pile > .5 && hypot(p.x - MINE_PILE[0], p.z - MINE_PILE[1]) < 2.1) { const k = min(this.pile, max(this.pile * 3 * dt, this.R.price * 30 * dt)); this.pile -= k; S.cash += k; this.emit('loot', { at: MINE_PILE, n: k }); }
  }
  pay(dt) {
    const p = this.p; if (S.cash < 1 && !(this.paying > 0)) { this.paying = 0; return; } let on = null; for (const d of this.pads()) if (max(abs(p.x - d.at[0]), abs(p.z - d.at[1])) < 1.15) { on = d; break; } if (!on || p.still < .12) { this.paying = 0; return; }
    this.paying = (this.paying || 0) + dt; const left = on.cost - on.paid, n = min(S.cash, left, on.cost * dt * (.45 + this.paying * 1.1)); S.cash -= n; const q = on.paid + n; this.st.paid[on.i] = q; this.emit('pay', { pad: on, f: q / on.cost });
    if (q >= on.cost - .01) { this.paying = 0; if (on.k === 'tower' && !this.st.t['' + on.g + on.s]) this.offerTower(on, on.i); else this.finish(on, on.i); }
  }
  foesStep(dt) {
    const L = this.foes, p = this.p, last = {}; L.sort((a, b) => a.u - b.u); const base = 3.6 * this.R.tough * pow(1.055, this.st.wave - 1); let hits = 0; const out = p.down <= 0 && max(abs(p.x), abs(p.z)) > FENCE + 1; this.packs = L.reduce((n, e) => n + (e.hunt > 0 ? 1 : 0), 0);
    for (const e of L) {
      if (e.dead) continue; const F = e.F, g = e.g; e.hit += dt; e.swing += dt; e.rush = max(0, (e.rush || 0) - dt); e.cd -= dt * (e.rush > 0 ? 1.35 : 1); if (e.burn > 0) { e.burn -= dt; this.hurt(e, e.bd * dt, 'burn'); if (e.dead) continue; } e.slow = max(0, e.slow - dt); e.ice = max(0, (e.ice || 0) - dt);
      if (F.big > 1) { this.bossStep(e, dt, base); continue; }
      if (e.stun > 0) { e.stun -= dt; const k = g * 8 + e.lane; last[k] = max(last[k] || 0, e.u + F.gap); continue; }
      if (this.hunt(e, dt, out, base)) continue;
      // Tunnelers stay out of sight until they are past the wall; balloons never touch the ground
      if (F.dig) { const was = e.under; e.under = e.u > TOWN - 2.6; if (was && !e.under) { e.cd = .7; e.pop = .4; this.emit('popup', e); } } if (F.drum && e.cd <= 0) { e.cd = 1.1; e.swing = 0; for (const q of L) if (q !== e && !(q.F.big > 1) && hypot(q.x - e.x, q.z - e.z) < 5) q.rush = 1.5; this.emit('drum', e); }
      const free = e.under || F.fly, up = !free && !this.fence[g].broken && e.u > FENCE - .4, key = g * 8 + (free ? 7 : e.lane), stop = F.siege ? FENCE + F.siege : F.fly ? HALL + 2.6 : up ? FENCE + .75 + (F.far || 0) + (F.big ? .5 : 0) : HALL + .9 + (F.far ? 3 : 0) + (F.big ? .6 : 0); let to = max(stop, free ? 0 : last[key] || 0); if (e.u < FENCE - .4 && (last[key] || 0) > FENCE - .4) to = stop;
      // The king stands in the way
      const kd = hypot(e.x - p.x, e.z - p.z), face = p.down <= 0 && !free && !F.ram && !F.siege && kd < 1.5 + (F.big ? 1 : 0); e.moving = false; if (!face && e.u > to + .02) { const v = e.sp * (e.slow > 0 ? .45 : 1) * (e.rush > 0 ? 1.45 : 1) * (this.foes.length > 150 ? .9 : 1); e.u = max(to, e.u - v * dt); e.moving = e.u > to + .02; }
      if (!free) last[key] = e.u + F.gap; if (F.big) { last[g * 8 + 2] = max(last[g * 8 + 2] || 0, e.u + F.gap * .8); last[g * 8 + 4] = max(last[g * 8 + 4] || 0, e.u + F.gap * .8); }
      const fan = clamp(1 - (e.u - FENCE - 1.5) / 6, 0, 1), inn = clamp((FENCE - e.u) / 2.2, 0, 1), wide = (e.lane - 3) * (F.big ? 0 : 1.02) * (1 - inn * .62), o = lerp(e.col, wide + sin(e.ph * 9) * .16, fan); e.o += (o - e.o) * min(1, dt * 5); const a = this.road(g, e.u, e.o); const nx = a[0], nz = a[1], tx = face ? p.x - nx : e.moving ? nx - e.x : -DIRS[g][0], tz = face ? p.z - nz : e.moving ? nz - e.z : -DIRS[g][1]; if (tx || tz) e.dir = turn(e.dir, atan2(tx, tz), dt * 9); e.x = nx; e.z = nz;
      if (F.heal && e.cd <= 0) { e.cd = 2.6; let n = 0; for (const q of L) if (!q.dead && q !== e && q.hp < q.mx && hypot(q.x - e.x, q.z - e.z) < 4) { q.hp = min(q.mx, q.hp + q.mx * (q.F.big ? .06 : .35)); q.heal = .5; n++; } if (n) { e.swing = 0; this.emit('heal', e); } continue; }
      if (e.cd > 0 || e.under) continue;
      if (F.siege) { if (e.u <= stop + .5) this.lobAt(e, base, up); continue; }
      if (F.fly) { if (e.u < TOWN + 3) this.dropAt(e, base, kd); continue; }
      if (face && hits < 5) { e.cd = F.big ? 1.6 : 1.1; e.swing = 0; hits++; this.hurtKing(base * F.dmg * (F.bomb ? .4 : 1)); }
      else if (F.far && kd < 9 && p.down <= 0 && Math.random() < .5) { e.cd = 2; e.swing = 0; this.shots.push({ k: 'dart', x: e.x, y: 1.1, z: e.z, tx: p.x, ty: .6, tz: p.z, t: 0, d: .75, dmg: base * F.dmg, king: 1 }); }
      else if (!e.moving && e.u <= stop + .5) { e.cd = F.ram ? 2.3 : F.big ? 1.7 : F.far ? 1.8 : 1.15; e.swing = 0; const d = base * F.dmg * (F.lunge && !e.spent ? F.lunge : 1); e.spent = 1; if (F.bomb) { this.emit('boom', { x: e.x, z: e.z }); if (up) this.hurtFence(g, d); else this.hurtHall(d); e.v *= .5; this.kill(e, 'self'); } else if (F.far) { const at = onGate(g, up ? FENCE : HALL, rnd(2, -2)); this.shots.push({ k: 'dart', x: e.x, y: 1.1, z: e.z, tx: at[0], ty: .8, tz: at[1], t: 0, d: .7, dmg: d, fence: up ? g : -1 }); } else if (up) this.hurtFence(g, d); else this.hurtHall(d); if (F.big) this.emit('thud', e); }
    }
  }
  // A catapult marks a tower, or a king who comes too close, with a red circle; the rock that lands there knocks towers out for a while
  lobAt(e, base, up) {
    const p = this.p, near = this.towers.filter(t => !(t.stun > 0) && hypot(t.x - e.x, t.z - e.z) < 21).sort((a, b) => hypot(a.x - e.x, a.z - e.z) - hypot(b.x - e.x, b.z - e.z)).slice(0, 3), kd = hypot(p.x - e.x, p.z - e.z), t = near[floor(rnd(near.length))], f = onGate(e.g, FENCE, rnd(3, -3)), a = p.down <= 0 && kd < 17 && Math.random() < .4 ? [p.x, p.z] : t ? [t.x, t.z] : f;
    e.cd = 5.5; e.swing = 0; e.dir = atan2(a[0] - e.x, a[1] - e.z); this.haz.push({ x: a[0], z: a[1], r: 1.9, t: 0, T: 1.7, d: base * e.F.dmg, own: e, g: e.g }); this.shots.push({ k: 'rock', x: e.x, y: 2.6, z: e.z, tx: a[0], ty: 0, tz: a[1], t: -.2, d: 1.5, dmg: 0, own: e }); this.emit('lob', e);
  }
  // A balloon bombs the nearest tower below it, else the king, else the hall
  dropAt(e, base, kd) {
    const p = this.p, t = this.towers.filter(q => !(q.stun > 0) && hypot(q.x - e.x, q.z - e.z) < 5.6).sort((a, b) => hypot(a.x - e.x, a.z - e.z) - hypot(b.x - e.x, b.z - e.z))[0], king = p.down <= 0 && kd < 3.6, hall = e.u < HALL + 4; if (!t && !king && !hall) { e.cd = .4; return; }
    const a = hall ? [0, 0] : t ? [t.x, t.z] : [p.x, p.z]; e.cd = 2.7; e.swing = 0; this.shots.push({ k: 'drop', x: e.x, y: 2.5, z: e.z, tx: a[0], ty: hall || t ? 2.4 : .3, tz: a[1], t: 0, d: .6, dmg: base * e.F.dmg, tower: hall ? null : t || null, king: !hall && !t ? 1 : 0, fence: -1 });
  }
  // Goblins near a king who strays past the barricades leave the road and swarm him, for a while. True while off the road
  // towers wind down while their king is away: full for 4 s, then down to a tenth over 7 s
  watch() { return clamp(1 - ((this.away || 0) - 4) / 7, .1, 1); }
  hunt(e, dt, out, base) {
    const p = this.p, F = e.F, d = hypot(p.x - e.x, p.z - e.z); e.tired = max(0, e.tired - dt);
    if (!(e.hunt > 0) && !e.back) { if (!out || F.siege || F.ram || F.fly || F.dig || d > 8.5 || e.tired > 0 || e.u < FENCE + 1 || this.packs >= min(26, 4 + this.st.wave)) return false; e.hunt = 7; this.packs++; }
    const v = max(e.sp * 1.25, 3.4) * (e.slow > 0 ? .45 : 1) * dt, step = (x, z) => { const a = x - e.x, b = z - e.z, l = hypot(a, b) || .01, k = min(l, v) / l; e.x += a * k; e.z += b * k; e.dir = turn(e.dir, atan2(a, b), dt * 9); e.moving = l > .05; return l; };
    if (e.hunt > 0) {
      e.hunt -= dt; if (!out || d > 11 || max(abs(e.x), abs(e.z)) < TOWN + 1.6 || e.hunt <= 0) { e.hunt = 0; e.tired = 3; e.back = 1; e.u = clamp(e.x * DIRS[e.g][0] + e.z * DIRS[e.g][1], FENCE + 1.5, END); return true; }
      const r = F.big ? 1.9 : 1.05, a = e.ph; if (d > (F.far || r + .45)) step(p.x + sin(a) * r, p.z + cos(a) * r); else { e.moving = false; e.dir = turn(e.dir, atan2(p.x - e.x, p.z - e.z), dt * 9); if (e.cd <= 0) { e.cd = F.big ? 1.6 : F.far ? 2 : 1.1; e.swing = 0; if (F.far) this.shots.push({ k: 'dart', x: e.x, y: 1.1, z: e.z, tx: p.x, ty: .6, tz: p.z, t: 0, d: .6, dmg: base * F.dmg, king: 1 }); else if (F.bomb) { this.emit('boom', { x: e.x, z: e.z }); this.hurtKing(base * F.dmg * .4); this.kill(e, 'self'); } else this.hurtKing(base * F.dmg); } }
      return true;
    }
    const a = this.road(e.g, e.u, e.o); if (step(a[0], a[1]) < .3) e.back = 0; return true;
  }
  // Captains and bosses walk the road, then alternate heavy blows on the wall with telegraphed attacks
  bossStep(e, dt, base) {
    const p = this.p, F = e.F, big = F.big === 3, R = this.R; e.at -= dt * (e.hp < e.mx * .45 ? 1.45 : 1) * (e.stun > 0 ? 0 : 1); if (e.stun > 0) { e.stun -= dt; if (!e.act) return; }
    const g = e.g, up = !this.fence[g].broken && e.u > FENCE - .4, stop = up ? FENCE + (big ? 2.6 : 1.7) : HALL + (big ? 2.4 : 1.6), a = this.road(g, e.u), off = hypot(e.x - a[0], e.z - a[1]); e.moving = false;
    if (e.act) { const c = e.act; c.t += dt; if (c.k === 'leap' && c.t > c.T - .55) { const u = clamp((c.t - c.T + .55) / .55, 0, 1); e.x = lerp(c.x0, c.x, u); e.z = lerp(c.z0, c.z, u); e.y = sin(u * PI) * 5; } if (c.k === 'charge' && c.t > c.T * .75) { const u = clamp((c.t - c.T * .75) / .5, 0, 1); e.x = lerp(c.x0, c.x, u); e.z = lerp(c.z0, c.z, u); e.moving = true; } if (c.t > c.T + .55) { e.act = null; e.y = 0; const u = e.x * DIRS[g][0] + e.z * DIRS[g][1]; if (c.k === 'leap' || c.k === 'charge') e.u = clamp(u, this.fence[g].broken || e.u < FENCE - .4 ? HALL + (big ? 2.4 : 1.6) : FENCE + 1.7, END); } return; }
    e.y = 0; if (off > .3) { const v = 4.6 * dt, dx = a[0] - e.x, dz = a[1] - e.z; e.x += dx / off * min(off, v); e.z += dz / off * min(off, v); e.dir = turn(e.dir, atan2(dx, dz), dt * 6); e.moving = true; }
    else { if (e.u > stop) { e.u = max(stop, e.u - e.sp * (e.slow > 0 ? .7 : 1) * dt); e.moving = true; } const b = this.road(g, e.u); const dx = b[0] - e.x, dz = b[1] - e.z; if (e.moving && (dx || dz)) e.dir = turn(e.dir, atan2(dx, dz), dt * 5); else e.dir = turn(e.dir, atan2(-DIRS[g][0], -DIRS[g][1]), dt * 5); e.x = b[0]; e.z = b[1]; }
    const kd = hypot(p.x - e.x, p.z - e.z);
    if (e.at <= 0 && e.u < 30) { const list = big ? R.boss.atk : ['slam', this.r % 2 ? 'charge' : 'leap']; const k = kd > 15 && list.includes('barrage') && (e.b = !e.b) ? 'barrage' : list[(e.n = (e.n || 0) + 1) % list.length]; if (this.cast(e, k, base)) { e.at = big ? 4.2 : 5.2; return; } e.at = .8; }
    if (e.cd <= 0 && !e.moving) { e.cd = 1.8; e.swing = 0; if (kd < (big ? 4.2 : 3)) this.hurtKing(base * F.dmg * .8); if (up) this.hurtFence(g, base * F.dmg); else if (e.u <= stop + .5) this.hurtHall(base * F.dmg); this.emit('thud', e); }
  }
  cast(e, k, base) {
    const p = this.p, big = e.F.big === 3, D = base * (big ? 8 : 6), kd = hypot(p.x - e.x, p.z - e.z), T = big ? 1.25 : 1.1, H = (x, z, r, t, d = D) => this.haz.push({ x, z, r, t: 0, T: t, d, own: e, g: e.g }), up = !this.fence[e.g].broken && e.u > FENCE - .4, st = HALL + (big ? 2.4 : 1.6), town = max(abs(p.x), abs(p.z)) < TOWN + .7;
    // With the barricade gone the only thing worth hitting is the hall, or a king who stands in reach
    const u1 = max(st, e.u - 7), f = up ? onGate(e.g, FENCE, rnd(2, -2)) : k === 'slam' ? onGate(e.g, max(HALL, e.u - 4.2)) : this.road(e.g, u1), near = kd < 14 && p.down <= 0 && (up || town === e.u < TOWN + 1); if (!near && !up && ((k === 'slam' && e.u > st + 3) || ((k === 'leap' || k === 'charge') && e.u < st + 2))) return false; e.dir = near ? atan2(p.x - e.x, p.z - e.z) : e.dir; const c = e.act = { k, t: 0, T, x0: e.x, z0: e.z, x: e.x, z: e.z };
    if (k === 'slam') { c.x = near ? e.x + (p.x - e.x) * min(1, 4.5 / kd) : f[0]; c.z = near ? e.z + (p.z - e.z) * min(1, 4.5 / kd) : f[1]; H(c.x, c.z, big ? 3.6 : 2.7, T); }
    if (k === 'leap') { c.x = near ? p.x : f[0]; c.z = near ? p.z : f[1]; if (e.u > TOWN + 1 && abs(c.x) < TOWN + 1.5 && abs(c.z) < TOWN + 1.5) { c.x = f[0]; c.z = f[1]; } H(c.x, c.z, big ? 3.9 : 3, T); }
    if (k === 'charge') { const L = min(9, max(4, kd + 2)), dx = near ? (p.x - e.x) / kd : -DIRS[e.g][0], dz = near ? (p.z - e.z) / kd : -DIRS[e.g][1]; let l = near || up ? L : e.u - u1; while ((near || up) && e.u > TOWN + 1 && l > 1 && abs(e.x + dx * l) < TOWN + 1.5 && abs(e.z + dz * l) < TOWN + 1.5) l -= .5; c.x = e.x + dx * l; c.z = e.z + dz * l; for (let i = 0; i <= 4; i++) H(lerp(e.x, c.x, i / 4), lerp(e.z, c.z, i / 4), big ? 2 : 1.6, T * .75 + i * .1, D * .8); }
    if (k === 'barrage') { for (let i = 0; i < 6; i++) { const tw = this.towers[floor(rnd(this.towers.length))], x = i < 3 || !tw ? p.x + rnd(4, -4) * (i ? 1 : 0) : tw.x, z = i < 3 || !tw ? p.z + rnd(4, -4) * (i ? 1 : 0) : tw.z; H(x, z, 1.9, T + i * .22, D * .7); this.shots.push({ k: 'lob', x: e.x, y: 4, z: e.z, tx: x, ty: 0, tz: z, t: -(T + i * .22 - .9), d: .9, dmg: 0, own: e }); } }
    if (k === 'summon') { for (let i = 0; i < 10; i++) { const q = this.spawn({ k: 'runner', g: e.g, o: rnd(1.4, -1.4), u: min(END, e.u + 3 + i * .35) }); q.v *= .4; this.total++; } }
    if (k === 'roar') { c.roar = 1; for (const t of this.towers) if (hypot(t.x - e.x, t.z - e.z) < 14) t.doom = T + .1; }
    this.emit('cast', { e, k }); return true;
  }
  hazStep(dt) {
    const p = this.p; this.haz = this.haz.filter(h => { h.t += dt; if (h.t < h.T) return true; if (hypot(p.x - h.x, p.z - h.z) < h.r + .2) this.hurtKing(h.d); const f = onGate(h.g, FENCE); if (hypot(f[0] - h.x, f[1] - h.z) < h.r + 2.6) this.hurtFence(h.g, h.d * .8); if (hypot(h.x, h.z) < h.r + HALL) this.hurtHall(h.d * .8); for (const t of this.towers) if (hypot(t.x - h.x, t.z - h.z) < h.r + .6) { t.stun = 3.5; } this.emit('impact', h); return false; });
    for (const t of this.towers) if (t.doom) { t.doom -= dt; if (t.doom <= 0) { t.doom = 0; t.stun = 3; } }
  }
  towersStep(dt) {
    const p = this.p, M = this.towerMult(), all = (1 + .1 * this.dec('haste')) * (this.bless > 0 ? 1.5 : 1) * this.watch(), R2 = this.rally(); let ral = 0;
    for (const t of this.towers) {
      const D = TOWERS[t.k]; t.kick += dt; t.stun = max(0, t.stun - dt); const on = p.down <= 0 && hypot(p.x - t.x, p.z - t.z) < R2; t.rally = clamp(t.rally + (on ? dt * 5 : -dt * 3), 0, 1); if (on) ral = 1; if (t.stun > 0) continue; t.cd -= dt * all * (on ? 2 : 1); const range = D.range + t.l * .4;
      let best = null, bs = 1e9; for (const e of this.foes) { if (e.dead || e.under || (e.F.fly && (t.k === 'mortar' || t.k === 'flame'))) continue; const d = hypot(e.x - t.x, e.z - t.z); if (d > range) continue; const s = e.u * 1 - (e.F.fly ? 6 : 0) + d * .15 + (t.k === 'frost' && e.slow > .8 ? 8 : 0) + (t.k === 'mortar' ? -e.u * .6 : 0) + (e.F.guard && t.k === 'bolt' ? 2 : 0); if (s < bs) { bs = s; best = e; } } t.target = best; if (!best) continue;
      t.dir = turn(t.dir, atan2(best.x - t.x, best.z - t.z), dt * 10); if (t.cd > 0) continue; t.cd = D.cd * rnd(1.05, .95); t.kick = 0; const d = D.dmg * LVL[t.l] * M, y = [0, 3.3, 3.7, 4.1][t.l]; const from = { x: t.x + sin(t.dir) * .9, y, z: t.z + cos(t.dir) * .9 };
      if (t.k === 'bolt') this.shots.push({ k: 'bolt', ...from, e: best, tx: best.x, ty: best.F.fly ? 3.2 : .7, tz: best.z, t: 0, d: hypot(best.x - t.x, best.z - t.z) / 30, dmg: d, n: D.n + t.l - 1 });
      if (t.k === 'frost') this.shots.push({ k: 'ice', ...from, tx: best.x, ty: best.F.fly ? 3 : .4, tz: best.z, t: 0, d: hypot(best.x - t.x, best.z - t.z) / 17, dmg: d, r: D.r + t.l * .2, slow: D.slow });
      if (t.k === 'mortar') this.shots.push({ k: 'bomb', ...from, tx: best.x, ty: .2, tz: best.z, t: 0, d: .95, dmg: d, r: D.r + t.l * .25 });
      if (t.k === 'flame') { let n = 0; for (const e of this.foes) { if (e.dead || e.under || e.F.fly || n >= D.n + t.l) continue; const q = hypot(e.x - t.x, e.z - t.z); if (q < range && cos(atan2(e.x - t.x, e.z - t.z) - t.dir) > .955) { this.hurt(e, d, 'flame'); e.burn = 2; e.bd = d * 1.1; n++; } } }
      if (t.k === 'storm') { const pts = [[from.x, y + .6, from.z]]; let c = best, n = D.n + t.l, used = [best]; while (c && n-- > 0) { pts.push([c.x, c.F.fly ? 3.2 : .9, c.z]); this.hurt(c, d, 'storm'); let nx = null, nd = 3.4; for (const e of this.foes) if (!e.dead && !e.under && !used.includes(e)) { const q = hypot(e.x - c.x, e.z - c.z); if (q < nd) { nd = q; nx = e; } } c = nx; if (c) used.push(c); } this.emit('zap', { pts }); }
      this.emit('fire', t);
    }
    if (ral && this.on) { this.rallyT += dt; if (this.rallyT > 1) { this.rallyT -= 1; if (order('rally')) this.emit('order'); } }
    if (this.lv('siege')) { this.siegeT -= dt * all; if (this.siegeT <= 0) { let best = null, bn = 0; for (let i = 0; i < 9 && this.foes.length; i++) { const e = this.foes[floor(rnd(this.foes.length))]; if (e.dead || e.under || e.F.fly || e.u > 31) continue; let n = 0; for (const q of this.foes) if (hypot(q.x - e.x, q.z - e.z) < 3.4) n += q.F.big ? 4 : 1; if (n > bn) { bn = n; best = e; } } if (best) { this.siegeT = 5; const z = ZONES.siege; this.shots.push({ k: 'boulder', x: z[0], y: 5, z: z[1], tx: best.x, ty: .2, tz: best.z, t: -.35, d: 1.4, dmg: 42 * this.lv('siege') * M * (1 + this.st.wave * .05), r: 3.6 }); this.emit('siege', {}); } else this.siegeT = .5; } }
  }
  shotsStep(dt) {
    const p = this.p; this.shots = this.shots.filter(s => {
      if (s.own && s.own.dead) return false; s.t += dt; if (s.t < 0) return true; if (s.e && !s.e.dead) { s.tx = s.e.x; s.tz = s.e.z; } if (s.t < s.d) return true;
      if (s.k === 'bolt' || s.k === 'arrow') { let n = s.n; const L = this.foes.filter(e => !e.dead && !e.under && hypot(e.x - s.tx, e.z - s.tz) < 1.25 + (e.F.big || 0) * .5).sort((a, b) => hypot(a.x - s.tx, a.z - s.tz) - hypot(b.x - s.tx, b.z - s.tz)); for (const e of L) { if (n-- <= 0) break; this.hurt(e, s.dmg, s.k, .12); } }
      else if (s.k === 'ice') this.area(s.tx, s.tz, s.r, s.dmg, 'ice', s.slow); else if (s.k === 'bomb' || s.k === 'boulder' || s.k === 'meteor') this.area(s.tx, s.tz, s.r, s.dmg, 'blast', 0, s.k === 'bomb' ? 0 : .8, .5);
      else if (s.k === 'dart' || s.k === 'drop') { if (s.tower) { s.tower.stun = max(s.tower.stun, 2.4); } else if (s.king) { if (hypot(p.x - s.tx, p.z - s.tz) < 1) this.hurtKing(s.dmg); } else if (s.fence >= 0) this.hurtFence(s.fence, s.dmg); else this.hurtHall(s.dmg); }
      this.emit('land', s); return false;
    });
  }
  crewStep(dt) {
    const go = (c, a, v) => { const w = this.route(a, c), dx = w[0] - c.x, dz = w[1] - c.z, d = hypot(dx, dz), e = hypot(a[0] - c.x, a[1] - c.z); if (e < .35) { c.moving = false; return true; } const k = min(d, v * dt) / (d || 1); c.x += dx * k; c.z += dz * k; const m = hypot(c.x, c.z); if (m < HALL + .2 && m > .01) { c.x *= (HALL + .2) / m; c.z *= (HALL + .2) / m; } c.dir = turn(c.dir, atan2(dx, dz), dt * 10); c.moving = true; return false; };
    const cap = 10 + 5 * this.lv('squire');
    for (const c of this.squires) {
      if (c.n >= cap || (c.n && !this.coins.length)) { if (go(c, [CHEST[0] + .9, CHEST[1] + .9], 5)) { this.chest += c.load; this.emit('stash', { c }); c.load = c.n = 0; } continue; }
      if (!c.dig && this.pile > this.R.price * 12 && (c.i === this.squires.length - 1 || !this.coins.length) && !this.squires.some(q => q.dig)) { c.dig = 1; if (c.goal) c.goal.own = null; c.goal = null; } if (c.dig) { if (this.pile < .5) c.dig = 0; else { if (go(c, [MINE_PILE[0] - .9, MINE_PILE[1] + .9], 5.4)) { c.load += this.pile; c.n = cap; this.pile = 0; c.dig = 0; this.emit('dig', c); } continue; } }
      if (c.goal && (!this.coins.includes(c.goal) || c.goal.own !== c)) c.goal = null; if (!c.goal) { let b = null, bd = 1e9; for (const q of this.coins) if (!q.own && q.t > 1.2) { const d = hypot(q.x - c.x, q.z - c.z) + (hypot(q.x, q.z) > 22 ? 40 : 0); if (d < bd) { bd = d; b = q; } } if (b) { b.own = c; c.goal = b; } }
      if (c.goal) { go(c, [c.goal.x, c.goal.z], 4.6); const got = this.coins.filter(q => hypot(q.x - c.x, q.z - c.z) < .9); if (got.length) { for (const q of got) { c.load += q.v; c.n++; } this.coins = this.coins.filter(q => !got.includes(q)); } } else go(c, [CHEST[0] + 1.5 + c.i * .5, CHEST[1] + 1.2], 3);
    }
    for (const a of this.archers) { a.cd -= dt; a.kick += dt; const far = !go(a, a.at, 5.4); if (far && hypot(a.at[0] - a.x, a.at[1] - a.z) > 1) continue; if (!far && a.kick > 2) a.dir = turn(a.dir, atan2(DIRS[a.g][0], DIRS[a.g][1]), dt * 5); let b = null, bd = 15; for (const e of this.foes) { if (e.under) continue; const d = hypot(e.x - a.x, e.z - a.z); if (d < bd) { bd = d; b = e; } } if (b) { a.dir = turn(a.dir, atan2(b.x - a.x, b.z - a.z), dt * 10); if (a.cd <= 0) { a.cd = rnd(1.25, 1.05); a.kick = 0; this.shots.push({ k: 'arrow', x: a.x, y: 2.3, z: a.z, e: b, tx: b.x, ty: .7, tz: b.z, t: 0, d: bd / 24, dmg: 9 * this.lv('barracks') * (1 + .5 * this.dec('bow')) * this.towerMult(), n: 1 }); this.emit('arrow', a); } } }
    for (const k of this.knights) { let g = k.g; if (k.out > 0 && k.u <= FENCE + 1.6) { let b = -1; for (let q = 0; q < 4; q++) { const n = this.open(q) ? this.foes.filter(e => e.g === q && e.u < 31).length + rnd(3) : -1; if (n > b) { b = n; g = q; } } if (g !== k.g) { k.g = g; } } k.u += k.out * 8 * dt; if (k.u > 30) k.out = -1; if (k.u < FENCE + 1.4) { k.u = FENCE + 1.4; k.out = 1; } const a = this.road(k.g, k.u, k.i ? -1.6 : 1.6), dx = a[0] - k.x, dz = a[1] - k.z, d = hypot(dx, dz), v = min(d, 13 * dt); if (d > .01) { k.dir = turn(k.dir, atan2(dx, dz), dt * 8); k.x += dx / d * v; k.z += dz / d * v; } k.hit -= dt; if (k.hit <= 0) { k.hit = .22; if (this.area(k.x, k.z, 1.7, 13 * this.towerMult() * (1 + this.st.wave * .03), 'knight', 0, 0, .5)) this.emit('trample', k); } }
    if (this.lv('mine')) { const v = this.R.price * 1.7 * this.lv('mine') * (1 + .04 * this.st.wave) * coinMult() * dt; this.pile = min(this.pile + v, this.R.price * 900 * this.lv('mine')); }
  }
  // ---- what to do next: used by the guide arrow and by the test bot
  guide() {
    const p = this.p, P = this.pads(), can = P.filter(d => S.cash >= d.cost - d.paid), by = L => L.reduce((a, b) => hypot(b.at[0] - p.x, b.at[1] - p.z) < hypot(a.at[0] - p.x, a.at[1] - p.z) ? b : a);
    if (p.hp < this.maxHp() * .3) return { k: 'rest', at: [0, 3.2] }; if (can.length) { const d = by(can); return { k: 'pay', at: d.at, d }; }
    const need = P.length ? min(...P.map(d => d.cost - d.paid)) : 1e18; if (this.chest > (need - S.cash) * .5 || this.chest > need) return { k: 'chest', at: CHEST }; if (this.pile > need * .5) return { k: 'mine', at: MINE_PILE };
    let g = 0, b = -1; for (let q = 0; q < 4; q++) if (this.open(q)) { const n = this.threat(q) + (this.fence[q].broken ? 20 : 0); if (n > b) { b = n; g = q; } }
    let c = null, cd = 1e9; for (const q of this.coins) { const d = hypot(q.x - p.x, q.z - p.z) - q.v / this.R.price * .3 + (hypot(q.x, q.z) > 24 ? 30 : 0) + (this.foes.some(e => hypot(e.x - q.x, e.z - q.z) < 2) ? 6 : 0); if (d < cd) { cd = d; c = q; } }
    if (c && (cd < 12 || !b)) return { k: 'coin', at: [c.x, c.z] }; let e = null, ed = 1e9; for (const q of this.foes) { if (q.under) continue; const d = hypot(q.x - p.x, q.z - p.z) + max(0, q.u - FENCE - 5) * 2 + (q.g === g ? 0 : 8); if (d < ed) { ed = d; e = q; } }
    if (e && b > 0) { const d = hypot(e.x - p.x, e.z - p.z), r = 6 + (e.F.big || 0) * .5; return { k: 'fight', at: d < r ? [p.x, p.z] : [e.x + (p.x - e.x) / d * r * .9, e.z + (p.z - e.z) / d * r * .9] }; } return { k: 'fight', at: onGate(g, TOWN - 1.3) };
  }
}
