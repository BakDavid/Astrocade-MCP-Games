// Renderer, sky, islands, particles, health bars, menu pictures and automatic quality.
import { Herd, toyMat, fastMat, LOD, TIME, rng } from './kit.js';
import * as M from './models.js';
import * as W from './world.js';
import { ZONES, LASTZ } from './data.js';
const T = window.THREE, LOW = 5, clampL = l => Math.max(0, Math.min(LOW, l | 0));
// What the browser tells about this device, read once before the renderer starts
let DEV; const device = () => {
  if (DEV) return DEV; let gpu = ''; try { const gl = document.createElement('canvas').getContext('webgl'), x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (e) { /* the renderer reports it */ }
  const n = navigator, mem = n.deviceMemory || 8, cores = n.hardwareConcurrency || 8, touch = n.maxTouchPoints > 0; let h = 7; for (const c of gpu + screen.width + 'x' + screen.height) h = h * 31 + c.charCodeAt(0) | 0;
  const old = /Mali-(4|T)|Adreno \(TM\) [2-4]|PowerVR (SGX|Rogue G)|SwiftShader|llvmpipe|Basic Render/i.test(gpu), weak = /Adreno \(TM\) (5|6[01])|Mali-G[357][12]\b|PowerVR|Intel.*(HD|UHD) Graphics/i.test(gpu);
  return DEV = { h, l: old || mem <= 2 || cores <= 2 ? 4 : weak && (mem <= 3 || cores <= 4) || mem <= 3 ? 3 : weak || cores <= 4 && touch ? 2 : (window.devicePixelRatio || 1) > 1 && touch ? 1 : 0 };
};
export class View {
  constructor(cv, tint, mode, saved) {
    const dv = device(), first = mode ? (mode === 1 ? 0 : 4) : saved && saved.k === dv.h ? saved.l : dv.l;
    this.tint = tint; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: first < 4, alpha: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0, 0);
    const s = this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(58, 720 / 1280, .5, 420); s.fog = new T.Fog('#ffffff', 55, 210); this.skyA = new T.Color(); this.skyB = new T.Color(); this.toA = new T.Color(); this.toB = new T.Color();
    this.sky = new T.Mesh(new T.SphereGeometry(380, 16, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: this.skyA }, b: { value: this.skyB } }, vertexShader: 'varying float y; void main(){ y=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 a,b; void main(){ gl_FragColor=vec4(mix(b,a,smoothstep(.0,.55,y)),1.); \n#include <colorspace_fragment>\n}' })); this.sky.renderOrder = 5; // after everything solid, so covered sky costs nothing
    this.sky.frustumCulled = false; s.add(this.sky);
    this.sun = new T.DirectionalLight('#fff3d6', 2.3); this.sun.castShadow = true; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .05; s.add(this.sun, this.sun.target); this.hemi = new T.HemisphereLight('#eef6ff', '#a89a9a', 1.75); s.add(this.hemi);
    this.mats = [[toyMat(0), toyMat(1)], [fastMat(0), fastMat(1)]]; this.stat = this.mats[0][0]; this.zones = []; this.job = null; this.at = 0; const add = this.addStat = (g, p = s, sh = 1) => { const m = new T.Mesh(g, this.stat); m.receiveShadow = true; m.castShadow = !!sh; p.add(m); return m; };
    this.arches = ZONES.slice(0, LASTZ).map((z, i) => { const m = add(W.arch(ZONES[i + 1].tint)); m.position.z = W.gateZ(i); return m; });
    // The locked gate: a shimmering curtain in the arch
    const wc = document.createElement('canvas'); wc.width = 64; wc.height = 128; const x = wc.getContext('2d'), lg = x.createLinearGradient(0, 0, 0, 128); lg.addColorStop(0, 'rgba(255,255,255,.25)'); lg.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = lg; x.fillRect(0, 0, 64, 128); x.fillStyle = 'rgba(60,20,120,.28)'; for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 32, 128); x.lineTo(i * 32 + 16, 128); x.lineTo(i * 32 + 80, 0); x.lineTo(i * 32 + 64, 0); x.fill(); } const wt = this.wt = new T.CanvasTexture(wc); wt.wrapS = T.RepeatWrapping; wt.repeat.set(2, 1); this.wall = new T.Mesh(new T.PlaneGeometry(8.6, 7.4), new T.MeshBasicMaterial({ map: wt, transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide, color: '#ff8ae2' })); s.add(this.wall);
    const rc = document.createElement('canvas'); rc.width = rc.height = 256; const q = rc.getContext('2d'); q.translate(128, 128); for (let i = 0; i < 14; i++) { const g = q.createRadialGradient(0, 0, 10, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, 128, i * .4488, i * .4488 + .2); q.fill(); } this.rays = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: .8, depthWrite: false, fog: false, blending: T.AdditiveBlending })); this.rays.visible = false; s.add(this.rays);
    this.herd = new Herd(s, 26); this.herd.mat = this.mats[0][1]; this.coins = new Herd(s, 70); this.coins.mat = this.herd.mat; this.manM = new T.InstancedMesh(new T.BufferGeometry(), this.herd.mat, 1); this.manM.frustumCulled = false; this.manM.castShadow = this.manM.receiveShadow = true; this.manA = new T.InstancedBufferAttribute(new Float32Array(4), 4); this.manM.setMatrixAt(0, new T.Matrix4()); s.add(this.manM);
    this.stage = add(W.stage()); this.stage.visible = false;
    // Clouds below and beside the islands
    this.cn = 46; this.cl = new T.InstancedMesh(W.puff(), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#8a8a9a', emissiveIntensity: .5 }), this.cn); this.cl.frustumCulled = false; this.cl.renderOrder = 4; const R = rng(5); this.cd = Array.from({ length: this.cn }, () => [(R() - .5) * 230, -20 - R() * 12, R() * 230, .8 + R() * 1.7, R() * 6]); s.add(this.cl);
    this.N = 420; this.pm = new T.InstancedMesh(new T.IcosahedronGeometry(.62, 0), new T.MeshBasicMaterial({ fog: false }), this.N); this.pm.frustumCulled = false; this.pm.setColorAt(0, new T.Color(1, 1, 1)); s.add(this.pm); this.ps = Array.from({ length: this.N }, () => ({ l: 0 })); this.pi = 0; this.po = new T.Object3D(); this.pc = new T.Color();
    this.blob = new T.InstancedMesh(new T.CircleGeometry(.5, 12).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0d1440', transparent: true, opacity: .28, depthWrite: false }), 60); this.blob.frustumCulled = false; this.blob.visible = false; s.add(this.blob);
    const bar = (c, o) => { const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: c, fog: false, depthTest: false, transparent: true }), 14); m.frustumCulled = false; m.renderOrder = o; m.count = 0; s.add(m); return m; }; this.hb = [bar('#1b1547', 20), bar('#ff4d6a', 21)];
    this.shake = 0; this.tasks = []; this.cache = new Map(); this.level = 0; this.fn = 0; this.portraitScene(); this.quality(clampL(first)); this.setSky(0, 1); this.focus(0, 0, 0, 34);
  }
  // Islands: the one the player stands on is always there, its neighbours are built a few milliseconds per frame
  near(i) {
    this.at = i; const keep = this.level > 3 ? 1 : 2; this.zones.forEach((z, j) => { if (z && Math.abs(j - i) > keep) this.unzone(j); }); if (!this.zones[i]) { if (!this.job || this.job.j !== i) this.job = this.plan(i); this.build(1e9, 1); }
    for (const k of [...this.herd.map.keys()]) if ((k[0] === 'f' || k[0] === 'y') && Math.abs(k.slice(1) - i) > 1) this.herd.drop(k); this.arches.forEach((a, j) => { a.visible = j === i || j === i - 1; }); this.seen();
  }
  seen() { this.zones.forEach((z, j) => { if (!z) return; z.mesh.visible = z.ms.visible = Math.abs(j - this.at) < 2; z.mf.visible = j === this.at; }); }
  unzone(j) { const z = this.zones[j]; if (!z) return; for (const g of [z.mesh, z.mf, z.ms]) { this.scene.remove(g); g.children.forEach(m => m.geometry.dispose()); } this.zones[j] = null; }
  plan(j) { const lite = this.level > 3; return { j, lite, it: W.zoneJob(j, lite) }; }
  // Works on the next missing island for about ms milliseconds. Returns true while there is more to do
  build(ms, one) {
    const end = performance.now() + ms, i = this.at; for (;;) {
      if (this.job && !one && (Math.abs(this.job.j - i) > 1 || this.job.lite !== this.level > 3)) this.job = null;
      if (!this.job) { const j = [i, i + 1, i - 1].find(j => j >= 0 && j <= LASTZ && (!this.zones[j] || this.zones[j].lite !== this.level > 3)); if (j === undefined) return this.warm(i); this.job = this.plan(j); }
      const J = this.job; let q; do q = J.it.next(); while (!q.done && performance.now() < end); if (!q.done) return true;
      const z = q.value, group = (L, ro, rs, cs) => { const g = new T.Group(); for (const geo of L) { const m = this.addStat(geo, g, cs); m.receiveShadow = rs; m.renderOrder = ro; m.matrixAutoUpdate = false; } g.matrixAutoUpdate = false; this.scene.add(g); return g; };
      this.unzone(J.j); z.lite = J.lite; z.mesh = group(z.geo, 2, true, 1); z.mf = group(z.fine, 1, true, 0); z.ms = group(z.far, 3, false, 0); this.zones[J.j] = z; this.job = null; this.seen(); return true;
    }
  }
  // Shaders are prepared while loading, so the first fight and the first roll do not stutter
  warmUp(pics) { this.r.compile(this.scene, this.cam); for (const k of pics) this.tasks.push([k, null]); this.work(1); }
  idle() { if (this.build(8)) return true; this.work(12); return this.tasks.length > 0; }
  // Enemies and flyers of the next island are made before the player gets there, one per frame
  warm(i) { for (const j of [i, i + 1]) if (j <= LASTZ) { if (!this.herd.map.has('f' + j)) { this.foe(j); return true; } if (!this.herd.map.has('y' + j)) { this.herd.mesh('y' + j, () => W.flyer(j)); return true; } } return false; }
  setSky(i, now, ev) { const c = ev ? ev.sky : ZONES[i].sky; this.toA.set(c[0]); this.toB.set(c[1]); if (now) { this.skyA.copy(this.toA); this.skyB.copy(this.toB); } }
  gate(i, tint) { this.wall.visible = i < LASTZ; this.wall.position.set(0, 3.7, W.gateZ(i)); if (tint) this.wall.material.color.set(tint); }
  // Quality levels, best first: pixel ratio, shadow map size, frames between shadow updates, share of particles, cheap shader, roundness of new models
  quality(q) {
    this.level = q; const [pr, map, every, bits, fast, lod] = [[Math.min(1.5, Math.max(1, window.devicePixelRatio || 1)), 2048, 1, 1, 0, 1], [1, 1024, 1, 1, 0, 1], [.8, 1024, 2, .7, 0, 1], [.75, 0, 1, .5, 1, .8], [.62, 0, 1, .35, 1, .6], [.48, 0, 1, .25, 1, .6]][q], sh = this.sun.shadow;
    this.every = every; this.bits = bits; this.pr = pr; LOD.q = lod; this.r.setPixelRatio(pr); this.r.setSize(720, 1280, false); this.sun.castShadow = map > 0; this.r.shadowMap.autoUpdate = false; this.r.shadowMap.needsUpdate = true; if (sh.map && sh.mapSize.x !== map) { sh.map.dispose(); sh.map = null; } if (map) sh.mapSize.set(map, map); if (this.cq !== q > 3) { this.cq = q > 3; this.cl.geometry.dispose(); this.cl.geometry = W.puff(); this.cl.count = this.cq ? 30 : this.cn; }
    if (this.fast !== fast) { this.fast = fast; const [a, b] = this.mats[fast], o = this.stat; this.stat = a; for (const s of [this.scene, this.ps2]) s.traverse(m => { if (m.material === o) m.material = a; }); this.herd.paint(b); this.coins.paint(b); this.manM.material = b; }
  }
  // Picks the level this device runs smoothly. The first visit starts from a guess and may climb; after a drop the level is remembered for this device
  tune(saved, keep) {
    const { h, l } = device(), mine = saved && saved.k === h, day = Math.floor(Date.now() / 864e5);
    this.pc0 = { climb: !mine || day - saved.d > 3, t: 0, f: [], good: 0, was: null, keep: () => keep({ k: h, l: this.level, d: day }) }; this.quality(clampL(mine ? saved.l : l));
  }
  // The player's own choice in the settings: 0 automatic, 1 best looks, 2 fastest
  prefer(m, saved, keep) { this.pc0 = null; if (m) this.quality(m === 1 ? 0 : 4); else this.tune(saved, keep); }
  pace(ms) {
    const p = this.pc0; if (!p || document.hidden || this.calm || ms > 1500 || ms <= 0) return; p.t += ms; if (p.t < 0) return; p.f.push(ms); if (p.t < 1200 || p.f.length < 6) return;
    const m = p.f.sort((a, b) => a - b)[p.f.length >> 1]; p.f = []; p.t = 0; const go = l => { p.was = { l: this.level, m }; this.quality(l); p.t = -500; p.good = 0; };
    if (p.capped) return; if (p.was && this.level > p.was.l && m > 30 && m < 36 && Math.abs(p.was.m - m) < 3) { p.capped = 1; this.quality(p.was.l); p.t = -500; p.keep(); return; }
    if (m > 24 && this.level < LOW) { p.climb = false; go(clampL(this.level + (m > 85 ? 3 : m > 45 ? 2 : 1))); p.keep(); return; }
    p.was = null; if (m < 17.5) p.good++; else p.good = 0; if (p.climb && p.good >= 5 && this.level > 0) go(this.level - 1); else if (p.good === 5) p.keep();
  }
  // Aims the shadows in whole shadow pixels, so edges stay still while the camera follows the player
  focus(x, y, z, s) {
    const c = this.sun.shadow.camera, u = s * 2 / (this.sun.shadow.mapSize.x || 1024), F = this.sf || (this.sf = (() => { const d = new T.Vector3(40, 90, 48).normalize(), r = new T.Vector3(0, 1, 0).cross(d).normalize(); return [r, d.clone().cross(r)]; })()), p = this.sp || (this.sp = new T.Vector3());
    p.set(x, y, z); for (const a of F) { const k = p.dot(a); p.addScaledVector(a, Math.round(k / u) * u - k); } this.sun.position.set(p.x + 40, p.y + 90, p.z + 48); this.sun.target.position.copy(p); if (this.fs !== s) { this.fs = s; c.left = c.bottom = -s; c.right = c.top = s; c.near = 5; c.far = 240; c.updateProjectionMatrix(); }
  }
  dress(fit) { this.manM.geometry.dispose(); this.manM.geometry = M.hero(fit, this.tint); this.manM.geometry.setAttribute('iA', this.manA); }
  man(x, y, z, yaw, ph, amp, sq = 1) { const o = this.po, w = 1 / Math.sqrt(sq); o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.set(w, sq, w); o.updateMatrix(); this.manM.setMatrixAt(0, o.matrix); this.manM.instanceMatrix.needsUpdate = true; this.manA.setXYZW(0, ph, amp, 0, 0); this.manA.needsUpdate = true; }
  slime(id) { return this.herd.mesh('s' + id, () => M.slime(id)); } foe(z) { return this.herd.mesh('f' + z, () => M.foe(z)); } prop(k) { return (k === 'coin' || k === 'goop' ? this.coins : this.herd).mesh(k, () => k === 'coin' ? M.coin() : k === 'goop' ? M.goopDrop() : k === 'chest' ? M.chest(0) : k === 'lid' ? M.chest(1) : k === 'crown' ? M.bossCrown() : M.clover()); }
  // Small flyers circle over the island, balloons drift by far outside
  life(i, pz) {
    // Fences, flowers and stones of the next island appear when the player gets close; strong devices always show them
    this.zones.forEach((z, j) => { if (z) z.mf.visible = j === i || Math.abs(j - i) < 2 && (this.level < 1 || Math.abs(pz - W.zc(j)) < (this.level > 3 ? 54 : 72)); });
    const t = TIME.value, Z = W.zc(i), fl = this.herd.mesh('y' + i, () => W.flyer(i)), n = this.level > 2 ? 4 : 8; for (let j = 0; j < n; j++) { const d = j % 2 ? 1 : -1, w = (.16 + (j % 3) * .05) * d, a = t * w + j * 2.4, R = 9 + (j * 7 % 5) * 5, x = Math.sin(a) * R + Math.sin(t * .31 + j) * 3, z = Math.cos(a) * R * 1.1 + Math.sin(j * 9) * 8; this.herd.add(fl, x, 3 + (j % 4) * .9 + Math.sin(t * 1.3 + j * 2) * .6, Z + z, 1.15, a + d * Math.PI / 2, 0, 0, 0, 0, 1 + Math.sin(t * 11 + j * 2) * .42); }
    for (let j = 0; j < 3; j++) { const s = j % 2 ? 1 : -1, b = this.herd.mesh('b' + j, () => W.airship(j)); this.herd.add(b, s * (62 + j * 13) + Math.sin(t * .05 + j) * 8, 2 + j * 4 + Math.sin(t * .4 + j * 2) * 1.6, Z + 40 - ((t * 1.1 + j * 47) % 130), 1.1, t * .06 + j, 0, 0, 0, 0, 1); }
  }
  top(i) { const g = this.foe(i).geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.max.y; }
  // Models that have not been used for a while are released
  trim(keep) { if (this.herd.map.size < 30) return; for (const [k, h] of this.herd.map) if (k[0] === 's' && !keep.has(+k.slice(1))) this.herd.drop(k); }
  bars(list) { const [a, b] = this.hb, o = this.po, rt = this.rt || (this.rt = new T.Vector3()); rt.setFromMatrixColumn(this.cam.matrixWorld, 0); let n = 0; for (const f of list) { if (n >= 14) break; const w = f.w, h = f.boss ? .34 : .22, r = Math.max(0, f.r); o.quaternion.copy(this.cam.quaternion); o.position.set(f.x, f.y, f.z); o.scale.set(w + .14, h + .14, 1); o.updateMatrix(); a.setMatrixAt(n, o.matrix); o.position.addScaledVector(rt, -w * (1 - r) / 2); o.scale.set(Math.max(.001, w * r), h, 1); o.updateMatrix(); b.setMatrixAt(n++, o.matrix); } for (const m of this.hb) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } o.quaternion.set(0, 0, 0, 1); }
  bit(x, y, z, vx, vy, vz, c, l, s, g = 14) { const p = this.ps[this.pi = (this.pi + 1) % this.N]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = p.t = l; p.s = s; p.g = g; p.a = Math.random() * 6; p.w = 6 * (Math.random() - .5); this.pc.set(c); this.pm.setColorAt(this.pi, this.pc); this.pcD = true; }
  burst(x, y, z, n, cs, v, s, l = 1, g = 14) { n = Math.ceil(n * this.bits); const R = () => Math.random() * 2 - 1; for (let i = 0; i < n; i++) this.bit(x, y, z, R() * v, Math.random() * v * 1.2, R() * v, cs[i % cs.length], l * (.6 + Math.random() * .6), s * (.5 + Math.random()), g); }
  parts(dt) { let any = 0; for (const p of this.ps) if (p.l > 0) { any = 1; break; } this.pm.visible = !!any; if (!any) return; const o = this.po; for (let i = 0; i < this.N; i++) { const p = this.ps[i]; if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; const s = p.s * Math.min(1, p.l / p.t * 2.2); o.position.set(p.x, p.y, p.z); o.rotation.set(p.a, p.a * 1.3, 0); o.scale.setScalar(Math.max(.0001, s)); } else o.scale.setScalar(.0001); o.updateMatrix(); this.pm.setMatrixAt(i, o.matrix); } this.pm.instanceMatrix.needsUpdate = true; if (this.pcD) { this.pm.instanceColor.needsUpdate = true; this.pcD = false; } }
  portraitScene() { const s = this.ps2 = new T.Scene(), l = new T.DirectionalLight('#fff3d6', 2.5); l.position.set(-3, 6, 7); s.add(l, new T.HemisphereLight('#eaf5ff', '#a99fb5', 1.9)); this.pcam = new T.PerspectiveCamera(26, 1, .1, 80); this.ph = new Herd(s, 1); this.live = null; this.giftG = new T.Group(); this.giftB = new T.Mesh(new T.BufferGeometry(), this.stat); this.giftL = new T.Mesh(new T.BufferGeometry(), this.stat); this.giftG.add(this.giftB, this.giftL); this.giftG.visible = false; s.add(this.giftG); }
  gift(c, gold, state) { c.width = c.height = 440; this.live = { c, gift: 1, state, yaw: .5, pop: 0, t: 0, open: -1 }; for (const [m, l] of [[this.giftB, 0], [this.giftL, 1]]) { m.geometry.dispose(); m.geometry = M.giftBox(l, gold); } }
  poseGift(L, dt) {
    const G = this.giftG, l = this.giftL; L.t += dt; if (L.open >= 0) L.open += dt; const o = L.open, sh = o >= 0 && o < .75 ? o / .75 : 0, u = Math.max(0, o - .75), hop = L.state ? 0 : Math.max(0, Math.sin(L.t * 3.4)) * (o < 0 ? 1 : 0), sq = 1 + hop * .06 - (sh ? Math.sin(sh * 3.14) * .16 : 0) + (u ? Math.sin(Math.min(1, u * 3) * 3.14) * .22 : 0), p = L.pop - 1, back = 1 + 2.7 * p * p * p + 1.7 * p * p;
    G.position.set(sh ? Math.sin(o * 62) * .13 * sh : 0, hop * .42, 0); G.rotation.set(0, L.yaw + Math.sin(L.t * .9) * .22, sh ? Math.sin(o * 48) * .1 * sh : hop * Math.sin(L.t * 1.7) * .05); const k = Math.max(.01, back) * (L.state ? .86 : 1); G.scale.set(k / Math.sqrt(sq), k * sq, k / Math.sqrt(sq)); l.visible = u < 1.1; l.position.set(u * 5.2, 2.2 + hop * .1 + u * 9 - u * u * 6.5, -u * 2.5); l.rotation.set(-u * 5, u * 3, -u * 6);
  }
  // A turning 3D figure in a menu: an outfit ('h:frog') or a slime ('s:12:1')
  show(c, k) { if (!c) { this.live = null; for (const q of [...this.ph.map.keys()]) if (q[0] === '+') this.ph.drop(q); return; } c.width = c.height = 440; const o = this.live; if (o && o.k === k) { o.c = c; return; } this.live = { c, k, yaw: .4, hold: k[0] === 'h' ? 1.2 : 0, pop: 0 }; }
  make(k, hi) { const [t, id, f] = k.split(':'), q = LOD.q; if (hi) LOD.q = 1; const h = this.ph.mesh((hi ? '+' : '') + t + ':' + id, () => t === 's' ? M.slime(+id) : t === 'f' ? M.foe(+id) : M.hero(id, this.tint)); LOD.q = q; return [h, +f || 0]; }
  snap(n, c, x, y, size) { const r = this.r; r.setScissorTest(true); r.setViewport(0, 0, n, n); r.setScissor(0, 0, n, n); r.clear(); r.render(this.ps2, this.pcam); const p = Math.floor(n * this.pr), g = c.getContext('2d'); g.clearRect(x, y, size, size); g.drawImage(r.domElement, 0, r.domElement.height - p, p, p, x, y, size, size); r.setScissorTest(false); r.setViewport(0, 0, 720, 1280); }
  drawLive(dt) {
    const L = this.live, n = 440; if (!L) return; L.pop = Math.min(1, L.pop + dt * 3.4); L.hold = Math.max(0, (L.hold || 0) - dt); if (!L.hold) L.yaw += dt * (L.k && L.k[0] === 'h' ? .55 : .8); this.ph.begin();
    if (L.gift) { this.poseGift(L, dt); this.pcam.position.set(0, 7.2, 15); this.pcam.lookAt(0, 1.7, 0); } else { const [h, f] = this.make(L.k, 1), b = h.geometry.boundingSphere, jelly = L.k[0] === 's', sq = jelly ? 1 + Math.sin(L.pop * Math.PI) * .16 + Math.sin(TIME.value * 3) * .02 : 1, d = b.radius * (jelly ? 1 : 1.1) / Math.sin(.21); this.ph.add(h, 0, -b.center.y, 0, 1, L.yaw + (1 - L.pop) * (1 - L.pop) * (jelly ? 5 : 1.2), TIME.value * 5, 0, f, jelly ? -1 : 0, sq); const up = jelly ? 0 : b.radius * .13; this.pcam.position.set(0, d * .16 + up, d * .98); this.pcam.lookAt(0, up, 0); } this.ph.end(); this.giftG.visible = !!L.gift; this.snap(n, L.c, 0, 0, n); this.giftG.visible = false; this.ph.begin(); this.ph.end();
  }
  // Menu and reel pictures come from the game's own models: s:species:finish, f:zone, h:outfit
  paint(root) { root.querySelectorAll('canvas[data-p]').forEach(c => this.pic(c, c.dataset.p)); }
  pic(c, k) { if (c.done === k) return; c.done = k; if (c.width !== 180) c.width = c.height = 180; else c.getContext('2d').clearRect(0, 0, 180, 180); const hit = this.cache.get(k); if (hit) c.getContext('2d').drawImage(hit, 0, 0); else this.tasks.push([k, c]); }
  // Several pictures are drawn side by side and copied together, because every copy from the renderer is slow on weak phones
  work(ms = 8) {
    if (!this.tasks.length) return; const cols = Math.max(1, Math.floor(720 * this.pr / 150)), px = Math.min(180, Math.floor(720 * this.pr / cols)), max = Math.min(12, cols * Math.floor(1280 * this.pr / px)), end = performance.now() + ms, todo = []; let clean = 0;
    while (this.tasks.length && todo.length < max && (!todo.length || performance.now() < end)) { const [k, c] = this.tasks.shift(); if (c && (c.done !== k || !c.isConnected)) continue; const hit = this.cache.get(k); if (hit) { if (c) c.getContext('2d').drawImage(hit, 0, 0); continue; } const same = todo.find(q => q.k === k); if (same) { same.to.push(c); continue; } if (!clean) { clean = 1; this.r.setScissorTest(false); this.r.clear(); } const i = todo.length; this.tile(k, (i % cols) * px, Math.floor(i / cols) * px, px); todo.push({ k, to: [c], x: (i % cols) * px, y: Math.floor(i / cols) * px }); }
    const el = this.r.domElement; for (const q of todo) { const o = document.createElement('canvas'); o.width = o.height = 180; o.getContext('2d').drawImage(el, q.x, el.height - q.y - px, px, px, 0, 0, 180, 180); if (this.cache.size > 260) this.cache.delete(this.cache.keys().next().value); this.cache.set(q.k, o); for (const c of q.to) if (c && c.done === q.k) c.getContext('2d').drawImage(o, 0, 0); }
    if (todo.length) { this.r.setScissorTest(false); this.r.setViewport(0, 0, 720, 1280); } const h = this.ph; if (h.map.size > 12) for (const k of [...h.map.keys()]) if (k[0] !== '+') h.drop(k);
  }
  tile(k, x, y, px) { const r = this.r, h = this.ph, u = 1 / this.pr; h.begin(); const [m, f] = this.make(k), b = m.geometry.boundingSphere, d = b.radius * (k[0] === 's' ? .93 : 1) / Math.sin(.21); h.add(m, 0, -b.center.y, 0, 1, .32, 0, 0, f); h.end(); this.pcam.position.set(0, d * .22, d * .98); this.pcam.lookAt(0, 0, 0); r.setScissorTest(true); r.setViewport(x * u, y * u, px * u, px * u); r.setScissor(x * u, y * u, px * u, px * u); r.render(this.ps2, this.pcam); }
  project(x, y, z) { const v = this.pv || (this.pv = new T.Vector3()); v.set(x, y, z).project(this.cam); return [(v.x + 1) * 360, (1 - v.y) * 640, v.z]; }
  blobs() { const B = this.blob, on = this.level > 2; B.visible = on; if (!on) return; let n = 0; const o = this.po; o.rotation.set(0, 0, 0); this.herd.map.forEach((h, k) => { if (k[0] !== 's' && k[0] !== 'f') return; const e = h.instanceMatrix.array; for (let i = 0; i < h.count && n < 59; i++) { const j = i * 16; o.position.set(e[j + 12], e[j + 13] > 40 ? 69.6 : .05, e[j + 14]); o.scale.setScalar(Math.hypot(e[j], e[j + 1], e[j + 2]) * 2.3); o.updateMatrix(); B.setMatrixAt(n++, o.matrix); } }); const e = this.manM.instanceMatrix.array; o.position.set(e[12], .05, e[14]); o.scale.setScalar(1.3); o.updateMatrix(); B.setMatrixAt(n++, o.matrix); B.count = n; B.instanceMatrix.needsUpdate = true; }
  draw(dt) {
    TIME.value += dt; this.build(this.level > 2 ? 3 : 4);
    // Behind an open menu a weak phone draws every second frame only
    if (this.calm && this.level > 2 && !this.tasks.length && (this.half = !this.half)) { this.owed = dt; return; } if (this.owed) { dt += this.owed; this.owed = 0; }
    const t = TIME.value, c = this.cam, o = this.po; this.work(this.level > 2 ? 12 : 6); this.drawLive(dt); this.parts(dt); const k = Math.min(1, dt * 1.6); this.skyA.lerp(this.toA, k); this.skyB.lerp(this.toB, k); this.scene.fog.color.copy(this.skyB); this.cl.material.color.copy(this.skyB).lerp(this.pc.set('#ffffff'), .45); this.cl.material.emissive.copy(this.skyB); this.cl.material.emissiveIntensity = .35; this.wt.offset.x = t * .12; this.wall.material.opacity = .55 + Math.sin(t * 2.4) * .1;
    o.rotation.set(0, 0, 0); for (let i = 0; i < this.cl.count; i++) { const d = this.cd[i], z = c.position.z + 30 - ((d[2] + c.position.z) % 230 + 230) % 230; o.position.set(d[0] + Math.sin(t * .05 + d[4]) * 8, d[1], z); o.scale.setScalar(d[3]); o.updateMatrix(); this.cl.setMatrixAt(i, o.matrix); } this.cl.instanceMatrix.needsUpdate = true;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.4); const s = this.shake * this.shake * .8; c.position.x += (Math.random() - .5) * s; c.position.y += (Math.random() - .5) * s; } this.sky.position.copy(c.position); this.blobs(); if (this.sun.castShadow && ++this.fn % this.every === 0) this.r.shadowMap.needsUpdate = true; this.r.render(this.scene, c);
  }
  dispose() { this.r.dispose(); }
}
