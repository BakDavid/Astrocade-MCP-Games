// node bot.mjs "<game folder>" <world> [maxGameHours]: a bot plays one world, with earlier worlds finished, and prints
// when each pad was built. Stops after 50 seconds of real time.
import path from 'path'; import { pathToFileURL } from 'url';
const [dir, world = '0', hours = '2'] = process.argv.slice(2); if (!dir) { console.log('usage: node bot.mjs "<game folder>" <world> [maxGameHours]'); process.exit(1); }
globalThis.window = { gameConfig: {} }; globalThis.lib = {};
const load = f => import(pathToFileURL(path.resolve(dir, 'src', f)).href);
const P = await load('save.js'), { Sim } = await load('sim.js'), { GEAR, BAYS, PADS, fmt } = await load('data.js');
const b = +world, end = PADS.findIndex(p => p.k === (b === BAYS.length - 1 ? 'tower' : 'ship')), dt = 1 / 20, T0 = Date.now(), log = [];
if (!BAYS[b]) { console.log('worlds are 0 to ' + (BAYS.length - 1)); process.exit(1); }
P.newDay(); const S = P.S;
for (let i = 0; i < b; i++) { S.bays[i].b.fill(1); S.bays[i].star = 1; S.bays[i].served = 3000; S.bays[i + 1] = P.newBay(); }
S.lvl = 1 + b * 7; S.leg = b ? P.today() : 0; for (const g of GEAR) S.gear[g.k] = Math.min(g.max, b); S.bay = b; S.cash = 0;
let last = [0, 0], still = 0, stuck = 0, gap = 0, prev = 0, why = 'time limit';
const s = new Sim(b, (k, d) => { if (k !== 'build') return; const m = s.t / 60; gap = Math.max(gap, m - prev); prev = m; log.push(d.k + (d.s ?? '') + '@' + m.toFixed(1)); });
while (s.t < +hours * 3600) {
  const g = s.guide(), w = s.route(g.at), dx = w[0] - s.p.x, dz = w[1] - s.p.z, d = Math.hypot(dx, dz) || 1, stay = w === g.at && g.k !== 'fish' && d < .5;
  s.step(dt, stay ? 0 : dx / d, stay ? 0 : dz / d);
  if (Math.hypot(s.p.x - last[0], s.p.z - last[1]) < .3) { if ((still += dt) > 25) { log.push(`STUCK:${g.k}:${s.p.x.toFixed(1)},${s.p.z.toFixed(1)}`); still = 0; if (++stuck > 3) { why = 'stuck'; break; } } } else { still = 0; last = [s.p.x, s.p.z]; }
  if (s.st.b[end]) { why = 'finished'; break; } if (Date.now() - T0 > 50000) { why = 'real-time limit'; break; }
}
console.log(`${BAYS[b].name}: ${why} at ${(s.t / 60).toFixed(1)} min, longest gap between pads ${gap.toFixed(1)} min, stuck ${stuck}, level ${S.lvl}, pearls ${S.pearls}, auto/s ${fmt(P.autoRate(b))}, served ${S.served}\n  ${log.join(' ')}`);
