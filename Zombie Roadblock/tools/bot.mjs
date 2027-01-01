// A bot plays levels headlessly, for balancing. Usage:
//   node bot.mjs "<game folder>" levels 1,8,20 [upgradeMultiplier=1] [skill=.75] [tries=3]
//   node bot.mjs "<game folder>" campaign [skill=.75] [maxRealSeconds=50]
import path from 'path'; import { pathToFileURL } from 'url';
const [dir, mode, ...a] = process.argv.slice(2);
if (!dir || !['levels', 'campaign', 'hunt'].includes(mode)) { console.log('usage: node bot.mjs "<game folder>" levels 1,8,20 [upgrades] [skill] [tries]\n       node bot.mjs "<game folder>" campaign [skill] [seconds]'); process.exit(1); }
const src = f => pathToFileURL(path.resolve(dir, 'src', f)).href, D = await import(src('data.js')), { Sim, bossLevel } = await import(src('sim.js'));
const heroLv = L => Math.min(6, 1 + Math.floor(L / 14)), gunLv = L => Math.min(9, 1 + Math.floor(L / 11));

// Combat stats from upgrade levels, as save.js builds them.
function stats(up, L, hero = 0) {
  const val = id => D.UPGRADES.find(u => u.id === id).val(up[id] || 0), weapons = {}; for (const w of D.WEAPONS) weapons[w.id] = gunLv(L);
  const s = { men: val('men'), dmg: val('dmg'), rate: val('rate'), crit: val('crit'), armor: val('armor'), loot: val('loot'), wall: val('wall'), turret: val('turret'), gate: 0, weapons, hero, heroLv: heroLv(L), seed: 1 }, h = D.HEROES[hero], p = D.heroPassive(h, heroLv(L));
  if (h.passive === 'men') s.men += Math.round(p); else if (h.passive === 'crit') s.crit += p; else s[h.passive] *= 1 + p; return s;
}
// What a player usually owns at a level, times k.
function usual(L, k) {
  const q = (cap, early, late, base) => Math.round(Math.min(cap, (L < 20 ? L * early : base + (L - 20) * late) * k));
  return { dmg: q(200, 1.65, .5, 33), men: q(40, .8, .27, 16), rate: q(40, .95, .3, 19), crit: Math.round(Math.min(30, L * .45 * k)), armor: Math.round(Math.min(25, L * .35 * k)), wall: q(50, .9, .3, 18), turret: q(40, .8, .25, 16) };
}
// skill 0..1 sets reaction time and mistakes.
function play(level, st, skill, seed) {
  const sim = new Sim(level, st, { seed: level.L * 50 + seed }), rand = D.rng(level.L * 17 + Math.floor(skill * 100) + seed * 977), dt = 1 / 30, X = D.LANE; let think = 0, tx = 0;
  while (sim.t < 600 && sim.state === 'play') {
    while (sim.pending) { const c = sim.choices(), q = c[Math.floor(rand() * c.length)]; sim.perk(q.id, q.epic); }
    think -= dt;
    if (think <= 0) {
      think = .25 + (1 - skill) * .6; const lane = k => Object.keys(level.lanes).find(s => level.lanes[s] === k), grow = lane('gates') || lane('raid') || lane('charge'), statue = lane('statue');
      let near = null; for (const e of sim.enemies) if (!near || e.z > near.z) near = e; const f = near ? near.z : -60, danger = f > -13 + (skill - .5) * 4;
      if (danger) tx = near.x * .9; else if (statue && sim.si < 18 && sim.sq.n >= 6 + sim.si * 5) tx = X[statue]; else if (near && f > -17 && sim.sq.n > 30) tx = near.x * .8; else tx = X[grow];
      if (!statue && !danger) { const g = sim.gates.find(q => q.kind === 'weapon' && !q.used && q.z < 0 && q.z > -19 && (q.hp < q.need || q.z > -4)); if (g) tx = g.x; }
      if (rand() > .6 + skill * .4) tx = (rand() - .5) * 8;
      for (const m of sim.tele) if (Math.abs(tx - m.x) < m.r + .8 && rand() < skill + .15) { const c = [-4, -2, 0, 2, 4].filter(x => sim.tele.every(q => Math.abs(x - q.x) > q.r + .6)); if (c.length) tx = c.sort((p, q) => Math.abs(p - sim.sq.x) - Math.abs(q - sim.sq.x))[0]; }
      for (const g of sim.gates) if (g.kind === 'charge' && g.v < 0 && g.z > -3 && g.z < .2 && Math.abs(tx - g.x) < 1.4) tx = 0;
      for (const p of [...sim.pools, ...sim.enemies.filter(e => e.type === 'roller' && !e.dead && e.z > -9 && e.z < 1).map(e => ({ x: e.x, r: .8 }))]) if (Math.abs(tx - p.x) < p.r + .7 && rand() < skill + .1) { const c = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter(x => sim.pools.every(q => Math.abs(x - q.x) > q.r + .6) && Math.abs(x - p.x) > p.r + .6); if (c.length) tx = c.sort((a, b) => Math.abs(a - sim.sq.x) - Math.abs(b - sim.sq.x))[0]; }
      if (sim.skillReady && f > -16) sim.useSkill();
    }
    sim.sq.tx = tx; sim.events.length = 0; sim.step(dt);
  }
  return sim;
}
const t0 = Date.now(), secs = () => (Date.now() - t0) / 1000;
if (mode === 'hunt') { const skill = +(a[1] || .75), k = +(a[2] || 1); for (const w of a[0].split(',').map(Number)) for (const t of [2, 3, 4, 5]) { const L = (w + 1) * 10 + 4 + t * 3, out = []; for (let s = 1; s <= 3; s++) { const r = play(bossLevel(w, t), stats(usual(L, k), L), skill, s); out.push(`${r.state} ${r.t.toFixed(0)}s ${r.sq.n}${r.revived ? 'r' : ''}`); } console.log('boss', w, 'tier', t, 'as level', L, out.join(' | ')); } }
else if (mode === 'levels') {
  const k = +(a[1] || 1), skill = +(a[2] || .75), tries = +(a[3] || 3);
  for (const L of a[0].split(',').map(Number)) { const lv = D.makeLevel(L), out = []; let won = 0; for (let s = 1; s <= tries; s++) { const r = play(D.makeLevel(L), stats(usual(L, k), L), skill, s); if (r.state === 'won') won++; out.push(`${r.state} ${r.t.toFixed(0)}s, ${r.sq.n} left${r.revived ? ', revived' : ''}`); } console.log(`level ${L} (${lv.layout}) won ${won}/${tries}: ${out.join(' | ')}`); }
} else {
  const skill = +(a[0] || .75), limit = +(a[1] || 50), from = +(a[2] || 1), upto = +(a[3] || 80), up = from > 1 ? { ...usual(from, .9), loot: Math.round(from * .6) } : {}, weight = { dmg: .8, men: 1, rate: 1.1, crit: 1.3, armor: 1.5, loot: 1.6, wall: 1.3, turret: 1.2 }; let coins = 0, total = 0, time = 0, worst = [0, 0], L = from, last = upto, stop = '';
  for (; L <= last && !stop; L++) {
    let n = 0, r; do {
      n++; r = play(D.makeLevel(L), stats(up, L), skill, n); time += r.t; coins += Math.round(r.coins) + (r.state === 'won' ? D.clearCoins(L) : 0);
      for (;;) { const c = D.UPGRADES.map(u => [u, D.upCost(u, up[u.id] || 0)]).filter(([u]) => (up[u.id] || 0) < u.max).sort((p, q) => p[1] * (weight[p[0].id] || 1) - q[1] * (weight[q[0].id] || 1))[0]; if (!c || c[1] > coins) break; coins -= c[1]; up[c[0].id] = (up[c[0].id] || 0) + 1; }
    } while (r.state !== 'won' && n < 25 && secs() < limit);
    total += n; if (n > worst[1]) worst = [L, n]; if (r.state !== 'won') stop = n >= 25 ? `STUCK on level ${L}` : `time limit reached on level ${L}`;
    if (L < 6 || L % 10 === 0 || n > 3) console.log(`level ${L}: ${n} ${n > 1 ? 'tries' : 'try'}, ${r.t.toFixed(0)}s, ${r.sq.n} left, damage ${up.dmg || 0}, squad ${up.men || 0}`);
  }
  console.log(`${stop || 'all levels won'}. ${total} attempts, hardest level ${worst[0]} (${worst[1]}), ${(time / 60).toFixed(0)} game minutes`, up);
}
