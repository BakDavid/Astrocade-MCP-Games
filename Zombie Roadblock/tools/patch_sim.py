import sys
s=open('Hold the Bridge/src/sim.js',encoding='utf8').read()
def rep(o,n,c=1):
    global s
    if s.count(o)<1: sys.exit('missing: '+o[:90])
    s=s.replace(o,n) if c==0 else s.replace(o,n,c)
rep("rng, weaponMul","rng, weaponMul, huntLevel")
rep("export const EDGE = -8.5;       // where the bridges meet the plaza","export const EDGE = -8.5;       // where the roads meet the plaza\nexport const WALL_Z = -6.9;     // the spiked barricade")
rep("this.count = { gates: 0,","this.count = { cured: 0, gates: 0,")
rep("skill: 1, chisel: 1, slow: 1, giant: 1 };","skill: 1, chisel: 1, slow: 1, giant: 1, cure: 0 };\n    this.bar = { n: stats.wall || 0, max: stats.wall || 0 }; this.pools = []; this.rolls = []; this.trucks = []; this.moonOn = false; this.hunt = opts.hunt; this.champ = null;")
rep("this.gateD = 0; this.saved = null; this.boss = null; this.empty = 0;","this.gateD = 0; this.saved = null; this.boss = this.champ = null; this.empty = 0; this.moonOn = false; this.pools.length = this.rolls.length = 0; this.mend(.3);")
rep("  ev(type, a) {","  mend(k) { const b = this.bar; if (!b.max || b.n >= b.max) return; b.n = Math.min(b.max, b.n + Math.ceil(b.max * k)); this.ev('mend', {}); }\n  ev(type, a) {")
rep("type === 'giant' ? 1 + .025 * Math.min(this.level.L, 60) : 1;","type === 'giant' || type === 'champ' ? 1 + .025 * Math.min(this.level.L, 60) : 1;")
rep("const hp = d.hp * this.level.hp * this.mul * (type","let hp = d.hp * this.level.hp * this.mul * (type")
rep("(type === 'giant' ? (this.level.L < 3 ? .5 : .75) * Math.pow(this.heat, -.6) : 1);","(type === 'giant' || type === 'champ' ? (this.level.L < 3 ? .5 : .75) * Math.pow(this.heat, -.6) : 1);\n    if (type === 'roller') hp = Math.max(hp, this.baseDamage() * this.force * .8);")
rep("    if (type === 'boss') { this.boss = e;","    if (type === 'champ') { this.champ = e; e.name = this.level.champName; this.ev('champ', { e }); }\n    if (type === 'boss') { this.boss = e;")
rep("    this.kills++; this.levelKills++; this.streak++;","""    if (e.type === 'turned') { const n = this.gain(1 + (this.run.cure >= .5 ? 1 : 0)); this.count.cured++; this.ev('cured', { x: e.x, z: e.z, n: Math.max(1, n) }); return; }
    if (e.type === 'roller') { this.ev('rollerDown', { x: e.x, z: e.z }); return; }
    this.kills++; this.levelKills++; this.streak++;""")
rep("this.coins += e.d.coin * this.level.coin * .22 * this.stats.loot;","this.coins += e.d.coin * this.level.coin * .22 * this.stats.loot * (this.moonOn ? 2 : 1);")
rep("if (e.type === 'giant' || e.type === 'boss') { this.count.giants++;","if (e.d.big) { this.count.giants++; if (e.type === 'champ') this.champ = null;")
rep("for (const s of [-.28, .28]) this.spawnAt('grunt',","for (const s of [-.28, .28]) this.spawnAt('crawler',")
rep("""    this.pain = (this.pain || 0) + k;""","""    // Some of the bitten turn. Shoot them before they reach the crew and they come back.
    if (why !== 'acid' && x !== undefined) { let up = 0; for (const e of this.enemies) if (e.type === 'turned' && !e.dead) up++; for (let i = 0; i < Math.min(k, 4) && up < 9; i++) if (this.rand() < .34 + this.run.cure) { const e = this.spawnAt('turned', Math.max(-4.4, Math.min(4.4, this.sq.x + (this.rand() - .5) * 4.4)), -5.2 - this.rand() * 2.6, true); if (e) { e.rise = 1; e.past = true; e.raid = true; up++; } } }
    this.pain = (this.pain || 0) + k;""")
rep("(e.dead || e.z < -20) continue;","(e.dead || e.z < -20 || e.type === 'turned') continue;")
# firing at loose ones stays; skills
a=s.index("    if (!lanes.length && ['sarge'"); b=s.index("    return true;\n  }\n\n  // ---- main step")
s=s[:a]+"""    if (!lanes.length && !['ox', 'dash'].includes(h.id)) return false;   // nothing to hit yet: keep the charge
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
"""+s[b:]
rep("const v = lv.march * this.run.slow * (frozen ? 0 : 1) * hurry;","const v = lv.march * this.run.slow * (frozen ? 0 : 1) * hurry * (this.moonOn ? 1.18 : 1);")
rep("this.wv = q.w; this.answer();","this.wv = q.w; this.mend(.3); this.answer();")
rep("    // Breakaways:","    if (lv.moon && !this.moonOn && this.wv >= lv.waves - 2) { this.moonOn = true; this.ev('moon'); }\n\n    // Breakaways:")
rep("(.6 + this.rand() * .8);\n","(.6 + this.rand() * .8) * (this.moonOn ? .6 : 1);\n")
rep("e.guard = Math.max(0, e.guard - dt);\n","""e.guard = Math.max(0, e.guard - dt); if (e.haste > 0) e.haste -= dt;
    if (e.rise > 0) { e.rise -= dt; return; }
    if (e.type === 'roller') { const go = this.fx.freeze > 0 ? 0 : 1; e.z += 8.5 * dt * go; if (e.z > -this.sq.r - .3 && !e.hitS) { if (Math.abs(this.sq.x - e.x) < .55 + this.sq.r * .6) { e.hitS = true; this.lose(Math.max(2, Math.ceil(this.sq.n * .08)), e.x, e.z, 'smash'); this.kill(e, true); this.ev('rollerDown', { x: e.x, z: e.z, hit: true }); return; } } if (e.z > 5) e.dead = true; return; }
    // The barricade: spikes stop whatever crosses first and wear down with every body.
    if (e.z >= WALL_Z && !e.past) {
      e.past = true; const b = this.bar; if (b.n > 0 && !e.raid) { const c = e.d.big ? 8 : e.type === 'brute' ? 4 : e.type === 'shield' ? 2 : 1, some = Math.min(1, b.n / c); b.n = Math.max(0, b.n - c); this.ev('spike', { x: e.x, z: WALL_Z, n: b.n, big: e.d.big }); if (e.d.big) this.hurt(e, e.max * .05); else if (some >= 1) { this.kill(e); return; } else this.hurt(e, e.max * some * .8); if (e.dead) return; }
    }
""")
rep("if (e.type === 'ghost') e.hidden = Math.sin(this.t * 1.7 + e.ph) > .45 && e.z < -5;\n    const sp = v * e.d.speed * mult;","if (e.type === 'digger') { const h = Math.sin(this.t * 1.15 + e.ph) > .1 && e.z < -8; if (h !== !!e.hidden) this.ev('dig', { x: e.x, z: e.z }); e.hidden = h; }\n    const sp = v * e.d.speed * mult * (e.haste > 0 ? 1.8 : 1) * (e.hidden ? 1.5 : 1);\n    if (e.type === 'screamer' && e.z > -30 && mult) { e.cd -= dt; if (e.cd <= 0) { e.cd = 5 + this.rand() * 2; e.atk = 1; this.ev('scream', { x: e.x, z: e.z }); for (const o of this.enemies) if (!o.dead && !o.d.big && Math.hypot(o.x - e.x, o.z - e.z) < 4) o.haste = 2.2; } }")
rep("if (e.type === 'boss' || e.type === 'giant') {","if (e.d.big) {")
rep("e.type === 'slinger'","e.type === 'spitter'")
rep("* (.8 + .2 * this.level.march) * this.run.slow;","* (.8 + .2 * this.level.march) * this.run.slow * (e.haste > 0 ? 1.4 : 1) * (this.moonOn ? 1.12 : 1);")
rep("this.lose(e.d.kills * (this.level.bite ||","this.lose(e.type === 'turned' ? 1 : e.d.kills * (this.level.bite ||")
rep("Math.max(sq.n < 30 ? 2 : e.d.kills, Math.ceil(sq.n * .09))","Math.max(sq.n < 30 ? 2 : e.d.kills, Math.ceil(sq.n * (e.type === 'champ' ? .12 : .09)))")
rep("if (w.t >= w.T) { e.swing = null; e.cd = .3; } return;","if (w.t >= w.T) { e.swing = null; e.cd = .3; if (e.type === 'champ' && (e.combo = (e.combo || 0) + 1) % 3 === 0) { this.ev('summon', { e }); for (let i = 0; i < 6; i++) this.spawnAt('runner', e.x + (this.rand() - .5) * 4, Math.min(-9, e.z - 3) - this.rand() * 2); } } return;")
a=s.index("    if (!e.rage && e.hp < e.max * .45"); b=s.index("    if (e.near) { // toe to toe")
s=s[:a]+"""    // Three phases. Each change is a roar, a pack of zombies and something new: a third attack at two thirds, rage at one third.
    const stage = e.hp < e.max * .33 ? 2 : e.hp < e.max * .66 ? 1 : 0;
    if (stage > (e.stage || 0) && !(e.act && e.act.a === 'charge')) {
      e.stage = stage; e.rage = stage === 2; e.ai = 1.7; this.tele.length = 0; pose('roar', 1.6); e.fresh = stage === 1; this.ev('rage', { e, stage });
      for (let i = 0; i < 6 + stage * 3; i++) { const o = this.spawnAt(i % 3 ? 'runner' : 'crawler', e.x + (this.rand() - .5) * 3.4, e.z - .5 - this.rand() * 2); if (o) o.loose = false; } return;
    }
"""+s[b:]
rep("const list = this.level.bossAttacks, k = list[(e.step = (e.step || 0) + 1) % list.length], rage = e.rage;","const list = e.stage ? [...this.level.bossAttacks, this.level.bossExtra] : this.level.bossAttacks, k = e.fresh ? this.level.bossExtra : list[(e.step = (e.step || 0) + 1) % list.length], rage = e.rage; e.fresh = false;")
rep("summon: 1.4, barrier: 2.6 }[k]);","summon: 1.4, barrier: 2.6, pool: 1.7, roll: 1.5 }[k]);")
rep("    else if (k === 'sweep') {","""    else if (k === 'pool') { const spots = [-3.6, -1.8, 0, 1.8, 3.6].filter(x => Math.abs(x - sq.x) > 1.7).sort(() => this.rand() - .5); mark(sq.x, 1.2, 1.3); for (let i = 0; i < (rage ? 2 : 1); i++) mark(spots[i], 1.2, 1.4 + i * .1); }
    else if (k === 'roll') { const spots = [-3.6, -1.8, 0, 1.8, 3.6].sort(() => this.rand() - .5); spots[0] = Math.max(-3.8, Math.min(3.8, sq.x)); for (let i = 0; i < (rage ? 4 : 3); i++) this.rolls.push({ t: .75 + i * .42, x: i ? spots[i] : spots[0], z: e.z + 1.2 }); }
    else if (k === 'sweep') {""")
rep("if (m.t <= 0 && !m.ghost) { this.ev('slam'","if (m.t <= 0 && m.a === 'pool') { this.pools.push({ x: m.x, r: m.r * 1.08, t: 4.6, T: 4.6, k: .2 }); this.ev('splat', { x: m.x, z: 0, big: true }); if (Math.abs(sq.x - m.x) < m.r + sq.r * .3) this.lose(Math.max(2, Math.ceil(sq.n * .1)), m.x, 0, 'acid'); } else if (m.t <= 0 && !m.ghost) { this.ev('slam'")
rep("    this.tele = this.tele.filter(m => m.t > 0);\n","""    this.tele = this.tele.filter(m => m.t > 0);
    for (const p of this.pools) { p.t -= dt; if (Math.abs(sq.x - p.x) < p.r + sq.r * .22 && (p.k -= dt) <= 0) { p.k = .4; this.lose(Math.max(1, Math.ceil(sq.n * .03)), p.x, 0, 'acid'); } } this.pools = this.pools.filter(p => p.t > 0);
    for (const r of this.rolls) if ((r.t -= dt) <= 0) { const o = this.spawnAt('roller', r.x, r.z, true); if (o) { o.raid = true; o.past = true; } } this.rolls = this.rolls.filter(r => r.t > 0);
    for (const t of this.trucks) { t.z -= 25 * dt; for (const e of this.enemies) if (!e.dead && !t.seen.has(e.id) && e.type !== 'roller' && Math.abs(e.x - t.x) < 1.75 + e.r && Math.abs(e.z - t.z) < 1.7 + e.r) { t.seen.add(e.id); this.hurt(e, t.d); if (!e.dead && !e.d.big) e.shove = .35; } } this.trucks = this.trucks.filter(t => t.z > -46);
""")
rep("    if (P.drone && every('drone'","""    // Roadblock turrets, bought with coins, cover both sides of the plaza.
    if (this.stats.turret && every('turret', .4)) { const n = this.stats.turret >= .155 ? 2 : 1, l = near(18, -25).filter(e => e.type !== 'roller'); for (let i = 0; i < n && l.length; i++) { const e = l[Math.floor(this.rand() * Math.min(l.length, 5))]; this.ev('turret', { i, x: e.x, z: e.z }); this.hurt(e, dps * this.stats.turret * .4 / n * 1.3 + this.hpNow * .25); } }
    if (P.drone && every('drone'""")
rep("else if (id === 'giant') r.giant += .4 * k;","else if (id === 'giant') r.giant += .4 * k; else if (id === 'cure') r.cure += .14 * k; else if (id === 'wall') { this.bar.max = Math.round(this.bar.max + 5 + this.bar.max * .25 * k); this.bar.n = this.bar.max; this.ev('mend', {}); }")
rep("(p.id === 'skill' || p.id === 'giant')","(p.id === 'skill' || p.id === 'giant' || p.id === 'cure')")
rep("'twin', 'classic', 'pincer'][(w - 1) % 6] });","'flank', 'twin', 'pincer', 'flankr'][(w - 1) % 7], moon: w % 4 === 3 });")
s+="""// Boss Hunt: a short run-up, then the boss, tougher with every tier.
export function bossLevel(w, tier) {
  const L = huntLevel(w, tier), lv = makeLevel(L, { world: w, boss: true, waves: 3, layout: tier % 2 ? 'classic' : 'mirror', grow: 3, count: 60 + Math.min(120, L), hpk: 1.1 + tier * .12, moon: tier >= 3 });
  lv.hunt = { w, tier }; lv.picks = 6; return lv;
}
"""
open('Zombie Roadblock/src/sim.js','w',encoding='utf8',newline='\n').write(s)

# ---- save.js
s=open('Hold the Bridge/src/save.js',encoding='utf8').read()
rep("cardsCost, upCost, WORLDS }","cardsCost, upCost, WORLDS, TROPHIES, TIERS, huntCoins }")
rep("mile: 0, seen","mile: 0, tr: [], seen")
rep("i: 0","i: 0") if "i: 0" in s else None
rep("[0, 1, 5].map(","[0, 1, 6].map(")
rep("  return S;\n}\n// Saves","  if (!Array.isArray(S.tr)) S.tr = []; return S;\n}\n// Saves")
rep("export function stats() {","// Boss trophies add up to lasting bonuses.\nexport const tier = w => S.tr[w] || 0;\nexport const trophy = stat => TROPHIES.reduce((n, t, w) => n + (t.stat === stat ? t.per * tier(w) : 0), 0);\nexport function setTier(w, n) { while (S.tr.length < WORLDS.length) S.tr.push(0); if (n > S.tr[w]) { S.tr[w] = n; return true; } return false; }\nexport const huntOpen = w => tier(w) > 0 && tier(w) < TIERS;\nexport const huntPay = w => huntCoins(w, tier(w) + 1);\n\nexport function stats() {")
rep("men: val('men') + (cfg","wall: val('wall') + trophy('wall'), turret: val('turret'), men: val('men') + trophy('men') + (cfg")
rep("dmg: val('dmg'), rate: val('rate'), crit: val('crit'), armor: val('armor'), loot: val('loot') *","dmg: val('dmg') * (1 + trophy('dmg')), rate: val('rate') * (1 + trophy('rate')), crit: val('crit') + trophy('crit'), armor: val('armor') + trophy('armor'), loot: val('loot') * (1 + trophy('loot')) *")
open('Zombie Roadblock/src/save.js','w',encoding='utf8',newline='\n').write(s)

# ---- bot
p='Zombie Roadblock/tools/bot.mjs'; s=open('.claude/skills/lane-battle-game/scripts/bot.mjs',encoding='utf8').read()
rep("{ Sim } = await","{ Sim, bossLevel } = await")
rep("['levels', 'campaign'].includes(mode)","['levels', 'campaign', 'hunt'].includes(mode)")
rep("loot: val('loot'), gate: 0,","loot: val('loot'), wall: val('wall'), turret: val('turret'), gate: 0,")
rep("armor: Math.round(Math.min(25, L * .35 * k)) };","armor: Math.round(Math.min(25, L * .35 * k)), wall: q(50, .9, .3, 18), turret: q(40, .8, .25, 16) };")
rep("      if (sim.skillReady && f > -16)","      for (const p of [...sim.pools, ...sim.enemies.filter(e => e.type === 'roller' && !e.dead && e.z > -9 && e.z < 1).map(e => ({ x: e.x, r: .8 }))]) if (Math.abs(tx - p.x) < p.r + .7 && rand() < skill + .1) { const c = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter(x => sim.pools.every(q => Math.abs(x - q.x) > q.r + .6) && Math.abs(x - p.x) > p.r + .6); if (c.length) tx = c.sort((a, b) => Math.abs(a - sim.sq.x) - Math.abs(b - sim.sq.x))[0]; }\n      if (sim.skillReady && f > -16)")
rep("grow = lane('gates')","grow = lane('gates')")
rep("if (mode === 'levels') {","if (mode === 'hunt') { const skill = +(a[1] || .75), k = +(a[2] || 1); for (const w of a[0].split(',').map(Number)) for (const t of [2, 3, 4, 5]) { const L = (w + 1) * 10 + 4 + t * 3, out = []; for (let s = 1; s <= 3; s++) { const r = play(bossLevel(w, t), stats(usual(L, k), L), skill, s); out.push(`${r.state} ${r.t.toFixed(0)}s ${r.sq.n}${r.revived ? 'r' : ''}`); } console.log('boss', w, 'tier', t, 'as level', L, out.join(' | ')); } }\nelse if (mode === 'levels') {")
rep("armor: 1.5, loot: 1.6 }","armor: 1.5, loot: 1.6, wall: 1.3, turret: 1.2 }")
rep("s.men += 0","") if "s.men += 0" in s else None
rep("L < 4 || L % 10 === 0 || n > 4","L < 6 || L % 10 === 0 || n > 3")
# split campaigns: start at a level with usual upgrades
rep("const skill = +(a[0] || .75), limit = +(a[1] || 50), up = {},","const skill = +(a[0] || .75), limit = +(a[1] || 50), from = +(a[2] || 1), upto = +(a[3] || 80), up = from > 1 ? { ...usual(from, .9), loot: Math.round(from * .6) } : {},")
rep("L = 1, last = D.WORLDS.length * 10","L = from, last = upto")
open(p,'w',encoding='utf8',newline='\n').write(s)
