// Progress: one compact object saved through lib. If loading fails, that session never overwrites stored progress.
import { REALMS, PADS, GEAR, OUTFITS, GIFTS, ORDERS, BOOK, NEED, BOOKPAY, STARS, SKILLS, needXp } from './data.js';
export let S;
let canSave = false, busy = false, again = false, dirty = false, timer = 0;
export const newRealm = () => ({ b: PADS.map(() => 0), paid: {}, t: {}, dec: {}, wave: 1, best: 0, star: 0, ren: 0, boss: 0, falls: 0 });
export const fresh = () => ({ v: 1, cash: 0, rubies: 0, xp: 0, lvl: 1, realm: 0, realms: [newRealm()], gear: {}, book: {}, got: {}, kills: 0, waves: 0, skill: 'slam', fit: 'king', fits: ['king'], days: 0, lastDay: 0, gift: 0, giftDay: 0, od: 0, orders: [], chest: 0, last: Date.now(), sfx: 1, mus: 1, best: 0 });
S = fresh();
// While away pay waits to be collected the clock stays put, so closing the game cannot lose it
let hold = false; export const holdClock = v => { hold = v; };
export const today = (t = Date.now()) => { const d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 60000) / 864e5); };
export const touch = () => { dirty = true; };
export async function load(play) {
  if (!play) return;
  try {
    const r = await lib.getUserGameState(); if (r && r.success === false) throw 0;
    const d = r && r.state; if (d && d.v === 1) { S = Object.assign(fresh(), d); S.realms = S.realms.map(q => { const o = Object.assign(newRealm(), q); while (o.b.length < PADS.length) o.b.push(0); return o; }); }
    canSave = true;
  } catch (e) { canSave = false; }
  S.realm = Math.min(S.realm, S.realms.length - 1);
}
export const loadFailed = () => !canSave;
export async function save() {
  if (!canSave || !dirty) return; if (busy) { again = true; return; }
  busy = true; dirty = false; if (!hold) S.last = Date.now();
  try { const r = await lib.saveUserGameState(JSON.parse(JSON.stringify(S))); if (r && r.success === false) throw 0; } catch (e) { dirty = true; }
  busy = false; if (again) { again = false; save(); }
}
export function saveTick(dt) { timer += dt; if (timer > 12) { timer = 0; dirty = true; save(); } }

export const gear = k => S.gear[k] || 0;
// How many pads of a kind are finished: for towers and barricades this is the level of one gate's piece.
// PADS count gates in the order the roads open, which differs per realm, while g is the real gate
export const built = (r, k, g, s) => { const b = S.realms[r].b; let n = 0; for (let i = 0; i < PADS.length; i++) if (b[i]) { const p = PADS[i]; if (p.k === k && (g === undefined || REALMS[r].open[p.g] === g) && (s === undefined || p.s === s)) n++; } return n; };
export const stars = () => Object.keys(S.got).reduce((n, k) => n + S.got[k], 0);
export const coinMult = () => (1 + .06 * gear('purse')) * (1 + .01 * stars()) * (window.gameConfig && window.gameConfig.coinScale || 1);
// Coins per second a realm keeps earning by itself while the player is elsewhere
export const autoRate = r => { let n = 0; for (let g = 0; g < 4; g++) for (let s = 0; s < 2; s++) n += [0, .12, .3, .7][built(r, 'tower', g, s)]; return (n + .8 * built(r, 'mine') + .25 * built(r, 'squire')) * REALMS[r].price * (1 + .1 * S.realms[r].ren) * coinMult() * 4; };
export const awayHours = () => 2 + gear('night');
export function awayPay() { const sec = Math.max(0, Math.min((Date.now() - S.last) / 1000, awayHours() * 3600)); let r = 0; S.realms.forEach((_, i) => { r += autoRate(i); }); return { sec, cash: Math.floor(sec * r * .25) }; }
export const floorXp = () => needXp(S.lvl);
export function newDay() {
  const d = today(); if (S.od >= d) return false;
  S.od = d; S.days++; S.chest = 0; const pool = ORDERS.map((_, i) => i), out = []; let r = d * 7919 % 9973;
  while (out.length < 3) { r = (r * 31 + 17) % 9973; const i = pool.splice(r % pool.length, 1)[0]; out.push({ i, n: Math.floor(ORDERS[i].n(S.lvl)), c: 0, d: 0 }); }
  S.orders = out; dirty = true; return true;
}
export const order = (k, n = 1) => { for (const o of S.orders) if (ORDERS[o.i].k === k && o.c < o.n) { o.c = Math.min(o.n, o.c + n); dirty = true; if (o.c >= o.n) return true; } return false; };
export const orderPay = i => [2, 3, 4][i], CHESTPAY = 8;
export const giftReady = () => S.giftDay < today();
export const giftCash = m => { let b = 0; S.realms.forEach((_, i) => { b = Math.max(b, autoRate(i)); }); return Math.max(20 * m, Math.round(m * 45 * b)); };
export function takeGift() { if (!giftReady()) return null; const g = GIFTS[S.gift % 7], cash = g.m ? giftCash(g.m) : 0; S.gift++; S.giftDay = today(); S.cash += cash; S.rubies += g.r || 0; dirty = true; return { cash, rubies: g.r || 0 }; }
export const bookTier = b => NEED[b.t].filter(x => (S.book[b.id] || 0) >= x).length;
export const bookReady = b => bookTier(b) > (S.got[b.id] || 0);
export function claimBook(b) { let p = 0; while (bookReady(b)) { p += BOOKPAY[b.t][S.got[b.id] || 0]; S.got[b.id] = (S.got[b.id] || 0) + 1; } S.rubies += p; dirty = true; return p; }
export const bosses = () => REALMS.reduce((n, _, i) => n + (S.book['b' + i] ? 1 : 0), 0);
export const fitOpen = o => S.fits.includes(o.id) || !!(o.days && S.days >= o.days) || !!(o.bosses && bosses() >= o.bosses);
export const skillOpen = k => bosses() >= SKILLS.find(s => s.id === k).need;
export const gearCost = g => g.cost(gear(g.k));
export function dots() {
  return { orders: S.orders.some(o => o.c >= o.n && !o.d) || (S.orders.length > 0 && S.orders.every(o => o.d) && !S.chest) || giftReady(), book: BOOK.some(bookReady), gear: GEAR.some(g => gear(g.k) < g.max && S.rubies >= gearCost(g)), map: S.realms.length < REALMS.length && S.realms[S.realms.length - 1].boss > 0 };
}
export { STARS };
