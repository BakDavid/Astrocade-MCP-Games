// node test/bot.mjs <realm> [realSeconds] [skill 0..1]: a bot plays one realm to its boss and prints the pacing. Local only.
import path from 'path'; import { pathToFileURL, fileURLToPath } from 'url';
const [realm = '0', secs = '45', sk = '.8', meta = ''] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url)), load = f => import(pathToFileURL(path.resolve(here, '../src', f)).href);
globalThis.window = { gameConfig: {} }; globalThis.lib = {};
const P = await load('save.js'), { Sim } = await load('sim.js'), D = await load('data.js'); const S = P.S, r = +realm, T0 = Date.now(), log = [], waves = [];
for (let i = 0; i < r; i++) { S.realms[i].b.fill(1); S.realms[i].wave = 31; S.realms[i].best = 30; S.realms[i].star = 3; S.realms[i].boss = 1; S.realms[i + 1] = P.newRealm(); }
S.lvl = 1 + r * 9; for (const g of D.GEAR) S.gear[g.k] = Math.min(g.max, meta === '' ? r * 2 : +meta); S.realm = r; S.cash = 0; P.newDay();
let falls = 0, downs = 0, prev = 0, gap = 0, lastWave = 0, breaches = 0, why = 'real-time limit', still = 0, last = [0, 0], stuck = 0, wt = 0, maxFoes = 0;
const n0 = 0, s = new Sim(r, (k, d) => { const m = s.t / 60; if (k === 'build') { gap = Math.max(gap, m - prev); prev = m; log.push(d.k + (d.g ?? '') + (d.s ?? '') + '@' + m.toFixed(1)); } if (k === 'fall') { falls++; log.push('**FALL w' + d.w); } if (k === 'down') downs++; if (k === 'breach') breaches++; if (k === 'clear') { waves.push(d.w + ':' + ((s.t - lastWave) | 0) + 's'); lastWave = s.t; } if (k === 'clear' || k === 'fall') { for (;;) { const c = D.GEAR.filter(g => P.gear(g.k) < g.max && S.rubies - n0 >= 0 && S.rubies >= P.gearCost(g)).sort((a, b) => P.gearCost(a) - P.gearCost(b))[0]; if (!c) break; S.rubies -= P.gearCost(c); S.gear[c.k] = P.gear(c.k) + 1; } } if (k === 'bossDown') why = 'BOSS DOWN'; });
const dt = 1 / 20; let lazy = 0;
while (Date.now() - T0 < +secs * 1000 && why !== 'BOSS DOWN') {
  if (s.choice) { s.choose(Math.floor(Math.random() * s.choice.list.length)); continue; } maxFoes = Math.max(maxFoes, s.foes.length);
  if (s.charge >= 1 && s.foes.length > 12) s.skill(); lazy -= dt; if (lazy < -4) lazy = Math.random() > +sk ? 3 : 0;
  const h = s.haz.find(h => Math.hypot(h.x - s.p.x, h.z - s.p.z) < h.r + .3 && Math.random() < .9 * +sk), g = s.guide(), w = s.route(g.at); let dx = w[0] - s.p.x, dz = w[1] - s.p.z; if (h) { dx = s.p.x - h.x + .01; dz = s.p.z - h.z; } const d = Math.hypot(dx, dz) || 1, stay = !h && ((w === g.at && d < .4) || lazy > 0);
  s.step(dt, stay ? 0 : dx / d, stay ? 0 : dz / d); if (falls > 5 && process.argv[6]) { console.log(s.p, g.k, g.at, w, s.st.paid, s.pads().map(d => [d.k, d.at, d.cost, d.paid]), S.cash); break; } if (falls > 25) { why = 'TOO MANY FALLS'; break; }
  if (Math.hypot(s.p.x - last[0], s.p.z - last[1]) < .3 && g.k !== 'fight' && g.k !== 'rest' && g.k !== 'pay' && !s.p.down) { if ((still += dt) > 12) { log.push(`STUCK:${g.k}:${s.p.x.toFixed(1)},${s.p.z.toFixed(1)}>${g.at.map(v => v.toFixed(1))}`); still = 0; if (++stuck > 4) { why = 'stuck'; break; } } } else { still = 0; last = [s.p.x, s.p.z]; }
}
console.log(`${D.REALMS[r].name}: ${why} at ${(s.t / 60).toFixed(1)} min, wave ${s.st.wave}, falls ${falls}, knocked ${downs}, breaches ${breaches}, pads ${s.st.b.filter(x => x).length}/${D.PADS.length}, max gap ${gap.toFixed(1)}, rubies +${S.rubies - n0}, lvl ${S.lvl}, kills ${S.kills}, cash ${D.fmt(S.cash)}, auto/s ${D.fmt(P.autoRate(r))}, max foes ${maxFoes}\n ${waves.join(' ')}\n ${log.join(' ')}`);
