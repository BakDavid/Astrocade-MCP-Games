// Balance bot: node bot.mjs [hours] [clover pickups per minute]
import { UPS, ZONES, foeHp, BOSS, SPECIES, unkey, nameOf, fmt, powOf } from './src/data.js'; import * as P from './src/save.js';
const H = +(process.argv[2] || 3), pick = +(process.argv[3] || 2), T0 = 1.7e12; let now = T0; Date.now = () => now;
const S = P.reset(); let t = 0, nextRoll = 0, last = 0, bossC = 0, kills = 0; const say = (...a) => console.log((t / 60).toFixed(1).padStart(6) + 'm', ...a); let top = 0, lastBuy = 0, gap = 0;
while (t < H * 3600) {
  t++; now += 1000; if (t % Math.round(60 / pick) === 0 && S.charge < P.CHARGE) S.charge++;
  if (t >= nextRoll) { const r = P.roll(); const st = Math.max(...r.reels.map(q => q.steps.length)); nextRoll = t + (P.spinTime() + st * P.spinTime() * .55 + .6) * (P.up('auto') ? 1 : 1.3); if (r.reels.some(q => q.record && q.odds > 1e4) && t - last > 240) { last = t; } }
  // each slime hits once a second and needs time to reach a new target
  const z = S.zone, hp = foeHp(z), dt = 1.1 / P.rate(); let k = 0; for (const s of S.team) { const d = powOf(s) * P.powMult(), hits = Math.ceil(hp / d); k += 1 / (hits * dt + .9); } k = Math.min(k, (5 + P.up('foes')) / 2.2);
  kills += k; while (kills >= 1) { kills--; const p = P.killPay(z, 0, Math.random() < .03); P.earn(p.c, p.g); if (++bossC >= P.bossEvery()) { bossC = 0; const b = P.killPay(z, 1, 0); P.earn(b.c, b.g); kills -= Math.min(20, BOSS.hp * hp / (P.teamPow() * P.rate()) * k); } }
  if (t % 2) continue; while (P.idxReady()) P.claimIdx(); if (t % 60 === 0) P.fuseAll(); if (t % 300 === 0) P.openChest(z);
  if (P.canZone()) { P.buyZone(); if (S.zone > top) { top = S.zone; say('zone', S.zone + 1, ZONES[S.zone].name, '| team', fmt(P.teamPow()), 'luck', fmt(P.luck()), 'best', nameOf(S.bestK), '1/' + fmt(S.best), 'k/s', k.toFixed(2)); } lastBuy = t; }
  const nx = P.nextZone(); const opts = UPS.filter(u => P.upOpen(u) && P.up(u.k) < u.max).sort((a, b) => P.upCost(a) - P.upCost(b)); const c = opts[0]; gap = Math.max(gap, t - lastBuy); if (c && P.canUp(c) && (!nx || P.upCost(c) < nx.cost * .35)) { if (['auto', 'gold', 'dia', 'cosm', 'reel', 'slots', 'goop'].includes(c.k) && P.up(c.k) === 0) say('  first', c.name); P.buyUp(c); lastBuy = t; }
  if (P.canReb()) { say('REBIRTH', S.reb + 1, 'zone', S.zone + 1, 'goop', fmt(S.goop), 'rolls', S.rolls, 'found', P.found(), 'longest gap', gap); P.rebirth(); gap = 0; lastBuy = t; }
}
say('end: found', P.found(), 'rolls', S.rolls, 'best', nameOf(S.bestK), fmt(S.best), 'goop', fmt(S.goop), 'coins', fmt(S.coin), 'ups', JSON.stringify(S.up)); console.log('team', S.team.map(nameOf).join(', '));
