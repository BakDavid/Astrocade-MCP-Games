// Three.js presentation: instanced crowds, bridges, water, gates, statues and all hit feedback.
import { WORLDS, WEAPONS, ENEMIES, HEROES, LANE, UNIFORMS } from './data.js';
import { soldier, enemy, giant, supply, weaponModel, prop, gateFrame, plinth, VARIANTS } from './models.js';
import { Sculpt, simplify, bake } from './sculpt.js';
import { BossRig, BOSS_GLOW, bossPrep, bossShot } from './boss.js';
import { ICONS } from './ui.js';
import { STATUE_Z, EDGE, FAR } from './sim.js';
const T = window.THREE;
// Vertex part shared by the visible material and the shadow pass: walk cycle, torso twist, strikes.
const HEAD = st => `#include <common>
      attribute vec2 aLimb; attribute float aTeam; ${st ? 'uniform vec4 uA;' : 'attribute vec4 iA;'}`;
const MOVE = st => `#include <begin_vertex>
      ${st ? 'vec4 iA = uA;' : ''}
      float sw = 0.; if (aLimb.x > .5) { float s = aLimb.x < 2.5 ? (aLimb.x < 1.5 ? 1. : -1.) : (aLimb.x < 3.5 ? -.4 : .4);
        sw = sin(iA.x) * s * .72; if (aLimb.x > 2.5) sw -= max(iA.w, 0.) * 2.1;
        float c = cos(sw), n = sin(sw); vec2 q = vec2(transformed.y - aLimb.y, transformed.z); transformed.y = aLimb.y + q.x * c - q.y * n; transformed.z = q.x * n + q.y * c; }
      float up = smoothstep(.35, .8, position.y), tw = sin(iA.x) * .13 * up; transformed.xz = mat2(cos(tw), sin(tw), -sin(tw), cos(tw)) * transformed.xz;
      transformed.x += cos(iA.x) * .035 * up; transformed.y += abs(cos(iA.x)) * .055;`;
const STATUE_ICON = { weapon: 'gun', rate: 'rate', dmg: 'dmg', crit: 'crit', men: 'men', charge: 'skill', dome: 'armor', nuke: 'boom', freeze: 'frost' };
const i2c = n => [0xffd23f, 0xffffff, 0xff9a3a][n % 3];
const DUMMY = new T.Object3D(), COL = new T.Color(), GATE = { add: 0x1f86f2, mul: 0xffa51f, charge: 0xe23b4e, rate: 0x8a4df0, dmg: 0xf0562e, coin: 0xf2b41d, weapon: 0x17b890 };

// Shared shader patch. iA = limb phase, flash, state (0..1 frozen, 2 dead), pose (attack raise, negative = phased out).
function patch(mat, uni, statue) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', HEAD(statue) + '\n varying vec4 vA; varying float vTeam; varying float vH;').replace('#include <begin_vertex>', MOVE(statue) + '\n vA = iA; vTeam = aTeam; vH = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vA; varying float vTeam; varying float vH; uniform vec3 uTeam; uniform vec3 uSkin; ${statue ? 'uniform float uReveal;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vTeam > 1.5 && vTeam < 2.5) diffuseColor.rgb *= uSkin; else if (vTeam > .5 && vTeam < 1.5) diffuseColor.rgb *= uTeam;
      ${statue ? 'float bz = step(uReveal, vH); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.23,.115) * (.75 + .5 * dot(diffuseColor.rgb, vec3(.33))), bz);'
        : `if (vA.w < -.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1.) discard;
      if (vA.z > 1.5) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.33))), vec3(.62,.6,.66), .55); else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.45,.85,1.), vA.z * .75);`}`)
      .replace('#include <opaque_fragment>', `float rim = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.6);
      outgoingLight += rim * (.1 + .4 * clamp(normalize(vNormal).y, 0., 1.)) * (diffuseColor.rgb * .8 + .25);
      if (vTeam > 2.5${statue ? ' && bz < .5' : ''}) outgoingLight = diffuseColor.rgb * 1.25 + .06; outgoingLight = mix(outgoingLight, vec3(1.), clamp(vA.y, 0., 1.) * .75);
      ${statue ? 'outgoingLight += vec3(1.,.75,.25) * smoothstep(.07, 0., abs(vH - uReveal)) * step(.03, uReveal) * 1.5;' : ''}
      #include <opaque_fragment>`);
  };
  return mat;
}

const DEPTH = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); DEPTH.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', HEAD(false)).replace('#include <begin_vertex>', MOVE(false)); };

class Crowd {
  constructor(scene, geo, cap, uni, cast) {
    this.cap = cap; this.n = 0; this.a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.a.setUsage(T.DynamicDrawUsage);
    this.mesh = new T.InstancedMesh(geo, patch(new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x3a3a3a }), uni), cap); this.mesh.customDepthMaterial = DEPTH; this.mesh.castShadow = cast !== false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.mesh.frustumCulled = false; this.setGeo(geo); scene.add(this.mesh);
  }
  setGeo(g) { if (this.geo === g) return; this.geo = g; this.mesh.geometry = g; g.setAttribute('iA', this.a); }
  begin() { this.n = 0; }
  put(x, y, z, s, ry, phase, flash, state, pose, rx = 0) {
    if (this.n >= this.cap) return; const i = this.n++, m = this.mesh.instanceMatrix.array, k = i * 16;
    if (rx) { DUMMY.position.set(x, y, z); DUMMY.rotation.set(rx, ry, rx * .4); DUMMY.scale.setScalar(s); DUMMY.updateMatrix(); m.set(DUMMY.matrix.elements, k); }
    else { const c = Math.cos(ry) * s, n = Math.sin(ry) * s; m[k] = c; m[k + 1] = 0; m[k + 2] = -n; m[k + 3] = 0; m[k + 4] = 0; m[k + 5] = s; m[k + 6] = 0; m[k + 7] = 0; m[k + 8] = n; m[k + 9] = 0; m[k + 10] = c; m[k + 11] = 0; m[k + 12] = x; m[k + 13] = y; m[k + 14] = z; m[k + 15] = 1; }
    const a = this.a.array; a[i * 4] = phase; a[i * 4 + 1] = flash; a[i * 4 + 2] = state; a[i * 4 + 3] = pose;
  }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true; } }
}

class Quads { // colored instanced meshes for bullets, debris, puffs and shadows
  constructor(scene, geo, mat, cap) { this.cap = cap; this.n = 0; this.mesh = new T.InstancedMesh(geo, mat, cap); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.mesh.setColorAt(0, COL.set(0xffffff)); this.mesh.instanceColor.setUsage(T.DynamicDrawUsage); scene.add(this.mesh); }
  begin() { this.n = 0; }
  put(color, bright = 1) { if (this.n >= this.cap) return; DUMMY.updateMatrix(); this.mesh.setMatrixAt(this.n, DUMMY.matrix); COL.set(color); if (bright !== 1) COL.multiplyScalar(bright); this.mesh.setColorAt(this.n++, COL); }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; } }
}

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const FONT = '', FACE = 'px "Lilita One","Arial Black","Roboto","Segoe UI",Arial,sans-serif';
export function outlined(g, text, x, y, size, fill = '#fff', stroke = '#13233f', lw = .2) { g.font = FONT + size + FACE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * lw; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); }
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + 'K' : String(Math.ceil(n));

function thiefSack() { const b = new Sculpt(1); b.part({ c: 0xffc93a, k: .06, h: .05 }).ball([0, .72, -.3], [.3, .33, .26]).limb([0, 1, -.26], [0, 1.16, -.2], .1, .14); b.part({ c: 0xb9692d, h: .035 }).ring([0, 1.04, -.24], .11, .03); for (let i = 0; i < 6; i++) b.cyl(.09, .09, .03, { c: 0xffe88a, at: [Math.sin(i * 2.1) * .13, 1.2 + (i % 2) * .05, -.2 + Math.cos(i * 2.1) * .1], rot: [i, 0, i * .6], team: 3 }); return b.done(); }

// Graphics steps, best first. cap = render width in units of 720, sh = real shadows, near / far = where crowds switch to simpler
// bodies, fx = share of particles, geo = detail of newly sculpted models (2 full, 1 medium, 0 light).
const STEPS = [{ cap: 1.5, sh: 1, near: -19, far: -33, fx: 1, geo: 2 }, { cap: 1.2, sh: 1, near: -17, far: -31, fx: .8, geo: 1 }, { cap: 1, sh: 0, near: -14, far: -28, fx: .65, geo: 1 },
  { cap: .85, sh: 0, near: -10, far: -23, fx: .5, geo: 0 }, { cap: .7, sh: 0, near: -8, far: -20, fx: .4, geo: 0 }, { cap: .58, sh: 0, near: -6, far: -17, fx: .3, geo: 0 }];
function firstStep(gl) { // a guess from the device; bench() and pace() correct it
  const f = /#q(\d)/.exec(location.hash); if (f) return Math.min(5, +f[1]);
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), mob = ios || /Android|Mobile/.test(ua), mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  let gpu = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { /* hidden by the browser */ }
  if (/SwiftShader|llvmpipe|Basic Render|Mali-(4|T)|Adreno[^\d]*[2345]\d\d|PowerVR|VideoCore/i.test(gpu) || mem <= 2 || (mob && !ios && (mem <= 3 || cores <= 4))) return 3;
  return mob ? (ios || mem < 8 ? 1 : 0) : mem <= 4 && cores <= 4 ? 1 : 0;
}

export class View {
  constructor(canvas, overlay) {
    this.canvas = canvas; this.overlay = overlay; this.g = overlay.getContext('2d');
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(48, 9 / 16, .5, 140);
    this.time = 0; this.shake = 0; this.step = firstStep(this.r.getContext()); this.geo = STEPS[this.step].geo; this.fx = 1; this.pt = this.pn = 0; this.settle = 1; this.mode = 'menu'; this.camK = 1;
    this.teamU = { uTeam: { value: new T.Color(0x2f8df5) }, uSkin: { value: new T.Color(0xf3bd92) } };
    this.foeU = { uTeam: { value: new T.Color(0xe2342f) }, uSkin: { value: new T.Color(0xf2b48c) } };
    this.bossU = { uTeam: this.foeU.uTeam, uSkin: { value: new T.Color(0xd98d78) } };
    this.hemi = new T.HemisphereLight(0xffffff, 0x8899bb, 1.75); this.sun = new T.DirectionalLight(0xfff3dc, 2.1); this.sun.position.set(-8, 16, 2); this.scene.add(this.hemi, this.sun, this.sun.target);
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.sun.castShadow = true; this.sun.target.position.set(0, 0, -9); const sc = this.sun.shadow; sc.mapSize.set(1024, 1024); Object.assign(sc.camera, { left: -11, right: 11, top: 13, bottom: -13, near: 1, far: 45 }); sc.bias = -.002; sc.radius = 2;
    this.world = -1; this.layout = ''; this.stage = new T.Group(); this.scene.add(this.stage);
    this.buildPools(); this.buildWater(); this.apply();
    this.parts = []; this.puffs = []; this.bodies = []; this.arcs = []; this.rings = []; this.texts = []; this.planes = []; this.recoil = 0; this.joiners = []; this.beams = [];
  }
  apply() { const q = STEPS[this.step]; this.near = q.near; this.far = q.far; this.fx = q.fx; if (!!q.sh !== this.r.shadowMap.enabled) this.r.shadowMap.enabled = this.sun.castShadow = !!q.sh; this.resize(); }
  // New models are only sculpted between fights, so a change of detail never stalls a battle.
  regeo() { const g = STEPS[this.step].geo; if (g === this.geo) return; this.geo = g; this.stageKey = ''; this.world = -1; for (const k in this.crowds) { const c = this.crowds[k]; this.scene.remove(c.mesh); c.mesh.dispose(); c.geo.dispose(); c.mesh.material.dispose(); } this.crowds = {}; this.sgeo = {}; this.fgeo = {}; this.hgeo = {}; }
  // Time a few menu frames behind the loading screen and start lower on weak graphics chips.
  bench(meta) {
    if (/#q\d/.test(location.hash)) return; const gl = this.r.getContext(), px = new Uint8Array(4), run = () => { const a = performance.now(); this.render(.016, null, meta); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
    run(); let t = Math.min(run(), run(), run()); const s = this.step; if (t > 60) this.step = Math.max(s, 5); else if (t > 34) this.step = Math.max(s, 4); else if (t > 20) this.step = Math.max(s, 3); else if (t > 12) this.step = Math.max(s, 2);
    this.benchMs = t; if (this.step !== s) this.apply();
  }
  // Watch the real frame rate and step down when it drops. A screen locked to 30 fps gains nothing from that, so it gets its detail back.
  pace(dt) {
    if (this.settle > 0) { this.settle -= dt; this.pt = this.pn = 0; return; } this.pt += dt; this.pn++; if (this.pt < 1.2) return;
    const a = this.pt / this.pn; this.pt = this.pn = 0; if (this.locked) return;
    if (this.was) { if (a > this.was.a * .93 && a < .0355) { if (++this.was.n > 1) { this.step = this.was.s; this.locked = true; this.apply(); return; } } else this.was = null; }
    if (a > .0245 && this.step < STEPS.length - 1) { if (!this.was) this.was = { a, s: this.step, n: 0 }; this.step++; this.settle = .5; this.apply(); }
  }
  buildPools() {
    const s = this.scene; this.sgeo = {}; this.fgeo = {}; this.hgeo = {};
    this.squad = new Crowd(s, this.soldierGeo('rifle'), 72, this.teamU);
    this.hero = new Crowd(s, this.heroGeo(0, 'rifle'), 2, this.teamU);
    this.crowds = {}; this.rig = new BossRig(s); this.dying = null; this.white = 0; this.beat = () => {}; this.guard = new T.Mesh(new T.SphereGeometry(1, 24, 14), new T.MeshBasicMaterial({ color: 0x7fc8ff, transparent: true, opacity: .3, depthWrite: false })); s.add(this.guard);
    const soft = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.45, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const flat = new T.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
    this.shadow = new Quads(s, flat, new T.MeshBasicMaterial({ map: soft, color: 0x000000, transparent: true, opacity: .34, depthWrite: false }), 760); this.shadow.mesh.renderOrder = 1;
    this.shots = new Quads(s, new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ fog: false }), 420);
    this.glow = new Quads(s, flat, new T.MeshBasicMaterial({ map: soft, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), 420);
    this.debris = new Quads(s, new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial(), 460);
    this.puff = new Quads(s, new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: .85 }), 170);
    this.flash = new Quads(s, new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), 200);
    const ring = new T.RingGeometry(.82, 1, 40); ring.rotateX(-Math.PI / 2);
    this.ringPool = Array.from({ length: 10 }, () => { const m = new T.Mesh(ring, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 3; s.add(m); return m; });
    const mark = canvasTex(128, 128, g => { g.fillStyle = 'rgba(255,40,30,.35)'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); outlined(g, '!', 64, 68, 70, '#fff', '#c2161c'); });
    this.marks = Array.from({ length: 6 }, () => { const m = new T.Mesh(flat, new T.MeshBasicMaterial({ map: mark, transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 2; s.add(m); const f = new T.Mesh(new T.CircleGeometry(.47, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff2a1f, transparent: true, opacity: .5, depthWrite: false })); f.renderOrder = 2; f.position.y = .01; m.add(f); m.fill = f; return m; });
    this.dome = new T.Mesh(new T.SphereGeometry(1, 24, 12, 0, 6.3, 0, 1.6), new T.MeshBasicMaterial({ color: 0x2f9dff, transparent: true, opacity: .28, depthWrite: false })); s.add(this.dome);
    this.hole = new T.Group(); const hc = new T.Mesh(new T.SphereGeometry(.9, 20, 14), new T.MeshBasicMaterial({ color: 0x12061f })); const hr = new T.Mesh(new T.TorusGeometry(1.4, .16, 8, 36), new T.MeshBasicMaterial({ color: 0xe05aff })); hr.rotation.x = 1.2; const h2 = hr.clone(); h2.scale.setScalar(1.35); h2.material = new T.MeshBasicMaterial({ color: 0x54e6ff }); this.hole.add(hc, hr, h2); s.add(this.hole); this.holes = [this.hole, this.hole.clone(), this.hole.clone()]; s.add(this.holes[1], this.holes[2]);
    // gates
    const plate = new T.PlaneGeometry(2.28, .98), fr = simplify(gateFrame(), this.geo ? .05 : .09), frM = new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x444444 });
    const glass = canvasTex(128, 64, g => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#fff'); q.addColorStop(.5, '#d4d4d4'); q.addColorStop(.52, '#b4b4b4'); q.addColorStop(1, '#ededed'); g.fillStyle = q; g.fillRect(0, 0, 128, 64); g.globalAlpha = .35; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(18, 0); g.lineTo(46, 0); g.lineTo(18, 64); g.lineTo(-10, 64); g.fill(); g.globalAlpha = .7; g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 64); });
    this.gateMat = {}; for (const k in GATE) this.gateMat[k] = new T.MeshBasicMaterial({ color: GATE[k], map: glass, transparent: true, opacity: .9, side: T.DoubleSide, forceSinglePass: true }); this.gateMat.good = this.gateMat.add; 
    this.gatePool = Array.from({ length: 46 }, () => { const g = new T.Group(), a = new T.Mesh(plate, this.gateMat.add), f = new T.Object3D(), l = new T.Mesh(new T.PlaneGeometry(2.1, 1.05), new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); a.position.y = .8; l.position.set(0, .82, .07); a.renderOrder = 1; l.renderOrder = 2; g.fr = f; g.add(a, f, l); g.visible = false; g.plate = a; g.label = l; s.add(g); return g; });
    this.frames = new T.InstancedMesh(fr, frM, 46); this.frames.frustumCulled = false; this.frames.instanceMatrix.setUsage(T.DynamicDrawUsage); s.add(this.frames);
    this.labels = new Map(); this.gad = {}; for (const [k, n] of [['drone', 5], ['saw', 5], ['mine', 8]]) { this.gad[k] = new Crowd(s, supply(k), n, this.teamU, true); }
    this.sack = new Crowd(s, thiefSack(), 2, this.foeU, false);
    // statues
    this.stMat = [0, 1].map(() => { const u = { ...this.teamU, uReveal: { value: 0 }, uA: { value: new T.Vector4() } }, m = patch(new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x6b5138 }), u, true); m.u = u; return m; });
    this.stMesh = this.stMat.map(m => { const q = new T.Mesh(this.soldierGeo('rifle'), m); q.frustumCulled = false; q.castShadow = true; s.add(q); return q; });
    this.plinth = new T.Mesh(simplify(plinth(), .2), new T.MeshPhongMaterial({ vertexColors: true, shininess: 20 })); this.plinth.receiveShadow = true; s.add(this.plinth);
    const c = document.createElement('canvas'); c.width = 320; c.height = 160; this.hpC = c.getContext('2d'); this.hpT = new T.CanvasTexture(c); this.hpT.colorSpace = T.SRGBColorSpace; this.hpM = new T.Mesh(new T.PlaneGeometry(2.9, 1.45), new T.MeshBasicMaterial({ map: this.hpT, transparent: true, depthWrite: false, depthTest: false, fog: false })); this.hpM.renderOrder = 5; s.add(this.hpM);
  }
  // Crowds are sculpted the first time a level needs them. d 0 near, 1 middle, 2 far.
  crowd(type, d = 0, v = 0) {
    if (d === 1 && this.geo === 0 && type === 'grunt') v = 0; const k = type + d + v; if (this.crowds[k]) return this.crowds[k];
    if (type === 'thief') type = 'runner'; const lod = (type === 'giant' ? [2.1, 1.75, 1.5][this.geo] : d ? [3.7, 3.2, 2.9][this.geo] : [2.7, 2.2, 1.8][this.geo]), big = type === 'giant' || type === 'boss' || type === 'brute', g = d === 2 ? enemy('lo') : simplify(big ? giant(type, 0, lod) : enemy(type, lod, v), type === 'giant' ? [.05, .035, 0][this.geo] : (d ? [.17, .125, .09] : [.088, .058, .036])[this.geo]);
    return this.crowds[k] = new Crowd(this.scene, g, d === 2 ? 560 : type === 'grunt' ? 170 : big ? (type === 'brute' ? 110 : 8) : 240, big ? this.bossU : this.foeU, d < 1);
  }
  prep(level, hero) { this.regeo(); this.settle = 1; this.warm = true; for (const t of new Set(level.queue.map(q => q.type))) { if (t === 'boss') this.bossNext = level.wi; else for (let v = 0; v < (t === 'grunt' ? VARIANTS : 1); v++) { this.crowd(t, 0, v); if (t !== 'giant') this.crowd(t, 1, v); } } this.crowd('grunt', 2); for (const w of [0, ...level.ladder]) { this.soldierGeo(WEAPONS[w].id); if (w) this.fineGeo(WEAPONS[w].id); this.heroGeo(hero, WEAPONS[w].id); } }
  soldierGeo(id) { const s = this.skin | 0, k = id + s; return this.sgeo[k] || (this.sgeo[k] = simplify(soldier(id, null, [2.3, 2, 1.75][this.geo], s), [.1, .056, .036][this.geo])); }
  fineGeo(id, s = 0) { const k = id + s; return this.fgeo[k] || (this.fgeo[k] = soldier(id, null, [1.7, 1.25, 1][this.geo], s)); }
  heroGeo(h, id) { const k = h + id; return this.hgeo[k] || (this.hgeo[k] = soldier(id, HEROES[h], [1.7, 1.25, 1][this.geo])); }
  buildWater() {
    this.waterU = { uT: { value: 0 }, uA: { value: new T.Color() }, uB: { value: new T.Color() }, uF: { value: new T.Color() } };
    const m = new T.ShaderMaterial({ uniforms: this.waterU, vertexShader: 'varying vec3 p; void main(){ vec4 w = modelMatrix * vec4(position,1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT; uniform vec3 uA,uB,uF; varying vec3 p;
      float w(vec2 q, float t){ return sin(q.x + sin(q.y*1.3 + t)) * sin(q.y*.9 + cos(q.x*.8 - t*.7)); }
      void main(){ vec2 q = p.xz*.75; float a = w(q, uT) + .6*w(q*2.1+4., -uT*1.3); float crest = smoothstep(.72,.86,a) * (1. - smoothstep(.95,1.25,a));
      vec3 c = mix(uA,uB,.22+.2*a); c = mix(c, uB*1.18+.05, crest*.6); float gl = w(q*3.3+vec2(uT*.4,1.7), uT*1.9); c += vec3(1.,.98,.9) * smoothstep(.93,1.,gl*a) * .5; c = mix(c, uA*.72, .35*smoothstep(-.2,-1.1,a)); float f = smoothstep(22.,78.,-p.z); gl_FragColor = vec4(mix(c,uF,f),1.);
      #include <colorspace_fragment>
      }` });
    const q = new T.Mesh(new T.PlaneGeometry(170, 150), m); q.rotation.x = -Math.PI / 2; q.position.set(0, -2.6, -40); this.scene.add(q); this.water = q;
  }
  deckTex(w) { // hand painted paving: bevelled slabs, wear, and an accent that belongs to the world
    return canvasTex(512, 512, g => {
      const base = new T.Color(w.deck), dk = new T.Color(w.deck2), css = (c, l = 0) => '#' + c.clone().offsetHSL(0, 0, l).getHexString(), R = (a, b) => a + Math.random() * (b - a), k = w.prop, wood = k === 'jungle', plate = k === 'space' || k === 'neon';
      g.fillStyle = css(dk, -.2); g.fillRect(0, 0, 512, 512); const rows = wood ? 8 : 4, rh = 512 / rows;
      for (let r = 0; r < rows; r++) { const n = wood ? 1 : r % 2 ? 2 : 3, sh = r % 2 ? 0 : 80; for (let c = -1; c <= n; c++) { const w0 = 512 / n, x = c * w0 + sh + 3, y = r * rh + 3, W = w0 - 6, H = rh - 6, t = Math.sin(r * 7.1 + (c + n) % n * 3.7) * .03;
        g.fillStyle = css(base, t); g.beginPath(); const q = wood ? 3 : 12; g.moveTo(x + q, y); g.arcTo(x + W, y, x + W, y + H, q); g.arcTo(x + W, y + H, x, y + H, q); g.arcTo(x, y + H, x, y, q); g.arcTo(x, y, x + W, y, q); g.fill();
        g.save(); g.clip(); const l = g.createLinearGradient(0, y, 0, y + H); l.addColorStop(0, 'rgba(255,255,255,.34)'); l.addColorStop(.12, 'rgba(255,255,255,.05)'); l.addColorStop(.86, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(0,0,0,.24)'); g.fillStyle = l; g.fillRect(x, y, W, H);
        for (let i = 0; i < 16; i++) { g.globalAlpha = R(.05, .16); g.fillStyle = i % 3 ? css(dk) : '#fff'; g.beginPath(); if (wood) g.ellipse(x + R(0, W), y + R(0, H), R(30, 90), R(1, 3), 0, 0, 7); else g.ellipse(x + R(0, W), y + R(0, H), R(4, 26), R(3, 14), R(0, 3), 0, 7); g.fill(); } g.globalAlpha = 1;
        if (plate) for (const [a, b] of [[14, 14], [W - 14, 14], [14, H - 14], [W - 14, H - 14]]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + a, y + b, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x + a - 1, y + b - 2, 3, 0, 7); g.fill(); }
        g.restore(); } }
      if (k === 'neon') { g.strokeStyle = '#20f0e0'; g.shadowColor = '#20f0e0'; g.shadowBlur = 14; g.lineWidth = 3; g.globalAlpha = .75; g.strokeRect(6, 6, 500, 500); }
      if (k === 'lava') { g.strokeStyle = '#ff8a2a'; g.shadowColor = '#ff5a10'; g.shadowBlur = 16; g.lineWidth = 4; for (let i = 0; i < 5; i++) { let x = R(40, 470), y = R(40, 470); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += R(-46, 46); y += R(-46, 46); g.lineTo(x, y); } g.stroke(); } }
      if (k === 'candy') for (let i = 0; i < 46; i++) { g.save(); g.translate(R(0, 512), R(0, 512)); g.rotate(R(0, 6)); g.fillStyle = ['#ff6fa8', '#57d8cc', '#ffcf45', '#8a7bff'][i % 4]; g.fillRect(-9, -3, 18, 6); g.restore(); }
      if (k === 'ice' || k === 'desert') for (let i = 0; i < 16; i++) { g.globalAlpha = R(.25, .5); g.fillStyle = k === 'ice' ? '#ffffff' : '#fff0c4'; g.beginPath(); g.ellipse(R(0, 512), Math.floor(R(0, 4)) * 128 + R(-6, 10), R(30, 95), R(6, 15), 0, 0, 7); g.fill(); }
      if (k === 'grave' || k === 'jungle') for (let i = 0; i < 22; i++) { g.globalAlpha = R(.25, .55); g.fillStyle = k === 'grave' ? '#5f8a5a' : '#7fb04a'; g.beginPath(); g.ellipse(R(0, 512), Math.floor(R(0, rows)) * rh + R(-5, 5), R(8, 40), R(4, 10), 0, 0, 7); g.fill(); }
    });
  }
  setStage(wi, layout, lanes) {
    // lanes are part of the key: the base shares its layout name with early levels but has no statue lane
    const key = [wi, layout, lanes.left, lanes.mid, lanes.right].join(); if (this.world === wi && this.stageKey === key) return;
    const W = WORLDS[wi]; this.layout = layout; this.stageKey = key;
    this.stage.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); } } }); this.stage.clear();
        this.world = wi; this.foeU.uTeam.value.set(W.enemy); this.foeU.uSkin.value.set(W.skin); this.bossU.uSkin.value.set(W.bossC);
    if (this.scene.background && this.scene.background.dispose) this.scene.background.dispose(); this.scene.background = canvasTex(8, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256), c = x => '#' + new T.Color(x).getHexString(); q.addColorStop(0, c(W.sky)); q.addColorStop(.3, c(W.fog)); q.addColorStop(1, c(W.fog)); g.fillStyle = q; g.fillRect(0, 0, 8, 256); }); this.scene.fog = new T.Fog(W.fog, 34, 74);
    this.waterU.uA.value.set(W.water); this.waterU.uB.value.set(W.water2); this.waterU.uF.value.set(W.fog);
    const dark = wi === 3 || wi === 4 || wi === 6 || wi === 7; this.hemi.color.set(dark ? 0xdfe0ff : 0xffffff); this.hemi.groundColor.set(W.water2).lerp(COL.set(0x8088a0), .5); this.hemi.intensity = dark ? 1.9 : 1.75; this.sun.intensity = dark ? 1.8 : 2.1;
    const tex = this.deckTex(W), rail = new T.MeshPhongMaterial({ color: W.rail, shininess: 40 }), side = new T.MeshLambertMaterial({ color: new T.Color(W.deck2).multiplyScalar(.62) });
    const deck = (w, l, x, z, h = .7) => { const t = tex.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / 4.7, l / 4.7); t.needsUpdate = true; const top = new T.MeshPhongMaterial({ map: t, shininess: 14, specular: 0x222222 }); const m = new T.Mesh(new T.BoxGeometry(w, h, l), [side, side, top, side, side, side]); m.receiveShadow = true; m.position.set(x, -h / 2, z); this.stage.add(m); };
    deck(13.6, 22, 0, 2.6, 1.1);
    const posts = []; const L = 64, bridge = (x, w) => { deck(w, L, x, EDGE - L / 2 + .12); for (const s of [-1, 1]) { const r = new T.Mesh(new T.CylinderGeometry(.065, .065, L, 8).rotateX(Math.PI / 2), rail); r.position.set(x + s * w / 2, .82, EDGE - L / 2); const r2 = r.clone(); r2.position.y = .45; r2.scale.set(.6, .6, 1); this.stage.add(r, r2); for (let z = EDGE; z > EDGE - L; z -= 2.6) posts.push([x + s * w / 2, z]); } for (let z = EDGE - 5; z > EDGE - L; z -= 11) { const p = new T.Mesh(new T.CylinderGeometry(w * .3, w * .42, 4, 10), side); p.scale.z = .6; p.position.set(x, -2.4, z); this.stage.add(p); } };
    const hordeSide = lanes.left === 'horde';
    bridge(0, hordeSide ? 2.9 : 4.7);
    if (lanes.left !== 'statue') bridge(LANE.left, 2.9); if (lanes.right !== 'statue') bridge(LANE.right, 2.9);
    const pb = new Sculpt([4.5, 3.2, 2.6][this.geo]); pb.part({ c: 0xffffff, k: .05, h: .075 }).box([0, .05, 0], [.12, .58, .12], .04).box([0, .6, 0], [.17, .06, .17], .03).ball([0, .74, 0], .13); const pg = simplify(pb.done(), [.16, .1, .06][this.geo]); rail.vertexColors = false; const pm = new T.InstancedMesh(pg, rail.clone(), posts.length); pm.castShadow = true; posts.forEach(([x, z], i) => { DUMMY.position.set(x, .3, z); DUMMY.rotation.set(0, 0, 0); DUMMY.scale.setScalar(z === EDGE ? 1.75 : 1); DUMMY.updateMatrix(); pm.setMatrixAt(i, DUMMY.matrix); }); this.stage.add(pm); pm.frustumCulled = false;
    // plaza trim
    for (const s of [-1, 1]) { const c = new T.Mesh(new T.BoxGeometry(.35, .35, 22), rail); c.position.set(s * 6.7, .12, 2.6); this.stage.add(c); }
    for (const mt of [rail, side]) { const l = this.stage.children.filter(m => m.material === mt && m.geometry.index); if (l.length > 1) { const one = bake(l); this.stage.remove(...l); this.stage.add(one); } }
    const st = lanes.left === 'statue' ? LANE.left : lanes.right === 'statue' ? LANE.right : null; this.stX = st;
    this.plinth.visible = st !== null; if (st !== null) { this.plinth.position.set(st, 0, STATUE_Z - 2.2); this.plinth.material.color.set(W.deck).lerp(COL.set(0xffffff), .25); }
    // scenery
    const mat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x333333 }); mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n attribute float aTeam; varying float vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aTeam;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying float vT;').replace('#include <opaque_fragment>', 'float rm = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.5); outgoingLight += rm * .18; if (vT > 2.5) outgoingLight = diffuseColor.rgb * 1.2;\n #include <opaque_fragment>'); };
    for (const v of [0, 1]) { const list = []; for (let i = 0; i < 13; i++) { const s = i % 2 ? 1 : -1, z = -13 - i * 4.4 - v * 2.2; list.push([s * (8.6 + ((i * 7 + v * 5) % 5) * 1.5), z, .8 + ((i * 3 + v) % 4) * .22, i * 1.7]); } const m = new T.InstancedMesh(simplify(prop(W.prop, v, [2.4, 2, 1.6][this.geo]), [.17, .12, .08][this.geo]), mat, list.length); list.forEach(([x, z, k, r], i) => { DUMMY.position.set(x, -2.7, z); DUMMY.rotation.set(0, r % .9, 0); DUMMY.scale.setScalar(k * 1.15); DUMMY.updateMatrix(); m.setMatrixAt(i, DUMMY.matrix); }); m.frustumCulled = false; this.stage.add(m); }
  }
  setUniform(i) { this.uniform = UNIFORMS[i].color; this.skin = i; }
  resize() { const w = this.canvas.clientWidth || 720, h = this.canvas.clientHeight || 1280, shown = this.canvas.getBoundingClientRect().width || w, d = Math.max(.5, Math.min(shown * (window.devicePixelRatio || 1) / 720, STEPS[this.step].cap)), id = w + 'x' + h + 'x' + d; if (id === this.sized) return; this.sized = id; this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.overlay.width = 720; this.overlay.height = 1280; }

  // ---- effects ----
  bit(x, y, z, color, n, power = 3, size = .12) { n = Math.ceil(n * this.fx); for (let i = 0; i < n && this.parts.length < 440; i++) { const a = Math.random() * 6.28, p = power * (.4 + Math.random() * .8); this.parts.push({ x, y, z, vx: Math.cos(a) * p * .6, vy: 1.5 + Math.random() * power, vz: Math.sin(a) * p * .6, s: size * (.6 + Math.random() * .8), c: color, t: .55 + Math.random() * .4, r: Math.random() * 6 }); } }
  smoke(x, y, z, color, s, t = .5, add) { if (this.puffs.length < 330 * this.fx) this.puffs.push({ x, y, z, c: color, s, t, T: t, add }); }
  ring(x, z, r, color, t = .45, y = .12) { if (this.rings.length < 10) this.rings.push({ x, y, z, r, c: color, t, T: t }); }
  text(s, x, y, z, color = '#fff', size = 40, life = .9, icon) { if (this.texts.length > 46) this.texts.shift(); this.texts.push({ s, x, y, z, c: color, size, t: life, T: life, icon }); }
  body(e, contact) {
    if (e.type === 'boss') return;
    const big = e.d.big; if (this.bodies.length > 90) this.bodies.shift();
    const away = contact ? 2 : -2.5; this.bodies.push({ type: e.type, x: e.x, y: .1, z: e.z, s: e.d.scale, vx: (Math.random() - .5) * 4, vy: big ? 3 : 3 + Math.random() * 3.5, vz: away * (.4 + Math.random()), t: big ? 1.5 : .75, T: big ? 1.5 : .75, spin: (big ? -1.1 : -5 - Math.random() * 6), r: 0, ph: e.ph });
  }
  handle(ev, sim) {
    const W = WORLDS[this.world];
    switch (ev.type) {
      case 'fire': this.recoil = 1; { const c = WEAPONS[ev.w].color; for (let i = 0; i < Math.min(3, ev.n); i++) this.smoke(sim.sq.x + (Math.random() - .5) * sim.sq.r * 1.4, .65, -sim.sq.r * .8 - .4, c, .55, .08, true); } break;
      case 'hit': if (Math.random() < .55) this.smoke(ev.x, .6 + Math.random() * .4, ev.z + .2, WEAPONS[ev.w].color, .7 + Math.random() * .5, .12, true); break;
      case 'hitBig': if (Math.random() < .3) this.bit(ev.x + (Math.random() - .5), 1.4 + Math.random() * 1.6, ev.z + .6, 0xffe9d0, 1, 2.5, .1); if (ev.crit && Math.random() < .35) this.text(fmt(ev.dmg), ev.x + (Math.random() - .5) * 1.6, 3.4, ev.z, '#ffe04a', 34, .6); break;
      case 'die': { const e = ev.e; this.body(e, ev.contact); if (Math.random() < .5 || e.d.big) this.bit(e.x, .6, e.z, W.enemy, e.d.big ? 26 : 2, e.d.big ? 7 : 3, e.d.big ? .3 : .13); if (Math.random() < .3) this.smoke(e.x, .4, e.z, 0xffffff, .9, .35); break; }
      case 'giantDown': if (ev.e.type === 'boss') { this.dying = { x: ev.e.x, z: ev.e.z, ry: Math.atan2(sim.sq.x - ev.e.x, -ev.e.z) * .7, t: 0, n: 0, s: ev.e.d.scale, c: BOSS_GLOW[this.rig.w] }; this.shake = 1; this.white = .5; this.ring(ev.e.x, ev.e.z, 5, 0xffffff, .5); break; } this.shake = Math.max(this.shake, .55); this.ring(ev.e.x, ev.e.z, 4, 0xffffff, .6); for (let i = 0; i < 12; i++) this.smoke(ev.e.x + (Math.random() - .5) * 2.4, Math.random() * 2, ev.e.z + (Math.random() - .5) * 2, 0xffffff, 2 + Math.random(), .7); this.bit(ev.e.x, 1.5, ev.e.z, 0xffd23f, 22, 7, .2); break;
      case 'boom': this.shake = Math.max(this.shake, ev.big ? .32 : .1); this.ring(ev.x, ev.z, ev.r * 1.25, 0xffd27a, .35); for (let i = 0; i < (ev.big ? 6 : 3); i++) this.smoke(ev.x + (Math.random() - .5) * ev.r, .5 + Math.random() * .8, ev.z + (Math.random() - .5) * ev.r, i % 2 ? 0xffb03a : 0xff6a2a, ev.r * 1.1, .3 + Math.random() * .2, i % 2 === 0); this.bit(ev.x, .4, ev.z, 0x53505c, ev.big ? 7 : 3, 5, .16); break;
      case 'pop': this.smoke(ev.x, .5, ev.z, ev.w === 'plasma' ? 0x7dff6a : 0xffa63d, ev.r * 1.7, .2, true); if (Math.random() < .4) this.smoke(ev.x, .8, ev.z, 0xd8d2d0, ev.r, .45); break;
      case 'arc': if (this.arcs.length < 60) this.arcs.push({ ...ev, t: .13 }); break;
      case 'clang': this.bit(ev.x, .7, ev.z, 0xcfd8e6, 6, 4, .14); break;
      case 'statueHit': if (Math.random() < .3) this.bit(ev.x, 1 + Math.random() * 1.8, STATUE_Z + .3, 0x7a4a2a, 1, 2.6, .13); break;
      case 'weapon': { const x = this.stX === null ? sim.sq.x : this.stX; this.shake = Math.max(this.shake, .45); this.bit(x, 2, STATUE_Z, 0x7a4a2a, 30, 6, .28); this.ring(x, STATUE_Z, 4, 0xffe27a, .6, 1); for (let i = 0; i < 7; i++) this.smoke(x + (Math.random() - .5) * 2, 1.5 + Math.random() * 2, STATUE_Z, 0xffe9a8, 2.4, .45, true); if (this.stX !== null) this.joiners.push({ w: ev.w, x, t: 0 }); this.ring(sim.sq.x, 0, 3.4, WEAPONS[ev.w].color, .7); break; }
      case 'supply': { const x = this.stX === null ? sim.sq.x : this.stX; if (ev.kind === 'men') this.text('+' + ev.n, sim.sq.x, 2.2, 0, '#7dff8a', 62, 1.2, 'men'); else if (ev.v) this.text('+' + ev.v + '%', sim.sq.x, 2.2, 0, '#ffe04a', 62, 1.3, ev.kind); if (ev.kind === 'charge') this.ring(sim.sq.x, 0, 5, 0xffe04a, .6); this.bit(x, 2, STATUE_Z, 0x7a4a2a, 18, 5, .24); this.ring(sim.sq.x, 0, 3, 0x7dff8a, .6); if (ev.kind === 'freeze') this.ring(0, -14, 12, 0x9beaff, .8); break; }
      case 'drone': { const d = this.dronePos && this.dronePos[ev.i % this.dronePos.length]; if (d) { this.beams.push({ a: d, b: [ev.x, .7, ev.z], t: .09, T: .09, c: 0x7ff4ff, w: .05 }); this.smoke(ev.x, .7, ev.z, 0x9ff6ff, .6, .12, true); } break; }
      case 'bolt': { let x = ev.x + .6, y = 9; for (let i = 0; i < 4; i++) { const nx = i === 3 ? ev.x : ev.x + (Math.random() - .5) * 1.1, ny = [6, 3.6, 1.6, .3][i]; this.beams.push({ a: [x, y, ev.z], b: [nx, ny, ev.z], t: .16, T: .16, c: 0xd7dcff, w: .09 }); x = nx; y = ny; } this.smoke(ev.x, .6, ev.z, 0x9fa8ff, 2, .2, true); this.ring(ev.x, ev.z, 1.1, 0xc9ceff, .25); break; }
      case 'nova': this.ring(sim.sq.x, 0, 11, 0x9beaff, .7); this.ring(sim.sq.x, 0, 7, 0xffffff, .5); for (let i = 0; i < 18; i++) { const a = -Math.random() * Math.PI, r = 2 + Math.random() * 7; this.smoke(sim.sq.x + Math.cos(a) * r, .5, Math.sin(a) * r, 0xc9f4ff, 1.3, .45, true); } break;
      case 'medic': this.text('+' + ev.n, sim.sq.x + .8, 2.1, 0, '#7dff8a', 38, .8); break;
      case 'thiefDown': this.bit(ev.x, 1, ev.z, 0xffcf33, 34, 7, .2); this.ring(ev.x, ev.z, 3, 0xffe27a, .5); this.text('+' + ev.c, ev.x, 2.6, ev.z, '#ffe04a', 60, 1.3); break;
      case 'streak': this.text('+' + ev.c, sim.sq.x, 3.1, 0, '#ffe04a', 40, 1.3); this.ring(sim.sq.x, 0, 3.6, 0xffcf33, .5); break;
      case 'second': this.shake = 1; for (let i = 0; i < 4; i++) this.ring(sim.sq.x, 0, 4 + i * 3, i % 2 ? 0xffffff : 0x57b8ff, .5 + i * .16); break;
      case 'rank': this.ring(sim.sq.x, 0, 5, 0xffe04a, .6); for (let i = 0; i < 14; i++) this.smoke(sim.sq.x + (Math.random() - .5) * 3, .4 + Math.random() * 2.6, (Math.random() - .5) * 2.5, 0xffe27a, 1, .5, true); break;
      case 'gate': { const g = ev.g, c = g.kind === 'charge' && g.v < 0 ? 0xff4d4d : GATE[g.kind]; this.ring(sim.sq.x, 0, 2.4, c, .4); this.bit(g.x, 1, g.z, c, 14, 5, .17); this.smoke(g.x, .8, g.z, c, 2.4, .22, true); for (let i = 0; i < Math.min(5, ev.n); i++) this.joiners.push({ t: -i * .12, x: g.x + (i % 3 - 1) * .5, z: g.z - .3, s: 1.1, k: 2.2 }); if (ev.n) this.text((ev.n > 0 ? '+' : '') + ev.n, sim.sq.x, 2, 0, ev.n > 0 ? '#8dfcff' : '#ff6a5e', 52, .8); else this.text(this.gateText(g), sim.sq.x, 2, 0, '#ffe04a', 44, .9); break; }
      case 'lose': this.shake = Math.max(this.shake, Math.min(.5, .12 + ev.n * .03)); this.text('-' + ev.n, ev.x, 1.8, ev.z, '#ff5a4e', 34 + Math.min(26, ev.n * 2), .7); for (let i = 0; i < Math.min(5, ev.n); i++) this.bodies.push({ type: 'ally', x: ev.x, y: .1, z: ev.z, s: 1, vx: (Math.random() - .5) * 5, vy: 4 + Math.random() * 2, vz: 2 + Math.random() * 2, t: .8, T: .8, spin: 6, r: 0, ph: 0 }); this.smoke(ev.x, .5, ev.z, 0xffffff, 1.1, .3); break;
      case 'block': this.smoke(ev.x, .7, ev.z, 0x9fe8ff, 1.1, .2, true); break;
      case 'rally': this.shake = .6; for (let i = 0; i < 3; i++) this.ring(ev.x, 0, 4 + i * 2.6, 0xffe27a, .4 + i * .14); break;
      case 'slam': this.shake = Math.max(this.shake, .6); this.ring(ev.x, 0, ev.r * 1.5, 0xff8a5a, .45); this.bit(ev.x, .2, 0, 0x8d8794, 16, 6, .24); for (let i = 0; i < 5; i++) this.smoke(ev.x + (Math.random() - .5) * ev.r * 1.5, .3, (Math.random() - .5) * 2, 0xe8e0da, 1.8, .5); break;
      case 'bossSwing': break;
      case 'giantCharge': this.shake = Math.max(this.shake, .25); this.ring(ev.e.x, ev.e.z, 3, 0xffffff, .35); break;
      case 'giantHit': { const X = ev.x, Z = ev.z; this.shake = Math.max(this.shake, ev.hit ? .7 : .4); this.ring(X, Z, 2.6, 0xffffff, .3); this.ring(X, Z, 3.6, 0xffb35a, .45); this.bit(X, .2, Z, 0x8d8794, 14, 7, .26); for (let i = 0; i < 6; i++) this.smoke(X + Math.cos(i) * 1.2, .3, Z + Math.sin(i) * .8, 0xe8e0da, 1.8, .45);
        if (ev.hit) { const n = Math.min(9, 2 + Math.ceil(sim.sq.n * .06)); for (let i = 0; i < n; i++) this.bodies.push({ type: 'ally', x: sim.sq.x + (Math.random() - .5) * sim.sq.r * 1.6, y: .2, z: -Math.random() * sim.sq.r * .7, s: 1, vx: (Math.random() - .5) * 9, vy: 5 + Math.random() * 5, vz: 2 + Math.random() * 4, t: 1, T: 1, spin: 8, r: 0, ph: 0 }); } break; }
      case 'bossSmash': { const c = BOSS_GLOW[this.rig.w], big = ev.hit ? 1 : .55, X = ev.x, Z = ev.a === 'cleave' ? -.6 : ev.z; this.shake = Math.max(this.shake, .95 * big); this.swoosh(ev.a, ev.a === 'cleave' ? ev.e.x : X, ev.a === 'cleave' ? ev.e.z + 1 : ev.e.z + .8, c);
        this.ring(X, Z, ev.a === 'stomp' ? 5.4 : 3.4, 0xffffff, .32); this.ring(X, Z, ev.a === 'stomp' ? 7 : 4.6, c, .5); this.bit(X, .2, Z, 0x8d8794, 22, 8, .3); this.bit(X, .3, Z, c, 10, 7, .18); for (let i = 0; i < 9; i++) { const a = i * .7; this.smoke(X + Math.cos(a) * 1.4, .3, Z + Math.sin(a) * 1.1, i % 3 ? 0xe8e0da : c, 2.1, .5, !(i % 3)); }
        if (ev.hit) { const n = Math.min(14, Math.ceil(sim.sq.n * .12)), dir = ev.a === 'cleave' ? -1 : 0; for (let i = 0; i < n; i++) { const x = sim.sq.x + (Math.random() - .5) * sim.sq.r * 1.8, a = (Math.random() - .5) * 9; this.bodies.push({ type: 'ally', x, y: .2, z: -Math.random() * sim.sq.r * .7, s: 1, vx: dir ? dir * (6 + Math.random() * 6) : a, vy: 6 + Math.random() * 6, vz: 2 + Math.random() * 5, t: 1.15, T: 1.15, spin: 9, r: 0, ph: 0 }); } } break; }
      case 'bossDash': for (let i = 0; i < 8; i++) this.smoke(ev.e.x + (Math.random() - .5) * 3, .3, ev.e.z - 1, 0xffffff, 2.4, .5); this.ring(ev.e.x, ev.e.z, 3.6, 0xffffff, .35); break;
      case 'bossHop': this.ring(ev.e.x, ev.e.z, 3.4, 0xffffff, .4); break;
      case 'bossLand': this.shake = Math.max(this.shake, .6); this.ring(ev.e.x, ev.e.z, 4.6, 0xffffff, .4); for (let i = 0; i < 8; i++) this.smoke(ev.e.x + (Math.random() - .5) * 3.4, .3, ev.e.z + Math.random(), 0xffffff, 2, .5); break;
      case 'smash': this.shake = Math.max(this.shake, .35); this.ring(ev.x, ev.z, 2, 0xffffff, .3); break;
      case 'splat': this.bit(ev.x, .2, 0, 0xff5fa8, 7, 3, .14); break;
      case 'bossRoar': case 'rage': { const c = BOSS_GLOW[this.rig.w]; this.shake = Math.max(this.shake, .9); for (let i = 0; i < 4; i++) this.ring(ev.e.x, ev.e.z, 5 + i * 3.4, i % 2 ? c : 0xffffff, .5 + i * .16, .3); if (ev.type === 'rage') { this.white = .25; for (let i = 0; i < 16; i++) this.smoke(ev.e.x + (Math.random() - .5) * 4, Math.random() * 5, ev.e.z + 1, c, 2.6, .6, true); } break; }
      case 'barrier': this.ring(ev.e.x, ev.e.z, 3, 0x9fd8ff, .5); break;
      case 'skill': { const h = HEROES[ev.hero]; this.ring(sim.sq.x, 0, 5, h.color, .6); if (h.id === 'sarge') this.planes.push({ t: 0, xs: sim.strikeX || [0] }); if (h.id === 'nika') for (let i = 0; i < 26; i++) this.smoke((Math.random() - .5) * 11, .5 + Math.random() * 2, -6 - Math.random() * 28, 0xd8f6ff, 2.4, .5 + Math.random() * .7); break; }
      case 'won': this.shake = .3; break;
    }
  }
  gateText(g) { return g.kind === 'add' ? '+' + g.v : g.kind === 'mul' ? '\u00d7' + g.v : g.kind === 'charge' ? (g.v > 0 ? '+' : '') + g.v : g.kind === 'rate' || g.kind === 'dmg' ? '+' + g.v + '%' : g.kind === 'coin' ? String(g.v) : ''; }
  atlasOk() { if (!this.atlas) this.art(this.hpC, 'gun', -999, 0, 1); return this.atlas.complete; }
  // painted icons from the same atlas the menus use
  art(g, id, x, y, s) { if (!this.atlas) { const a = window.lib && lib.getAsset && lib.getAsset('ui_icons'); this.atlas = new Image(); this.atlas.crossOrigin = 'anonymous'; this.atlas.onload = () => { for (const [k, t] of this.labels) if (k[0] === '*') { t.dispose(); this.labels.delete(k); } }; if (a) this.atlas.src = a.url; } const i = ICONS.indexOf(id), c = this.atlas.naturalWidth / 8; if (c) g.drawImage(this.atlas, i % 8 * c, Math.floor(i / 8) * c, c, c, x - s / 2, y - s / 2, s, s); }
  label(key, draw) { let t = this.labels.get(key); if (!t) { if (this.labels.size > 160) { const k = this.labels.keys().next().value; this.labels.get(k).dispose(); this.labels.delete(k); } t = canvasTex(256, 128, draw); this.labels.set(key, t); } return t; }

  // ---- frame ----
  render(dt, sim, meta) {
    this.time += dt; const tm = this.time, g = this.g; g.clearRect(0, 0, 720, 1280);
    this.waterU.uT.value = tm; this.shake = Math.max(0, this.shake - dt * 1.7); this.recoil = Math.max(0, this.recoil - dt * 9);
    this.squad.begin(); this.hero.begin(); for (const k in this.crowds) this.crowds[k].begin(); for (const k in this.gad) this.gad[k].begin(); this.sack.begin(); for (const q of [this.shadow, this.shots, this.glow, this.debris, this.puff, this.flash]) q.begin();
    if (this.bossNext !== undefined && this.mode === 'play' && dt < .05) { bossPrep(this.bossNext, 4); }
    this.rig.mesh.visible = this.guard.visible = false; if (this.bolts) for (const q of this.bolts) q.visible = false; if (this.slash) for (const m of this.slash) if (m.visible) { m.t += dt; const k = m.t / .26; if (k >= 1) m.visible = false; else { m.material.opacity = (m.kind === 'cleave' ? .75 : .5) * (1 - k * k); if (m.kind === 'cleave') { m.rotation.set(-Math.PI / 2 + .25, 0, 2.4 + 2.2 - k * 2.4 - 1.6 + Math.PI * .5); m.scale.setScalar(1.25 + k * .25); } else { m.rotation.set(-.35, .75, 1.2 - k * 2.3); m.scale.setScalar(1.05 + k * .3); } } }
    this.placeCamera(dt, sim, meta);
    if (this.mode === 'menu') this.drawMenu(tm, meta); else if (sim) this.drawSim(dt, sim, meta);
    if (this.mode === 'play') this.drawFall(dt); else this.dying = null;
    this.drawFx(dt, sim);
    this.squad.end(); this.hero.end(); for (const k in this.crowds) this.crowds[k].end(); for (const k in this.gad) this.gad[k].end(); this.sack.end(); for (const q of [this.shadow, this.shots, this.glow, this.debris, this.puff, this.flash]) q.end();
    let fn = 0; for (const q of this.gatePool) if (q.visible) { q.updateMatrix(); this.frames.setMatrixAt(fn++, q.matrix); } this.frames.count = fn; this.frames.visible = fn > 0; this.frames.instanceMatrix.needsUpdate = true;
    // draw everything once behind the first frame so no shader compiles mid-battle
    if (this.warm) { this.warm = false; const h = []; this.scene.traverse(o => { if (!o.visible || o.frustumCulled) { h.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } }); this.r.render(this.scene, this.cam); for (const [o, v, f] of h) { o.visible = v; o.frustumCulled = f; } }
    this.r.render(this.scene, this.cam);
    if (this.mode === 'play' && sim) this.drawOverlay(dt, sim);
  }
  placeCamera(dt, sim, meta) {
    const k = this.mode === 'menu' ? 0 : 1; this.camK += (k - this.camK) * Math.min(1, dt * 3.2); const q = this.camK * this.camK * (3 - 2 * this.camK), mix = (a, b) => a + (b - a) * q;
    const sx = sim ? sim.sq.x * .16 : 0, sh = this.shake * this.shake * .55;
    this.cam.position.set(mix(1.1 * Math.sin(this.time * .25), sx) + (Math.random() - .5) * sh, mix(4.1, 15) + (Math.random() - .5) * sh, mix(11, 12.6) + (Math.random() - .5) * sh);
    this.cam.lookAt(mix(0, sx * .6), mix(-.35, 0), mix(0, -9)); const f = mix(38, 47); if (Math.abs(this.cam.fov - f) > .01) { this.cam.fov = f; this.cam.updateProjectionMatrix(); }
  }
  shade(x, z, s, y = .02) { DUMMY.position.set(x, y, z); DUMMY.rotation.set(0, 0, 0); DUMMY.scale.set(s, 1, s * .8); this.shadow.put(0x000000); }
  drawMenu(tm, meta) {
    for (const m of this.stMesh) m.visible = false; this.hpM.visible = false; this.dome.visible = false; for (const m of this.holes) m.visible = false; for (const m of this.gatePool) m.visible = false; for (const m of this.marks) m.visible = false;
    this.teamU.uTeam.value.set(this.uniform || 0x2f8df5); const wp = meta.menuWeapon || 'minigun'; this.squad.setGeo(this.fineGeo(wp, this.skin)); this.hero.setGeo(this.heroGeo(meta.hero, wp));
    this.hero.put(0, 0, 2.2, 1.35, Math.sin(tm * .6) * .28, 1.57, 0, 0, 0); this.shade(0, 2.2, 1.5);
    const spots = [[-1.25, .9], [1.25, .9], [-.7, -.2], [.7, -.2], [-1.9, -.3], [1.9, -.3], [0, -1.1], [-1.3, -1.3], [1.3, -1.3]]; spots.forEach(([x, z], i) => { this.squad.put(x, Math.max(0, Math.sin(tm * 2.4 + i * 1.7) - .82) * .5, z, 1.08, Math.sin(tm * .7 + i) * .15, 1.57, 0, 0, 0); this.shade(x, z, 1.1); });
    for (let i = 0; i < 70; i++) { const c = i % 7, r = Math.floor(i / 7), x = (c - 3) * .62, z = -11 - r * .8; this.crowd('grunt', 0, i % VARIANTS).put(x, 0, z, 1.15, 0, tm * 5 + i * 1.3, 0, 0, 0); this.shade(x, z, .85); }
  }
  drawSim(dt, sim, meta) {
    const tm = this.time, sq = sim.sq, wp = WEAPONS[sq.weapon], n = Math.min(sq.n - 1, 60);
    this.teamU.uTeam.value.set(this.uniform || wp.uniform); this.squad.setGeo(this.soldierGeo(wp.id)); this.hero.setGeo(this.heroGeo(sim.stats.hero, wp.id));
    // squad: sunflower packing with a smooth settle as numbers change
    this.sqN = this.sqN === undefined ? n : this.sqN + (n - this.sqN) * Math.min(1, dt * 9);
    const vx = Math.abs(sq.tx - sq.x) > .06 ? 1 : 0, rec = this.recoil * .05, alive = sq.n > 0;
    if (alive) {
      this.hero.put(sq.x, 0, -.12 + rec, 1.5, Math.PI, vx ? tm * 14 : 1.57, 0, 0, 0); this.shade(sq.x, 0, 1.2);
      for (let i = 1; i <= n; i++) { const a = i * 2.39996, r = .235 * Math.sqrt(i) + .16, x = sq.x + Math.cos(a) * r, z = Math.sin(a) * r * .92; const pop = Math.min(1, Math.max(.2, this.sqN - i + 1.4)); this.squad.put(x, 0, z + rec * ((i % 3) * .5 + .5), 1.02 * pop, Math.PI, vx ? tm * 14 + i : 1.57, 0, 0, 0); if (i % 2 || n < 30) this.shade(x, z, .85); }
    }
    // horde
    const frozen = sim.fx.freeze > 0 ? 1 : 0, spd = frozen ? 0 : 1; let sn = 0;
    for (const e of sim.enemies) {
      const far = e.z < this.far && (e.type === 'grunt' || e.type === 'runner') ? 2 : e.z < this.near && e.type !== 'giant' && e.type !== 'boss' ? 1 : 0, c = far === 2 ? this.crowd('grunt', 2) : this.crowd(e.type, far, e.type === 'grunt' ? e.id % VARIANTS : 0); e.wt = (e.wt || e.ph) + dt * spd * (e.type === 'giant' && e.swing ? 0 : e.type === 'giant' && e.charge ? 8 : e.d.big ? 4.2 : e.loose || e.rush ? 13 : 7.5) * (e.slow > 0 ? .5 : 1);
      if (e.type === 'thief') { const ry = e.back ? Math.PI : Math.sin(tm * 2) * .4; c.put(e.x, 0, e.z, 1.6, ry, tm * 16, e.flash, frozen, 0); this.sack.put(e.x, 0, e.z, 1.6, ry, tm * 16, e.flash, frozen, 0); this.shade(e.x, e.z, 1.7); if (Math.random() < .35) this.smoke(e.x + (Math.random() - .5), .5 + Math.random() * 1.6, e.z, 0xffe27a, .5, .35, true); continue; }
      if (e.type === 'boss') { this.drawBoss(e, dt, sim, frozen); continue; }
      let pose = e.hidden ? -1 : e.atk || (e.shove > 0 ? 1 : 0), lean = 0;
      if (e.type === 'giant') {
        const w = e.swing; let up = 0, ln = e.charge ? .16 : 0;
        if (w) { const k = w.t / w.hit; if (k < 1) { const q = Math.min(1, k / .55), o = 1 - (1 - q) * (1 - q); up = 1.32 * o; ln = -.2 * o + (k > .82 ? (k - .82) * 2.6 : 0); if (k > .85) up = 1.32 - (k - .85) * 7.2; } else { const r = Math.min(1, (w.t - w.hit) / (w.T - w.hit)); up = .24 + .1 * r; ln = .42 * (1 - r * r); } } else if (e.charge) up = .5 + .12 * Math.sin(e.wt * 2);
        if (e.flash > .5) ln -= .03; const f = 1 - Math.exp(-dt * (w && w.t > w.hit * .8 ? 38 : 13)); e.pz = (e.pz || 0) + (up - (e.pz || 0)) * f; e.ln = (e.ln || 0) + (ln - (e.ln || 0)) * f; pose = e.pz; lean = e.ln || .001;
        if (e.charge && !w && spd && Math.random() < .3) this.smoke(e.x + (Math.random() - .5) * 1.6, .2, e.z - .6, 0xe8e0da, 1.5, .4);
      }
      const ry = e.loose ? Math.atan2(sq.x - e.x, -e.z) : e.d.big && e.z > -14 ? Math.atan2(sq.x - e.x, -e.z) * .7 : 0, rise = e.z < FAR + 5 ? Math.max(0, (e.z - FAR) / 5) : 1;
      c.put(e.x, 0, e.z, e.d.scale * (e.d.big ? 1 : 1.17) * (.4 + .6 * rise), ry, e.wt, e.flash * (e.d.big ? .16 : 1), frozen || (e.slow > 0 ? .7 : 0), pose, lean); if (e.z > -34 && sn++ < 560) this.shade(e.x, e.z, e.r * 3.1);
      if (e.guard > 0) { this.smoke(e.x + (Math.random() - .5) * 2, 1 + Math.random() * 3, e.z + 1, 0x7fc8ff, 1.4, .1, true); }
      if (frozen && Math.random() < .004) this.bit(e.x, .8, e.z, 0xc9f4ff, 1, 1, .1);
    }
    // bullets
    for (const b of sim.bullets) { const w = WEAPONS[b.w], id = w.id, ln = id === 'laser' || id === 'rail' ? 1.9 : id === 'rocket' ? .5 : id === 'flamer' ? .35 : 1, th = (id === 'rocket' ? .17 : id === 'flamer' ? .26 : id === 'plasma' ? .2 : .085) * (b.crit ? 1.6 : 1); DUMMY.position.set(b.x, .62, b.z); DUMMY.rotation.set(0, Math.atan2(b.vx, b.vz), 0); DUMMY.scale.set(th, th, ln); this.shots.put(b.crit ? 0xffffff : w.color, 1.15); DUMMY.scale.set(th * 6, 1, ln * 1.7); this.glow.put(w.color, .3); if (id === 'rocket' && Math.random() < .5) this.smoke(b.x, .62, b.z + .4, 0xe8e4e0, .5, .3); if (id === 'flamer' && Math.random() < .5) this.smoke(b.x, .6, b.z, Math.random() < .5 ? 0xff7a1f : 0xffc53a, .9 + Math.random() * .5, .18, true); }
    for (const s of sim.shots) { if (s.foe) { DUMMY.position.set(s.x, s.y, s.z); DUMMY.rotation.set(tm * 9, tm * 7, 0); DUMMY.scale.setScalar(.26); this.debris.put(0xff5fa8); this.shade(s.tx, 0, 1.1, .05); } else if (s.t < .5) { DUMMY.position.set(s.x, s.t * 22, s.z); DUMMY.rotation.set(0, 0, 0); DUMMY.scale.set(.28, .7, .28); this.debris.put(s.shell ? 0xff8a2e : 0x3b4152); this.shade(s.x, s.z, 1.6, .05); } }
    const P = sim.perks; this.dronePos = [];
    for (let i = 0; i < (P.drone || 0); i++) { const a = tm * .9 + i * 6.283 / P.drone, r = sq.r + .75, x = sq.x + Math.cos(a) * r, z = Math.sin(a) * r * .7 - .3, y = 1.9 + Math.sin(tm * 3 + i * 2) * .14; this.dronePos.push([x, y, z]); this.gad.drone.put(x, y, z, P.drone >= 5 ? 1.7 : 1.4, Math.PI + Math.sin(tm + i) * .3, 1.57, 0, 0, 0); this.shade(x, z, .9); }
    for (let i = 0; i < (P.saw || 0); i++) { const a = sim.spin + i * 6.283 / P.saw, r = sq.r + 1; const x = sq.x + Math.cos(a) * r, z = Math.sin(a) * r; this.gad.saw.put(x, .42, z, P.saw >= 5 ? 1.5 : 1.2, tm * 16, 1.57, 0, 0, 0); this.shade(x, z, 1); if (Math.random() < .12) this.smoke(x, .4, z, 0xfff0b0, .35, .12, true); }
    for (const m of sim.mines) { this.gad.mine.put(m.x, Math.max(0, .5 - m.t) * 5, m.z, P.mine >= 5 ? 1.5 : 1.15, 0, 1.57, Math.sin(tm * 9) > .6 ? .35 : 0, 0, 0); this.shade(m.x, m.z, .9); }
    this.drawGates(sim); this.drawStatue(sim, tm);
    this.marks.forEach((m, i) => { const q = sim.tele[i]; m.visible = !!q; if (q) { const k = 1 - q.t / q.T; m.position.set(q.x, .06, 0); m.scale.set(q.r * 2.1, 1, q.r * 2.1); m.fill.scale.setScalar(Math.max(.02, k)); m.material.opacity = .75 + .25 * Math.sin(tm * 18); } });
    this.dome.visible = sim.fx.dome > 0; if (this.dome.visible) { const r = sq.r + .9 + Math.sin(tm * 8) * .05; this.dome.position.set(sq.x, 0, 0); this.dome.scale.setScalar(r); this.dome.material.opacity = Math.min(.34, sim.fx.dome * .4); }
    this.holes.forEach((o, i) => { const h = sim.fx.hole > 0 && sim.holes[i]; o.visible = !!h; if (!h) return; o.position.set(h.x, 1.2, h.z); o.scale.setScalar(Math.min(1.25, (3.2 - sim.fx.hole) * 3) * Math.min(1, sim.fx.hole * 3)); o.children[1].rotation.z = tm * 6; o.children[2].rotation.set(1.4, tm * 3, 0); if (Math.random() < .5) this.smoke(h.x + (Math.random() - .5) * 4, 1, h.z + (Math.random() - .5) * 4, 0xc04bff, 1.3, .25, true); });
    if (sim.fx.wall > 0) for (const w of sim.walls) for (let i = 0; i < 3; i++) this.smoke(w.x + (Math.random() - .5) * 4.8, .3 + Math.random() * 1.3, w.z + (Math.random() - .5) * 1.2, Math.random() < .5 ? 0xff6a1f : 0xffc53a, 1.5 + Math.random(), .3, true);
    if (sim.fx.over > 0 && Math.random() < .7) this.smoke(sq.x + (Math.random() - .5) * sq.r * 2, .4 + Math.random(), (Math.random() - .5) * sq.r * 2, 0xb06bff, 1.1, .2, true);
  }
  dressBoss() { // geometry, colours and projectile for this world's boss
    const r = this.rig; if (r.on === this.world) return; r.on = this.world; r.world(this.world); const g = bossShot(this.world); if (this.bolts) for (const m of this.bolts) m.geometry = g;
    else { const m = new T.MeshPhongMaterial({ vertexColors: true, emissive: 0x303030, shininess: 40 }); this.bolts = [0, 1, 2, 3].map(() => { const q = new T.Mesh(g, m); q.frustumCulled = false; q.visible = false; q.castShadow = true; this.scene.add(q); return q; }); }
  }
  // Weapon trail: a bright crescent that sweeps along the swing and fades.
  swoosh(kind, x, z, c) {
    if (!this.slash) { const g = new T.RingGeometry(1.7, 3.5, 36, 1, 0, 2.5), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getY(i), P.getX(i)), k = Math.sin(Math.min(1, Math.max(0, a / 2.5)) * Math.PI), r = Math.hypot(P.getX(i), P.getY(i)); if (r < 2) P.setXYZ(i, Math.cos(a) * (3.5 - 1.7 * k), Math.sin(a) * (3.5 - 1.7 * k), 0); }
      this.slash = [0, 1, 2].map(() => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, blending: T.AdditiveBlending, fog: false })); m.visible = false; m.renderOrder = 5; m.frustumCulled = false; this.scene.add(m); return m; }); }
    const m = this.slash.find(q => !q.visible) || this.slash[0]; m.visible = true; m.t = 0; m.kind = kind; m.material.color.set(c); m.position.set(x, kind === 'cleave' ? 1.5 : 2.6, z);
  }
  drawBoss(e, dt, sim, frozen) {
    const r = this.rig, s = e.d.scale, rise = e.z < FAR + 5 ? Math.max(0, (e.z - FAR) / 5) : 1; this.dressBoss(); r.mesh.visible = true;
    const step = r.live(e, dt, this.time, sim.sq.x, frozen); r.mesh.position.set(e.x, 0, e.z); r.mesh.rotation.y = e.z > -16 ? Math.atan2(sim.sq.x - e.x, Math.max(3, -e.z)) * .7 : 0; r.size(s * (.5 + .5 * rise)); this.shade(e.x, e.z, 5.4);
    if (step && e.z > -34) { this.shake = Math.max(this.shake, .3); for (let i = 0; i < 5; i++) this.smoke(e.x + (Math.random() - .5) * 2.6, .25, e.z + .6 + Math.random() * .6, 0xffffff, 1.5, .5); this.beat('step'); }
    if (e.rage && Math.random() < .4) this.smoke(e.x + (Math.random() - .5) * 3, 1 + Math.random() * 4, e.z + .4, BOSS_GLOW[r.w], 1.1, .45, true);
    if (e.guard > 0) { this.guard.visible = true; this.guard.position.set(e.x, 2.7, e.z); this.guard.scale.setScalar(3.7 * Math.min(1, (2.6 - e.guard) * 6) + Math.sin(this.time * 9) * .06); this.guard.material.opacity = Math.min(.32, e.guard); }
    if (e.act && e.act.a === 'charge' && e.act.t > .8 && e.act.t < 1.25) for (let i = 0; i < 3; i++) this.smoke(e.x + (Math.random() - .5) * 3, .3 + Math.random(), e.z - .5, i ? 0xffffff : BOSS_GLOW[r.w], 2.2, .45);
    let bolt = 0; if (this.bolts) for (const q of this.bolts) q.visible = false;
    // attacks travel visibly from the boss to the marked ground
    for (const m of sim.tele) { if (m.bz === undefined) continue; const k = 1 - m.t / m.T;
      if (m.a === 'barrage') { if (k < .42) continue; const j = (k - .42) / .58, x = m.bx + (m.x - m.bx) * j, z = m.bz * (1 - j), y = 4.6 * (1 - j) + Math.sin(j * Math.PI) * 4; const q = this.bolts[bolt++ % 4]; q.visible = true; q.position.set(x, y, z); if (r.w === 6) q.rotation.set(-Math.cos(j * Math.PI) * .7 + .4, 0, 0); else q.rotation.set(this.time * 7, this.time * 5, 0); q.scale.setScalar(1.25); this.shade(x, z, 1.6, .05); if (Math.random() < .8) this.smoke(x, y, z - .3, BOSS_GLOW[r.w], 1.4, .3, true); }
      else if (k > .84) { const j = (k - .84) / .16, x = m.bx + (m.x - m.bx) * j, z = m.bz * (1 - j) + 1; this.smoke(x + (Math.random() - .5) * 1.4, .3, z, 0xffffff, 2, .4); this.smoke(x, .4, z, BOSS_GLOW[r.w], 1.8, .3, true); this.bit(x, .2, z, 0x8d8794, 2, 6, .2); } }
  }
  // The defeated boss outlives the battle for a moment: staggers, cracks open, kneels and bursts into light and coins.
  drawFall(dt) {
    const d = this.dying, r = this.rig; if (!d) return; d.t += dt; const t = d.t, c = d.c; if (t > 3.3) { this.dying = null; return; }
    const back = Math.min(1, t / .4) * 1.1; r.mesh.visible = t < 3; if (this.bolts) for (const q of this.bolts) q.visible = false; r.fall(t, dt, this.time); r.mesh.position.set(d.x, 0, d.z - back); r.mesh.rotation.y = d.ry; r.size(d.s); if (t < 2.8) this.shade(d.x, d.z - back, 5.4);
    if (t < 2.3 && t > .3 + d.n * .19) { d.n++; const x = d.x + (Math.random() - .5) * 3.6, y = 1 + Math.random() * 4.2, z = d.z - back + 1; this.shake = Math.max(this.shake, .35 + d.n * .03); for (let i = 0; i < 4; i++) this.smoke(x + (Math.random() - .5), y + (Math.random() - .5), z, i % 2 ? 0xffffff : c, 2 + d.n * .12, .3, true); this.smoke(x, y, z, 0xffffff, 1.7, .5); this.bit(x, y, z, i2c(d.n), 6, 5, .2); this.beat('crack', d.n); }
    if (t > 1.5 && !d.knee) { d.knee = 1; this.shake = Math.max(this.shake, .8); this.ring(d.x, d.z - back, 4.4, 0xffffff, .5); for (let i = 0; i < 10; i++) this.smoke(d.x + (Math.random() - .5) * 4, .3, d.z + (Math.random() - .5) * 2, 0xffffff, 2.2, .6); this.beat('knee'); }
    if (t > 2.2 && t < 2.62) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; this.beams.push({ a: [d.x, 2.4, d.z - back], b: [d.x + Math.cos(a) * 9, 2.4 + Math.sin(a) * 9, d.z - back + 1], t: .16, T: .16, c, w: .14 }); }
    if (t > 2.62 && !d.blast) { d.blast = 1; this.shake = 1.5; this.white = 1; const z = d.z - back; for (let i = 0; i < 5; i++) this.ring(d.x, z, 5 + i * 3.6, [0xffffff, c, 0xffd23f][i % 3], .5 + i * .16, .2 + i * .1); for (let i = 0; i < 34; i++) this.smoke(d.x + (Math.random() - .5) * 5, .5 + Math.random() * 5, z + (Math.random() - .5) * 3, [0xffffff, c, 0xffe27a][i % 3], 3 + Math.random() * 2, .5 + Math.random() * .5, i % 3 > 0); for (const y of [1, 2.6, 4]) { this.bit(d.x, y, z, 0xffd23f, 34, 11, .26); this.bit(d.x, y, z, c, 14, 9, .3); } this.beat('blast'); }
  }
  drawGates(sim) {
    let i = 0; const list = sim.gates;
    for (const o of list) { if (i >= this.gatePool.length) break; const m = this.gatePool[i++]; m.visible = true; const good = o.kind === 'charge' && o.v >= 0;
      const bad = o.kind === 'charge' && o.v < 0, near = !o.used && !bad && o.z > -7 && sim.reaches(o) ? Math.min(1, (o.z + 7) / 4) : 0;
      if (o.used) { const k = (sim.t - o.usedT) / .28; if (k >= 1) { m.visible = false; continue; } m.position.set(o.x + (sim.sq.x - o.x) * k * k, k * .9, o.z); m.scale.setScalar(1.12 * (1 - k * k)); m.rotation.set(-.12 - k * .9, 0, 0); }
      else { m.position.set(o.x, near * .1 + near * Math.abs(Math.sin(this.time * 7)) * .07, o.z); m.scale.setScalar(1 + o.hit * .07 + near * .12); m.rotation.set(-.12, 0, 0); }
      m.plate.material = good ? this.gateMat.good : this.gateMat[o.kind];
      if (o.kind === 'weapon') { const w = sim.nextWeapon(), pct = Math.floor(o.hp / o.need * 10); m.label.material.map = this.label('*w' + pct + (w || ''), g => { g.fillStyle = '#0b1a3a'; g.fillRect(24, 88, 208, 26); g.fillStyle = pct >= 8 ? '#8dff5a' : '#ffe04a'; g.fillRect(29, 93, 198 * Math.min(1, pct / 8), 16); this.art(g, 'gun', 128, 46, 94); }); }
      else { const t = this.gateText(o), a = o.kind === 'rate' || o.kind === 'dmg' || o.kind === 'coin'; m.label.material.map = this.label(a ? '*' + o.kind + t : o.kind + t, g => { if (a) { this.art(g, o.kind, 62, 64, 104); outlined(g, t, 168, 68, t.length > 3 ? 56 : 72); } else outlined(g, t, 128, 68, t.length > 4 ? 60 : 96); }); }
    }
    for (; i < this.gatePool.length; i++) this.gatePool[i].visible = false;
  }
  statueGeo(s) { if (s.kind === 'weapon') return this.fineGeo(WEAPONS[s.weapon].id); const k = 'sup' + s.kind; return this.sgeo[k] || (this.sgeo[k] = supply(s.kind)); }
  drawStatue(sim, tm) {
    const on = this.stX !== null; for (let k = 0; k < 2; k++) {
      const s = on && sim.statues[sim.si + k], m = this.stMesh[k]; m.visible = !!s; if (!s) continue;
      const mat = this.stMat[k], sl = k ? 0 : s.slide, back = k ? 1 : sl, grow = 1 + Math.min(3, sim.si + k) * .14; m.geometry = this.statueGeo(s);
      const sc = (s.kind === 'weapon' ? 2.05 : 1.7) * grow; m.scale.setScalar(sc); m.position.set(this.stX + (k ? .25 : sl * .25) + (k ? 0 : Math.sin(tm * 60) * .03 * (s.hit || 0)), .7, STATUE_Z - .7 - back * 2.7); m.rotation.y = (this.stX < 0 ? .22 : -.22);
      mat.u.uA.value.set(1.57, k ? 0 : (s.hit || 0) * .16, 0, 0); mat.u.uReveal.value = k ? 0 : (1 - Math.max(0, s.hp) / s.max) * 1.25;
    }
    const s = on && sim.statues[sim.si]; this.hpM.visible = !!s; if (s) { const id = STATUE_ICON[s.kind] || 'gun', bar = Math.ceil(Math.max(0, s.hp) / s.max * 40), t = fmt(Math.max(1, s.hp)), key = t + id + bar; this.hpM.position.set(this.stX, .35, STATUE_Z + .85); this.hpM.quaternion.copy(this.cam.quaternion); this.hpM.scale.setScalar(1 + (s.hit || 0) * .1); if (key !== this.hpText && this.atlasOk()) { this.hpText = key; const g = this.hpC; g.clearRect(0, 0, 320, 160); g.fillStyle = '#0b1a3a'; g.fillRect(24, 112, 272, 34); g.fillStyle = '#132650'; g.fillRect(31, 119, 258, 20); g.fillStyle = '#ffc22e'; g.fillRect(31, 119, 258 * bar / 40, 20); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(31, 119, 258 * bar / 40, 6); this.art(g, id, 74, 60, 116); outlined(g, t, 206, 64, t.length > 5 ? 50 : t.length > 3 ? 64 : 82); this.hpT.needsUpdate = true; } }
  }
  drawFx(dt, sim) {
    const alive = l => l.filter(p => (p.t -= dt) > 0);
    this.parts = alive(this.parts); for (const p of this.parts) { p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .06) { p.y = .06; p.vy *= -.35; p.vx *= .7; p.vz *= .7; } p.r += dt * 8; DUMMY.position.set(p.x, p.y, p.z); DUMMY.rotation.set(p.r, p.r * .7, 0); DUMMY.scale.setScalar(p.s * Math.min(1, p.t * 4)); this.debris.put(p.c); }
    this.puffs = alive(this.puffs); for (const p of this.puffs) { const k = 1 - p.t / p.T, q = p.add ? this.flash : this.puff; DUMMY.position.set(p.x, p.y + (p.add ? 0 : k * .8), p.z); DUMMY.quaternion.copy(this.cam.quaternion); DUMMY.scale.setScalar(p.s * (p.add ? 1 - k * .5 : .55 + k * .7) * (p.add ? 1 : Math.min(1, p.t / p.T * 2.2))); q.put(p.c, p.add ? 1 - k * .6 : 1); }
    this.bodies = alive(this.bodies); for (const p of this.bodies) { p.vy -= 14 * dt; p.x += p.vx * dt; p.y = Math.max(0, p.y + p.vy * dt); p.z += p.vz * dt; p.r += p.spin * dt; if (p.y === 0) { p.vx *= .8; p.vz *= .8; p.spin *= .8; } const c = p.type === 'ally' ? this.squad : this.crowd(p.type); const rx = p.type === 'giant' ? Math.max(-1.45, p.r) : p.r; c.put(p.x, p.y + .15, p.z, p.s * Math.min(1, p.t * 3.4), 0, p.ph, 0, p.type === 'ally' ? 0 : 2, 0, rx || .01); }
    this.arcs = alive(this.arcs); for (const a of this.arcs) { const dx = a.x2 - a.x, dz = a.z2 - a.z, l = Math.hypot(dx, dz); let px = a.x, pz = a.z, py = .8; for (let i = 1; i <= 3; i++) { const k = i / 3, j = i < 3 ? (Math.random() - .5) * .7 : 0, x = a.x + dx * k + j, z = a.z + dz * k + j * .5, y = .8 + (i < 3 ? (Math.random() - .3) * .7 : 0); DUMMY.position.set((px + x) / 2, (py + y) / 2, (pz + z) / 2); DUMMY.lookAt(x, y, z); DUMMY.scale.set(.07, .07, Math.hypot(x - px, y - py, z - pz)); this.shots.put(0xdfe2ff, 1.2); px = x; py = y; pz = z; } if (l < 9) this.smoke(a.x2, .8, a.z2, 0x8f96ff, .9, .06, true); }
    this.beams = alive(this.beams); for (const q of this.beams) { const [x, y, z] = q.a, [X, Y, Z] = q.b; DUMMY.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2); DUMMY.lookAt(X, Y, Z); const w = q.w * (.4 + q.t / q.T); DUMMY.scale.set(w, w, Math.hypot(X - x, Y - y, Z - z)); this.shots.put(q.c, 1.3); }
    this.rings = alive(this.rings); this.ringPool.forEach((m, i) => { const r = this.rings[i]; m.visible = !!r; if (r) { const k = 1 - r.t / r.T; m.position.set(r.x, r.y, r.z); m.scale.setScalar(r.r * (.15 + .85 * Math.sqrt(k))); m.material.color.set(r.c); m.material.opacity = (1 - k) * .9; } });
    this.planes = this.planes.filter(p => (p.t += dt) < 1.6); for (const p of this.planes) for (const X of p.xs) for (const o of p.xs.length > 1 ? [-.5, .5] : [-1, 0, 1]) { const x = X + o * 2.1, z = 8 - p.t * 42 + Math.abs(o) * 2, y = 6; const box = (a, b, c, sx, sy, sz, col) => { DUMMY.position.set(x + a, y + b, z + c); DUMMY.rotation.set(0, 0, 0); DUMMY.scale.set(sx, sy, sz); this.debris.put(col); }; box(0, 0, 0, .42, .4, 2.3, 0x4b8f55); box(0, 0, -.1, 2.7, .1, .6, 0x3c7746); box(0, .25, .95, .1, .6, .4, 0xffd23f); box(0, 0, .95, 1, .08, .3, 0x3c7746); this.shade(x, z - 1, 2.4, .06); }
    this.joiners = this.joiners.filter(j => (j.t += dt * (j.k || 1.7)) < 1); if (sim) for (const j of this.joiners) { const k = j.t; if (k < 0) continue; if (j.s) { this.squad.put(j.x + (sim.sq.x - j.x) * k, Math.sin(k * Math.PI) * 1.5, j.z * (1 - k), j.s, k * 6.28, 1.57, .6 - k * .6, 0, 0); continue; } this.squad.put(j.x + (sim.sq.x - j.x) * k, .7 + Math.sin(k * Math.PI) * 3.2, STATUE_Z - .7 + (-STATUE_Z + .7) * k, 2.2 - 1.3 * k, k * 9, 1.57, .5 - k * .5, 0, 0); }
  }
  project(x, y, z) { this.v = this.v || new T.Vector3(); this.v.set(x, y, z).project(this.cam); return [(this.v.x + 1) * 360, (1 - this.v.y) * 640]; }
  drawOverlay(dt, sim) {
    const g = this.g;
    if (this.white > 0) { g.globalAlpha = Math.min(1, this.white); g.fillStyle = '#fff'; g.fillRect(0, 0, 720, 1280); g.globalAlpha = 1; this.white -= dt * 2; }
    for (const e of sim.enemies) if (e.type === 'giant' && e.z > -40 && e.hp < e.max) { const [x, y] = this.project(e.x, 4.6, e.z), w = Math.max(54, 128 + e.z * 2); g.fillStyle = '#1c1422'; g.fillRect(x - w / 2 - 4, y - 13, w + 8, 26); g.fillStyle = '#ff4a35'; g.fillRect(x - w / 2, y - 9, w * Math.max(0, e.hp / e.max), 18); outlined(g, fmt(e.hp), x, y + 1, 22, '#fff', '#1c1422', .22); }
    this.texts = this.texts.filter(t => (t.t -= dt) > 0); for (const t of this.texts) { const k = 1 - t.t / t.T, [x, y] = this.project(t.x, t.y, t.z), pop = k < .15 ? .5 + k / .15 * .75 : k < .28 ? 1.25 - (k - .15) / .13 * .25 : 1; g.globalAlpha = Math.min(1, t.t / t.T * 3); outlined(g, t.s, Math.max(20 + t.s.length * t.size * .36 + (t.icon ? t.size * 1.4 : 0), Math.min(700 - t.s.length * t.size * .36, x)), y - k * 70, Math.round(t.size * pop), t.c); if (t.icon) this.art(g, t.icon, Math.max(20 + t.s.length * t.size * .36 + t.size * 1.4, Math.min(700 - t.s.length * t.size * .36, x)) - t.s.length * t.size * .3 - t.size * .85, y - k * 70, t.size * 1.5 * pop); } g.globalAlpha = 1;
    if (sim.sq.n > 0) { const [x, y] = this.project(sim.sq.x, 0, sim.sq.r + .75); outlined(g, sim.sq.n >= 300 ? '300 MAX' : String(sim.sq.n), x, y + 8, 42, '#fff', '#12305e'); }
  }

  // ---- portraits for menus, drawn from the same models ----
  portrait(key, size = 176) {
    this.pcache = this.pcache || {}; const id = key + '@' + size; if (this.pcache[id]) return this.pcache[id];
    const [kind, a, b] = key.split(':'), sc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 30), h = new T.HemisphereLight(0xffffff, 0x99a0c0, 2.1), s = new T.DirectionalLight(0xfff0d8, 2.4); s.position.set(-2, 4, 5); sc.add(h, s);
    let geo, uni = { uTeam: { value: new T.Color(0x2f8df5) }, uSkin: { value: new T.Color(0xf3bd92) } }, y = .68, d = 3.1, ry = .45, boss;
    if (kind === 'hero') { geo = this.heroGeo(+a, b || 'rifle'); y = .8; d = 2.5; ry = .35; } else if (kind === 'weapon') { geo = this.fineGeo(a); uni.uTeam.value.set(WEAPONS.find(w => w.id === a).uniform); ry = .7; } else if (kind === 'gun') { geo = weaponModel(a); uni.uTeam.value.set(WEAPONS.find(w => w.id === a).uniform); geo.computeBoundingBox(); const q = geo.boundingBox; geo.translate(-(q.min.x + q.max.x) / 2, -(q.min.y + q.max.y) / 2, -(q.min.z + q.max.z) / 2); geo.setAttribute('aLimb', new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); y = 0; d = Math.max(q.max.z - q.min.z, (q.max.y - q.min.y) * 1.5) * 2.05 + .25; ry = -1.95; } else if (kind === 'uniform' || kind === 'uniback') { geo = this.fineGeo('rifle', +a); y = .84; d = 3.55; if (kind === 'uniback') ry = Math.PI + .5; uni.uTeam.value.set(UNIFORMS[+a].color || 0x2f8df5); } else if (kind === 'boss') { d = [5.1, 5.7, 5.4, 5.5, 5.6, 4.7, 4.7, 6][+a]; y = [.92, 1.06, .98, .94, 1.04, .88, .86, 1.16][+a]; ry = .12; boss = new BossRig(sc); boss.world(+a); boss.mesh.rotation.y = ry; boss.mesh.visible = true; Object.assign(boss.c, { fl: .3, fr: .15, el: .9, er: .5, sl: .3, sr: .2, ln: .02, wr: -.15, hp: .06, jw: .3, ll: .1, lr: -.1 }); boss.apply(0, 0, 0, 0); } else { const W = WORLDS[+b || 0]; geo = a === 'brute' || a === 'giant' ? giant(a) : enemy(a); uni.uTeam.value.set(W.enemy); uni.uSkin.value.set(W.skin); d = 3.3; ry = .3; }
    const one = boss ? null : new Crowd(sc, geo.clone(), 1, uni, false); if (one) { one.begin(); one.put(0, 0, 0, 1, ry, 1.57, 0, 0, 0); one.end(); } cam.position.set(0, y + (kind === 'gun' ? d * .16 : .35), d); cam.lookAt(0, y, 0);
    const rt = new T.WebGLRenderTarget(size, size, { samples: 4 }); this.r.setRenderTarget(rt); const bg = this.r.getClearAlpha(); this.r.setClearColor(0, 0); this.r.clear(); this.r.render(sc, cam);
    const px = new Uint8Array(size * size * 4); this.r.readRenderTargetPixels(rt, 0, 0, size, size, px); this.r.setRenderTarget(null); this.r.setClearAlpha(bg); rt.dispose(); if (one) { one.mesh.material.dispose(); one.geo.dispose(); } else { boss.mesh.material.dispose(); boss.mesh.customDepthMaterial.dispose(); }
    const c = document.createElement('canvas'); c.width = c.height = size; const q = c.getContext('2d'), im = q.createImageData(size, size);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const f = ((size - 1 - j) * size + i) * 4, t = (j * size + i) * 4, al = px[f + 3]; for (let k = 0; k < 3; k++) { const v = Math.min(1, px[f + k] / Math.max(1, al)); im.data[t + k] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055); } im.data[t + 3] = al; }
    q.putImageData(im, 0, 0); return this.pcache[id] = c;
  }
}
