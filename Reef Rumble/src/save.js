// Progress: one compact object saved through lib. If loading fails, that session never overwrites stored progress.
import { UNITS, UK, SPELLS, SK, CHAMPS, LEVELS, PER, UPS, HATS, GIFTS, MISSIONS, LEAGUES, leagueOf, unitMul, cardNeed, cardCost, upCost, winCoins, stackAt, drawCard, mercyAt } from './data.js';
export let S; let canSave = false, busy = false, again = false, dirty = false, timer = 0;
export const fresh = () => ({ v: 1, gems: 0, lv: {}, cards: {}, up: {}, deck: ['crab', 'shrimp', 'turtle'], spells: ['geyser', 'heal'], champ: 0, hat: 'none', stars: [], tr: 0, best: 0, wins: 0, fights: 0, chests: 0, got: 0, mis: [0, 1, 2].map(i => ({ i, g: MISSIONS[i].a, c: 0 })), mn: 3, gift: 0, giftDay: 0, seen: { u: 2 }, tut: 0, falls: 0, fallAt: -1, sfx: 1, mus: 1 });
S = fresh();
export const today = (t = Date.now()) => { const d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 60000) / 864e5); };
export async function load(play) { if (!play) return; try { const r = await lib.getUserGameState(); if (r && r.success === false) throw 0; const d = r && r.state; if (d && d.v === 1) S = Object.assign(fresh(), d); canSave = true; } catch (e) { canSave = false; } }
export async function save() { if (!canSave || !dirty) return; if (busy) { again = true; return; } busy = true; dirty = false; try { const r = await lib.saveUserGameState(JSON.parse(JSON.stringify(S))); if (r && r.success === false) throw 0; } catch (e) { dirty = true; } busy = false; if (again) { again = false; save(); } }
export const touch = () => { dirty = true; save(); };
export function saveTick(dt) { timer += dt; if (timer > 10) { timer = 0; save(); } }

export const cleared = () => { let n = 0; while (n < LEVELS && S.stars[n]) n++; return n; }, stars = () => S.stars.reduce((a, b) => a + (b || 0), 0);
export const lvl = k => S.lv[k] || 1, up = k => S.up[k] || 0, upVal = k => UPS.find(u => u.k === k).f(up(k));
export const unitOpen = k => UNITS[k].at <= cleared(), spellOpen = k => SPELLS[k].at <= cleared(), champOpen = i => i === 0 ? cleared() >= 2 : cleared() >= i * PER, hatOpen = h => stars() >= h.need, leagueOpen = () => cleared() >= PER;
// After each loss in a row on a level its rival eases off a little, so nobody stays stuck
export const mercy = n => S.fallAt === n ? mercyAt(S.falls) : 1;
export const units = () => UK.filter(unitOpen), champMul = () => 1 + .05 * cleared();
export function army() { for (const k of units()) if (S.deck.filter(unitOpen).length < 3 && !S.deck.includes(k)) S.deck.push(k); return { deck: S.deck.filter(unitOpen), lvl: k => unitMul(lvl(k)), spells: S.spells.filter(spellOpen).slice(0, 2), champ: champOpen(S.champ) ? S.champ : -1, champMul: champMul(), hall: upVal('hall'), dig: upVal('dig'), start: upVal('start'), spell: upVal('spell'), tower: upVal('tower'), seed: Math.floor(Math.random() * 1e6) }; }
export const canLevel = k => (S.cards[k] || 0) >= cardNeed(lvl(k)) && S.gems >= cardCost(lvl(k));
export function levelUnit(k) { if (!canLevel(k)) return false; const l = lvl(k); S.cards[k] -= cardNeed(l); S.gems -= cardCost(l); S.lv[k] = l + 1; touch(); return true; }
export const canUp = u => up(u.k) < u.max && S.gems >= upCost(u, up(u.k));
export function buyUp(u) { if (!canUp(u)) return false; S.gems -= upCost(u, up(u.k)); S.up[u.k] = up(u.k) + 1; touch(); return true; }
export function toggleDeck(k) { const i = S.deck.indexOf(k); if (i >= 0) { if (S.deck.length <= 3) return false; S.deck.splice(i, 1); } else { if (S.deck.length >= 5) return false; S.deck.push(k); } touch(); return true; }
const scale = () => (window.gameConfig && window.gameConfig.gemScale) || 1, stack = (n = stackAt(cleared())) => { const k = drawCard(units(), S.deck, lvl); S.cards[k] = (S.cards[k] || 0) + n; return { k, n }; };
export function mission(k, n = 1) { for (const m of S.mis) if (MISSIONS[m.i].k === k) m.c = Math.min(m.g, m.c + n); }
export function claimMission(j) { const m = S.mis[j]; if (!m || m.c < m.g) return null; S.chests++; S.mn++; const used = S.mis.map(q => q.i); let i = S.mn % MISSIONS.length; while (used.includes(i)) i = (i + 1) % MISSIONS.length; S.mis[j] = { i, g: Math.round(MISSIONS[i].a * (1 + Math.min(1.5, S.mn * .05))), c: 0 }; touch(); return 1; }
// Everything a battle pays. Losing still pays, so an upgrade is never far away
export function result(L, sim) {
  const win = sim.over === 1, hp = sim.sides[0].hall.hp / sim.sides[0].hall.mhp, st = win ? hp > .66 ? 3 : hp > .3 ? 2 : 1 : 0, before = cleared(), sb = stars(), n = L.league ? Math.min(LEVELS, 5 + S.tr / 46) : L.n, out = { win, st, cards: [], news: [], tr: 0, chests: 0 }; S.fights++; if (win) S.wins++; if (!L.league) { if (win || S.fallAt !== L.n) S.falls = 0; if (!win) S.falls++; S.fallAt = L.n; }
  let g = winCoins(n) * (win ? 1 : .3) * upVal('coin') * scale(); if (!L.league && win && S.stars[L.n]) g *= .5; out.gems = Math.round(g); S.gems += out.gems; const me = sim.sides[0]; if (win) mission('win'); mission('kill', me.kills); mission('cast', me.cast); mission('clam', me.clams); mission('build', me.built); mission('champ', me.champs); mission('raze', me.razed);
  if (win) { out.cards.push(stack(), stack()); if (L.league) { const o = leagueOf(S.tr); out.tr = 26 + 2 * st; S.tr += out.tr; if (leagueOf(S.tr) > o && S.tr > S.best) { S.chests += 2; out.chests += 2; out.league = leagueOf(S.tr); } } else { S.stars[L.n] = Math.max(S.stars[L.n] || 0, st); const c = Math.floor(stars() / 5) - Math.floor(sb / 5) + (L.boss && before === L.n ? 2 : 0); S.chests += c; out.chests = c; } }
  else if (L.league) { const fl = LEAGUES[leagueOf(S.tr)][1]; out.tr = -Math.min(14, S.tr - fl); S.tr += out.tr; } S.best = Math.max(S.best, S.tr);
  const now = cleared(); if (now > before) { for (const k of UK) if (UNITS[k].at > before && UNITS[k].at <= now) { out.news.push({ t: 'unit', k }); if (S.deck.length < 5) S.deck.push(k); } for (const k of SK) if (SPELLS[k].at > before && SPELLS[k].at <= now) out.news.push({ t: 'spell', k }); CHAMPS.forEach((c, i) => { const a = i ? i * PER : 2; if (a > before && a <= now) { out.news.push({ t: 'champ', k: i }); S.champ = i; } }); }
  HATS.forEach(h => { if (h.need > sb && h.need <= stars()) out.news.push({ t: 'hat', k: h.id }); }); touch(); return out;
}
export function openChest() { if (!S.chests) return null; S.chests--; S.got++; const g = Math.round(winCoins(cleared()) * (.5 + Math.random() * .4) * scale()); S.gems += g; const l = {}; for (let i = 0; i < 4; i++) { const c = stack(); l[c.k] = (l[c.k] || 0) + c.n; } touch(); return { gems: g, cards: Object.keys(l).map(k => ({ k, n: l[k] })) }; }
export const giftReady = () => S.giftDay < today() && S.wins > 0;
export function takeGift() { if (!giftReady()) return null; const g = GIFTS[S.gift % 7], c = g.c ? Math.round(g.c * (1 + cleared() * .12)) : 0; S.gift++; S.giftDay = today(); S.gems += c; S.chests += g.b || 0; touch(); return { c, b: g.b || 0 }; }
export const dots = () => ({ army: units().some(canLevel), ups: UPS.some(canUp), mis: S.mis.some(m => m.c >= m.g), gift: giftReady(), chest: S.chests > 0 });
