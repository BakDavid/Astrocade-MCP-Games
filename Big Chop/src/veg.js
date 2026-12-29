// Giant vegetables. One profile function per kind gives the body, the outline of every cut and the shape of the small slices;
// the cut face is painted on a canvas and shared by the big cut and the slices.
import { Kit, toon, patch, ramp, inkMat, INK } from './kit.js';
const T = window.THREE, { sin, cos, PI, max, min, abs, pow, sqrt, floor } = Math, TAU = PI * 2;
const round = (u, p = 2) => pow(max(0, 1 - pow(abs(2 * u - 1), p)), 1 / p), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// L = length, R = radius, r(u, a) = share of the radius at u (0 = front, 1 = stem) and angle a
const SHAPE = {
  cucumber: { L: 11, R: 2.05, r: (u, a) => round(u, 7) * (1 + .025 * cos(a * 7)) }, tomato: { L: 5.6, R: 2.95, r: (u, a) => round(u, 2.3) * (1 + .045 * cos(a * 6) * sm(.35, 1, u)) }, carrot: { L: 11, R: 2.3, r: (u, a) => (.34 + .66 * pow(u, .75)) * min(1, round(u, 9) * 1.02) * (1 + .02 * sin(u * 60)) },
  mushroom: { L: 5, R: 2.5, r: u => u < .55 ? round(u / 1.1, 2.4) : mix(1, .42, sm(.55, .66, u)) * (u > .93 ? 1 - (u - .93) * 5 : 1) }, pepper: { L: 6.6, R: 2.7, r: (u, a) => round(u, 4) * (.8 + .2 * u) * (1 + .1 * cos(a * 4)) }, avocado: { L: 7.4, R: 2.65, r: u => round(u, 2.6) * mix(1, .62, sm(.35, .95, u)) },
  corn: { L: 10.5, R: 1.95, r: (u, a) => min(1, round(u, 5) * 1.05) * mix(.72, 1, sm(0, .4, u)) * (1 + .045 * cos(a * 14)) }, eggplant: { L: 9.6, R: 2.45, r: u => round(u, 3.2) * mix(1, .58, sm(.3, 1, u)) }, radish: { L: 6, R: 2.7, r: u => u < .16 ? .06 + u * 1.6 : round(mix(.14, 1, (u - .16) / .84), 2.4) * .98 + .02 },
  potato: { L: 8.4, R: 2.3, r: (u, a) => round(u, 2.6) * (1 + .05 * sin(a * 2 + u * 7) + .03 * sin(a * 3 - u * 11)) * mix(.86, 1.02, u) }, lemon: { L: 6.6, R: 2.5, r: u => max(round(mix(.09, .91, u), 2.2) * (u < .05 || u > .95 ? .9 : 1), .2 * (1 - abs(2 * u - 1) * .5)) }, pumpkin: { L: 5.8, R: 3.1, r: (u, a) => round(u, 2.5) * (.93 + .09 * abs(cos(a * 5))) },
  beet: { L: 6, R: 2.7, r: u => u < .2 ? .05 + u * 1.7 : round(mix(.2, 1, (u - .2) / .8), 2.2) }, onion: { L: 6, R: 2.8, r: u => u > .86 ? mix(.44, .16, (u - .86) / .14) : round(mix(0, .9, u / .86), 2.2) }, leek: { L: 11.5, R: 1.75, r: (u, a) => (u < .06 ? .75 + u * 4 : 1) * mix(1, 1.16, sm(.6, 1, u)) * (u > .97 ? .8 : 1) * (1 + .02 * cos(a * 9)) }, cabbage: { L: 5.6, R: 2.9, r: (u, a) => round(u, 2.3) * (1 + .035 * sin(a * 5 + u * 9) + .02 * sin(a * 11 - u * 6)) },
  watermelon: { L: 8.6, R: 2.9, r: u => round(u, 2.5) }, dragon: { L: 7, R: 2.55, r: u => round(u, 2.4) }, kiwi: { L: 6.6, R: 2.5, r: u => round(u, 2.7) }, star: { L: 7.4, R: 2.8, r: (u, a) => round(u, 3) * (.7 + .3 * pow(.5 + .5 * cos(a * 5), 1.5)) },
};
export const shape = f => SHAPE[f.kind];
const GOLD = { a: '#ffcb26', b: '#f0a51c', c: '#fff3b0', d: '#ffd96a' }, look = (f, g) => g ? { ...f, ...GOLD } : f;
const C1 = new T.Color(), C2 = new T.Color();
// Skin color at u, a
function skin(f, u, a, out) {
  C1.set(f.a); C2.set(f.b); let k = 0; const n = sin(a * 3 + u * 13) * .5 + sin(a * 7 - u * 21) * .5;
  switch (f.kind) {
    case 'cucumber': k = sm(-.2, .3, sin(a * 10 + sin(u * 9) * .6)) * .9; if (abs(sin(a * 6)) * abs(sin(u * 26)) > .93) k = -.5; break; case 'watermelon': k = sm(-.1, .15, sin(a * 8 + sin(u * 22) * .55)); break; case 'corn': k = (floor(u * 26) + floor((a / TAU + 1) * 14)) % 2 ? .7 : 0; break;
    case 'carrot': k = sm(.72, .9, sin(u * 58 + sin(a * 2))); break; case 'leek': k = sm(.42, .75, u + n * .04); break; case 'radish': k = f.b === '#fbf4ec' ? sm(.5, .42, u + n * .03) : sm(.22, .1, u); if (f.b !== '#fbf4ec' && u < .2) { C2.set('#ffffff'); } break; case 'onion': k = sm(.5, .9, sin(a * 11)) * .8; break; case 'pumpkin': k = 1 - abs(cos(a * 5)); break;
    case 'kiwi': case 'potato': k = max(0, n); break; case 'mushroom': k = u > .55 ? .55 : max(0, n - .5); break; case 'cabbage': k = sm(.6, .95, sin(a * 5 + u * 9)); break; case 'star': k = .5 - .5 * cos(a * 5); break; default: k = max(0, n) * .4;
  }
  if (k < 0) { C2.set('#ffffff'); k = -k; } return out.copy(C1).lerp(C2, k);
}
// The body lies along z with its front at 0 and its stem at -L, centered on the z axis
export function bodyKit(f0, o = {}) {
  const f = look(f0, o.gold), S = shape(f), nu = o.lo ? 9 : 30, na = o.lo ? 14 : 40, u0 = o.u0 || 0, k = new Kit(o.lo), g = new T.BufferGeometry(), p = [], c = [], idx = [], q = new T.Color();
  for (let i = 0; i <= nu; i++) { const t = i / nu, u = u0 + (1 - u0) * (u0 ? t : .5 - .5 * cos(t * PI) * (1 - .0) ), v = min(.999, max(u0 || .001, u)); for (let j = 0; j <= na; j++) { const a = j / na * TAU, r = (i === 0 && !u0) || i === nu ? .001 : max(.001, S.r(v, a)) * S.R; p.push(cos(a) * r, sin(a) * r, -u * S.L); skin(f, v, a, q); c.push(q.r, q.g, q.b); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
  { const N = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * (na + 1), b = a + na, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = sqrt(x * x + y * y + z * z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
  k.raw(g); top(k, f, S, o); g.dispose(); return k;
}
// Stems and leaves at the far end
function top(k, f, S, o) {
  const z = -S.L, G = '#4fa53a', H = '#7cc84f', R = S.R, leaf = (a, r, l, w, y = 0, c = G) => k.ball(c, cos(a) * r, sin(a) * r + y, z - .05, l, w, .13, { rz: a });
  switch (f.kind) {
    case 'tomato': case 'eggplant': for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.ball(G, cos(a) * R * .36, sin(a) * R * .36, z + (f.kind === 'tomato' ? .32 : .5), R * .4, R * .13, .22, { rz: a }); } k.cyl(G, 0, 0, z - .45, .26, 1.3, { rx: PI / 2 }); break;
    case 'pepper': case 'pumpkin': k.cyl('#5f9a3a', 0, 0, z - .1, .42, 1.6, { rx: PI / 2, r2: .42 }); for (let i = 0; i < 5; i++) leaf(i / 5 * TAU, .7, .6, .24); break; case 'carrot': case 'radish': case 'beet': for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .25 + (i % 3) * .22; k.ball(i % 2 ? G : H, cos(a) * r * 1.6, sin(a) * r * 1.6, z - 1.4 - (i % 3) * .4, .34, .34, 1.6, { ry: cos(a) * .35, rx: -sin(a) * .35 }); if (f.kind === 'beet') k.cyl(f.a, cos(a) * r * .8, sin(a) * r * .8, z - .5, .1, 1.3, { rx: PI / 2 }); } break;
    case 'corn': for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.ball(i % 2 ? '#8fcf55' : '#a9dd6c', cos(a) * R * .8, sin(a) * R * .8, z + 1.5, .95, .3, 2.9, { rz: a + PI / 2 }); } k.cyl('#8fcf55', 0, 0, z - .4, .5, 1.6, { rx: PI / 2 }); break; case 'leek': for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.ball(i % 2 ? '#4f9a44' : '#6fb558', cos(a) * R * .8, sin(a) * R * .8, z - 1.2, .8, .2, 2.4, { rz: a + PI / 2, ry: cos(a) * .3, rx: -sin(a) * .3 }); } break;
    case 'cabbage': for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.ball(i % 2 ? f.a : f.b, cos(a) * R * .62, sin(a) * R * .62, z + 1.5, 1.5, .3, 1.9, { rz: a + PI / 2 }); } break; case 'dragon': for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const a = (i + r % 2 * .5) / 6 * TAU, u = .22 + r * .2, q = S.r(u, a) * R; k.cone(r > 2 ? G : '#7fd06a', cos(a) * q * 1.05, sin(a) * q * 1.05, -u * S.L - .5, .42, 1.5, { rx: -PI / 2 - sin(a) * .45, ry: cos(a) * .45, r2: .2, n: 5 }); } break;
    case 'mushroom': for (let i = 0; i < 9; i++) { const u = [.05, .13, .14, .15, .25, .27, .26, .28, .27][i], a = i < 1 ? .5 : i < 4 ? i * 2.1 : i * 1.257, q = S.r(u, a) * R; k.ball(i % 2 ? '#d3ad7c' : '#e2c49a', cos(a) * q, sin(a) * q, -u * S.L, .5 - (i % 3) * .11, .5 - (i % 3) * .11, .2, { ry: -cos(a) * 0 + cos(a) * u * 3, rx: -sin(a) * u * 3 }); } break; case 'onion': for (let i = 0; i < 4; i++) k.ball(i % 2 ? f.b : '#d9c08a', cos(i * 1.6) * .2, sin(i * 1.6) * .2, z - .4, .2, .2, .9, { ry: cos(i * 1.6) * .4 }); break; default: k.cyl('#8a6a3a', 0, 0, z - .15, .2, .6, { rx: PI / 2 });
  }
  if (f.tier === 4 && !o.lo) { // The champion wears a crown, googly eyes and a fine moustache near its stem, so they are cut last
    const u = .72, q = S.r(u, PI / 2) * R, zz = -u * S.L; for (const s of [-1, 1]) k.ball('#ffffff', s * R * .3, q * .93, zz + .9, .62, .68, .5, { hi: 1 }).ball('#1c2a26', s * R * .3, q * .97, zz + 1.32, .3, .38, .2).ball('#ffffff', s * R * .3 + .12, q * .97 + .16, zz + 1.5, .1, .12, .06).ball('#3b2a20', s * .62, q * .55 + .35, zz + 2.1, .72, .24, .3, { rz: s * -.35 });
    k.cyl('#ffd23a', 0, q + .3, zz - .5, 1.0, .5, { r2: .9 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.cone('#ffd23a', cos(a) * .9, q + .85, zz - .5 + sin(a) * .9, .24, .75).ball(i % 2 ? '#ff4d6d' : '#4dd8ff', cos(a) * .92, q + 1.3, zz - .5 + sin(a) * .92, .13, .13, .13); }
  }
}
const geos = {}; export const bodyGeo = (f, gold) => { const k = f.id + (gold ? '*' : ''); return geos[k] || (geos[k] = bodyKit(f, { gold }).geo()); };

// ---- the painted cut
const texs = {};
export function faceCanvas(f0, gold, size = 320) {
  const f = look(f0, gold), cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'); let q = 7; const rnd = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647, S = shape(f), um = .5;
  c.fillStyle = f.a; c.fillRect(0, 0, size, size); c.translate(size / 2, size / 2); c.scale(size * .46, size * .46); c.lineJoin = c.lineCap = 'round'; const rel = a => S.r(um, a) / peak(S, um), ring = (r, col, lob = 1) => { c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, w = r * mix(1, rel(a), lob); c.lineTo(cos(a) * w, -sin(a) * w); } c.closePath(); c.fillStyle = col; c.fill(); }, disc = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }, tint = (h, k, to = '#ffffff') => '#' + new T.Color(h).lerp(new T.Color(to), k).getHexString();
  const seed = (a, r, l, w, col, turn = 0) => { c.save(); c.rotate(a); c.translate(r, 0); c.rotate(turn); c.beginPath(); c.ellipse(0, 0, l, w, 0, 0, 7); c.fillStyle = col; c.fill(); c.restore(); }, ray = (a, r0, r1, col, w) => { c.beginPath(); c.moveTo(cos(a) * r0, sin(a) * r0); c.lineTo(cos(a) * r1, sin(a) * r1); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const base = (rim = .92) => { ring(rim, tint(f.c, .1, f.a)); ring(rim - .06, f.c); };
  switch (f.kind) {
    case 'cucumber': base(); ring(.8, tint(f.c, .35)); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; c.save(); c.rotate(a); c.beginPath(); c.ellipse(.36, 0, .32, .27, 0, 0, 7); c.fillStyle = f.d; c.fill(); c.restore(); for (let j = 0; j < 7; j++) { const b = a + (j - 3) * .17; seed(b, .44 + (j % 2) * .12, .09, .044, tint(f.c, .5, '#a8963a')); seed(b, .435 + (j % 2) * .12, .055, .018, '#fffbe6'); } } disc(0, 0, .1, f.d); break;
    case 'tomato': base(.95); ring(.86, tint(f.c, .18)); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .2; c.save(); c.rotate(a); c.beginPath(); c.moveTo(.2, 0); c.bezierCurveTo(.35, -.3, .74, -.3, .76, 0); c.bezierCurveTo(.74, .3, .35, .3, .2, 0); c.fillStyle = tint(f.a, .12, '#ffb03a'); c.fill(); c.restore(); for (let j = 0; j < 5; j++) { const b = a + (j - 2) * .12, r = .5 + (j % 2) * .13; seed(b, r, .058, .036, f.d); } } disc(0, 0, .17, tint(f.c, .5)); break;
    case 'carrot': base(); ring(.8, tint(f.c, .12)); for (let i = 0; i < 26; i++) ray(i / 26 * TAU, .45, .8, tint(f.c, .3, f.b), .018); ring(.45, tint(f.d, .2, f.a)); ring(.38, f.d); for (let i = 0; i < 12; i++) ray(i / 12 * TAU, .06, .34, tint(f.d, .4), .035); break;
    case 'pepper': base(.96); ring(.8, tint(f.c, .3, f.a)); ring(.74, tint(f.d, .3, f.c)); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + PI / 4; ray(a, .1, .78, f.c, .13); } disc(0, 0, .3, f.d); for (let i = 0; i < 18; i++) { const a = i * 2.4, r = .1 + (i % 5) * .055; disc(cos(a) * r, sin(a) * r, .045, i % 3 ? '#f3dc9a' : '#fffbe6'); } break;
    case 'avocado': base(.94); ring(.84, tint(f.c, .35)); ring(.66, tint(f.c, .6, '#fff6b8')); disc(0, 0, .45, tint(f.d, .3, '#3a1f10')); disc(0, 0, .41, f.d); disc(-.12, -.14, .13, tint(f.d, .4)); break;
    case 'corn': base(.96); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; c.beginPath(); c.moveTo(cos(a - .19) * .52, sin(a - .19) * .52); c.lineTo(cos(a - .2) * .9, sin(a - .2) * .9); c.lineTo(cos(a + .2) * .9, sin(a + .2) * .9); c.lineTo(cos(a + .19) * .52, sin(a + .19) * .52); c.closePath(); c.fillStyle = i % 2 ? f.a : tint(f.a, .25); c.fill(); c.strokeStyle = f.b; c.lineWidth = .025; c.stroke(); } disc(0, 0, .52, f.d); disc(0, 0, .43, '#fffbe8'); disc(0, 0, .2, f.d); break;
    case 'eggplant': base(.93); for (let i = 0; i < 40; i++) { const a = i * 2.4, r = .28 + (i % 7) * .068; seed(a, r, .05, .024, i % 3 ? f.d : tint(f.d, .4), .6); } disc(0, 0, .14, tint(f.c, .5)); break;
    case 'radish': base(.9); ring(.72, tint(f.c, .3, f.d)); ring(.66, f.c); for (let i = 0; i < 18; i++) ray(i / 18 * TAU, .12, .6, f.d, .02); disc(0, 0, .1, f.d); break; case 'potato': base(.93); ring(.72, tint(f.c, .35, f.d)); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = sqrt(i / 34) * .78; disc(cos(a) * r, sin(a) * r, .022, tint(f.c, .3, f.a)); } break;
    case 'lemon': base(.95); ring(.84, '#ffffff'); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.beginPath(); c.moveTo(cos(a) * .1, sin(a) * .1); c.lineTo(cos(a - .29) * .72, sin(a - .29) * .72); c.quadraticCurveTo(cos(a) * .86, sin(a) * .86, cos(a + .29) * .72, sin(a + .29) * .72); c.closePath(); c.fillStyle = tint(f.a, .35); c.fill(); ray(a, .3, .66, tint(f.a, .65), .03); } break;
    case 'pumpkin': base(.94); ring(.72, tint(f.c, .3, f.a)); ring(.62, tint(f.a, .15, '#d96a10')); for (let i = 0; i < 24; i++) ray(i / 24 * TAU + .1, .2, .62, tint(f.c, .3), .03); for (let i = 0; i < 16; i++) seed(i * 2.4, .2 + (i % 4) * .1, .085, .05, f.d, i); break;
    case 'beet': for (let i = 0; i < 6; i++) ring(.94 - i * .15, i % 2 ? f.d : f.c); disc(0, 0, .08, f.d); break; case 'onion': base(.93); for (let i = 0; i < 6; i++) { ring(.86 - i * .145, f.d); ring(.82 - i * .145, f.c); } break; case 'leek': for (let i = 0; i < 6; i++) { ring(.94 - i * .15, i % 2 ? '#fdfff0' : f.d); } break;
    case 'cabbage': base(.95); c.strokeStyle = f.d; c.lineWidth = .05; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.beginPath(); for (let j = 0; j <= 14; j++) { const t = j / 14, b = a + t * 1.7 + sin(t * 9) * .1, r = .16 + t * .72; c.lineTo(cos(b) * r, sin(b) * r); } c.stroke(); } disc(0, 0, .16, '#ffffff'); break;
    case 'watermelon': ring(.96, tint(f.a, .3)); ring(.88, '#f4ffe0'); ring(.8, f.c); ring(.5, tint(f.c, .12)); for (let i = 0; i < 15; i++) seed(i * 2.4, .3 + (i % 4) * .125, .062, .036, f.d); break; case 'dragon': base(.92); for (let i = 0; i < 80; i++) { const a = i * 2.4, r = sqrt(i / 80) * .8; disc(cos(a) * r + rnd() * .03, sin(a) * r + rnd() * .03, .022, f.d); } break;
    case 'kiwi': base(.93); for (let i = 0; i < 30; i++) ray(i / 30 * TAU, .3, .82, tint(f.c, .3), .03); disc(0, 0, .28, '#f3fbc8'); for (let i = 0; i < 26; i++) seed(i / 26 * TAU, .38 + (i % 2) * .09, .05, .024, f.d); break; case 'star': ring(.93, tint(f.a, .4)); ring(.8, f.c); for (let i = 0; i < 5; i++) seed(-i * TAU / 5, .3, .13, .05, f.d); break;
    case 'mushroom': base(.94); ring(.8, tint(f.c, .3, f.d)); for (let i = 0; i < 34; i++) ray(i / 34 * TAU, .4, .78, tint(f.d, .2), .022); disc(0, 0, .4, f.c); break;
  }
  return cv;
}
const pk = {}, peak = (S, u) => { let m = .001; for (let i = 0; i < 72; i++) m = max(m, S.r(u, i / 72 * TAU)); return m; };
export function faceMat(f, gold) { const k = f.id + (gold ? '*' : ''); if (texs[k]) return texs[k]; const t = new T.CanvasTexture(faceCanvas(f, gold)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return texs[k] = patch(new T.MeshToonMaterial({ map: t, gradientMap: ramp, vertexColors: true, color: 0xeeeeee })); }
export function freeFaces() { for (const k in texs) { texs[k].map.dispose(); texs[k].dispose(); delete texs[k]; } for (const k in geos) { geos[k].dispose(); delete geos[k]; } }

// Small slice lying flat, about .9 wide. Its outline follows the vegetable
export const SLICE = .125;
export function sliceGeo(f, r = .45, h = SLICE) {
  const S = shape(f), n = S === SHAPE.star || S === SHAPE.pepper || S === SHAPE.pumpkin ? 20 : 16, P = peak(S, .5), p = [], N = [], uv = [], s = [], I = []; const v = (x, y, z, a, b, c, u, w, sx, sy, sz) => { p.push(x, y, z); N.push(a, b, c); uv.push(u, w); s.push(sx, sy, sz); return p.length / 3 - 1; };
  for (const q of [1, -1]) { const m = v(0, q > 0 ? h : 0, 0, 0, q, 0, .5, .5, 0, q, 0), b = p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU, w = S.r(.5, a) / P, x = cos(a) * w, z = -sin(a) * w; v(x * r, q > 0 ? h : 0, z * r, 0, q, 0, .5 + x * .455, .5 - z * .455, cos(a) * .7, q * .7, -sin(a) * .7); if (i < n) q > 0 ? I.push(m, b + i, b + i + 1) : I.push(m, b + i + 1, b + i); } }
  const b = p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU, w = S.r(.5, a) / P; for (const y of [0, h]) v(cos(a) * w * r, y, -sin(a) * w * r, cos(a), 0, -sin(a), .015, .015, cos(a) * .7, y ? .7 : -.7, -sin(a) * .7); if (i < n) { const e = b + i * 2; I.push(e, e + 2, e + 1, e + 1, e + 2, e + 3); } }
  const g = new T.BufferGeometry(), c = p.length / 3, at = (k, a, m) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), m)); at('position', p, 3); at('normal', N, 3); at('uv', uv, 2); at('aS', s, 3); at('color', new Array(c * 3).fill(1), 3); at('aT', new Array(c).fill(1), 1); at('aL', new Array(c * 2).fill(0), 2); g.setIndex(I); g.computeBoundingSphere(); return g;
}
// The big cut: a fan whose rim is reshaped for every position of the knife
export function capGeo() { const n = 48, g = new T.BufferGeometry(), I = [], c = n + 2; for (let i = 0; i < n; i++) I.push(0, i + 1, i + 2); g.setIndex(I); const at = (k, m, v = 0) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(c * m).fill(v), m)); at('position', 3); at('normal', 3); at('uv', 2); at('aS', 3); at('color', 3, 1); at('aT', 1); at('aL', 2); for (let i = 0; i < c; i++) g.attributes.normal.setXYZ(i, 0, 0, 1); g.attributes.uv.setXY(0, .5, .5); return g; }
export function shapeCap(g, f, u) { const S = shape(f), P = g.attributes.position, U = g.attributes.uv, n = P.count - 2; u = min(.995, max(.004, u)); let m = .001; const w = []; for (let i = 0; i <= n; i++) { w[i] = S.r(u, i / n * TAU); m = max(m, w[i]); } for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = cos(a) * w[i], y = sin(a) * w[i]; P.setXYZ(i + 1, x * S.R, y * S.R, 0); U.setXY(i + 1, .5 + x / m * .455, .5 + y / m * .455); } P.needsUpdate = U.needsUpdate = true; g.computeBoundingSphere(); return m * S.R; }

// A small whole vegetable standing on its front, stem up, for the wild patch
// Grown upright in the soil: leaves up, or cap up for mushrooms
export function wildGeo(f) { const S = shape(f), k = bodyKit(f, { lo: 1 }), s = .62 / S.R, up = f.kind === 'mushroom'; k.xf(new T.Matrix4().makeRotationX(up ? -PI / 2 : PI / 2).premultiply(new T.Matrix4().makeScale(s, s, s)).premultiply(new T.Matrix4().makeTranslation(0, up ? S.L * s : -.06, 0))); return k.geo(); }
// For portraits: the vegetable with its front cut off, and two slices leaning on it
export function vegGroup(f, dark) {
  if (f.kind === 'mushroom') { const g = new T.Group(), S = shape(f), k = bodyKit(f).xf(new T.Matrix4().makeRotationFromEuler(new T.Euler(-1.25, 0, .15))).geo(), sg = sliceGeo(f, S.R * .7, .45); g.add(new T.Mesh(k, dark || toon), new T.Mesh(k, inkMat(.09))); [[-3.1, -2.6, 1.6, .2], [3.2, -2.2, 1.8, 1.2]].forEach(([x, y, z, r]) => { const m = new T.Group(); m.add(new T.Mesh(sg, dark || faceMat(f)), new T.Mesh(sg, inkMat(.09))); m.position.set(x, y, z); m.rotation.x = r; g.add(m); }); return g; }
  const g = new T.Group(), S = shape(f), u0 = f.tier === 4 ? .3 : S.L > 9 ? .3 : .42, geo = bodyKit(f, { u0 }).geo(), h = new T.Group(), d = dark || null; h.add(new T.Mesh(geo, d || toon), new T.Mesh(geo, inkMat(.09))); const cap = capGeo(); shapeCap(cap, f, u0); const m = new T.Mesh(cap, d || faceMat(f)); m.position.z = -u0 * S.L + .03; h.add(m); h.position.z = S.L * .62; g.add(h);
  if (S.L < 9 || f.tier !== 4) { const sg = sliceGeo(f, S.R * .8, .5); [[S.R * 1.15, -S.R * .62, S.L * .5, 1.25, .5], [-S.R * .9, -S.R * .92, S.L * .52 + .6, .12, 1]].forEach(([x, y, z, rx, ry]) => { const s = new T.Group(); s.add(new T.Mesh(sg, d || faceMat(f)), new T.Mesh(sg, inkMat(.09))); s.position.set(x, y, z); s.rotation.set(rx, ry, 0); s.scale.setScalar(.8); g.add(s); }); } return g;
}
