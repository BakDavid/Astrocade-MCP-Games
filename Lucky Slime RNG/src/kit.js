// Model kit: merges smooth toy shapes into one mesh, plus the shader (matte, jelly, glow, gloss, special finishes, limb swing).
const T = window.THREE, _c = new T.Color(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3();
export const lin = h => { _c.set(h); return [_c.r, _c.g, _c.b]; };
const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), PI = Math.PI;
// Share of roundness that new models get: 1 on good devices, less on weak ones
export const LOD = { q: 1 };
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.l = []; this.i = []; this.b = null; this.q = LOD.q; }
  // Runs f with everything placed at x, y, z, turned by yaw and scaled
  at(x, y, z, s, yaw, f) { const o = this.b; this.b = [x, y, z, s, Math.cos(yaw), Math.sin(yaw), o]; f(this); this.b = o; return this; }
  v(x, y, z, nx, ny, nz, c, k, L) { for (let b = this.b; b; b = b[6]) { const X = x * b[3], Z = z * b[3]; x = X * b[4] + Z * b[5] + b[0]; z = -X * b[5] + Z * b[4] + b[2]; y = y * b[3] + b[1]; const N = nx; nx = N * b[4] + nz * b[5]; nz = -N * b[5] + nz * b[4]; } this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); this.k.push(k); this.l.push(L ? L[0] : 0, L ? L[1] : 0, L ? L[2] : 0); return this.p.length / 3 - 1; }
  // A grid of points turned into a surface. fn(u, v) returns [x, y, z, nx, ny, nz]. o: k surface, r rotation, top second colour, leg swing, flat hard facets
  grid(x, y, z, U, V, fn, col, o = {}) {
    if (this.q < 1) { if (o.e < 1) U = U > 8 ? 8 : U; else if (U > 7) U = Math.max(6, Math.round(U * this.q)); if (V > 3) V = Math.max(3, Math.round(V * this.q)); } const a = lin(col), b = o.top ? lin(o.top) : null, K = o.k || 0; if (o.r) _q.setFromEuler(_e.set(o.r[0], o.r[1], o.r[2])); const pts = [];
    for (let v = 0; v <= V; v++) for (let u = 0; u <= U; u++) { const q = fn(u / U, v / V); let P = [q[0], q[1], q[2]], N = [q[3], q[4], q[5]]; if (o.r) { _v.set(...P).applyQuaternion(_q); P = [_v.x, _v.y, _v.z]; _v.set(...N).applyQuaternion(_q); N = [_v.x, _v.y, _v.z]; } const t = v / V, c = b ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] : a; pts.push([P[0] + x, P[1] + y, P[2] + z, N[0], N[1], N[2], c]); }
    const W = U + 1; if (o.flat) { const tri = (i, j, k) => { const A = pts[i], B = pts[j], C = pts[k], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-7) return; for (const q of [A, B, C]) this.i.push(this.v(q[0], q[1], q[2], n[0] / l, n[1] / l, n[2] / l, q[6], K, o.leg)); }; for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) { const i = v * W + u; tri(i, i + W, i + 1); tri(i + 1, i + W, i + W + 1); } return this; }
    const s = this.p.length / 3; for (const q of pts) this.v(q[0], q[1], q[2], q[3], q[4], q[5], q[6], K, o.leg); for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) { const i = s + v * W + u; this.i.push(i, i + W, i + 1, i + 1, i + W, i + W + 1); } return this;
  }
  // Ball, egg or, with e below 1, a rounded box
  blob(x, y, z, rx, ry, rz, col, o = {}) { const e = o.e || 1; let S = o.seg || [12, 8]; if (this.q < .7 && e === 1) S = [S[0] > 8 ? S[0] : Math.max(5, Math.round(S[0] * .8)), S[1] > 4 ? S[1] : 3]; return this.grid(x, y, z, S[0], S[1], (u, v) => { const a = u * PI * 2, b = (v - .5) * PI, cb = Math.cos(b), sb = Math.sin(b), ca = Math.cos(a), sa = Math.sin(a), n = [sp(cb, 2 - e) * sp(ca, 2 - e) / rx, sp(sb, 2 - e) / ry, sp(cb, 2 - e) * sp(sa, 2 - e) / rz], l = Math.hypot(...n) || 1; return [rx * sp(cb, e) * sp(ca, e), ry * sp(sb, e), rz * sp(cb, e) * sp(sa, e), n[0] / l, n[1] / l, n[2] / l]; }, col, o); }
  // Turned shape from a list of [radius, height]
  lathe(x, y, z, P, col, o = {}) { const Q = this.q; if (Q < 1) { o = { ...o, seg: (o.seg || 12) > 7 ? Math.max(6, Math.round((o.seg || 12) * Q)) : o.seg }; this.q = 1; } const n = P.length - 1, m = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }); return this.grid(x, y, z, o.seg || 12, n, (u, v) => { const i = Math.round(v * n), a = u * PI * 2, c = Math.cos(a), s = Math.sin(a); return [P[i][0] * c, P[i][1], P[i][0] * s, m[i][0] * c, m[i][1], m[i][0] * s]; }, col, o), this.q = Q, this; }
  // Cylinder or cone standing on y, with hard rims
  cyl(x, y, z, r0, r1, h, col, o = {}) { const S = Object.assign({}, o); this.grid(x, y, z, o.seg || 10, 1, (u, v) => { const a = u * PI * 2, c = Math.cos(a), s = Math.sin(a), r = v ? r1 : r0, l = Math.hypot(h, r0 - r1); return [r * c, v * h, r * s, c * h / l, (r0 - r1) / l, s * h / l]; }, col, S); if (r1 > .01 && !o.open) this.grid(x, y, z, o.seg || 10, 1, (u, v) => { const a = u * PI * 2, r = v ? 0 : r1; return [r * Math.cos(a), h, r * Math.sin(a), 0, 1, 0]; }, o.cap || o.top || col, Object.assign({}, o, { top: null })); return this; }
  // Ring or arc. It lies flat; r turns it. a0 start angle, len length of the arc
  ring(x, y, z, R, r, col, o = {}) { const a0 = o.a0 || 0, len = o.len || PI * 2; return this.grid(x, y, z, o.seg || 16, o.tube || 6, (u, v) => { const a = a0 + u * len, b = v * PI * 2, c = Math.cos(a), s = Math.sin(a), q = R + r * Math.cos(b); return [q * c, r * Math.sin(b), q * s, Math.cos(b) * c, Math.sin(b), Math.cos(b) * s]; }, col, o); }
  // The same points as a few meshes, cut along z, so that the part behind the camera is not drawn
  bands(n) {
    const all = this.build(), P = this.p, I = this.i; let a = 1e9, b = -1e9; for (let i = 2; i < P.length; i += 3) { if (P[i] < a) a = P[i]; if (P[i] > b) b = P[i]; } const L = Array.from({ length: n }, () => []); for (let i = 0; i < I.length; i += 3) { const z = (P[I[i] * 3 + 2] + P[I[i + 1] * 3 + 2] + P[I[i + 2] * 3 + 2]) / 3; L[Math.min(n - 1, Math.floor((z - a) / (b - a + .01) * n))].push(I[i], I[i + 1], I[i + 2]); }
    return L.filter(l => l.length).map(l => { const g = new T.BufferGeometry(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const k in all.attributes) g.setAttribute(k, all.attributes[k]); g.setIndex(l); for (const i of l) for (let m = 0; m < 3; m++) { const v = P[i * 3 + m]; if (v < lo[m]) lo[m] = v; if (v > hi[m]) hi[m] = v; } const c = new T.Vector3(...lo).add(_v.set(...hi)).multiplyScalar(.5); g.boundingSphere = new T.Sphere(c, c.distanceTo(_v)); return g; });
  }
  pair(f) { f(1); f(-1); return this; }
  build(crea) { const g = new T.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('aK', this.k, 1); if (crea) A('aL', this.l, 3); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
export const TIME = { value: 0 };
export function toyMat(crea, opt = {}) {
  const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, opt)); if (crea) m.defines = { CREA: 1 };
  m.onBeforeCompile = s => {
    s.uniforms.uT = TIME;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aK; varying float vK;
#ifdef CREA
attribute vec3 aL; attribute vec4 iA; varying vec4 vM; varying vec3 vP;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
vK=aK;
#ifdef CREA
vP=position; vM=iA;
if(aL.z!=0.){ float s=sin(iA.x+(aL.z>0.?0.:3.14159))*abs(aL.z)*iA.y, c=cos(s), n=sin(s); vec2 q=transformed.yz-aL.xy; transformed.yz=aL.xy+vec2(c*q.x-n*q.y,n*q.x+c*q.y); }
else if(iA.w<0.){ transformed.x+=sin(iA.x*1.7+position.y*2.4)*.05*position.y; }
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT; varying float vK;
#ifdef CREA
varying vec4 vM; varying vec3 vP;
#endif
float h31(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453); }
vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }`).replace('#include <color_fragment>', `#include <color_fragment>
vec3 glow=vec3(0.);
#ifdef CREA
vec3 N0=normalize(vNormal), V0=normalize(vViewPosition); float fr=1.-clamp(dot(N0,V0),0.,1.); float sh=dot(N0,normalize(normalize(vec3(-.45,.85,.55))+V0));
if(vK>.5&&vK<1.5){ diffuseColor.rgb*=.86+.22*clamp(vP.y,0.,1.2); glow+=diffuseColor.rgb*(pow(fr,2.2)*.85+.10)+vec3(smoothstep(.978,.988,sh)*.6)+vec3(smoothstep(.6,1.,sh)*.09); }
if(vK>2.5) glow+=vec3(smoothstep(.93,.96,sh)*.8);
int M=int(vM.z+.5);
if(M>0&&M<4&&vK<1.5){ float lum=clamp(sqrt(dot(diffuseColor.rgb,vec3(.3,.55,.15))),0.,1.); vec3 cell=floor(vP*13.);
 if(M==1){ diffuseColor.rgb=mix(diffuseColor.rgb*1.12,vec3(1.,.8,.25),.38); float sw=pow(max(0.,sin(vP.y*2.2+vP.x*1.6-uT*3.)),18.); glow+=sw*vec3(1.,.92,.6)*.8+step(.975,h31(cell+floor(uT*2.5)))*vec3(.9); }
 else if(M==2){ vec3 r=hue(fract(vP.y*.42+vP.x*.16+vP.z*.12-uT*.28)); diffuseColor.rgb=mix(r,vec3(1.),.1+.28*lum*lum); glow+=r*.28; }
 else { float a=.5+.5*sin(vP.x*2.3+vP.y*3.+uT*.8); vec3 d0=diffuseColor.rgb; diffuseColor.rgb=mix(vec3(.02,.015,.1),vec3(.2,.03,.36),a*lum); glow=diffuseColor.rgb*.6+pow(fr,1.7)*mix(vec3(.45,.2,1.),vec3(.2,.9,1.),a)*1.5+step(.955,h31(floor(vP*17.)))*vec3(1.)*(.55+.45*sin(uT*4.+h31(cell)*40.)); } }
if(M==3&&vK>2.5) glow+=vec3(.9)-diffuseColor.rgb*.2;
if(M==4){ diffuseColor.rgb=vec3(.02,.012,.07); glow=pow(fr,2.6)*vec3(1.7,1.6,2.)+vec3(.012,.006,.035); }
glow+=max(0.,vM.w)*vec3(1.);
#endif
if(vK>1.5&&vK<2.5) glow+=diffuseColor.rgb*.8;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;');
  };
  return m;
}
// The cheap version for weak devices: light is worked out per corner instead of per pixel, and the special finishes become plain colours
const C3 = (h, k) => 'vec3(' + lin(h).map(v => (v * k / PI).toFixed(4)).join(',') + ')';
export function fastMat(crea, sun = [40, 90, 48], a = 2.3, b = 1.75) {
  const m = new T.MeshBasicMaterial({ vertexColors: true }), l = Math.hypot(...sun), d = sun.map(v => (v / l).toFixed(4)).join(','); if (crea) m.defines = { CREA: 1 };
  m.customProgramCacheKey = () => 'fast' + crea + d;
  m.onBeforeCompile = s => {
    s.uniforms.uT = TIME;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aK; uniform float uT;
#ifdef CREA
attribute vec3 aL; attribute vec4 iA;
vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef CREA
if(aL.z!=0.){ float s=sin(iA.x+(aL.z>0.?0.:3.14159))*abs(aL.z)*iA.y, c=cos(s), n=sin(s); vec2 q=transformed.yz-aL.xy; transformed.yz=aL.xy+vec2(c*q.x-n*q.y,n*q.x+c*q.y); }
else if(iA.w<0.){ transformed.x+=sin(iA.x*1.7+position.y*2.4)*.05*position.y; }
#endif`).replace('#include <project_vertex>', `#include <project_vertex>
vec3 Nw=normal;
#ifdef USE_INSTANCING
Nw=mat3(instanceMatrix)*Nw;
#endif
Nw=normalize(Nw); vec3 base=vColor.rgb; float add=aK>1.5&&aK<2.5?.8:0.;
vec3 lit=${C3('#fff3d6', a)}*max(0.,dot(Nw,vec3(${d})))+mix(${C3('#a89a9a', b)},${C3('#eef6ff', b)},Nw.y*.5+.5);
#ifdef CREA
vec3 Vw=normalize(cameraPosition-(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz); float fr=1.-clamp(dot(Nw,Vw),0.,1.); int M=int(iA.z+.5);
if(aK>.5&&aK<1.5){ base*=.86+.22*clamp(position.y,0.,1.2); add+=.12+fr*fr*.85; }
if(aK>2.5) add+=smoothstep(.75,1.,dot(Nw,normalize(vec3(${d})+Vw)))*.5;
if(M>0&&M<4&&aK<1.5){ float lum=clamp(sqrt(dot(base,vec3(.3,.55,.15))),0.,1.);
 if(M==1){ base=mix(base*1.12,vec3(1.,.8,.25),.38); add+=pow(max(0.,sin(position.y*2.2+position.x*1.6-uT*3.)),12.)*.8; }
 else if(M==2){ base=mix(hue(fract(position.y*.42+position.x*.16+position.z*.12-uT*.28)),vec3(1.),.1+.28*lum*lum); add+=.28; }
 else { base=mix(vec3(.03,.02,.14),vec3(.24,.05,.42),lum)+fr*fr*vec3(.3,.5,1.)*.9; add+=.6; } }
if(M==4){ base=fr*fr*vec3(1.5,1.4,1.8)+vec3(.02,.012,.07); lit=vec3(1.); add=0.; }
vColor.rgb=base*(lit+add)+max(0.,iA.w);
#else
vColor.rgb=base*(lit+add);
#endif`);
  };
  return m;
}
// One instanced mesh per model. Call begin, add as many as needed, then end. white: above 0 flashes, below 0 lets the body wobble
export class Herd {
  constructor(scene, cap = 24) { this.scene = scene; this.cap = cap; this.mat = toyMat(1); this.map = new Map(); this.o = new T.Object3D(); }
  mesh(key, make) {
    let h = this.map.get(key); if (h) return h; const g = make(), a = new T.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', a);
    h = new T.InstancedMesh(g, this.mat, this.cap); h.frustumCulled = false; h.castShadow = h.receiveShadow = true; h.count = 0; h.iA = a; h.key = key; this.scene.add(h); this.map.set(key, h); return h;
  }
  begin() { this.map.forEach(h => { h.count = 0; }); }
  add(h, x, y, z, s, yaw = 0, ph = 0, amp = 0, fin = 0, white = 0, sq = 1, tilt = 0) { if (h.count >= this.cap) return; const o = this.o, i = h.count++, w = 1 / Math.sqrt(sq); o.position.set(x, y, z); o.rotation.set(tilt, yaw, 0, 'YXZ'); o.scale.set(s * w, s * sq, s * w); o.updateMatrix(); h.setMatrixAt(i, o.matrix); h.iA.setXYZW(i, ph, amp, fin, white); }
  drop(k) { const h = this.map.get(k); this.scene.remove(h); h.geometry.dispose(); h.dispose(); this.map.delete(k); }
  paint(m) { this.mat = m; this.map.forEach(h => { h.material = m; }); }
  end() { this.map.forEach(h => { h.visible = h.count > 0; if (h.count) { h.instanceMatrix.needsUpdate = true; h.iA.needsUpdate = true; } }); }
}
export const rng = seed => { let a = seed * 2654435761 >>> 0 || 1; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
