// How big zombies go down: the body is cut into head, arms, legs and torso, which act out one of several endings.
import { simplify } from './sculpt.js';
const T = window.THREE, V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
// Joints in model space, and how high each loose piece rests. Order: torso, head, arms (-x, +x), legs (-x, +x).
const JOINT = [[0, .5, 0], [0, 1.02, .03], [-.36, .93, 0], [.36, .93, 0], [-.15, .48, 0], [.15, .48, 0]], REST = [.2, .16, .1, .1, .1, .1];
const TORSO = 0, HEAD = 1;

// Split one sculpted body into its six pieces, each centred on its joint.
export function split(g, cell) {
  const P = g.attributes.position.array, L = g.attributes.aLimb.array, I = g.index.array, n = P.length / 3, up = new Int32Array(n).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); up[find(I[i + 1])] = a; up[find(I[i + 2])] = a; }
  const sum = new Map(); for (let i = 0; i < n; i++) { const r = find(i); let s = sum.get(r); if (!s) sum.set(r, s = [0, 0, 0]); s[0] += Math.abs(P[i * 3]); s[1] += P[i * 3 + 1]; s[2]++; }
  const kind = i => { const l = L[i * 2] | 0; if (l) return [0, 4, 5, 2, 3][l]; const s = sum.get(find(i)); return s[1] / s[2] > 1.06 && s[0] / s[2] < .3 ? HEAD : TORSO; };
  return JOINT.map((j, k) => {
    const map = new Map(), idx = [], o = { position: [], normal: [], color: [], aLimb: [], aTeam: [] };
    for (let i = 0; i < I.length; i += 3) { if (kind(I[i]) !== k) continue; for (let q = 0; q < 3; q++) { const v = I[i + q]; let m = map.get(v); if (m === undefined) { m = map.size; map.set(v, m); for (const a of ['position', 'normal', 'color']) { const s = g.attributes[a].array; for (let e = 0; e < 3; e++) o[a].push(s[v * 3 + e] - (a === 'position' ? j[e] : 0)); } o.aLimb.push(0, 0); o.aTeam.push(g.attributes.aTeam.array[v]); } idx.push(m); } }
    const r = new T.BufferGeometry(); for (const a in o) r.setAttribute(a, new T.Float32BufferAttribute(o[a], a === 'aLimb' ? 2 : a === 'aTeam' ? 1 : 3)); r.setIndex(idx);
    const out = simplify(r, cell); out.computeBoundingBox(); out.mid = out.boundingBox.getCenter(V(0, 0, 0)); return out;
  });
}

const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const M = new T.Matrix4(), B = new T.Matrix4(), A = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), U = V(0, 1, 0), S1 = V(1, 1, 1), p1 = V(0, 0, 0), p2 = V(0, 0, 0), s1 = V(1, 1, 1);
const loc = (x, y, z, a = 0, b = 0, c = 0) => A.compose(p1.set(x, y, z), Q.setFromEuler(E.set(a, b, c)), S1);
const rnd = k => (Math.random() - .5) * 2 * k;

// ways: 0 timber, 1 swell and pop, 2 fall to pieces on the knees, 3 shatter while frozen
export class Fall {
  constructor(e, way, ry, colors) { this.type = e.type; this.x = e.x; this.z = e.z; this.s = e.d.scale; this.ry = ry; this.way = way; this.c = colors; this.big = e.d.big ? 1 : .45; this.rate = e.type === 'champ' ? .88 : e.d.big ? 1 : 1.35; this.t = 0; this.done = {}; this.loose = [null, null, null, null, null, null]; this.side = Math.random() < .5 ? -1 : 1; this.back = e.z > -7.5 ? -1 : 1; this.end = [2.55, 2.75, 3, 2.1][way]; this.ph = Math.random() * 6; }
  once(k, t) { if (this.t < t || this.done[k]) return false; return this.done[k] = true; }
  // World matrix of a piece while it is still attached.
  pose(i) {
    const t = this.t, w = this.way, sd = this.side, bk = this.back; let pitch = 0, roll = 0, drop = 0, grow = 1, shake = 0, bend = 0, hx = 0, hz = 0, ax = -.2, az = 0, leg = 0, split = 0;
    if (w === 0) {
      const a = ease(lin(t, 0, .5)), f = lin(t, .5, 1.05); pitch = (-.3 * a + 1.86 * f * f) * bk; if (t > 1.05) pitch -= bk * Math.abs(Math.sin((t - 1.05) * 11)) * .16 * Math.exp(-(t - 1.05) * 5);
      hx = -.45 * a * bk + f * .3; ax = -2.4 * a + Math.sin(t * 24) * .4 * (1 - f); az = .5 * a; roll = Math.sin(t * 13) * .06 * (1 - f); leg = -.35 * a * (1 - f);
    } else if (w === 1) {
      const k = lin(t, 0, .8); grow = 1 + .34 * k * k + Math.sin(t * 26) * .05 * k; shake = .05 * k; hx = -.5 * k; ax = -1.1 * k; az = 1.05 * ease(k); if (t > .8) { roll = Math.sin((t - .8) * 9) * .12; leg = 0; }
    } else if (w === 2) {
      const k = lin(t, .5, .85), f = lin(t, 1.45, 1.95); drop = .3 * k * k; leg = 1.35 * k * k; split = .12 * k; bend = .16 * Math.sin(Math.min(1, t * 3) * PI) - .12 * k; hx = t < .5 ? .5 * ease(t * 3) : .5 - .85 * ease(lin(t, .8, 1.15)); hz = Math.sin(t * 9) * .1; ax = -.5; roll = sd * 1.5 * f * f; if (t > 1.95) roll -= sd * Math.abs(Math.sin((t - 1.95) * 12)) * .14 * Math.exp(-(t - 1.95) * 6);
    } else shake = .035;
    const lift = .25 * Math.min(1, Math.abs(Math.sin(pitch)) + Math.abs(Math.sin(roll)) * (w === 2 ? .9 : 0)) * this.s;
    B.compose(p1.set(this.x + rnd(shake) * this.s, lift, this.z + rnd(shake) * this.s), Q.setFromEuler(E.set(pitch, this.ry, roll, 'YXZ')), s1.setScalar(this.s)); E.order = 'XYZ';
    if (i > 3) { const s = i === 4 ? -1 : 1; return B.multiply(loc(s * .15, .48 - drop, 0, leg * (w === 0 ? s : 1), 0, s * split)); }
    B.multiply(loc(0, .5 - drop, 0, bend)); if (i === 0) { if (grow !== 1) B.scale(p1.set(grow, .5 + grow * .5, grow)); return B; }
    if (i === 1) return B.multiply(loc(0, .52 * (.5 + grow * .5), .03, hx, 0, hz)); const s = i === 2 ? -1 : 1; return B.multiply(loc(s * .36 * grow, .43, 0, ax, 0, s * az));
  }
  // Let go of a piece: from here on it flies, bounces, rolls and settles by itself.
  free(i, mid, v, spin) {
    if (this.loose[i]) return; const m = this.pose(i), o = { p: V(0, 0, 0), q: new T.Quaternion(), v: V(...v), w: V(...spin), c: mid.clone(), hit: 0 }; m.decompose(p1, o.q, p2); o.p.copy(mid).applyMatrix4(m); this.loose[i] = o;
  }
  fly(o, i, dt, view) {
    const r = REST[i] * this.s; o.v.y -= 17 * dt; o.p.addScaledVector(o.v, dt);
    if (o.p.y < r) {
      o.p.y = r; const hard = -o.v.y; if (hard > 2.5) { o.hit++; o.v.y = hard * .36; if (o.hit < 3) { view.smoke(o.p.x, .15, o.p.z, 0xffffff, 1.2 * this.big + .5, .4); view.bit(o.p.x, .2, o.p.z, this.c[0], 4 * this.big, 3, .16); if (o.hit === 1) { view.splat(o.p.x, o.p.z, (i ? 1.5 : 2.6) * (.4 + this.big * .6)); view.beat(i ? 'plop' : 'thud'); } } } else o.v.y = 0;
      const f = Math.exp(-dt * (i === HEAD ? 1.5 : 6)); o.v.x *= f; o.v.z *= f;
      if (i === HEAD) o.w.set(o.v.z / r, 0, -o.v.x / r); else { o.w.multiplyScalar(Math.exp(-dt * 9)); p1.copy(U).applyQuaternion(o.q); p2.copy(p1).setY(0); if (p2.lengthSq() < 1e-3) p2.set(1, 0, 0); p2.normalize(); Q.setFromUnitVectors(p1, p2); o.q.premultiply(new T.Quaternion().slerp(Q, 1 - Math.exp(-dt * 11))); }
    }
    const a = o.w.length() * dt; if (a > 1e-5) o.q.premultiply(Q.setFromAxisAngle(p1.copy(o.w).normalize(), a)); o.q.normalize();
  }
  gush(view, i, n = 1) { // slime spurting from a joint
    const m = this.pose(i), x = m.elements[12], y = m.elements[13], z = m.elements[14]; view.bit(x, y, z, this.c[0], 5 * n * this.big + 1, 5, .2 * (.5 + this.big * .5)); view.smoke(x, y, z + .2, this.c[0], 1.3 * this.big + .5, .3);
  }
  thud(view, k = 1, dz = 0) {
    const z = this.z + dz, b = this.big; view.shake = Math.max(view.shake, .6 * k * (b < 1 ? .15 : 1)); view.ring(this.x, z, 4.4 * k * b + .6, 0xffffff, .45); view.splat(this.x, z, 4 * k * b + .5); view.beat(b < 1 ? 'plop' : 'thud'); for (let i = 0; i < 9 * b * k; i++) { const a = i * .7; view.smoke(this.x + Math.cos(a) * 1.7 * b, .25, z + Math.sin(a) * 1.4 * b, 0xe8ead8, 1.9 * b, .6); } view.bit(this.x, .5, z, this.c[0], 16 * k * b, 6, .24);
  }
  loot(view, y = 1.2, dz = 0) { if (this.big === 1) view.bit(this.x, y, this.z + dz, 0xffd23f, this.type === 'champ' ? 34 : 20, 7, .2); }
  step(dt, view, mids) {
    this.t += dt * this.rate; const t = this.t, w = this.way, s = this.s, sd = this.side, h = s * .3, to = Math.sign(view.sqx - this.x) || 1;
    if (w === 0) {
      if (this.once('g', .05)) this.gush(view, 0, 2);
      if (this.once('land', 1.05)) { const d = this.back * s * .6; this.thud(view, 1, d); this.loot(view, 1, d); this.free(1, mids[1], [rnd(1.2), 5.5, 3.2 * this.back], [3 * this.back, 0, rnd(2)]); this.free(sd < 0 ? 2 : 3, mids[sd < 0 ? 2 : 3], [sd * 3.6, 5, rnd(1.4)], [rnd(3), rnd(5), -sd * 7]); }
    } else if (w === 1) {
      if (t < .8 && Math.random() < dt * 26) view.smoke(this.x + rnd(h), s * (.5 + Math.random() * .5), this.z + h, this.c[0], .9, .25, true);
      if (this.once('pop', .8)) {
        this.free(1, mids[1], [to * .8, 12.5, 1.4], [6, 0, rnd(3)]); this.free(2, mids[2], [-5.2, 7.5, rnd(1.6)], [rnd(4), rnd(3), 9]); this.free(3, mids[3], [5.2, 7.5, rnd(1.6)], [rnd(4), rnd(3), -9]); this.gone = true;
        view.shake = Math.max(view.shake, .75 * (this.big < 1 ? .2 : 1)); view.beat('pop'); const y = s * .75, b = this.big; view.ring(this.x, this.z, 5.4 * b + .4, this.c[0], .5); view.ring(this.x, this.z, 3.4 * b + .3, 0xffffff, .35); view.splat(this.x, this.z, 4.6 * b + .6); for (let i = 0; i < 4; i++) view.splat(this.x + rnd(2.6) * b, this.z + rnd(2.2) * b, 1.2 + Math.random()); view.bit(this.x, y, this.z, this.c[0], 40 * b, 9, .32); view.bit(this.x, y, this.z, this.c[1], 14 * b, 7, .24); view.bit(this.x, y, this.z, 0xfff1d6, 10 * b, 8, .2); view.smoke(this.x, y, this.z, 0xffffff, 5 * b, .22, true); for (let i = 0; i < 8 * b; i++) view.smoke(this.x + rnd(1.3), y + rnd(1), this.z + rnd(.8), this.c[0], 2, .5); this.loot(view, y);
      }
      if (this.gone && t < 1.5 && Math.random() < dt * 22) this.gush(view, 0, .5);
      if (this.once('l1', 1.5)) this.free(4, mids[4], [-1.6, 1.5, 1], [0, 0, 2.5]); if (this.once('l2', 1.75)) this.free(5, mids[5], [1.6, 1.5, 1], [0, 0, -2.5]);
    } else if (w === 2) {
      if (this.once('a1', .12)) { const i = sd < 0 ? 2 : 3; this.gush(view, i, 2); this.free(i, mids[i], [sd * 2.4, 4, .8], [2, 0, -sd * 5]); }
      if (this.once('a2', .42)) { const i = sd < 0 ? 3 : 2; this.gush(view, i, 2); this.free(i, mids[i], [-sd * 2.4, 4, .8], [2, 0, sd * 5]); }
      if (this.once('knee', .85)) this.thud(view, .55);
      if (this.once('head', 1.3)) { this.gush(view, 1, 3); this.loot(view, s * .7); view.beat('pop'); this.free(1, mids[1], [rnd(1), 6.4, 3], [4, 0, rnd(2)]); }
      if (t > 1.3 && t < 1.6 && Math.random() < dt * 30) this.gush(view, 1, .7);
      if (this.once('side', 1.95)) this.thud(view, .8);
    } else if (this.once('crack', .28)) {
      const y = s * .6; view.beat('ice'); view.shake = Math.max(view.shake, .5 * this.big); view.ring(this.x, this.z, 4.6 * this.big, 0xbff4ff, .45); view.bit(this.x, y, this.z, 0xc9f4ff, 34 * this.big + 4, 8, .3); view.bit(this.x, y, this.z, 0x7fdcff, 18 * this.big, 7, .22); for (let i = 0; i < 7; i++) view.smoke(this.x + rnd(1.2) * this.big, y + rnd(1) * this.big, this.z, 0xdff8ff, 2 * this.big + .5, .5); this.loot(view, y);
      for (let i = 0; i < 6; i++) { const m = JOINT[i]; this.free(i, mids[i], [m[0] * 13 + rnd(1.4), 3.5 + m[1] * 5, rnd(3)], [rnd(8), rnd(8), rnd(8)]); }
    }
    for (let i = 0; i < 6; i++) if (this.loose[i]) this.fly(this.loose[i], i, dt, view);
    const m = lin(t, this.end - .75, this.end); if (m > 0 && Math.random() < dt * 14 * this.big) { const o = this.loose[Math.floor(Math.random() * 6)], x = o ? o.p.x : this.x, z = o ? o.p.z : this.z; view.smoke(x + rnd(.5), .3, z + rnd(.4), this.c[0], .8, .4); } return t < this.end;
  }
  // Pieces melt flat into the slime at the end.
  draw(put) {
    const t = this.t, m = lin(t, this.end - .75, this.end), k = 1 - ease(m) * .97, wide = 1 + .35 * m, ice = this.way === 3 ? 1 : 0, glow = this.way === 1 && t < .8 ? Math.max(0, Math.sin(t * t * 60)) * .55 * t / .8 : t < .12 ? .5 : 0;
    for (let i = 0; i < 6; i++) {
      if (i === 0 && this.gone) continue; const o = this.loose[i]; if (o) { M.compose(o.p, o.q, s1.setScalar(this.s)); M.multiply(A.makeTranslation(-o.c.x, -o.c.y, -o.c.z)); } else M.copy(this.pose(i));
      if (m > 0) { const cx = o ? o.p.x : this.x, cz = o ? o.p.z : this.z; A.set(wide, 0, 0, cx * (1 - wide), 0, k, 0, 0, 0, 0, wide, cz * (1 - wide), 0, 0, 0, 1); M.premultiply(A); }
      put(i, M, glow, ice, o ? o.p.x : M.elements[12], o ? o.p.z : M.elements[14]);
    }
  }
}
