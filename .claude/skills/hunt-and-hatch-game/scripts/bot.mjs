// Economy bot: node bot.mjs "<game folder>" [hours] [share of dice collected]. Plays shots of about 20 s and buys the best thing available.
import path from 'path'; import { pathToFileURL } from 'url';
const [dir, hours, share] = process.argv.slice(2); if (!dir) { console.log('usage: node bot.mjs "<game folder>" [hours] [share of dice collected]'); process.exit(1); }
const mod = f => import(pathToFileURL(path.resolve(dir, 'src', f)).href), P = await mod('save.js'), { SIZES, RIFLES, UPS, reach, penCost } = await mod('data.js');
const H = +hours || 4, skill = +share || .7; const runs = 3;
for (let q = 0; q < runs; q++) {
  P.reset(); P.quests(); const S = P.S; let t = 0, best = 0; const log = [], tiers = {};
  while (t < H * 3600) {
    const dt = 21; t += dt; S.cash += P.income() * dt; const z = reach(S.rifle) - 1; if (Math.random() < .88) { const s = P.pickSpecies(z), N = P.diceCount(); let L = P.baseLuck(); for (let i = 0; i < N; i++) if (Math.random() < skill) L *= P.rollDie(P.dieKind()); const a = P.rollEgg(s, L); tiers[S.rifle] = tiers[S.rifle] || Array(9).fill(0); tiers[S.rifle][a.z]++; P.keep(a); }
    for (let g = 0; g < 9; g++) { if (P.canReb()) { log.push(`REBIRTH${S.reb + 1}@${(t / 60).toFixed(0)}m`); P.rebirth(); } if (P.canRifle() && S.rifle < P.rebRifle() + 0) { P.buyRifle(); log.push(`${RIFLES[S.rifle].name}@${(t / 60).toFixed(0)}m`); continue; } const nx = S.rifle < P.rebRifle() ? RIFLES[S.rifle + 1].cost : P.rebCost(); if (P.canPen() && penCost(S.pens) < nx * .6) { P.buyPen(); log.push('pen' + S.pens + '@' + (t / 60).toFixed(0)); continue; } const u = UPS.filter(u => P.canUp(u) && u.cost(P.up(u.k)) < nx * .3)[0]; if (!u) break; P.buyUp(u); }
  }
  console.log(log.filter(x => !x.startsWith('pen') && (x[0] === 'R' || log.indexOf(x) < 12)).join(' ')); if (!q) for (const r in tiers) console.log(r, tiers[r].join(' '), '(rifle, then eggs per size)'); console.log('cash', S.cash.toExponential(1), 'inc', P.income().toExponential(1), 'n', S.n, 'clover', S.clover, 'idx', Object.keys(S.idx).length, 'up', JSON.stringify(S.up));
}
