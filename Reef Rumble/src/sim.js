// The battle rules, free of drawing and DOM. Side 0 is the player (z above 0), side 1 the rival. Both follow the same rules.
import { UNITS, SPELLS, CHAMPS, CHAMP_CD, REEFS, HALL, NESTS, TOWERS, BEDS, NEST, TOWER, HALLS, CARDS, TK, vs, CROWD, TRIO, rng } from './data.js';
// A plain square root: Math.hypot is many times slower and this runs thousands of times a second
const { min, max, sin, cos, PI, floor, abs, sqrt } = Math, hypot = (x, z) => sqrt(x * x + z * z), d2 = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return x * x + z * z; }, clamp = (v, a, b) => max(a, min(b, v));
const AGGRO = 3.6, FIRST_CLAM = 26, CLAM = 34, RIP = 195;
export const LIMIT = 110;
let uid = 1;
export class Sim {
  // me: { deck, lvl(k) multiplier, spells, champ, champMul, hall, dig, start, spell, tower }
  constructor(level, me, emit = () => {}) {
    this.L = level; this.R = REEFS[level.reef]; this.emit = emit; this.rnd = rng((level.seed || 1) + (me.seed || 0)); this.t = 0; this.over = 0; this.units = []; this.shots = []; this.zones = []; this.later = [];
    const p = level.power, foe = { deck: level.deck, lvl: () => p, spells: level.spells, champ: level.champ, champMul: p * (level.boss ? 1.05 : .9), hall: level.hall * (.8 + p * .45), dig: .82 + .02 * min(20, max(0, level.n < 0 ? 15 : level.n)), start: 0, spell: p * .8, tower: p, slots: level.slots };
    this.sides = [this.side(0, me), this.side(1, foe)]; this.clams = this.R.clams.map(([x, z]) => ({ x, z, t: FIRST_CLAM, open: false, cap: 0, by: -1 }));
    this.vents = (this.R.vents || []).map(([x, z], i) => ({ x, z, t: 9 + i * 3 })); this.cannon = this.R.cannon ? { x: this.R.cannon[0], z: this.R.cannon[1], own: -1, cap: 0, cd: 0 } : null; this.flow = 0; this.flowT = 14; this.brain = [null, { t: 2, pick: 1.5, cast: 14 }];
  }
  side(s, o) {
    const f = s ? -1 : 1, S = { s, f, o, pearls: (o.start || 0) + (s ? 55 : 80), tide: 0, need: 18, picks: 0, rerolls: 1, choice: null, hold: false, m: { prod: {}, cap: {}, dmg: {}, hp: {}, trait: {}, n: {}, worker: 0, tower: 1, cdr: 1, rush: 1, might: 1, gold: 1, twin: 0 }, kills: 0, lost: 0, razed: 0, cast: 0, clams: 0, built: 0, champs: 0, cds: (o.spells || []).map(() => 9), champCd: s && this.L && this.L.boss ? 38 : 32, workers: [], lane: 0 };
    S.hall = this.bld(s, 'hall', HALL[0] * f, HALL[1] * f, HALLS.hp * (o.hall || 1), 1.7); S.nests = NESTS.map(([x, z]) => ({ x: x * f, z: z * f, b: null })); S.towers = TOWERS.map(([x, z]) => ({ x: x * f, z: z * f, b: null })); for (let i = 0; i < 3; i++) this.addWorker(S);
    this.place(S, S.nests[2], o.deck[0] || 'crab'); return S;
  }
  bld(s, kind, x, z, hp, r) { return { id: uid++, bld: 1, s, kind, x, z, y: 0, hp, mhp: hp, r, l: 1, cd: 0, hurt: 0, k: '' }; }
  addWorker(S) { const i = S.workers.length, b = BEDS[i % 2]; S.workers.push({ x: S.hall.x, z: S.hall.z + S.f * 1.6, bed: [b[0] * S.f, b[1] * S.f], t: -i * .5, load: 0, dig: 0, dir: 0, id: uid++ }); }
  place(S, slot, k) { slot.b = Object.assign(this.bld(S.s, k ? 'nest' : 'tower', slot.x, slot.z, k ? NEST.hp * (S.o.hall || 1) : TOWER.hp[1] * (S.o.hall || 1), k ? 1.05 : .75), { k: k || 'tower', prog: .55, alive: 0, slot }); if (k) S.m.n[k] = 1; return slot.b; }
  stat(S, k) { const u = UNITS[k], m = S.m, v = S.o.lvl(k); return { hp: u.hp * v * (1 + .3 * (m.hp[k] || 0)) * (this.trio(S) ? TRIO : 1), dmg: u.dmg * v * (1 + .25 * (m.dmg[k] || 0)) * m.might * (this.trio(S) ? TRIO : 1), spd: u.spd * m.rush }; }
  kinds(S) { const o = {}; for (const n of S.nests) if (n.b) o[UNITS[n.b.k].c] = 1; return o; }
  trio(S) { return S.nests ? TK.every(c => this.kinds(S)[c]) : false; }
  twins(S, k) { let n = 0; for (const q of S.nests) if (q.b && q.b.k === k) n++; return n; }
  // How well a creature fits against the other side's army and nests: above 0 it counters, below 0 it is countered
  fit(s, k) { const c = UNITS[k].c, E = this.sides[1 - s]; let a = 0, w = 0; const put = (d, m) => { a += m * (vs(c, d.c) - vs(d.c, c)); w += m; if (UNITS[k].air) a += d.aa ? -m * .3 : m * .25; }; for (const n of E.nests) if (n.b) put(UNITS[n.b.k], 1.5 + n.b.l * .5); for (const u of this.units) if (u.s !== s && !u.champ) put(u.d, u.hp / 160); return w ? a / w : 0; }
  capOf(S, b) { return UNITS[b.k].cap + (b.l - 1) * (UNITS[b.k].cap > 3 ? 2 : 1) + (S.m.cap[b.k] || 0); }
  everyOf(S, b) { return UNITS[b.k].every * (1 + CROWD * max(0, this.twins(S, b.k) - 1)) / ((1 + .22 * (b.l - 1)) * (1 + .3 * (S.m.prod[b.k] || 0))); }
  count(s) { let n = 0; for (const u of this.units) if (u.s === s) n++; return n; }

  // ---- things a side can do
  costBuild(k) { return k === 'tower' ? TOWER.cost : UNITS[k].cost; }
  costUp(b) { return b.l > 2 ? 0 : b.kind === 'hall' ? HALLS.up[b.l] : b.kind === 'tower' ? TOWER.up[b.l] : Math.round(NEST.up[b.l] * (.55 + UNITS[b.k].cost / 130)); }
  build(s, slot, k) { const S = this.sides[s], c = this.costBuild(k); if (slot.b || S.pearls < c || this.over) return false; S.pearls -= c; S.built++; const b = this.place(S, slot, k === 'tower' ? '' : k); this.emit('build', b); return true; }
  // Turn a nest over to another creature. It keeps its stars
  costSwap(b, k) { return Math.round(UNITS[k].cost * .6 + 25 * (b.l - 1)); }
  swap(b, k) { const S = this.sides[b.s], c = this.costSwap(b, k), slot = b.slot; if (b.kind !== 'nest' || b.k === k || b.hp <= 0 || S.pearls < c || this.over) return false; S.pearls -= c; const hp = b.hp, mhp = b.mhp, l = b.l; b.hp = 0; const q = this.place(S, slot, k); q.hp = hp; q.mhp = mhp; q.l = l; this.B[b.s] = this.builds(b.s); this.emit('build', q); return true; }
  upgrade(b, free) { const S = this.sides[b.s], c = this.costUp(b); if (b.l > 2 || b.hp <= 0 || (!free && S.pearls < c) || this.over) return false; if (!free) S.pearls -= c; S.built++; b.l++; const h = S.o.hall || 1, f = b.kind === 'tower' ? TOWER.hp[b.l] * h / b.mhp : 1.35; b.hp = min(b.mhp * f, b.hp * f + b.mhp * .25); b.mhp *= f; if (b.kind === 'hall') this.addWorker(S); this.emit('build', b); return true; }
  cast(s, i, x, z) {
    const S = this.sides[s], k = S.o.spells[i], P = SPELLS[k]; if (!P || S.cds[i] > 0 || this.over) return false; S.cds[i] = P.cd * S.m.cdr; S.cast++; const pw = S.o.spell || 1, foes = () => this.units.filter(u => u.s !== s && u.hp > 0 && hypot(u.x - x, u.z - z) < P.r + u.r);
    this.emit('cast', { k, x, z, s, r: P.r });
    if (k === 'geyser') this.later.push({ t: .35, f: () => { this.blast(s, x, z, P.r, P.dmg * pw, .6, 1); this.emit('geyser', { x, z, r: P.r }); } });
    if (k === 'heal') { for (const u of this.units) if (u.s === s && hypot(u.x - x, u.z - z) < P.r + u.r) this.heal(u, P.dmg * pw); this.builds(s).forEach(b => { if (hypot(b.x - x, b.z - z) < P.r + b.r) this.heal(b, P.dmg * pw * 1.6); }); }
    if (k === 'whirl') this.zones.push({ k, s, x, z, r: P.r, t: 3.6, dps: P.dmg * pw });
    if (k === 'rain') for (let j = 0; j < 8; j++) { const a = this.rnd() * PI * 2, q = sqrt(this.rnd()) * P.r * .85, tx = x + cos(a) * q, tz = z + sin(a) * q; this.later.push({ t: .15 + j * .19, f: () => { this.emit('drop', { x: tx, z: tz }); this.later.push({ t: .42, f: () => { this.blast(s, tx, tz, 1.25, P.dmg * pw, .7, 1); this.emit('boom', { x: tx, z: tz, r: 1.25, k: 'urchin' }); } }); } }); }
    if (k === 'zap') foes().sort((a, b) => b.hp - a.hp).slice(0, 6).forEach((u, j) => this.later.push({ t: .05 + j * .07, f: () => { if (u.hp > 0) { this.emit('bolt', { x: u.x, z: u.z, y: u.y }); this.hit(u, P.dmg * pw, s); } } }));
    if (k === 'freeze') foes().forEach(u => { u.ice = u.champ ? 1.6 : 3.6; this.hit(u, P.dmg * pw, s); });
    return true;
  }
  callChamp(s, x, z) {
    const S = this.sides[s]; if (S.champCd > 0 || S.o.champ < 0 || this.over) return false; S.champCd = CHAMP_CD * S.m.cdr * (s && this.L.boss ? 1.1 : 1); S.champs++; const C = CHAMPS[S.o.champ], v = S.o.champMul || 1, big = s && this.L.boss;
    if (s ? z > -1 : z < 1) z = s ? -1 : 1; const u = this.unit(s, C, x, z, C.hp * v * (big ? 1.7 : 1), C.dmg * v, C.spd); u.champ = 1; u.ci = S.o.champ; u.k = 'c' + S.o.champ; u.size = big ? 1.35 : 1; u.r = C.r * u.size; this.emit('champ', u); this.blast(s, x, z, 1.8, 30 * v, 0, 1); return true;
  }
  unit(s, d, x, z, hp, dmg, spd) { const lanes = this.R.lanes, S = this.sides ? this.sides[s] : null, u = { id: uid++, s, d, x, z, y: d.air ? 1.5 : 0, hp, mhp: hp, dmg, spd, r: d.r, cd: .3, tgt: null, look: this.rnd() * .3, wp: 0, lane: S ? (S.lane++ % lanes.length) : 0, vx: 0, vz: 0, hurt: 0, atk: 0, ice: 0, slow: 0, burn: 0, dir: s ? 0 : PI, run: 0, guard: 0, size: 1, born: 0, mv: 0 }; this.units.push(u); return u; }
  hatch(S, b) { const D = UNITS[b.k], q = this.stat(S, b.k), a = (this.rnd() - .5) * 1.2, u = this.unit(S.s, D, b.x + a, b.z - S.f * 1.1, q.hp * (b.l > 2 ? 1.2 : 1), q.dmg * (b.l > 2 ? 1.2 : 1), q.spd); u.k = b.k; u.nest = b; u.size = b.l > 2 ? 1.14 : 1; b.alive++; if (S.m.trait[b.k]) { u.tr = 1; if (b.k === 'crab') u.guard = q.hp * .5; } this.emit('hatch', u); return u; }

  // ---- damage
  heal(u, n) { if (u.hp <= 0 || u.hp >= u.mhp) return; u.hp = min(u.mhp, u.hp + n); this.emit('heal', u); }
  hit(u, n, by, from) {
    if (u.hp <= 0 || this.over) return; const edge = this.src && !u.bld && !u.champ ? vs(this.src, u.d.c) : 1; n *= edge; if (u.guard > 0) { const g = min(u.guard, n); u.guard -= g; n -= g; } if (u.bld && this.t > RIP) n *= 2; u.hp -= n; u.hurt = .16; this.emit('hit', { u, n, by, edge });
    if (from && u.tr && u.k === 'turtle' && !from.bld) { from.hp -= n * .45; from.hurt = .16; if (from.hp <= 0) this.die(from, u.s); }
    if (u.hp <= 0) this.die(u, by);
  }
  die(u, by) {
    if (u.dead) return; u.dead = 1; u.hp = 0; const K = this.sides[by], V = this.sides[u.s];
    if (u.bld) { K.razed++; this.emit('raze', u); if (u.kind === 'hall') { this.over = by === 0 ? 1 : 2; this.emit('over', this.over); } else { u.slot.b = null; K.pearls += 35; if (K.o.spells) K.tide += K.need * .25; } return; }
    K.kills++; K.tide += u.champ ? 5 : .22; V.lost++; if (u.nest) u.nest.alive--; this.emit('die', u);
  }
  blast(s, x, z, r, n, bldMul = 1, air = 0, slow = 0) { for (const u of this.units) if (u.s !== s && u.hp > 0 && (air || !u.y) && hypot(u.x - x, u.z - z) < r + u.r) { if (slow) u.slow = 1.6; this.hit(u, n, s); } if (bldMul) for (const b of this.builds(1 - s)) if (hypot(b.x - x, b.z - z) < r + b.r) this.hit(b, n * bldMul, s); }
  builds(s) { const S = this.sides[s], o = []; if (S.hall.hp > 0) o.push(S.hall); for (const n of S.nests) if (n.b) o.push(n.b); for (const n of S.towers) if (n.b) o.push(n.b); return o; }

  // ---- one tick
  step(dt) {
    if (this.over) { this.t += dt; return; } const t0 = this.t; this.t += dt; if (t0 < RIP && this.t >= RIP) this.emit('rip');
    for (let i = this.later.length; i--;) { const l = this.later[i]; if ((l.t -= dt) <= 0) { this.later.splice(i, 1); l.f(); } }
    this.B = [this.builds(0), this.builds(1)]; for (const S of this.sides) this.economy(S, dt); this.world(dt); if (this.t > RIP) this.rip(dt); if (this.over) return;
    const U = this.units; for (const u of U) this.act(u, dt); this.move(dt); for (const S of this.sides) for (const b of this.B[S.s]) this.guns(S, b, dt); this.fly(dt);
    if (U.some(u => u.hp <= 0)) this.units = U.filter(u => u.hp > 0); if (this.brain[1]) this.think(1, dt, this.brain[1]); if (this.brain[0]) this.think(0, dt, this.brain[0]);
  }
  // Riptide: late in a battle the side with the weaker army loses its castle bit by bit, so nothing drags on
  rip(dt) { const w = [0, 0]; for (const u of this.units) w[u.s] += u.hp; const a = w[0] / (w[0] + w[1] || 1), k = min(3, 1 + (this.t - RIP) / 40); for (const s of [0, 1]) { const h = this.sides[s].hall, share = s ? 1 - a : a; h.hp -= h.mhp * dt * k * (.002 + max(0, .5 - share) * .04); if (h.hp <= 0) { this.die(h, 1 - s); return; } } }
  economy(S, dt) {
    const m = S.m, per = 4 * (S.o.dig || 1) * m.gold; for (let i = 0; i < S.cds.length; i++) if (S.cds[i] > 0 && (S.cds[i] -= dt) <= 0) this.emit('ready', { s: S.s, i }); if (S.champCd > 0 && S.o.champ >= 0 && (S.champCd -= dt) <= 0) this.emit('ready', { s: S.s, i: 9 });
    for (const w of S.workers) { if (w.t < 0) { w.t += dt; continue; } const tx = w.load ? S.hall.x : w.bed[0], tz = w.load ? S.hall.z + S.f * 1.7 : w.bed[1], dx = tx - w.x, dz = tz - w.z, d = hypot(dx, dz); if (d > .3) { const v = min(d, 1.9 * dt); w.x += dx / d * v; w.z += dz / d * v; w.dir = Math.atan2(dx, dz); w.dig = 0; } else if (w.load) { w.load = 0; S.pearls += per; if (!S.s) this.emit('pearl', { x: S.hall.x, z: S.hall.z, n: per }); } else if ((w.dig += dt) > 1.5) { w.load = 1; w.dig = 0; } }
    for (const n of S.nests) { const b = n.b; if (!b) continue; const c = this.capOf(S, b); if (b.alive < c) { b.prog += dt / this.everyOf(S, b); if (b.prog >= 1) { b.prog = 0; if (this.count(S.s) < LIMIT / 2) { this.hatch(S, b); if (m.twin && this.rnd() < .2 * m.twin) this.hatch(S, b); } } } }
    if (!S.choice) { S.tide += dt; if (S.tide >= S.need) { S.tide = 0; S.picks++; S.need = min(34, 20 + S.picks * 1.6); S.choice = this.deal(S); this.emit('choice', S); } }
  }
  deal(S) {
    const have = S.nests.filter(n => n.b).map(n => n.b.k), kinds = have.filter((k, i) => have.indexOf(k) === i), pool = [], n = S.m.cards || (S.m.cards = {});
    for (const c of CARDS) { if (c.u) { for (const k of kinds) { const id = c.id + k; if ((n[id] || 0) < c.max) pool.push({ id, c, k, w: c.w / Math.max(1, kinds.length) * 1.7 }); } } else if ((n[c.id] || 0) < c.max && !(c.id === 'call' && (S.o.champ < 0 || S.champCd < 12)) && !(c.id === 'nest' && !S.nests.some(q => q.b && q.b.l < 3)) && !(c.id === 'tower' && !S.towers.some(q => q.b)) && !(c.id === 'mend' && !this.builds(S.s).some(b => b.hp < b.mhp * .8)) && !(c.id === 'cdr' && !S.o.spells.length)) pool.push({ id: c.id, c, k: '', w: c.w }); }
    const out = []; while (out.length < 3 && pool.length) { let r = this.rnd() * pool.reduce((a, p) => a + p.w, 0), i = 0; while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++; out.push(pool.splice(i, 1)[0]); } return out;
  }
  reroll(S) { if (!S.rerolls || !S.choice) return false; S.rerolls--; S.choice = this.deal(S); return true; }
  take(S, i) {
    const p = S.choice && S.choice[i]; if (!p) return; S.choice = null; const m = S.m, k = p.k, id = p.c.id; m.cards[p.id] = (m.cards[p.id] || 0) + 1;
    if (id === 'prod' || id === 'cap' || id === 'dmg' || id === 'hp') { m[id][k] = (m[id][k] || 0) + 1; for (const u of this.units) if (u.s === S.s && u.k === k) { if (id === 'dmg') u.dmg *= 1.2; if (id === 'hp') { u.hp *= 1.25; u.mhp *= 1.25; } } } if (id === 'trait') { m.trait[k] = 1; for (const u of this.units) if (u.s === S.s && u.k === k) { u.tr = 1; if (k === 'crab') u.guard = u.mhp * .5; } }
    if (id === 'worker') this.addWorker(S); if (id === 'cash') S.pearls += 90; if (id === 'tower') m.tower *= 1.35; if (id === 'mend') this.builds(S.s).forEach(b => { b.hp = b.mhp; this.emit('heal', b); }); if (id === 'cdr') m.cdr *= .75; if (id === 'rush') { m.rush *= 1.2; for (const u of this.units) if (u.s === S.s) u.spd *= 1.2; }
    if (id === 'nest') { const q = S.nests.filter(n => n.b && n.b.l < 3).sort((a, b) => a.b.l - b.b.l)[0]; if (q) this.upgrade(q.b, 1); } if (id === 'might') { m.might *= 1.2; for (const u of this.units) if (u.s === S.s) u.dmg *= 1.2; } if (id === 'gold') m.gold *= 1.5; if (id === 'call') S.champCd = .01; if (id === 'twin') m.twin++;
    this.emit('take', { S, p });
  }
  world(dt) {
    for (const c of this.clams) {
      if (!c.open) { if ((c.t -= dt) <= 0) { c.open = true; c.cap = 0; this.emit('clam', c); } continue; } const n = [0, 0]; for (const u of this.units) if (!u.y && hypot(u.x - c.x, u.z - c.z) < 2) n[u.s]++;
      const w = n[0] && !n[1] ? 1 : n[1] && !n[0] ? -1 : n[0] > n[1] * 2 ? .5 : n[1] > n[0] * 2 ? -.5 : 0; c.cap = clamp(c.cap + w * dt / 2.4, -1, 1); if (abs(c.cap) >= 1) { const S = this.sides[c.cap > 0 ? 0 : 1]; c.open = false; c.t = CLAM; c.cap = 0; S.pearls += 45; S.tide += S.need * .45; S.clams++; this.emit('claim', { c, s: S.s }); }
    }
    for (const v of this.vents) { const o = v.t; v.t -= dt; if (o > 1.8 && v.t <= 1.8) this.emit('vent', v); if (v.t <= 0) { v.t = 12; for (const u of this.units) if (!u.y && hypot(u.x - v.x, u.z - v.z) < 1.7) this.hit(u, 26 + u.mhp * .16, 1 - u.s); this.emit('geyser', { x: v.x, z: v.z, r: 1.7 }); } }
    const c = this.cannon; if (c) { let n = 0; for (const u of this.units) if (hypot(u.x - c.x, u.z - c.z) < 4.4) n += u.s ? -1 : 1; c.cap = clamp(c.cap + clamp(n, -3, 3) * dt / 7, -1, 1); const own = c.cap >= .98 ? 0 : c.cap <= -.98 ? 1 : c.own >= 0 && (c.own ? c.cap < 0 : c.cap > 0) ? c.own : -1; if (own !== c.own) { c.own = own; this.emit('cannon', c); } if (c.own >= 0 && (c.cd -= dt) <= 0) { const e = this.near(c, 1 - c.own, 6.2, 1); if (e) { c.cd = 1.5; this.shoot(c.own, c, e, 24 * (this.sides[c.own].o.tower || 1), 'ball', 1.2, 1); } else c.cd = .25; } }
    if (this.R.current && (this.flowT -= dt) <= 0) { this.flowT = 16; this.flow = this.flow > 0 ? -1 : 1; this.emit('flow', this.flow); }
    for (let i = this.zones.length; i--;) { const z = this.zones[i]; z.t -= dt; z.tk = (z.tk || 0) - dt; const tick = z.tk <= 0; if (tick) z.tk = .4; for (const u of this.units) if (u.s !== z.s && u.hp > 0) { const dx = z.x - u.x, dz = z.z - u.z, d = hypot(dx, dz); if (d < z.r + u.r) { if (z.k === 'whirl') { const v = (u.champ ? .7 : 2.6) * dt; if (d > .4) { u.x += dx / d * v - dz / d * v * .8; u.z += dz / d * v + dx / d * v * .8; } u.slow = max(u.slow, .3); } if (tick && !(z.k === 'burn' && u.y)) this.hit(u, z.dps * .4, z.s); } } if (z.t <= 0) this.zones.splice(i, 1); }
  }
  near(a, s, range, air) { let b = null, m = 1e9; for (const u of this.units) if (u.s === s && u.hp > 0 && (air || !u.y)) { const d = hypot(u.x - a.x, u.z - a.z) - u.r; if (d < range && d < m) { m = d; b = u; } } return b; }
  act(u, dt) {
    u.born += dt; if (u.hurt > 0) u.hurt -= dt; if (u.atk > 0) u.atk -= dt; if (u.slow > 0) u.slow -= dt; u.vx = u.vz = 0; if (u.ice > 0) { u.ice -= dt; return; } u.cd -= dt * (u.tr && u.k === 'lobster' ? 1.6 : 1); const D = u.d, foe = 1 - u.s, S = this.sides[u.s];
    if (u.tgt && (u.tgt.hp <= 0 || u.tgt.dead)) u.tgt = null;
    if ((u.look -= dt) <= 0) { u.look = .22 + this.rnd() * .1; if (D.heal) { let b = null, m = .97; for (const q of this.units) if (q.s === u.s && q !== u && q.hp / q.mhp < m && d2(q, u) < 30) { m = q.hp / q.mhp; b = q; } u.pal = b; } let t = this.near(u, foe, max(AGGRO, D.range), D.aa); if (!t) { let m = max(3.4, D.range + .4); for (const b of this.B[foe]) { const d = hypot(b.x - u.x, b.z - u.z) - b.r; if (d < m) { m = d; t = b; } } } u.tgt = t; }
    let gx, gz; const T = D.heal && u.pal && u.pal.hp > 0 ? u.pal : u.tgt;
    if (T) { const dx = T.x - u.x, dz = T.z - u.z, d = hypot(dx, dz) - T.r - u.r * .6; u.dir = turn(u.dir, Math.atan2(dx, dz), dt * 10); if (d <= D.range) { u.run = max(0, u.run - dt); if (u.cd <= 0) this.strike(u, T); if (D.heal && T !== u.pal && d < 2 && !u.pal) { gx = u.x - dx; gz = u.z - dz; } else return; } else { gx = T.x; gz = T.z; } }
    else if (S.hold && !u.champ && (u.z * S.f) < 4) { const hz = 3.4 * S.f; if (abs(u.z - hz) < .7) { u.dir = turn(u.dir, u.s ? 0 : PI, dt * 6); return; } gx = u.x; gz = hz; }
    else if (D.air) { gx = 0; gz = -S.f * HALL[1]; if (abs(u.z) < 9) gx = u.x * .6; }
    else { const W = this.R.lanes[u.lane], n = W.length; let w; while (u.wp < n) { w = W[u.s ? n - 1 - u.wp : u.wp]; if ((w[1] - u.z) * S.f > -.6 || hypot(w[0] - u.x, w[1] - u.z) < 1.2) u.wp++; else break; } if (u.wp < n) { gx = w[0] + ((u.id % 5) - 2) * .45; gz = w[1]; } else { gx = 0; gz = -S.f * HALL[1]; } }
    const dx = gx - u.x, dz = gz - u.z, d = hypot(dx, dz) || 1, v = u.spd * (u.slow > 0 ? .5 : 1) * (1 + .3 * this.flow * S.f); u.vx = dx / d * v; u.vz = dz / d * v; u.run += dt; if (!T) u.dir = turn(u.dir, Math.atan2(dx, dz), dt * 7);
  }
  // src names the attacker's type while its damage lands
  strike(u, T) { this.src = u.d.c || ''; this.blow(u, T); this.src = ''; }
  blow(u, T) {
    const D = u.d; u.cd = D.rate; u.atk = .3; let n = u.dmg; if (D.siege && T.bld) n *= D.siege;
    if (D.heal && T === u.pal) { this.heal(T, n); this.emit('mend', { a: u, b: T }); if (u.tr) this.units.filter(q => q.s === u.s && q !== T && q.hp < q.mhp && d2(q, u) < 14).slice(0, 2).forEach(q => { this.heal(q, n); this.emit('mend', { a: u, b: q }); }); return; } if (D.heal) n *= .5;
    if (D.boom) { const r = D.splash * (u.tr ? 1.5 : 1); this.emit('boom', { x: u.x, z: u.z, r, k: 'puffer' }); u.hp = 0; u.dead = 1; if (u.nest) u.nest.alive--; this.blast(u.s, u.x, u.z, r, n * (u.tr ? 1.3 : 1), D.siege, 1); return; }
    if (D.nova) { this.emit('nova', u); this.blast(u.s, u.x, u.z, D.nova, n, 1, 1); return; }
    if (D.chain) { let a = u, seen = [], q = T, c = D.chain + (u.tr ? 3 : 0); while (q && c--) { seen.push(q); this.emit('zap', { a, b: q }); this.hit(q, n * (q.bld ? 1 : Math.pow(.88, seen.length - 1)), u.s); a = q; let m = 6.5, b = null; for (const w of this.units) if (w.s !== u.s && w.hp > 0 && !seen.includes(w)) { const d = d2(w, a); if (d < m) { m = d; b = w; } } q = b; } return; }
    if (D.shot) { this.shoot(u.s, u, T, n, D.shot, D.splash || 0, D.aa || T.y > 0, u.tr && u.k === 'squid'); if (u.tr && u.k === 'shrimp') this.later.push({ t: .14, f: () => { if (u.hp > 0 && T.hp > 0) { this.src = D.c || ''; this.shoot(u.s, u, T, n, D.shot, 0, 1); this.src = ''; } } }); return; }
    if (D.charge && u.run > 1.1) { n *= D.charge; this.emit('ram', { u, T }); } if (D.charge) u.run = u.tr ? 1.2 : 0; this.emit('swing', { u, T });
    if (D.splash) { this.later.push({ t: D.air ? .28 : .1, f: () => { const r = D.splash * (u.tr && u.k === 'manta' ? 1.6 : 1); this.src = D.c || ''; this.blast(u.s, T.x, T.z, r, n, 1, 0); this.src = ''; this.emit(D.air ? 'boom' : 'slam', { x: T.x, z: T.z, r, k: 'manta', u }); if (D.burn) this.zones.push({ k: 'burn', s: u.s, x: T.x, z: T.z, r: 1.2, t: 3, dps: n * .22 }); } }); } else this.hit(T, n, u.s, u);
  }
  shoot(s, a, T, n, k, splash, air, slow) { const d = hypot(T.x - a.x, T.z - a.z), v = k === 'bubble' ? 11 : k === 'spine' ? 13 : 8; this.shots.push({ s, src: this.src || '', x: a.x, z: a.z, y0: (a.y || 0) + (a.kind ? 2.1 : a.own !== undefined ? 1.4 : .6), T, tx: T.x, tz: T.z, ty: (T.y || 0) + .5, t: 0, d: max(.08, d / v), n, k, splash, air, slow, arc: k === 'bubble' || k === 'spine' ? .2 : 1.6, sx: a.x, sz: a.z }); this.emit('shoot', { a, k, s, T }); }
  fly(dt) { for (let i = this.shots.length; i--;) { const q = this.shots[i]; q.t += dt / q.d; if (q.T.hp > 0) { q.tx = q.T.x; q.tz = q.T.z; q.ty = (q.T.y || 0) + .5; } q.x = q.sx + (q.tx - q.sx) * q.t; q.z = q.sz + (q.tz - q.sz) * q.t; if (q.t >= 1) { this.shots.splice(i, 1); this.src = q.src; if (q.splash) { this.blast(q.s, q.tx, q.tz, q.splash, q.n, 0, q.air, q.slow); if (q.T.bld && q.T.hp > 0) this.hit(q.T, q.n, q.s); this.emit('boom', { x: q.tx, z: q.tz, r: q.splash, k: q.k }); } else if (q.T.hp > 0) this.hit(q.T, q.n, q.s); this.src = ''; this.emit('land', q); } } }
  guns(S, b, dt) { if (b.hurt > 0) b.hurt -= dt; if (b.kind === 'nest' || b.hp <= 0) return; b.cd -= dt; if (b.cd > 0) return; const h = b.kind === 'hall', e = this.near(b, 1 - S.s, h ? HALLS.range : TOWER.range, 1); if (!e) { b.cd = .15; return; } b.cd = h ? HALLS.rate : TOWER.rate; b.aim = Math.atan2(e.x - b.x, e.z - b.z); b.shot = this.t; this.shoot(S.s, b, e, (h ? HALLS.dmg * (1 + .4 * (b.l - 1)) : TOWER.dmg[b.l]) * (S.o.tower || 1) * S.m.tower, 'spine', 0, 1); }
  move(dt) {
    const U = this.units, n = U.length; for (const u of U) { u.x += u.vx * dt; u.z += u.vz * dt; u.mv = hypot(u.vx, u.vz); }
    for (let i = 0; i < n; i++) { const a = U[i]; for (let j = i + 1; j < n; j++) { const b = U[j]; if (!a.y !== !b.y) continue; const dx = b.x - a.x, dz = b.z - a.z, r = (a.r + b.r) * (a.s === b.s ? .95 : .85), q = dx * dx + dz * dz; if (q < r * r) { const d = sqrt(q) || .01, p = (r - d) * .5 * min(1, dt * 14), w = b.r * b.r / (a.r * a.r + b.r * b.r); const nx = q ? dx / d : 1, nz = q ? dz / d : 0; a.x -= nx * p * 2 * w; a.z -= nz * p * 2 * w; b.x += nx * p * 2 * (1 - w); b.z += nz * p * 2 * (1 - w); } } }
    const O = this.R.rocks, C = this.cannon; for (const u of U) { u.x = clamp(u.x, -6.7, 6.7); u.z = clamp(u.z, -12, 12); if (u.y) continue; const out = (x, z, r) => { const dx = u.x - x, dz = u.z - z, m = r + u.r * .7, q = dx * dx + dz * dz; if (q < m * m) { const d = sqrt(q) || .01, k = m - d; u.x += dx / d * k; u.z += dz / d * k; const g = u.vz * dx - u.vx * dz > 0 ? 1 : -1; u.x -= g * dz / d * u.mv * .7 * dt; u.z += g * dx / d * u.mv * .7 * dt; } }; for (const o of O) out(o[0], o[1], o[2]); if (C) out(C.x, C.z, .8); for (const s of [0, 1]) for (const b of this.B[s]) if (b.hp > 0) out(b.x, b.z, b.r * .8); }
  }

  // ---- the rival's captain. wit 0..1 is how quick and clever it plays
  think(s, dt, B) {
    const S = this.sides[s], wit = s ? this.L.wit : B.wit, slots = S.o.slots || 4; B.t -= dt; B.cast -= dt; if (S.choice && (B.pick -= dt) <= 0) { B.pick = 1.5; let best = 0, bv = -1; S.choice.forEach((p, i) => { const v = this.rnd() * (1.2 - wit) + (p.c.t * .3 + ({ worker: this.t < 100 ? .9 : .1, gold: .4, might: .5, trait: .4, nest: .5, cash: .1 }[p.c.id] || .3)) * wit; if (v > bv) { bv = v; best = i; } }); this.take(S, best); }
    if (B.t <= 0) {
      B.t = 1.2 - wit * .7; const nest = S.nests.slice().sort((a, b) => abs(b.z) - abs(a.z)), free = nest.filter(n => !n.b), have = nest.filter(n => n.b), tw = S.towers.filter(n => n.b).length, deck = S.o.deck; let want = null, cost = 0;
      if (have.length < min(slots, 1 + floor(this.t / 22) + (this.t > 6 ? 1 : 0)) && free.length) { const k = this.choose(S, deck, have, wit); cost = this.costBuild(k); want = () => this.build(s, free[free.length - 1], k); }
      else if (tw < min(2, slots - 1, floor(this.t / 40))) { const n = S.towers.find(q => !q.b); cost = TOWER.cost; want = () => this.build(s, n, 'tower'); }
      else { const o = this.B[s].filter(b => b.l < 3 && (b.kind !== 'tower' || this.t > 90)).sort((a, b) => a.l - b.l || (a.kind === 'nest' ? -1 : 1) - (b.kind === 'nest' ? -1 : 1))[0]; if (o && slots > 1) { cost = this.costUp(o); want = () => this.upgrade(o); } }
      if (want && S.pearls >= cost) want();
      // A clever captain turns a badly countered nest over to something that answers your army
      if (wit > .22 && this.t > 25 && (B.turn = (B.turn || 0) - (1.2 - wit * .7)) <= 0 && have.length > 1) { const bad = have.filter(n => n.b.prog < .9).map(n => [this.fit(s, n.b.k), n.b]).sort((a, b) => a[0] - b[0])[0], k = this.choose(S, deck, have, wit); if (bad && bad[1].k !== k && this.fit(s, k) - bad[0] > .75 && S.pearls >= this.costSwap(bad[1], k) && this.swap(bad[1], k)) { B.turn = 38 - wit * 10; this.emit('adapt', { s, k }); } else B.turn = 2; }
    }
    if (B.cast <= 0) {
      B.cast = 1.5 + (1 - wit) * 5; const own = this.units.filter(u => u.s === s), foes = this.units.filter(u => u.s !== s), cen = (list, r) => { let b = null, m = 0; for (const a of list) { let n = 0; for (const c of list) if (d2(a, c) < r * r) n += c.champ ? 3 : 1; if (n > m) { m = n; b = a; } } return [b, m]; };
      for (let i = 0; i < S.cds.length; i++) if (S.cds[i] <= 0) { const P = SPELLS[S.o.spells[i]], [c, n] = P.own ? cen(own.filter(u => u.hp < u.mhp * .75), P.r) : cen(foes, P.r); if (n >= 4 - wit) { this.cast(s, i, c.x + (this.rnd() - .5) * (1.4 - wit), c.z + (this.rnd() - .5) * (1.4 - wit)); break; } }
      if (S.champCd <= 0 && S.o.champ >= 0 && (foes.length > 2 || own.length > 5)) this.callChamp(s, (this.rnd() - .5) * 2, S.f * 4.5);
    }
  }
  choose(S, deck, have, wit) { let b = deck[0], m = -9; const kinds = this.kinds(S); for (const k of deck) { const v = this.fit(S.s, k) * wit * 1.1 - .55 * this.twins(S, k) + (kinds[UNITS[k].c] ? 0 : .45) + this.rnd() * (1.1 - wit); if (v > m) { m = v; b = k; } } return b; }
  // Which side is ahead, for the bar at the top
  score() { const v = S => S.hall.hp / S.hall.mhp; return [v(this.sides[0]), v(this.sides[1])]; }
}
const turn = (a, b, k) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return a + d * min(1, k); };
