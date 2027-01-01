// Block kit: merges boxes into one mesh, plus the toy-plastic shader (bevelled edges, embossed tiles, glow, mutation looks, leg swing).
const T = window.THREE, _c = new T.Color(), _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _n = new T.Vector3(), _one = new T.Vector3(1, 1, 1);
export const lin = h => { _c.set(h); return [_c.r, _c.g, _c.b]; };
const F = [[0, 1, 2, 1, 0, 0], [0, -1, 2, 1, 0, 0], [1, 1, 0, 2, 0, 0], [1, -1, 0, 2, 0, 0], [2, 1, 0, 1, 0, 0], [2, -1, 0, 1, 0, 0]]; // axis, side, u axis, v axis
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.k = []; this.l = []; this.i = []; }
  // o: k surface (0 plain, 1 embossed floor, 2 glow, 3 brick wall), r rotation, leg [pivot, pivot, amount, kind], side colour, skip faces
  box(x, y, z, w, h, d, col, o = {}) {
    const s = [w, h, d], c = lin(col), sc = o.side ? lin(o.side) : c, L = o.leg || [0, 0, 0, 0], K = o.k || 0; if (o.r) { _q.setFromEuler(_e.set(o.r[0], o.r[1], o.r[2])); _m.compose(_v.set(x, y, z), _q, _one); }
    for (let fi = 0; fi < 6; fi++) {
      if (o.skip && o.skip.indexOf(fi) >= 0 || this.away === fi && !o.r) continue; const [a, sg, ua, va] = F[fi], b = this.p.length / 3, su = s[ua], sv = s[va], cc = fi === 2 ? c : sc;
      for (let q = 0; q < 4; q++) {
        const U = q === 1 || q === 2 ? 1 : 0, V = q > 1 ? 1 : 0, P = [0, 0, 0]; P[a] = sg * s[a] / 2; P[ua] = (U - .5) * su; P[va] = (V - .5) * sv; _v.set(P[0], P[1], P[2]); _n.set(a === 0 ? sg : 0, a === 1 ? sg : 0, a === 2 ? sg : 0);
        if (o.r) { _v.applyMatrix4(_m); _n.applyQuaternion(_q); } else { _v.x += x; _v.y += y; _v.z += z; }
        this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(cc[0], cc[1], cc[2]); this.f.push(U * su, V * sv, su, sv); this.k.push(K === 1 && fi !== 2 ? 3 : K); this.l.push(L[0], L[1], L[2], L[3]);
      }
      const flip = (a === 0 ? -sg : a === 1 ? -sg : sg) > 0; if (flip) this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); else this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    return this;
  }
  pair(x, y, z, w, h, d, col, o = {}) { this.box(x, y, z, w, h, d, col, o); const q = Object.assign({}, o); if (o.r) q.r = [o.r[0], -o.r[1], -o.r[2]]; if (o.leg) q.leg = o.leg[3] === 1 ? [o.leg[0], -o.leg[1], -o.leg[2], 1] : [o.leg[0], o.leg[1], -o.leg[2], o.leg[3]]; return this.box(-x, y, z, w, h, d, col, q); }
  build(legs) {
    const g = new T.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('aF', this.f, 4); A('aK', this.k, 1); if (legs) A('aL', this.l, 4);
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
export const TIME = { value: 0 };
// cut: scenery between the camera and CUT (a point and a radius) is left out, so nothing can hide an egg
export const CUT = { value: new T.Vector4(0, 0, 0, 1) }, CUTY = { value: 0 };
export function toyMat(crea, opt = {}, cut) {
  const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, opt)); if (crea) m.defines = { CREA: 1 }; if (cut) m.defines = { CUT: 1 };
  m.onBeforeCompile = s => {
    s.uniforms.uT = TIME; s.uniforms.uC = CUT; s.uniforms.uF = CUTY;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aF; attribute float aK; varying vec4 vF; varying float vK; varying float vS;
#ifdef CREA
attribute vec4 aL; attribute vec4 iA; varying vec4 vM; varying vec3 vP;
#endif
#ifdef CUT
varying vec3 vW;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
vF=aF; vK=aK; vS=fract(aF.z*.713+aF.w*.377);
#ifdef CUT
vW=(modelMatrix*vec4(position,1.)).xyz;
#endif
#ifdef CREA
vP=position; vM=iA;
if(aL.z!=0.){ float s=aL.w>1.5?sin(iA.x*.5)*aL.z:sin(iA.x+(aL.z>0.?0.:3.14159))*abs(aL.z)*(aL.w>.5?1.:iA.y); if(aL.w>.5&&aL.w<1.5) s=(sin(iA.x*.6)*.55+.15)*aL.z;
 float c=cos(s), n=sin(s);
 if(aL.w<.5){ vec2 q=transformed.yz-aL.xy; transformed.yz=aL.xy+vec2(c*q.x-n*q.y,n*q.x+c*q.y); }
 else if(aL.w<1.5){ vec2 q=transformed.xy-aL.yx; transformed.xy=aL.yx+vec2(c*q.x-n*q.y,n*q.x+c*q.y); }
 else { vec2 q=transformed.xz-aL.xy; transformed.xz=aL.xy+vec2(c*q.x-n*q.y,n*q.x+c*q.y); } }
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT; varying vec4 vF; varying float vK; varying float vS;
#ifdef CREA
varying vec4 vM; varying vec3 vP;
#endif
#ifdef CUT
varying vec3 vW; uniform vec4 uC; uniform float uF;
#endif
float h31(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453); }
vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }`).replace('#include <color_fragment>', `#include <color_fragment>
#ifdef CUT
if(vW.y>uF+.12){ vec3 ax=uC.xyz-cameraPosition, dp=vW-cameraPosition; float L=length(ax); ax/=L; float s=dot(dp,ax); if(s<L&&length(dp-ax*s)<uC.w*(.45+.6*s/L)) discard; }
#endif
vec3 glow=vec3(0.);
#ifdef LITE
float ed=1.; if(vK>.5&&vK<1.5){ vec2 c=floor(vF.xy*.5); diffuseColor.rgb*=1.-.13*mod(c.x+c.y,2.); }
#else
vec2 e2=min(vF.xy,vF.zw-vF.xy); float ed=min(e2.x,e2.y), px=max(fwidth(ed),1e-4);
if(vK>.5&&vK<1.5){ vec2 g=vF.xy*.5; vec2 c=floor(g), q=(fract(g)-.5)*2.; float fd=clamp(1.-fwidth(g.x)*3.,0.,1.); diffuseColor.rgb*=1.-.13*mod(c.x+c.y,2.);
 float s=max(abs(q.x),abs(q.y)); float d=step(s,.52), i=step(s,.42); float lit=abs(q.y)>abs(q.x)?(q.y>0.?.16:-.16):(q.x>0.?.1:-.1); diffuseColor.rgb*=1.+fd*((d-i)*lit+i*.05); }
else if(vK>2.5&&vK<3.5){ float r=floor(vF.y); vec2 g=vec2(vF.x+mod(r,2.)*.5,vF.y); vec2 c=floor(g), q=fract(g); float fd=clamp(1.-fwidth(g.y)*2.5,0.,1.); diffuseColor.rgb*=.9+.2*abs(fract(h31(vec3(c,3.))+vS)*2.-1.)*max(fd,.35); float s=min(min(q.x,1.-q.x),min(q.y,1.-q.y)); diffuseColor.rgb*=1.-fd*.16*step(s,.07); }
else { float bw=min(.075,.13*min(vF.z,vF.w)); float k=(1.-smoothstep(bw-px,bw+px*.2,ed))*clamp(bw/px,0.,1.); bool ud=e2.y<e2.x; float up=vF.y>vF.w*.5?1.:-1.; diffuseColor.rgb*=1.+k*(ud?(up>0.?.3:-.24):.07); }
#endif
#ifdef CREA
int M=int(vM.z+.5); if(vK>3.5){ if(M>3&&M!=7) glow=vec3(.9)-diffuseColor.rgb*.4; M=0; } float lum=dot(diffuseColor.rgb,vec3(.3,.55,.15)); lum=clamp(sqrt(lum),0.,1.); vec3 cell=floor(vP*3.2+.01);
if(M==1){ diffuseColor.rgb=mix(vec3(.42,.17,.0),vec3(1.,.62,.05),lum)*1.15; float sw=pow(max(0.,sin(vP.y*1.3+vP.x*.8-uT*2.6)),14.); glow=vec3(.5,.24,.02)*.35+sw*vec3(.9,.75,.35); }
else if(M==2){ diffuseColor.rgb=mix(vec3(.05,.28,.62),vec3(.86,.97,1.),lum*1.1); glow=vec3(.03,.12,.2)+step(.93,h31(cell+floor(uT*1.5)))*vec3(.6); }
else if(M==3){ float b=step(.72,h31(cell)); diffuseColor.rgb=mix(vec3(.02,.13,.03),vec3(.32,.8,.04),lum); glow=b*vec3(.3,.95,.03)*(.55+.45*sin(uT*4.+h31(cell.zyx)*6.)); }
else if(M==4){ float b=step(.62,h31(cell)); diffuseColor.rgb=vec3(.05,.03,.035)+lum*.07; glow=b*mix(vec3(1.,.12,.0),vec3(1.,.5,.03),.5+.5*sin(uT*2.5+h31(cell.yxz)*6.))+.02; }
else if(M==5){ diffuseColor.rgb=vec3(.035,.012,.075)+lum*vec3(.11,.03,.2); glow=(1.-smoothstep(0.,.07,ed))*vec3(.42,.08,1.)*(.6+.4*sin(uT*3.)); }
else if(M==6){ diffuseColor.rgb=vec3(.01,.015,.05); float a=.5+.5*sin(vP.y*2.2+uT*3.); glow=(1.-smoothstep(.03,.1,ed))*mix(vec3(0.,1.,.85),vec3(1.,.05,.85),a)+.03; }
else if(M==7){ vec3 r=hue(fract(vP.y*.16+vP.z*.1-uT*.22)); diffuseColor.rgb=mix(r,vec3(1.),.12+.25*lum*lum); glow=r*.3; }
else if(M==8){ float n=h31(floor(vP*7.)); float a=.5+.5*sin(vP.x*1.3+vP.y*1.7+uT*.7); diffuseColor.rgb=mix(vec3(.02,.02,.16),vec3(.32,.04,.5),a); glow=diffuseColor.rgb*.5+step(.95,n)*vec3(1.)*(.5+.5*sin(uT*5.+n*90.)); }
glow+=vM.w*vec3(1.);
#endif
if(vK>1.5&&vK<2.5) glow+=diffuseColor.rgb*.75;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;');
  };
  return m;
}
// One instanced mesh per model. Call begin, add as many as needed, then end.
export class Herd {
  constructor(scene, cap = 22) { this.scene = scene; this.cap = cap; this.mat = toyMat(1); this.map = new Map(); this.o = new T.Object3D(); }
  mesh(key, make) {
    let h = this.map.get(key); if (h) return h; const g = make(); const a = new T.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', a);
    h = new T.InstancedMesh(g, this.mat, this.cap); h.frustumCulled = false; h.castShadow = h.receiveShadow = true; h.count = 0; h.iA = a; this.scene.add(h); this.map.set(key, h); return h;
  }
  begin() { this.map.forEach(h => { h.count = 0; }); }
  add(h, x, y, z, s, yaw = 0, ph = 0, amp = 0, mut = 0, white = 0, sq = 1, tilt = 0) { if (h.count >= this.cap) return; const o = this.o, i = h.count++; o.position.set(x, y, z); o.rotation.set(0, yaw, tilt); const w = 1 / Math.sqrt(sq); o.scale.set(s * w, s * sq, s * w); o.updateMatrix(); h.setMatrixAt(i, o.matrix); h.iA.setXYZW(i, ph, amp, mut, white); }
  end() { this.map.forEach(h => { h.visible = h.count > 0; if (h.count) { h.instanceMatrix.needsUpdate = true; h.iA.needsUpdate = true; } }); }
}
export const rng = seed => { let a = seed * 2654435761 >>> 0 || 1; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
