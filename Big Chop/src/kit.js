// Procedural toon models. Kit merges coloured primitives into one geometry; Batch draws many copies with ink outlines.
// One shader animates everything: walking limbs, waving tails, flapping wings.
const T = window.THREE, { sin, cos, PI, max, min, abs } = Math;
export const INK = 0x17352f;
export const ramp = new T.DataTexture(new Uint8Array([158, 158, 222, 255]), 4, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
const HEAD = `attribute vec2 aL; attribute vec3 aA; attribute float aT; attribute vec3 aS;
vec3 bend(vec3 p, float n){ float k=aL.x; if(k<.5) return p;
 float s=sin(aA.x)*aA.y;
 if(k<4.5){ float a = k<1.5? s : k<2.5? -s : k<3.5? -s*.8-aA.z : s*.8-aA.z; float c=cos(a), d=sin(a); float y=p.y-aL.y*n; return vec3(p.x, y*c-p.z*d+aL.y*n, y*d+p.z*c); }
 if(n<.5) return p;
 if(k<5.5){ float w=clamp(.35-p.z,0.,2.); p.x+=sin(aA.x+p.z*2.6)*aA.y*w*.5; return p; }
 if(k<6.5){ p.y+=abs(p.x)*sin(aA.x+p.z)*aA.y; return p; }
 p.x+=sin(aA.x+p.y*4.+p.z*3.)*aA.y*aL.y; return p; }`;
export const patch = (m, w) => { m.onBeforeCompile = s => {
  if (w !== undefined) s.uniforms.uW = { value: w };
  s.vertexShader = (w !== undefined ? 'uniform float uW;\n' : '') + s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = bend(normal, 0.);')
    .replace('#include <begin_vertex>', w !== undefined ? 'vec3 transformed = bend(position + aS*uW, 1.);' : 'vec3 transformed = bend(position, 1.);')
    .replace('#include <color_vertex>', '#ifdef USE_COLOR\n vColor = color;\n #ifdef USE_INSTANCING_COLOR\n vColor.xyz *= mix(vec3(1.), instanceColor.xyz, aT);\n #endif\n#endif');
}; m.customProgramCacheKey = () => 'sl' + (w === undefined ? '' : 'o'); return m; };
export const toon = patch(new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }));
const inks = {}; export const inkMat = w => inks[w] || (inks[w] = patch(new T.MeshBasicMaterial({ color: INK, side: T.BackSide }), w));

export class Kit {
  constructor(lo) { this.lo = lo; this.p = []; this.n = []; this.c = []; this.t = []; this.l = []; this.i = []; this.lb = 0; this.pv = 0; }
  limb(k = 0, pv = 0) { this.lb = k; this.pv = pv; return this; }
  add(g, c, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, tint = 0) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz)), q = g.clone().applyMatrix4(m), b = this.p.length / 3, P = q.attributes.position, N = q.attributes.normal, k = new T.Color(c);
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(k.r, k.g, k.b); this.t.push(tint); this.l.push(this.lb, this.pv); }
    const I = q.index; for (let i = 0; i < I.count; i++) this.i.push(b + I.getX(i)); q.dispose(); return this;
  }
  ball(c, x, y, z, sx, sy, sz, o = {}) { return this.add(this.lo ? max(sx, sy, sz) > .26 ? BALLM : max(sx, sy, sz) > .1 ? BALLS : BALLT : o.hi ? BALL2 : BALL, c, x, y, z, sx, sy, sz, o.rx, o.ry, o.rz, o.t); }
  box(c, x, y, z, w, h, d, o = {}) { return this.add(BOX, c, x, y, z, w, h, d, o.rx, o.ry, o.rz, o.t); }
  cyl(c, x, y, z, r, h, o = {}) { return this.add(o.n === 6 || this.lo === true || this.lo === 1 ? CYL6 : this.lo ? CYLO : CYL, c, x, y, z, r, h, o.r2 || r, o.rx, o.ry, o.rz, o.t); }
  cone(c, x, y, z, r, h, o = {}) { return this.add(o.n === 5 || this.lo ? CONE5 : CONE, c, x, y, z, r, h, o.r2 || r, o.rx, o.ry, o.rz, o.t); }
  ring(c, x, y, z, r, th, o = {}) { const g = new T.TorusGeometry(r, th, this.lo ? 4 : 6, this.lo ? 9 : o.seg || 16, o.arc || PI * 2); return this.add(g, c, x, y, z, 1, 1, 1, o.rx, o.ry, o.rz, o.t); }
  // Merge a ready geometry that carries its own colors
  raw(g, x = 0, y = 0, z = 0, s = 1) { const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, I = g.index; for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i) * s + x, P.getY(i) * s + y, P.getZ(i) * s + z); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(K.getX(i), K.getY(i), K.getZ(i)); this.t.push(0); this.l.push(this.lb, this.pv); } for (let i = 0; i < I.count; i++) this.i.push(b + I.getX(i)); return this; }
  // Merge another kit
  join(q) { const b = this.p.length / 3; for (const k of 'pnctl') for (const v of q[k]) this[k].push(v); for (const v of q.i) this.i.push(v + b); return this; }
  // Turn and move everything added so far
  xf(m) { const v = new T.Vector3(), q = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < this.p.length; i += 3) { v.set(this.p[i], this.p[i + 1], this.p[i + 2]).applyMatrix4(m); this.p[i] = v.x; this.p[i + 1] = v.y; this.p[i + 2] = v.z; v.set(this.n[i], this.n[i + 1], this.n[i + 2]).applyMatrix3(q).normalize(); this.n[i] = v.x; this.n[i + 1] = v.y; this.n[i + 2] = v.z; } return this; }
  geo() {
    const g = new T.BufferGeometry(), f = (a, n) => new T.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aT', f(this.t, 1)); g.setAttribute('aL', f(this.l, 2)); g.setIndex(this.i);
    // Averaged normals keep the ink outline closed around hard corners
    const map = {}, S = new Float32Array(this.p.length), key = i => Math.round(this.p[i * 3] * 500) + ',' + Math.round(this.p[i * 3 + 1] * 500) + ',' + Math.round(this.p[i * 3 + 2] * 500);
    for (let i = 0; i < this.p.length / 3; i++) { const k = key(i), m = map[k] || (map[k] = [0, 0, 0]); for (let j = 0; j < 3; j++) m[j] += this.n[i * 3 + j]; }
    for (let i = 0; i < this.p.length / 3; i++) { const m = map[key(i)], l = Math.hypot(...m) || 1; for (let j = 0; j < 3; j++) S[i * 3 + j] = m[j] / l; }
    g.setAttribute('aS', new T.BufferAttribute(S, 3)); g.computeBoundingSphere(); return g;
  }
}
export const BALLM = new T.SphereGeometry(1, 9, 6), BALLS = new T.SphereGeometry(1, 6, 4), BALLT = new T.OctahedronGeometry(1, 0).toNonIndexed(); BALLT.setIndex([...Array(24).keys()]);
export const BALL = new T.SphereGeometry(1, 10, 7), BALL2 = new T.SphereGeometry(1, 16, 11), BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 12), CYL6 = new T.CylinderGeometry(1, 1, 1, 7), CONE = new T.ConeGeometry(1, 1, 9), CONE5 = new T.ConeGeometry(1, 1, 5);

const M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(0, 0, 0, 'YXZ'), V1 = new T.Vector3(), V2 = new T.Vector3(), C = new T.Color();
// Small things made by the hundred: ten sides and no underside
const CYLO = new T.CylinderGeometry(1, 1, 1, 10); { const I = [...CYLO.index.array]; CYLO.setIndex(I.slice(0, 90)); }
export class Batch {
  constructor(parent, geo, max, o = {}) {
    this.max = max; const g = geo.clone(); this.aA = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage); g.setAttribute('aA', this.aA);
    this.m = new T.InstancedMesh(g, o.mat || toon, max); this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.m.setColorAt(0, C.set(0xffffff)); this.m.instanceColor.setUsage(T.DynamicDrawUsage); this.m.frustumCulled = false; this.m.count = 0; if (o.order) this.m.renderOrder = o.order; parent.add(this.m);
    if (o.ink !== 0) { this.o = new T.InstancedMesh(g, inkMat(o.ink || .035), max); this.o.instanceMatrix = this.m.instanceMatrix; this.o.frustumCulled = false; this.o.count = 0; parent.add(this.o); }
  }
  begin() { this.k = 0; }
  add(x, y, z, ry = 0, s = 1, color = 0xffffff, ph = 0, amp = 0, pose = 0, rx = 0, rz = 0, sy = 0) {
    if (this.k >= this.max) return; const i = this.k++; EU.set(rx, ry, rz); this.m.setMatrixAt(i, M.compose(V1.set(x, y, z), Q.setFromEuler(EU), V2.set(s, sy || s, s))); this.m.setColorAt(i, C.set(color)); this.aA.setXYZ(i, ph, amp, pose);
  }
  end() { this.m.count = this.k; this.m.visible = this.k > 0; if (this.o) { this.o.count = this.k; this.o.visible = this.k > 0; } if (!this.k) return; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; this.aA.needsUpdate = true; }
  dispose() { this.m.geometry.dispose(); this.m.dispose(); this.m.removeFromParent(); if (this.o) this.o.removeFromParent(); }
}
export function solid(kit, w = .035) { const g = kit.geo(), o = new T.Group(), m = new T.Mesh(g, toon); m.castShadow = m.receiveShadow = true; o.add(m); if (w) o.add(new T.Mesh(g, inkMat(w))); o.free = () => { g.dispose(); o.removeFromParent(); }; return o; }

// Fixed scenery cut into tiles that share one vertex buffer, so tiles off screen are skipped
export function scenery(kit, w, S = 15) {
  const g = kit.geo(), P = g.attributes.position, I = g.index, tiles = {}, o = new T.Group(), list = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), k = Math.floor(P.getX(a) / S) + ',' + Math.floor(P.getZ(a) / S); (tiles[k] || (tiles[k] = [])).push(a, I.getX(i + 1), I.getX(i + 2)); }
  for (const k in tiles) { const q = new T.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(tiles[k]); const b = new T.Box3(), v = new T.Vector3(); for (const i of tiles[k]) b.expandByPoint(v.fromBufferAttribute(P, i)); q.boundingSphere = b.getBoundingSphere(new T.Sphere()); q.boundingSphere.radius += w; const m = new T.Mesh(q, toon); m.castShadow = m.receiveShadow = true; o.add(m); if (w) o.add(new T.Mesh(q, inkMat(w))); list.push(q); }
  o.free = () => { list.forEach(q => q.dispose()); g.dispose(); o.removeFromParent(); }; return o;
}

