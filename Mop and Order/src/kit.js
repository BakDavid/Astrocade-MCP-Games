// Model kit: merges boxes and smooth shapes into one mesh, plus one toy shader (bevelled blocks, floors, walls, glow, limb swing, see-through walls).
const T = window.THREE, _c = new T.Color(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), PI = Math.PI;
export const lin = h => { _c.set(h); return [_c.r, _c.g, _c.b]; };
const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), FACE = [[0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1]];
// Surfaces (k): 0 matte, 1 wet gloss, 2 glow, 3 shiny plastic, 4 tiles, 5 planks, 6 concrete, 7 carpet, 8 bricks, 9 wallpaper, 10 marble, 11 grass, 12 hazard stripes, 13 police light, 14 metal plates, 15 lit windows, 16 moving belt, 17 water, 18 lava, 19 ice
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.l = []; this.f = []; this.i = []; this.b = null; }
  at(x, y, z, s, yaw, f) { const o = this.b; this.b = [x, y, z, s, Math.cos(yaw), Math.sin(yaw), o]; f(this); this.b = o; return this; }
  v(x, y, z, nx, ny, nz, c, k, L, a = -1, b = -1, w = 0, h = 0) { for (let b = this.b; b; b = b[6]) { const X = x * b[3], Z = z * b[3]; x = X * b[4] + Z * b[5] + b[0]; z = -X * b[5] + Z * b[4] + b[2]; y = y * b[3] + b[1]; const N = nx; nx = N * b[4] + nz * b[5]; nz = -N * b[5] + nz * b[4]; } this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); this.k.push(k); this.l.push(L ? L[0] : 0, L ? L[1] : 0, L ? L[2] : 0); this.f.push(a, b, w, h); return this.p.length / 3 - 1; }
  // Block: centre, size, colour. o: k surface, r rotation, side colour, leg swing, no faces to skip
  box(x, y, z, w, h, d, col, o = {}) {
    const s = [w, h, d], ct = lin(col), cs = o.side ? lin(o.side) : ct, K = o.k || 0, C = [x, y, z]; if (o.r) _q.setFromEuler(_e.set(o.r[0], o.r[1], o.r[2]));
    for (let f = 0; f < 6; f++) { if (o.no && o.no.indexOf(f) >= 0) continue; const [a, sg, ua, va] = FACE[f], id = []; for (let q = 0; q < 4; q++) { const U = q === 1 || q === 2 ? 1 : 0, V = q > 1 ? 1 : 0, P = [0, 0, 0], N = [0, 0, 0]; N[a] = sg; P[a] = sg * s[a] / 2; P[ua] = (U - .5) * s[ua]; P[va] = (V - .5) * s[va]; if (o.r) { _v.set(...P).applyQuaternion(_q); P[0] = _v.x; P[1] = _v.y; P[2] = _v.z; _v.set(...N).applyQuaternion(_q); N[0] = _v.x; N[1] = _v.y; N[2] = _v.z; } const big = K > 3; id.push(this.v(P[0] + x, P[1] + y, P[2] + z, N[0], N[1], N[2], a === 1 && sg > 0 ? ct : cs, K, o.leg, big ? C[ua] + (U - .5) * s[ua] : U * s[ua], big ? C[va] + (V - .5) * s[va] : V * s[va], big ? 0 : s[ua], big ? 0 : s[va])); } if ((a === 2 ? sg : -sg) > 0) this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); else this.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); }
    return this;
  }
  grid(x, y, z, U, V, fn, col, o = {}) {
    const a = lin(col), b = o.top ? lin(o.top) : null, K = o.k || 0; if (o.r) _q.setFromEuler(_e.set(o.r[0], o.r[1], o.r[2])); const s = this.p.length / 3, W = U + 1;
    for (let v = 0; v <= V; v++) for (let u = 0; u <= U; u++) { const q = fn(u / U, v / V); let P = [q[0], q[1], q[2]], N = [q[3], q[4], q[5]]; if (o.r) { _v.set(...P).applyQuaternion(_q); P = [_v.x, _v.y, _v.z]; _v.set(...N).applyQuaternion(_q); N = [_v.x, _v.y, _v.z]; } const t = v / V, c = b ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] : a; this.v(P[0] + x, P[1] + y, P[2] + z, N[0], N[1], N[2], c, K, o.leg); }
    for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) { const i = s + v * W + u; this.i.push(i, i + W, i + 1, i + 1, i + W, i + W + 1); } return this;
  }
  blob(x, y, z, rx, ry, rz, col, o = {}) { const e = o.e || 1, S = o.seg || [10, 7]; return this.grid(x, y, z, S[0], S[1], (u, v) => { const a = u * PI * 2, b = (v - .5) * PI, cb = Math.cos(b), sb = Math.sin(b), ca = Math.cos(a), sa = Math.sin(a), n = [sp(cb, 2 - e) * sp(ca, 2 - e) / rx, sp(sb, 2 - e) / ry, sp(cb, 2 - e) * sp(sa, 2 - e) / rz], l = Math.hypot(...n) || 1; return [rx * sp(cb, e) * sp(ca, e), ry * sp(sb, e), rz * sp(cb, e) * sp(sa, e), n[0] / l, n[1] / l, n[2] / l]; }, col, o); }
  lathe(x, y, z, P, col, o = {}) { const n = P.length - 1, m = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }); return this.grid(x, y, z, o.seg || 10, n, (u, v) => { const i = Math.round(v * n), a = u * PI * 2, c = Math.cos(a), s = Math.sin(a); return [P[i][0] * c, P[i][1], P[i][0] * s, m[i][0] * c, m[i][1], m[i][0] * s]; }, col, o); }
  cyl(x, y, z, r0, r1, h, col, o = {}) { this.grid(x, y, z, o.seg || 10, 1, (u, v) => { const a = u * PI * 2, c = Math.cos(a), s = Math.sin(a), r = v ? r1 : r0, l = Math.hypot(h, r0 - r1); return [r * c, v * h, r * s, c * h / l, (r0 - r1) / l, s * h / l]; }, col, o); if (r1 > .01 && !o.open) this.grid(x, y, z, o.seg || 10, 1, (u, v) => { const a = u * PI * 2, r = v ? 0 : r1; return [r * Math.cos(a), h, r * Math.sin(a), 0, 1, 0]; }, o.cap || o.top || col, Object.assign({}, o, { top: null })); return this; }
  ring(x, y, z, R, r, col, o = {}) { const a0 = o.a0 || 0, len = o.len || PI * 2; return this.grid(x, y, z, o.seg || 14, o.tube || 5, (u, v) => { const a = a0 + u * len, b = v * PI * 2, c = Math.cos(a), s = Math.sin(a), q = R + r * Math.cos(b); return [q * c, r * Math.sin(b), q * s, Math.cos(b) * c, Math.sin(b), Math.cos(b) * s]; }, col, o); }
  pair(f) { f(1); f(-1); return this; }
  build(crea) { const g = new T.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('aK', this.k, 1); A('aF', this.f, 4); if (crea) A('aL', this.l, 3); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
export const TIME = { value: 0 }, CUT = { value: new T.Vector4(0, 0, 0, 0) };
export function toyMat(crea, opt = {}) {
  const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, opt)); m.defines = crea ? { CREA: 1 } : { STAT: 1 };
  m.onBeforeCompile = s => {
    s.uniforms.uT = TIME; s.uniforms.uC = CUT;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aK; attribute vec4 aF; varying float vK; varying vec4 vF;
#ifdef CREA
attribute vec3 aL; attribute vec4 iA; varying vec4 vM; varying vec3 vP;
#else
varying vec3 vW;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
vK=aK; vF=aF;
#ifdef CREA
vP=position; vM=iA;
if(aL.z!=0.){ float s=sin(iA.x+(aL.z>0.?0.:3.14159))*abs(aL.z)*iA.y, c=cos(s), n=sin(s); vec2 q=transformed.yz-aL.xy; transformed.yz=aL.xy+vec2(c*q.x-n*q.y,n*q.x+c*q.y); }
else if(iA.w<0.){ transformed.x+=sin(iA.x*1.7+position.y*2.4)*.05*position.y; }
#else
vW=position;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT; uniform vec4 uC; varying float vK; varying vec4 vF;
#ifdef CREA
varying vec4 vM; varying vec3 vP;
#else
varying vec3 vW;
#endif
float h21(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
float ln(float d,float w,float f){ return (1.-smoothstep(w-f,w+f,d))*clamp(w*2./f,0.,1.); }`).replace('#include <color_fragment>', `#include <color_fragment>
vec3 glow=vec3(0.);
#ifdef STAT
// Walls and tall things between the camera and the player melt away in a soft dotted circle
if(uC.w>0.&&vW.y>.7){ vec3 ax=uC.xyz-cameraPosition, dp=vW-cameraPosition; float L=length(ax); ax/=L; float t=dot(dp,ax); if(t<L-1.){ float d=length(dp-ax*t)/(uC.w*(.5+.5*t/L)); vec2 b=mod(floor(gl_FragCoord.xy*.5),4.); float th=fract(dot(b,vec2(.5,.25))+.5*mod(b.x*b.y,2.))*.9+.05; if(smoothstep(.72,1.,d)<th) discard; } }
#endif
float K=floor(vK+.5); vec2 g=vF.xy;
#ifndef LITE
if(K<4.){ if(vF.z>0.){ vec2 e=min(g,vF.zw-g); float ed=min(e.x,e.y), f=max(fwidth(ed),1e-4), bw=min(.055,.11*min(vF.z,vF.w)); float k=(1.-smoothstep(bw-f,bw+f*.2,ed))*clamp(bw/f,0.,1.); diffuseColor.rgb*=1.+k*(e.y<e.x?(g.y>vF.w*.5?.26:-.2):.06); }
 if(K>.5&&K!=2.){ vec3 N=normalize(vNormal), V=normalize(vViewPosition); float sh=dot(N,normalize(normalize(vec3(-.4,.85,.5))+V)); glow+=vec3(smoothstep(K<2.?.93:.95,.99,sh)*(K<2.?.75:.5)); } }
#endif
if(K==2.) glow+=diffuseColor.rgb*.85;
#ifdef STAT
if(K>3.5){ vec2 fw=max(fwidth(g),vec2(1e-4)); float fd=clamp(1.3-max(fw.x,fw.y)*3.,0.,1.);
 if(K==4.){ vec2 q=g*.5, c=floor(q), r=abs(fract(q)-.5); diffuseColor.rgb*=1.-.2*mod(c.x+c.y,2.); diffuseColor.rgb*=1.-fd*.3*ln(.5-max(r.x,r.y),.02,fw.x); }
 else if(K==5.){ float r=floor(g.x*1.1), y=g.y*.22+h21(vec2(r,3.)); vec2 c=vec2(r,floor(y)); diffuseColor.rgb*=.86+.24*h21(c); float a=.5-abs(fract(g.x*1.1)-.5), b=(.5-abs(fract(y)-.5))*4.; diffuseColor.rgb*=1.-fd*.4*max(ln(a,.035,fw.x),ln(b,.05,fw.y)); diffuseColor.rgb*=1.+fd*.05*sin(g.x*23.+sin(g.y*1.3+r)*2.); }
 else if(K==6.){ float n=sin(g.x*.7+sin(g.y*.9)*1.3)*sin(g.y*.6+sin(g.x*.5)*1.7); diffuseColor.rgb*=1.+.09*n; vec2 r=.5-abs(fract(g*.2)-.5); diffuseColor.rgb*=1.-fd*.22*ln(min(r.x,r.y)*5.,.05,fw.x); }
 else if(K==7.){ vec2 q=vec2(g.x+g.y,g.x-g.y)*.42, r=abs(fract(q)-.5); float d=max(r.x,r.y); diffuseColor.rgb*=1.+fd*(.22*ln(abs(d-.3),.05,fw.x)-.12*step(d,.14)); }
 else if(K==8.){ float r=floor(g.y*1.8), x=g.x*.8+mod(r,2.)*.5; diffuseColor.rgb*=.84+.28*h21(vec2(floor(x),r)); float a=(.5-abs(fract(x)-.5))*1.25, b=(.5-abs(fract(g.y*1.8)-.5))*.55; diffuseColor.rgb*=1.-fd*.3*max(ln(a,.045,fw.x),ln(b,.04,fw.y)); }
 else if(K==9.){ if(g.y<1.1){ float a=.5-abs(fract(g.x*.7)-.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.82),.5)*(1.-fd*.25*ln(a,.05,fw.x)); diffuseColor.rgb*=1.-.35*ln(abs(g.y-1.05),.06,fw.y); } else diffuseColor.rgb*=1.-.13*step(.5,fract(g.x*.55)); }
 else if(K==10.){ vec2 q=g/3., c=floor(q), r=.5-abs(fract(q)-.5); float v=sin(g.x*1.1+g.y*1.7+sin(g.x*.8+h21(c)*6.)*2.); diffuseColor.rgb*=1.-.1*mod(c.x+c.y,2.)-fd*.1*smoothstep(.93,1.,v); diffuseColor.rgb*=1.-fd*.25*ln(min(r.x,r.y)*3.,.03,fw.x); }
 else if(K==11.){ float n=sin(g.x*1.3+sin(g.y*1.1)*2.)*sin(g.y*1.5+sin(g.x*.9)*2.); diffuseColor.rgb*=1.+.14*n; }
 else if(K==12.){ float q=fract((g.x+g.y)*.9); float f=fw.x+fw.y; diffuseColor.rgb=mix(vec3(1.,.62,.02),vec3(.025,.02,.05),smoothstep(.5-f,.5+f,q)); }
 else if(K==13.){ float b=step(0.,sin(uT*9.)*(diffuseColor.r>diffuseColor.b?1.:-1.)); diffuseColor.rgb*=.35+.65*b; glow+=diffuseColor.rgb*b*1.6; }
 else if(K==14.){ vec2 q=g*.4, c=floor(q), r=.5-abs(fract(q)-.5); diffuseColor.rgb*=.93+.12*h21(c); diffuseColor.rgb*=1.-fd*.3*ln(min(r.x,r.y)*2.5,.04,fw.x); diffuseColor.rgb*=1.+fd*.25*ln(length(r-.12)*2.5,.09,fw.x); }
 else if(K==16.){ float q=fract(g.y*.55-uT*1.1+abs(g.x)*.5); float f=fw.x+fw.y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.72,.12),.75*(1.-smoothstep(.3-f,.3+f,abs(q-.5)*2.))); }
 else if(K==17.||K==18.){ vec2 q=g*.45; float a=sin(q.x*1.3+uT*.8+sin(q.y*1.7+uT*.5)*1.4)*sin(q.y*1.5-uT*.6+sin(q.x*1.1)*1.6); float w=smoothstep(.8,.95,a)*clamp(1.4-max(fw.x,fw.y)*1.5,0.,1.); if(K==17.) { diffuseColor.rgb*=1.+.13*a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.97,1.),w*.55); } else { diffuseColor.rgb*=.75+.35*a; glow+=diffuseColor.rgb*(.55+.4*a)+w*.25; } }
 else if(K==19.){ float a=sin(g.x*.9+g.y*1.3+sin(g.y*.7)*2.); diffuseColor.rgb*=1.+.06*a; glow+=vec3(.2)*smoothstep(.93,1.,a)*fd; }
 else if(K==15.){ vec2 q=g*vec2(.42,.36), c=floor(q), r=abs(fract(q)-.5); float w=step(r.x,.27)*step(r.y,.31), h=h21(c); vec3 lit=h>.55?mix(vec3(1.,.72,.3),vec3(.5,.8,1.),step(.9,h)):diffuseColor.rgb*.5; diffuseColor.rgb=mix(diffuseColor.rgb,lit,w); glow+=w*step(.55,h)*lit*.55; }
}
#endif
#ifdef CREA
int M=int(vM.z+.5);
if(M==1&&K!=2.){ float lum=clamp(sqrt(dot(diffuseColor.rgb,vec3(.3,.55,.15))),0.,1.); diffuseColor.rgb=mix(vec3(.45,.2,.0),vec3(1.,.72,.12),lum)*1.1; glow+=pow(max(0.,sin(vP.y*2.2+vP.x*1.6-uT*3.)),14.)*vec3(.9,.8,.4); }
if(M==2){ diffuseColor.rgb=vec3(.02,.016,.06); glow=vec3(.03,.025,.09); }
glow+=max(0.,vM.w)*vec3(1.);
#endif`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;');
  };
  return m;
}
// One instanced mesh per model. Call begin, add as many as needed, then end. fin 1 gold, 2 silhouette. white above 0 flashes, below 0 wobbles
export class Herd {
  constructor(scene, cap = 24) { this.scene = scene; this.cap = cap; this.mat = toyMat(1); this.map = new Map(); this.o = new T.Object3D(); }
  mesh(key, make, cap = this.cap) {
    let h = this.map.get(key); if (h) return h; const g = make(), a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', a);
    h = new T.InstancedMesh(g, this.mat, cap); h.frustumCulled = false; h.castShadow = h.receiveShadow = true; h.count = 0; h.iA = a; h.key = key; h.cap = cap; this.scene.add(h); this.map.set(key, h); return h;
  }
  begin() { this.map.forEach(h => { h.count = 0; }); }
  add(h, x, y, z, s, yaw = 0, ph = 0, amp = 0, fin = 0, white = 0, sq = 1, tilt = 0, roll = 0) { if (h.count >= h.cap) return; const o = this.o, i = h.count++, w = 1 / Math.sqrt(sq); o.position.set(x, y, z); o.rotation.set(tilt, yaw, roll, 'YXZ'); o.scale.set(s * w, s * sq, s * w); o.updateMatrix(); h.setMatrixAt(i, o.matrix); h.iA.setXYZW(i, ph, amp, fin, white); }
  end() { this.map.forEach(h => { h.visible = h.count > 0; if (h.count) { h.instanceMatrix.needsUpdate = true; h.iA.needsUpdate = true; } }); }
  drop(test) { for (const [k, h] of this.map) if (test(k)) { this.scene.remove(h); h.geometry.dispose(); h.dispose(); this.map.delete(k); } }
}
export const rng = seed => { let a = seed * 2654435761 >>> 0 || 1; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
