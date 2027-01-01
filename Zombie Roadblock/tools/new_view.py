import re
s=open('../Hold the Bridge/src/view.js',encoding='utf8').read()
def rep(o,n,c=1):
    global s
    assert s.count(o)>=1,'MISSING '+o[:110]
    s=s.replace(o,n) if c==0 else s.replace(o,n,c)
def cut(a,b,n):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+n+s[j:]
rep("// Three.js presentation: instanced crowds, bridges, water, gates, statues and all hit feedback.","// Three.js presentation: instanced crowds, roads that curve over the horizon, night skies, gates, cocoons and all hit feedback.")
rep("import { soldier, enemy, giant, supply, weaponModel, prop, gateFrame, plinth, VARIANTS } from './models.js';","import { soldier, enemy, giant, supply, weaponModel, prop, gateFrame, plinth, barricade, turretModel, truck, roller, mound, VARIANTS } from './models.js';\nimport { paintSky, groundShader, post } from './world.js';")
rep("import { STATUE_Z, EDGE, FAR } from './sim.js';\nconst T = window.THREE;","""import { STATUE_Z, EDGE, FAR, WALL_Z } from './sim.js';
const T = window.THREE;
// The road ahead curves sideways and drops over the horizon. Every lit or flat material shares this bend; rules and shadows stay straight.
const BEND = { x: 0, y: .004, z: 0, w: 9 };
T.ShaderChunk.fog_pars_vertex = '#define BENT\\n uniform vec4 uBend;\\n' + T.ShaderChunk.fog_pars_vertex;
T.ShaderChunk.project_vertex = T.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', `
#ifdef BENT
  mvPosition = modelMatrix * mvPosition; { float bd = max(0., -mvPosition.z - uBend.w); mvPosition.x += uBend.x * bd * bd + uBend.z * sin(bd * .11) * min(1., bd * .04); mvPosition.y -= uBend.y * bd * bd; } mvPosition = viewMatrix * mvPosition;
#else
  mvPosition = modelViewMatrix * mvPosition;
#endif`);
for (const k of ['basic', 'lambert', 'phong']) T.ShaderLib[k].uniforms.uBend = { value: BEND };
const bent = (x, y, z) => { const d = Math.max(0, -z - BEND.w); return [x + BEND.x * d * d + BEND.z * Math.sin(d * .11) * Math.min(1, d * .04), y - BEND.y * d * d, z]; };""")
# statues -> slime cocoons
rep("rate: 0x8a4df0, dmg: 0xf0562e, coin: 0xf2b41d, weapon: 0x17b890","rate: 0x9a4df0, dmg: 0xf0562e, coin: 0xf2b41d, weapon: 0x4fae1a")
rep("add: 0x1f86f2","add: 0x1f9af2")
rep("replace('#include <begin_vertex>', MOVE(statue) + '\\n vA = iA; vTeam = aTeam; vH = position.y;')","replace('#include <begin_vertex>', MOVE(statue) + (statue ? '\\n { float gl = smoothstep(uReveal - .04, uReveal + .08, position.y); transformed += objectNormal * gl * (.055 + .03 * sin(position.y * 15. + position.x * 11. + uT * 2.2)); }' : '') + '\\n vA = iA; vTeam = aTeam; vH = position.y;')")
rep("varying float vH;')","varying float vH;' + (statue ? ' uniform float uReveal; uniform float uT;' : ''))")
rep("vec3(.42,.23,.115) * (.75 + .5 * dot(diffuseColor.rgb, vec3(.33)))","vec3(.2,.62,.05) * (.7 + .7 * dot(diffuseColor.rgb, vec3(.33)))")
rep("vec3(1.,.75,.25) * smoothstep(.07, 0., abs(vH - uReveal))","(bz > .5 ? vec3(.25,.5,.02) * (rim + pow(max(0., dot(normalize(vNormal), normalize(vec3(-.4,.8,.5)))), 22.) * 1.6) : vec3(0.)) + vec3(.8,1.,.3) * smoothstep(.07, 0., abs(vH - uReveal))")
rep("shininess: 70, specular: 0x6b5138","shininess: 90, specular: 0x6b7a50")
rep("uReveal: { value: 0 }, uA:","uReveal: { value: 0 }, uT: { value: 0 }, uA:")
rep("mat.u.uReveal.value = k ? 0 :","mat.u.uT.value = tm; mat.u.uReveal.value = k ? 0 :")
s=s.replace("0x7a4a2a","0x8be03a")
# dead zombies fade to grey green, not grey blue
rep("vec3(.62,.6,.66), .55)","vec3(.5,.62,.42), .5)")
rep("put(x, y, z, s, ry, phase, flash, state, pose, rx = 0) {","put(x, y, z, s, ry, phase, flash, state, pose, rx = 0, rz = rx * .4) {")
rep("DUMMY.rotation.set(rx, ry, rx * .4)","DUMMY.rotation.set(rx, ry, rz)")
rep("stroke = '#13233f'","stroke = '#1d0d2e'")
# idle legs straight
s=s.replace(", 1.57, 0, 0, 0)",", 0, 0, 0, 0)").replace(": 1.57, 0, 0, 0)",": 0, 0, 0, 0)").replace("0, 1.57, Math.sin(tm * 9)","0, 0, Math.sin(tm * 9)").replace("k * 6.28, 1.57,","k * 6.28, 0,").replace("k * 9, 1.57,","k * 9, 0,").replace("uA.value.set(1.57,","uA.value.set(0,")
# lights
rep("this.scene.add(this.hemi, this.sun, this.sun.target);","this.moonL = new T.DirectionalLight(0x9fb4ff, 1.5); this.moonL.position.set(5, 9, -16); this.scene.add(this.hemi, this.sun, this.sun.target, this.moonL);")
rep("uTeam: { value: new T.Color(0x2f8df5) }, uSkin: { value: new T.Color(0xf3bd92) } };\n    this.foeU","uTeam: { value: new T.Color(0xff8a1f) }, uSkin: { value: new T.Color(0xf3bd92) } };\n    this.foeU")
s=s.replace("0x2f8df5","0xff8a1f")
rep("this.beams = [];\n  }","this.beams = []; this.goo = []; this.intro = null; this.moonK = 0;\n  }")
rep("this.sgeo = {}; this.fgeo = {}; this.hgeo = {}; }","this.sgeo = {}; this.fgeo = {}; this.hgeo = {}; }\n  // Walkers and mini bosses wear the clothes of their world, so they are sculpted again when it changes.\n  reskin() { for (const k in this.crowds) if (k[0] === '@') { const c = this.crowds[k]; this.scene.remove(c.mesh); c.mesh.dispose(); c.geo.dispose(); c.mesh.material.dispose(); delete this.crowds[k]; } }")
# pools: splats, barricade, turret, truck, mounds
rep("    // gates\n","""    const blot = canvasTex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 15, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { const a = i * .7 + (i % 3) * .2, r = 15 + (i * 7 % 5) * 2.4; g.beginPath(); g.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 3 + (i * 5 % 4) * 1.6, 0, 7); g.fill(); } });
    this.splats = new Quads(s, flat, new T.MeshBasicMaterial({ map: blot, transparent: true, opacity: .8, depthWrite: false }), 60); this.splats.mesh.renderOrder = 1;
    this.walls = new Crowd(s, simplify(barricade(), this.geo ? 0 : .05), 10, this.teamU); this.guns = new Crowd(s, turretModel(), 2, this.teamU); this.mounds = new Crowd(s, mound(), 40, this.teamU, false); this.wheels = null;
    this.acid = [0, 1, 2, 3, 4, 5].map(() => { const m = new T.Mesh(new T.CircleGeometry(1, 34).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x8dff2a, transparent: true, opacity: .75, depthWrite: false })), i = new T.Mesh(m.geometry, new T.MeshBasicMaterial({ color: 0x3f9a10, transparent: true, opacity: .8, depthWrite: false })); i.scale.setScalar(.82); i.position.y = .01; m.renderOrder = i.renderOrder = 2; m.add(i); m.visible = false; s.add(m); return m; });
    // gates
""")
rep("plinth.receiveShadow = true;","plinth.receiveShadow = true;") if "plinth.receiveShadow = true;" in s else None
# crowds
cut("  crowd(type, d = 0, v = 0) {","  prep(level, hero)","""  crowd(type, d = 0, v = 0) {
    if (d === 1 && this.geo === 0 && type === 'grunt') v = 0; const own = type === 'grunt' && d < 2 || type === 'champ' || type === 'roller', k = (own ? '@' : '') + type + d + v; if (this.crowds[k]) return this.crowds[k];
    if (type === 'thief') type = 'runner'; const huge = type === 'giant' || type === 'champ', big = huge || type === 'brute', w = Math.max(0, this.world), lod = huge ? [2.1, 1.75, 1.5][this.geo] : d ? [3.7, 3.2, 2.9][this.geo] : [2.7, 2.2, 1.8][this.geo];
    const g = d === 2 ? enemy('lo') : type === 'roller' ? simplify(roller(w), this.geo ? 0 : .08) : simplify(big ? giant(type, w, lod) : enemy(type, lod, v, w), huge ? [.05, .035, 0][this.geo] : (d ? [.17, .125, .09] : [.088, .058, .036])[this.geo]);
    return this.crowds[k] = new Crowd(this.scene, g, d === 2 ? 560 : type === 'grunt' ? 170 : huge ? 8 : type === 'roller' ? 12 : type === 'brute' ? 110 : type === 'turned' ? 16 : 240, big ? this.bossU : this.foeU, d < 1);
  }
""")
rep("if (t !== 'giant') this.crowd(t, 1, v); } } this.crowd('grunt', 2);","if (t !== 'giant' && t !== 'champ') this.crowd(t, 1, v); } } this.crowd('grunt', 2); this.crowd('turned'); this.crowd('runner'); if (level.isBoss) this.crowd('roller'); if (HEROES[hero].id === 'rosa') this.wheel();")
rep("  buildWater() {","  wheel() { return this.wheels || (this.wheels = new Crowd(this.scene, simplify(truck(), this.geo ? 0 : .1), 4, this.teamU)); }\n  buildWater() {")
cut("    this.waterU = {","  deckTex(w)","""    const m = groundShader(BEND); this.waterU = m.uniforms;
    const q = new T.Mesh(new T.PlaneGeometry(190, 110, 48, 44).rotateX(-Math.PI / 2), m); q.position.set(0, -2.6, -34); q.frustumCulled = false; this.scene.add(q); this.water = q;
  }
""")
# deck texture styles
rep("wood = k === 'jungle', plate = k === 'space' || k === 'neon'","wood = k === 'docks' || k === 'carnival', plate = k === 'toxic', road = k === 'suburb' || k === 'city' || k === 'snow'")
rep("g.fillStyle = css(dk, -.2); g.fillRect(0, 0, 512, 512);","g.fillStyle = css(dk, -.2); g.fillRect(0, 0, 512, 512); if (road) { g.fillStyle = css(base); g.fillRect(0, 0, 512, 512); for (let i = 0; i < 700; i++) { g.globalAlpha = R(.04, .16); g.fillStyle = i % 2 ? '#fff' : '#1a1430'; g.fillRect(R(0, 512), R(0, 512), R(2, 6), R(2, 6)); } for (let i = 0; i < 9; i++) { g.globalAlpha = R(.1, .22); g.fillStyle = css(dk, -.06); g.beginPath(); g.ellipse(R(0, 512), R(0, 512), R(30, 80), R(16, 40), R(0, 3), 0, 7); g.fill(); } g.globalAlpha = .55; g.strokeStyle = css(dk, -.2); g.lineWidth = 3; for (let i = 0; i < 6; i++) { let x = R(40, 470), y = R(40, 470); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += R(-40, 40); y += R(-40, 40); g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; if (k !== 'snow') return; }")
rep("const rows = wood ? 8 : 4, rh = 512 / rows;\n      for (let r = 0; r < rows; r++)","const rows = wood ? 8 : 4, rh = 512 / rows;\n      for (let r = 0; r < (road ? 0 : rows); r++)")
i=s.index("      if (k === 'neon') {"); j=s.index("    });\n  }\n  setStage(",i)
s=s[:i]+"""      if (k === 'snow') for (let i = 0; i < 26; i++) { g.globalAlpha = R(.35, .7); g.fillStyle = i % 4 ? '#f2f8ff' : '#cfe4f8'; g.beginPath(); g.ellipse(R(0, 512), R(0, 512), R(24, 80), R(8, 22), R(-.3, .3), 0, 7); g.fill(); }
      if (k === 'toxic') { for (let i = 0; i < 9; i++) { const x = R(0, 512), y = R(0, 512), q = R(8, 26); g.globalAlpha = .85; g.fillStyle = i % 2 ? '#a8f03a' : '#7fd02a'; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + R(-q, q), y + R(-q, q), q * R(.3, .8), 0, 7); g.fill(); } } }
      if (k === 'mall') for (let i = 0; i < 26; i++) { g.save(); g.translate(R(0, 512), R(0, 512)); g.rotate(R(0, 6)); g.globalAlpha = .75; g.fillStyle = ['#ff6fd0', '#ffd23f', '#6fe0ff', '#ffffff'][i % 4]; g.fillRect(-8, -5, 16, 10); g.restore(); }
      if (k === 'carnival') for (let i = 0; i < 40; i++) { g.save(); g.translate(R(0, 512), R(0, 512)); g.rotate(R(0, 6)); g.fillStyle = ['#ff3f6a', '#57d8e8', '#ffd23f', '#9d6bff'][i % 4]; g.fillRect(-7, -3, 14, 6); g.restore(); }
      if (k === 'crypt' || k === 'docks') for (let i = 0; i < 24; i++) { g.globalAlpha = R(.25, .5); g.fillStyle = k === 'crypt' ? '#6a4f9a' : '#4f8a6a'; g.beginPath(); g.ellipse(R(0, 512), Math.floor(R(0, rows)) * rh + R(-5, 5), R(8, 40), R(4, 10), 0, 0, 7); g.fill(); }
"""+s[j:]
# stage
cut("        this.world = wi; this.foeU","    const tex = this.deckTex(W)","""    if (this.world !== wi) this.reskin(); this.world = wi; this.foeU.uTeam.value.set(W.enemy); this.foeU.uSkin.value.set(W.skin); this.bossU.uSkin.value.set(W.bossC); Object.assign(BEND, W.bend); this.dirt = this.moonWas = null;
    if (this.skyT) { this.skyT.dispose(); if (this.skyR) this.skyR.dispose(); } this.skyR = null; this.skyT = this.scene.background = paintSky(W, wi, false); this.scene.fog = new T.Fog(W.fog, 30, 72); this.scene.fog.color.lerp(COL.set(W.sky), .25); this.fogA = this.scene.fog.color.clone();
    const low = W.ground === 1 || W.ground === 4 ? -2.6 : -.42; this.low = low; this.water.position.y = low; const U = this.waterU; U.uK.value = W.ground; U.uA.value.set(W.land); U.uB.value.set(W.land2); U.uG.value.set(W.glow); U.uF.value.copy(this.fogA);
    this.hemi.color.set(0xd6d4ff); this.hemi.groundColor.set(W.land2).lerp(COL.set(0x7a6fa8), .55); this.hemi.intensity = 1.75; this.sun.intensity = 1.95; this.sun.color.set(0xffe6c4); this.moonL.color.set(W.glow).lerp(COL.set(0xaebcff), .5);
""")
rep("new T.BoxGeometry(w, h, l)","new T.BoxGeometry(w, h, l, 1, 1, Math.ceil(l / 2))")
rep("const posts = []; const L = 64, bridge","const posts = [], lamps = [], lines = []; const L = 64, bridge")
rep("new T.CylinderGeometry(.065, .065, L, 8).rotateX","new T.CylinderGeometry(.065, .065, L, 6, 32).rotateX")
rep("for (let z = EDGE - 5; z > EDGE - L; z -= 11) { const p","for (let z = EDGE - 1.6; z > EDGE - L; z -= 2.6) lines.push([x, z]); if (low > -1) return; for (let z = EDGE - 5; z > EDGE - L; z -= 11) { const p")
rep("for (let z = EDGE; z > EDGE - L; z -= 2.6) posts.push([x + s * w / 2, z]); }","{ let n = 0; for (let z = EDGE; z > EDGE - L; z -= 2.6) (n++ % 4 === 1 && Math.abs(x + s * w / 2) > 4 ? lamps : posts).push([x + s * w / 2, z, s]); } }")
i=s.index("    const pb = new Sculpt([4.5"); j=s.index("    // plaza trim",i)
s=s[:i]+"""    const glowM = this.glowMat(), put = (geo, list, cast, k = 1) => { if (!list.length) return; const m = new T.InstancedMesh(geo, glowM, list.length); m.castShadow = cast; list.forEach(([x, z, r], i) => { DUMMY.position.set(x, 0, z); DUMMY.rotation.set(0, r > 0 ? Math.PI : 0, 0); DUMMY.scale.setScalar(k * (z === EDGE ? 1.3 : 1)); DUMMY.updateMatrix(); m.setMatrixAt(i, DUMMY.matrix); }); m.frustumCulled = false; this.stage.add(m); };
    const pl = [4.5, 3.2, 2.4][this.geo], ps = [.16, .1, .05][this.geo]; put(simplify(post(W, 0, pl), ps), posts, true); put(simplify(post(W, 1, pl), ps), lamps, true);
    if (this.geo) { const pool = new T.InstancedMesh(new T.PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.softT.clone(), color: W.glow, transparent: true, opacity: .34, depthWrite: false, blending: T.AdditiveBlending }), lamps.length || 1); lamps.forEach(([x, z, r], i) => { DUMMY.position.set(x - r * .9, .035, z); DUMMY.rotation.set(0, 0, 0); DUMMY.scale.setScalar(1); DUMMY.updateMatrix(); pool.setMatrixAt(i, DUMMY.matrix); }); pool.frustumCulled = false; pool.count = lamps.length; this.stage.add(pool); }
    if (['suburb', 'city', 'snow', 'mall'].includes(W.prop)) { const ln = new T.InstancedMesh(new T.PlaneGeometry(.16, 1.25).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: W.prop === 'suburb' ? 0xffe27a : 0xe8e4ff, transparent: true, opacity: .6, depthWrite: false }), lines.length); lines.forEach(([x, z], i) => { DUMMY.position.set(x, .03, z); DUMMY.rotation.set(0, 0, 0); DUMMY.scale.setScalar(1); DUMMY.updateMatrix(); ln.setMatrixAt(i, DUMMY.matrix); }); ln.frustumCulled = false; this.stage.add(ln); }
"""+s[j:]
rep("this.plinth.material.color.set(W.deck).lerp(COL.set(0xffffff), .25);","")
i=s.index("    const mat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30"); j=s.index("    for (const v of [0, 1]) { const list",i)
gm=s[i:j].replace("    const mat = ","    const mat = ").rstrip()
s=s[:i]+"    const mat = glowM;\n"+s[j:]
rep("DUMMY.position.set(x, -2.7, z); DUMMY.rotation.set(0, r % .9, 0); DUMMY.scale.setScalar(k * 1.15);","DUMMY.position.set(x, low - .06, z); DUMMY.rotation.set(0, (x < 0 ? .5 : -.5) + (r % .6 - .3), 0); DUMMY.scale.setScalar(k * 1.2);")
rep("s * (8.6 + ((i * 7 + v * 5) % 5) * 1.5)","s * (9.3 + ((i * 7 + v * 5) % 5) * 1.7)")
rep("  setUniform(i) {","  glowMat() {\n"+gm+"\n    return mat;\n  }\n  setUniform(i) {")
rep("const flat = new T.PlaneGeometry(1, 1);","this.softT = soft; const flat = new T.PlaneGeometry(1, 1);")
# effects
rep("case 'die': { const e = ev.e; this.body(e, ev.contact);","case 'die': { const e = ev.e; if (e.type === 'turned' || e.type === 'roller') break; this.body(e, ev.contact); if (Math.random() < .3 || e.d.big) this.splat(e.x, e.z, e.d.big ? 3.4 : .9 + Math.random() * .7); if (e.type === 'bomber') this.ring(e.x, e.z, 2, 0xffa02e, .3);")
rep("this.bit(e.x, .6, e.z, W.enemy, e.d.big ? 26 : 2,","this.bit(e.x, .6, e.z, Math.random() < .6 ? W.skin : W.enemy, e.d.big ? 26 : 3,")
rep("if (Math.random() < .3) this.smoke(e.x, .4, e.z, 0xffffff, .9, .35); break; }","if (Math.random() < .3) this.smoke(e.x, .4, e.z, W.skin, 1, .3); break; }")
rep("      case 'boom': this.shake","""      case 'cured': this.ring(ev.x, ev.z, 2, 0x7dff9a, .5); for (let i = 0; i < 7; i++) this.smoke(ev.x + (Math.random() - .5), .3 + Math.random() * 1.6, ev.z, i % 2 ? 0xb8ffc8 : 0xffffff, .9, .4, true); this.joiners.push({ t: 0, x: ev.x, z: ev.z, s: 1.1, k: 2 }); this.text('+' + ev.n, ev.x, 2.2, ev.z, '#7dff9a', 46, .9, 'cure'); break;
      case 'rollerDown': this.bit(ev.x, .7, ev.z, [0x9a6a3c, 0xffd23f, 0x4fae2a, 0xe8342f, 0xf4faff, 0x8a5a3a, 0x2a2638, 0xeadfca][this.world], 14, 6, .26); this.ring(ev.x, ev.z, 2.6, 0xffffff, .35); this.smoke(ev.x, .5, ev.z, 0xffffff, 2, .4); if (ev.hit) this.shake = Math.max(this.shake, .5); break;
      case 'spike': this.wallHit = 1; this.bit(ev.x, .6, ev.z, 0xc08a50, ev.big ? 14 : 3, 4, .16); if (ev.big) this.shake = Math.max(this.shake, .4); break;
      case 'mend': this.wallUp = 1; if (sim.bar.max) for (let i = 0; i < 6; i++) this.smoke((i - 2.5) * 2, .5, WALL_Z, 0xffe0a0, 1.6, .4, true); break;
      case 'moon': this.moonK = Math.max(this.moonK, .001); this.shake = Math.max(this.shake, .5); break;
      case 'dig': this.bit(ev.x, .1, ev.z, 0x7a5a48, 7, 4, .16); this.smoke(ev.x, .2, ev.z, 0xb09080, 1.5, .4); break;
      case 'scream': for (let i = 0; i < 3; i++) this.ring(ev.x, ev.z, 2 + i * 1.3, i % 2 ? 0xffffff : 0xff8af0, .35 + i * .13, .7); break;
      case 'turret': { const a = this.gunAt(ev.i); this.gunK = this.gunK || []; this.gunK[ev.i] = 1; this.gunR = this.gunR || []; this.gunR[ev.i] = Math.atan2(ev.x - a[0], ev.z - a[1]); this.beams.push({ a: [a[0], .95, a[1]], b: [ev.x, .6, ev.z], t: .08, T: .08, c: 0xffd86a, w: .06 }); this.smoke(ev.x, .6, ev.z, 0xffc04a, .7, .12, true); break; }
      case 'champ': break;
      case 'boom': this.shake""")
rep("case 'splat': this.bit(ev.x, .2, 0, 0xff5fa8, 7, 3, .14); break;","case 'splat': this.bit(ev.x, .2, 0, 0x9dff3a, ev.big ? 22 : 7, ev.big ? 6 : 3, ev.big ? .24 : .14); this.splat(ev.x, 0, ev.big ? 3.4 : 1.2); if (ev.big) { this.ring(ev.x, 0, 3.4, 0xb8ff5a, .4); this.shake = Math.max(this.shake, .4); } break;")
rep("case 'bossRoar': case 'rage': {","case 'bossRoar': case 'rage': { if (ev.type === 'rage') this.splat(ev.e.x, ev.e.z, 6);")
rep("if (h.id === 'sarge') this.planes.push({ t: 0, xs: sim.strikeX || [0] }); if (h.id === 'nika')","if (h.id === 'doc') for (const [x, z] of sim.cureSpots || []) { this.ring(x, z, 1.6, 0x7dff9a, .6); this.joiners.push({ t: -Math.random() * .4, x, z, s: 1.1, k: 1.3 }); for (let i = 0; i < 3; i++) this.smoke(x, .4 + i * .5, z, 0xa8ffb8, 1.2, .5, true); } if (h.id === 'rosa') this.shake = Math.max(this.shake, .5); if (h.id === 'scoops')")
rep("  gateText(g) {","  splat(x, z, s) { if (this.goo.length > 54) this.goo.shift(); this.goo.push({ x, z, s, r: Math.random() * 6, t: 4 }); }\n  gunAt(i) { return [i ? -5.7 : 5.7, -5.3]; }\n  gateText(g) {")
rep("naturalWidth / 8; if","naturalWidth / 8; if")
# frame lists
s=s.replace("for (const k in this.gad) this.gad[k].begin(); this.sack.begin(); for (const q of [this.shadow,","for (const k in this.gad) this.gad[k].begin(); this.sack.begin(); for (const q of [this.walls, this.guns, this.mounds]) q.begin(); if (this.wheels) this.wheels.begin(); for (const m of this.acid) m.visible = false; for (const q of [this.splats, this.shadow,")
s=s.replace("for (const k in this.gad) this.gad[k].end(); this.sack.end(); for (const q of [this.shadow,","for (const k in this.gad) this.gad[k].end(); this.sack.end(); for (const q of [this.walls, this.guns, this.mounds]) q.end(); if (this.wheels) this.wheels.end(); for (const q of [this.splats, this.shadow,")
rep("if (this.bossNext !== undefined && this.mode === 'play' && dt < .05) { bossPrep(this.bossNext, 4); }","if (this.bossNext !== undefined && this.mode === 'play' && dt < .05) { bossPrep(this.bossNext, 4); } else if (this.mode === 'menu' && meta && meta.boss !== undefined && this.geo && !bossReady(meta.boss)) bossPrep(meta.boss, 5); this.moonlight(dt, sim);")
rep("import { BossRig, BOSS_GLOW, bossPrep, bossShot }","import { BossRig, BOSS_GLOW, bossPrep, bossReady, bossShot }")
# camera
cut("  placeCamera(dt, sim, meta) {","  shade(x, z, s","""  placeCamera(dt, sim, meta) {
    const k = this.mode === 'menu' ? 0 : 1; this.camK += (k - this.camK) * Math.min(1, dt * 3.2); const q = this.camK * this.camK * (3 - 2 * this.camK), mix = (a, b) => a + (b - a) * q;
    const sx = sim ? sim.sq.x * .16 : 0, sh = this.shake * this.shake * .55, J = () => (Math.random() - .5) * sh, p = [mix(1.1 * Math.sin(this.time * .25), sx), mix(3.7, 15), mix(11.4, 12.6)], l = [mix(0, sx * .6), mix(.62, 0), mix(0, -9)]; let f = mix(38, 47);
    const I = this.intro; if (I) { I.t += dt; const e = I.e, a = Math.min(1, I.t / .45), b = Math.min(1, Math.max(0, (I.T - I.t) / .4)), m = Math.min(a, b), u = m * m * (3 - 2 * m), s = e.d.scale, [bx, by, bz] = bent(e.x, 0, e.z), sw = Math.sin(I.t * .5) * 1.2, to = [bx * .8 + sw, by + s * .55, bz + s * 2.35], at = [bx, by + s * .74, bz]; for (let i = 0; i < 3; i++) { p[i] += (to[i] - p[i]) * u; l[i] += (at[i] - l[i]) * u; } f += (40 - f) * u; if (I.t >= I.T) this.intro = null; }
    this.cam.position.set(p[0] + J(), p[1] + J(), p[2] + J()); this.cam.lookAt(l[0], l[1], l[2]); if (Math.abs(this.cam.fov - f) > .01) { this.cam.fov = f; this.cam.updateProjectionMatrix(); }
    const bg = this.scene.background; if (bg && bg.isTexture) { this.v = this.v || new T.Vector3(); let hy = -9; for (const z of [-30, -38, -46, -54]) { const [x, y] = bent(0, 0, z); this.v.set(x, y - .4, z).project(this.cam); if (this.v.z < 1) hy = Math.max(hy, this.v.y); } if (this.low !== undefined) { const h = Math.max(-.6, Math.min(1, hy)); bg.offset.set((this.cam.position.x * .012), .5 * (1 - bg.repeat.y) + .0 - h * .5 * bg.repeat.y); } }
  }
  // Blood Moon: the last waves of some levels turn the whole night red.
  moonlight(dt, sim) {
    const on = sim && sim.moonOn && this.mode === 'play'; if (!on && !this.moonK) return; this.moonK = Math.max(0, Math.min(1, this.moonK + (on ? dt * .8 : -dt * 3))); const k = this.moonK, W = WORLDS[this.world]; if (this.world < 0) return;
    if (on && k > .5 && this.moonWas !== 1) { this.moonWas = 1; this.white = Math.max(this.white, .35); this.skyR = this.skyR || paintSky(W, this.world, true); this.scene.background = this.skyR; } if (!on && this.moonWas === 1) { this.moonWas = 0; this.scene.background = this.skyT; }
    this.scene.fog.color.copy(this.fogA).lerp(COL.set(0x8a1a2a), k * .75); this.waterU.uF.value.copy(this.scene.fog.color); this.hemi.color.set(0xd6d4ff).lerp(COL.set(0xff9a8a), k * .6); this.moonL.color.set(W.glow).lerp(COL.set(0xaebcff), .5).lerp(COL.set(0xff2a2a), k * .85); this.moonL.intensity = 1.5 + k * 1.3;
  }
""")
# menu
i=s.index("    const spots = [[-1.25"); j=s.index("  drawSim(dt, sim, meta) {",i)
s=s[:i]+"""    const spots = [[-1.25, .9], [1.25, .9], [-.7, -.2], [.7, -.2], [-1.9, -.3], [1.9, -.3], [0, -1.1], [-1.3, -1.3], [1.3, -1.3]]; spots.forEach(([x, z], i) => { this.squad.put(x, Math.max(0, Math.sin(tm * 2.4 + i * 1.7) - .82) * .5, z, 1.08, Math.sin(tm * .7 + i) * .15, 0, 0, 0, 0); this.shade(x, z, 1.1); });
    for (let i = 0; i < 8; i++) this.walls.put((i - 3.5) * 1.5, 0, -4.4 + Math.abs(i - 3.5) * .22, 1.12, (i - 3.5) * -.05, 0, 0, 0, 0); for (const i of [0, 1]) { this.guns.put(i ? -3.3 : 3.3, 0, -1.6, 1.15, Math.PI + Math.sin(tm * .8 + i * 2) * .5, 0, 0, 0, 0); this.shade(i ? -3.3 : 3.3, -1.6, 1.4); }
    const amp = meta.boss !== undefined && this.geo && bossReady(meta.boss); for (let i = 0; i < 84; i++) { const c = i % 9, r = Math.floor(i / 9), x = (c - 4) * .84 + (r % 2) * .4, z = -7.4 - r * 1.05; if (amp && Math.abs(x) < 2 && r > 3) continue; this.crowd('grunt', r > 4 ? 1 : 0, (i * 7 + r) % VARIANTS).put(x, 0, z + Math.sin(tm * .8 + i) * .15, 1.15, Math.sin(tm * .5 + i) * .15, tm * 2.6 + i * 1.3, 0, 0, .12 * Math.sin(tm * 2 + i)); this.shade(x, z, .85); }
    if (amp) { this.menuT = this.menuW === meta.boss ? Math.min(1, this.menuT + .014) : 0; if (this.menuW !== meta.boss) { this.menuW = meta.boss; this.menuE = { x: 0, z: -13, act: null, flash: 0, rage: false, d: ENEMIES.boss }; } const e = this.menuE, r = this.rig, k = this.menuT, u = 1 - Math.pow(1 - k, 3); if (r.on !== meta.boss) { this.dressBoss(meta.boss); r.e = null; } const cyc = tm % 9; e.act = cyc < 1.7 && k === 1 ? { a: 'roar', t: cyc, T: 1.7 } : null; r.mesh.visible = true; r.live(e, Math.min(.033, this.dtm || .016), tm, 0, false); r.mesh.position.set(0, -6 * (1 - u), -13); r.mesh.rotation.y = Math.sin(tm * .4) * .14; r.size(3.9); this.shade(0, -13, 5); }
  }
"""+s[j:]
rep("this.time += dt; const tm","this.dtm = dt; this.time += dt; const tm")
# sim drawing
rep("const x = sq.x + Math.cos(a) * r, z = Math.sin(a) * r; this.gad.saw","const x = sq.x + Math.cos(a) * r, z = Math.sin(a) * r; this.gad.saw") if "const x = sq.x + Math.cos(a) * r, z = Math.sin(a) * r; this.gad.saw" in s else None
rep("e.z < this.near && e.type !== 'giant' && e.type !== 'boss' ? 1 : 0","e.z < this.near && !e.d.big && e.type !== 'roller' && e.type !== 'turned' ? 1 : 0")
s=s.replace("e.type === 'giant' && e.swing ? 0 : e.type === 'giant' && e.charge ? 8","e.d.big && e.swing ? 0 : e.d.big && e.charge ? 8")
rep("e.loose || e.rush ? 13","e.loose || e.rush || e.haste > 0 ? 12")
rep("      let pose = e.hidden ? -1 :","""      if (e.hidden) { this.mounds.put(e.x, Math.sin(tm * 14 + e.id) * .03, e.z, 1.15, e.id, 0, 0, 0, 0); if (Math.random() < .12) this.bit(e.x, .2, e.z, 0x7a5a48, 1, 2.4, .12); continue; }
      if (e.type === 'roller') { c.put(e.x, .64, e.z, 1.15, 0, 0, e.flash, frozen, 0, e.z * 1.6 || .01, 0); this.shade(e.x, e.z, 1.9); if (Math.random() < .3) this.smoke(e.x, .2, e.z - .7, 0xe0d8e8, 1, .3); continue; }
      let pose =""")
rep("      if (e.type === 'giant') {\n        const w = e.swing;","      if (e.d.big) {\n        const w = e.swing;")
rep("c.put(e.x, 0, e.z, e.d.scale * (e.d.big ? 1 : 1.17)","if (e.type === 'turned' && e.rise > 0) lean = -e.rise * 1.2; if (e.haste > 0 && Math.random() < .1) this.smoke(e.x, 1, e.z, 0xff8af0, .8, .2, true); c.put(e.x, e.rise > 0 ? -e.rise * .9 : 0, e.z, e.d.scale * (e.d.big ? 1 : 1.17)")
rep("this.debris.put(0xff5fa8); this.shade(s.tx","this.debris.put(0x9dff3a); this.shade(s.tx")
rep("    this.drawGates(sim); this.drawStatue(sim, tm);","""    this.drawGates(sim); this.drawStatue(sim, tm);
    // the roadblock itself: planks fly off as it wears down
    const bar = sim.bar; if (bar.max) { this.wallHit = Math.max(0, (this.wallHit || 0) - dt * 7); const hp = bar.n / bar.max, up = Math.ceil(hp * 9); for (let i = 0; i < 9; i++) { const o = (i * 4) % 9, x = (i - 4) * 1.46; if (o >= up) { this.walls.put(x, -.42, WALL_Z + .3, 1, .3 * (i % 3 - 1), 0, 0, 0, 0, 1.25, .2 * (i % 2 ? 1 : -1)); continue; } this.walls.put(x, 0, WALL_Z + Math.sin(tm * 50 + i) * .05 * this.wallHit, 1.05, (i % 2 ? .06 : -.05), 0, this.wallHit * .25, 0, 0); this.shade(x, WALL_Z, 1.8); } }
    const tn = sim.stats.turret ? sim.stats.turret >= .155 ? 2 : 1 : 0; for (let i = 0; i < tn; i++) { const [x, z] = this.gunAt(i), k = this.gunK = this.gunK || []; k[i] = Math.max(0, (k[i] || 0) - dt * 8); const R = this.gunR && this.gunR[i] !== undefined ? this.gunR[i] : Math.PI; this.gunC = this.gunC || [Math.PI, Math.PI]; let d = R - this.gunC[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); this.gunC[i] += d * Math.min(1, dt * 14); this.guns.put(x - Math.sin(R) * k[i] * .12, 0, z - Math.cos(R) * k[i] * .12, 1.3, this.gunC[i], 0, 0, 0, 0); this.shade(x, z, 1.5); }
    this.acid.forEach((m, i) => { const p = sim.pools[i]; m.visible = !!p; if (!p) return; const k = Math.min(1, (p.T - p.t) * 5, p.t * 2.5), w = 1 + Math.sin(tm * 5 + i) * .03; m.position.set(p.x, .05, 0); m.scale.set(p.r * k * w, 1, p.r * k / w); m.children[0].material.color.set(Math.sin(tm * 8) > 0 ? 0x3f9a10 : 0x4aae16); if (Math.random() < .4) { const a = Math.random() * 6.28, r = Math.random() * p.r * .8; this.smoke(p.x + Math.cos(a) * r, .15, Math.sin(a) * r, 0xd8ff7a, .5, .3, true); } });
    if (sim.trucks.length) { const c = this.wheel(); for (const t of sim.trucks) { c.put(t.x, Math.abs(Math.sin(t.z * 1.4)) * .22, t.z, 1.15, Math.PI, 0, 0, 0, 0, .001 + Math.sin(t.z * 1.4) * .05, 0); this.shade(t.x, t.z, 5); this.shake = Math.max(this.shake, .28); for (let i = 0; i < 2; i++) this.smoke(t.x + (Math.random() - .5) * 2.6, .3, t.z + 2 + Math.random(), 0xd8d0e0, 1.8, .5); this.smoke(t.x, 1.4, t.z - 3.2, 0xfff0b0, 2.6, .05, true); } }""")
rep("  dressBoss() { // geometry, colours and projectile for this world's boss\n    const r = this.rig; if (r.on === this.world) return; r.on = this.world; r.world(this.world); const g = bossShot(this.world);","  dressBoss(w = this.world) { // geometry, colours and projectile for this world's boss\n    const r = this.rig; if (r.on === w) return; r.on = w; r.world(w); const g = bossShot(w);")
rep("if (r.w === 6) q.rotation.set(-Math.cos(j * Math.PI) * .7 + .4, 0, 0); else ","")
rep("if (m.a === 'barrage') {","if (m.a === 'pool') { if (k < .5) continue; const j = (k - .5) / .5, x = m.bx + (m.x - m.bx) * j, z = m.bz * (1 - j), y = 5 * (1 - j) + Math.sin(j * Math.PI) * 3; for (let i = 0; i < 3; i++) this.smoke(x + (Math.random() - .5) * .8, y + (Math.random() - .5) * .8, z, i ? 0x8dff2a : 0xd8ff7a, 1.8, .22, i === 2); if (Math.random() < .5) this.bit(x, y, z, 0x8dff2a, 1, 2, .2); } else if (m.a === 'barrage') {")
rep("    const alive = l => l.filter(p => (p.t -= dt) > 0);","    const alive = l => l.filter(p => (p.t -= dt) > 0), W = WORLDS[Math.max(0, this.world)];\n    this.goo = alive(this.goo); this.dirt = this.dirt || '#' + new T.Color(W.skin).lerp(COL.set(0x4f9a1a), .6).getHexString(); for (const p of this.goo) { DUMMY.position.set(p.x, .03, p.z); DUMMY.rotation.set(0, p.r, 0); DUMMY.scale.set(p.s * Math.min(1, p.t), 1, p.s * Math.min(1, p.t)); this.splats.put(this.dirt); }")
rep("p.type === 'giant' ? Math.max(-1.45, p.r)","p.type === 'giant' || p.type === 'champ' ? Math.max(-1.45, p.r)")
i=s.index("    this.planes = this.planes.filter"); j=s.index("    this.joiners = this.joiners.filter",i); s=s[:i]+s[j:]
rep("this.texts = []; this.planes = []; ","this.texts = []; ")
rep("project(x, y, z) { this.v = this.v || new T.Vector3(); this.v.set(x, y, z)","project(x, y, z) { this.v = this.v || new T.Vector3(); [x, y, z] = bent(x, y, z); this.v.set(x, y, z)")
rep("if (e.type === 'giant' && e.z > -40 && e.hp < e.max)","if (e.type === 'giant' && !this.intro && e.z > -40 && e.hp < e.max)")
rep("if (sim.sq.n > 0) { const [x, y]","if (sim.sq.n > 0 && !this.intro) { const [x, y]")
s=s.replace("'#12305e'","'#5a1f0a'").replace("'#0b1a3a'","'#1a0d2b'").replace("'#132650'","'#2b1a48'").replace("'#1c1422'","'#1a0d2b'").replace("g.fillStyle = '#ffc22e'; g.fillRect(31","g.fillStyle = '#8be03a'; g.fillRect(31")
rep("d = [5.1, 5.7, 5.4, 5.5, 5.6, 4.7, 4.7, 6][+a]; y = [.92, 1.06, .98, .94, 1.04, .88, .86, 1.16][+a]; ry = .12;","d = [4.6, 4.7, 4.8, 5.0, 4.9, 4.8, 4.9, 5.7][+a]; y = [.94, 1.0, 1.0, 1.08, 1.0, 1.0, 1.0, 1.18][+a]; ry = .12;")
rep("fl: .3, fr: .15, el: .9, er: .5, sl: .3, sr: .2, ln: .02, wr: -.15","fl: .3, fr: .15, el: .9, er: .5, sl: .3, sr: .34, ln: .02, wr: -.3")
rep("geo = a === 'brute' || a === 'giant' ? giant(a) : enemy(a);","geo = a === 'brute' || a === 'giant' || a === 'champ' ? giant(a, +b || 0) : enemy(a, 1, 0, +b || 0);")
open('src/view.js','w',encoding='utf8',newline='\n').write(s)
b=open('src/boss.js',encoding='utf8').read()
if 'bossReady' not in b: b=b.replace("export const bossGeo","export const bossReady = w => !!cache[w];\nexport const bossGeo",1); open('src/boss.js','w',encoding='utf8',newline='\n').write(b)
# --- polish pass 1 ---
s=open('src/view.js',encoding='utf8').read()
rep("for (let i = 0; i < 6; i++) { let x = R(40, 470), y = R(40, 470); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += R(-40, 40); y += R(-40, 40); g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1;","""for (let i = 0; i < 4; i++) { let x = R(80, 430), y = R(80, 430), a = R(0, 6.28); for (const [w0, l, off] of [[4, 11, 0], [2, 6, 1]]) { let X = x, Y = y, A = a + off; g.lineWidth = w0; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X, Y); for (let j = 0; j < l; j++) { A += R(-.55, .55); X += Math.cos(A) * R(8, 20); Y += Math.sin(A) * R(8, 20); g.lineTo(X, Y); } g.stroke(); } } g.globalAlpha = 1;
        { const x = 390, y = 130; g.fillStyle = css(dk, -.16); g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill(); g.fillStyle = css(dk, .02); g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); g.fillStyle = css(dk, -.14); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.hypot(i, j) < 2.6) g.fillRect(x + i * 11 - 4, y + j * 11 - 4, 8, 8); g.globalAlpha = .35; g.fillStyle = css(base, .07); g.fillRect(60, 300, 130, 96); g.fillStyle = css(dk, -.04); g.fillRect(66, 306, 118, 84); g.globalAlpha = 1; }""")
rep("gunAt(i) { return [i ? -5.7 : 5.7, -5.3]; }","gunAt(i) { return [i ? -2.3 : 2.3, -5.9]; }")
rep("r.mesh.position.set(0, -6 * (1 - u), -13);","r.mesh.position.set(0, -.5 - 6 * (1 - u), -17);"); rep("r.size(3.9); this.shade(0, -13, 5);","r.size(2.95); this.shade(0, -17, 4);"); rep("z: -13, act: null","z: -17, act: null")
open('src/view.js','w',encoding='utf8',newline='\n').write(s)
# --- polish pass 2 ---
s=open('src/view.js',encoding='utf8').read()
rep("s = e.d.scale, [bx, by, bz] = bent(e.x, 0, e.z),","s = e.d.scale, bx = e.x, by = 0, bz = e.z, wb = WORLDS[this.world].bend,")
rep("f += (40 - f) * u; if (I.t >= I.T) this.intro = null; }","f += (40 - f) * u; const flat = I.t >= I.T ? 1 : 1 - u; BEND.x = wb.x * flat; BEND.y = wb.y * flat; BEND.z = wb.z * flat; if (I.t >= I.T) this.intro = null; }")
rep("for (const z of [-30, -38, -46, -54]) {","const cz = Math.min(0, this.cam.position.z - 12); for (const z of [cz - 30, cz - 38, cz - 46, cz - 54]) {")
rep("outlined(g, sim.sq.n >= 300 ? '300 MAX' : String(sim.sq.n), x, y + 8,","const t = sim.sq.n >= 300 ? '300 MAX' : String(sim.sq.n); outlined(g, t, sim.stats.hero >= 0 && y > 1060 ? Math.min(x, 536 - t.length * 13) : x, y + 8,")
rep("r.mesh.position.set(0, -.5 - 6 * (1 - u), -17);","{ const [hx, hy] = bent(0, 0, -17); r.mesh.position.set(-hx, -hy - .4 - 6 * (1 - u), -17); }"); rep("r.size(2.95)","r.size(2.2)")
open('src/view.js','w',encoding='utf8',newline='\n').write(s)
# --- polish pass 3 ---
s=open('src/view.js',encoding='utf8').read()
rep("prep(level, hero) { this.regeo(); ","prep(level, hero) { ")
rep("  setStage(wi, layout, lanes) {\n","  setStage(wi, layout, lanes) {\n    this.regeo();\n")
rep("-hy - .4 - 6 * (1 - u), -17","-hy - .5 - 6 * (1 - u), -17"); rep("r.size(2.2)","r.size(1.8)")
rep("[4.6, 4.7, 4.8, 5.0, 4.9, 4.8, 4.9, 5.7][+a]","[5.5, 5.4, 5.4, 5.5, 5.5, 5.5, 5.4, 6.3][+a]")
open('src/view.js','w',encoding='utf8',newline='\n').write(s)
