// Each pier owns its stock and crew. Inactive docks continue producing.
export const ports = [
  ['Spruce Bay', 'Salmon', 0, 5, '#1685bf', '#ff644e', '#135b74'],
  ['Emerald Inlet', 'Crab', 380, 11, '#108d91', '#f94337', '#165862'],
  ['Sunset Strait', 'Tuna', 380, 22, '#476abb', '#668afa', '#383a77'],
  ['Pearl Lagoon', 'Prawn', 6400, 42, '#128daf', '#ff7184', '#16637d'],
  ['Aurora Point', 'Kingfish', 32000, 85, '#504191', '#ffbf30', '#342d6d'],
];
export const names = ['Fisher', 'Grill', 'Belt'];
export const costs = [
  [5, 22, 55],
  [8, 24, 60],
  [16, 45, 95],
];
export const price = (p, i) => costs[i][p.lv[i]] * ports[p.id][3];
export const capacity = (s) => 10 + 4 * s.pack + 2 * (s.gear?.[1] || 0);
export const day = () => Math.floor(Date.now() / 86400000);
export function pier(id) {
  return {
    id,
    kitchen: id === 0,
    lv: [0, 0, 0],
    raw: 0,
    done: 0,
    fish: 0,
    cook: 0,
    sell: 0,
    served: 0,
    bag: 0,
    plates: 0,
  };
}
export function fresh() {
  return {
    version: 1,
    coins: 0,
    total: 0,
    pack: 0,
    current: 0,
    docks: [pier(0)],
    day: day(),
    count: 0,
    claimed: false,
    stars: 0,
    chain: 0,
    boost: 0,
    mute: false,
  };
}
export function daily(s) {
  const k = s.day % 3;
  return [k, ['Catch 60 by hand', 'Serve 90 dishes', 'Grill 120 portions'][k], [60, 90, 120][k]];
}
export function record(s, k, n = 1) {
  if (s.day !== day()) {
    s.day = day();
    s.count = 0;
    s.claimed = false;
  }
  if (daily(s)[0] === k) s.count += n;
}
export function sale(s, p, manual, region = s) {
  let value = ports[p.id][3] * (manual ? 2 : 1) * (region.boost > 0 ? 2 : 1);
  value = Math.round(
    value * (p.recipe ? 1.5 : 1) * (manual ? 1 + Math.min(0.5, (s.rank - 1) * 0.025) : 1),
  );
  s.coins += value;
  s.total++;
  p.served++;
  record(s, 1);
  if (manual) p.hand = (p.hand || 0) + 1;
  if (manual && ++s.chain >= (s.region === 1 ? 12 : 18)) {
    s.chain = 0;
    s.boost = s.region === 1 ? 20 : 15;
  }
  return value;
}
export function step(s, p, dt, hot, fx, region = s, pickup = hot) {
  if (!p.kitchen) return;
  let [crew, fire, belt] = p.lv;
  p.supply ??= 0;
  p.feed ??= 0;
  p.casts ??= 0;
  if (crew && p.supply < 30 && (p.fish += dt * crew * 0.57) >= 1) {
    p.fish--;
    p.supply++;
    p.casts++;
    fx('fish');
  }
  // Track actual items on both lanes, including half-finished trips in saved games.
  if (belt) {
    p.inbound ??= [];
    p.outbound ??= [];
    const travel = dt * (0.68 + 0.21 * belt);
    p.beltTime = (p.beltTime || 0) + travel;
    for (let i = 0; i < p.inbound.length; i++) p.inbound[i] += travel;
    if (p.inbound[0] >= 1 && p.raw < 48) {
      p.inbound.shift();
      p.raw++;
      fx('feed');
    }
    p.feed = Math.max(0, p.feed - dt);
    if (p.supply && p.raw + p.inbound.length < 48 && !p.feed) {
      p.supply--;
      p.inbound.push(0);
      p.feed = 1 / (0.64 * belt + 0.44);
      fx('load');
    }
    for (let i = 0; i < p.outbound.length; i++) p.outbound[i] += travel;
    if (p.outbound[0] >= 1) {
      p.outbound.shift();
      fx('sell', sale(s, p, false, region));
    }
  }
  if (
    p.raw &&
    p.done < 48 &&
    (p.cook +=
      dt *
      (1.65 + 0.35 * (s.gear?.[2] || 0) + 1.05 * fire) *
      (hot ? 2 : 1) *
      (region.docks[3]?.lights === 3 ? 1.5 : 1)) >= 1
  ) {
    p.cook--;
    p.raw--;
    p.done++;
    record(s, 2);
    fx('cook');
  }
  if (belt) {
    // Leave a small pickup stack while local orders need hand service.
    const local = p === s.docks[s.current];
    const reserve = local && p.lights < 3 ? 2 : 0;
    p.sell = Math.max(0, p.sell - dt);
    if (!p.sell && p.done > reserve && (!pickup || p.plates + p.bag >= capacity(s))) {
      p.done--;
      p.outbound.push(0);
      p.sell = 1 / (0.84 * belt + 0.36);
      fx('dispatch');
    }
  }
}

// World coordinates for the home pier and the four spokes.
export const islands = [
  [0, 0],
  [1800, 0],
  [-1800, 0],
  [0, 1880],
  [0, -1880],
];
export const gates = [-1, 4, 7, 8, 9];
export const opposite = [0, 2, 1, 4, 3];
export const landing = [
  [0, 0],
  [1740, 592],
  [-1390, 592],
  [75, 2210],
  [75, -885],
];
export const colorsByPort = ['#48d2dc', '#2bcc92', '#ff904f', '#fc82b5', '#ab98ff'];

// Keep three significant digits. Truncation avoids promising unearned money.
const units = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function cash(value) {
  const amount = Math.floor(value);
  if (amount < 1000) return String(amount);
  let tier = 1;
  while (amount >= 1000 ** (tier + 1) && tier < units.length) tier++;
  if (tier === units.length) return amount.toExponential(0).replace('+', '');
  const unit = 1000 ** tier;
  const scale = amount >= 100 * unit ? 1 : amount >= 10 * unit ? 10 : 100;
  return Math.floor(amount / (unit / scale)) / scale + units[tier];
}
