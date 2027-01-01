// Progress and rules of the economy. One compact object saved through lib. If loading fails, that visit never overwrites stored progress.
import { SPECIES, SIZES, FINS, key, unkey, powOf, oddsOf, CLOVERS, CLOVER_P, DICE, ZONES, UPS, UP, ITEM, FUSE, foeHp, foeCoin, foeGoop, eventNow, GIFTS, QUESTS, OLDZ } from './data.js';
export let S;
let canSave = false, busy = false, again = false, dirty = false, timer = 0, hold = false;
export const fresh = () => ({ v: 1, zv: 2, coin: 0, goop: 0, star: 10, zone: 0, at: 0, up: {}, inv: {}, team: [], man: 0, seen: {}, idx: 0, best: 0, bestK: -1, rolls: 0, kills: 0, reb: 0, pity: [0, 0, 0], auto: 0, items: { pluck: 1 }, buff: {}, charge: 0, die: '', fit: 'scout', fits: ['scout'], qs: [], ql: 0, gift: 0, giftDay: 0, chest: {}, rate: 0, last: Date.now(), sfx: 1, mus: 1, vib: 1, gq: 0 });
S = fresh();
export const reset = () => { S = fresh(); quests(); return S; }, holdClock = v => { hold = v; }, touch = () => { dirty = true; };
const conf = k => { const g = typeof window !== 'undefined' && window.gameConfig; return g && +g[k] || 1; };
export const today = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 864e5);
export async function load(play) {
  if (!play) { quests(); return; }
  try { const r = await lib.getUserGameState(); if (r && r.success === false) throw 0; const d = r && r.state; if (d && d.v === 1) { S = Object.assign(fresh(), { zv: 0 }, d); if (S.zv !== 2) { const c = {}; for (const k in S.chest) c[OLDZ[k]] = S.chest[k]; S.chest = c; S.zone = OLDZ[S.zone] || 0; S.at = OLDZ[S.at] || 0; S.zv = 2; } } canSave = true; } catch (e) { canSave = false; }
  quests();
}
export async function save() {
  if (!canSave || !dirty) return; if (busy) { again = true; return; }
  busy = true; dirty = false; if (!hold) S.last = Date.now();
  try { const r = await lib.saveUserGameState(JSON.parse(JSON.stringify(S))); if (r && r.success === false) throw 0; } catch (e) { dirty = true; }
  busy = false; if (again) { again = false; save(); }
}
export function saveTick(dt) { timer += dt; if (timer > 12) { timer = 0; dirty = true; save(); } }

export const up = k => S.up[k] || 0, ev = k => { const e = eventNow().e; return !!e && e.k === k; }, buff = k => (S.buff[k] || 0) > Date.now();
// Luck without the dice and the clovers of the roll itself
export const zoneLuck = () => Math.pow(1.6, S.zone), rebLuck = n => Math.pow(1.8, n), found = () => Object.keys(S.seen).length, idxLuck = () => 1 + .1 * S.idx;
export const luck = () => Math.pow(1.2, up('luck')) * zoneLuck() * rebLuck(S.reb) * idxLuck() * (buff('pluck') ? 2 : 1) * (ev('luck') ? 2 : 1) * conf('luckScale');
export const coinMult = () => Math.pow(1.15, up('coin')) * Math.pow(1.5, S.reb) * (buff('pcoin') ? 2 : 1) * (ev('coin') ? 3 : 1) * conf('coinScale');
export const powMult = () => Math.pow(1.15, up('power')) * Math.pow(1.25, S.reb), slots = () => 3 + up('slots'), rate = () => 1 + .1 * up('haste');
export const spinTime = () => 1.9 * Math.pow(.9, up('speed')) / (buff('pspeed') ? 1.6 : 1) / (ev('speed') ? 1.5 : 1) / conf('rollSpeed');
export const teamPow = () => S.team.reduce((n, k) => n + powOf(k), 0) * powMult();
export const goopGain = z => up('goop') ? foeGoop(z) * Math.pow(1.35, up('goop') - 1) : 0;
export const bossEvery = () => 25 - 3 * up('boss');
export const charge = () => Math.pow(1.5, S.charge), CHARGE = 5;

// One roll: which die it is, then per reel a chain of clovers that ends with a slime
export function rollOne(L, r = Math.random, sizeF = 0, finF = 0) {
  const steps = [], p = CLOVER_P + .025 * up('clov'); let m = 1; const W = CLOVERS.reduce((n, c) => n + c[1], 0);
  while (r() < p && steps.length < 9) { let t = r() * W, i = 0; while ((t -= CLOVERS[i][1]) > 0 && i < CLOVERS.length - 1) i++; steps.push(i); m *= CLOVERS[i][0]; }
  const score = Math.max(1, L * m) / Math.max(1e-9, r()); let id = 0; while (id < SPECIES.length - 1 && SPECIES[id + 1].odds <= score) id++;
  let f = 0, s = 0; const fm = (1 + .2 * up('shiny')) * (ev('shiny') ? 5 : 1), sm = 1 + .15 * up('big');
  for (let i = 3; i > 0; i--) if (r() < FINS[i].p * fm * (finF ? 3 : 1)) { f = i; break; } for (let i = 2; i > 0; i--) if (r() < SIZES[i].p * sm) { s = i; break; }
  return { steps, m, k: key(id, Math.max(f, finF), Math.max(s, sizeF)) };
}
export function roll(r = Math.random) {
  S.rolls++; let die = -1; DICE.forEach((d, i) => { const l = up(d.k); if (!l) return; if (++S.pity[i] >= d.every(l)) { S.pity[i] = 0; die = i; } });
  const sp = S.die, L = luck() * (die >= 0 ? DICE[die].luck : 1) * charge(), n = 1 + up('reel'), ch = S.charge; S.charge = 0; S.die = ''; const out = [];
  for (let i = 0; i < n; i++) { const o = rollOne(L, r, sp === 'dbig' ? 2 : 0, sp === 'dshiny' ? 1 : 0); quest('clover', o.steps.length); Object.assign(o, keep(o.k)); out.push(o); }
  quest('roll'); dirty = true; return { die, sp, L, ch, reels: out };
}
export function keep(k) {
  const u = unkey(k), o = { fresh: !S.seen[u.id], look: 0, record: 0, odds: oddsOf(k), join: 0 }, bit = 1 << k % 12; if (!((S.seen[u.id] || 0) & bit)) { S.seen[u.id] = (S.seen[u.id] || 0) | bit; o.look = 1; }
  S.inv[k] = (S.inv[k] || 0) + 1; if (u.s) quest('big'); if (o.odds > S.best) { S.best = o.odds; S.bestK = k; o.record = 1; } if (o.fresh) S.star += 1 + SPECIES[u.id].band;
  const before = S.team.filter(q => q === k).length; if (!S.man || S.team.length < slots()) equipBest(); o.join = S.team.filter(q => q === k).length > before; dirty = true; return o;
}
export function equipBest() { const all = []; for (const k in S.inv) for (let i = 0; i < Math.min(S.inv[k], slots()); i++) all.push(+k); all.sort((a, b) => powOf(b) - powOf(a)); S.team = all.slice(0, slots()); dirty = true; }
export function toggle(k) { const i = S.team.indexOf(k); S.man = 1; dirty = true; const used = S.team.filter(q => q === k).length; if (used < S.inv[k] && S.team.length < slots()) { S.team.push(k); return 1; } if (i >= 0 && S.team.length > 1) { S.team.splice(i, 1); return -1; } return 0; }
// Fusion: four equal slimes become one of the next size, huge ones the next finish
export const fuseTo = k => { const u = unkey(k); return u.s < 2 ? k + 1 : u.f < 3 ? key(u.id, u.f + 1, 2) : -1; };
export const canFuse = k => (S.inv[k] || 0) >= FUSE && fuseTo(k) >= 0, fusable = () => Object.keys(S.inv).map(Number).filter(canFuse);
export function fuse(k) { if (!canFuse(k)) return null; const t = fuseTo(k); S.inv[k] -= FUSE; if (!S.inv[k]) delete S.inv[k]; const o = keep(t); o.k = t; quest('fuse'); fixTeam(); return o; }
export function fixTeam() { const c = {}; S.team = S.team.filter(k => (c[k] = (c[k] || 0) + 1) <= (S.inv[k] || 0)); if (!S.man || S.team.length < Math.min(slots(), 1)) equipBest(); dirty = true; }
export function fuseAll() { let n = 0, best = null; for (let g = 0; g < 400; g++) { const l = fusable(); if (!l.length) break; const o = fuse(l[0]); n++; if (!best || powOf(o.k) > powOf(best.k)) best = o; } return n ? { n, best } : null; }

export const upCost = u => u.cost(up(u.k)), upOpen = u => !u.from || up(u.from) > 0, canUp = u => upOpen(u) && up(u.k) < u.max && S.coin >= upCost(u);
export function buyUp(u) { if (!canUp(u)) return false; S.coin -= upCost(u); S.up[u.k] = up(u.k) + 1; if (u.k === 'auto') S.auto = 1; if (u.k === 'slots' ) equipBest(); dirty = true; return true; }
export const nextZone = () => ZONES[S.zone + 1], canZone = () => !!nextZone() && S.coin >= nextZone().cost;
export function buyZone() { if (!canZone()) return false; S.coin -= nextZone().cost; S.zone++; S.star += 5; dirty = true; return true; }
export function killPay(z, boss, gold) { const c = foeCoin(z) * coinMult() * (boss ? 26 : 1) * (gold ? 10 : 1), g = goopGain(z) * (boss ? 12 : 1) * (gold ? 3 : 1); S.kills++; quest('kill'); if (boss) quest('boss'); return { c, g }; }
export const earn = (c, g) => { S.coin += c; S.goop += g; };

// Rebirth keeps slimes, upgrades, items and the index. Coins, goop and zones start over
export const rebZone = () => Math.min(ZONES.length - 1, 3 + Math.floor(S.reb * .5)), rebCost = () => Math.ceil(1200 * Math.pow(2.9, Math.min(8, S.reb)) * Math.pow(2.1, Math.max(0, S.reb - 8))), canReb = () => S.zone >= rebZone() && S.goop >= rebCost();
export function rebirth() { if (!canReb()) return false; S.reb++; S.coin = 0; S.goop = 0; S.zone = 0; S.at = 0; S.star += 25; S.rate = 0; dirty = true; return true; }

// Index: every five new species give 10% luck and stars
export const idxReady = () => Math.floor(found() / 5) > S.idx; export function claimIdx() { if (!idxReady()) return 0; S.idx++; S.star += 10; dirty = true; return 10; }
export function useItem(k) { if (!(S.items[k] > 0)) return false; const it = ITEM[k]; if (it.t) S.buff[k] = Math.max(Date.now(), S.buff[k] || 0) + it.t * 1000; else { if (S.die) return false; S.die = k; } S.items[k]--; dirty = true; return true; }
export const give = (k, n = 1) => { S.items[k] = (S.items[k] || 0) + n; dirty = true; };
export function buyItem(k) { if (S.star < ITEM[k].star) return false; S.star -= ITEM[k].star; give(k); return true; }
export function buyFit(f) { if (!S.fits.includes(f.id)) { if (S.star < f.cost) return false; S.star -= f.cost; S.fits.push(f.id); } S.fit = f.id; dirty = true; return true; }
export function quests() { while (S.qs.length < 3) { const free = QUESTS.map((_, i) => i).filter(i => !S.qs.some(q => q.i === i) && (i !== 6 || S.rolls > 30)), i = S.ql < 3 ? [0, 1, 3][S.ql] : free[Math.floor(Math.random() * free.length)]; S.qs.push({ i, n: QUESTS[i].n(Math.min(12, Math.floor(S.ql / 3))), c: 0, r: 6 + Math.min(14, S.ql) }); S.ql++; } }
export const quest = (k, n = 1) => { for (const q of S.qs) if (QUESTS[q.i].k === k) q.c = Math.min(q.n, q.c + n); };
export function claimQuest(j) { const q = S.qs[j]; if (!q || q.c < q.n) return 0; S.star += q.r; S.qs.splice(j, 1); quests(); S.qs.splice(j, 0, S.qs.pop()); dirty = true; return q.r; }
export const giftReady = () => S.giftDay < today(); export function takeGift() { if (!giftReady()) return null; const g = GIFTS[S.gift % 7]; S.gift++; S.giftDay = today(); if (g.s) S.star += g.s; if (g.i) give(g.i, g.n); dirty = true; return g; }
export const CHESTWAIT = 3e5, chestReady = z => Date.now() - (S.chest[z] || 0) > CHESTWAIT;
export function openChest(z, r = Math.random) { S.chest[z] = Date.now(); quest('chest'); const c = foeCoin(z) * coinMult() * 45, o = { c, star: 3 + Math.floor(z / 2), item: r() < .45 ? ['pluck', 'pcoin', 'pspeed'][Math.floor(r() * 3)] : '' }; S.coin += c; S.star += o.star; if (o.item) give(o.item); dirty = true; return o; }
export const AWAY = .4, awayHours = () => 2 + 2 * up('night');
export function awayPay() { const sec = Math.max(0, Math.min((Date.now() - S.last) / 1000, awayHours() * 3600)); return { sec, coin: Math.floor(sec * S.rate * AWAY) }; }
export const dots = () => ({ up: UPS.some(canUp), bag: fusable().length > 0, reb: canReb(), idx: idxReady(), quest: S.qs.some(q => q.c >= q.n), gift: giftReady() });
