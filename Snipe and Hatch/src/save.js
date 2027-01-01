// Progress and rules of the economy. One compact object saved through lib. If loading fails, that visit never overwrites stored progress.
import { SPECIES, SIZES, MUTS, RIFLES, UPS, PENS0, PENS, penCost, FITS, GIFTS, QUESTS, ZONES, MINIS, reach, goldChance, WEIGHT, eventNow } from './data.js';
export let S;
let canSave = false, busy = false, again = false, dirty = false, timer = 0, hold = false;
export const fresh = () => ({ v: 1, cash: 0, clover: 10, rifle: 0, up: {}, pens: PENS0, zoo: [], idx: {}, best: 0, reb: 0, fit: 'ranger', fits: ['ranger'], qs: [], ql: 0, gift: 0, giftDay: 0, wantDay: 0, shots: 0, n: 0, last: Date.now(), sfx: 1, mus: 1, mg: {} });
S = fresh();
export const reset = () => { S = fresh(); return S; }, holdClock = v => { hold = v; }, touch = () => { dirty = true; };
const conf = k => { const g = typeof window !== 'undefined' && window.gameConfig; return g && +g[k] || 1; };
export const today = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 864e5);
export async function load(play) {
  if (!play) return;
  try { const r = await lib.getUserGameState(); if (r && r.success === false) throw 0; const d = r && r.state; if (d && d.v === 1) S = Object.assign(fresh(), d); canSave = true; } catch (e) { canSave = false; }
  quests();
}
export async function save() {
  if (!canSave || !dirty) return; if (busy) { again = true; return; }
  busy = true; dirty = false; if (!hold) S.last = Date.now();
  try { const r = await lib.saveUserGameState(JSON.parse(JSON.stringify(S))); if (r && r.success === false) throw 0; } catch (e) { dirty = true; }
  busy = false; if (again) { again = false; save(); }
}
export function saveTick(dt) { timer += dt; if (timer > 12) { timer = 0; dirty = true; save(); } }

export const up = k => S.up[k] || 0;
// Finished collections: every animal of a zone caught once gives 10% more income for good
export const zoneDone = z => { for (let k = 0; k < 5; k++) if (!S.idx[z * 5 + k]) return false; return true; };
export const sets = () => ZONES.reduce((n, _, z) => n + (zoneDone(z) ? 1 : 0), 0);
export const incomeMult = () => (1 + .12 * up('food')) * (1 + .1 * sets()) * Math.pow(2, S.reb) * conf('cashScale');
export const payOf = a => SPECIES[a.s].pay * SIZES[a.z].pay * MUTS[a.m].pay;
export const income = () => S.zoo.reduce((n, a) => n + payOf(a), 0) * incomeMult();
export const diceCount = () => RIFLES[S.rifle].dice + up('die') + Math.min(5, S.reb);
export const baseLuck = () => Math.pow(1.5, S.reb) * conf('luckScale');
export const magnet = () => 1.5 * (1 + .1 * up('mag'));
export const dieKind = (r = Math.random) => { const g = goldChance(up('gold')); return r() < g ? (r() < .12 ? 2 : 1) : 0; };
export const rollDie = (kind, r = Math.random) => (1 + Math.floor(r() * 6)) * [1, 2, 4][kind];
export function pickSpecies(z, rare, r = Math.random) { let w = WEIGHT.map((x, k) => k > 2 ? x * (rare ? 4 : 1) : x), t = r() * w.reduce((a, b) => a + b, 0); for (let k = 0; k < 5; k++) if ((t -= w[k]) <= 0) return z * 5 + k; return z * 5; }
// Luck decides the size with a long tail: half of all eggs score about twice the luck, one in a hundred scores forty times
export function rollEgg(s, luck, mut, ev, r = Math.random) {
  const score = Math.max(1, luck) * Math.pow(Math.max(1e-6, r()), -.8); let z = 0; while (z < SIZES.length - 1 && score >= SIZES[z + 1].at) z++;
  let m = mut || 0; const f = 1 + Math.log10(Math.max(1, luck)) * .35;
  for (let i = MUTS.length - 1; i > m; i--) { const p = MUTS[i].p * f * (ev && ev.k === 'mut' && ev.m === i ? Math.max(6, .25 / MUTS[i].p / f) : 1); if (r() < p) { m = i; break; } }
  return { s, z, m, n: Math.round(SPECIES[s].odds * score * MUTS[m].odds) };
}
export const bonusOf = a => payOf(a) * incomeMult() * 12;
// Puts a catch in the zoo. The weakest animal is sold when every pen is taken and the new one is better.
export function keep(a) {
  const out = { a, news: 0, clover: 0, slot: -1, sold: null, cash: bonusOf(a) }; const e = S.idx[a.s];
  if (!e) { S.idx[a.s] = [a.z, 1 << a.m, 1, a.n]; out.news = 1; out.clover += 3 + SPECIES[a.s].k; if (zoneDone(SPECIES[a.s].z)) { out.set = 1; out.clover += 25; } }
  else { if (a.m && !(e[1] & (1 << a.m))) { out.news = 2; out.clover += 2 + a.m; } if (a.z > e[0]) { e[0] = a.z; if (a.z > 2) { out.clover += a.z - 1; out.news = out.news || 3; } } e[1] |= 1 << a.m; e[2]++; e[3] = Math.max(e[3], a.n); }
  a.pet = 0;
  if (S.zoo.length < S.pens) { S.zoo.push(a); out.slot = S.zoo.length - 1; } else { let w = 0; S.zoo.forEach((b, i) => { if (payOf(b) < payOf(S.zoo[w])) w = i; }); if (payOf(S.zoo[w]) < payOf(a)) { out.sold = S.zoo[w]; S.zoo[w] = a; out.slot = w; out.cash += payOf(out.sold) * incomeMult() * 10; } }
  if (a.n > S.best) { S.best = a.n; out.record = 1; } if (wanted() === a.s && S.wantDay < today()) { S.wantDay = today(); out.wanted = 1; out.clover += 25; }
  S.cash += out.cash; S.clover += out.clover; S.n++; quest('catch'); if (a.m) quest('mut'); if (a.z > 2) quest('huge'); dirty = true; return out;
}
export const wanted = () => { const d = today(), z = Math.max(0, reach(S.rifle) - 1 - d % 2); return z * 5 + 1 + d * 7 % 3; };
export const canRifle = () => S.rifle < RIFLES.length - 1 && S.cash >= RIFLES[S.rifle + 1].cost;
export function buyRifle() { if (!canRifle()) return false; S.rifle++; S.cash -= RIFLES[S.rifle].cost; dirty = true; return true; }
export const canUp = u => up(u.k) < u.max && S.cash >= u.cost(up(u.k));
export function buyUp(u) { if (!canUp(u)) return false; S.cash -= u.cost(up(u.k)); S.up[u.k] = up(u.k) + 1; dirty = true; return true; }
export const canPen = () => S.pens < PENS && S.cash >= penCost(S.pens);
export function buyPen() { if (!canPen()) return false; S.cash -= penCost(S.pens); S.pens++; dirty = true; return true; }
export const PETWAIT = 9e4, petReady = a => Date.now() - (a.pet || 0) > PETWAIT;
export function pet(a) { if (!petReady(a)) return 0; a.pet = Date.now(); const c = payOf(a) * incomeMult() * 20; S.cash += c; quest('pet'); dirty = true; return c; }
export function sell(i) { const a = S.zoo[i], c = payOf(a) * incomeMult() * 60; S.zoo.splice(i, 1); S.cash += c; dirty = true; return c; }

// Rebirth: start over with twice the income, twice the luck and one more die. Records, collection, clovers and outfits stay.
export const rebRifle = () => Math.min(RIFLES.length - 1, 4 + S.reb), rebCost = () => RIFLES[rebRifle()].cost * 1.5 * Math.pow(12, Math.max(0, S.reb - 5));
export const canReb = () => S.rifle >= rebRifle() && S.cash >= rebCost();
export function rebirth() { if (!canReb()) return false; S.zoo = []; S.pens = Math.min(S.pens, PENS0 + S.reb + 1); S.cash = 0; S.rifle = 0; S.up = { night: up('night') }; S.reb++; S.clover += 50; dirty = true; return true; }

export function quests() { while (S.qs.length < 3) { const free = QUESTS.map((_, i) => i).filter(i => !S.qs.some(q => q.i === i)), i = S.ql < 3 ? [0, 1, 6][S.ql] : free[Math.floor(Math.random() * free.length)]; S.qs.push({ i, n: QUESTS[i].n(Math.min(12, Math.floor(S.ql / 3))), c: 0, r: 6 + Math.min(14, S.ql) }); S.ql++; } }
export const quest = (k, n = 1) => { for (const q of S.qs) if (QUESTS[q.i].k === k) q.c = Math.min(q.n, q.c + n); };
export function claimQuest(j) { const q = S.qs[j]; if (!q || q.c < q.n) return 0; S.clover += q.r; S.qs.splice(j, 1); quests(); const nq = S.qs.pop(); S.qs.splice(j, 0, nq); dirty = true; return q.r; }
export const giftReady = () => S.giftDay < today(), giftCash = m => Math.max(60 * m, income() * 60 * m);
export function takeGift() { if (!giftReady()) return null; const g = GIFTS[S.gift % 7], cash = g.m ? giftCash(g.m) : 0; S.gift++; S.giftDay = today(); S.cash += cash; S.clover += g.c || 0; dirty = true; return { cash, clover: g.c || 0 }; }
// Mini games: three stars pay about 75 seconds of zoo income plus clovers. The first good round of each game every day pays double
export const miniFirst = k => ((S.mg[k] || {}).d || 0) < today();
export function miniPay(k, score) {
  const M = MINIS[k].medals, o = S.mg[k] || (S.mg[k] = { b: 0, d: 0 }), stars = M.filter(m => score >= m).length, x = stars && miniFirst(k) ? 2 : 1, q = Math.min(1.3, score / M[2]), cash = Math.round(Math.max(90, income() * 75) * q) * x, clover = [0, 1, 3, 5][stars] * x, record = score > o.b;
  if (stars) o.d = today(); if (record) o.b = score; S.cash += cash; S.clover += clover; if (stars) quest('mini'); dirty = true; return { k, score, stars, cash, clover, record, best: o.b, twice: x > 1, next: M[stars] };
}
export const AWAY = .4, SUPER = 12, awayHours = () => 2 + up('night');
export function awayPay() { const sec = Math.max(0, Math.min((Date.now() - S.last) / 1000, awayHours() * 3600)); return { sec, cash: Math.floor(sec * income() * AWAY) }; }
export function buyFit(f) { if (S.fits.includes(f.id)) { S.fit = f.id; dirty = true; return true; } if (S.clover < f.cost) return false; S.clover -= f.cost; S.fits.push(f.id); S.fit = f.id; dirty = true; return true; }
export const dots = () => ({ rifles: canRifle(), ups: UPS.some(canUp), zoo: canPen() || S.zoo.some(petReady), quests: giftReady() || S.qs.some(q => q.c >= q.n), fits: FITS.some(f => !S.fits.includes(f.id) && S.clover >= f.cost), reb: canReb() });
export const event = () => eventNow().e;
