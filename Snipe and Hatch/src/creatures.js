// Blocky models built from the recipes in data.js: animals, eggs, the ranger, rifles, the dart and dice.
import { Geo } from './kit.js';
import { SPECIES } from './data.js';
const DARK = '#1d1a2b';
function eyes(g, w, y, z, s, glow) { g.pair(w * .27, y, z + .01, s, s * 1.35, .08, glow || DARK, { k: glow ? 2 : 4 }); if (!glow) g.pair(w * .27 + s * .18, y + s * .36, z + .06, s * .4, s * .4, .04, '#ffffff', { k: 4 }); }
function quad(g, m) {
  const [bw, bh, bl] = m.b, [lw, lh] = m.l, by = lh + bh / 2, k = m.glow ? 2 : 0, top = lh + bh, hop = m.hop ? .5 : .75, lc = m.lc || m.c;
  g.pair(bw / 2 - lw / 2, lh / 2, bl / 2 - lw * .6, lw, lh, lw, lc, { leg: [lh, bl / 2 - lw * .6, hop, 0] }); g.pair(-(bw / 2 - lw / 2), lh / 2, -bl / 2 + lw * .6, lw, lh, lw, lc, { leg: [lh, -bl / 2 + lw * .6, hop, 0] });
  g.box(0, by, 0, bw, bh, bl, m.c); if (!m.wool && !m.shell) g.box(0, lh + bh * .22, 0, bw + .04, bh * .4, bl * .8, m.glow ? m.c : m.c2 === DARK ? m.c : m.pat ? m.c : m.c2);
  if (m.wool) { for (let i = 0; i < 3; i++) g.box(0, by + .08, (i - 1) * bl * .34, bw + .22, bh + .22 + (i === 1 ? .14 : 0), bl * .3, i === 1 ? m.c : m.c3); }
  let hy = top + m.h[1] * .22, hz = bl / 2 + m.h[2] * .3;
  if (m.n) { const [nw, nh] = m.n; g.box(0, top + nh / 2 - .3, bl / 2 - nw * .35, nw, nh + .6, nw, m.c); hy = top + nh + m.h[1] * .1; hz = bl / 2 + m.h[2] * .15; if (m.pat === 'spot') for (let i = 0; i < 3; i++) g.box((i % 2 - .5) * .1, top + i * nh * .3, bl / 2 - nw * .35, nw + .06, .22, nw + .06, m.c2); if (m.mane === 'ridge' || m.mane === 'rain' || m.mane === 'spike') for (let i = 0; i < 4; i++) g.box(0, top + nh * (i + .4) / 4, bl / 2 - nw * .95, m.mane === 'spike' ? .16 : .26, nh / 4 - .02, .3, m.mane === 'rain' ? ['#ff6fae', '#ffd23f', '#5fe08a', '#5cc8ff'][i] : m.c2, { k }); }
  const [hw, hh, hd] = m.h, hc = m.hc || m.c, F = hz + hd / 2; g.box(0, hy, hz, hw, hh, hd, hc);
  if (m.sn) { const [sw, sh, sd] = m.sn; g.box(0, hy - hh / 2 + sh / 2 + .04, F + sd / 2, sw, sh, sd, m.sc || m.c2); g.box(0, hy - hh / 2 + sh * .8 + .04, F + sd, sw * .5, sh * .35, .1, m.t === 'pig' ? m.c2 : DARK); } else if (!m.trunk && !m.gill) g.box(0, hy - hh * .2, F + .02, .2, .14, .1, m.glow ? m.c2 : '#ff7d9a');
  eyes(g, hw, hy + hh * (m.sn ? .16 : .06), F, Math.min(.22, hw * .19), m.glow ? m.c3 : 0);
  const HT = hy + hh / 2, ec = m.hc || m.c;
  if (m.ear === 'long') { g.pair(hw * .26, HT + .5, hz - .05, .26, 1.1, .16, ec, { r: [0, 0, -.12] }); g.pair(hw * .26, HT + .5, hz + .04, .13, .8, .02 + .1, m.c2, { r: [0, 0, -.12], k }); }
  if (m.ear === 'round') { g.pair(hw * .42, HT + .08, hz - .1, .34, .36, .18, ec); g.pair(hw * .42, HT + .07, hz, .18, .2, .04, m.c2, { k }); }
  if (m.ear === 'point') { g.pair(hw * .33, HT + .12, hz - .1, .3, .26, .2, ec); g.pair(hw * .37, HT + .34, hz - .1, .17, .22, .16, m.lc && !m.glow ? m.lc : k ? m.c2 : ec, { k }); }
  if (m.ear === 'flop') g.pair(hw * .62, hy + hh * .22, hz - .15, .42, .18, .26, ec, { r: [0, 0, -.35] });
  if (m.ear === 'big') { g.pair(hw * .78, hy + .05, hz - .3, .85, 1.25, .16, ec, { r: [0, -.35, 0] }); g.pair(hw * .8, hy + .05, hz - .21, .55, .9, .04, m.c2, { r: [0, -.35, 0] }); }
  const a = m.c3;
  if (m.horn === 'antler') for (const [x, y, w, h] of [[.24, .4, .14, .8], [.5, .72, .5, .14], [.72, 1, .14, .5], [.4, 1.12, .14, .4], [.95, .82, .3, .12]]) g.pair(x, HT + y, hz - .1, w, h, .14, a, { k: m.glow ? 2 : 0 });
  if (m.horn === 'nub') g.pair(hw * .22, HT + .16, hz - .1, .13, .34, .13, m.pat === 'spot' && m.n ? m.c2 : '#fff1d0');
  if (m.horn === 'bull') { g.pair(hw * .66, HT - .12, hz, .5, .22, .22, a); g.pair(hw * .66 + .24, HT + .16, hz, .18, .46, .18, a, { k }); }
  if (m.horn === 'tusk') g.pair(hw * .3, hy - hh * .35, F + .28, .12, .14, .5, a, { r: [-.5, 0, 0] });
  if (m.horn === 'bigtusk') { g.pair(hw * .42, hy - hh * .42, F + .3, .2, .2, .8, a); g.pair(hw * .42, hy - hh * .2, F + .74, .17, .6, .17, a); }
  if (m.horn === 'uni') { g.box(0, HT + .22, F - .22, .22, .44, .22, '#ffd23f', { k: 2 }); g.box(0, HT + .6, F - .22, .13, .4, .13, '#fff2a0', { k: 2 }); }
  if (m.horn === 'rhino') { g.box(0, hy + hh * .3, F, .3, .7, .3, a, { r: [.3, 0, 0], k }); g.box(0, HT + .1, F - .55, .22, .36, .22, a); }
  if (m.horn === 'swept') g.pair(hw * .32, HT + .16, hz - .35, .18, .2, .85, a, { r: [.5, 0, 0], k: 2 });
  if (m.trunk) { g.box(0, hy - .15, F + .18, .46, .7, .42, m.c); g.box(0, hy - .75, F + .3, .36, .7, .34, m.c); g.box(0, hy - 1.05, F + .52, .32, .26, .5, m.c); }
  if (m.mane === 'full') { g.box(0, hy - .02, hz - .22, hw + .6, hh + .6, hd * .62, m.c3); g.box(0, hy - .2, hz - .5, hw + .3, hh + .3, .6, '#8a3a16'); }
  if ((m.mane === 'ridge' || m.mane === 'spike') && !(m.n && m.mane === 'ridge')) for (let i = 0; i < 4; i++) g.box(0, top + (m.mane === 'spike' ? .18 : .08), bl * (.36 - i * .24), .2, m.mane === 'spike' ? .5 - i * .06 : .26, m.mane === 'spike' ? .28 : bl * .22, k || m.mane === 'spike' ? m.c2 : m.c2, { k, r: m.mane === 'spike' ? [.78, 0, 0] : undefined });
  if (m.mane === 'rain') g.box(0, HT + .08, hz - .1, .3, .24, hd * .8, '#c78bff');
  if (m.pat === 'stripe') for (let i = 0; i < 4; i++) g.box(0, by + bh * .06, bl * (.36 - i * .24), bw + .05, bh * .92, bl * .09, m.c2, { k });
  if (m.pat === 'spot' && !(m.n && !m.wool && m.horn !== 'nub')) for (const [x, y, z, s] of [[1, .15, .3, .5], [1, -.1, -.25, .42], [-1, .1, -.05, .55], [-1, -.12, .32, .34], [0, 1, .1, .5], [0, 1, -.32, .4]]) x ? g.box(x * bw / 2, by + y * bh, z * bl, .06, s, s, m.c2, { k }) : g.box(.12, top, z * bl, s, .06, s, m.c2, { k });
  if (m.pat === 'crack') for (const [x, y, z, h, d] of [[1, .1, .28, .12, .9], [1, -.12, -.1, .5, .12], [-1, .14, .1, .12, 1], [-1, -.1, -.28, .5, .12], [1, .2, -.3, .12, .5]]) g.box(x * bw / 2, by + y * bh, z * bl, .05, h, d, m.c2, { k: 2 });
  if (m.shell) { g.box(0, top + .1, -.05, bw + .3, .3, bl + .1, m.c2); g.box(0, top + .42, -.05, bw * .85, .4, bl * .8, m.c2, { k: 0 }); g.box(0, top + .72, -.05, bw * .5, .26, bl * .48, m.shell > 1 ? m.c3 : '#4fbf77', { k: m.shell > 1 ? 2 : 0 }); if (m.shell > 1) { g.box(.35, top + .85, .35, .24, .7, .24, m.c3, { k: 2, r: [.3, 0, -.4] }); g.box(-.4, top + .8, -.35, .28, .8, .28, '#ff8fe0', { k: 2, r: [-.3, 0, .4] }); } }
  if (m.skirt) for (let i = 0; i < 4; i++) g.pair(bw / 2 + .02, lh + .05, bl * (.36 - i * .24), .12, .5 + (i % 2) * .18, bl * .2, m.c2);
  if (m.crest) g.box(0, HT + .16, hz - .15, hw * .7, .4, hd * .7, m.c2);
  if (m.gill) for (let i = 0; i < 3; i++) g.pair(hw * .62, hy + .35 - i * .3, hz - .2, .5, .14, .14, m.c2, { r: [0, 0, .5 - i * .5] });
  if (m.wing) { const f = m.wing === 'fin' ? .8 : 1.5, wc = m.wing === 'feather' ? '#ffffff' : m.c2, L = [top - .1, bw / 2, .8, 1]; for (let i = 0; i < 3; i++) g.pair(bw / 2 + f * (.2 + i * .32), top - .05 + i * .06, .1 - i * .12, f * .34, .12, 1.3 - i * .28, i === 2 && m.wing !== 'fin' ? m.c3 : wc, { leg: L, k: i === 2 ? k : 0 }); }
  const tz = -bl / 2, TL = [0, tz, .35, 2];
  if (m.tail === 'puff') g.box(0, by + .2, tz - .16, .46, .46, .4, m.wool ? m.c : m.c3, { leg: TL }); if (m.tail === 'thin') g.box(0, by + .1, tz - .1, .14, .8, .14, m.c, { leg: TL }); if (m.tail === 'curl') g.box(0, by + .25, tz - .14, .3, .3, .18, m.c2, { leg: TL });
  if (m.tail === 'tuft') { g.box(0, by + .1, tz - .12, .13, .9, .13, m.c, { leg: TL }); g.box(0, by - .4, tz - .12, .3, .34, .3, m.c3, { leg: TL }); }
  if (m.tail === 'bush') { g.box(0, by + .2, tz - .45, .46, .5, .95, m.c, { leg: TL, r: [.45, 0, 0] }); g.box(0, by + .6, tz - 1, .38, .42, .5, m.c2, { leg: TL, r: [.45, 0, 0], k }); }
  if (m.tail === 'long') { g.box(0, by, tz - .5, .34, .34, 1.1, m.c, { leg: TL }); g.box(0, by + .18, tz - 1.2, .24, .26, .7, m.c2, { leg: TL, k, r: [.3, 0, 0] }); }
  if (m.tail === 'fin') { g.box(0, by, tz - .4, .24, .34, .9, m.c, { leg: TL }); g.box(0, by + .1, tz - .95, .12, .95, .6, m.c2, { leg: TL }); }
  if (m.tail === 'rain') ['#ff6fae', '#ffd23f', '#5cc8ff'].forEach((c, i) => g.box((i - 1) * .16, by - .1, tz - .2, .15, 1.1, .3, c, { leg: TL }));
}
function bird(g, m) {
  const [bw, bh, bl] = m.b, y0 = m.l, by = y0 + bh / 2, k = m.glow ? 2 : 0; g.pair(bw * .24, y0 / 2, 0, m.up ? .4 : .16, y0, m.up ? .7 : .16, m.up ? m.c3 : m.c2 === '#ffffff' ? m.c3 : m.c2, { leg: [y0, 0, .7, 0] }); g.pair(bw * .24, .06, .15, .34, .12, .5, m.up ? m.c3 : '#ffb04a', { leg: [y0, 0, .7, 0] });
  g.box(0, by, 0, bw, bh, bl, m.c); g.box(0, by - .06, bl / 2, bw * .72, bh * .78, .08, m.c2); let hy = y0 + bh + .42, hz = m.up ? 0 : bl / 2 - .1;
  if (m.n) { g.box(0, y0 + bh + m.n / 2 - .3, bl / 2 - .2, .4, m.n + .5, .4, m.c); hy = y0 + bh + m.n + .15; hz = bl / 2; } g.box(0, hy, hz, .95, .85, .85, m.c); if (m.up) g.box(0, hy - .06, hz + .4, .72, .55, .1, m.c2);
  g.box(0, hy - .1, hz + .43 + m.beak[2] / 2, m.beak[0], m.beak[1], m.beak[2], m.up ? m.c3 : m.glow ? m.c3 : m.c3); eyes(g, .95, hy + .1, hz + .44, .19, m.glow ? '#ffffff' : 0);
  const L = [by + bh * .3, bw / 2, .7, 1]; if (m.wing) for (let i = 0; i < 4; i++) g.pair(bw / 2 + .3 + i * .5, by + bh * .3 + i * .05, -.1 - i * .12, .54, .16, 1.5 - i * .2, i > 1 ? m.c2 : m.c, { leg: L, k: i > 1 ? 2 : 0 }); else g.pair(bw / 2 + .08, by, -.05, .18, bh * .75, bl * .7, m.up ? m.c : m.c2, { leg: [by + bh * .3, bw / 2, .3, 1] });
  if (m.wing) { for (let i = 0; i < 3; i++) g.box((i - 1) * .34, by + .1 + (i === 1 ? .15 : 0), -bl / 2 - .8, .26, .16, 1.7, i === 1 ? m.c3 : m.c2, { k: 2, r: [.25, (i - 1) * -.25, 0], leg: [0, -bl / 2, .3, 2] }); for (let i = 0; i < 3; i++) g.box(0, hy + .55, hz + .2 - i * .26, .14, .5 - i * .08, .16, m.c2, { k: 2 }); } else g.box(0, by + .1, -bl / 2 - .15, bw * .5, .24, .4, m.c, { leg: [0, -bl / 2, .4, 2] });
}
function crab(g, m) { g.box(0, .85, 0, 2.2, .9, 1.5, m.c); g.box(0, .6, .05, 2.0, .45, 1.54, m.c2); g.pair(.38, 1.55, .5, .14, .6, .14, m.c); g.pair(.38, 1.95, .52, .36, .4, .36, '#ffffff'); g.pair(.38, 1.96, .72, .18, .26, .06, DARK, { k: 4 }); for (let i = 0; i < 3; i++) g.pair(1.25, .32, .45 - i * .45, .22, .7, .2, m.c, { leg: [.7, .45 - i * .45, .5, 0], r: [0, 0, .25] }); g.pair(1.45, .95, .8, .5, .35, .5, m.c); g.pair(1.6, 1.25, 1.15, .62, .8, .55, m.c); g.pair(1.42, 1.75, 1.2, .2, .45, .4, m.c); g.pair(1.8, 1.72, 1.2, .2, .4, .4, m.c2); g.box(0, .8, .78, .5, .1, .05, DARK); }
function frog(g, m) { g.box(0, .95, 0, 1.7, 1.1, 1.7, m.c); g.box(0, .75, .1, 1.5, .6, 1.62, m.c2); g.pair(.5, 1.65, .4, .55, .5, .5, m.c); eyes(g, 1.9, 1.68, .66, .24); g.box(0, .98, .93, 1.1, .09, .06, DARK); g.pair(.62, 1, .92, .24, .16, .05, m.c3); g.pair(.95, .4, -.4, .5, .8, 1, m.c, { leg: [.8, -.4, .5, 0] }); g.pair(.75, .25, .75, .36, .5, .5, m.c, { leg: [.6, .7, .5, 0] }); for (const [x, z] of [[.3, -.2], [-.35, .1], [.1, -.6]]) g.box(x, 1.53, z, .34, .12, .34, m.c3); }
export function animal(i) { const g = new Geo(), m = SPECIES[i].m; ({ quad, bird, crab, frog })[m.t](g, m); return g.build(1); }
export const heights = i => { const m = SPECIES[i].m; return m.t === 'crab' ? 2.2 : m.t === 'frog' ? 2 : m.t === 'bird' ? m.l + m.b[1] + (m.n || 0) + 1 : m.l[1] + m.b[1] + (m.n ? m.n[1] : 0) + m.h[1] * .7 + (m.horn === 'antler' ? 1 : .3); };

// A stepped egg in the animal's own colours
export function egg(i) {
  const g = new Geo(), m = SPECIES[i].m, u = .22, R = 5.6, H = 14, inside = (x, y, z) => { if (y < 0 || y >= H) return false; const t = (y + .5) / H, k = t < .4 ? (.4 - t) / .44 : (t - .4) / .62; return Math.hypot(x, z) < R * Math.sqrt(Math.max(0, 1 - k * k)); };
  const h = (a, b, c) => { const v = Math.sin(a * 12.9 + b * 78.2 + c * 37.7 + i * 3.1) * 43758.5; return v - Math.floor(v); };
  for (let y = 0; y < H; y++) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { if (!inside(x, y, z)) continue; const skip = [inside(x + 1, y, z), inside(x - 1, y, z), inside(x, y + 1, z), inside(x, y - 1, z), inside(x, y, z + 1), inside(x, y, z - 1)].map((b, q) => b ? q : -1).filter(q => q >= 0); if (skip.length === 6) continue; const s = h(x >> 1, y >> 1, z >> 1), spot = s > .7; g.box(x * u, (y + .5) * u, z * u, u, u, u, spot ? m.c2 : s < .12 ? m.c3 : m.c, { skip, k: spot && m.glow ? 2 : 0 }); }
  return g.build(1);
}
// The ranger, seen mostly from behind. Origin at the feet, facing +z
export function ranger(f, coat) {
  const g = new Geo(), [c1, c2, sk, c4] = f.c, c = coat || c1; const leg = [.85, 0, .75, 0]; g.pair(.32, .42, 0, .5, .85, .56, c4, { leg }); g.pair(.32, .13, .08, .56, .28, .76, '#3b2a2a', { leg }); g.box(0, 1.42, 0, 1.3, 1.2, .78, c); g.box(0, .92, 0, 1.34, .22, .82, c2); g.box(0, 1.5, .4, .3, 1, .04, c2);
  g.box(0, 1.5, -.58, .92, .95, .42, c2); g.box(0, 1.92, -.6, 1, .24, .5, c4); g.pair(.28, 1.4, -.82, .24, .4, .1, '#ffd23f'); g.box(0, 2.1, 0, .98, .26, .84, '#fff2dc');
  g.box(0, 2.68, 0, 1.12, 1, 1, sk); g.pair(.26, 2.68, .51, .16, .26, .05, DARK); g.box(0, 2.4, .51, .3, .07, .04, '#a8543a');
  g.box(-.78, 1.55, .3, .4, .42, .95, c, { r: [-.15, .25, 0] }); g.box(.8, 1.55, .35, .4, .42, 1.05, c, { r: [-.15, -.35, 0] }); g.box(-.68, 1.62, .85, .38, .38, .34, sk); g.box(.55, 1.62, .95, .38, .38, .34, sk);
  const H = f.hat, hy = 3.2;
  if (H === 'cap') { g.box(0, hy, 0, 1.2, .3, 1.08, c1); g.box(0, hy + .22, -.05, .9, .2, .8, c1); g.box(0, hy - .08, .75, 1.1, .12, .5, c1); g.box(0, hy - .22, 0, 1.24, .22, 1.12, c4); g.pair(.28, hy - .2, .6, .4, .34, .14, '#7ff4ff', { k: 2 }); g.box(0, hy + .38, -.05, .2, .14, .2, c2); }
  if (H === 'frog') { g.box(0, hy - .1, -.05, 1.3, .6, 1.16, c1); g.box(0, 2.6, -.5, 1.3, 1, .24, c1); g.pair(.38, hy + .36, .15, .46, .46, .46, c1); g.pair(.38, hy + .38, .39, .26, .3, .06, '#ffffff'); g.pair(.38, hy + .38, .43, .13, .2, .05, DARK); }
  if (H === 'chef') { g.box(0, hy, 0, 1.18, .34, 1.06, '#ffffff'); g.box(0, hy + .45, 0, 1.4, .6, 1.25, '#ffffff'); g.box(.2, hy + .82, 0, .8, .24, .8, '#f1f4fa'); g.box(0, 2.08, 0, 1.06, .3, .92, c2); }
  if (H === 'dome') { g.box(0, 2.72, -.08, 1.4, 1.24, 1.06, c1); g.box(0, 2.7, .5, .9, .7, .1, '#8fe9ff', { k: 2 }); g.pair(.76, 2.7, 0, .16, .5, .5, c2); g.pair(.26, 1.6, -.95, .36, 1.2, .36, '#c9ced8'); g.pair(.26, 2.26, -.95, .2, .16, .2, '#ff5a4d'); }
  if (H === 'viking') { g.box(0, hy, 0, 1.26, .42, 1.12, c2); g.box(0, hy + .28, 0, .9, .26, .8, c2); g.box(0, hy, 0, .22, .5, 1.18, '#ffd23f'); g.pair(.8, hy + .08, 0, .42, .26, .26, '#fff1d0'); g.pair(.98, hy + .4, 0, .2, .5, .2, '#fff1d0'); g.box(0, 2.24, .5, .9, .46, .14, '#ff9a3c'); }
  if (H === 'wizard') { g.box(0, hy - .06, 0, 1.75, .14, 1.6, c1); g.box(0, hy + .16, 0, 1.2, .3, 1.06, c2); g.box(0, hy + .48, 0, .95, .4, .85, c1); g.box(0, hy + .84, -.06, .66, .4, .6, c1); g.box(.05, hy + 1.18, -.16, .38, .36, .36, c1); g.box(.12, hy + 1.45, -.26, .2, .24, .2, '#fff27a', { k: 2 }); g.box(0, 1.2, -.86, 1.2, 1.7, .08, c1); }
  if (H === 'robot') { g.box(0, 2.72, 0, 1.3, 1.14, 1.14, c1); g.box(0, 2.74, .56, 1.02, .4, .1, c2, { k: 2 }); g.box(0, hy + .3, 0, .12, .4, .12, c4); g.box(0, hy + .56, 0, .26, .24, .26, '#ff5a4d', { k: 2 }); g.pair(.72, 2.7, 0, .16, .4, .4, c4); g.pair(.26, 1.3, -.86, .28, .28, .1, c2, { k: 2 }); }
  if (H === 'crown') { g.box(0, hy - .02, 0, 1.24, .3, 1.12, c2); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.box(Math.sin(a) * .5, hy + .28, Math.cos(a) * .45, .26, .36, .26, c2); } g.box(0, hy + .02, .57, .22, .2, .06, '#ff3d6e', { k: 2 }); g.box(0, 1.2, -.84, 1.5, 1.9, .1, c1); g.box(0, .34, -.86, 1.56, .26, .2, '#ffffff'); g.box(0, 2.08, -.1, 1.4, .3, 1.05, '#ffffff'); }
  return g.build(1);
}
// Rifles point to +z, grip at the origin
export function rifle(r) {
  const g = new Geo(), [a, b, d] = r.c, L = r.len, w = r.fat ? .4 : .26, k = r.glow ? 2 : 0; g.box(0, 0, -.1, .3, .42, 1.1, a); g.box(0, -.08, -.85, .26, .4, .55, b); g.box(0, -.3, -1.05, .29, .5, .2, d); g.box(0, -.38, -.1, .2, .5, .24, d, { r: [.25, 0, 0] }); g.box(0, -.3, .4, .22, .34, .4, b);
  g.box(0, .06, .45 + L / 2, w, w, L, d); for (let i = 0; i < 3; i++) g.box(0, .06, .75 + i * L * .28, w + .12, w + .12, .16, i % 2 ? a : b, { k: i === 1 ? k : 0 }); g.box(0, .06, .45 + L, w + .2, w + .2, .36, a); g.box(0, .06, .64 + L, w * .7, w * .7, .02, k ? b : DARK, { k });
  g.box(0, .42, -.05, .14, .3, .5, d); g.box(0, .66, .05, .34, .34, 1, d); g.box(0, .66, .58, .46, .46, .2, b); g.box(0, .66, -.46, .42, .42, .16, b); g.box(0, .66, .69, .32, .32, .02, '#8ff6ff', { k: 2 }); if (r.glow) { g.pair(.2, .06, .1, .06, .16, .9, b, { k: 2 }); g.pair(w * .5 + .16, .06, L * .7, .3, .06, .7, b, { k: 2 }); }
  return g.build();
}
export function dart() { const g = new Geo(); g.box(0, 0, 0, .3, .3, 1.5, '#ff8a2b'); g.box(0, 0, .3, .36, .36, .22, '#fff3da'); g.box(0, 0, .95, .5, .5, .26, '#3dffe0', { k: 2 }); g.box(0, 0, 1.14, .3, .3, .16, '#ffffff', { k: 2 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; g.box(Math.cos(a) * .3, Math.sin(a) * .3, -.62, .1, .46, .56, i % 2 ? '#ff4d6d' : '#ffd23f', { r: [0, 0, a - 1.57] }); } return g.build(); }
const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
export function die(kind) { const g = new Geo(), c = ['#ffffff', '#ffc21f', '#ffffff'][kind], p = '#27213f'; g.box(0, 0, 0, 1.3, 1.3, 1.3, c, { k: kind === 1 ? 2 : 0 }); [[2, 1, 5], [2, -1, 2], [0, 1, 3], [0, -1, 4], [1, 1, 6], [1, -1, 1]].forEach(([ax, s, n]) => PIP[n].forEach(([u, v]) => { const q = [0, 0, 0], z = [.24, .24, .24]; q[ax] = s * .65; q[(ax + 1) % 3] = u * .36; q[(ax + 2) % 3] = v * .36; z[ax] = .05; g.box(q[0], q[1], q[2], z[0], z[1], z[2], p); })); return g.build(1); }
export function cloudBlock() { const g = new Geo(), c = '#4a4568'; g.box(0, 0, 0, 2.2, .9, 1, c); g.box(-.3, .5, 0, 1.2, .7, .9, '#5d5780'); g.box(.6, .35, 0, .8, .6, .8, '#5d5780'); g.box(.1, -.75, .1, .3, .7, .2, '#ffe45c', { k: 2, r: [0, 0, .5] }); g.box(-.1, -1.2, .1, .26, .6, .2, '#ffe45c', { k: 2, r: [0, 0, .3] }); eyes(g, 1.2, .05, .5, .2); return g.build(1); }
export function glider() { const g = new Geo(); ['#ff5a4d', '#ffffff', '#ffb52e', '#ffffff', '#ff5a4d'].forEach((c, i) => g.box((i - 2) * .95, 2.2 - Math.abs(i - 2) * .32, 0, .97, .3, 2, c, { r: [0, 0, -(i - 2) * .3] })); g.pair(1.1, .9, 0, .06, 2.3, .06, '#ffffff', { r: [0, 0, -.62] }); return g.build(); }

// The daily gift: a box and its lid, drawn apart so the lid can fly off. Day seven is golden
export function giftBox(lid, gold) {
  const g = new Geo(), [a, b, r, r2] = gold ? ['#ffc22e', '#ffd96a', '#ff4f7d', '#ff86a6'] : ['#ff4f7d', '#ff7a9d', '#ffe45c', '#fff3a8'];
  if (lid) { g.box(0, .3, 0, 3.5, .7, 3.5, b); g.box(0, .33, 0, 3.6, .74, .8, r); g.box(0, .31, 0, .8, .78, 3.6, r); for (const s of [-1, 1]) { g.box(s * .78, 1.12, 0, 1.25, .34, .62, r2, { r: [0, 0, s * .55] }); g.box(s * 1.2, .92, 0, .34, .62, .6, r); g.box(s * .55, .82, .5, .95, .18, .5, r, { r: [0, -s * .5, -s * .1] }); } g.box(0, .98, 0, .6, .56, .72, r); return g.build(); }
  const T = 2.5; for (const s of [-1, 1]) { g.box(s * 1.45, T / 2, 0, .3, T, 3.2, a); g.box(0, T / 2, s * 1.45, 2.6, T, .3, a); g.box(s * 1.47, T / 2, 0, .34, T - .02, .76, r); g.box(0, T / 2, s * 1.47, .76, T - .02, .34, r); } g.box(0, .15, 0, 2.6, .3, 2.6, a); g.box(0, 1.5, 0, 2.56, .1, 2.56, '#fff6b0', { k: 2 });
  for (const [x, z] of [[-1, .9], [1, -.8], [-.9, -1]]) { g.box(x, .9, 1.62, .3, .3, .05, '#ffffff'); g.box(x * .9, 1.8, -1.62, .3, .3, .05, '#ffffff'); g.box(1.62, .9 + z * .5, z, .05, .3, .3, '#ffffff'); g.box(-1.62, 1.1 - z * .5, z, .05, .3, .3, '#ffffff'); } return g.build();
}
