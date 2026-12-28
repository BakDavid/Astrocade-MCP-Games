// Procedural toon models. Kit merges coloured primitives into one geometry; Batch draws many copies with ink outlines.
// One shader animates everything: walking limbs, bending fish, flapping rays.
const T = window.THREE, { sin, cos, PI, max, min } = Math;
export const INK = 0x1d2a4a;
const ramp = new T.DataTexture(new Uint8Array([158, 158, 222, 255]), 4, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
const HEAD = `attribute vec2 aL; attribute vec3 aA; attribute float aT; attribute vec3 aS;
vec3 bend(vec3 p, float n){ float k=aL.x; if(k<.5) return p; float s=sin(aA.x)*aA.y;
 if(k<4.5){ float a = k<1.5? s : k<2.5? -s : k<3.5? -s*.8-aA.z : s*.8-aA.z; float c=cos(a), d=sin(a); float y=p.y-aL.y*n; return vec3(p.x, y*c-p.z*d+aL.y*n, y*d+p.z*c); }
 if(n<.5) return p;
 if(k<5.5){ float w=clamp(.35-p.z,0.,2.); p.x+=sin(aA.x+p.z*2.6)*aA.y*w*.5; return p; }
 if(k<6.5){ p.y+=abs(p.x)*sin(aA.x+p.z)*aA.y; return p; }
 p.x+=sin(aA.x+p.y*4.+p.z*3.)*aA.y*aL.y; return p; }`;
const patch = (m, w) => { m.onBeforeCompile = s => {
  if (w !== undefined) s.uniforms.uW = { value: w };
  s.vertexShader = (w !== undefined ? 'uniform float uW;\n' : '') + s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = bend(normal, 0.);')
    .replace('#include <begin_vertex>', w !== undefined ? 'vec3 transformed = bend(position + aS*uW, 1.);' : 'vec3 transformed = bend(position, 1.);')
    .replace('#include <color_vertex>', '#ifdef USE_COLOR\n vColor = color;\n #ifdef USE_INSTANCING_COLOR\n vColor.xyz *= mix(vec3(1.), instanceColor.xyz, aT);\n #endif\n#endif');
}; m.customProgramCacheKey = () => 'pc' + (w === undefined ? '' : 'o'); return m; };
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
  cyl(c, x, y, z, r, h, o = {}) { return this.add(o.n === 6 || this.lo === true || this.lo === 1 ? CYL6 : CYL, c, x, y, z, r, h, o.r2 || r, o.rx, o.ry, o.rz, o.t); }
  cone(c, x, y, z, r, h, o = {}) { return this.add(o.n === 5 || this.lo ? CONE5 : CONE, c, x, y, z, r, h, o.r2 || r, o.rx, o.ry, o.rz, o.t); }
  ring(c, x, y, z, r, th, o = {}) { const g = new T.TorusGeometry(r, th, this.lo ? 4 : 6, this.lo ? 9 : o.seg || 16, o.arc || PI * 2); return this.add(g, c, x, y, z, 1, 1, 1, o.rx, o.ry, o.rz, o.t); }
  geo() {
    const g = new T.BufferGeometry(), f = (a, n) => new T.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aT', f(this.t, 1)); g.setAttribute('aL', f(this.l, 2)); g.setIndex(this.i);
    // Averaged normals keep the ink outline closed around hard corners
    const map = {}, S = new Float32Array(this.p.length), key = i => Math.round(this.p[i * 3] * 500) + ',' + Math.round(this.p[i * 3 + 1] * 500) + ',' + Math.round(this.p[i * 3 + 2] * 500);
    for (let i = 0; i < this.p.length / 3; i++) { const k = key(i), m = map[k] || (map[k] = [0, 0, 0]); for (let j = 0; j < 3; j++) m[j] += this.n[i * 3 + j]; }
    for (let i = 0; i < this.p.length / 3; i++) { const m = map[key(i)], l = Math.hypot(...m) || 1; for (let j = 0; j < 3; j++) S[i * 3 + j] = m[j] / l; }
    g.setAttribute('aS', new T.BufferAttribute(S, 3)); g.computeBoundingSphere(); return g;
  }
}
const BALLM = new T.SphereGeometry(1, 9, 6), BALLS = new T.SphereGeometry(1, 6, 4), BALLT = new T.OctahedronGeometry(1, 0).toNonIndexed(); BALLT.setIndex([...Array(24).keys()]);
const BALL = new T.SphereGeometry(1, 10, 7), BALL2 = new T.SphereGeometry(1, 16, 11), BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 12), CYL6 = new T.CylinderGeometry(1, 1, 1, 7), CONE = new T.ConeGeometry(1, 1, 9), FIR = (() => { const g = new T.ConeGeometry(1, 1, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) { const a = Math.atan2(P.getX(i), P.getZ(i)), r = Math.hypot(P.getX(i), P.getZ(i)); if (r > .1) { const k = Math.round(a / (PI / 7)) % 2 ? .72 : 1.04; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); P.setY(i, k > 1 ? -.6 : -.42); } } g.computeVertexNormals(); return g; })(), CONE5 = new T.ConeGeometry(1, 1, 5);

const M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(0, 0, 0, 'YXZ'), V1 = new T.Vector3(), V2 = new T.Vector3(), C = new T.Color();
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
  end() { this.m.count = this.k; if (this.o) this.o.count = this.k; if (!this.k) return; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; this.aA.needsUpdate = true; }
  dispose() { this.m.geometry.dispose(); this.m.dispose(); this.m.removeFromParent(); if (this.o) this.o.removeFromParent(); }
}
export function solid(kit, w = .035) { const g = kit.geo(), o = new T.Group(), m = new T.Mesh(g, toon); m.castShadow = m.receiveShadow = true; o.add(m); if (w) o.add(new T.Mesh(g, inkMat(w))); o.free = () => { g.dispose(); o.removeFromParent(); }; return o; }

// Fixed scenery cut into tiles that share one vertex buffer, so tiles off screen are skipped
export function scenery(kit, w, S = 15) {
  const g = kit.geo(), P = g.attributes.position, I = g.index, tiles = {}, o = new T.Group(), list = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), k = Math.floor(P.getX(a) / S) + ',' + Math.floor(P.getZ(a) / S); (tiles[k] || (tiles[k] = [])).push(a, I.getX(i + 1), I.getX(i + 2)); }
  for (const k in tiles) { const q = new T.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(tiles[k]); const b = new T.Box3(), v = new T.Vector3(); for (const i of tiles[k]) b.expandByPoint(v.fromBufferAttribute(P, i)); q.boundingSphere = b.getBoundingSphere(new T.Sphere()); q.boundingSphere.radius += w; const m = new T.Mesh(q, toon); m.castShadow = m.receiveShadow = true; o.add(m, new T.Mesh(q, inkMat(w))); list.push(q); }
  o.free = () => { list.forEach(q => q.dispose()); g.dispose(); o.removeFromParent(); }; return o;
}

// ---- people. Guests are light (lo) and take the instance tint; the hero wears a full outfit (o.pack), with far more detail
export function person(o = {}) {
  const k = new Kit(o.lo), hero = !!o.pack, coat = o.coat || '#ffffff', t = o.coat ? 0 : 1, trim = o.trim || '#ffffff', fur = o.fur || '#fff3e2', pants = o.pants || '#59443f', acc = o.acc || '#4a3540', boot = hero ? o.boot || '#4b2f2c' : '#3b2f3a', skin = '#ffc79a', hat = o.hat || 'pom', ink = '#232a44';
  for (const s of [-1, 1]) {
    k.limb(s < 0 ? 1 : 2, .42).cyl(pants, s * .17, .3, 0, .13, .34).ball(boot, s * .17, .1, .06, .16, .12, .23);
    if (hero) k.box('#2a1d22', s * .17, .025, .07, .27, .05, .42).cyl(fur, s * .17, .235, .01, .165, .085).box(trim, s * .17, .13, .25, .12, .035, .05);
    k.limb(s < 0 ? 3 : 4, .98).ball(coat, s * .44, .83, .02, .135, .26, .145, { rz: s * .22, t }).ball(hero ? fur : trim, s * .5, .62, .04, .125, .075, .135);
    if (hero) k.ball(hat === 'astro' ? coat : boot, s * .515, .53, .06, .115, .115, .125, { hi: 1 }).ball(hat === 'astro' ? coat : boot, s * .43, .56, .13, .045, .06, .05).ball(acc, s * .49, .93, .02, .1, .05, .13, { rz: s * .22 });
  }
  k.limb().ball(coat, 0, .74, 0, .4, .43, .34, { t, hi: o.coat }).cyl(trim, 0, .42, 0, .345, .1, { r2: .3 }).cyl(hero ? acc : '#4a3540', 0, .62, 0, .405, .07, { r2: .35 }).box('#ffd257', 0, .62, .345, .13, .11, .05).ball(fur, 0, 1.09, .02, .34, .12, .3);
  if (hero) { k.ball(fur, 0, .4, 0, .37, .07, .33, { hi: 1 }).box(trim, 0, .84, .335, .05, .3, .03, { rx: -.12 }); for (const s of [-1, 1]) k.box(trim, s * .2, .5, .3, .15, .035, .05, { ry: s * .5 }).ball('#ffd257', s * .075, .9, .325, .026, .026, .02).ball('#ffd257', s * .075, .77, .35, .026, .026, .02); }
  k.ball(skin, 0, 1.38, .06, .335, .32, .32, { hi: o.coat }).ball('#ff9f86', -.2, 1.31, .3, .06, .04, .04).ball('#ff9f86', .2, 1.31, .3, .06, .04, .04).ball(ink, -.115, 1.4, .355, .042, .065, .03).ball(ink, .115, 1.4, .355, .042, .065, .03).ball('#ffb389', 0, 1.33, .385, .04, .035, .03);
  if (hero) { for (const s of [-1, 1]) k.ball('#ffffff', s * .115 + .014, 1.425, .381, .015, .02, .01).box('#6b4632', s * .12, 1.492, .352, .1, .024, .03, { rz: s * .22 }); if (hat !== 'viking' && hat !== 'pirate') k.ball('#8c2f3a', 0, 1.235, .345, .06, .04, .025).ball('#ffffff', 0, 1.255, .358, .042, .014, .016); }
  const hood = c => k.ball(c, 0, 1.45, -.05, .385, .37, .36, { t: c === coat ? t : 0, hi: o.coat }), rim = c => { if (!hero) return k.ring(c, 0, 1.42, .16, .335, .075, { rx: -.12 }); k.ring(c, 0, 1.42, .16, .335, .07, { rx: -.12, seg: 22 }); for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2; k.ball(c, cos(a) * .345, 1.42 + sin(a) * .345, .17 - sin(a) * .04, .085, .085, .08); } };
  const scarf = c => k.ring(c, 0, 1.1, .03, .27, .085, { rx: PI / 2 }).box(c, .16, .93, .33, .13, .3, .06, { rz: -.14, rx: -.12 }).box(fur, .185, .8, .357, .135, .045, .065, { rz: -.14, rx: -.12 }), cape = (c, e, l = .8) => k.limb(7, .35).box(c, 0, 1.06 - l * .5, -.4, .66, l, .05, { rx: .13 }).box(e, 0, 1.08 - l, -.46, .69, .08, .06, { rx: .13 }).limb();
  const fringe = c => k.ball(c, -.12, 1.64, .24, .13, .07, .09, { rz: .5 }).ball(c, .06, 1.66, .25, .13, .065, .08, { rz: -.3 });
  if (hat === 'pom') { hood(coat); rim(fur); k.ball(fur, 0, 1.86, -.06, hero ? .15 : .11, hero ? .15 : .11, hero ? .15 : .11); if (hero) { fringe('#6b4632'); scarf(acc); k.box(trim, 0, 1.6, -.39, .1, .26, .04, { rx: .4 }); } }
  else if (hat === 'fur') { hood(fur); rim(fur); fringe('#6b4632'); k.ring(ink, 0, 1.68, -.04, .33, .045, { rx: PI / 2 - .2 }).box(ink, 0, 1.745, .235, .5, .19, .1, { rx: -.55 }).ball('#3fb2ff', -.12, 1.76, .285, .11, .08, .035, { rx: -.55 }).ball('#3fb2ff', .12, 1.76, .285, .11, .08, .035, { rx: -.55 }).box('#d6f3ff', -.145, 1.79, .3, .07, .022, .012, { rz: .5, rx: -.55 }).box('#d6f3ff', .095, 1.79, .3, .07, .022, .012, { rz: .5, rx: -.55 }); scarf(acc); }
  else if (hat === 'penguin') { hood(coat); rim(fur); k.cone(trim, 0, 1.68, .38, .12, .28, { rx: PI / 2 }).cone('#e88a1c', 0, 1.64, .35, .09, .2, { rx: PI / 2 }); for (const s of [-1, 1]) k.ball('#ffffff', s * .16, 1.72, .22, .09, .11, .07).ball('#1c2238', s * .15, 1.72, .285, .045, .06, .02).ball('#ffffff', s * .15 + .015, 1.745, .305, .015, .02, .01).ball(coat, s * .47, .74, -.05, .07, .3, .17, { rz: s * .42 }); k.ball('#ffffff', 0, .74, .09, .3, .33, .27, { hi: 1 }).cone(coat, 0, 1.88, -.06, .05, .2, { rx: -.5 }).cone(coat, .05, 1.87, -.08, .04, .16, { rx: -.7, rz: -.4 }); scarf(acc); }
  else if (hat === 'fox' || hat === 'bear') {
    hood(coat); rim(fur);
    for (const s of [-1, 1]) if (hat === 'fox') k.cone(coat, s * .24, 1.89, -.05, .15, .36, { rz: -s * .25 }).cone(fur, s * .235, 1.87, .02, .085, .24, { rz: -s * .25 }).cone(trim, s * .285, 2.03, -.05, .06, .13, { rz: -s * .25 }).ball(ink, s * .13, 1.71, .235, .035, .045, .03); else k.ball(coat, s * .27, 1.79, -.05, .15, .15, .09).ball(trim, s * .27, 1.79, .025, .085, .085, .035).ball(ink, s * .13, 1.73, .235, .035, .045, .03);
    if (hat === 'fox') { k.ball(fur, 0, 1.68, .29, .12, .075, .12).ball(ink, 0, 1.71, .4, .04, .035, .035).limb(7, .4).ball(coat, 0, .56, -.44, .16, .16, .3, { rx: -.6 }).ball(coat, 0, .82, -.66, .19, .24, .2, { rx: -.2 }).ball(fur, 0, 1.06, -.7, .13, .17, .14).limb(); scarf(acc); }
    else { k.ball(fur, 0, 1.68, .28, .14, .095, .12).ball(ink, 0, 1.72, .39, .05, .038, .035).ball(fur, 0, .72, .1, .28, .31, .26, { hi: 1 }).ball(coat, 0, .55, -.38, .1, .1, .1); for (const s of [-1, 1]) for (let i = -1; i < 2; i++) k.ball(trim, s * .515 + i * .05, .5, .175, .022, .03, .02); scarf(acc); }
  }
  else if (hat === 'shark') {
    hood(coat); k.ring(acc, 0, 1.42, .17, .345, .06, { rx: -.12, seg: 22 }); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; k.cone('#ffffff', cos(a) * .3, 1.42 + sin(a) * .3, .235, .055, .13, { rz: a + PI / 2, n: 5 }); }
    k.ball(coat, 0, 1.74, .16, .25, .13, .28, { hi: 1 }).cone(coat, 0, 2.02, -.14, .07, .46, { rx: -.5, r2: .24 }); for (const s of [-1, 1]) k.ball('#ffffff', s * .22, 1.76, .2, .06, .075, .07).ball('#1c2238', s * .245, 1.76, .23, .035, .05, .045).cone(coat, s * .5, .86, -.16, .07, .42, { rz: -s * 2.1, r2: .17 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(pants, s * .345, 1.36 + i * .07, -.02 - i * .03, .05, .025, .16);
    k.ball(fur, 0, .73, .1, .28, .32, .26, { hi: 1 }).limb(7, .4).cone(coat, 0, .6, -.52, .14, .5, { rx: -PI / 2 }).cone(coat, 0, .82, -.78, .06, .46, { rx: -.5, r2: .15 }).cone(coat, 0, .46, -.76, .06, .3, { rx: -2.4, r2: .12 }).limb();
  }
  else if (hat === 'dragon') {
    hood(coat); rim(fur); k.ball(coat, 0, 1.72, .26, .2, .1, .17, { hi: 1 }); for (const s of [-1, 1]) k.cone(trim, s * .22, 1.95, -.12, .075, .4, { rz: -s * .38, rx: -.4 }).ball('#ffffff', s * .17, 1.8, .16, .075, .085, .06).ball('#1c2238', s * .165, 1.8, .215, .025, .065, .02).ball(ink, s * .07, 1.77, .41, .022, .018, .015).cone('#ffffff', s * .13, 1.62, .33, .028, .09, { rx: PI }).cone(acc, s * .36, 1.52, -.12, .13, .3, { rz: -s * 1.2, r2: .04 });
    for (let i = 0; i < 6; i++) k.cone(acc, 0, 1.9 - i * .2 + (i > 3 ? .02 : 0), -.26 - sin(i * .6) * .17, .05, .2, { rx: -.9 - i * .12, r2: .11 }); k.limb(7, .35).ball(coat, 0, .5, -.45, .15, .14, .27, { rx: -.35 }).ball(coat, 0, .42, -.74, .1, .1, .22, { rx: .15 }).cone(acc, 0, .47, -.98, .14, .2, { rx: -PI / 2, r2: .04 }).limb(); for (const s of [-1, 1]) k.box(acc, s * .42, 1.02, -.42, .5, .3, .03, { ry: s * .5, rz: s * .5 }).box(trim, s * .42, 1.17, -.42, .52, .045, .05, { ry: s * .5, rz: s * .5 });
    k.ball(fur, 0, .72, .1, .27, .31, .26, { hi: 1 }); for (let i = 0; i < 3; i++) k.box(trim, 0, .84 - i * .11, .35 - i * .003, .3 - i * .03, .03, .03);
  }
  else if (hat === 'astro') {
    k.ball(coat, 0, 1.46, -.09, .43, .43, .38, { hi: 1 }).ring(coat, 0, 1.42, .15, .36, .075, { seg: 22 }).ring(trim, 0, 1.42, .2, .37, .032, { seg: 22 }).ball('#5fb8ff', 0, 1.72, .2, .31, .13, .2, { rx: -.5, hi: 1 }).ball('#e4f7ff', -.12, 1.8, .31, .08, .025, .03, { rz: .3 }); fringe('#d9883c'); for (const s of [-1, 1]) k.cyl(trim, s * .43, 1.44, -.02, .13, .09, { rz: PI / 2 }).cyl(coat, s * .47, 1.44, -.02, .08, .07, { rz: PI / 2 }); k.cyl('#8d9bb8', .47, 1.68, -.04, .018, .4).ball(trim, .47, 1.9, -.04, .055, .055, .055).ring(trim, 0, 1.1, .02, .29, .06, { rx: PI / 2 });
    k.box('#dbe3f2', 0, .84, .34, .32, .19, .07).ball('#ff4d5e', -.09, .87, .385, .03, .03, .02).ball('#ffd23a', 0, .87, .385, .03, .03, .02).ball('#4cd86a', .09, .87, .385, .03, .03, .02).box(acc, 0, .79, .38, .2, .035, .02);
  }
  else {
    k.ball(hat === 'viking' ? '#d9803a' : hat === 'wizard' ? '#eef1ff' : '#6b4a36', 0, 1.46, -.07, .355, .33, .33);
    if (hat === 'captain') { k.cyl(coat, 0, 1.68, 0, .37, .1).cyl('#ffffff', 0, 1.79, -.03, .45, .14).cyl(trim, 0, 1.72, 0, .385, .035).box('#1c2238', 0, 1.64, .34, .48, .05, .24, { rx: .2 }).ball(trim, 0, 1.77, .42, .09, .09, .04).box('#ffffff', 0, 1.77, .46, .025, .1, .02).box('#ffffff', 0, 1.75, .46, .08, .022, .02); for (const s of [-1, 1]) { k.box(trim, s * .4, 1.02, .02, .24, .06, .22, { rz: -s * .35 }); for (let i = 0; i < 4; i++) k.cyl(trim, s * .5, .95, -.07 + i * .06, .02, .1); k.ball('#ffd257', s * .11, .74, .355, .03, .03, .02); } scarf(acc); }
    if (hat === 'viking') { k.ball('#a9b7cc', 0, 1.62, -.02, .385, .29, .37, { hi: 1 }).cyl(trim, 0, 1.56, -.02, .395, .09).box(trim, 0, 1.75, .02, .08, .3, .74).box('#a9b7cc', 0, 1.47, .36, .06, .18, .04); for (const s of [-1, 1]) { k.ball(trim, s * .39, 1.62, 0, .07, .1, .1).cone('#fff4dc', s * .5, 1.78, 0, .1, .34, { rz: s * -.75 }).cone('#e8d3a4', s * .6, 1.97, 0, .06, .26, { rz: s * .12 }); for (let i = 0; i < 3; i++) k.ball('#d9803a', s * .27, 1.18 - i * .11, .27, .06, .065, .06); } k.ball('#d9803a', 0, 1.17, .28, .22, .17, .11, { hi: 1 }).ball('#c46c29', 0, 1.02, .33, .11, .13, .08).ball('#8c2f3a', 0, 1.24, .385, .055, .025, .02).ball(fur, 0, 1.06, -.1, .47, .15, .34, { hi: 1 }); cape(acc, fur, .72); k.cyl('#8a5a3a', -.36, .95, -.42, .035, 1.05, { rz: .5 }).ball('#c3cede', -.62, 1.4, -.42, .06, .19, .13, { rz: .5 }); }
    if (hat === 'chef') { k.cyl('#ffffff', 0, 1.76, 0, .33, .28).cyl(trim, 0, 1.66, 0, .342, .07); for (let i = 0; i < 6; i++) k.ball('#ffffff', cos(i * 1.047) * .22, 2, sin(i * 1.047) * .22, .2, .19, .2); k.ball('#ffffff', 0, 2.09, 0, .22, .17, .22); for (const s of [-1, 1]) k.cone(trim, s * .1, 1.06, .33, .07, .17, { rz: s * PI / 2 }).ball('#5b3a2c', s * .08, 1.28, .385, .085, .03, .03, { rz: -s * .3 }).ball(trim, s * .075, .77, .355, .03, .03, .02); k.ball(trim, 0, 1.06, .36, .045, .045, .04).box('#ffffff', 0, .5, .33, .4, .32, .04, { rx: .12 }).box(trim, 0, .37, .355, .4, .04, .05).cyl('#8d9bb8', .34, .55, .3, .02, .34, { rz: .25 }).ball('#c3cede', .39, .74, .3, .06, .08, .025); }
    if (hat === 'wizard') { k.cyl(coat, 0, 1.64, 0, .56, .05).ring(trim, 0, 1.64, 0, .56, .03, { rx: PI / 2, seg: 22 }).cone(coat, 0, 1.92, -.02, .35, .6, { rx: -.1 }).cone(coat, .05, 2.24, -.1, .19, .42, { rx: -.35, rz: -.35 }).cyl(trim, 0, 1.7, 0, .355, .09).ball('#ffe27a', .13, 2.43, -.18, .08, .08, .08).ball(acc, 0, 1.71, .36, .06, .06, .03); for (const [x, y, z] of [[-.13, 1.9, .2], [.16, 1.98, .12], [.02, 2.12, .1]]) k.ball('#ffe27a', x, y, z, .035, .035, .02); k.ball('#eef1ff', 0, 1.13, .3, .19, .13, .1).cone('#eef1ff', 0, .92, .34, .15, .34, { rx: PI }).cyl(coat, 0, .36, 0, .42, .3, { r2: .37 }).cyl(trim, 0, .23, 0, .435, .05, { r2: .385 }); cape(pants, trim, .78); }
    if (hat === 'pirate') { k.cyl(acc, 0, 1.68, 0, .46, .07, { r2: .4 }).ball(acc, 0, 1.76, -.02, .33, .19, .3); for (const s of [-1, 1]) k.box(acc, s * .27, 1.84, .2, .56, .27, .05, { ry: s * .75 }).box(trim, s * .27, 1.98, .2, .57, .045, .065, { ry: s * .75 }); k.box(acc, 0, 1.86, -.34, .74, .28, .05).box(trim, 0, 2, -.34, .75, .045, .065).ball('#ffffff', 0, 1.85, .41, .085, .08, .04).box('#ffffff', 0, 1.77, .41, .09, .05, .04).ball(ink, -.03, 1.85, .447, .02, .026, .01).ball(ink, .03, 1.85, .447, .02, .026, .01).cone('#ff6a6a', -.36, 2.1, -.06, .07, .5, { rz: .5, r2: .03 }); k.ball(ink, .115, 1.4, .372, .082, .085, .03).box(ink, 0, 1.52, .33, .56, .025, .03, { rz: .32 }); k.ball('#5b3a2c', 0, 1.15, .3, .16, .12, .09).ball('#8c2f3a', 0, 1.23, .385, .05, .025, .02); for (const s of [-1, 1]) k.box(trim, s * .39, 1.02, .02, .22, .05, .2, { rz: -s * .35 }).box(trim, s * .11, .82, .34, .035, .32, .03); k.box('#ffffff', 0, .97, .325, .15, .18, .05).cyl('#c3cede', .46, .52, -.12, .025, .6, { rx: .9 }).ball(trim, .46, .68, .12, .08, .08, .05); }
    if (hat === 'diver') { k.ball(coat, 0, 1.46, -.05, .44, .43, .42, { hi: 1 }).ring('#fff0b8', 0, 1.42, .27, .27, .06, { seg: 20 }).ring(trim, 0, 1.42, .22, .33, .05, { seg: 20 }); for (let i = 0; i < 8; i++) k.ball('#fff0b8', cos(i * PI / 4 + .39) * .33, 1.42 + sin(i * PI / 4 + .39) * .33, .27, .032, .032, .03); k.ball(skin, 0, 1.4, .13, .265, .26, .24, { hi: 1 }).ball(ink, -.1, 1.42, .36, .04, .062, .03).ball(ink, .1, 1.42, .36, .04, .062, .03).ball('#ff9f86', -.16, 1.33, .33, .045, .032, .03).ball('#ff9f86', .16, 1.33, .33, .045, .032, .03).ball('#8c2f3a', 0, 1.3, .362, .05, .035, .02); for (const s of [-1, 1]) k.cyl(trim, s * .43, 1.47, -.02, .13, .1, { rz: PI / 2 }).cyl(acc, s * .475, 1.47, -.02, .09, .07, { rz: PI / 2 }).ball('#ffffff', s * .1 + .013, 1.445, .387, .014, .02, .01); k.cyl(trim, 0, 1.9, -.05, .09, .1).cyl('#fff0b8', 0, 1.97, -.05, .13, .05).cyl(coat, 0, 1.08, .01, .4, .13, { r2: .36 }).ring('#fff0b8', 0, 1.03, .01, .39, .035, { rx: PI / 2 }).ring('#5d6a86', -.2, 1.35, -.42, .2, .045, { ry: .5, arc: PI }); }
    if (hat === 'crown') { fringe('#6b4a36'); k.cyl('#ffd23a', 0, 1.74, 0, .34, .16).ring('#fff3b0', 0, 1.67, 0, .345, .035, { rx: PI / 2, seg: 22 }).ball(acc, 0, 1.8, 0, .28, .17, .28); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7 + .22; k.cone('#ffd23a', cos(a) * .3, 1.92, sin(a) * .3, .085, .26, { n: 5 }).ball('#ffffff', cos(a) * .3, 2.07, sin(a) * .3, .038, .038, .038).ball(i % 2 ? '#ff4d6d' : '#4dd8ff', cos(a + .45) * .335, 1.75, sin(a + .45) * .335, .045, .055, .045); } k.ball('#4dd8ff', 0, 1.75, .35, .06, .065, .04).ball(fur, 0, 1.05, .0, .46, .13, .37, { hi: 1 }); for (let i = 0; i < 8; i++) k.box(ink, cos(i * .785 + .3) * .43, 1.06, sin(i * .785 + .3) * .345, .035, .05, .035); cape(acc, fur, .86); k.ball('#ffd23a', 0, .98, .36, .07, .07, .04).ball('#ff4d6d', 0, .98, .395, .035, .035, .02); }
  }
  // Something on the back: a trail pack with bedroll and a fish, or what fits the costume
  if (hero && hat === 'astro') k.box('#cfd9ec', 0, .84, -.4, .52, .56, .22).box(acc, 0, 1, -.52, .3, .1, .04).cyl(trim, -.15, .5, -.42, .09, .16, { r2: .09 }).cyl(trim, .15, .5, -.42, .09, .16, { r2: .09 }).ring('#8d9bb8', -.3, .95, -.2, .14, .035, { ry: .6 });
  else if (hero && hat === 'diver') { for (const s of [-1, 1]) k.cyl(acc, s * .13, .82, -.42, .125, .5).ball(acc, s * .13, 1.07, -.42, .125, .1, .125).cyl('#5d6a86', s * .13, 1.18, -.42, .04, .09); k.box('#5d6a86', 0, .74, -.42, .5, .06, .28); }
  else if (hero && !['viking', 'wizard', 'crown', 'dragon', 'fox', 'bear', 'penguin', 'shark'].includes(hat)) { k.box('#8a5a3a', 0, .8, -.38, .46, .44, .22).box('#b77b4b', 0, .95, -.45, .48, .18, .16).box('#ffd257', 0, .85, -.54, .07, .09, .03).box('#a06a42', -.27, .74, -.38, .1, .22, .18).box('#a06a42', .27, .74, -.38, .1, .22, .18).cyl(acc, 0, 1.1, -.4, .11, .56, { rz: PI / 2 }).cyl(fur, -.285, 1.1, -.4, .075, .02, { rz: PI / 2 }).cyl(fur, .285, 1.1, -.4, .075, .02, { rz: PI / 2 }); k.ball('#6f93c9', .16, 1.24, -.34, .06, .16, .05, { rz: -.3 }).cone('#4d6fae', .22, 1.44, -.34, .1, .15, { rx: PI, r2: .03, rz: -.3 }); }
  return k.geo();
}

// ---- sea life, nose toward +z, about one unit long
export function creature(f, gold, lo) {
  const k = new Kit(lo), a = gold ? '#ffb41f' : f.a, b = gold ? '#fff0a3' : f.b, c = gold ? '#ff8a1f' : f.c, eye = (x, y, z, r = .06) => { for (const s of [-1, 1]) k.ball('#ffffff', s * x, y, z, r * .7, r, r).ball('#1a2138', s * (x + r * .35), y, z + r * .3, r * .5, r * .66, r * .66); };
  const tail = (z, w) => k.cone(c, 0, .02, z, .1, w, { rx: PI / 2, r2: w * .75 }).cone(c, 0, w * .28, z - w * .3, .05, w * .7, { rx: -.9 }).cone(c, 0, -w * .2, z - w * .3, .05, w * .55, { rx: -2.2 });
  switch (f.kind) {
    case 'crab': k.limb(7, .05); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) k.box(c, s * .5, -.04, -.22 + i * .17, .36, .07, .07, { rz: -s * .5, ry: (i - 1) * .35 * s }); k.ball(a, s * .44, .06, .36, .11, .1, .16).ball(c, s * .48, .1, .56, .17, .13, .17).cone(c, s * .43, .11, .74, .06, .2, { rx: PI / 2 }).cone(c, s * .57, .11, .72, .05, .16, { rx: PI / 2 }); }
      k.limb().ball(a, 0, .08, 0, .44, .23, .33, { hi: 1 }).ball(b, 0, -.01, .05, .38, .17, .31); for (const s of [-1, 1]) k.cyl(a, s * .13, .32, .2, .03, .16).ball('#ffffff', s * .13, .42, .22, .075, .085, .07).ball('#1a2138', s * .13, .42, .28, .035, .05, .03); if (f.tier > 1) for (let i = 0; i < 5; i++) k.cone(f.tier === 4 ? b : c, cos(i * 1.25) * .24, .32, sin(i * 1.25) * .16 - .04, .06, .17); break;
    case 'shrimp': k.limb(5); for (let i = 0; i < 6; i++) k.ball(i % 2 ? b : a, 0, .1 + sin(i * .55) * .13 - (i > 3 ? .06 * (i - 3) : 0), .4 - i * .16, .15 - i * .013, .16 - i * .013, .13); k.cone(c, 0, -.04, -.6, .06, .24, { rx: PI / 2, r2: .2 }); for (const s of [-1, 1]) k.box(c, s * .1, .22, .7, .02, .02, .5, { ry: s * .3, rx: -.3 }).box(c, s * .08, -.06, .2, .02, .14, .03).box(c, s * .08, -.05, .02, .02, .14, .03); eye(.1, .19, .47, .055); break;
    case 'puffer': k.limb(5).ball(a, 0, .08, 0, .37, .36, .4, { hi: 1 }).ball(b, 0, -.02, .05, .33, .3, .37, { hi: 1 }); tail(-.42, .3); for (let i = 0; i < 14; i++) { const u = i * 2.4, y = .95 - i / 14 * 1.3, r = Math.sqrt(max(0, 1 - y * y)); k.cone(c, cos(u) * r * .38, .08 + y * .37, sin(u) * r * .4, .045, .15, { rz: -Math.acos(max(-1, min(1, y))) * 1, ry: -u }); } k.cone(c, .4, .05, .02, .05, .25, { rz: -1.9 }).cone(c, -.4, .05, .02, .05, .25, { rz: 1.9 }); eye(.2, .2, .3, .09); k.ball('#ff8f8f', 0, .02, .42, .07, .05, .04); break;
    case 'squid': k.limb(5).ball(a, 0, .08, .18, .22, .2, .42, { hi: 1 }).cone(c, 0, .08, .55, .26, .3, { rx: PI / 2, r2: .08 }).ball(b, 0, .06, -.18, .2, .18, .17); for (let i = 0; i < 6; i++) k.cone(i % 2 ? a : c, cos(i * 1.047) * .12, .06 + sin(i * 1.047) * .08, -.52, .05, .6, { rx: -PI / 2 }); eye(.17, .12, -.14, .08); break;
    case 'ray': k.limb(6).ball(a, 0, .06, 0, .62, .1, .36, { hi: 1 }).ball(b, 0, .0, .03, .55, .08, .32).ball(a, 0, .1, .12, .2, .13, .34).box(c, 0, .06, -.62, .05, .05, .7).cone(c, 0, .16, -.32, .04, .16); for (const s of [-1, 1]) k.cone(c, s * .13, .08, .46, .05, .18, { rx: PI / 2 }).ball(b, s * .3, .15, -.02, .06, .02, .06); eye(.13, .18, .32, .06); break;
    case 'jelly': k.limb().ball(a, 0, .18, 0, .36, .28, .36, { hi: 1 }).ball(b, 0, .08, 0, .33, .16, .33).limb(7, .12); for (let i = 0; i < 7; i++) k.cone(i % 2 ? c : a, cos(i * .9) * .2, -.1, sin(i * .9) * .2 - .1, .05, .5, { rx: PI - .5 }); k.limb(); eye(.15, .18, .3, .07); for (let i = 0; i < 5; i++) k.ball(b, cos(i * 1.257) * .2, .38, sin(i * 1.257) * .2, .05, .03, .05); break;
    case 'whale': k.limb(5).ball(a, 0, .1, .1, .36, .32, .62, { hi: 1 }).ball(b, 0, -.04, .16, .33, .24, .58, { hi: 1 }).ball(a, 0, .08, -.5, .15, .14, .32).ball(c, -.22, .1, -.78, .22, .04, .13, { ry: .5 }).ball(c, .22, .1, -.78, .22, .04, .13, { ry: -.5 }).ball(c, .4, -.06, .2, .2, .04, .12, { rz: -.4 }).ball(c, -.4, -.06, .2, .2, .04, .12, { rz: .4 }).ball('#8fd8ff', 0, .42, .3, .06, .03, .06); for (let i = 0; i < 4; i++) k.box(c, (i - 1.5) * .1, -.2, .5, .02, .06, .4); eye(.32, .08, .48, .05); break;
    default: {
      const pike = f.kind === 'pike', shark = f.kind === 'shark', sword = f.kind === 'sword', L = pike ? 1.25 : shark ? 1.15 : sword ? 1.05 : 1, W = pike ? .85 : 1;
      k.limb(5).ball(a, 0, .05, 0, .17 * W, .2 * W, .5 * L, { hi: 1 }).ball(b, 0, -.03, .04, .155 * W, .155 * W, .46 * L, { hi: 1 }); tail(-.55 * L, shark ? .44 : .36);
      k.cone(c, 0, shark ? .33 : .26, -.02, .04, shark ? .36 : .22, { r2: shark ? .19 : .2, rx: -.35 }); for (const s of [-1, 1]) k.cone(c, s * .2, -.05, .1, .05, shark || pike ? .36 : .24, { rz: -s * 2, r2: .1, ry: s * .3 });
      if (sword) k.cone(f.id === 'narwhal' ? c : a, 0, .06, .82, .035, .75, { rx: PI / 2 }); if (pike || shark) { k.ball(a, 0, -.02, .55 * L, .11, .07, .2).ball('#ff9d9d', 0, -.045, .62 * L, .085, .03, .12); for (let i = 0; i < 6; i++) k.cone('#ffffff', (i % 3 - 1) * .06, -.02, (.6 + (i > 2) * .07) * L, .02, .07, { rx: PI }); }
      if (f.id === 'angel') for (const z of [-.18, .06, .28]) k.box(b, 0, .07, z, .3, .34, .055); else if (!shark && !pike) for (let i = 0; i < 3; i++) k.ball(c, 0, .17, .16 - i * .16, .1, .06, .04); if (f.id === 'lantern') k.box(c, 0, .33, .44, .02, .25, .02, { rx: .6 }).ball('#ffffff', 0, .44, .56, .08, .08, .08); if (f.id === 'prism') for (let i = 0; i < 4; i++) k.box(['#ff6bd6', '#fff36b', '#5affea', '#9b7bff'][i], 0, .06, .24 - i * .15, .33, .3, .07); eye(.12 * W, .1, .33 * L, .055);
    }
  }
  return k.geo();
}

// ---- dishes and cash, stacked by STEP
export const STEP = .135;
export function dish(kind) {
  const k = new Kit(2), S = STEP;
  if (kind === 'steak') k.cyl('#5f86bd', 0, S * .5, 0, .33, S * .96, { r2: .26 }).cyl('#eef4ff', 0, S * .5, 0, .335, S * .4, { r2: .265 }).cyl('#ffe2cf', 0, S * .92, 0, .29, S * .2, { r2: .225 }).cyl('#ff7a3c', 0, S * .98, 0, .255, S * .16, { r2: .19 }).cyl('#ffc9a6', 0, S * 1.02, 0, .175, S * .12, { r2: .125 }).cyl('#ff7a3c', 0, S * 1.05, 0, .145, S * .1, { r2: .098 }).cyl('#fff4ea', 0, S * 1.09, .02, .05, S * .1).box('#5f86bd', 0, S * .98, .2, .05, S * .2, .14);
  if (kind === 'bowl') k.cyl('#e8453c', 0, S * .35, 0, .24, S * .6).cyl('#ffffff', 0, S * .72, 0, .32, S * .34).cyl('#ffb04a', 0, S * .92, 0, .27, S * .1).ball('#fff1d6', .08, S, .05, .08, .03, .06).ball('#58b368', -.1, S, -.04, .06, .025, .05).ball('#ff7a3c', 0, S, -.13, .06, .03, .05);
  if (kind === 'skewer') { k.box('#dca45c', 0, S * .5, 0, .86, .035, .035); ['#ff7a4a', '#ffe7c7', '#ff5f55', '#8fce5a'].forEach((c, i) => k.box(c, -.24 + i * .17, S * .5, 0, .145, S * .92, .3)); }
  if (kind === 'roll') k.cyl('#22384a', 0, S * .5, 0, .28, S * .96).cyl('#ffffff', 0, S * .95, 0, .235, S * .16).cyl('#ff7a4a', -.04, S, .02, .1, S * .16).cyl('#8fce5a', .09, S, -.05, .06, S * .16);
  if (kind === 'cake') k.cyl('#c98443', 0, S * .3, 0, .3, S * .56).cyl('#c9a4ff', 0, S * .72, 0, .31, S * .34).ball('#ffffff', 0, S, 0, .1, .05, .1).ball('#4dffb8', .15, S * .95, .1, .045, .04, .045).ball('#ff6bd6', -.16, S * .95, .05, .045, .04, .045).ball('#fff36b', .02, S * .95, -.18, .045, .04, .045);
  if (kind === 'smoked') k.box('#7d4a2f', 0, S * .3, 0, .78, S * .5, .42).box('#a4663f', 0, S * .52, 0, .74, S * .12, .38).ball('#e8963a', -.03, S * .72, 0, .27, S * .42, .125).ball('#ffc766', -.03, S * .9, .02, .2, S * .26, .07).cone('#c9742a', .3, S * .72, 0, .13, .18, { rz: PI / 2, r2: .03 }).ball('#1a2138', -.23, S * 1.02, .06, .022, .022, .022);
  if (kind === 'crate') { k.box('#d99a55', 0, S * .5, 0, .72, S * .94, .5).box('#a8662f', -.29, S * .52, 0, .09, S * .99, .54).box('#a8662f', .29, S * .52, 0, .09, S * .99, .54).box('#eaf6ff', 0, S * .97, 0, .48, S * .1, .38).ball('#7f9cc4', -.05, S * 1.02, .03, .15, S * .22, .07).cone('#5f7dab', .14, S * 1.02, .03, .07, .1, { rz: PI / 2, r2: .02 }); }
  if (kind === 'cash') k.box('#35b34a', 0, S * .5, 0, .56, S * .92, .3).box('#8fe07c', 0, S * .97, 0, .44, S * .06, .2).box('#f5efd8', 0, S * .5, 0, .13, S * .97, .315);
  return k.geo();
}
// Net frame, radius 1, mouth toward +z
export function netFrame() {
  const k = new Kit(), rope = '#f2d58a', arc = PI * 1.22; for (const y of [.03, .5]) { const g = new T.TorusGeometry(1, .045, 6, 20, arc); k.add(g, rope, 0, y, 0, 1, 1, 1, PI / 2, 0, 0); }
  k.p.length && null; for (let i = 0; i < 7; i++) { const a = i / 6 * arc; k.cyl('#d9a64f', cos(a), .27, sin(a), .05, .62, { n: 6 }); } k.box('#b9783f', cos(arc / 2) * 1.35, .27, sin(arc / 2) * 1.35, .8, .09, .09, { ry: -arc / 2 }); const g = k.geo(); g.rotateY(PI / 2 + arc / 2); g.deleteAttribute('aS'); const p = g.attributes.normal; g.setAttribute('aS', p.clone()); return g;
}
export function netMesh() { const arc = PI * 1.22, g = new T.CylinderGeometry(1, .82, .5, 22, 1, true, 0, arc); g.translate(0, .27, 0); g.rotateY(PI - arc / 2); return g; }

// ---- scenery, returned as kits so a bay's fixed parts become one mesh
export const logPost = (k, x, z, h = .95) => k.cyl('#c96f3f', x, h / 2, z, .23, h, { n: 6 }).cyl('#f3bd86', x, h + .01, z, .185, .04, { n: 6 });
export function pine(k, x, z, s, [dark, light]) { k.cyl('#a4553f', x, .3 * s, z, .2 * s, .8 * s, { n: 6 }); for (let i = 0; i < 4; i++) { const r = (1.3 - i * .29) * s, y = (1.1 + i * .82) * s; k.add(FIR, dark, x, y, z, r, 1.35 * s, r, 0, i * .7 + x, 0).add(FIR, light, x, y + .3 * s, z, r * .66, .92 * s, r * .66, 0, i * .7 + x + .35, 0); } }
export const lamp = (k, x, z) => k.cyl('#8a5a3a', x, .9, z, .09, 1.8, { n: 6 }).box('#33406b', x, 1.86, z, .34, .08, .34).box('#ffe27a', x, 2.08, z, .26, .34, .26).cone('#33406b', x, 2.36, z, .26, .22);
export function barrel(k, x, z, top) { k.cyl('#b9713c', x, .42, z, .4, .84).cyl('#5d6a86', x, .22, z, .42, .08).cyl('#5d6a86', x, .64, z, .42, .08).cyl(top ? '#4d6fae' : '#8a5230', x, .85, z, .33, .04); if (top) for (let i = 0; i < 3; i++) k.ball('#7f9cc4', x + cos(i * 2.1) * .14, .98, z + sin(i * 2.1) * .14, .1, .24, .13, { rz: cos(i * 2.1) * -.5, rx: sin(i * 2.1) * .5 }).cone('#5f7dab', x + cos(i * 2.1) * .26, 1.24, z + sin(i * 2.1) * .26, .13, .16, { rx: PI }); }
export function snowman(k, x, z, hat) { k.ball('#f8fbff', x, .42, z, .52, .48, .52).ball('#f8fbff', x, 1.08, z, .37, .35, .37).cone('#ff8a2e', x + .08, 1.1, z + .42, .06, .32, { rx: PI / 2 }).ball('#1d2a4a', x - .1, 1.2, z + .32, .04, .05, .03).ball('#1d2a4a', x + .18, 1.2, z + .31, .04, .05, .03).ring(hat, x, .8, z, .3, .09, { rx: PI / 2 }).cyl('#33406b', x, 1.42, z, .32, .05).cyl('#33406b', x, 1.6, z, .22, .34); }
export function rock(k, x, z, s, c = '#8796b0') { k.ball(c, x, .15 * s, z, .55 * s, .42 * s, .48 * s, { ry: x }).ball('#f4f8ff', x, .42 * s, z, .4 * s, .17 * s, .36 * s); }

// Frozen wall that closes a stretch of water, and what waits behind it
export function iceWall(k, x, R) { for (let i = 0; i < 13; i++) { const z = -.6 - i * 1.62, s = 1 + R() * .5, dx = (R() - .5) * .7; k.box('#8fd0ee', x + dx, .25 * s, z, 1.5 * s, 1.5 * s, 1.75, { ry: R() * .8 - .4, rz: R() * .24 - .12 }).box('#f4fbff', x + dx, 1.03 * s, z, 1.42 * s, .2, 1.6, { ry: R() * .8 - .4 }); if (i % 2) k.cone('#bfe8fa', x + dx + .5, 1.2 * s, z + .5, .4, 1.7 * s, { n: 5, rz: -.15 }); } }
export function coral(k, x, z, s, c, tip) {
  k.ball('#8a93b5', x, -.32, z, 1.25 * s, .36, 1.05 * s).ball('#6f7aa0', x - .8 * s, -.3, z + .5 * s, .5 * s, .3, .45 * s);
  for (let i = 0; i < 7; i++) { const a = i * .9 + x, l = (.75 + (i * 5 % 4) * .2) * s, r = .55 * s, bx = x + cos(a) * r, bz = z + sin(a) * r * .8, lx = cos(a) * .45, lz = sin(a) * .45; k.cyl(c, bx + lx * l * .5, l * .5 - .15, bz + lz * l * .5, .13 * s, l, { rz: -lx, rx: lz, r2: .1 * s, n: 6 }).ball(tip, bx + lx * l * 1.05, l - .1, bz + lz * l * 1.05, .15 * s, .13 * s, .15 * s).cyl(c, bx + lx * l + .16 * s, l * .72, bz + lz * l * .6, .075 * s, l * .5, { rz: -lx - .7, n: 6 }).ball(tip, bx + lx * l + .33 * s, l * .92, bz + lz * l * .6, .09 * s, .09 * s, .09 * s); }
  for (let i = 0; i < 3; i++) k.ball(tip, x + cos(i * 2.2 + z) * 1.05 * s, -.02, z + sin(i * 2.2 + z) * .85 * s, .2 * s, .14 * s, .2 * s); k.cone(c, x, .55 * s, z, .3 * s, 1.1 * s, { n: 5 });
}
export function wreck(k, x, z) { k.ball('#7a4a34', x, -.1, z, 1.5, .9, 3, { rz: .35, ry: .5 }).box('#a4663f', x + .1, .55, z, 1.9, .14, 4, { rz: .35, ry: .5 }).cyl('#8a5a3a', x + .7, 1.9, z, .13, 4, { rz: -.45, rx: .2 }).box('#e8dcc2', x + 1.4, 2.4, z + .3, 1.3, 1.2, .07, { rz: -.45, ry: .6 }).box('#33406b', x + 1.3, 2.3, z + .36, .4, .4, .08, { rz: -.45, ry: .6 }); }
export const buoy = (k, x, z, c) => k.cyl(c, x, -.05, z, .42, .5).cyl('#ffffff', x, .2, z, .36, .16).cyl('#5d6a86', x, .7, z, .05, .9).ball('#ffe27a', x, 1.2, z, .16, .18, .16);
// Sled with two huskies, nose toward +z
export function sled() {
  const k = new Kit(); for (const s of [-1, 1]) k.box('#a4553f', s * .75, .16, 0, .14, .14, 4).cyl('#a4553f', s * .75, .42, 2.05, .07, .7, { rx: .7 }); k.box('#d99a55', 0, .4, 0, 1.9, .16, 3.4).box('#e8453c', 0, .62, -1.72, 1.9, .5, .12).box('#e8453c', 0, .56, 1.72, 1.9, .36, .12).cyl('#8a5a3a', -.75, 1, -1.85, .06, 1.3).cyl('#8a5a3a', .75, 1, -1.85, .06, 1.3).cyl('#ffd257', 0, 1.62, -1.85, .07, 1.7, { rz: PI / 2 }).box('#5a3326', 0, .5, 2.9, .05, .05, 2.4);
  for (const s of [-1, 1]) { const x = s * .55, z = 3.5; k.ball('#7484a6', x, .66, z, .27, .27, .52).ball('#ffffff', x, .56, z + .05, .23, .22, .47).ball('#7484a6', x, 1, z + .58, .25, .24, .24).ball('#ffffff', x, .93, z + .74, .16, .13, .17).ball('#1a2138', x, .97, z + .91, .05, .04, .04).box('#e8453c', x, .78, z + .32, .5, .1, .12).ball('#7484a6', x, .95, z - .55, .11, .26, .11, { rx: .4 }).ball('#ffffff', x, 1.18, z - .62, .08, .1, .08); for (const q of [-1, 1]) k.cone('#7484a6', x + q * .14, 1.27, z + .54, .08, .2).ball('#1a2138', x + q * .1, 1.04, z + .79, .035, .045, .03).cyl('#ffffff', x + q * .14, .22, z + .3, .07, .44).cyl('#ffffff', x + q * .14, .22, z - .3, .07, .44); }
  return k;
}
