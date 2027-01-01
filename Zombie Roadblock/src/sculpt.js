// A tiny digital sculptor. Shapes are blended as distance fields, turned into smooth meshes and given baked soft shadows.
// Everything is generated on the device, so rich characters cost no download.
const T = window.THREE;
const V = (x, y, z) => new T.Vector3(x, y, z);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const inv = rot => { if (!rot) return null; const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rot[0], rot[1], rot[2])).transpose().elements; return [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]; };

function dist(p, x, y, z) {
  x -= p.x; y -= p.y; z -= p.z;
  if (p.m) { const m = p.m, a = m[0] * x + m[1] * y + m[2] * z, b = m[3] * x + m[4] * y + m[5] * z; z = m[6] * x + m[7] * y + m[8] * z; x = a; y = b; }
  if (p.t === 0) return (Math.sqrt(x * x * p.ia + y * y * p.ib + z * z * p.ic) - 1) * p.mn;                     // ellipsoid
  if (p.t === 1) {                                                                                              // tapered limb
    const h = Math.max(0, Math.min(1, (x * p.dx + y * p.dy + z * p.dz) * p.il)), a = x - p.dx * h, b = y - p.dy * h, c = z - p.dz * h; return Math.sqrt(a * a + b * b + c * c) - (p.r + (p.q - p.r) * h);
  }
  if (p.t === 2) {                                                                                              // rounded box
    const a = Math.abs(x) - p.a, b = Math.abs(y) - p.b, c = Math.abs(z) - p.c, u = Math.max(a, 0), v = Math.max(b, 0), w = Math.max(c, 0); return Math.sqrt(u * u + v * v + w * w) + Math.min(Math.max(a, b, c), 0) - p.r;
  }
  const q = Math.sqrt(x * x + z * z) - p.a; return Math.sqrt(q * q + y * y) - p.r;                                 // ring lying flat
}
function field(g, x, y, z) { let d = 1e9; for (const p of g.p) { const q = dist(p, x, y, z); d = p.cut ? -smin(-d, q, p.k) : d > 1e8 ? q : smin(d, q, p.k); } return d; }

const FINE = [[.05, .5], [.13, .5]], ROUGH = [[.09, 1]];
export class Sculpt {
  // detail: 1 full, larger numbers are coarser. Parts marked fine are dropped on coarse versions.
  constructor(lod = 1) { this.lod = lod; this.P = []; this.N = []; this.C = []; this.L = []; this.M = []; this.I = []; this.gs = []; this.cur = null; }
  // Start a part. c color, team 0 none / 1 uniform / 2 skin / 3 glowing / 4 glowing and never simplified / -1 plain and never simplified (eyes), limb + pv swing with the walk, k blend, h mesh cell
  part(o) { this.cur = { c: o.c === undefined ? 0xffffff : o.c, team: o.team || 0, limb: o.limb || 0, pv: o.pv || 0, k: o.k || .05, h: o.h || .05, fine: o.fine, p: [] }; if (!(o.fine && this.lod > 1.3)) this.gs.push(this.cur); return this; }
  put(p, o = {}) { p.k = o.k || this.cur.k; p.cut = o.cut; p.m = inv(o.rot); if (o.c !== undefined) { p.col = new T.Color(o.c); this.cur.mix = true; } this.cur.p.push(p); return this; }
  ball(at, r, o) { const [a, b, c] = typeof r === 'number' ? [r, r, r] : r; return this.put({ t: 0, x: at[0], y: at[1], z: at[2], ia: 1 / a / a, ib: 1 / b / b, ic: 1 / c / c, mn: Math.min(a, b, c), R: Math.max(a, b, c) }, o); }
  limb(a, b, r, q = r, o) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = dx * dx + dy * dy + dz * dz; return this.put({ t: 1, x: a[0], y: a[1], z: a[2], dx, dy, dz, il: 1 / (l || 1), r, q, R: Math.sqrt(l) + Math.max(r, q) }, o); }
  box(at, s, r = .03, o) { return this.put({ t: 2, x: at[0], y: at[1], z: at[2], a: Math.max(.001, s[0] - r), b: Math.max(.001, s[1] - r), c: Math.max(.001, s[2] - r), r, R: Math.hypot(...s) }, o); }
  ring(at, a, r, o) { return this.put({ t: 3, x: at[0], y: at[1], z: at[2], a, r, R: a + r }, o); }
  both(f) { f(-1); f(1); return this; }

  // Crisp primitives for small hard details
  solid(g, o) {
    if (o.fine && this.lod > 1.3) return this;
    const m = new T.Matrix4().compose(V(...(o.at || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.rot || [0, 0, 0]))), V(...(o.s || [1, 1, 1]))); g.applyMatrix4(m);
    const base = this.P.length / 3, P = g.attributes.position, N = g.attributes.normal, c = new T.Color(o.c === undefined ? 0xffffff : o.c);
    for (let i = 0; i < P.count; i++) { this.P.push(P.getX(i), P.getY(i), P.getZ(i)); this.N.push(N.getX(i), N.getY(i), N.getZ(i)); this.C.push(c.r, c.g, c.b); this.L.push(o.limb || 0, o.pv || 0); this.M.push(o.team || 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.I.push(base + i); return this;
  }
  seg(n) { return Math.max(4, Math.round(n / Math.pow(this.lod, .8))); }
  cyl(a, b, h, o, k = 12) { return this.solid(new T.CylinderGeometry(a, b, h, this.seg(k)), o); }
  cube(w, h, d, o) { return this.solid(new T.BoxGeometry(w, h, d), o); }
  orb(r, o, k = 10) { return this.solid(new T.SphereGeometry(r, this.seg(k), Math.max(3, Math.round(this.seg(k) * .7))), o); }
  cone(r, h, o, k = 9) { return this.solid(new T.ConeGeometry(r, h, this.seg(k)), o); }
  hoop(r, t, o, k = 18) { return this.solid(new T.TorusGeometry(r, t, this.seg(7), this.seg(k)), o); }

  mesh(g) {
    if (!g.p.length) return;
    let thin = 1; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of g.p) { if (p.cut) continue; thin = Math.min(thin, p.t === 0 ? p.mn : p.t === 1 ? Math.max(p.r, p.q) : p.t === 2 ? Math.min(p.a, p.b, p.c) + p.r : p.r); const c = [p.x, p.y, p.z]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i] - p.R); hi[i] = Math.max(hi[i], c[i] + p.R); } }
    const h = Math.min(g.h * this.lod, Math.max(.012, thin * (this.lod > 1.3 ? 1.75 : 1.05))), n = [0, 1, 2].map(i => { lo[i] -= h * 1.6; return Math.ceil((hi[i] + h * 1.6 - lo[i]) / h); }), [X, Y, Z] = n, sx = X + 1, sxy = sx * (Y + 1);
    const F = new Float32Array(sxy * (Z + 1)).fill(NaN), ids = new Int32Array(sxy * (Z + 1)).fill(-1), cells = [], q = new Float32Array(8);
    const at = (i, j, k) => { const a = i + j * sx + k * sxy; let v = F[a]; if (v !== v) v = F[a] = field(g, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); return v; };
    const B = 4, reach = h * B * .87 * 1.15 + g.k * .3;
    for (let bz = 0; bz < Z; bz += B) for (let by = 0; by < Y; by += B) for (let bx = 0; bx < X; bx += B) {
      if (Math.abs(field(g, lo[0] + (bx + 2) * h, lo[1] + (by + 2) * h, lo[2] + (bz + 2) * h)) > reach) continue;
      for (let k = bz; k < Math.min(Z, bz + B); k++) for (let j = by; j < Math.min(Y, by + B); j++) for (let i = bx; i < Math.min(X, bx + B); i++) {
        let neg = 0; for (let c = 0; c < 8; c++) { q[c] = at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2)); if (q[c] < 0) neg++; } if (!neg || neg === 8) continue;
        let x = 0, y = 0, z = 0, m = 0;
        for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) { if (a & b) continue; const e = a | b; if ((q[a] < 0) === (q[e] < 0)) continue; const t = q[a] / (q[a] - q[e]); x += (a & 1) + (b === 1 ? t : 0); y += (a >> 1 & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); m++; }
        x = lo[0] + (i + x / m) * h; y = lo[1] + (j + y / m) * h; z = lo[2] + (k + z / m) * h; let gx, gy, gz, l;
        for (let r = 0; r < 2; r++) { const e = h * .25, d = field(g, x, y, z); gx = (field(g, x + e, y, z) - d) / e; gy = (field(g, x, y + e, z) - d) / e; gz = (field(g, x, y, z + e) - d) / e; l = gx * gx + gy * gy + gz * gz || 1; if (!r) { const s = Math.max(-h, Math.min(h, d / l)); x -= gx * s; y -= gy * s; z -= gz * s; } }
        l = Math.sqrt(l); ids[i + j * sx + k * sxy] = this.P.length / 3; cells.push(i, j, k); this.P.push(x, y, z); this.N.push(gx / l, gy / l, gz / l); this.color(g, x, y, z); this.L.push(g.limb, g.pv); this.M.push(g.team);
      }
    }
    const id = (i, j, k) => i < 0 || j < 0 || k < 0 ? -1 : ids[i + j * sx + k * sxy], quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) this.I.push(a, c, b, a, d, c); else this.I.push(a, b, c, a, c, d); };
    for (let c = 0; c < cells.length; c += 3) {
      const i = cells[c], j = cells[c + 1], k = cells[c + 2], s = at(i, j, k) < 0;
      if (s !== at(i + 1, j, k) < 0) quad(id(i, j, k), id(i, j - 1, k), id(i, j - 1, k - 1), id(i, j, k - 1), !s);
      if (s !== at(i, j + 1, k) < 0) quad(id(i, j, k), id(i, j, k - 1), id(i - 1, j, k - 1), id(i - 1, j, k), !s);
      if (s !== at(i, j, k + 1) < 0) quad(id(i, j, k), id(i - 1, j, k), id(i - 1, j - 1, k), id(i, j - 1, k), !s);
    }
  }
  color(g, x, y, z) {
    const b = new T.Color(g.c); if (!g.mix) { this.C.push(b.r, b.g, b.b); return; }
    let r = 0, e = 0, l = 0, w = 0; for (const p of g.p) { if (p.cut) continue; const k = Math.exp(-Math.max(-.05, dist(p, x, y, z)) * 70), c = p.col || b; r += c.r * k; e += c.g * k; l += c.b * k; w += k; } this.C.push(r / w, e / w, l / w);
  }
  // With Sculpt.defer on, the unfinished shape comes back so it can be built in small slices with steps().
  done() { if (Sculpt.defer) return this; const it = this.steps(); let r; do r = it.next(); while (!r.done); return r.value; }
  * steps() {
    for (const g of this.gs) { this.mesh(g); yield; }
    // Soft contact shadows: look a short way out from each point and darken it if something else is close.
    const list = this.gs.filter(g => g.p.length).map(g => { let r = 0, c = [0, 0, 0], n = 0; for (const p of g.p) if (!p.cut) { c[0] += p.x; c[1] += p.y; c[2] += p.z; n++; } c = c.map(v => v / n); for (const p of g.p) if (!p.cut) r = Math.max(r, Math.hypot(p.x - c[0], p.y - c[1], p.z - c[2]) + p.R); return { g, c, r }; });
    let top = 0; for (let i = 1; i < this.P.length; i += 3) top = Math.max(top, this.P[i]);
    for (let i = 0; i < this.P.length; i += 3) {
      if (i % 900 === 0) yield;
      const x = this.P[i], y = this.P[i + 1], z = this.P[i + 2], a = this.N[i], b = this.N[i + 1], c = this.N[i + 2]; let o = 0; if (this.M[i / 3] > 2.5) continue;
      for (const [h, w] of this.lod > 1.6 ? ROUGH : FINE) { const X = x + a * h, Y = y + b * h, Z = z + c * h; let d = h; for (const q of list) if (Math.abs(X - q.c[0]) < q.r + h && Math.abs(Y - q.c[1]) < q.r + h && Math.abs(Z - q.c[2]) < q.r + h) d = Math.min(d, field(q.g, X, Y, Z)); o += w * Math.min(1, Math.max(0, (h - d) / h) * .8); }
      const f = (1 - .62 * o) * (.8 + .2 * Math.min(1, y / (top * .55))); this.C[i] *= f; this.C[i + 1] *= f * (1 - .04 * o); this.C[i + 2] *= f;
    }
    const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('color', f(this.C, 3)); g.setAttribute('aLimb', f(this.L, 2)); g.setAttribute('aTeam', f(this.M, 1)); g.setIndex(this.I); return g;
  }
}

// Merge every vertex inside a cell of size c. Triangles smaller than a pixel cost phones a lot and show nothing.
export function simplify(g, c, keep = true) {
  if (!c) return g; const at = g.attributes, P = at.position.array, N = at.normal.array, C = at.color.array, L = at.aLimb.array, M = at.aTeam.array, I = g.index.array, n = P.length / 3, ids = new Map(), to = new Uint32Array(n), v = [];
  for (let i = 0; i < n; i++) {
    const k = keep && (M[i] > 3.5 || M[i] < 0) ? 'e' + i : [Math.round(P[i * 3] / c), Math.round(P[i * 3 + 1] / c), Math.round(P[i * 3 + 2] / c), L[i * 2], M[i]].join(); let j = ids.get(k); if (j === undefined) { j = v.length; ids.set(k, j); v.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, L[i * 2], L[i * 2 + 1], M[i]]); }
    to[i] = j; const q = v[j]; for (let a = 0; a < 3; a++) { q[a] += P[i * 3 + a]; q[3 + a] += N[i * 3 + a]; q[6 + a] += C[i * 3 + a]; } q[9]++;
  }
  const o = { position: [], normal: [], color: [], aLimb: [], aTeam: [] }, idx = [], seen = new Set();
  for (const q of v) { const w = 1 / q[9], l = Math.hypot(q[3], q[4], q[5]) || 1; o.position.push(q[0] * w, q[1] * w, q[2] * w); o.normal.push(q[3] / l, q[4] / l, q[5] / l); o.color.push(q[6] * w, q[7] * w, q[8] * w); o.aLimb.push(q[10], q[11]); o.aTeam.push(q[12]); }
  for (let i = 0; i < I.length; i += 3) { let a = to[I[i]], b = to[I[i + 1]], d = to[I[i + 2]]; if (a === b || b === d || a === d) continue; while (a > b || a > d) { const t = a; a = b; b = d; d = t; } const k = (a * 65536 + b) * 65536 + d; if (seen.has(k)) continue; seen.add(k); idx.push(a, b, d); }
  const r = new T.BufferGeometry(); for (const k in o) r.setAttribute(k, new T.Float32BufferAttribute(o[k], k === 'aLimb' ? 2 : k === 'aTeam' ? 1 : 3)); r.setIndex(idx); g.dispose(); return r;
}
// Bake meshes that share a material into one, so they cost a single draw call.
export function bake(list) {
  const P = [], N = [], I = [], v = new T.Vector3(), nm = new T.Matrix3();
  for (const m of list) { m.updateMatrix(); nm.getNormalMatrix(m.matrix); const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, b = P.length / 3; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); } for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); r.setIndex(I); for (const m of list) m.geometry.dispose(); return new T.Mesh(r, list[0].material);
}
