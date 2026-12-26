// Pure game rules. No DOM and no rendering, so the same code runs in play and in the headless balance bot.
import { LANE, WEAPONS, ENEMIES, PERKS, rng, weaponMul, heroPassive, heroSkillMul, HEROES, makeLevel } from './data.js';

export const EDGE = -8.5;       // where the bridges meet the plaza
export const FAR = -60;         // spawn horizon
export const STATUE_Z = -9.6;
const MAX_ENEMIES = 620, SQUAD_CAP = 300, ROW = .7, ROWS = 100;

export const squadRadius = n => Math.min(1.75, .24 + .235 * Math.sqrt(Math.min(n, 60)));

export class Sim {
  constructor(level, stats, opts = {}) {
    this.level = level; this.stats = stats; this.endless = !!opts.endless; this.wave = 1;
    this.rand = rng((opts.seed || level.L) * 131 + 7);
    this.events = [];
    this.t = 0; this.state = 'play'; this.kills = 0; this.coins = 0;
    this.count = { gates: 0, statues: 0, giants: 0, skills: 0, peak: stats.men, lost: 0 }; this.streak = 0; this.revived = false; this.ranks = 0; this.pending = 0; this.mines = []; this.gt = {}; this.spin = 0;
    this.sq = { x: 0, tx: 0, n: stats.men, weapon: 0, r: squadRadius(stats.men) };
    this.run = { dmg: 1, rate: 1, crit: 0, gate: 0, armor: 0, keep: 0, boom: 0, skill: 1, chisel: 1, slow: 1, giant: 1 };
    this.perks = {};
    this.fireT = 0; this.bullets = []; this.shots = []; this.tele = [];
    this.skillCharge = .35; this.fx = { freeze: 0, dome: 0, over: 0, wall: 0, hole: 0 };
    this.uid = 1; this.rallyT = 0; this.pain = 0;
    this.buckets = Array.from({ length: ROWS }, () => []);
    this.enemies = [];
    this.load(level);
  }

  load(level) {
    this.level = level; this.qi = 0; this.march = 0; this.levelKills = 0; this.wv = 0; this.mul = 1;
    this.front = -17; this.gates = []; this.gateT = 0; this.gateN = 0; this.gr = rng(level.gateSeed);
    this.statues = level.statues.map((s, i) => ({ ...s, max: s.hp, slide: i ? 1 : 0 })); this.si = 0;
    this.gateD = 0; this.boss = null; this.empty = 0;
    // pre-roll the gate lane so there is something to grab at once
    for (let z = -6; z > FAR; z -= 3.5) this.addGates(z);
    this.gateNext = 3.5;
  }

  ev(type, a) { a = a || {}; a.type = type; this.events.push(a); }

  addGates(z) {
    const lv = this.level, g = this.gr; this.gateN++;
    for (const side of ['left', 'mid', 'right']) {
      const kind = lv.lanes[side]; if (kind === 'horde' || kind === 'statue') continue;
      const x = LANE[side], n = this.gateN, v = lv.gateValue;
      const base = { id: this.uid++, x, z, hit: 0 };
      if (kind === 'charge') {
        // Shoot these to turn them from a loss into a gain. Some carry the next weapon.
        if (n % 9 === 5 && this.weaponsLeft(this.gates) > 0) this.gates.push({ ...base, kind: 'weapon', hp: 0, need: Math.round(20 * lv.hp * Math.pow(2.6, this.gatesWeaponTier())) });
        else this.gates.push({ ...base, kind: 'charge', v: -Math.round(4 + v * 2 * g()), top: v * 3, acc: 0, per: 1.1 * lv.hp });
      } else if (kind === 'raid' && n % 3 === 0) {
        if (n > 2) { const e = this.spawnAt(n % 6 === 0 && lv.L > 14 ? 'shield' : 'runner', x + (g() - .5) * 1.4, z, true); if (e) e.raid = true; }
      } else {
        const roll = g();
        if (lv.layout === 'pincer' && n % 9 === 5 && this.weaponsLeft(this.gates) > 0) this.gates.push({ ...base, kind: 'weapon', hp: 0, need: Math.round(20 * lv.hp * Math.pow(2.6, this.gatesWeaponTier())) });
        else if (lv.L > 5 && n % 13 === 9) this.gates.push({ ...base, kind: 'mul', v: 1.2 });
        else if (lv.L > 2 && roll < .07) this.gates.push({ ...base, kind: 'rate', v: 10 });
        else if (lv.L > 2 && roll < .14) this.gates.push({ ...base, kind: 'dmg', v: 10 });
        else if (lv.L > 1 && roll < .24) this.gates.push({ ...base, kind: 'coin', v: Math.round(8 * lv.coin) });
        else this.gates.push({ ...base, kind: 'add', v: v + (roll > .93 ? v * 2 : 0) });
      }
    }
  }
  gatesWeaponTier() { return this.level.ladder.filter(w => WEAPONS[w].power <= WEAPONS[this.sq.weapon].power).length + this.gates.filter(g => g.kind === 'weapon').length; }
  weaponsLeft(gates) { return this.level.ladder.length - this.gatesWeaponTier(); }
  nextWeapon() { return this.level.ladder.find(w => WEAPONS[w].power > WEAPONS[this.sq.weapon].power); }

  spawnAt(type, x, z, loose) {
    if (this.enemies.length >= MAX_ENEMIES) return null;
    const d = ENEMIES[type];
    const big = type === 'boss' ? 1 + .05 * Math.min(this.level.L, 60) : type === 'giant' ? 1 + .025 * Math.min(this.level.L, 60) : 1;
    const hp = d.hp * this.level.hp * this.mul * (type === 'thief' ? 1 + .4 * this.wv : 1) * big * (this.level.L < 3 && type === 'giant' ? .5 : 1);
    const e = { id: this.uid++, type, d, x, z, hx: x, hp, max: hp, r: d.r, ph: this.rand() * 6.28, flash: 0, slow: 0, burn: 0,
      loose: !!loose, atk: 0, cd: 2 + this.rand() * 2, dead: false, hidden: false, guard: 0, vx: 0 };
    this.enemies.push(e);
    if (type === 'thief') { e.raid = true; e.t = 0; this.ev('thief', { e }); }
    if (type === 'boss') { this.boss = e; e.name = this.level.bossName; e.ai = 0; this.ev('boss', { e }); }
    return e;
  }

  // ---- damage ----
  hurt(e, dmg, crit) {
    if (e.dead) return 0;
    if (e.d.big) dmg *= this.run.giant;
    if (e.guard > 0) dmg *= .15;
    if (e.type === 'shield' && !e.broken) { if (e.hp - dmg < e.max * .4) { e.broken = true; this.ev('clang', { x: e.x, z: e.z }); } }
    const used = Math.min(dmg, e.hp);
    e.hp -= dmg; e.flash = 1;
    if (e.d.big) this.ev('hitBig', { x: e.x, z: e.z, dmg: used, crit, e });
    if (e.hp <= 0) this.kill(e);
    return used;
  }
  kill(e, silent) {
    if (e.dead) return;
    e.dead = true;
    if (silent) { this.ev('die', { e, contact: true }); return; }
    if (e.type === 'thief') { const c = Math.round((25 + 5 * this.level.L) * this.stats.loot); this.coins += c; this.skillCharge = Math.min(1, this.skillCharge + .35); this.ev('thiefDown', { x: e.x, z: e.z, c }); this.ev('die', { e }); return; }
    this.kills++; this.levelKills++; this.streak++;
    if (this.streak % 100 === 0) { const c = Math.round(this.streak / 100 * (4 + this.level.L * .5) * this.stats.loot); this.coins += c; this.ev('streak', { n: this.streak, c }); }
    if (!this.endless && this.ranks < this.level.picks && this.levelKills >= this.rankAt(this.ranks + 1)) { this.ranks++; this.pending++; this.ev('rank', { n: this.ranks }); }
    this.coins += e.d.coin * this.level.coin * .22 * this.stats.loot;
    this.skillCharge = Math.min(1, this.skillCharge + (e.d.big ? .12 : .0011) * this.run.skill);
    this.ev('die', { e });
    if (e.type === 'giant' || e.type === 'boss') { this.count.giants++; this.ev('giantDown', { e }); }
    if (e.type === 'boss') { this.boss = null; this.tele.length = 0; for (const o of this.enemies) if (!o.dead && o.z > -40) this.kill(o); }
    if (e.type === 'bomber') this.blast(e.x, e.z, 1.7, 7 * this.hpNow, true);
    else if (this.run.boom && this.rand() < this.run.boom) this.blast(e.x, e.z, 1.2, Math.max(2.5 * this.hpNow, this.baseDamage() * this.sq.n * .12), false);
    if (e.type === 'splitter') for (const s of [-.28, .28]) this.spawnAt('grunt', e.x + s, e.z - .1, e.loose);
  }
  get hpNow() { return this.level.hp * this.mul; }
  rankAt(i) { return this.level.total * Math.pow(i / (this.level.picks + .7), 1.25); }
  blast(x, z, r, dmg, big) {
    this.ev('boom', { x, z, r, big });
    for (const o of this.enemies) if (!o.dead && Math.abs(o.z - z) < r + o.r && Math.hypot(o.x - x, o.z - z) < r + o.r) {
      if (o.type === 'bomber') { o.fuse = o.fuse || .09; continue; }
      this.hurt(o, dmg);
    }
  }
  lose(n, x, z, why) {
    if (this.fx.dome > 0 || this.state !== 'play') { this.ev('block', { x, z }); return; }
    const armor = Math.min(.7, this.stats.armor + this.run.armor);
    n = Math.floor(n) + (this.rand() < n % 1 ? 1 : 0); let k = 0; for (let i = 0; i < n; i++) if (this.rand() >= armor) k++;
    if (!k) { this.ev('block', { x, z }); return; }
    k = Math.min(k, this.sq.n); this.sq.n -= k; this.count.lost += k; this.streak = 0;
    this.ev('lose', { n: k, x, z, why });
    if (this.sq.n <= 0 && !this.revived) { // one second chance per battle
      this.revived = true; this.sq.n = Math.max(8, Math.round(this.count.peak * .35)); this.skillCharge = 1; this.rallyT = 0; this.fx.dome = 2.5; this.tele.length = 0; this.rally();
      for (const e of this.enemies) if (!e.dead && !e.d.big && e.z > -11) this.kill(e); this.ev('second'); return;
    }
    if (this.sq.n <= 0) { this.state = 'lost'; this.ev('lost'); return; }
    this.pain = (this.pain || 0) + k; if (this.pain >= Math.max(4, (this.sq.n + this.pain) * .28) && this.rallyT <= 0) this.rally();
  }
  // A squad that is being overrun pushes back once: near enemies fall and the front is thrown up the bridge.
  rally() {
    this.rallyT = 14; this.pain = 0; this.ev('rally', { x: this.sq.x });
    for (const e of this.enemies) { if (e.dead || e.z < -20) continue; if (!e.d.big && e.z > -7) this.hurt(e, this.hpNow * 4); if (!e.dead) { e.shove = e.d.big ? .25 : .55; } }
  }
  gain(n) { const a = this.sq.n; this.sq.n = Math.min(this.endless ? 250 : SQUAD_CAP, a + n); this.count.peak = Math.max(this.count.peak, this.sq.n); const got = this.sq.n - a; if (got < n && !this.endless) this.coins += (n - got) * .5 * this.stats.loot; return got; }

  // ---- firing ----
  baseDamage() {
    const w = WEAPONS[this.sq.weapon];
    return w.power * weaponMul(this.stats.weapons[w.id] || 1) * this.stats.dmg * this.run.dmg;
  }
  fire(dt) {
    const w = WEAPONS[this.sq.weapon], n = this.sq.n;
    const rate = w.rate * this.stats.rate * this.run.rate * (this.fx.over > 0 ? 3 : 1);
    this.fireT += dt * rate;
    let volleys = Math.min(3, Math.floor(this.fireT)); this.fireT -= Math.floor(this.fireT);
    while (volleys-- > 0) {
      // Up to nine visible shots carry the whole squad's damage. Leftover damage carries through kills.
      const shots = Math.max(1, Math.min(9, Math.round(Math.pow(n, .62) * (w.shots || 1)))), each = this.baseDamage() * n / w.rate / shots;
      const loose = []; for (const e of this.enemies) if (!e.dead && e.loose && e.z > -13 && !e.hidden) loose.push(e);
      for (let i = 0; i < shots; i++) {
        const a = this.rand() * 6.28, rr = Math.sqrt(this.rand()) * this.sq.r * .85;
        const x = this.sq.x + Math.cos(a) * rr, z = -Math.abs(Math.sin(a)) * rr - .25;
        let vx = (this.rand() - .5) * 2 * w.spread * w.speed, vz = -w.speed;
        if (loose.length && i % 5 < 2) {     // close defence
          let t = loose[Math.floor(this.rand() * loose.length)];
          const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz) || 1;
          if (dz < .3) { vx = dx / d * w.speed; vz = dz / d * w.speed; }
        }
        const crit = this.rand() < this.stats.crit + this.run.crit;
        this.bullets.push({ x, z, pz: z, vx, vz, d: each * (crit ? 2.5 : 1), crit, life: w.range / w.speed, w: this.sq.weapon, r: w.wide || .12, last: 0 });
      }
      this.ev('fire', { w: this.sq.weapon, n: shots });
    }
  }
  bucket(z) { return Math.max(0, Math.min(ROWS - 1, Math.floor((4 - z) / ROW))); }
  moveBullets(dt) {
    const lv = this.level, st = this.statues[this.si];
    const statueX = lv.lanes.left === 'statue' ? LANE.left : lv.lanes.right === 'statue' ? LANE.right : null;
    for (const b of this.bullets) {
      const w = WEAPONS[b.w];
      b.life -= dt; b.pz = b.z; b.x += b.vx * dt; b.z += b.vz * dt;
      if (b.life <= 0 || Math.abs(b.x) > 7) { b.dead = true; continue; }
      const keep = Math.min(1, w.keep + this.run.keep);
      const lo = this.bucket(Math.max(b.pz, b.z) + .6), hi = this.bucket(Math.min(b.pz, b.z) - .6);
      scan: for (let k = lo; k <= hi; k++) for (const e of this.buckets[k]) {
        if (e.dead || e.hidden || e.id === b.last) continue;
        if (Math.abs(e.x - b.x) > e.r + b.r || e.z > Math.max(b.pz, b.z) + e.r || e.z < Math.min(b.pz, b.z) - e.r) continue;
        const x = b.x, z = e.z + e.r * .5;
        if (w.slow) e.slow = Math.max(e.slow, w.slow);
        const used = this.hurt(e, b.d, b.crit); b.last = e.id;
        this.ev('hit', { x, z, w: b.w });
        if (w.splash) this.splash(x, z, w.splash, (b.d) * .55, e, w);
        if (w.chain) this.chain(e, b.d * .4, w.chain);
        b.d = (b.d - used) * Math.max(.35, keep) + (w.keep >= .8 && !e.d.big ? used * (keep - .55) : 0);
        if (b.d < this.hpNow * .12 || (e.d.big && !e.dead)) { b.dead = true; break scan; }
      }
      if (b.dead) continue;
      if (statueX !== null && st && st.slide <= .15 && Math.abs(b.x - statueX) < 1.25 && b.z < STATUE_Z + .6 && b.pz > STATUE_Z - 2.4) {
        this.hitStatue(st, b.d, b.x, b.crit); b.dead = true; continue;
      }
      for (const g of this.gates) if ((g.kind === 'charge' || g.kind === 'weapon') && !g.dead && b.z <= g.z && b.pz >= g.z - .4 && Math.abs(b.x - g.x) < 1.15) {
        g.hit = 1; b.dead = true; this.ev('hit', { x: b.x, z: g.z + .1, w: b.w });
        if (g.kind === 'charge') { g.acc += b.d; const up = Math.floor(g.acc / g.per); if (up > 0) { g.acc -= up * g.per; g.v = Math.min(g.top, g.v + up); } }
        else g.hp = Math.min(g.need, g.hp + b.d);
        break;
      }
    }
    this.bullets = this.bullets.filter(b => !b.dead);
  }
  splash(x, z, r, dmg, skip, w) {
    this.ev('pop', { x, z, r, w: w.id });
    for (let k = this.bucket(z + r), hi = this.bucket(z - r); k <= hi; k++) for (const o of this.buckets[k])
      if (!o.dead && o !== skip && !o.hidden && Math.hypot(o.x - x, o.z - z) < r + o.r) this.hurt(o, dmg);
  }
  chain(from, dmg, n) {
    let cur = from; const used = [from];
    for (let i = 0; i < n; i++) {
      let best = null, bd = 2.4;
      for (let k = this.bucket(cur.z + 2), hi = this.bucket(cur.z - 2); k <= hi; k++) for (const o of this.buckets[k]) {
        if (o.dead || o.hidden || used.includes(o)) continue;
        const d = Math.hypot(o.x - cur.x, o.z - cur.z); if (d < bd) { bd = d; best = o; }
      }
      if (!best) return;
      this.ev('arc', { x: cur.x, z: cur.z, x2: best.x, z2: best.z }); this.hurt(best, dmg); used.push(best); cur = best;
    }
  }
  hitStatue(st, dmg, x, crit) {
    st.hp -= dmg * this.run.chisel; st.hit = 1; this.ev('statueHit', { x, crit });
    if (st.hp > 0) return;
    this.count.statues++; this.skillCharge = Math.min(1, this.skillCharge + .1);
    this.si++;
    const nx = this.statues[this.si]; if (nx) nx.slide = 1;
    if (st.kind === 'weapon') { if (WEAPONS[st.weapon].power > WEAPONS[this.sq.weapon].power) this.sq.weapon = st.weapon; this.ev('weapon', { w: st.weapon }); }
    else if (st.kind === 'men') { const n = this.gain(Math.round(10 + this.sq.n * .2)); this.ev('supply', { kind: 'men', n }); }
    else if (st.kind === 'nuke') { this.ev('supply', { kind: 'nuke' }); this.strike(3, 12); }
    else { this.fx.freeze = Math.max(this.fx.freeze, 5); this.ev('supply', { kind: 'freeze' }); }
  }

  // ---- hero skills ----
  get skillReady() { return this.skillCharge >= 1; }
  // Skills keep pace with the horde in the campaign. In endless they depend on the squad's own firepower.
  power(k) { const own = this.baseDamage() * this.sq.n * .55; return this.endless ? own + Math.min(this.level.hp, 12) * k : Math.max(this.hpNow * k, own); }
  strike(rows, dmgMul) {
    const d = dmgMul ? this.power(dmgMul) : 0; let front = this.frontZ();
    for (let i = 0; i < rows * 2; i++) this.shots.push({ t: .25 + i * .13, x: (i % 2 ? 1 : -1) * (.5 + this.rand() * .9), z: Math.min(-3, front - i * 1.25), r: 2, d });
  }
  frontZ() { let z = FAR; for (const e of this.enemies) if (!e.dead && e.z > z) z = e.z; return z; }
  useSkill() {
    if (!this.skillReady || this.state !== 'play') return false;
    const h = HEROES[this.stats.hero], m = heroSkillMul(this.stats.heroLv);
    this.skillCharge = 0; this.count.skills++; this.ev('skill', { hero: this.stats.hero });
    const D = this.power(9) * m; this.streak = this.streak || 0;
    if (h.id === 'sarge') { this.strike(5, 0); for (const s of this.shots) if (!s.d) s.d = D; }
    else if (h.id === 'nika') { this.fx.freeze = 4.5 * (.8 + .2 * m); for (const e of this.enemies) if (!e.dead && e.z > -34) this.hurt(e, D * .16); }
    else if (h.id === 'patch') { const n = this.gain(Math.round((8 + this.sq.n * .28) * (.7 + .3 * m))); this.ev('supply', { kind: 'men', n }); }
    else if (h.id === 'ember') { this.fx.wall = 5.5; this.wallZ = Math.min(-5, this.frontZ() - 1.5); this.wallD = D * .9; }
    else if (h.id === 'volt') { const list = this.enemies.filter(e => !e.dead && !e.hidden && e.z > -36).sort((a, b) => b.z - a.z).slice(0, Math.round(34 + 8 * m)); let p = { x: this.sq.x, z: -1 }; for (const e of list) { this.ev('arc', { x: p.x, z: p.z, x2: e.x, z2: e.z }); this.hurt(e, D * .8); p = e; } }
    else if (h.id === 'titan') this.fx.dome = 5 * (.8 + .2 * m);
    else if (h.id === 'shade') this.fx.over = 4.5 * (.8 + .2 * m);
    else if (h.id === 'nova') { this.fx.hole = 3.2; this.holeZ = Math.min(-7, this.frontZ() - 4); this.holeX = this.level.layout === 'pincer' ? LANE.left : 0; this.holeD = D; }
    return true;
  }

  // ---- main step ----
  step(dt) {
    if (this.state !== 'play') { this.t += dt; return; }
    this.t += dt; this.rallyT = Math.max(0, this.rallyT - dt); this.pain = Math.max(0, (this.pain || 0) - dt * Math.max(1, this.sq.n * .08));
    const lv = this.level, sq = this.sq;
    for (const k in this.fx) this.fx[k] = Math.max(0, this.fx[k] - dt);
    this.skillCharge = Math.min(1, this.skillCharge + dt / HEROES[this.stats.hero].cd * .55 * this.run.skill);
    const dx = Math.max(-4.15, Math.min(4.15, sq.tx)) - sq.x; sq.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * (4 + Math.abs(dx) * 14)); sq.r = squadRadius(sq.n);

    // horde advance; hurry when nothing is close enough to fight
    const frozen = this.fx.freeze > 0; let front = FAR;
    for (const e of this.enemies) if (!e.dead && e.z > front) front = e.z;
    const hurry = front < -26 ? 5 : front < -20 ? 2 : 1;
    const v = lv.march * this.run.slow * (frozen ? 0 : 1) * hurry;
    this.march += v * dt;
    while (this.qi < lv.queue.length && this.front + lv.queue[this.qi].z + this.march > FAR) {
      const q = lv.queue[this.qi]; if ((q.w || 0) > this.wv) { this.wv = q.w; this.mul = Math.pow(lv.grow || 1, q.w); this.ev('wave', { n: q.w + 1, of: lv.waves }); }
      if (!this.spawnAt(q.type, q.x, this.front + q.z + this.march)) break; this.qi++;
    }

    // Breakaways: front-rank grunts sprint ahead of the horde.
    if (front > -19 && !frozen && lv.L > 1) {
      this.breakT = (this.breakT || 1.5) - dt;
      if (this.breakT <= 0) {
        this.breakT = Math.max(.35, 1.7 - Math.min(lv.L, 60) * .02) * (.6 + this.rand() * .8);
        const c = this.enemies.filter(e => !e.dead && e.type === 'grunt' && !e.loose && !e.rush && e.z > front - 1.6); if (c.length) c[Math.floor(this.rand() * c.length)].rush = true;
      }
    }

    for (const b of this.buckets) b.length = 0;
    for (const e of this.enemies) this.moveEnemy(e, v, dt, frozen);
    for (const e of this.enemies) if (!e.dead) { const b = this.bucket(e.z); this.buckets[b].push(e); if (e.d.big) { this.buckets[Math.max(0, b - 1)].push(e); this.buckets[Math.min(ROWS - 1, b + 1)].push(e); } }

    this.fire(dt); this.gadgets(dt); this.moveBullets(dt); this.moveGates(dt); this.effects(dt);
    const st = this.statues[this.si]; if (st) { st.slide = Math.max(0, st.slide - dt * 1.6); st.hit = Math.max(0, (st.hit || 0) - dt * 8); }
    this.enemies = this.enemies.filter(e => !e.dead);

    if (this.state === 'play' && this.qi >= lv.queue.length && !this.enemies.some(e => !e.raid)) {
      this.empty += dt; if (this.empty > .5) { for (const e of this.enemies) this.kill(e); this.state = this.endless ? 'wave' : 'won'; this.ev(this.state); }
    }
  }
  moveEnemy(e, v, dt, frozen) {
    if (e.dead) return;
    e.flash = Math.max(0, e.flash - dt * 7); e.slow = Math.max(0, e.slow - dt); e.guard = Math.max(0, e.guard - dt);
    if (e.fuse) { e.fuse -= dt; if (e.fuse <= 0) { this.kill(e); return; } }
    if (e.shove > 0) { e.shove -= dt; e.z -= 11 * dt; if (e.z < EDGE - .5 && !e.raid) e.loose = false; return; }
    const sq = this.sq, mult = frozen ? 0 : e.slow > 0 ? (e.d.big ? .75 : .5) : 1;
    if (e.type === 'ghost') e.hidden = Math.sin(this.t * 1.7 + e.ph) > .45 && e.z < -5;
    const sp = v * e.d.speed * mult;
    if (e.type === 'thief') { // golden runner: teases the squad, then bolts
      e.t += dt * mult; const back = e.t > 9; e.x = e.hx + Math.sin(this.t * 2.6 + e.ph) * (this.level.layout === 'pincer' ? .8 : 1.7); e.z += (back ? -7 : e.z < -15 ? 6 : .25) * dt * mult; e.back = back; if (back && e.z < FAR + 8) { e.dead = true; this.ev('thiefGone'); } return;
    }
    if (this.fx.hole > 0 && !e.d.big && e.z > this.holeZ - 11 && e.z < this.holeZ + 9) {
      const hx = this.holeX - e.x, hz = this.holeZ - e.z, d = Math.hypot(hx, hz) + .1; e.x += hx / d * 7 * dt; e.z += hz / d * 7 * dt;
      if (d < 1.1) this.hurt(e, this.holeD * dt * 3); return;
    }
    if (e.type === 'boss' || e.type === 'giant') { this.moveBig(e, sp, dt, mult); return; }
    if (e.type === 'slinger' && e.z > -21 && e.z < -4 && mult) {
      e.cd -= dt; if (e.cd <= 0) { e.cd = 4.2 + this.rand() * 2.5; e.atk = 1; this.shots.push({ foe: true, x: e.x, z: e.z, sx: e.x, sz: e.z, tx: sq.x, t: 1.15, T: 1.15 }); }
    }
    e.atk = Math.max(0, e.atk - dt * 2);
    if (e.z < EDGE && !e.loose) { e.z += (e.rush ? 4.2 * mult : sp) * dt; if (e.type === 'runner') e.x += (e.hx * .6 + Math.sin(this.t * 3 + e.ph) * .5 - e.x) * dt; return; }
    if (e.z >= EDGE) e.loose = true;
    if (e.z < EDGE) { e.z += lv_speed(this) * 1.6 * mult * dt; return; }           // raiders on the gate ramp
    const dx = sq.x - e.x, dz = -e.z, d = Math.hypot(dx, dz) || .01;
    const s = (2.1 + .35 * Math.sin(e.ph)) * Math.min(1.4, e.rush ? 1.6 : e.d.speed) * mult * (.8 + .2 * this.level.march) * this.run.slow;
    e.x += dx / d * s * dt; e.z += dz / d * s * dt;
    if (d < sq.r + e.r * .8) {
      if (e.type === 'brute') { e.cd -= dt; e.z -= dz / d * s * dt; if (e.cd < 1.4) { e.cd = 2; e.atk = 1; this.lose(e.d.kills, e.x, e.z, 'smash'); } }
      else { this.lose(e.d.kills * (this.level.bite || (this.level.bites && this.level.bites[this.wv]) || 1), e.x, e.z, e.type); if (e.type === 'bomber') this.kill(e); else this.kill(e, true); if (e.type === 'bomber') this.levelKills--; }
    }
  }
  moveBig(e, sp, dt, mult) {
    const sq = this.sq, boss = e.type === 'boss';
    const hold = boss ? -9 : EDGE;
    if (e.z < hold) e.z += Math.max(sp, boss && this.qi >= this.level.queue.length && e.z < -22 ? 3 : 0) * dt * (mult ? 1 : 0);
    else {
      const dx = sq.x - e.x, dz = -.2 - e.z, d = Math.hypot(dx, dz) || .01;
      if (d > sq.r + e.r * .75) { const s = (boss ? .42 : 1) * mult; e.x += dx / d * s * dt * 1.3; e.z += dz / d * s * dt; }
      else { e.cd -= dt * mult; if (e.cd <= 0) { e.cd = boss ? .8 : 1.1; e.atk = 1; this.lose(Math.max(e.d.kills, Math.round(sq.n * .08)), e.x, e.z, 'smash'); this.ev('smash', { x: e.x, z: e.z + 1 }); } }
    }
    e.atk = Math.max(0, e.atk - dt * 1.6);
    if (!boss || e.z < -24 || !mult) return;
    e.ai -= dt; if (e.ai > 0) return;
    const list = this.level.bossAttacks, a = list[(e.step = (e.step || 0) + 1) % list.length], rage = e.hp < e.max * .4;
    e.ai = (rage ? 2.6 : 3.8); e.atk = 1;
    const mark = (x, r, T) => this.tele.push({ x, r, t: T, T });
    if (a === 'slam') { mark(sq.x, 1.7, 1.25); if (rage) mark(sq.x + (sq.x > 0 ? -3 : 3), 1.5, 1.6); }
    else if (a === 'barrage') { const safe = Math.floor(this.rand() * 4); for (let i = 0; i < 4; i++) if (i !== safe) mark(-3.6 + i * 2.4, 1.15, 1.45 + i * .05); }
    else if (a === 'sweep') { const s = sq.x > 0 ? 1 : -1; mark(s * 1.2, 1.25, 1.5); mark(s * 3.4, 1.35, 1.5); }
    else if (a === 'summon') { for (let i = 0; i < 9 + Math.min(12, this.level.L / 6); i++) { const o = this.spawnAt('runner', e.x + (this.rand() - .5) * 3.4, e.z - .5 - this.rand() * 2); if (o) o.loose = false; } this.ev('summon', { e }); }
    else if (a === 'barrier') { e.guard = 2.6; this.ev('barrier', { e }); }
    this.ev('bossAttack', { a, e });
  }
  moveGates(dt) {
    const sp = lv_speed(this), sq = this.sq;
    this.gateD += sp * dt; if (this.gateD >= this.gateNext) { this.gateD = 0; this.addGates(FAR); }
    for (const g of this.gates) {
      const pz = g.z; g.z += sp * dt; g.hit = Math.max(0, g.hit - dt * 8);
      if (pz < 0 && g.z >= 0 && !g.used && Math.abs(sq.x - g.x) < 1.35) { g.used = true; this.takeGate(g); }
      if (g.z > 5) g.dead = true;
    }
    this.gates = this.gates.filter(g => !g.dead);
  }
  takeGate(g) {
    const bonus = this.run.gate + this.stats.gate; let n = 0;
    if (g.kind === 'add') n = this.gain(g.v + bonus);
    else if (g.kind === 'mul') n = this.gain(Math.max(2, Math.round(this.sq.n * (g.v - 1))));
    else if (g.kind === 'charge') { if (g.v >= 0) n = this.gain(g.v + (g.v > 0 ? bonus : 0)); else { n = -Math.min(-g.v, this.sq.n - 1); this.sq.n += n; } }
    else if (g.kind === 'rate') this.run.rate += g.v / 100;
    else if (g.kind === 'dmg') this.run.dmg += g.v / 100;
    else if (g.kind === 'coin') this.coins += g.v * this.stats.loot;
    else if (g.kind === 'weapon') { if (g.hp < g.need) { this.ev('gateFail', { g }); return; } const w = this.nextWeapon(); if (w !== undefined) { this.sq.weapon = w; this.count.statues++; this.ev('weapon', { w }); } }
    this.count.gates++; this.ev('gate', { g, n });
  }
  effects(dt) {
    const sq = this.sq;
    for (const s of this.shots) {
      s.t -= dt;
      if (s.foe) { const k = 1 - s.t / s.T; s.x = s.sx + (s.tx - s.sx) * k; s.z = s.sz * (1 - k); s.y = 1 + Math.sin(k * Math.PI) * 3; if (s.t <= 0) { this.ev('splat', { x: s.tx, z: 0 }); if (Math.abs(sq.x - s.tx) < sq.r * .8 + .25) this.lose(1, s.tx, 0, 'sling'); } }
      else if (s.t <= 0) this.blast(s.x, s.z, s.r, s.d, true);
    }
    this.shots = this.shots.filter(s => s.t > 0);
    if (this.fx.wall > 0) for (const e of this.enemies) if (!e.dead && Math.abs(e.z - this.wallZ) < .9 + e.r) this.hurt(e, this.wallD * dt * 1.6);
    for (const m of this.tele) { m.t -= dt; if (m.t <= 0) { this.ev('slam', { x: m.x, z: 0, r: m.r }); if (Math.abs(sq.x - m.x) < m.r + sq.r * .3) this.lose(Math.max(3, Math.ceil(sq.n * .2)), m.x, 0, 'slam'); } }
    this.tele = this.tele.filter(m => m.t > 0);
  }

  // ---- gadgets ---- Automatic helpers from rank-up picks. Their strength follows the squad's own firepower.
  gadgets(dt) {
    const P = this.perks, sq = this.sq; if (sq.n < 1) return; const dps = this.baseDamage() * sq.n * this.stats.rate * this.run.rate, t = this.gt, every = (k, s) => { t[k] = (t[k] === undefined ? s * .4 : t[k]) - dt; if (t[k] > 0) return false; t[k] += s; return true; }, up = k => (P[k] >= 5 ? 1.8 : 1);
    const near = (n, lim) => this.enemies.filter(e => !e.dead && !e.hidden && e.z > lim).sort((a, b) => b.z - a.z).slice(0, n);
    if (P.drone && every('drone', .5)) { const l = near(24, -26); for (let i = 0; i < P.drone && l.length; i++) { const e = l[Math.floor(this.rand() * Math.min(l.length, 6 + i * 3))]; this.ev('drone', { i, x: e.x, z: e.z }); this.hurt(e, dps * .055 * up('drone')); } }
    if (P.mortar && every('mortar', 3)) { const l = near(120, -28); for (let i = 0; i < P.mortar && l.length; i++) { const e = l[Math.floor(this.rand() * l.length)]; this.shots.push({ t: .7 + i * .14, x: e.x, z: e.z + .6, r: 1.35 * (P.mortar >= 5 ? 1.4 : 1), d: dps * .3 * up('mortar'), shell: true }); } }
    if (P.storm && every('storm', P.storm >= 5 ? 1.5 : 2.6)) for (const e of near(2 + 2 * P.storm, -24)) { this.ev('bolt', { x: e.x, z: e.z }); this.hurt(e, dps * .16); }
    if (P.mine && every('mine', 3.6 - P.mine * .4) && this.mines.length < 3 + P.mine) this.mines.push({ x: (this.rand() - .5) * 3.6 + (this.level.layout === 'pincer' ? (this.rand() < .5 ? LANE.left : LANE.right) * .7 : 0), z: -4 - this.rand() * 4.5, t: 0 });
    for (const m of this.mines) { m.t += dt; if (m.t > .5 && this.enemies.some(e => !e.dead && Math.abs(e.z - m.z) < .7 + e.r && Math.abs(e.x - m.x) < .7 + e.r)) { m.dead = true; this.blast(m.x, m.z, 1.4 * (P.mine >= 5 ? 1.5 : 1), dps * .4 * up('mine'), true); } } this.mines = this.mines.filter(m => !m.dead);
    if (P.saw) { this.spin += dt * 3.4; const R = sq.r + 1, d = dps * .55 * up('saw') * dt; for (let i = 0; i < P.saw; i++) { const a = this.spin + i * 6.283 / P.saw, x = sq.x + Math.cos(a) * R, z = Math.sin(a) * R; for (let k = this.bucket(z + 1), hi = this.bucket(z - 1); k <= hi; k++) for (const e of this.buckets[k]) if (!e.dead && Math.hypot(e.x - x, e.z - z) < .5 + e.r) this.hurt(e, d + (e.d.big ? 0 : this.hpNow * dt * 3)); } }
    if (P.frost && every('frost', 5)) { this.ev('nova'); for (const e of this.enemies) if (!e.dead && e.z > -13) { e.slow = Math.max(e.slow, 1.2 + P.frost * .4); this.hurt(e, dps * .05 * P.frost * up('frost')); } }
    if (P.medic && every('medic', 5 - P.medic * .5)) { const n = this.gain((P.medic >= 5 ? 2 : 1) * Math.max(1, Math.round(sq.n * .015))); if (n) this.ev('medic', { n }); }
  }
  // Three different picks. Early ranks always offer a gadget, and no more than four gadgets fit one battle.
  choices() {
    const P = this.perks, own = PERKS.filter(p => p.g && P[p.id]).length, ok = PERKS.filter(p => (P[p.id] || 0) < 5 && !(p.g && !P[p.id] && own >= 4) && !(this.level.L < 3 && (p.id === 'skill' || p.id === 'giant')));
    const out = [], take = l => { const q = l.filter(p => !out.includes(p)); if (!q.length) return; let w = 0; for (const p of q) w += P[p.id] ? 1.7 : 1; let v = Math.random() * w; for (const p of q) if ((v -= P[p.id] ? 1.7 : 1) <= 0) { out.push(p); return; } out.push(q[q.length - 1]); };
    take(own < 4 ? ok.filter(p => p.g) : ok); take(ok.filter(p => !p.g)); take(ok); return out.sort(() => Math.random() - .5).map(p => ({ id: p.id, epic: Math.random() < .12 && (P[p.id] || 0) < 4 }));
  }
  perk(id, epic) {
    for (let i = 0; i < (epic ? 2 : 1); i++) {
      const l = this.perks[id] = (this.perks[id] || 0) + 1, r = this.run, k = l === 5 ? 2 : 1;
      if (id === 'dmg') r.dmg += .25 * k; else if (id === 'rate') r.rate += .18 * k; else if (id === 'men') this.gain(Math.round(this.sq.n * .18 * k) + 4);
      else if (id === 'crit') r.crit += .1 * k; else if (id === 'gate') r.gate += k; else if (id === 'armor') r.armor += .1 * k; else if (id === 'pierce') r.keep += .14 * k;
      else if (id === 'boom') r.boom += .07 * k; else if (id === 'skill') r.skill += .3 * k; else if (id === 'chisel') r.chisel += .5 * k; else if (id === 'giant') r.giant += .4 * k;
    }
    if (this.pending) this.pending--;
  }
  nextWave() {
    this.wave++; const lv = endlessLevel(this.wave, this.stats.seed || 1);
    this.mines.length = 0; this.enemies.length = 0; this.bullets.length = 0; this.tele.length = 0; this.shots.length = 0; this.state = 'play'; this.load(lv);
    // skip ladder statues that are no better than the weapon in hand
    this.statues = this.statues.filter(s => s.kind !== 'weapon' || WEAPONS[s.weapon].power > WEAPONS[this.sq.weapon].power); if (this.statues[0]) this.statues[0].slide = 1;
  }
}
const lv_speed = s => 2.75 * (s.fx.freeze > 0 ? .8 : 1);

export function endlessLevel(w, seed) {
  const lv = makeLevel(2 + w * 3, { seed: seed * 101 + w, world: Math.floor((w - 1) / 3) % 8, boss: w % 5 === 0, waves: 1, count: Math.min(620, 110 + w * 16), layout: ['classic', 'mirror', 'ambush', 'twin', 'classic', 'pincer'][(w - 1) % 6] });
  const base = lv.hp;
  lv.hp = Math.pow(1.6, Math.min(w, 12) - 1) * Math.pow(1.42, Math.max(0, w - 12)); lv.gateValue = 2; lv.bite = 1 + Math.floor(w / 6); lv.march += w * .012; lv.wave = w;
  const f = lv.hp / base; for (const s of lv.statues) s.hp = Math.max(5, Math.round(s.hp * f));
  return lv;
}
