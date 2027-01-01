// Progress and rules of the economy. One compact object saved through lib. If loading fails, that visit never overwrites stored progress.
import { PLACES, payOf, TOOLS, UPS, UP, PALS, palPow, palNeed, CRATES, PITY, WHEEL, GIFTS, QUESTS, CASES } from './data.js';
export let S;
let canSave = false, busy = false, again = false, dirty = false, timer = 0, hold = false;
export const fresh = () => ({ v: 1, cash: 0, don: 0, tool: 0, up: {}, lic: 0, stars: {}, solved: {}, pals: {}, team: [], crates: { box: 0, steel: 0, gold: 0 }, pity: 0, spins: 1, spinDay: 0, boost: 0, fit: 'crew', fits: ['crew'], qs: [], ql: 0, gift: 0, giftDay: 0, daily: 0, jobs: 0, area: 0, fran: 0, last: Date.now(), sfx: 1, mus: 1 });
S = fresh();
export const reset = () => { S = fresh(); quests(); return S; }, holdClock = v => { hold = v; }, touch = () => { dirty = true; };
const conf = k => { const g = typeof window !== 'undefined' && window.gameConfig; return g && +g[k] || 1; };
export const today = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 864e5);
export async function load(play) {
  if (!play) { quests(); return; }
  try { const r = await lib.getUserGameState(); if (r && r.success === false) throw 0; const d = r && r.state; if (d && d.v === 1) S = Object.assign(fresh(), d); canSave = true; } catch (e) { canSave = false; }
  quests(); if (S.spinDay < today()) { S.spinDay = today(); S.spins = Math.max(1, S.spins); }
}
export async function save() {
  if (!canSave || !dirty) return; if (busy) { again = true; return; }
  busy = true; dirty = false; if (!hold) S.last = Date.now();
  try { const r = await lib.saveUserGameState(JSON.parse(JSON.stringify(S))); if (r && r.success === false) throw 0; } catch (e) { dirty = true; }
  busy = false; if (again) { again = false; save(); }
}
export function saveTick(dt) { timer += dt; if (timer > 12) { timer = 0; dirty = true; save(); } }

export const up = k => S.up[k] || 0, starOf = (p, c) => S.stars[p + '-' + c] || 0, stars = () => Object.values(S.stars).reduce((a, b) => a + b, 0), solved = () => Object.keys(S.solved).length;
export const cashMult = () => (1 + .12 * up('cash')) * Math.pow(2.2, S.fran) * (1 + .03 * solved()) * conf('cashScale');
export const jobPay = (p, c = 0) => payOf(p) * [1, 1.25, 1.6][c] * cashMult();
export const capacity = () => 6 + 2 * up('pack'), tank = () => 100 * (1 + .22 * up('tank')), speed = () => 7.5 * (1 + .06 * up('walk')) * conf('walkSpeed'), reach = () => 1.55 * (1 + .18 * up('mag')), frenzy = () => 6 + .6 * up('fren');
export const slots = () => 1 + (stars() >= 10 ? 1 : 0) + (stars() >= 30 ? 1 : 0) + (S.fran ? 1 : 0), slotAt = () => stars() < 10 ? 10 : stars() < 30 ? 30 : 0;
export const palForce = i => palPow(i, S.pals[i].l) * (1 + .15 * up('pal'));
export const earn = n => { S.cash += n; dirty = true; };

export const caseOpen = (p, c) => p <= S.lic && (c === 0 || starOf(p, c - 1) > 0);
// A finished job. r: place, case, stars, clues, area, bonus already rolled at the double or nothing table
export function finish(p, c, n, clues, area, daily) {
  const k = p + '-' + c, old = S.stars[k] || 0, o = { news: Math.max(0, n - old), don: 0, solved: 0, spin: 0 }; if (n > old) S.stars[k] = n; o.don += o.news * 2; if (clues >= 3 && !S.solved[k]) { S.solved[k] = 1; o.solved = 1; o.don += 8; } if (n === 3 && old < 3) { S.spins++; o.spin = 1; } if (S.jobs === 0) S.crates.box++; if (daily) { S.daily = today(); o.don += 15; } S.don += o.don; S.jobs++; S.area += Math.round(area); quest('job'); dirty = true; return o;
}
export const nextLic = () => S.lic + 1 < PLACES.length ? S.lic + 1 : -1, licCost = p => PLACES[p].lic, canLic = () => nextLic() > 0 && starOf(S.lic, 0) > 0 && S.cash >= licCost(nextLic());
export function buyLic() { if (!canLic()) return false; S.cash -= licCost(nextLic()); S.lic++; S.don += 5; dirty = true; return true; }
export const upCost = u => u.cost(up(u.k)), canUp = u => up(u.k) < u.max && S.cash >= upCost(u);
export function buyUp(u) { if (!canUp(u)) return false; S.cash -= upCost(u); S.up[u.k] = up(u.k) + 1; dirty = true; return true; }
export const canTool = () => S.tool + 1 < TOOLS.length && S.cash >= TOOLS[S.tool + 1].cost;
export function buyTool() { if (!canTool()) return false; S.tool++; S.cash -= TOOLS[S.tool].cost; dirty = true; return true; }
export function buyFit(f) { if (!S.fits.includes(f.id)) { if (S.don < f.cost) return false; S.don -= f.cost; S.fits.push(f.id); } S.fit = f.id; dirty = true; return true; }

// Crates
export const cratePrice = k => { const c = CRATES.find(q => q.k === k); return c.cash ? Math.round(payOf(S.lic) * cashMult() * c.cash) : c.don; };
export function buyCrate(k) { const c = CRATES.find(q => q.k === k), n = cratePrice(k), w = c.cash ? 'cash' : 'don'; if (S[w] < n) return false; S[w] -= n; S.crates[k]++; dirty = true; return true; }
export function openCrate(k, r = Math.random) {
  if (!(S.crates[k] > 0)) return null; S.crates[k]--; const c = CRATES.find(q => q.k === k); let t = r() * 100, q = 0; while (q < 5 && (t -= c.p[q]) >= 0) q++; while (!c.p[q]) q--; S.pity++; if (q >= 3) S.pity = 0; else if (S.pity >= PITY) { q = 3; S.pity = 0; }
  const l = PALS.map((p, i) => i).filter(i => PALS[i].r === q), i = l[Math.floor(r() * l.length)], o = { i, r: q, fresh: !S.pals[i], lvl: 0 }; if (o.fresh) S.pals[i] = { l: 1, c: 0 }; else { const p = S.pals[i]; p.c++; if (p.c >= palNeed(p.l)) { p.c = 0; p.l++; o.lvl = p.l; } }
  if (o.fresh && S.team.length < slots()) S.team.push(i); else if (o.fresh) bestTeam(); quest('crate'); dirty = true; return o;
}
export function bestTeam() { S.team = Object.keys(S.pals).map(Number).sort((a, b) => palPow(b, S.pals[b].l) - palPow(a, S.pals[a].l)).slice(0, slots()); dirty = true; }
export function togglePal(i) { const j = S.team.indexOf(i); if (j >= 0) S.team.splice(j, 1); else { if (S.team.length >= slots()) S.team.shift(); S.team.push(i); } dirty = true; }
// Wheel
export function spin(r = Math.random) { if (S.spins < 1) return null; S.spins--; const W = WHEEL.reduce((n, w) => n + w.w, 0); let t = r() * W, i = 0; while ((t -= WHEEL[i].w) >= 0) i++; const w = WHEEL[i], o = { i, k: w.k, n: w.n }; if (w.k === 'cash' || w.k === 'jack') { o.n = Math.round(w.n * jobPay(S.lic)); S.cash += o.n; if (w.k === 'jack') { o.don = 50; S.don += 50; } } else if (w.k === 'don') S.don += w.n; else if (w.k === 'boost') S.boost += w.n; else S.crates[w.k] += w.n; dirty = true; return o; }

// Franchise: a fresh start that pays more. Pals, donuts, outfits, stars and solved cases stay
export const franPlace = () => Math.min(PLACES.length - 1, 4 + S.fran), canFran = () => S.lic >= franPlace() && starOf(franPlace(), 0) > 0;
export function franchise() { if (!canFran()) return false; S.fran++; S.cash = 0; S.tool = 0; S.up = {}; S.lic = 0; S.don += 40; S.crates.steel++; dirty = true; return true; }

export function quests() { while (S.qs.length < 3) { const free = QUESTS.map((_, i) => i).filter(i => !S.qs.some(q => q.i === i)), i = S.ql < 3 ? [1, 0, 2][S.ql] : free[Math.floor(Math.random() * free.length)], l = Math.min(10, Math.floor(S.ql / 3)); S.qs.push({ i, n: QUESTS[i].n(l), c: 0, r: 5 + Math.min(12, S.ql) }); S.ql++; } }
export const quest = (k, n = 1) => { for (const q of S.qs) if (QUESTS[q.i].k === k) q.c = Math.min(q.n, q.c + n); };
export function claimQuest(j) { const q = S.qs[j]; if (!q || q.c < q.n) return 0; S.don += q.r; S.qs.splice(j, 1); quests(); S.qs.splice(j, 0, S.qs.pop()); dirty = true; return q.r; }
export const giftReady = () => S.giftDay < today();
export function takeGift() { if (!giftReady()) return null; const g = GIFTS[S.gift % 7]; S.gift++; S.giftDay = today(); if (g.d) S.don += g.d; if (g.s) S.spins += g.s; if (g.b) S.boost += g.b; if (g.c) S.crates[g.c]++; dirty = true; return g; }
export const dailyReady = () => S.daily < today() && S.jobs > 2, dailyCase = () => { const d = today(), p = (d * 7 + 3) % (S.lic + 1); return { p, c: d % 3 }; };
export function awayPay() { const sec = Math.max(0, Math.min((Date.now() - S.last) / 1000, (2 + up('night')) * 3600)); return { sec, cash: Math.floor(sec / 3600 * 1.3 * jobPay(S.lic) * (S.jobs ? 1 : 0)) }; }
export const dots = () => ({ jobs: canLic(), tools: canTool(), ups: UPS.some(canUp), crates: S.crates.box + S.crates.steel + S.crates.gold > 0 || S.don >= 90, wheel: S.spins > 0, fran: canFran(), quest: S.qs.some(q => q.c >= q.n), gift: giftReady(), fits: false, cases: false });
