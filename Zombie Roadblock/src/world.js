// The painted night: skies with a moon and a skyline for every world, one ground shader with five surfaces, and roadside posts.
import { Sculpt } from './sculpt.js';
const T = window.THREE, PI = Math.PI;
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const css = c => '#' + new T.Color(c).getHexString(), mixc = (a, b, k) => css(new T.Color(a).lerp(new T.Color(b), k));

// The horizon sits in the middle of the picture; the camera slides the picture so it always meets the ground.
export function paintSky(W, wi, red) {
  const w = 720, h = 1280, H = 640, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), R = rnd(77 + wi * 31), fog = red ? 0x8a1a2a : W.fog, sky = red ? 0x2a0612 : W.sky, glow = red ? 0xff5a4a : W.glow;
  const q = g.createLinearGradient(0, H - 420, 0, H); q.addColorStop(0, css(sky)); q.addColorStop(.55, mixc(sky, fog, .45)); q.addColorStop(1, mixc(fog, glow, .16)); g.fillStyle = q; g.fillRect(0, 0, w, H); g.fillStyle = css(new T.Color(fog).lerp(new T.Color(sky), .25)); g.fillRect(0, H, w, H);
  for (let i = 0; i < 90; i++) { g.globalAlpha = .25 + R() * .7; g.fillStyle = i % 6 ? '#fff' : css(glow); const s = 1 + R() * 2.4; g.beginPath(); g.arc(R() * w, H - 60 - R() * 420, s, 0, 7); g.fill(); } g.globalAlpha = 1;
  // moon with a wide halo, craters and thin cloud
  const mx = wi % 2 ? 214 : 506, my = H - 150, mr = red ? 98 : 74, m = red ? '#ff6a4a' : '#fff4d0', ha = g.createRadialGradient(mx, my, mr * .7, mx, my, mr * 3.6); ha.addColorStop(0, red ? 'rgba(255,90,60,.7)' : 'rgba(255,240,200,.5)'); ha.addColorStop(1, 'rgba(255,220,180,0)'); g.fillStyle = ha; g.fillRect(0, 0, w, H);
  const mg = g.createRadialGradient(mx - mr * .3, my - mr * .3, mr * .2, mx, my, mr); mg.addColorStop(0, red ? '#ffb08a' : '#ffffff'); mg.addColorStop(1, m); g.fillStyle = mg; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.fillStyle = red ? 'rgba(150,20,20,.35)' : 'rgba(200,170,130,.35)'; for (const [x, y, r] of [[-.35, -.2, .2], [.25, .1, .26], [-.1, .45, .15], [.45, -.4, .12], [-.55, .3, .1]]) { g.beginPath(); g.arc(mx + x * mr, my + y * mr, r * mr, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { g.globalAlpha = .1 + R() * .14; g.fillStyle = mixc(fog, 0xffffff, .25); const x = R() * w, y = H - 40 - R() * 230; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + (j - 2) * 42, y + Math.sin(j) * 6, 60, 11 + R() * 9, 0, 0, 7); g.fill(); } } g.globalAlpha = 1;
  // two rows of silhouettes, the far one hazier
  for (const far of [1, 0]) { const col = mixc(sky, fog, far ? .62 : .28), lit = css(glow), top = far ? 1.25 : 1; g.fillStyle = col; let x = -30; const box = (X, wd, ht) => g.fillRect(X, H - ht, wd, ht + 4), win = (X, wd, ht, n) => { if (far) return; g.fillStyle = lit; for (let i = 0; i < n; i++) { g.globalAlpha = .55 + R() * .4; g.fillRect(X + 6 + R() * (wd - 16), H - ht + 8 + R() * (ht - 20), 5, 7); } g.globalAlpha = 1; g.fillStyle = col; };
    const tri = (X, wd, y0, ht) => { g.beginPath(); g.moveTo(X, H - y0); g.lineTo(X + wd / 2, H - y0 - ht); g.lineTo(X + wd, H - y0); g.fill(); };
    while (x < w + 30) { const wd = 46 + R() * 50, ht = (24 + R() * 34) * top;
      if (W.prop === 'suburb') { if (R() < .55) { box(x + 5, wd - 10, ht * .7); tri(x - 3, wd + 6, ht * .7, ht * .6); box(x + wd * .65, 8, ht * 1.35); win(x + 5, wd - 10, ht * .7, 3); } else for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + wd * (.25 + i * .25), H - ht * (.5 + (i % 2) * .3), wd * .32, 0, 7); g.fill(); } }
      else if (W.prop === 'mall') { box(x, wd + 14, ht * .85); win(x, wd + 10, ht * .85, 5); if (R() < .4) { box(x + wd * .4, 5, ht * 1.9); g.fillStyle = far ? col : lit; g.fillRect(x + wd * .1, H - ht * 2.3, wd * .7, 20); g.fillStyle = col; } }
      else if (W.prop === 'toxic') { if (R() < .5) { g.beginPath(); g.moveTo(x, H + 2); g.quadraticCurveTo(x + wd * .34, H - ht, x + wd * .18, H - ht * 2); g.lineTo(x + wd * .82, H - ht * 2); g.quadraticCurveTo(x + wd * .66, H - ht, x + wd, H + 2); g.fill(); g.globalAlpha = .3; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + wd * .5 + i * 14, H - ht * 2 - 10 - i * 15, 13 + i * 6, 0, 7); g.fill(); } g.globalAlpha = 1; } else { box(x, wd, ht * .8); box(x + 8, 9, ht * 2.2); box(x + wd * .6, 9, ht * 1.8); win(x, wd, ht * .8, 4); } }
      else if (W.prop === 'carnival') { const z = R(); if (z < .3) { g.lineWidth = 4; g.strokeStyle = col; g.beginPath(); g.arc(x + 40, H - 66 * top, 48 * top, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.beginPath(); g.moveTo(x + 40, H - 66 * top); g.lineTo(x + 40 + Math.cos(a) * 48 * top, H - 66 * top + Math.sin(a) * 48 * top); g.stroke(); if (!far) { g.fillStyle = lit; g.beginPath(); g.arc(x + 40 + Math.cos(a) * 48, H - 66 + Math.sin(a) * 48, 4, 0, 7); g.fill(); g.fillStyle = col; } } } else { box(x + 6, wd - 12, ht * .5); tri(x - 4, wd + 8, ht * .5, ht * .8); g.fillRect(x + wd / 2 - 1, H - ht * 1.7, 3, ht * .5); } }
      else if (W.prop === 'snow') { g.beginPath(); g.moveTo(x - 50, H + 2); g.lineTo(x + wd * .5, H - ht * 2.3); g.lineTo(x + wd + 50, H + 2); g.fill(); g.fillStyle = far ? 'rgba(235,245,255,.35)' : 'rgba(235,245,255,.6)'; tri(x + wd * .5 - 19, 38, ht * 2.3 - 19, 19); g.fillStyle = col; }
      else if (W.prop === 'docks') { if (R() < .5) { box(x + wd * .4, 6, ht * 2.2); g.fillRect(x - 6, H - ht * 2.1, wd * 1.3, 6); g.fillRect(x + wd, H - ht * 2.1, 3, ht * .8); box(x + wd * .2, wd * .5, ht * .5); } else { box(x, wd, ht * .6); g.fillRect(x + wd * .5, H - ht * 1.9, 4, ht * 1.4); tri(x + wd * .5, wd * .4, ht * .7, ht); win(x, wd, ht * .6, 3); } }
      else if (W.prop === 'city') { const t = ht * (1.5 + R() * 1.6); box(x, wd * .8, t); if (R() < .4) tri(x, wd * .8, t, 18); else g.fillRect(x + wd * .4, H - t - 22, 3, 22); win(x, wd * .8, t, 12); }
      else { if (R() < .5) { box(x + 6, 24, ht * 1.7); tri(x + 1, 34, ht * 1.7, ht * .8); box(x + 26, wd * .5, ht); win(x + 6, 24, ht * 1.5, 2); } else { g.beginPath(); g.ellipse(x + wd / 2, H, wd * .3, ht * .8, 0, 0, 7); g.fill(); g.fillRect(x + wd / 2 - 3, H - ht * 1.2, 6, ht * .5); g.fillRect(x + wd / 2 - 11, H - ht * 1.06, 22, 6); } }
      x += wd * (W.prop === 'snow' ? 1 : .92 + R() * .3); }
    const mist = g.createLinearGradient(0, H - 70, 0, H); const f = new T.Color(fog), rgb = [f.r, f.g, f.b].map(v => Math.round(255 * Math.pow(v, 1 / 2.2))).join(); mist.addColorStop(0, `rgba(${rgb},0)`); mist.addColorStop(1, `rgba(${rgb},.75)`); g.fillStyle = mist; g.fillRect(0, H - 70, w, 70); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.MirroredRepeatWrapping; return t;
}

// 0 lawn, 1 liquid, 2 snow, 3 asphalt, 4 abyss
export function groundShader(BEND) {
  return new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 0 }, uA: { value: new T.Color() }, uB: { value: new T.Color() }, uG: { value: new T.Color() }, uF: { value: new T.Color() }, uBend: { value: BEND } },
    vertexShader: 'varying vec3 p; uniform vec4 uBend; void main(){ vec4 w = modelMatrix * vec4(position,1.); p = w.xyz; float d = max(0., -w.z - uBend.w); w.x += uBend.x*d*d + uBend.z*sin(d*.11)*min(1., d*.04); w.y -= uBend.y*d*d; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uK; uniform vec3 uA,uB,uG,uF; varying vec3 p;
      float h(vec2 q){ return fract(sin(dot(q, vec2(12.99,78.23))) * 43758.5); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float w(vec2 q, float t){ return sin(q.x + sin(q.y*1.3 + t)) * sin(q.y*.9 + cos(q.x*.8 - t*.7)); }
      void main(){ vec2 q = p.xz; vec3 c;
      if (uK > .5 && uK < 1.5) { q *= .75; float a = w(q, uT) + .6*w(q*2.1+4., -uT*1.3), crest = smoothstep(.72,.86,a) * (1. - smoothstep(.95,1.25,a)); c = mix(uA,uB,.24+.2*a); c = mix(c, uB*1.15+.04, crest*.6); float gl = w(q*3.3+vec2(uT*.4,1.7), uT*1.9); c += mix(uG, vec3(1.), .4) * smoothstep(.93,1.,gl*a) * .5; c = mix(c, uA*.6, .35*smoothstep(-.2,-1.1,a)); }
      else if (uK > 3.5) { float a = n(q*.22 + vec2(uT*.12, uT*.2)) * .6 + n(q*.6 - vec2(uT*.2, 0.)) * .4; c = mix(uA, uB, smoothstep(.3,.8,a)); c += uG * smoothstep(.66,.86,a) * .35; c += uG * smoothstep(.985,1.,h(floor(q*1.6))) * (.5 + .5*sin(uT*2. + q.x*7.)); }
      else { float a = n(q*.35), b = n(q*2.4);
        if (uK < .5) { float s = step(.5, fract(q.y*.13 + .02*sin(q.x))); c = mix(uA, uB, .2 + .4*a + .16*s); c *= .84 + .3*b; c += uB * .25 * step(.8, n(q*5.)); c = mix(c, uG, .5*step(.988, h(floor(q*1.9)))); }
        else if (uK < 2.5) { c = mix(uA, uB, smoothstep(.2,.7, a*.7 + b*.3)); c -= .07*smoothstep(.5,.2, n(q*vec2(.5,1.6))); c += step(.988, h(floor(q*4.))) * (.25 + .25*sin(uT*3. + q.x*9.)); }
        else { c = mix(uA, uB, .25 + .5*a) * (.86 + .26*b); float pd = smoothstep(.62,.7, n(q*.28 + 9.)); c = mix(c, mix(uA, uG, .4 + .2*sin(q.y*.8 + uT)), pd*.6); vec2 e = abs(fract(q*vec2(.32,.12)) - .5); c = mix(c, vec3(.85,.82,1.), .22*step(.47,e.x)*step(.1,e.y)*(1.-pd)); }
        vec2 l = vec2(abs(p.x) - 7.6, mod(p.z + 11.1, 10.4) - 5.2); c += uG * .42 * exp(-dot(l,l)*.13) * c * 2.4; }
      float f = smoothstep(14., 50., -p.z); gl_FragColor = vec4(mix(c, uF, f), 1.);
      #include <colorspace_fragment>
      }` });
}

// Roadside posts, one kind per world. lamp versions are taller and glow.
export function post(W, lamp, lod) {
  const b = new Sculpt(lod), P = (c, h = .075) => b.part({ c, k: .05, h }), k = W.prop, G = W.glow, R = W.rail;
  if (!lamp) { const alt = { toxic: [0x2a2638, .06], carnival: [0xffffff, .06] }[k]; P(R).box([0, .42, 0], [k === 'suburb' ? .15 : .1, .5, .1], .04);
    if (k === 'suburb') b.cone(.2, .2, { c: R, at: [0, 1.0, 0], rot: [0, PI / 4, 0] }, 4); else if (k === 'crypt') { P(R).ball([0, 1.0, 0], [.17, .16, .17]).ball([0, .88, .06], [.1, .08, .1]); for (const s of [-1, 1]) b.orb(.045, { c: G, at: [s * .07, 1.0, .15], team: 3 }, 6); } else if (k === 'snow') P(0xffffff).ball([0, .95, 0], [.2, .13, .2]); else if (k === 'docks') { P(0xf4ead0).ring([0, .72, 0], .12, .05); P(R).ball([0, .95, 0], [.15, .08, .15]); } else P(alt ? alt[0] : 0xffffff).ball([0, .98, 0], .14); return b.done(); }
  const H = k === 'carnival' ? 2.5 : 3.1, c = { suburb: 0x4a4670, mall: 0x5a4f80, toxic: 0x5a6470, carnival: 0xff3f6a, snow: 0x7a5236, docks: 0x6a4a34, city: 0x34365a, crypt: 0x4a3f60 }[k]; P(c, .09).limb([0, 0, 0], [0, H, 0], .1, .07).box([0, .1, 0], [.18, .12, .18], .05);
  if (k === 'carnival') { for (let i = 0; i < 5; i++) b.cyl(.105, .105, .24, { c: i % 2 ? 0xffffff : 0xff3f6a, at: [0, .35 + i * .48, 0] }, 7); b.orb(.3, { c: G, at: [0, H + .15, 0], team: 3 }, 9); }
  else if (k === 'crypt') { P(c, .09).limb([0, H, 0], [.55, H + .1, 0], .06).limb([.55, H + .1, 0], [.55, H - .2, 0], .04); b.cyl(.2, .15, .42, { c: 0x8dff5a, at: [.55, H - .42, 0], team: 3 }, 6); b.cone(.26, .2, { c, at: [.55, H - .12, 0] }, 6); }
  else if (k === 'docks' || k === 'snow') { P(c, .09).limb([0, H - .1, 0], [.6, H, 0], .06); b.cyl(.17, .17, .36, { c: k === 'snow' ? 0xffd98a : G, at: [.6, H - .35, 0], team: 3 }, 7); b.cone(.25, .18, { c: k === 'snow' ? 0xffffff : 0x3a2f40, at: [.6, H - .08, 0] }, 7); }
  else { P(c, .09).limb([0, H, 0], [.7, H + .2, 0], .065); b.cube(.6, .1, .26, { c, at: [.85, H + .2, 0] }); b.cube(.52, .08, .2, { c: k === 'suburb' || k === 'mall' ? 0xffe6a0 : G, at: [.85, H + .13, 0], team: 3 }); b.orb(.16, { c: k === 'suburb' || k === 'mall' ? 0xffe6a0 : G, at: [.85, H + .08, 0], s: [1.6, .7, .8], team: 3 }, 8); }
  return b.done();
}
