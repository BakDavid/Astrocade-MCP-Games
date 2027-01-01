// Procedural toon models. Kit merges coloured primitives into one geometry; Batch draws many copies with ink outlines.
// One shader animates everything: legs (1, 2), arms (3, 4), cloth and tails (7), the bow arm (8) and the drawing arm (9). It also draws hit flashes and ice.
const T = window.THREE, { sin, cos, PI, max, min, abs, sqrt } = Math;
// Colours are parsed once and kept as linear numbers
const TINT = new T.Color(), RGB = new Map(), rgb = c => { let v = RGB.get(c); if (!v) { TINT.set(c); RGB.set(c, v = [TINT.r, TINT.g, TINT.b]); } return v; };
export const INK = 0x1d2a4a;
const ramp = new T.DataTexture(new Uint8Array([158, 158, 222, 255]), 4, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
const HEAD = `attribute vec2 aL; attribute vec3 aA; attribute float aT; attribute vec3 aS;
vec3 bend(vec3 p, float n){ float k=aL.x; if(k<.5) return p; float s=sin(aA.x)*aA.y, up=k>8.5? smoothstep(.7,1.3,aA.z) : 0.;
 if(k<4.5||k>7.5){ float a = k>8.5? -s*.8*(1.-up)-min(aA.z,1.35) : k>7.5? -s*.25-aA.z : k<1.5? s : k<2.5? -s : k<3.5? -s*.8-aA.z : s*.8-aA.z; float c=cos(a), d=sin(a); float y=p.y-aL.y*n; return vec3(p.x+up*n*.34, y*c-p.z*d+aL.y*n, y*d+p.z*c-up*n*.1); }
 if(n<.5) return p;
 if(k<5.5){ float w=clamp(.35-p.z,0.,2.); p.x+=sin(aA.x+p.z*2.6)*aA.y*w*.5; return p; }
 if(k<6.5){ p.y+=abs(p.x)*sin(aA.x+p.z)*aA.y; return p; }
 p.x+=sin(aA.x+p.y*4.+p.z*3.)*aA.y*aL.y; return p; }`;
const patch = (m, w) => { m.onBeforeCompile = s => {
  if (w !== undefined) s.uniforms.uW = { value: w };
  s.vertexShader = (w !== undefined ? 'uniform float uW;\n' : '') + s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = bend(normal, 0.);')
    .replace('#include <begin_vertex>', w !== undefined ? 'vec3 transformed = bend(position + aS*uW, 1.);' : 'vec3 transformed = bend(position, 1.);')
    .replace('#include <color_vertex>', '#ifdef USE_COLOR\n vColor = color;\n #ifdef USE_INSTANCING_COLOR\n float fl=step(1.5,instanceColor.r), ic=step(1.5,instanceColor.g), sl=step(1.5,instanceColor.b); vColor.xyz *= mix(vec3(1.), instanceColor.xyz-vec3(fl,ic,sl)*2., aT); ic=max(ic,sl*.42); vColor.xyz=mix(mix(vColor.xyz,vec3(.42,.8,1.),ic*.7),vec3(1.),fl*.72);\n #endif\n#endif');
}; m.customProgramCacheKey = () => 'cs' + (w === undefined ? '' : 'o'); return m; };
export const toon = patch(new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }));
const inks = {}; export const inkMat = w => inks[w] || (inks[w] = patch(new T.MeshBasicMaterial({ color: INK, side: T.BackSide }), w));

export class Kit {
  constructor(lo) { this.lo = lo; this.p = []; this.n = []; this.c = []; this.t = []; this.l = []; this.i = []; this.lb = 0; this.pv = 0; }
  limb(k = 0, pv = 0) { this.lb = k; this.pv = pv; return this; }
  // lo: 0 full detail for portraits, .5 for the battlefield, 1 for weak phones
  add(g, c, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, tint = 0) {
    const { p, n, c: col, t, l, i: idx } = this, P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, b = p.length / 3, k = rgb(c), a = cos(rx), h = sin(rx), u = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz); (this.s || (this.s = [])).push([p.length, x, y, z, this.lb]);
    const m0 = u * e + d * f * h, m1 = a * f, m2 = u * f * h - d * e, m4 = d * e * h - u * f, m5 = a * e, m6 = d * f + u * e * h, m8 = a * d, m9 = -h, m10 = a * u, ix = 1 / (sx || 1e-6), iy = 1 / (sy || 1e-6), iz = 1 / (sz || 1e-6);
    for (let v = 0; v < P.length; v += 3) {
      const X = P[v] * sx, Y = P[v + 1] * sy, Z = P[v + 2] * sz, q = N[v] * ix, w = N[v + 1] * iy, o = N[v + 2] * iz, r = 1 / (sqrt(q * q + w * w + o * o) || 1);
      p.push(m0 * X + m4 * Y + m8 * Z + x, m1 * X + m5 * Y + m9 * Z + y, m2 * X + m6 * Y + m10 * Z + z); n.push((m0 * q + m4 * w + m8 * o) * r, (m1 * q + m5 * w + m9 * o) * r, (m2 * q + m6 * w + m10 * o) * r); col.push(k[0], k[1], k[2]); t.push(tint); l.push(this.lb, this.pv);
    }
    for (let v = 0; v < I.length; v++) idx.push(b + I[v]); return this;
  }
  ball(c, x, y, z, sx, sy, sz, o = {}) { const m = max(sx, sy, sz), g = this.lo === 1 ? m > .26 ? BALLM : m > .1 ? BALLS : BALLT : this.lo ? m > .26 ? o.hi && m > .4 ? BALL2 : BALL : m > .1 ? BALLM : BALLS : o.hi ? BALL2 : BALL; return this.add(g, c, x, y, z, sx, sy, sz, o.rx, o.ry, o.rz, o.t); }
  box(c, x, y, z, w, h, d, o = {}) { return this.add(BOX, c, x, y, z, w, h, d, o.rx, o.ry, o.rz, o.t); }
  cyl(c, x, y, z, r, h, o = {}) { return this.add(o.n === 6 || this.lo === 1 || (this.lo && max(r, o.r2 || r) < .12) ? CYL6 : CYL, c, x, y, z, r, h, o.r2 || r, o.rx, o.ry, o.rz, o.t); }
  cone(c, x, y, z, r, h, o = {}) { return this.add(o.n === 5 || this.lo === 1 || (this.lo && r < .08) ? CONE5 : CONE, c, x, y, z, r, h, o.r2 || r, o.rx, o.ry, o.rz, o.t); }
  ring(c, x, y, z, r, th, o = {}) { const g = new T.TorusGeometry(r, th, this.lo ? 4 : 6, this.lo ? 9 : o.seg || 16, o.arc || PI * 2); return this.add(g, c, x, y, z, 1, 1, 1, o.rx, o.ry, o.rz, o.t); }
  // Lift everything added since vertex i, joints included; still: 1 stops its legs, 2 its arms too
  lift(i, x, y, z, still = 0) { for (let v = i / 3; v < this.p.length / 3; v++) { this.p[v * 3] += x; this.p[v * 3 + 1] += y; this.p[v * 3 + 2] += z; this.l[v * 2 + 1] += y; if (still && (this.l[v * 2] < 7 || still > 1)) this.l[v * 2] = 0; } return this; }
  // Enlarge the head and tip it back, so the face reads from the high camera
  head(f, a) { const s = sin(a), c = cos(a); (this.s || []).forEach(([i0, x, y, z, l], n) => { if (l || y < 1.2 || (abs(x) > .45 && y < 1.3) || (z < -.4 && y < 1.8 && abs(x) > .05)) return; const e = this.s[n + 1] ? this.s[n + 1][0] : this.p.length; for (let i = i0; i < e; i += 3) { const u = (this.p[i + 1] - 1.12) * f, v = this.p[i + 2] * f, p = this.n[i + 1], q = this.n[i + 2]; this.p[i] *= f; this.p[i + 1] = 1.12 + u * c - v * s; this.p[i + 2] = v * c + u * s; this.n[i + 1] = p * c - q * s; this.n[i + 2] = q * c + p * s; } }); return this; }
  // Leaves out faces that can never be seen: buried in the sand or past the side of the screen
  trim() { const p = this.p, out = [], I = this.i; for (let v = 0; v < I.length; v += 3) { const a = I[v] * 3, b = I[v + 1] * 3, c = I[v + 2] * 3; if (max(p[a + 1], p[b + 1], p[c + 1]) > -.05 && min(abs(p[a]), abs(p[b]), abs(p[c])) < 10.4) out.push(I[v], I[v + 1], I[v + 2]); } this.i = out; return this; }
  geo() {
    const g = new T.BufferGeometry(), f = (a, n) => new T.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aT', f(this.t, 1)); g.setAttribute('aL', f(this.l, 2)); g.setIndex(this.i);
    // Averaged normals keep the ink outline closed around hard corners. A small hash table finds vertices in the same spot
    const N = this.p.length / 3, S = new Float32Array(N * 3), q = new Int32Array(N * 3), rep = new Int32Array(N); let size = 16; while (size < N * 2) size *= 2; const tab = new Int32Array(size).fill(-1); for (let i = 0; i < N * 3; i++) q[i] = Math.round(this.p[i] * 500);
    for (let i = 0; i < N; i++) { const a = q[i * 3], b = q[i * 3 + 1], c = q[i * 3 + 2]; let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & (size - 1); for (;;) { const j = tab[h]; if (j < 0) { tab[h] = rep[i] = i; break; } if (q[j * 3] === a && q[j * 3 + 1] === b && q[j * 3 + 2] === c) { rep[i] = j; break; } h = (h + 1) & (size - 1); } const r = rep[i] * 3; S[r] += this.n[i * 3]; S[r + 1] += this.n[i * 3 + 1]; S[r + 2] += this.n[i * 3 + 2]; }
    for (let i = 0; i < N; i++) { const r = rep[i] * 3, o = i * 3; if (rep[i] === i) { const l = sqrt(S[r] * S[r] + S[r + 1] * S[r + 1] + S[r + 2] * S[r + 2]) || 1; S[r] /= l; S[r + 1] /= l; S[r + 2] /= l; } else { S[o] = S[r]; S[o + 1] = S[r + 1]; S[o + 2] = S[r + 2]; } }
    g.setAttribute('aS', new T.BufferAttribute(S, 3)); g.computeBoundingSphere(); return g;
  }
}
const BALLM = new T.SphereGeometry(1, 9, 6), BALLS = new T.SphereGeometry(1, 6, 4), BALLT = new T.OctahedronGeometry(1, 0).toNonIndexed(); BALLT.setIndex([...Array(24).keys()]);
const BALL = new T.SphereGeometry(1, 10, 7), BALL2 = new T.SphereGeometry(1, 16, 11), BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 12), CYL6 = new T.CylinderGeometry(1, 1, 1, 7), CONE = new T.ConeGeometry(1, 1, 9), FIR = (() => { const g = new T.ConeGeometry(1, 1, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) { const a = Math.atan2(P.getX(i), P.getZ(i)), r = Math.hypot(P.getX(i), P.getZ(i)); if (r > .1) { const k = Math.round(a / (PI / 7)) % 2 ? .72 : 1.04; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); P.setY(i, k > 1 ? -.6 : -.42); } } g.computeVertexNormals(); return g; })(), CONE5 = new T.ConeGeometry(1, 1, 5);

export class Batch {
  constructor(parent, geo, max, o = {}) {
    this.max = max; const g = geo.clone(); this.aA = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage); this.plain = !!o.mat; g.setAttribute('aA', this.aA);
    this.m = new T.InstancedMesh(g, o.mat || toon, max); this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.m.setColorAt(0, TINT.set(0xffffff)); this.m.instanceColor.setUsage(T.DynamicDrawUsage); this.m.frustumCulled = this.m.matrixAutoUpdate = false; this.m.count = 0; if (o.order) this.m.renderOrder = o.order; parent.add(this.m); this.M = this.m.instanceMatrix.array; this.C = this.m.instanceColor.array; this.k = 0;
    if (o.ink !== 0) { this.o = new T.InstancedMesh(g, inkMat(o.ink || .035), max); this.o.instanceMatrix = this.m.instanceMatrix; this.o.frustumCulled = this.o.matrixAutoUpdate = false; this.o.count = 0; parent.add(this.o); }
  }
  begin() { this.k = 0; }
  // Writes one copy straight into the buffers: turn y, x, z like Euler 'YXZ', then scale
  set(i, x, y, z, rx, ry, rz, sx, sy, sz, color, fr, fg, fb) {
    const M = this.M, o = i * 16, u = cos(ry), d = sin(ry); if (rx || rz) { const a = cos(rx), h = sin(rx), e = cos(rz), f = sin(rz); M[o] = (u * e + d * f * h) * sx; M[o + 1] = a * f * sx; M[o + 2] = (u * f * h - d * e) * sx; M[o + 4] = (d * e * h - u * f) * sy; M[o + 5] = a * e * sy; M[o + 6] = (d * f + u * e * h) * sy; M[o + 8] = a * d * sz; M[o + 9] = -h * sz; M[o + 10] = a * u * sz; } else { M[o] = u * sx; M[o + 1] = 0; M[o + 2] = -d * sx; M[o + 4] = 0; M[o + 5] = sy; M[o + 6] = 0; M[o + 8] = d * sz; M[o + 9] = 0; M[o + 10] = u * sz; }
    M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; const c = rgb(color), C = this.C, q = i * 3; C[q] = c[0] + fr; C[q + 1] = c[1] + fg; C[q + 2] = c[2] + fb;
  }
  add(x, y, z, ry = 0, s = 1, color = 0xffffff, ph = 0, amp = 0, pose = 0, rx = 0, rz = 0, sy = 0, fx = 0) {
    if (this.k >= this.max) return; const i = this.k++, A = this.aA.array, q = i * 3; this.set(i, x, y, z, rx, ry, rz, s, sy || s, s, color, fx === 1 ? 2 : 0, fx === 2 ? 2 : 0, fx === 3 ? 2 : 0); A[q] = ph; A[q + 1] = amp; A[q + 2] = pose;
  }
  // Free scale on every axis, for bars, beams and flashes
  put(x, y, z, ry, rx, sx, sy, sz, color = 0xffffff, rz = 0) { if (this.k >= this.max) return; const i = this.k++; this.set(i, x, y, z, rx, ry, rz, sx, sy, sz, color, 0, 0, 0); if (!this.plain) { const A = this.aA.array, q = i * 3; A[q] = A[q + 1] = A[q + 2] = 0; } }
  // Only the copies in use are sent to the graphics chip, and an empty batch costs nothing. warm keeps it in the first frame so its shader is ready
  end(warm) { const k = this.k, m = this.m; m.count = k; m.visible = k > 0 || !!warm; if (this.o) { this.o.count = k; this.o.visible = m.visible; } if (!k) return; for (const [a, n] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [this.aA, 3]]) { if (a === this.aA && this.plain) continue; a.clearUpdateRanges(); a.addUpdateRange(0, k * n); a.needsUpdate = true; } }
  hide() { this.k = 0; this.end(); }
  dispose() { this.m.geometry.dispose(); this.m.dispose(); this.m.removeFromParent(); if (this.o) { this.o.dispose(); this.o.removeFromParent(); } }
}
export function solid(kit, w = .035, keep = false) { const g = kit.geo(), o = new T.Group(), m = new T.Mesh(g, toon); m.castShadow = m.receiveShadow = true; o.add(m); if (w) o.add(new T.Mesh(g, inkMat(w))); o.free = () => { if (!keep) g.dispose(); o.removeFromParent(); }; return o; }

export const at = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * PI * 2); }, both = f => { f(-1); f(1); };
