// Player progress, derived combat stats, chests and missions.
import { WEAPONS, HEROES, UPGRADES, MISSIONS, DAILY, missionGoal, missionCoins, heroPassive, cardsNeed, cardsCost, upCost, WORLDS, TROPHIES, TIERS, huntCoins } from './data.js';
const lib = () => window.lib || {};
export const S = { coins: 0, level: 1, stars: '', up: {}, w: {}, h: {}, hero: 0, uniform: 0, chests: 0, chestStars: 0, missions: null, claimed: 0, day: 0, dayN: 0, wave: 0, score: 0, mile: 0, tr: [], seen: {}, sfx: 1, mus: 1, v: 1 };
let timer = 0, chain = Promise.resolve(), readable = false;

export async function load() {
  try { const r = await Promise.race([lib().getUserGameState(), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 9000))]); if (r && r.state && r.state.v) Object.assign(S, r.state); readable = true; } catch (e) { readable = false; console.warn('Save could not be read', e); }
  if (!S.missions) S.missions = [0, 1, 6].map(i => ({ i, t: 0, p: 0 }));
  if (!HEROES[S.hero] || S.level <= HEROES[S.hero].unlock) S.hero = 0;
  if (!Array.isArray(S.tr)) S.tr = []; return S;
}
// Saves are queued so an older snapshot can never land after a newer one. If loading failed, nothing is written over the stored progress.
export function save(now) {
  clearTimeout(timer);
  const go = () => { if (!readable || window.mode === 'edit') return; const snap = JSON.parse(JSON.stringify(S)); chain = chain.then(() => lib().saveUserGameState(snap)).catch(() => {}); };
  if (now) go(); else timer = setTimeout(go, 500);
}
export const starTotal = () => { let n = 0; for (const c of S.stars) n += +c; return n; };
export const starsOf = L => +(S.stars[L - 1] || 0);
export function setStars(L, n) { while (S.stars.length < L) S.stars += '0'; if (+S.stars[L - 1] < n) S.stars = S.stars.slice(0, L - 1) + n + S.stars.slice(L); }
export const wLv = id => (S.w[id] || [1, 0])[0], hLv = id => (S.h[id] || [1, 0])[0];
export const heroOpen = i => S.level > HEROES[i].unlock;
export const val = id => UPGRADES.find(u => u.id === id).val(S.up[id] || 0);

// Boss trophies add up to lasting bonuses.
export const tier = w => S.tr[w] || 0;
export const trophy = stat => TROPHIES.reduce((n, t, w) => n + (t.stat === stat ? t.per * tier(w) : 0), 0);
export function setTier(w, n) { while (S.tr.length < WORLDS.length) S.tr.push(0); if (n > S.tr[w]) { S.tr[w] = n; return true; } return false; }
export const huntOpen = w => tier(w) > 0 && tier(w) < TIERS;
export const huntPay = w => huntCoins(w, tier(w) + 1);

export function stats() {
  const cfg = window.gameConfig || {}, h = HEROES[S.hero], lv = hLv(h.id), p = heroPassive(h, lv), weapons = {};
  for (const w of WEAPONS) weapons[w.id] = wLv(w.id);
  const s = { wall: val('wall') + trophy('wall'), turret: val('turret'), men: val('men') + trophy('men') + (cfg.extraSoldiers || 0), dmg: val('dmg') * (1 + trophy('dmg')), rate: val('rate') * (1 + trophy('rate')), crit: val('crit') + trophy('crit'), armor: val('armor') + trophy('armor'), loot: val('loot') * (1 + trophy('loot')) * (cfg.coinScale || 1), gate: 0, weapons, hero: S.hero, heroLv: lv, seed: 1 + Math.floor(Math.random() * 9999) };
  if (h.passive === 'men') s.men += Math.round(p); else if (h.passive === 'crit') s.crit += p; else s[h.passive] *= 1 + p;
  return s;
}
export function buy(u) { const l = S.up[u.id] || 0, c = upCost(u, l); if (l >= u.max || S.coins < c) return false; S.coins -= c; S.up[u.id] = l + 1; save(); return true; }
export const canBuy = u => (S.up[u.id] || 0) < u.max && S.coins >= upCost(u, S.up[u.id] || 0);
const slot = (k, id) => S[k][id] || (S[k][id] = [1, 0]);
export const cardReady = (k, id) => { const [l, n] = S[k][id] || [1, 0]; return n >= cardsNeed(l) && S.coins >= cardsCost(l); };
export function levelCard(k, id) { if (!cardReady(k, id)) return false; const c = slot(k, id); S.coins -= cardsCost(c[0]); c[1] -= cardsNeed(c[0]); c[0]++; save(); return true; }

export function openChest() {
  if (S.chests < 1) return null; S.chests--;
  const tier = Math.min(7, Math.floor((S.level - 1) / 10)), out = [], coins = Math.round((90 + S.level * 16) * (.8 + Math.random() * .6) / 5) * 5; S.coins += coins; out.push({ k: 'coins', n: coins });
  // Mostly weapons the player already meets, with a chance at rarer ones.
  const pool = WEAPONS.slice(0, Math.min(WEAPONS.length, 5 + tier)), used = {};
  for (let i = 0; i < 2; i++) { let w; do w = pool[Math.floor(Math.random() * pool.length)]; while (used[w.id]); used[w.id] = 1; const n = 2 + Math.floor(Math.random() * (3 + tier * .9)); slot('w', w.id)[1] += n; out.push({ k: 'w', id: w.id, n }); }
  const hs = HEROES.filter((h, i) => heroOpen(i)), h = hs[Math.floor(Math.random() * hs.length)], n = 1 + Math.floor(Math.random() * (2 + tier * .7)); slot('h', h.id)[1] += n; out.push({ k: 'h', id: h.id, n });
  save(true); return out;
}
export function starChests() { const due = Math.floor(starTotal() / 10); let n = 0; while (S.chestStars < due) { S.chestStars++; S.chests++; n++; } return n; }

// Endless milestones: one reward per five waves, each claimed once.
export const mile = k => ({ wave: (k + 1) * 5, coins: 150 + k * 90, chest: k % 2 ? 2 : 1 });
export const mileReady = () => S.wave >= mile(S.mile || 0).wave;
export function claimMile() { if (!mileReady()) return null; const r = mile(S.mile || 0); S.mile = (S.mile || 0) + 1; S.coins += r.coins; S.chests += r.chest; save(true); return r; }

export function track(id, n) { for (const m of S.missions) if (MISSIONS[m.i].id === id) m.p += n; }
export const missionInfo = m => { const d = MISSIONS[m.i], goal = missionGoal(d, m.t); return { d, goal, done: m.p >= goal, coins: missionCoins(m.t), text: d.text(goal) }; };
export function claimMission(k) {
  const m = S.missions[k], q = missionInfo(m); if (!q.done) return null; S.coins += q.coins; S.claimed++; const chest = S.claimed % 3 === 0; if (chest) S.chests++;
  const busy = S.missions.map(x => x.i); let i; do i = Math.floor(Math.random() * MISSIONS.length); while (busy.includes(i)); S.missions[k] = { i, t: Math.floor(S.claimed / 3), p: 0 }; save(true); return { coins: q.coins, chest };
}
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
export const dailyReady = () => S.day < today();
export function claimDaily() { if (!dailyReady()) return null; const r = DAILY[S.dayN % 7]; S.day = today(); S.dayN++; S.coins += r.coins || 0; S.chests += r.chest || 0; save(true); return r; }
export const nextGoal = () => { const h = HEROES.find((q, i) => !heroOpen(i)); return h; };
export const worldOf = L => Math.floor((L - 1) / 10) % WORLDS.length;
