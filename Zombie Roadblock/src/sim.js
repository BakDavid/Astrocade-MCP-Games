// Pure game rules. No DOM and no rendering, so the same code runs in play and in the headless balance bot.
import { LANE, WEAPONS, ENEMIES, PERKS, rng, weaponMul, huntLevel, heroPassive, heroSkillMul, HEROES, makeLevel } from './data.js';

export const EDGE = -8.5;       // where the roads meet the plaza
export const WALL_Z = -6.9;     // the spiked barricade
export const FAR = -60;         // spawn horizon
export const STATUE_Z = -9.6;
const MAX_ENEMIES = 620, SQUAD_CAP = 300, ROW = .7, ROWS = 100, CROWD = 100, CROWD_K = .65, HEAT = 4;

export const squadRadius = n => Math.min(1.75, .24 + .235 * Math.sqrt(Math.min(n, 60)));

export class Sim {
  constructor(level, stats, opts = {}) {
    this.level = level; this.stats = stats; this.endless = !!opts.endless; this.wave = 1;
    this.rand = rng((opts.seed || level.L) * 131 + 7);
    this.events = [];
    this.t = 0; this.state = 'play'; this.kills = 0; this.coins = 0;
    this.count = { cured: 0, gates: 0, statues: 0, giants: 0, skills: 0, peak: stats.men, lost: 0 }; this.streak = 0; this.revived = false; this.ranks = 0; this.pending = 0; this.mines = []; this.gt = {}; this.spin = 0;
    this.sq = { x: 0, tx: 0, n: stats.men, weapon: 0, r: squadRadius(stats.men) };
    this.run = { dmg: 1, rate: 1, crit: 0, gate: 0, armor: 0, keep: 0, boom: 0, skill: 1, chisel: 1, slow: 1, giant: 1, cure: 0 };
    this.bar = { n: stats.wall || 0, max: stats.wall || 0 }; this.pools = []; this.rolls = []; this.trucks = []; this.moonOn = false; this.hunt = opts.hunt; this.champ = null;
    this.perks = {};
    this.fireT = 0; this.bullets = []; this.shots = []; this.tele = [];
    this.skillCharge = .35; this.fx = { freeze: 0, dome: 0, over: 0, wall: 0, hole: 0 };
    this.uid = 1; this.rallyT = 0; this.pain = 0;
    this.buckets = Array.from({ length: ROWS }, () => []);
    this.enemies = [];
    this.load(level);
  }

  load(level) {
    this.level = level; this.qi = 0; this.march = 0; this.levelKills = 0; this.wv = 0; this.mul = 1; this.heat = 1; this.tally = { t: 0, z: 0, lost: this.count.lost };
    this.front = -17; this.gates = []; this.gateT = 0; this.gateN = 0; this.gr = rng(level.gateSeed);
    this.statues = level.statues.map((s, i) => ({ ...s, max: s.hp, slide: i ? 1 : 0 })); this.si = 0;
    this.gateD = 0; this.saved = null; this.boss = this.champ = null; this.empty = 0; this.moonOn = false; this.pools.length = this.rolls.length = 0; this.mend(.3);
    // pre-roll the gate lane so there is something to grab at once
    for (let z = -6; z > FAR; z -= 3.5) this.addGates(z);
    this.gateNext = 3.5;
  }

  mend(k) { const b = this.bar; if (!b.max || b.n >= b.max) return; b.n = Math.min(b.max, b.n + Math.ceil(b.max * k)); this.ev('mend', {}); }
  ev(type, a) { a = a || {}; a.type = type; this.events.push(a); }

  addGates(z) {
    const lv = this.level, g = this.gr, had = this.gates.length; this.gateN++;
    for (const side of ['left', 'mid', 'right']) {
      const kind = lv.lanes[side]; if (kind === 'horde' || kind === 'statue') continue;
      const x = LANE[side], n = this.gateN, v = lv.gateValue;
      const base = { id: this.uid++, x, z, hit: 0 };
      if (kind === 'charge') {
        // Shoot these to turn them from a loss into a gain. Some carry the next weapon. Each one shields whatever is behind it,
        // so they stand two rows apart and a weapon gate gets a clear stretch in front.
        if (n % 2) continue; const c = n / 2 % 5, wg = this.weaponsLeft() > 0;
        if (c === 3 && wg) this.gates.push({ ...base, kind: 'weapon', hp: 0, need: Math.round(22 * lv.gun * Math.pow(2.6, this.gatesWeaponTier())) });
        else if (c !== 2 || !wg) this.gates.push({ ...base, kind: 'charge', v: -Math.round(4 + v * 2 * g()), top: v * 6, acc: 0, per: .8 * lv.hp });
      } else if (kind === 'raid' && n % 3 === 0) {
        if (n > 2) { const e = this.spawnAt(n % 6 === 0 && lv.L > 14 ? 'shield' : 'runner', x + (g() - .5) * 1.4, z, true); if (e) e.raid = true; }
      } else {
        const roll = g();
        if (lv.layout === 'pincer' && n % 9 === 5 && this.weaponsLeft() > 0) this.gates.push({ ...base, kind: 'weapon', hp: 0, need: Math.round(22 * lv.gun * Math.pow(2.6, this.gatesWeaponTier())) });
        else if (lv.L > 5 && n % 13 === 9) this.gates.push({ ...base, kind: 'mul', v: 1.2 });
        else if (lv.L > 2 && roll < .07) this.gates.push({ ...base, kind: 'rate', v: 10 });
        else if (lv.L > 2 && roll < .14) this.gates.push({ ...base, kind: 'dmg', v: 10 });
        else if (lv.L > 1 && roll < .24) this.gates.push({ ...base, kind: 'coin', v: Math.round(8 * lv.coin) });
        else this.gates.push({ ...base, kind: 'add', v: v + (roll > .93 ? v * 2 : 0) });
      }
    }
    if (this.saved) for (let i = had; i < this.gates.length; i++) if (this.gates[i].kind === 'weapon') { Object.assign(this.gates[i], this.saved); this.saved = null; break; }
  }
  gatesWeaponTier() { return this.level.ladder.filter(w => WEAPONS[w].power <= WEAPONS[this.sq.weapon].power).length + this.gates.filter(g => g.kind === 'weapon' && !g.used && !g.missed).length; }
  // A weapon gate that slips by hands its progress to the next one, which then costs what the missed one did.
  passWeapon(m) {
    m.missed = true; let need = m.need, hp = m.hp; for (const g of this.gates) if (g.kind === 'weapon' && !g.used && !g.missed) { const n = g.need; g.hp = Math.min(need, g.hp + hp); g.need = need; need = n; hp = 0; }
    this.saved = hp ? { need: m.need, hp } : null;
  }
  weaponsLeft() { return this.level.ladder.length - this.gatesWeaponTier(); }
  nextWeapon() { return this.level.ladder.find(w => WEAPONS[w].power > WEAPONS[this.sq.weapon].power); }

  spawnAt(type, x, z, loose) {
    if (this.enemies.length >= MAX_ENEMIES) return null;
    const d = ENEMIES[type];
    const big = type === 'boss' ? Math.max(.42, 1.0 - .012 * this.level.L) : type === 'giant' || type === 'champ' ? 1 + .025 * Math.min(this.level.L, 60) : 1;
    let hp = d.hp * this.level.hp * this.mul * (type === 'thief' ? 1 + .4 * this.wv : 1) * big * (type === 'giant' || type === 'champ' ? (this.level.L < 3 ? .5 : .75) * Math.pow(this.heat, -.6) : 1);
    if (this.sq.n > 160) hp *= 1 + (.6 + 1.1 * Math.min(1, Math.max(0, (this.level.L - 25) / 45))) * Math.min(1, (this.sq.n - 160) / 140) * Math.min(1, Math.max(0, (this.level.L - 10) / 15));
    if (type === 'roller') hp = Math.max(hp, this.baseDamage() * this.force * .8);
    const e = { id: this.uid++, type, d, x, z, hx: x, hp, max: hp, r: d.r, ph: this.rand() * 6.28, flash: 0, slow: 0, burn: 0,
      loose: !!loose, atk: 0, cd: 2 + this.rand() * 2, dead: false, hidden: false, guard: 0, vx: 0 };
    this.enemies.push(e);
    if (type === 'thief') { e.raid = true; e.t = 0; this.ev('thief', { e }); }
    if (type === 'champ') { this.champ = e; e.name = this.level.champName; this.ev('champ', { e }); }
    if (type === 'boss') { this.boss = e; e.name = this.level.bossName; e.ai = 0; e.wi = this.level.wi; this.ev('boss', { e }); }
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
    if (e.type === 'turned') { const n = this.gain(1 + (this.run.cure >= .5 ? 1 : 0)); this.count.cured++; this.ev('cured', { x: e.x, z: e.z, n: Math.max(1, n) }); return; }
    if (e.type === 'roller') { this.ev('rollerDown', { x: e.x, z: e.z }); return; }
    this.kills++; this.levelKills++; this.streak++;
    if (this.streak % 100 === 0) { const c = Math.round(this.streak / 100 * (4 + this.level.L * .5) * this.stats.loot); this.coins += c; this.ev('streak', { n: this.streak, c }); }
    if (!this.endless && this.ranks < this.level.picks && this.levelKills >= this.rankAt(this.ranks + 1)) { this.ranks++; this.pending++; this.ev('rank', { n: this.ranks }); }
    this.coins += e.d.coin * this.level.coin * .22 * this.stats.loot * (this.moonOn ? 2 : 1);
    this.skillCharge = Math.min(1, this.skillCharge + (e.d.big ? .12 : .0011) * this.run.skill);
    this.ev('die', { e });
    if (e.d.big) { this.count.giants++; if (e.type === 'champ') this.champ = null; this.ev('giantDown', { e }); }
    if (e.type === 'boss') { this.boss = null; this.tele.length = 0; for (const o of this.enemies) if (!o.dead && o.z > -40) this.kill(o); }
    if (e.type === 'bomber') this.blast(e.x, e.z, 1.7, 7 * this.hpNow, true);
    else if (this.run.boom && this.rand() < this.run.boom) this.blast(e.x, e.z, 1.2, Math.max(2.5 * this.hpNow, this.baseDamage() * this.force * .12), false);
    if (e.type === 'splitter') for (const s of [-.28, .28]) this.spawnAt('crawler', e.x + s, e.z - .1, e.loose);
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
    // Some of the bitten turn. Shoot them before they reach the crew and they come back.
    if (why !== 'acid' && x !== undefined) { let up = 0; for (const e of this.enemies) if (e.type === 'turned' && !e.dead) up++; for (let i = 0; i < Math.min(k, 4) && up < 9; i++) if (this.rand() < .34 + this.run.cure) { const e = this.spawnAt('turned', Math.max(-4.4, Math.min(4.4, this.sq.x + (this.rand() - .5) * 4.4)), -5.2 - this.rand() * 2.6, true); if (e) { e.rise = 1; e.past = true; e.raid = true; up++; } } }
    this.pain = (this.pain || 0) + k; if (this.pain >= Math.max(4, (this.sq.n + this.pain) * .28) && this.rallyT <= 0) this.rally();
  }
  // A squad that is being overrun pushes back once: near enemies fall and the front is thrown up the bridge.
  rally() {
    this.rallyT = 14; this.pain = 0; this.ev('rally', { x: this.sq.x });
    for (const e of this.enemies) { if (e.dead || e.z < -20 || e.type === 'turned') continue; if (!e.d.big && e.z > -7) this.hurt(e, this.hpNow * 4); if (!e.dead) { e.shove = e.d.big ? .25 : .55; } }
  }
  gain(n) { const a = this.sq.n; this.sq.n = Math.min(this.endless ? 250 : SQUAD_CAP, a + n); this.count.peak = Math.max(this.count.peak, this.sq.n); const got = this.sq.n - a; if (got < n && !this.endless) this.coins += (n - got) * .5 * this.stats.loot; return got; }

  // ---- firing ----
  // A crowd past a hundred gets in its own way: extra soldiers still add firepower, but at a lower rate.
  get force() { const n = this.sq.n; return n <= CROWD ? n : CROWD + (n - CROWD) * CROWD_K; }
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
      const shots = Math.max(1, Math.min(9, Math.round(Math.pow(n, .62) * (w.shots || 1)))), each = this.baseDamage() * this.force / w.rate / shots;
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
      if (statueX !== null && st && st.hp > 0 && st.slide <= .15 && Math.abs(b.x - statueX) < 1.25 && b.z < STATUE_Z + .6 && b.pz > STATUE_Z - 2.4) {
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
    else if (st.kind === 'rate') { this.run.rate += .12; this.ev('supply', { kind: 'rate', v: 12 }); }
    else if (st.kind === 'dmg') { this.run.dmg += .15; this.ev('supply', { kind: 'dmg', v: 15 }); }
    else if (st.kind === 'crit') { this.run.crit += .06; this.ev('supply', { kind: 'crit', v: 6 }); }
    else if (st.kind === 'charge') { this.skillCharge = 1; this.ev('supply', { kind: 'charge' }); }
    else if (st.kind === 'dome') { this.fx.dome = Math.max(this.fx.dome, 7); this.ev('supply', { kind: 'dome' }); }
    else if (st.kind === 'nuke') { this.ev('supply', { kind: 'nuke' }); this.strike(3, 12); }
    else { this.fx.freeze = Math.max(this.fx.freeze, 5); this.ev('supply', { kind: 'freeze' }); }
  }

  // ---- hero skills ----
  get skillReady() { return this.skillCharge >= 1; }
  // Skills keep pace with the horde in the campaign. In endless they depend on the squad's own firepower.
  power(k) { const own = this.baseDamage() * this.force * .55; return this.endless ? own + Math.min(this.level.hp, 12) * k : Math.max(this.hpNow * k, own); }
  strike(rows, dmgMul) {
    // Bombs are dealt out between the lanes that hold enemies, walking from each lane's front to its rear.
    const d = dmgMul ? this.power(dmgMul) : 0, lanes = this.fronts(); this.strikeX = lanes.map(f => f.x); if (!lanes.length) return;
    for (let i = 0; i < rows * 2; i++) { const f = lanes[i % lanes.length], k = Math.floor(i / lanes.length), l = f.list, m = l[Math.min(l.length - 1, Math.floor((k + this.rand() * .6) * lanes.length / (rows * 2) * Math.min(l.length, 46)))];
      this.shots.push({ t: .25 + i * .13, x: m.x + (this.rand() - .5) * .7, z: Math.min(-2.2, m.z + .4), r: 2, d }); }
  }
  // Every lane with enemies in range, nearest front first. Abilities aim through this, so they work in any layout.
  fronts(lim = -38) {
    const g = {}; for (const e of this.enemies) { if (e.dead || e.z < lim || e.type === 'thief') continue; const x = e.x < -2.3 ? LANE.left : e.x > 2.3 ? LANE.right : 0; (g[x] = g[x] || { x, z: -99, list: [] }).list.push(e); if (e.z > g[x].z) g[x].z = e.z; }
    const out = Object.values(g); for (const f of out) f.list.sort((a, b) => b.z - a.z); return out.sort((a, b) => b.z - a.z);
  }
  frontZ() { let z = FAR; for (const e of this.enemies) if (!e.dead && e.z > z) z = e.z; return z; }
  useSkill() {
    if (!this.skillReady || this.state !== 'play') return false;
    const h = HEROES[this.stats.hero], m = heroSkillMul(this.stats.heroLv), lanes = this.fronts();
    if (!lanes.length && !['ox', 'dash'].includes(h.id)) return false;   // nothing to hit yet: keep the charge
    this.skillCharge = 0; this.count.skills++;
    const D = this.power(9) * m; this.streak = this.streak || 0;
    if (h.id === 'rosa') this.trucks = lanes.map((f, i) => ({ x: f.x, z: 6 + i * 3, d: D * 1.25, seen: new Set() }));
    else if (h.id === 'scoops') { this.fx.freeze = 4.5 * (.8 + .2 * m); for (const e of this.enemies) if (!e.dead && e.z > -34) this.hurt(e, D * .16); }
    else if (h.id === 'doc') { const l = this.enemies.filter(e => !e.dead && !e.d.big && e.type !== 'thief' && e.type !== 'roller' && e.z > -30).sort((p, q) => q.z - p.z).slice(0, Math.round(10 + 5 * m)); this.cureSpots = l.slice(0, 14).map(e => [e.x, e.z]); for (const e of l) this.hurt(e, D); const n = this.gain(Math.round((7 + this.sq.n * .26) * (.7 + .3 * m))); this.ev('supply', { kind: 'men', n }); }
    else if (h.id === 'blaze') { this.fx.wall = 5.5; this.walls = lanes.map(f => ({ x: f.x, z: Math.max(-24, Math.min(-5, f.z - 1.5)) })); this.wallD = D * .9; }
    else if (h.id === 'sparks') { const list = this.enemies.filter(e => !e.dead && !e.hidden && e.z > -36).sort((a, b) => b.z - a.z).slice(0, Math.round(34 + 8 * m)); let p = { x: this.sq.x, z: -1 }; for (const e of list) { this.ev('arc', { x: p.x, z: p.z, x2: e.x, z2: e.z }); this.hurt(e, D * .8); p = e; } }
    else if (h.id === 'ox') this.fx.dome = 5 * (.8 + .2 * m);
    else if (h.id === 'dash') this.fx.over = 4.5 * (.8 + .2 * m);
    else if (h.id === 'nova') { this.fx.hole = 3.2; this.holes = lanes.map(f => ({ x: f.x, z: Math.max(-26, Math.min(-7, f.z - 4)) })); this.holeD = D; }
    this.ev('skill', { hero: this.stats.hero });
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
    for (const e of this.enemies) if (e.lead && e.z > -27) { this.ev('wave', { n: e.lead, of: lv.waves }); e.lead = 0; }
    if (front > -32) { this.tally.t += dt; this.tally.z += front * dt; }
    const hurry = front < -26 ? 5 : front < -20 ? 2 : 1;
    const v = lv.march * this.run.slow * (frozen ? 0 : 1) * hurry * (this.moonOn ? 1.18 : 1);
    this.march += v * dt;
    while (this.qi < lv.queue.length && this.front + lv.queue[this.qi].z + this.march > FAR) {
      const q = lv.queue[this.qi]; if ((q.w || 0) > this.wv) { this.wv = q.w; this.mend(.3); this.answer(); this.mul = Math.pow(lv.grow || 1, q.w) * this.heat; this.waveIn = true; }
      const e = this.spawnAt(q.type, q.x, this.front + q.z + this.march); if (!e) break; if (this.waveIn) { e.lead = q.w + 1; this.waveIn = false; } this.qi++;
    }

    if (lv.moon && !this.moonOn && this.wv >= lv.waves - 2) { this.moonOn = true; this.ev('moon'); }

    // Breakaways: front-rank grunts sprint ahead of the horde.
    if (front > -19 && !frozen && lv.L > 1) {
      this.breakT = (this.breakT || 1.5) - dt;
      if (this.breakT <= 0) {
        this.breakT = Math.max(.35, 1.7 - Math.min(lv.L, 60) * .02) * (.6 + this.rand() * .8) * (this.moonOn ? .6 : 1);
        const c = this.enemies.filter(e => !e.dead && e.type === 'grunt' && !e.loose && !e.rush && e.z > front - 1.6); if (c.length) c[Math.floor(this.rand() * c.length)].rush = true;
      }
    }

    for (const b of this.buckets) b.length = 0;
    for (const e of this.enemies) this.moveEnemy(e, v, dt, frozen);
    for (const e of this.enemies) if (!e.dead) { const b = this.bucket(e.z); this.buckets[b].push(e); if (e.d.big) { this.buckets[Math.max(0, b - 1)].push(e); this.buckets[Math.min(ROWS - 1, b + 1)].push(e); } }

    this.fire(dt); this.gadgets(dt); this.moveBullets(dt); this.moveGates(dt); this.effects(dt);
    const st = this.statues[this.si]; if (st) { st.slide = Math.max(0, st.slide - dt * 1.6); st.hit = Math.max(0, (st.hit || 0) - dt * 8); }
    for (const e of this.enemies) if (e.dead && e.lead) { this.ev('wave', { n: e.lead, of: lv.waves }); e.lead = 0; }
    this.enemies = this.enemies.filter(e => !e.dead);

    if (this.state === 'play' && this.qi >= lv.queue.length && !this.enemies.some(e => !e.raid)) {
      this.empty += dt; if (this.empty > .5) { for (const e of this.enemies) this.kill(e); this.state = this.endless ? 'wave' : 'won'; this.ev(this.state); }
    }
  }
  // The horde answers strength: a wave that never got close makes the next one tougher, and heavy losses ease it again.
  answer() {
    const T = this.tally, lost = (this.count.lost - T.lost) / Math.max(20, this.count.peak), calm = T.t ? Math.max(0, Math.min(1, (-10.5 - T.z / T.t) / 6)) * Math.max(0, 1 - lost / .3) : 0, top = 1 + HEAT * Math.max(0, Math.min(1, (this.level.L - 1) / 3));
    this.heat = lost > .45 ? Math.max(1, this.heat * .75) : Math.min(top, this.heat * (1 + calm)); this.tally = { t: 0, z: 0, lost: this.count.lost };
  }
  moveEnemy(e, v, dt, frozen) {
    if (e.dead) return;
    e.flash = Math.max(0, e.flash - dt * 7); e.slow = Math.max(0, e.slow - dt); e.guard = Math.max(0, e.guard - dt); if (e.haste > 0) e.haste -= dt;
    if (e.rise > 0) { e.rise -= dt; return; }
    if (e.type === 'roller') { const go = this.fx.freeze > 0 ? 0 : 1; e.z += 8.5 * dt * go; if (e.z > -this.sq.r - .3 && !e.hitS) { if (Math.abs(this.sq.x - e.x) < .55 + this.sq.r * .6) { e.hitS = true; this.lose(Math.max(2, Math.ceil(this.sq.n * .08)), e.x, e.z, 'smash'); this.kill(e, true); this.ev('rollerDown', { x: e.x, z: e.z, hit: true }); return; } } if (e.z > 5) e.dead = true; return; }
    // The barricade: spikes stop whatever crosses first and wear down with every body.
    if (e.z >= WALL_Z && !e.past) {
      e.past = true; const b = this.bar; if (b.n > 0 && !e.raid) { const c = e.d.big ? 8 : e.type === 'brute' ? 4 : e.type === 'shield' ? 2 : 1, some = Math.min(1, b.n / c); b.n = Math.max(0, b.n - c); this.ev('spike', { x: e.x, z: WALL_Z, n: b.n, big: e.d.big }); if (e.d.big) this.hurt(e, e.max * .05); else if (some >= 1) { this.kill(e); return; } else this.hurt(e, e.max * some * .8); if (e.dead) return; }
    }
    if (e.fuse) { e.fuse -= dt; if (e.fuse <= 0) { this.kill(e); return; } }
    if (e.shove > 0) { e.swing = null; e.shove -= dt; e.z -= 11 * dt; if (e.z < EDGE - .5 && !e.raid) e.loose = false; return; }
    const sq = this.sq, mult = frozen ? 0 : e.slow > 0 ? (e.d.big ? .75 : .5) : 1;
    if (e.type === 'digger') { const h = Math.sin(this.t * 1.15 + e.ph) > .1 && e.z < -8; if (h !== !!e.hidden) this.ev('dig', { x: e.x, z: e.z }); e.hidden = h; }
    const sp = v * e.d.speed * mult * (e.haste > 0 ? 1.8 : 1) * (e.hidden ? 1.5 : 1);
    if (e.type === 'screamer' && e.z > -30 && mult) { e.cd -= dt; if (e.cd <= 0) { e.cd = 5 + this.rand() * 2; e.atk = 1; this.ev('scream', { x: e.x, z: e.z }); for (const o of this.enemies) if (!o.dead && !o.d.big && Math.hypot(o.x - e.x, o.z - e.z) < 4) o.haste = 2.2; } }
    if (e.type === 'thief') { // golden runner: teases the squad, then bolts
      e.t += dt * mult; const back = e.t > 9; e.x = e.hx + Math.sin(this.t * 2.6 + e.ph) * (this.level.layout === 'pincer' ? .8 : 1.7); e.z += (back ? -7 : e.z < -15 ? 6 : .25) * dt * mult; e.back = back; if (back && e.z < FAR + 8) { e.dead = true; this.ev('thiefGone'); } return;
    }
    const H = this.fx.hole > 0 && this.holes.reduce((a, h) => Math.abs(h.x - e.x) < 2.8 && e.z > h.z - 11 && e.z < h.z + 9 && (!a || Math.abs(h.x - e.x) < Math.abs(a.x - e.x)) ? h : a, null);
    if (H && e.d.big) this.hurt(e, this.holeD * dt * 1.2);
    else if (H) {
      const hx = H.x - e.x, hz = H.z - e.z, d = Math.hypot(hx, hz) + .1; e.x += hx / d * 7 * dt; e.z += hz / d * 7 * dt;
      if (d < 1.1) this.hurt(e, this.holeD * dt * 3); return;
    }
    if (e.d.big) { this.moveBig(e, sp, dt, mult); return; }
    if (e.type === 'spitter' && e.z > -21 && e.z < -4 && mult) {
      e.cd -= dt; if (e.cd <= 0) { e.cd = 4.2 + this.rand() * 2.5; e.atk = 1; this.shots.push({ foe: true, x: e.x, z: e.z, sx: e.x, sz: e.z, tx: sq.x, t: 1.15, T: 1.15 }); }
    }
    e.atk = Math.max(0, e.atk - dt * 2);
    if (e.z < EDGE && !e.loose) { e.z += (e.rush ? 4.2 * mult : sp) * dt; if (e.type === 'runner') e.x += (e.hx * .6 + Math.sin(this.t * 3 + e.ph) * .5 - e.x) * dt; return; }
    if (e.z >= EDGE) e.loose = true;
    if (e.z < EDGE) { e.z += lv_speed(this) * 1.6 * mult * dt; return; }           // raiders on the gate ramp
    const dx = sq.x - e.x, dz = -e.z, d = Math.hypot(dx, dz) || .01;
    const s = (2.1 + .35 * Math.sin(e.ph)) * Math.min(1.4, e.rush ? 1.6 : e.d.speed) * mult * (.8 + .2 * this.level.march) * this.run.slow * (e.haste > 0 ? 1.4 : 1) * (this.moonOn ? 1.12 : 1);
    e.x += dx / d * s * dt; e.z += dz / d * s * dt;
    if (d < sq.r + e.r * .8) {
      if (e.type === 'brute') { e.cd -= dt; e.z -= dz / d * s * dt; if (!e.met) { e.met = true; e.cd = .3; } if (e.cd <= 0) { e.cd = 1.1; e.atk = 1; this.lose(e.d.kills, e.x, e.z, 'smash'); } }
      else { this.lose(e.type === 'turned' ? 1 : e.d.kills * (this.level.bite || (this.level.bites && this.level.bites[this.wv]) || 1), e.x, e.z, e.type); if (e.type === 'bomber') this.kill(e); else this.kill(e, true); if (e.type === 'bomber') this.levelKills--; }
    }
  }
  moveBig(e, sp, dt, mult) {
    if (e.type === 'boss') { this.moveBoss(e, sp, dt, mult); return; }
    // Club giants: once in view they break through their own line, run at the squad and hammer it until they fall.
    const sq = this.sq, dx = sq.x - e.x, dz = -.2 - e.z, d = Math.hypot(dx, dz) || .01; let w = e.swing;
    if (w) {
      if (!mult) return; w.t += dt;
      if (!w.done && w.t >= w.hit) {
        w.done = true; const ok = Math.abs(sq.x - w.x) < 1.25 + sq.r * .4;
        this.ev('giantHit', { e, x: w.x, z: Math.min(-.2, e.z + 1.6), hit: ok && this.fx.dome <= 0 }); if (ok) this.lose(Math.max(sq.n < 30 ? 2 : e.d.kills, Math.ceil(sq.n * (e.type === 'champ' ? .12 : .09))), sq.x, -sq.r * .4, 'smash');
      }
      if (w.t >= w.T) { e.swing = null; e.cd = .3; if (e.type === 'champ' && (e.combo = (e.combo || 0) + 1) % 3 === 0) { this.ev('summon', { e }); for (let i = 0; i < 6; i++) this.spawnAt('runner', e.x + (this.rand() - .5) * 4, Math.min(-9, e.z - 3) - this.rand() * 2); } } return;
    }
    if (!e.charge) { e.z += sp * dt; if (e.z > -21 && mult) { e.charge = true; this.ev('giantCharge', { e }); } return; }
    if (d > sq.r + e.r * .9 + .5) { const run = (e.z < EDGE ? 4.4 : 3.4) * mult * dt; e.z += (e.z < EDGE ? 1 : dz / d) * run; if (e.z >= EDGE) e.x += dx / d * run; return; }
    e.x += Math.max(-1, Math.min(1, dx)) * dt * mult; e.cd = Math.min(e.cd, .1) - dt * mult;
    if (e.cd <= 0) { e.swing = { t: 0, hit: .62, T: 1.05, x: sq.x }; this.tele.push({ x: sq.x, r: 2.1, t: .62, T: .62, ghost: true, by: e }); }
  }
  // Boss fights alternate between attacks from range and a charge into the squad, where it chops, cleaves and stomps before leaping back.
  moveBoss(e, sp, dt, mult) {
    const sq = this.sq, go = mult ? dt : 0, close = -(Math.min(sq.r, 2.7) * .75 + 1.5); let a = e.act;
    const pose = (k, T, o) => { e.act = { a: k, t: 0, T, x0: e.x, z0: e.z, ...o }; return e.act; }, run = this.level.layout === 'pincer' ? 4 : 2.6;
    if (a) {
      a.t += go; const ease = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
      if (a.a === 'charge') { if (a.t > .8 && a.z1 === undefined) { a.z1 = close; this.ev('bossDash', { e }); } if (a.z1 !== undefined) { const k = Math.min(1, (a.t - .8) / .38); e.x = a.x0 + (a.x1 - a.x0) * k; e.z = a.z0 + (a.z1 - a.z0) * k * k; } }
      else if (a.a === 'hop') { const k = ease((a.t - .2) / .6); e.z = a.z0 + (a.z1 - a.z0) * k; e.x = a.x0 * (1 - k * .7); }
      if (a.hit && !a.done && a.t >= a.hit) { a.done = true; this.bossHit(e, a); }
      if (a.t >= a.T) { if (a.a === 'hop') this.ev('bossLand', { e }); e.act = null; }
    }
    if (e.dead || !mult) return;
    if (!e.near && !(a && (a.a === 'charge' || a.a === 'hop'))) {
      if (e.z < -9.5) e.z += Math.max(sp, this.qi >= this.level.queue.length ? (e.z < -22 ? 3 : 1.7) : 0) * dt;
      else if (!e.act) e.x += Math.max(-1, Math.min(1, sq.x * .5 - e.x)) * dt * .9;
    }
    if (e.z < -24) return;
    if (!e.met) { e.met = true; e.ai = 2.1; e.far = 1; pose('roar', 1.7); this.ev('bossRoar', { e }); return; }
    // Three phases. Each change is a roar, a pack of zombies and something new: a third attack at two thirds, rage at one third.
    const stage = e.hp < e.max * .33 ? 2 : e.hp < e.max * .66 ? 1 : 0;
    if (stage > (e.stage || 0) && !(e.act && e.act.a === 'charge')) {
      e.stage = stage; e.rage = stage === 2; e.ai = 1.7; this.tele.length = 0; pose('roar', 1.6); e.fresh = stage === 1; this.ev('rage', { e, stage });
      for (let i = 0; i < 6 + stage * 3; i++) { const o = this.spawnAt(i % 3 ? 'runner' : 'crawler', e.x + (this.rand() - .5) * 3.4, e.z - .5 - this.rand() * 2); if (o) o.loose = false; } return;
    }
    if (e.near) { // toe to toe
      if (e.act) return;
      const dx = sq.x - e.x, dz = close - e.z; e.x += Math.sign(dx) * Math.min(Math.abs(dx), run * dt); e.z += Math.sign(dz) * Math.min(Math.abs(dz), 2 * dt);
      e.ai -= dt; if (e.ai > 0) return;
      if (e.near === 1) { e.near = 0; e.far = e.rage ? 1 : 2; e.ai = 1.5; pose('hop', .95, { z1: -9.5 }); this.ev('bossHop', { e }); return; }
      const k = ['chop', 'cleave', 'stomp'][(e.combo = (e.combo || 0) + 1) % 3], quick = e.rage ? .82 : 1; e.near--; e.ai = (e.rage ? .15 : .35);
      pose(k, { chop: 1.15, cleave: 1.1, stomp: 1.15 }[k] * quick, { hit: { chop: .68, cleave: .62, stomp: .66 }[k] * quick, x1: sq.x });
      if (k === 'chop') this.tele.push({ x: sq.x, r: 1.5, t: .68 * quick, T: .68 * quick, ghost: true });
      this.ev('bossSwing', { a: k, e }); return;
    }
    e.ai -= dt; if (e.ai > 0 || e.act) return;
    if (e.far <= 0 && e.z > -12) { // charge: marked on the ground, so a quick step aside avoids it
      e.near = e.rage ? 5 : 4; e.ai = .15; pose('charge', 1.45, { hit: 1.18, x1: sq.x }); this.tele.push({ x: sq.x, r: 1.7, t: 1.15, T: 1.15, ghost: true }); this.ev('bossAttack', { a: 'charge', e }); return;
    }
    const list = e.stage ? [...this.level.bossAttacks, this.level.bossExtra] : this.level.bossAttacks, k = e.fresh ? this.level.bossExtra : list[(e.step = (e.step || 0) + 1) % list.length], rage = e.rage; e.fresh = false; e.far--; e.ai = rage ? 2.3 : 3;
    pose(k, { slam: 1.45, barrage: 1.7, sweep: 1.7, summon: 1.4, barrier: 2.6, pool: 1.7, roll: 1.5 }[k]);
    const mark = (x, r, T) => this.tele.push({ x, r, t: T, T, a: k, bx: e.x, bz: e.z });
    if (k === 'slam') { mark(sq.x, 1.7, 1.25); if (rage) mark(sq.x + (sq.x > 0 ? -3 : 3), 1.5, 1.6); }
    else if (k === 'barrage') { const safe = Math.floor(this.rand() * 4); for (let i = 0; i < 4; i++) if (i !== safe) mark(-3.6 + i * 2.4, 1.15, 1.45 + i * .05); }
    else if (k === 'pool') { const spots = [-3.6, -1.8, 0, 1.8, 3.6].filter(x => Math.abs(x - sq.x) > 1.7).sort(() => this.rand() - .5); mark(sq.x, 1.2, 1.3); for (let i = 0; i < (rage ? 2 : 1); i++) mark(spots[i], 1.2, 1.4 + i * .1); }
    else if (k === 'roll') { const spots = [-3.6, -1.8, 0, 1.8, 3.6].sort(() => this.rand() - .5); spots[0] = Math.max(-3.8, Math.min(3.8, sq.x)); for (let i = 0; i < (rage ? 4 : 3); i++) this.rolls.push({ t: .75 + i * .42, x: i ? spots[i] : spots[0], z: e.z + 1.2 }); }
    else if (k === 'sweep') { const s = sq.x > 0 ? 1 : -1; mark(s * 1.2, 1.25, 1.5); mark(s * 3.4, 1.35, 1.5); }
    else if (k === 'summon') { for (let i = 0; i < 9 + Math.min(12, this.level.L / 6); i++) { const o = this.spawnAt('runner', e.x + (this.rand() - .5) * 3.4, e.z - .5 - this.rand() * 2); if (o) o.loose = false; } this.ev('summon', { e }); }
    else if (k === 'barrier') { e.guard = 2.6; this.ev('barrier', { e }); }
    this.ev('bossAttack', { a: k, e });
  }
  bossHit(e, a) {
    const sq = this.sq, dx = Math.abs(sq.x - (a.x1 === undefined ? e.x : a.x1)), side = Math.abs(sq.x - e.x), ok = a.a === 'chop' ? dx < 1.3 + sq.r * .45 : a.a === 'charge' ? dx < 1.4 + sq.r * .4 : side < 2.4 + sq.r * .6;
    const x = a.a === 'chop' || a.a === 'charge' ? a.x1 : e.x; this.ev('bossSmash', { a: a.a, x, z: Math.min(.2, e.z + 2), hit: ok && this.fx.dome <= 0, e });
    if (ok) this.lose(Math.max(3, Math.ceil(sq.n * { chop: .11, cleave: .08, stomp: .07, charge: .12 }[a.a])), sq.x, -sq.r * .4, 'boss');
  }
  moveGates(dt) {
    const sp = lv_speed(this), sq = this.sq;
    this.gateD += sp * dt; if (this.gateD >= this.gateNext) { this.gateD = 0; this.addGates(FAR); }
    for (const g of this.gates) {
      const pz = g.z; g.z += sp * dt; g.hit = Math.max(0, g.hit - dt * 8);
      // Contact leans toward the player: gifts are caught by any part of the squad, slightly early or late.
      // A losing gate only counts when the middle of the squad walks straight through it.
      if (!g.used && (g.kind === 'charge' && g.v < 0 ? pz < 0 && g.z >= 0 && Math.abs(sq.x - g.x) < .85 : !g.missed && g.z >= -.9 - sq.r * .25 && g.z < 1.7 && !(g.kind === 'weapon' && g.hp < g.need * .8) && this.reaches(g))) { g.used = true; g.usedT = this.t; this.takeGate(g); }
      if (g.kind === 'charge' && g.v < 0 && g.z >= 0) g.missed = true;
      if (g.kind === 'weapon' && !g.used && !g.missed && g.z >= 1.7) this.passWeapon(g);
      if (g.z > 5) g.dead = true;
    }
    this.gates = this.gates.filter(g => !g.dead);
  }
  reaches(g) { return Math.abs(this.sq.x - g.x) < Math.min(2.7, 1.25 + this.sq.r * .75); }
  takeGate(g) {
    const bonus = this.run.gate + this.stats.gate; let n = 0;
    if (g.kind === 'add') n = this.gain(g.v + bonus);
    else if (g.kind === 'mul') n = this.gain(Math.max(2, Math.round(this.sq.n * (g.v - 1))));
    else if (g.kind === 'charge') { if (g.v >= 0) n = this.gain(g.v + (g.v > 0 ? bonus : 0)); else { n = -Math.min(-g.v, this.sq.n - 1); this.sq.n += n; } }
    else if (g.kind === 'rate') this.run.rate += g.v / 100;
    else if (g.kind === 'dmg') this.run.dmg += g.v / 100;
    else if (g.kind === 'coin') this.coins += g.v * this.stats.loot;
    else if (g.kind === 'weapon') { const w = this.nextWeapon(); if (w !== undefined) { this.sq.weapon = w; this.count.statues++; this.ev('weapon', { w }); } }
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
    if (this.fx.wall > 0) for (const e of this.enemies) if (!e.dead && this.walls.some(w => Math.abs(e.z - w.z) < .9 + e.r && Math.abs(e.x - w.x) < 2.4 + e.r)) this.hurt(e, this.wallD * dt * 1.6);
    for (const m of this.tele) { m.t -= dt; if (m.t <= 0 && m.a === 'pool') { this.pools.push({ x: m.x, r: m.r * 1.08, t: 4.6, T: 4.6, k: .2 }); this.ev('splat', { x: m.x, z: 0, big: true }); if (Math.abs(sq.x - m.x) < m.r + sq.r * .3) this.lose(Math.max(2, Math.ceil(sq.n * .1)), m.x, 0, 'acid'); } else if (m.t <= 0 && !m.ghost) { this.ev('slam', { x: m.x, z: 0, r: m.r }); if (Math.abs(sq.x - m.x) < m.r + sq.r * .3) this.lose(Math.max(3, Math.ceil(sq.n * .2)), m.x, 0, 'slam'); } }
    this.tele = this.tele.filter(m => m.t > 0);
    for (const p of this.pools) { p.t -= dt; if (Math.abs(sq.x - p.x) < p.r + sq.r * .22 && (p.k -= dt) <= 0) { p.k = .4; this.lose(Math.max(1, Math.ceil(sq.n * .03)), p.x, 0, 'acid'); } } this.pools = this.pools.filter(p => p.t > 0);
    for (const r of this.rolls) if ((r.t -= dt) <= 0) { const o = this.spawnAt('roller', r.x, r.z, true); if (o) { o.raid = true; o.past = true; } } this.rolls = this.rolls.filter(r => r.t > 0);
    for (const t of this.trucks) { t.z -= 25 * dt; for (const e of this.enemies) if (!e.dead && !t.seen.has(e.id) && e.type !== 'roller' && Math.abs(e.x - t.x) < 1.75 + e.r && Math.abs(e.z - t.z) < 1.7 + e.r) { t.seen.add(e.id); this.hurt(e, t.d); if (!e.dead && !e.d.big) e.shove = .35; } } this.trucks = this.trucks.filter(t => t.z > -46);
  }

  // ---- gadgets ---- Automatic helpers from rank-up picks. Their strength follows the squad's own firepower.
  gadgets(dt) {
    const P = this.perks, sq = this.sq; if (sq.n < 1) return; const dps = this.baseDamage() * this.force * this.stats.rate * this.run.rate, t = this.gt, every = (k, s) => { t[k] = (t[k] === undefined ? s * .4 : t[k]) - dt; if (t[k] > 0) return false; t[k] += s; return true; }, up = k => (P[k] >= 5 ? 1.8 : 1);
    const near = (n, lim) => this.enemies.filter(e => !e.dead && !e.hidden && e.z > lim).sort((a, b) => b.z - a.z).slice(0, n);
    // Roadblock turrets, bought with coins, cover both sides of the plaza.
    if (this.stats.turret && every('turret', .4)) { const n = this.stats.turret >= .155 ? 2 : 1, l = near(18, -25).filter(e => e.type !== 'roller'); for (let i = 0; i < n && l.length; i++) { const e = l[Math.floor(this.rand() * Math.min(l.length, 5))]; this.ev('turret', { i, x: e.x, z: e.z }); this.hurt(e, dps * this.stats.turret * .4 / n * 1.3 + this.hpNow * .25); } }
    if (P.drone && every('drone', .5)) { const l = near(24, -26); for (let i = 0; i < P.drone && l.length; i++) { const e = l[Math.floor(this.rand() * Math.min(l.length, 6 + i * 3))]; this.ev('drone', { i, x: e.x, z: e.z }); this.hurt(e, dps * .055 * up('drone')); } }
    if (P.mortar && every('mortar', 3)) { const l = near(120, -28); for (let i = 0; i < P.mortar && l.length; i++) { const e = l[Math.floor(this.rand() * l.length)]; this.shots.push({ t: .7 + i * .14, x: e.x, z: e.z + .6, r: 1.35 * (P.mortar >= 5 ? 1.4 : 1), d: dps * .3 * up('mortar'), shell: true }); } }
    if (P.storm && every('storm', P.storm >= 5 ? 1.5 : 2.6)) for (const e of near(2 + 2 * P.storm, -24)) { this.ev('bolt', { x: e.x, z: e.z }); this.hurt(e, dps * .16); }
    if (P.mine && every('mine', 3.6 - P.mine * .4) && this.mines.length < 3 + P.mine) this.mines.push({ x: (this.rand() - .5) * 2.8 + (f => (f.length ? f[Math.floor(this.rand() * f.length)].x * .8 : 0))(this.fronts()), z: -4 - this.rand() * 4.5, t: 0 });
    for (const m of this.mines) { m.t += dt; if (m.t > .5 && this.enemies.some(e => !e.dead && Math.abs(e.z - m.z) < .7 + e.r && Math.abs(e.x - m.x) < .7 + e.r)) { m.dead = true; this.blast(m.x, m.z, 1.4 * (P.mine >= 5 ? 1.5 : 1), dps * .4 * up('mine'), true); } } this.mines = this.mines.filter(m => !m.dead);
    if (P.saw) { this.spin += dt * 3.4; const R = sq.r + 1, d = dps * .55 * up('saw') * dt; for (let i = 0; i < P.saw; i++) { const a = this.spin + i * 6.283 / P.saw, x = sq.x + Math.cos(a) * R, z = Math.sin(a) * R; for (let k = this.bucket(z + 1), hi = this.bucket(z - 1); k <= hi; k++) for (const e of this.buckets[k]) if (!e.dead && Math.hypot(e.x - x, e.z - z) < .5 + e.r) this.hurt(e, d + (e.d.big ? 0 : this.hpNow * dt * 3)); } }
    if (P.frost && every('frost', 5)) { this.ev('nova'); for (const e of this.enemies) if (!e.dead && e.z > -13) { e.slow = Math.max(e.slow, 1.2 + P.frost * .4); this.hurt(e, dps * .05 * P.frost * up('frost')); } }
    if (P.medic && every('medic', 5 - P.medic * .5)) { const n = this.gain((P.medic >= 5 ? 2 : 1) * Math.max(1, Math.round(sq.n * .015))); if (n) this.ev('medic', { n }); }
  }
  // Three different picks. Early ranks always offer a gadget, and no more than four gadgets fit one battle.
  choices() {
    const P = this.perks, own = PERKS.filter(p => p.g && P[p.id]).length, ok = PERKS.filter(p => (P[p.id] || 0) < 5 && !(p.g && !P[p.id] && own >= 4) && !(this.level.L < 3 && (p.id === 'skill' || p.id === 'giant' || p.id === 'cure')));
    const out = [], take = l => { const q = l.filter(p => !out.includes(p)); if (!q.length) return; let w = 0; for (const p of q) w += P[p.id] ? 1.7 : 1; let v = Math.random() * w; for (const p of q) if ((v -= P[p.id] ? 1.7 : 1) <= 0) { out.push(p); return; } out.push(q[q.length - 1]); };
    take(own < 4 ? ok.filter(p => p.g) : ok); take(ok.filter(p => !p.g)); take(ok); return out.sort(() => Math.random() - .5).map(p => ({ id: p.id, epic: Math.random() < .12 && (P[p.id] || 0) < 4 }));
  }
  perk(id, epic) {
    for (let i = 0; i < (epic ? 2 : 1); i++) {
      const l = this.perks[id] = (this.perks[id] || 0) + 1, r = this.run, k = l === 5 ? 2 : 1;
      if (id === 'dmg') r.dmg += .25 * k; else if (id === 'rate') r.rate += .18 * k; else if (id === 'men') this.gain(Math.round(this.sq.n * .18 * k) + 4);
      else if (id === 'crit') r.crit += .1 * k; else if (id === 'gate') r.gate += k; else if (id === 'armor') r.armor += .1 * k; else if (id === 'pierce') r.keep += .14 * k;
      else if (id === 'boom') r.boom += .07 * k; else if (id === 'skill') r.skill += .3 * k; else if (id === 'chisel') r.chisel += .5 * k; else if (id === 'giant') r.giant += .4 * k; else if (id === 'cure') r.cure += .14 * k; else if (id === 'wall') { this.bar.max = Math.round(this.bar.max + 5 + this.bar.max * .25 * k); this.bar.n = this.bar.max; this.ev('mend', {}); }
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
  const lv = makeLevel(2 + w * 3, { seed: seed * 101 + w, world: Math.floor((w - 1) / 3) % 8, boss: w % 5 === 0, waves: 1, count: Math.min(620, 110 + w * 16), layout: ['classic', 'mirror', 'ambush', 'flank', 'twin', 'pincer', 'flankr'][(w - 1) % 7], moon: w % 4 === 3 });
  lv.hp = Math.pow(1.72, Math.min(w, 12) - 1) * Math.pow(1.6, Math.max(0, w - 12)); lv.gateValue = 2; lv.bite = 1 + Math.floor(w / 5); lv.march += w * .012; lv.wave = w;
  const g = 1.3 * Math.pow(lv.hp, .72), f = g / lv.gun; lv.gun = g; for (const s of lv.statues) s.hp = Math.max(5, Math.round(s.hp * f));
  return lv;
}
// Boss Hunt: a short run-up, then the boss, tougher with every tier.
export function bossLevel(w, tier) {
  const L = huntLevel(w, tier), lv = makeLevel(L, { world: w, boss: true, waves: 3, layout: tier % 2 ? 'classic' : 'mirror', grow: 3, count: 60 + Math.min(120, L), hpk: 1.1 + tier * .12, moon: tier >= 3 });
  lv.hunt = { w, tier }; lv.picks = 6; return lv;
}
