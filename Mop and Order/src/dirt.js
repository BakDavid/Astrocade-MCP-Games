// The goo on the floor: a fine grid that the mop really wipes away. It is drawn as one glossy layer over the ground.
import { lin } from './kit.js';
const T = window.THREE, RES = 5; // cells per unit
export class Dirt {
  constructor(scene) {
    this.scene = scene; this.n = 0; this.mesh = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.mat = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; scene.add(this.mesh); this.u = { tD: { value: null }, uPx: { value: new T.Vector2(1, 1) }, uGold: { value: 0 }, uT: { value: 0 } };
    this.mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=vec2(uv.x,1.-uv.y);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; uniform sampler2D tD; uniform vec2 uPx; uniform float uGold,uT;').replace('#include <color_fragment>', `
vec4 d=texture2D(tD,vU); if(d.a<.2) discard; vec2 e=uPx*1.1; float ax=texture2D(tD,vU+vec2(e.x,0.)).a-texture2D(tD,vU-vec2(e.x,0.)).a, ay=texture2D(tD,vU-vec2(0.,e.y)).a-texture2D(tD,vU+vec2(0.,e.y)).a;
float al=smoothstep(.3,.42,d.a); vec3 col=mix(d.rgb,vec3(1.,.7,.08),uGold*.85); vec3 N=normalize(vec3(-ax*1.5,1.,ay*1.5)); vec3 L=normalize(vec3(-.5,.75,-.45)); float sp=pow(max(0.,dot(N,normalize(L+vec3(0.,.8,.6)))),42.);
diffuseColor.rgb=col*(.62+.5*smoothstep(.3,.9,d.a))*(1.+.35*(dot(N,L)-.75)); diffuseColor.a=al*.97; vec3 wet=vec3(sp*.55)+vec3(smoothstep(.5,.62,-ay)*.25)+uGold*vec3(.3,.2,0.)*(.6+.4*sin(uT*6.+vU.x*60.+vU.y*50.));`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=wet+col*.1;');
    };
  }
  // ok(x, z) says whether a spot can be reached by the mop
  reset(w, h, ok) {
    this.w = w; this.h = h; this.W = Math.round(w * RES); this.H = Math.round(h * RES); const n = this.n = this.W * this.H; this.a = new Float32Array(n); this.t = new Float32Array(n); this.ok = new Uint8Array(n); this.px = new Uint8Array(n * 4); this.total = 0; this.left = 0; for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) this.ok[j * this.W + i] = ok((i + .5) / RES - w / 2, (j + .5) / RES - h / 2) ? 1 : 0;
    if (this.tex) this.tex.dispose(); const t = this.tex = new T.DataTexture(this.px, this.W, this.H); t.colorSpace = T.NoColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; this.u.tD.value = t; this.u.uPx.value.set(1 / this.W, 1 / this.H); this.mesh.scale.set(w, 1, h); this.mesh.position.set(0, .045, 0); this.dirty = true; this.mini = new Uint8Array(Math.ceil(w) * Math.ceil(h));
  }
  cell(x, z) { const i = Math.floor((x + this.w / 2) * RES), j = Math.floor((z + this.h / 2) * RES); return i < 0 || j < 0 || i >= this.W || j >= this.H ? -1 : j * this.W + i; }
  at(x, z) { const c = this.cell(x, z); return c < 0 ? 0 : this.a[c]; }
  put(c, v, rgb, tough) { if (!this.ok[c] || v <= this.a[c]) return; const o = this.a[c], q = c * 4; this.a[c] = v; if (o < v) { this.px[q] = rgb[0]; this.px[q + 1] = rgb[1]; this.px[q + 2] = rgb[2]; this.t[c] = tough; } this.total += v - o; this.left += v - o; this.px[q + 3] = v * 255; }
  // One splat: a wobbly pool with drops thrown around it
  splat(x, z, r, col, tough, R = Math.random, drops = 7) {
    const rgb = lin(col).map(v => v * 255), p1 = R() * 6.3, p2 = R() * 6.3, p3 = R() * 6.3; this.disc(x, z, r, rgb, tough, a => 1 + .17 * Math.sin(3 * a + p1) + .11 * Math.sin(5 * a + p2) + .07 * Math.sin(9 * a + p3));
    for (let i = 0; i < drops; i++) { const a = R() * 6.3, d = r * (1.15 + R() * .8), q = r * (.1 + R() * .16) + .12; this.disc(x + Math.cos(a) * d, z + Math.sin(a) * d, q, rgb, tough); if (R() < .6) for (let k = .35; k < 1; k += .2) this.disc(x + Math.cos(a) * d * k, z + Math.sin(a) * d * k, q * .55, rgb, tough); } this.dirty = true;
  }
  disc(x, z, r, rgb, tough, wob) { const R1 = r * 1.4 + .4, i0 = Math.max(0, Math.floor((x - R1 + this.w / 2) * RES)), i1 = Math.min(this.W - 1, Math.ceil((x + R1 + this.w / 2) * RES)), j0 = Math.max(0, Math.floor((z - R1 + this.h / 2) * RES)), j1 = Math.min(this.H - 1, Math.ceil((z + R1 + this.h / 2) * RES)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) / RES - this.w / 2 - x, dz = (j + .5) / RES - this.h / 2 - z, d = Math.hypot(dx, dz), e = r * (wob ? wob(Math.atan2(dz, dx)) : 1), v = Math.min(1, (e - d) / .5 + .36); if (v > .02) this.put(j * this.W + i, v, rgb, tough); } this.dirty = true; }
  trail(x0, z0, x1, z1, r, col, tough, R = Math.random) { const rgb = lin(col).map(v => v * 255), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .35), b = (R() - .5) * 3, nx = -(z1 - z0), nz = x1 - x0, l = Math.hypot(nx, nz) || 1; for (let i = 0; i <= n; i++) { const t = i / n, q = Math.sin(t * Math.PI) * b; this.disc(x0 + (x1 - x0) * t + nx / l * q, z0 + (z1 - z0) * t + nz / l * q, r * (.75 + .35 * Math.sin(t * 9 + b * 5)), rgb, tough); } }
  steps(x, z, a, n, col, tough) { const rgb = lin(col).map(v => v * 255); for (let i = 0; i < n; i++) { const s = i % 2 ? .34 : -.34, px = x + Math.cos(a) * i * .95 - Math.sin(a) * s, pz = z + Math.sin(a) * i * .95 + Math.cos(a) * s; this.disc(px, pz, .2, rgb, tough); this.disc(px + Math.cos(a) * .32, pz + Math.sin(a) * .32, .16, rgb, tough); } }
  // Wipes a circle. Returns the amount removed in square units, and the colour of what was wiped
  wipe(x, z, r, pow, dt, all) {
    const i0 = Math.max(0, Math.floor((x - r + this.w / 2) * RES)), i1 = Math.min(this.W - 1, Math.ceil((x + r + this.w / 2) * RES)), j0 = Math.max(0, Math.floor((z - r + this.h / 2) * RES)), j1 = Math.min(this.H - 1, Math.ceil((z + r + this.h / 2) * RES)), a = this.a, px = this.px; let sum = 0, hit = -1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * this.W + i; if (a[c] <= 0) continue; const dx = (i + .5) / RES - this.w / 2 - x, dz = (j + .5) / RES - this.h / 2 - z, d = dx * dx + dz * dz; if (d > r * r) continue; const f = 1.25 - .6 * Math.sqrt(d) / r, q = Math.min(a[c], all ? 1 : pow * f * dt * 6.5 / this.t[c]); a[c] -= q; if (a[c] < .2) { sum += a[c]; a[c] = 0; } sum += q; px[c * 4 + 3] = a[c] * 255; hit = c; }
    if (sum > 0) { this.left = Math.max(0, this.left - sum); this.dirty = true; } return { m: sum / (RES * RES), c: hit };
  }
  color(c) { const q = c * 4, f = v => Math.round(Math.pow(v / 255, 1 / 2.2) * 255); return `rgb(${f(this.px[q])},${f(this.px[q + 1])},${f(this.px[q + 2])})`; }
  // Blends the colours where two kinds of goo meet
  soften(n = 2) { const W = this.W, p = this.px; while (n-- > 0) { const o = p.slice(); for (let c = W; c < this.n - W; c++) { if (this.a[c] <= 0) continue; for (let k = 0; k < 3; k++) { let s = 0, m = 0; for (const d of [0, 1, -1, W, -W]) if (this.a[c + d] > 0) { s += o[(c + d) * 4 + k]; m++; } p[c * 4 + k] = s / m; } } } this.dirty = true; }
  area() { return this.left / (RES * RES); }
  // Nearest leftover goo, searched on a coarse grid
  near(x, z) { let b = 1e9, o = null; for (let j = 1; j < this.H; j += 2) for (let i = 1; i < this.W; i += 2) if (this.a[j * this.W + i] > .25) { const dx = (i + .5) / RES - this.w / 2, dz = (j + .5) / RES - this.h / 2, d = (dx - x) * (dx - x) + (dz - z) * (dz - z); if (d < b) { b = d; o = [dx, dz]; } } return o; }
  sync(dt) { this.u.uT.value += dt; if (this.dirty && this.tex) { this.tex.needsUpdate = true; this.dirty = false; } }
}
