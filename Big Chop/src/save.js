// Progress: one compact object saved through lib. If loading fails, that session never overwrites stored progress.
import { BAYS, PADS, GEAR, OUTFITS, GIFTS, ORDERS, ALBUM, ALBUM_PEARLS, FISH, STARS, needXp } from './data.js';
export let S;
let canSave = false, busy = false, again = false, dirty = false, timer = 0;
export const newBay = () => ({ b: PADS.map(() => 0), paid: {}, ren: 0, served: 0, star: 0 });
export const fresh = () => ({ v: 1, cash: 0, pearls: 0, xp: 0, lvl: 1, bay: 0, bays: [newBay()], gear: {}, album: {}, got: {}, fish: 0, served: 0, fit: 'acorn', fits: ['acorn'], veg: 0, days: 0, lastDay: 0, gift: 0, giftDay: 0, od: 0, orders: [], chest: 0, leg: 0, last: Date.now(), sfx: 1, mus: 1, tip: 0, best: 0 });
S = fresh();
// While away pay waits to be collected the clock stays put, so closing the game cannot lose it
let hold = false; export const holdClock = v => { hold = v; };
export const today = (t = Date.now()) => { const d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 60000) / 864e5); };
export const touch = () => { dirty = true; };

export async function load(play) {
  if (!play) return;
  try {
    const r = await lib.getUserGameState(); if (r && r.success === false) throw 0;
    const d = r && r.state; if (d && d.v === 1) { S = Object.assign(fresh(), d); S.bays.forEach(b => { while (b.b.length < PADS.length) b.b.push(0); b.paid = b.paid || {}; }); }
    canSave = true;
  } catch (e) { canSave = false; }
  S.bay = Math.min(S.bay, S.bays.length - 1);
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
export const built = (bay, k, s) => PADS.reduce((n, p, i) => n + (S.bays[bay].b[i] && p.k === k && (s === undefined || p.s === s) ? 1 : 0), 0);
export const netLevel = () => S.bays.reduce((n, _, i) => n + built(i, 'net'), 0);
const baseCap = () => 20 + 16 * netLevel();
export const netCap = () => Math.round(baseCap() * (1 + .12 * gear('pack')));
// Slices that fall with one cut: about a fifth of a load, more with a sharper knife
export const perCut = (bay, s) => Math.max(5, Math.round(baseCap() * .2 * (1 + .4 * built(bay, 'blade', s))));
export const matCap = () => 50 + Math.round(baseCap() * 3);
export const frenzyLen = () => 4.5 * (1 + .12 * gear('kite'));
export const wheelRate = bay => 1.5 * (1 + .3 * bay);
export const legends = () => BAYS.reduce((n, b) => n + (S.album[b.fish[4].id] ? 1 : 0), 0);
export const mastery = () => Object.keys(S.got).reduce((n, k) => n + S.got[k], 0);
export const cashMult = () => (1 + .06 * gear('tips')) * (1 + .01 * mastery()) * (window.gameConfig && window.gameConfig.cashScale || 1);
export const price = (bay, s) => BAYS[bay].price[s] * (1 + .5 * built(bay, 'price', s)) * (1 + .1 * S.bays[bay].ren) * cashMult();
export const crewLoad = (bay, s) => Math.round((8 + 4 * bay) * [1, 1.4, 1.4, 2.2][s]);
export const cookRate = (bay, s) => [1.6, 4, 9][built(bay, 'cook', s)] * (1 + .3 * bay);
export const crewSpeed = () => 4.2 * (1 + .08 * gear('crew'));
// Earnings per second of a kitchen that runs itself (needs a porter and a counter belt).
export function autoRate(bay) {
  let r = 0; for (let s = 0; s < 4; s++) if (built(bay, 'belt', s)) r += Math.min(built(bay, 'fisher', s) * crewLoad(bay, s) / ([9, 11, 9, 16][s] + (built(bay, 'auto', s === 3 ? 1 : s) ? 0 : 2.5)) * crewSpeed() / 4.2 + (built(bay, 'wheel', s) && built(bay, 'auto', s) ? wheelRate(bay) : 0), cookRate(bay, s)) * price(bay, s);
  return r;
}
export const awayHours = () => 2 + gear('night');
export function awayPay() {
  const sec = Math.max(0, Math.min((Date.now() - S.last) / 1000, awayHours() * 3600)); let r = 0; S.bays.forEach((_, i) => r += autoRate(i));
  return { sec, cash: Math.floor(sec * r * .25) };
}
export const floorXp = () => needXp(S.lvl);
export function addXp(n) { S.xp += n; }

// A new local day: refresh the three orders, count the visit.
export function newDay() {
  const d = today(); if (S.od === d) return false; if (d < S.od) return false;
  S.od = d; S.days++; S.chest = 0; const pool = ORDERS.map((_, i) => i).filter(i => S.lvl > 3 || i !== 5), out = []; let r = d * 7919 % 9973;
  while (out.length < 3) { r = (r * 31 + 17) % 9973; const i = pool.splice(r % pool.length, 1)[0]; out.push({ i, n: ORDERS[i].n(S.lvl), c: 0, d: 0 }); }
  S.orders = out; dirty = true; return true;
}
export const order = (k, n = 1) => { for (const o of S.orders) if (ORDERS[o.i].k === k && o.c < o.n) { o.c = Math.min(o.n, o.c + n); dirty = true; if (o.c >= o.n) return true; } return false; };
export const orderPearls = i => [2, 3, 4][i], CHEST = 8;
export const giftReady = () => S.giftDay < today();
export const giftCash = m => Math.max(40 * m, Math.round(m * 60 * Math.max(...S.bays.map((_, i) => autoRate(i)))));
export function takeGift() { if (!giftReady()) return null; const g = GIFTS[S.gift % 7]; S.gift++; S.giftDay = today(); const cash = g.m ? giftCash(g.m) : 0; S.cash += cash; S.pearls += g.p || 0; dirty = true; return { cash, pearls: g.p || 0 }; }
// One champion vegetable a day, moving between the gardens the player has opened.
export const legendBay = (d = today()) => d % S.bays.length;
export const legendHere = bay => S.leg !== today() && legendBay() === bay;
export const albumTier = id => { const t = ALBUM[FISH[id].tier], n = S.album[id] || 0; return t.filter(x => n >= x).length; };
export const albumReady = id => albumTier(id) > (S.got[id] || 0);
export function claimAlbum(id) { let p = 0; while (albumReady(id)) { p += ALBUM_PEARLS[FISH[id].tier][S.got[id] || 0]; S.got[id] = (S.got[id] || 0) + 1; } S.pearls += p; dirty = true; return p; }
export const fitOpen = o => S.fits.includes(o.id) || (o.days && S.days >= o.days) || (o.legends && legends() >= o.legends);
export const gearCost = g => g.cost(gear(g.k));
export function dots() {
  return { orders: S.orders.some(o => o.c >= o.n && !o.d) || (S.orders.length && S.orders.every(o => o.d) && !S.chest) || giftReady(), album: Object.keys(S.album).some(albumReady), gear: GEAR.some(g => gear(g.k) < g.max && S.pearls >= gearCost(g)), map: S.bays.some((b, i) => b.star < STARS.length && b.served >= STARS[b.star]) };
}
