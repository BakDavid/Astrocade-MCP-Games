import { legend } from "./src/legends.js";
// Dino.io - forage, hunt, counter-charge alphas and evolve across endless islands.
function run(mode) {
  window.stopDino?.();
  const T = THREE,
    hud = document.querySelector("#hud"),
    c = hud.getContext("2d"),
    cfg = window.gameConfig;
  const edit = mode === "edit",
    renderer = new T.WebGLRenderer({ antialias: true }),
    scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 180);
  document.body.append(renderer.domElement);
  const sun = new T.DirectionalLight(0xfff1cb, 2.1);
  sun.position.set(-6, 11, 4);
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xb7b0dc, 1.95));
  const { sin, cos, PI, random: r, min, max, hypot, abs, floor } = Math,
    tau = 2 * PI,
    rand = (n) => (r() * 2 - 1) * n,
    clamp = (a, b, d) => max(b, min(a, d));
  const zones = [
    ["Fern Valley", "95d948", "76c739", "209f62", "c2f644", "a87952", "Thornjaw"],
    ["Amber Dunes", "ffc771", "f2ab55", "009986", "ffe249", "be6844", "Sunfang"],
    ["Frost Peak", "b4ecff", "90d9fa", "3383ae", "ecffff", "617caa", "Icebreaker"],
    ["Ember Rift", "784e79", "63456d", "d1365d", "ffa624", "43344e", "Cinder Rex"],
    ["Bloom Isles", "7fe2b3", "68cea7", "ec5799", "ffb1d1", "996582", "Petalclaw"],
  ];
  let W,
    H,
    U,
    view,
    zone,
    stage,
    hero,
    enemies,
    food,
    props,
    fx,
    pops,
    state,
    respawnTimer = 0,
    pickups = [],
    buffs = [0, 0, 0, 0],
    hint = 0,
    touch = lib.shouldUseTouchControls?.() ?? matchMedia("(pointer:coarse)").matches,
    hp,
    regenDelay = 0,
    perks,
    boss,
    time = 0,
    shake = 0,
    hurt,
    message,
    ttl,
    cd,
    dash,
    angle,
    dx,
    dz,
    stick,
    clock = 0,
    frame,
    muted = false,
    choices = [],
    kills,
    savePoint = null;
  const keys = {},
    ink = "#142339",
    gold = "#ffdc45",
    mint = "#84ff82",
    white = "#ffffff",
    red = "#ff5261";
  lib.showGameParameters({
    name: "Dino.io",
    params: {
      "Run speed": { key: "speed", type: "slider", min: 5, max: 15, step: 0.2 },
      "Starting XP cost": { key: "baseXP", type: "slider", min: 6, max: 14, step: 1 },
    },
  });
  function resize() {
    W = innerWidth;
    H = innerHeight;
    U = min(W / 390, H / 670);
    let ratio = min(devicePixelRatio, 2);
    renderer.setPixelRatio(min(ratio, 1.6));
    renderer.setSize(W, H, false);
    hud.width = W * ratio;
    hud.height = H * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resize();
  // Batch visible toy parts by geometry, including all animated limbs.
  const batches = {},
    color = new T.Color(),
    mat = new T.MeshStandardMaterial({ roughness: 0.72 }),
    dummy = new T.Object3D();
  for (let [k, g] of Object.entries({
    ball: new T.SphereGeometry(1, 12, 8),
    rock: new T.DodecahedronGeometry(1),
    cone: new T.ConeGeometry(1, 1, 8),
    tube: new T.CylinderGeometry(1, 1, 1, 10),
    box: new T.BoxGeometry(),
    disc: new T.CircleGeometry(1, 16),
    ring: new T.RingGeometry(0.92, 1, 48),
  })) {
    let m =
      k === "disc" ? new T.MeshBasicMaterial({ transparent: true, opacity: 0.23, depthWrite: false }) : k === "ring" ? new T.MeshBasicMaterial() : mat;
    let b = (batches[k] = new T.InstancedMesh(g, m, k === "ball" ? 3600 : 1800));
    b.frustumCulled = false;
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(b);
  }
  function put(k, col, x, y, z, a, b = a, d = a, rx = 0, ry = 0, rz = 0) {
    let m = batches[k],
      i = m.count;
    if (i >= m.instanceMatrix.count) return;
    dummy.position.set(x, y, z);
    dummy.scale.set(a, b, d);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    m.setColorAt(i, color.set("#" + col));
    m.count++;
  }
  function local(o, s, rot = o.dir || 0) {
    let co = cos(rot),
      si = sin(rot);
    return (col, x, y, z, a, b = a, d = a, k = "ball", rx = 0, rz = 0) =>
      put(k, col, o.x + s * (co * x + si * z), s * y + (o.lift || 0), o.z + s * (co * z - si * x), s * a, s * b, s * d, rx, rot, rz);
  }
  function shadow(o, a, b = a) {
    put("disc", "132439", o.x + 0.14 * a, 0.018, o.z + 0.1 * a, a, b, 1, -PI / 2);
  }
  function ring(o, a, col) {
    put("ring", col, o.x, 0.05, o.z, a, a, 1, -PI / 2);
  }
  function size(o) {
    return o === boss ? 2.56 : o === hero ? 0.9 + o.lv * 0.033 : 0.72 + o.lv * 0.037;
  }
  // Paint both attacks on the arena floor. Instance colors carry wind-up,
  // length / radius and the clipping flag instead of an RGB tint.
  const chargePaint = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 coord;
      varying vec2 ground;
      varying vec3 params;
      void main(){
        vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
        ground=world.xz;
        coord=vec2(uv.x*2.-1.,1.-uv.y);
        params=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec2 ground;
      varying vec3 params;
      void main(){
        if(params.z>.5 && max(abs(ground.x),abs(ground.y))>9.98)discard;
        float x=abs(coord.x), y=coord.y, progress=params.x;
        float distanceAlong=y*params.y;
        float end=max(0.,distanceAlong-params.y+1.);
        float d=length(vec2(x,end));
        float aa=max(.012,fwidth(d));
        float mask=1.-smoothstep(1.-aa,1.,d);
        float fill=1.-smoothstep(progress-.022,progress+.022,y);
        float pulse=.5+.5*cos(progress*progress*31.416);
        vec3 base=mix(vec3(.84,.018,.17),vec3(1.,.19,.06),fill);
        float rail=smoothstep(.86-aa,.86+aa,d);
        vec3 edge=mix(vec3(1.,.43,.17),vec3(1.,.97,.64),max(fill,pulse*.34));
        float reps=clamp(floor(params.y/1.45),2.,6.);
        float v=fract(y*reps-progress*1.65+.08);
        float arrow=1.-smoothstep(.085,.12,abs(v-.68+x*.51));
        arrow*=1.-smoothstep(.57,.66,x);
        arrow*=smoothstep(.03,.16,y)*(1.-smoothstep(.90,1.,y));
        float sideV=fract(y*(reps+2.)-progress*2.35);
        float sideTip=1.-smoothstep(.105,.16,abs(sideV-.66+abs(x-.86)*2.65));
        float guide=sideTip*(1.-smoothstep(.12,.15,abs(x-.86)))*(1.-smoothstep(.84,.98,y));
        float intensity=max(guide,max(rail,arrow));
        vec3 color=mix(base,edge,rail);
        color=mix(color,vec3(1.,.94,.69),arrow);
        color=mix(color,vec3(1.,1.,.94),guide);
        color+=.11*pulse*smoothstep(.6,.95,progress);
        gl_FragColor=vec4(color,mask*mix(.79+.14*fill,1.,intensity));
      }`,
  });
  const lanes = new T.InstancedMesh(new T.PlaneGeometry(1, 1), chargePaint, 64);
  lanes.frustumCulled = false;
  lanes.renderOrder = 2;
  lanes.setColorAt(0, new T.Color());
  batches.lanes = lanes;
  scene.add(lanes);
  function chargeLane(o) {
    if (lanes.count >= 64) return;
    const alpha = o === boss,
      sx = sin(o.dir),
      sz = cos(o.dir);
    const edge = (x, d) => (abs(d) < 0.00001 ? Infinity : (Math.sign(d) * 9 - x) / d);
    const moving = alpha ? o.phase === "rush" : o.rush > 0;
    const remaining = moving ? (alpha ? o.t : o.rush) : alpha ? 0.66 : 0.51;
    const run = alpha ? min(25 * remaining, edge(o.x, sx), edge(o.z, sz)) : 16 * remaining;
    const radius = alpha ? (wide() ? 3.55 : 2.6) : (size(o) + size(hero)) * 0.72;
    const length = max(0, run) + radius;
    const progress = moving ? 1 : clamp(1 - (alpha ? o.t / o.windTime : o.wind / 0.86), 0, 1);
    dummy.position.set(o.x + sx * length * 0.5, 0.065, o.z + sz * length * 0.5);
    dummy.rotation.set(-PI / 2, o.dir, 0, "YXZ");
    dummy.scale.set(radius * 2, length, 1);
    dummy.updateMatrix();
    lanes.setMatrixAt(lanes.count, dummy.matrix);
    lanes.setColorAt(lanes.count++, color.setRGB(progress, length / radius, alpha ? 1 : 0));
  }
  function trike(o) {
    const alpha = o === boss,
      s = size(o) * (o.shrink ?? 1),
      p = local(o, s),
      step = o.step,
      wind = o.wind > 0 || o.rush > 0 || o.phase === "warn" || o.phase === "rush",
      y = 1 + 0.07 * abs(sin(step)),
      h = y + (wind ? -0.05 : 0.28),
      hide = alpha && o.flash > 0 ? "ffffff" : "8248bd",
      shade = "472667",
      edge = "b970ed",
      ivory = "fff0c8";
    shadow(o, s * 1.12, s * 1.38);
    p(hide, 0, y, -0.28, 0.92, 0.75, 1.31);
    p("b984d3", 0, y - 0.3, -0.25, 0.84, 0.48, 1.01);
    p(hide, 0.13 * sin(time * 3), y, -1.69, 0.36, 1.65, 0.36, "cone", -1.56);
    for (let i = 0; i < 5; i++) p(edge, 0, y + 0.34 + i * 0.09, -1.62 + i * 0.32, 0.13, 0.25, 0.18, "cone", -0.44);
    for (let j of [-1, 1]) {
      for (let k of [-1, 1]) {
        const gait = sin(step) * j * k,
          z = k * 0.81 - 0.21 + 0.19 * gait,
          lift = max(0, cos(step) * j * k) * 0.21;
        p(shade, j * 0.61, 0.54 + lift, z, 0.34, 0.54, 0.35);
        p(hide, j * 0.61, 0.29 + lift, z + 0.05, 0.35, 0.28, 0.39);
        for (let l of [-1, 0, 1]) p(ivory, j * 0.61 + l * 0.155, 0.14 + lift, z + 0.33, 0.09, 0.11, 0.14);
      }
      p("613196", j * 0.52, y + 0.51, -0.47, 0.24, 0.14, 0.49, "rock");
    }
    p(shade, 0, h + 0.39, 0.69, 1.25, 1.03, 0.28, "ball", -0.42);
    p(hide, 0, h + 0.41, 0.75, 1.14, 0.91, 0.29, "ball", -0.42);
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.35;
      p(hide, sin(a) * 1.13, h + 0.43 + 0.9 * cos(a), 0.7 - 0.36 * cos(a), 0.244, 0.23, 0.22);
      p(i % 2 ? edge : "db93ff", sin(a) * 0.99, h + 0.44 + 0.76 * cos(a), 0.9 - 0.33 * cos(a), 0.12, 0.14, 0.11);
      if (i % 2 === 0) p(ivory, sin(a) * 1.31, h + 0.46 + 1.07 * cos(a), 0.68 - 0.4 * cos(a), 0.134, 0.41, 0.13, "cone", -0.25, -a);
    }
    p(hide, 0, h, 1.27, 0.85, 0.77, 0.83);
    p("c393dd", 0, h - 0.23, 1.79, 0.57, 0.42, 0.53);
    p("382344", 0, h - 0.23, 2.1, 0.42, 0.28, 0.31, "rock");
    p(ivory, 0, h + 0.35, 1.98, 0.17, 0.76, 0.17, "cone", 0.68);
    for (let j of [-1, 1]) {
      p(shade, j * 0.58, h + 0.08, 1.69, 0.245, 0.21, 0.23);
      p("ffac20", j * 0.61, h + 0.1, 1.757, 0.2, 0.16, 0.19);
      p("291c35", j * 0.63, h + 0.095, 1.85, 0.115, 0.14, 0.12);
      p("ffffff", j * 0.66, h + 0.15, 1.924, 0.047);
      p("59317e", j * 0.57, h + 0.26, 1.67, 0.29, 0.12, 0.28, "rock", 0.1, j * 0.27);
      p(ivory, j * 0.53, h + 0.72, 1.62, 0.235, 1.41, 0.24, "cone", wind ? 1.18 : 0.85, -j * 0.22);
    }
    if (alpha && state !== "cinema") {
      p("ffbb18", 0, h + 1.51, 0.49, 0.33, 0.2, 0.33, "tube");
      for (let j of [-1, 0, 1]) p("ffde32", j * 0.24, h + 1.72, 0.5, 0.13, 0.41, 0.13, "cone", 0, -j * 0.25);
    }
    if (!o.shrink && (o.wind > 0 || o.rush > 0)) chargeLane(o);
  }
  function impact(o, f) {
    put("disc", "ff4735", o.x, 0.041, o.z, 1.32, 1.32, 1, -PI / 2);
    ring(o, 1.32, "c4292c");
    ring(o, max(0.08, 1.26 * f), "fff390");
  }
  function caveman(o) {
    const s = size(o),
      p = local(o, s),
      skin = "ec9656",
      hair = "472337",
      walk = sin(o.step),
      h = 1.6 + 0.06 * abs(walk),
      up = o.mark ? 1 : 0;
    shadow(o, s * 0.81);
    p("ff9924", 0, 0.89, 0, 0.54, 0.63, 0.42);
    p(hair, 0, 0.68, 0, 0.55, 0.09, 0.43);
    for (let i of [-1, 1]) {
      p(skin, i * 0.26, 0.33, 0.2 * walk * i, 0.21, 0.33, 0.21);
      p("bd582d", i * 0.26, 0.16, 0.12 + 0.2 * walk * i, 0.24, 0.14, 0.32);
      p(skin, i * 0.55, 1.13 + up * 0.35, 0.08, 0.19, 0.54, 0.2, "ball", up ? -0.15 : -0.35, -i * (up ? -0.25 : 0.45));
      p(skin, i * 0.7, 0.86 + up * 1.1, 0.29, 0.23);
      p(hair, i * 0.27, 1, 0.34, 0.1, 0.13, 0.07);
    }
    p(hair, 0, h + 0.25, -0.08, 0.7, 0.74, 0.66);
    p(skin, 0, h + 0.19, 0.23, 0.58, 0.54, 0.48);
    p(hair, 0, h - 0.06, 0.38, 0.55, 0.38, 0.39);
    for (let i of [-1, 1]) {
      p("fff5d8", i * 0.225, h + 0.24, 0.635, 0.151, 0.16, 0.11);
      p("201529", i * 0.21, h + 0.24, 0.73, 0.079, 0.095, 0.06);
      p(hair, i * 0.24, h + 0.4, 0.66, 0.23, 0.075, 0.08, "ball", 0, i * 0.32);
      p(hair, i * 0.41, h + 0.62, 0.15, 0.37, 0.31, 0.43, "rock");
      p("fff3cc", i * 0.42, h + 0.96, 0, 0.13);
    }
    p("eb773e", 0, h + 0.1, 0.75, 0.19, 0.15, 0.17);
    p("fff3cc", 0, h + 0.96, 0, 0.44, 0.058, 0.06);
    p(hair, 0, h + 0.84, 0, 0.26, 0.27, 0.25);
    if (up) p("635969", 0, 2.95, 0.22, 0.46, 0.43, 0.42, "rock");
  }
  function dino(o) {
    if (o.type === 5) return caveman(o);
    if (o.type === 4 || (o === boss && zone === zones[0])) {
      trike(o);
      return;
    }
    let me = o === hero || o.preview,
      alpha = o === boss,
      s = o.preview ? (o.form === 3 || o.form === 5 ? 1.01 : 1.14) : size(o) * (o.shrink ?? 1) * (1 + max(0, o.pop || 0) * 0.62),
      p = local(o, s),
      walk = sin(o.step),
      y = 1 + abs(walk) * 0.12 + 0.04 * sin(time * 4 + o.step),
      face = y + 0.58;
    const form = me ? (o.preview ? (o.form ?? selected) : equipped) : 0;
    if (form) {
      shadow(o, s * 0.96, s * 1.16);
      if (!o.preview) {
        if (dash > 0) ring(o, s * 1.04, "fff23b");
        if (buffs[1] > 0) ring(o, s * (1.28 + 0.06 * sin(time * 6)), "68ffff");
      }
      const flash = !o.preview && hurt > 0 && floor(time * 12) % 2;
      legend(form, p, o, o.preview ? performance.now() / 1000 : time, flash ? [null, "ffffff", "ffc4a0", "fff3c9", "ffffff"] : looks[form]);
      return;
    }
    let [skin, dark, bone] = me
      ? [
          ["089cff", "0053bc", "ffdd3d"],
          ["00c5e1", "0066ae", "ffb62e"],
          ["1961ee", "302685", "5fffe1"],
          ["8b48ff", "442897", "f7f0ff"],
          ["e33760", "73144e", "ffbd2c"],
          ["222958", "0b1643", "22ffff"],
          ["ffab13", "ae4213", "fff4a8"],
        ][floor(o.lv / 5)]
      : alpha
        ? [
            ["a243ef", "50218d", "ffcb29"],
            ["d43f22", "712333", "ffeb55"],
            ["186bd1", "332975", "9fffee"],
            ["311e4a", "160f27", "ff6622"],
            ["db2587", "5a2075", "ffde91"],
          ][(stage - 1) % 5]
        : [
            ["fa4c42", "ac1931", "ffac41"],
            ["ff9029", "d94824", "ffe54b"],
            ["cd55ca", "822c9b", "fface6"],
            ["16bb9e", "006d82", "a4ff42"],
          ][o.type];
    if ((me && !o.preview && hurt > 0 && floor(time * 12) % 2) || (alpha && o.flash > 0)) skin = "ffffff";
    shadow(o, s * 0.88, s * 1.14);
    if (me && !o.preview && dash > 0) ring(o, s * 1.04, "fff23b");
    let cream = "fff1bb";
    for (let i = 0; i < 6; i++) {
      let a = 0.43 - i * 0.062,
        x = sin(o.step * 0.5 + time * 2) * i * 0.048;
      p(i === 5 ? dark : skin, x, y - 0.08 + i * 0.035, -0.66 - i * 0.29, a, a, 0.48 - i * 0.035);
      if (i % 2 === 0) p(bone, x, y + a, -0.66 - i * 0.29, 0.14, 0.34, 0.15, "cone", -0.38);
    }
    p(skin, 0, y, 0, 0.69, 0.73, 0.92);
    p(cream, 0, y - 0.06, 0.32, 0.55, 0.6, 0.7);
    for (let i = 0; i < 3; i++) p(bone, 0, y + 0.61 + i * 0.12, -0.57 + i * 0.36, 0.19, 0.47, 0.21, "cone", -0.3);
    for (let j of [-1, 1]) {
      let z = -0.12 + walk * j * 0.36,
        h = max(0, j * cos(o.step)) * 0.21;
      p(dark, j * 0.5, y - 0.27, z, 0.35, 0.51, 0.43);
      p(skin, j * 0.52, 0.31 + h, z, 0.24, 0.31, 0.25);
      p(skin, j * 0.53, 0.18 + h, z + 0.14, 0.29, 0.19, 0.42);
      for (let f of [-1, 0, 1]) p(cream, j * 0.53 + 0.15 * f, 0.14 + h, z + 0.46, 0.078, 0.09, 0.16);
      p(skin, j * 0.6, y - 0.08, 0.59, 0.155, 0.18, 0.36, "ball", 0.42, j * 0.3);
      p(cream, j * 0.62, y - 0.2, 0.9, 0.09, 0.08, 0.12);
    }
    p(skin, 0, face, 0.72, 0.76, 0.72, 0.78);
    p(cream, 0, face - 0.31, 1.22, 0.58, 0.24, 0.6);
    p("4a2035", 0, face - 0.17, 1.25, 0.62, 0.18, 0.62);
    p(skin, 0, face + 0.03, 1.25, 0.69, 0.39, 0.69);
    for (let j of [-1, 1]) {
      p(dark, j * 0.27, face + 0.32, 1.62, 0.078, 0.05, 0.106);
      p("ffffff", j * 0.554, face + 0.23, 1, 0.202, 0.24, 0.222);
      p("102038", j * 0.62, face + 0.245, 1.096, 0.163, 0.188, 0.161);
      p("ffffff", j * 0.658, face + 0.335, 1.186, 0.055);
      p(dark, j * 0.524, face + 0.433, 0.988, 0.144, 0.084, 0.307, "ball", 0.31, j * 0.22);
      for (let i = 0; i < 3; i++) p("ffffff", j * (0.58 - 0.135 * i), face - 0.225, 1.38 + i * 0.19, 0.093, 0.22, 0.094, "cone", PI);
      if (alpha || o.type === 2) p(bone, j * 0.47, face + 0.67, 0.64, 0.19, alpha ? 1 : 0.92, 0.2, "cone", -0.57, -j * 0.38);
      for (let i = 0; i < 3; i++) p(dark, j * (0.34 + i * 0.043), face + 0.562 - i * 0.04, 0.57 - i * 0.14, 0.072);
    }
    if (me) {
      // The player's dragon has a pair of swept ivory horns, a gold diadem,
      // feathered cheek fins and a split scarf that trails behind the shoulders.
      const jewel = o.lv >= 25 ? "00ffed" : "35e8ff";
      const trim = "ffb31e";
      p("fff3d4", 0, face - 0.36, 1.31, 0.64, 0.22, 0.59);
      p(trim, 0, face + 0.56, 0.98, 0.62, 0.16, 0.26, "rock");
      p("984318", 0, face + 0.66, 1.04, 0.26, 0.17, 0.27, "rock");
      p(jewel, 0, face + 0.76, 1.06, 0.185, 0.135, 0.21, "rock");
      p("ffffff", -0.068, face + 0.87, 1.08, 0.055);
      for (let j of [-1, 1]) {
        const horn = o.lv >= 10 ? 1.32 : 1;
        p(trim, j * 0.49, face + 0.48, 0.53, 0.27, 0.25, 0.3, "rock");
        p("fff6cb", j * 0.68, face + 0.68, 0.29, 0.235, 1.14 * horn, 0.235, "cone", -0.89, -j * 0.55);
        p("fff9e6", j * 0.82, face + 0.87, 0.025, 0.14, 0.71 * horn, 0.16, "cone", -1.19, -j * 0.58);
        if (o.lv >= 10) p(trim, j * 0.69, face + 0.75, 0.26, 0.15, 0.72, 0.16, "cone", -0.35, -j * 0.42);
        for (let i = 0; i < 3; i++) {
          p(
            i === 1 ? jewel : "fffdf3",
            j * (0.77 + 0.09 * i),
            face - 0.18 + 0.2 * i,
            0.45 - i * 0.12,
            0.17,
            0.19,
            0.48 + i * 0.09,
            "rock",
            -0.22,
            -j * 0.46,
          );
        }
        p(trim, j * 0.65, y + 0.11, 0.13, 0.29, 0.22, 0.4, "rock");
        p(dark, j * 0.65, y + 0.19, 0.12, 0.245, 0.21, 0.33, "rock");
        for (let i = 0; i < 4; i++) {
          const wave = sin(time * 7 - i * 0.78 + j) * 0.11;
          p(
            i === 3 ? "f9cd47" : o.lv >= 20 ? "19e8e4" : "ff3344",
            j * (0.52 + i * 0.15) + wave,
            y + 0.43 + i * 0.045 + wave,
            -0.29 - i * 0.32,
            0.174,
            0.071,
            0.32,
            "rock",
            -0.12,
            j * 0.23,
          );
        }
      }
      p("ff3344", 0, y + 0.41, 0.29, 0.77, 0.21, 0.32);
      if (!o.preview && buffs[1] > 0) ring(o, s * (1.28 + 0.06 * sin(time * 6)), "68ffff");
      if (o.lv >= 5) for (let i = 0; i < 4; i++) p(bone, 0, y + 0.61 + i * 0.12, -0.78 + i * 0.33, 0.18, 0.72, 0.26, "cone", -0.59);
      if (o.lv >= 15) {
        const swing = sin(o.step * 0.5 + time * 2) * 0.24;
        p(dark, swing, y + 0.14, -2.14, 0.33, 0.32, 0.4, "rock");
        for (let i = -1; i <= 1; i++) p(bone, swing + i * 0.3, y + 0.21, -2.31, 0.13, 0.61, 0.13, "cone", -1.23, -i * 0.85);
      }
      if (o.lv >= 25)
        for (let j of [-1, 1]) {
          const flap = 0.16 * sin(time * 5);
          for (let i = 0; i < 4; i++) {
            let x = 0.79 + i * 0.23;
            p(
              i === 3 ? bone : dark,
              j * x,
              y + 0.41 + i * 0.14 + flap * x,
              -0.29 - i * 0.16,
              0.28,
              0.13,
              0.84 - i * 0.105,
              "rock",
              0.31,
              j * (0.4 + flap),
            );
            p(i === 3 ? dark : skin, j * x, y + 0.49 + i * 0.14 + flap * x, 0.24 - i * 0.26, 0.29, 0.12, 0.27, "rock", 0.35, j * 0.44);
          }
        }
      if (o.lv === 30) {
        ring(o, s * 1.17, "ffcc24");
        p("fff479", 0, face + 0.74, 0.65, 0.32, 0.78, 0.28, "cone", -0.45);
      }
    }
    if (me && o.lv >= 20)
      for (let j of [-1, 1]) for (let i = 0; i < 3; i++) p("ffd338", j * 0.52, y + 0.44, -0.38 + i * 0.32, 0.14, 0.53, 0.17, "cone", -0.44, -j * 0.75);
    if (alpha) {
      for (let j of [-1, 1]) {
        if (zone === zones[1])
          for (let i = 0; i < 5; i++)
            p(i % 2 ? "ffb12f" : "ffda61", j * (0.63 + 0.16 * i), face - 0.38 + i * 0.19, 0.39, 0.45, 0.17, 0.34, "rock", -0.32, j * (i - 2) * 0.24);
        if (zone === zones[2])
          for (let i = 0; i < 4; i++)
            p(i % 2 ? "92ffff" : "d9f9ff", j * 0.52, y + 0.73, -1 + i * 0.36, 0.19, 0.99 + i * 0.1, 0.21, "rock", -0.35, -j * 0.52);
        if (zone === zones[3])
          for (let i = 0; i < 4; i++)
            p(i % 2 ? "ff4321" : "ffb636", j * 0.53, y + 0.72, -1 + i * 0.39, 0.22, 1.34 + 0.23 * sin(time * 8 + i), 0.25, "cone", -0.44, -j * 0.34);
        if (zone === zones[4])
          for (let i = 0; i < 5; i++)
            p(
              i % 2 ? "ff94c9" : "f9439c",
              j * (0.62 + 0.21 * i),
              y + 0.76 + 0.14 * i,
              -0.75 + 0.29 * i,
              0.49,
              0.21,
              0.69,
              "rock",
              -0.28,
              j * (0.4 + 0.22 * sin(time * 5)),
            );
      }
    }
    if (alpha && state !== "cinema") {
      p("ffb31c", 0, face + 0.74, 0.74, 0.36, 0.25, 0.36, "tube");
      for (let i = -1; i < 2; i++) p("ffea41", i * 0.24, face + 0.98, 0.74, 0.14, 0.41, 0.14, "cone", 0, -i * 0.25);
    }
  }
  function meat(o) {
    shadow(o, 0.38, 0.26);
    let p = local(o, 1),
      y = 0.36 + 0.065 * sin(time * 3 + o.dir * 7);
    p("fff8de", 0.32, y + 0.06, 0, 0.32, 0.073, 0.08);
    for (let i of [-1, 1]) p("ffffff", 0.56, y + 0.06, i * 0.07, 0.103);
    p("bb3841", -0.07, y, 0, 0.36, 0.22, 0.304);
    p("ffdfad", -0.07, y + 0.09, 0, 0.356, 0.173, 0.3);
    p("ff4945", -0.07, y + 0.14, 0, 0.32, 0.165, 0.266);
    p("fff6db", -0.12, y + 0.29, 0, 0.09, 0.032, 0.09);
  }
  function plant(o) {
    let p = local(o, o.s),
      a = zone[3],
      b = zone[4];
    if (o.type === 0) {
      shadow(o, o.s * 0.86);
      if (zone === zones[1]) {
        p(a, 0, 1.1, 0, 0.32, 1.4, 0.31, "rock");
        for (let j of [-1, 1]) {
          p(a, j * 0.4, 1 + j * 0.23, 0, 0.48, 0.21, 0.23, "rock");
          p(a, j * 0.68, 1.35 + j * 0.23, 0, 0.22, 0.59, 0.22, "rock");
          p("f95b66", j * 0.68, 1.91 + j * 0.23, 0, 0.16, 0.13, 0.16, "rock");
        }
        p(b, 0, 2.52, 0, 0.23, 0.15, 0.23, "rock");
        return;
      }
      if (zone === zones[2]) {
        p(zone[5], 0, 0.56, 0, 0.24, 1.1, 0.24, "tube");
        for (let i = 0; i < 3; i++) {
          let w = 1.13 - 0.24 * i;
          p(a, 0, 1.33 + i * 0.71, 0, w, 1.6, w, "cone");
          p(b, 0, 1.59 + i * 0.71, 0, w * 0.85, 1.36, w * 0.85, "cone");
        }
        return;
      }
      if (zone === zones[3]) {
        for (let i = -1; i < 2; i++) {
          p(i ? a : b, i * 0.56, 0.88, 0, 0.39, i ? 1.23 : 1.86, 0.47, "rock", 0.1, -i * 0.34);
          p(zone[5], i * 0.53, 0.32, 0.24, 0.52, 0.56, 0.47, "rock");
        }
        return;
      }
      if (zone === zones[4]) {
        p(zone[5], 0, 1, 0, 0.25, 2, 0.25, "tube");
        for (let i = -1; i < 2; i++) p(i ? a : b, i * 0.69, 2 - abs(i) * 0.45, 0, 0.96, 0.93, 1.05, "rock");
        p("ffecf6", 0, 2.59, 0, 0.72, 0.44, 0.77, "rock");
        return;
      }
      p(zone[5], 0, 0.88, 0, 0.2, 1.76, 0.2, "tube", 0.16);
      for (let i = 0; i < 7; i++) {
        let t = (i * tau) / 7,
          leaf = local(o, o.s, t + o.dir);
        leaf(i % 2 ? a : b, 0, 1.86, 0.74, 0.34, 0.165, 0.87, "rock", 0.24);
        leaf(i % 2 ? b : a, 0, 1.72, 1.38, 0.22, 0.12, 0.43, "rock", 0.7);
      }
      for (let j of [-1, 1]) p("ff9636", j * 0.2, 1.59, 0.48, 0.21);
    } else if (o.type === 1) {
      shadow(o, o.s * 0.72);
      p(zone[5], 0, 0.34, 0, 0.79, 0.64, 0.66, "rock");
      p(b, 0, 0.69, 0, 0.66, 0.35, 0.59, "rock");
    } else if (o.type === 2) {
      for (let i = -1; i <= 1; i++) p(i ? a : b, i * 0.19, 0.24, 0, 0.12, 0.41, 0.14, "rock", 0.22, -i * 0.73);
      if (o.dir > 3) {
        p("fff9dc", 0, 0.58, 0, 0.19, 0.09, 0.18, "rock");
        p("ffb82b", 0, 0.66, 0, 0.1);
      }
    } else p(zone[2], 0, 0.009, 0, 1, 0.012, 0.65, "rock");
  }

  let audio;
  let biteBuffer,
    music,
    loading = false,
    lastBite = -1;
  const soundtrack = lib.getAsset("valley")?.url,
    crunch = lib.getAsset("chomp")?.url;
  function syncSound() {
    if (!music) return;
    if (muted || document.hidden) music.pause();
    else if (music.paused) music.play().catch(() => {});
  }
  function loadSound() {
    if (loading || edit) return;
    loading = true;
    if (soundtrack && !music) {
      music = new Audio(soundtrack);
      music.loop = true;
      music.volume = 0.27;
    }
    if (crunch)
      fetch(crunch)
        .then((r) => r.arrayBuffer())
        .then((raw) => audio.decodeAudioData(raw))
        .then((b) => (biteBuffer = b))
        .catch(() => {
          loading = false;
        });
  }
  function bite(big) {
    if (muted || !audio) return;
    if (!big && audio.currentTime - lastBite < 0.09) return;
    lastBite = audio.currentTime;
    if (!biteBuffer) {
      beep(225, 62, 0.13, "triangle", 0.19);
      return;
    }
    const src = audio.createBufferSource(),
      g = audio.createGain();
    src.buffer = biteBuffer;
    src.playbackRate.value = (big ? 0.93 : 1.32) + rand(0.095);
    g.gain.value = big ? 0.65 : 0.39;
    src.connect(g).connect(audio.destination);
    src.start(0, 0.018);
  }

  function beep(f, end, d = 0.12, type = "sine", v = 0.08) {
    if (!audio || muted) return;
    let a = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime;
    a.type = type;
    a.frequency.setValueAtTime(f, t);
    a.frequency.exponentialRampToValueAtTime(end, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    a.connect(g).connect(audio.destination);
    a.start();
    a.stop(t + d);
  }
  const dist = (a, b) => hypot(a.x - b.x, a.z - b.z),
    aim = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  function spawn(x, z, lv, type = floor(r() * 4)) {
    let o = { x, z, lv, type, dir: rand(PI), step: r() * 6, t: 0 };
    enemies.push(o);
    return o;
  }
  // Keep only nearby cells alive. A seeded layout makes backtracking consistent.
  const span = 16,
    cells = new Map();
  let lastCell = "",
    worldSeed;
  function streamWorld() {
    const x0 = Math.round(hero.x / span),
      z0 = Math.round(hero.z / span);
    const radius = Math.min(7, Math.max(3, Math.ceil(Math.max(W / H, H / W) * 0.94)));
    const key = x0 + "," + z0 + "," + radius;
    if (lastCell === key) return;
    lastCell = key;
    for (const [id, p] of cells) if (abs(p.x - x0) > radius || abs(p.z - z0) > radius) cells.delete(id);
    function trim(items) {
      let n = 0;
      for (const o of items) if (cells.has(o.cell)) items[n++] = o;
      items.length = n;
    }
    trim(food);
    trim(props);
    trim(pickups);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (max(abs(e.x - hero.x), abs(e.z - hero.z)) > (radius + 0.5) * span) enemies.splice(i, 1);
    }
    for (let x = x0 - radius; x <= x0 + radius; x++)
      for (let z = z0 - radius; z <= z0 + radius; z++) {
        const cell = x + "," + z;
        if (cells.has(cell)) continue;
        cells.set(cell, { x, z });
        let seed = worldSeed ^ Math.imul(x, 73856093) ^ Math.imul(z, 19349663);
        function roll() {
          seed = (seed + 0x6d2b79f5) | 0;
          let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
          n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
          return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
        }
        const at = (a, b) => ({ cell, x: x * span + a, z: z * span + b, dir: roll() * tau });
        if (!x && !z) {
          for (const [a, b] of [
            [1, -2],
            [2, -4],
            [1, -6],
            [-4, -2],
            [-5, 1],
            [-3, 3],
            [2, 5],
            [5, 4],
          ])
            food.push(at(a, b));
          pickups.push({ ...at(-3, 4), kind: 0 });
          spawn(-4, -6, 1, 1);
          spawn(3, -12, hero.lv + 1, 5);
          spawn(-7, 21, hero.lv + 11, 0);
          spawn(5, 7, hero.lv + 2, 4).dir = -0.55;
          props.push({ ...at(6, -3), s: 1.04, type: 0 });
        } else {
          const tree = at(roll() * 12 - 6, roll() * 12 - 6);
          props.push({ ...tree, s: 0.84 + roll() * 0.34, type: roll() < 0.68 ? 0 : 1 });
          // Loose trails leave broad gaps between groups of pickups.
          const vertical = (seed & 4) !== 0;
          for (let i = 0; i < 3; i++) {
            let a = roll() * 8 - 4,
              b = (i - 1) * 5 + roll() * 1.4 - 0.7,
              t = roll() - 0.5;
            for (let j = -1; j <= 1; j++) {
              const along = a + j * 2.35,
                across = b + j * t * 2;
              let p = vertical ? at(across, along) : at(along, across);
              if (dist(p, tree) > 1.85) food.push(p);
            }
          }
          if (roll() < 0.48) {
            const q = at(roll() * 10 - 5, roll() * 10 - 5);
            if (dist(q, tree) > 2) {
              pickups.push({ ...q, kind: floor(roll() * 4) });
              for (let k = food.length - 1; k >= 0 && food[k].cell === cell; k--) if (dist(q, food[k]) < 1.6) food.splice(k, 1);
            }
          }
          let count = roll() < 0.35 ? 2 : 1;
          for (let i = 0; i < count; i++) {
            let p = at(roll() * 11 - 5.5, count === 1 ? roll() * 11 - 5.5 : i ? 4 : -4);
            if (dist(p, hero) > 8 && !enemies.some((e) => dist(p, e) < 6)) {
              let level = roll() < 0.52 ? max(1, hero.lv - floor(roll() * 3)) : hero.lv + 1 + floor(roll() * 4);
              const kind = roll();
              if (kind < 0.14 && dist(p, hero) > 17) level = hero.lv + 9 + floor(roll() * 7);
              spawn(p.x, p.z, level, kind > 0.85 ? 5 : floor(roll() * 5));
            }
          }
        }
        for (let i = 0; i < 9; i++) {
          let o = at(roll() * 16 - 8, roll() * 16 - 8);
          props.push({ ...o, s: 0.46 + roll() * 0.66, type: i < 3 ? 2 : 3 });
        }
      }
  }
  // A replay runs separately from the player's active campaign checkpoint.
  // Permanent cosmetic collection. Zero retains the evolving campaign palette.
  const looks = [
    ["Classic", "089cff", "0053bc", "ffdd3d", "35e8ff"],
    ["Magma", "ed3825", "61192f", "ffad27", "fff57b"],
    ["Glacier", "c5f8ff", "4786cd", "53dcff", "488aff"],
    ["Bramble", "30c978", "0b5352", "cefa38", "fff7ad"],
    ["Eclipse", "292151", "110f27", "b356ff", "ff61e0"],
    ["Sakura", "ff85bf", "a52a76", "ffe2ed", "ffd338"],
    ["Bumble", "ffbd12", "382341", "fff04c", "ffffff"],
    ["Tidal", "06c6bc", "174293", "79ffde", "ffc83f"],
    ["Specter", "ebe5fb", "42365e", "b9a2ff", "92ff6b"],
    ["Inferno", "4a2336", "170f26", "ff4a14", "ffb51c"],
    ["Prism", "8651fc", "34289d", "42f9fa", "ff77d6"],
    ["Sun King", "ffd439", "df681c", "fff9c6", "ff424d"],
  ];
  let owned = [0],
    equipped = 0,
    rolls = 0,
    closet = false,
    selected = 0,
    spin = null,
    revealed = false;
  const previewCam = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 80);
  function openCloset() {
    endTour();
    release();
    closet = true;
    selected = equipped;
    revealed = false;
  }
  function closeCloset() {
    spin = null; // The unlock is saved when the roll begins.
    closet = false;
    release();
  }
  function saveLooks() {
    save(state === "win" ? savePoint : { stage, perks, kills, lv: hero.lv, xp: hero.xp, hp });
  }
  function rollSkin() {
    const pool = looks.map((_, i) => i).filter((i) => !owned.includes(i));
    if (!rolls || spin || !pool.length) return;
    const winner = pool[floor(r() * pool.length)];
    rolls--;
    owned.push(winner);
    spin = { pool, winner, at: performance.now(), step: -1 };
    revealed = false;
    saveLooks();
  }
  function badge(i, x, y, scale = 1) {
    const [, base, shade, edge] = looks[i];
    c.save();
    c.translate(x, y);
    c.scale(U * scale, U * scale);
    for (const [color, d] of [
      [edge, "M-13 3L-23 -4L-15 -6L-19 -16L-8 -13L-7 -22L2 -14Z"],
      [shade, "M-14 14Q-21 -12 -3 -12L12 3L17 10Q11 17 -2 14Z"],
      [base, "M-15 10Q-21 -12 -5 -14Q6 -16 10 -5Q22 -5 20 7Q10 13 -2 7L-6 12Z"],
      ["ffffff", "M-5 -7A5 5 0 1 1 -5 -6.99M4 10L8 14L10 10Z"],
      ["142339", "M0 -7A3 3 0 1 1 0 -6.99M13 0h3v3h-3Z"],
    ]) {
      c.fillStyle = "#" + color;
      c.fill(new Path2D(d));
    }
    c.restore();
  }
  let portraits;
  // Render the catalogue once in a single pass and crop the cards from the atlas.
  function catalogue() {
    const camera = new T.OrthographicCamera(-12, 12, 9, -9, 0.1, 100);
    camera.position.set(0, 12, 35);
    camera.lookAt(0, 1.7, 0);
    for (let i = 0; i < looks.length; i++) {
      const row = floor(i / 4);
      dino({
        x: ((i % 4) - 1.5) * 6,
        z: 0,
        lift: ((1 - row) * 6 * Math.hypot(35, 10.3)) / 35,
        lv: 1,
        step: 0,
        dir: 0.91,
        preview: true,
        form: i,
      });
    }
    const w = min(W, (H * 4) / 3, 560),
      h = w * 0.75;
    renderer.setViewport(0, 0, w, h);
    renderer.setClearColor(0x263e60);
    renderScene(camera);
    const src = renderer.domElement;
    portraits = document.createElement("canvas");
    portraits.width = 512;
    portraits.height = 384;
    portraits.getContext("2d").drawImage(src, 0, src.height - (h * src.height) / H, (w * src.width) / W, (h * src.height) / H, 0, 0, 512, 384);
    for (const batch of Object.values(batches)) batch.count = 0;
  }
  function wardrobe() {
    if (!portraits) catalogue();
    const x = W / 2,
      y = H / 2,
      t = performance.now() / 1000;
    buttons = [];
    if (spin) {
      const f = clamp((performance.now() - spin.at) / 1550, 0, 1);
      const step = floor(15 * (1 - (1 - f) ** 2));
      if (step !== spin.step) {
        selected = spin.pool[step % spin.pool.length];
        spin.step = step;
        beep(350 + step * 21, 570, 0.06);
      }
      if (f >= 1) {
        selected = spin.winner;
        spin = null;
        revealed = true;
        beep(610, 1380, 0.4);
      }
    }
    const model = { x: 0, z: 0, dir: 0.94 + 0.61 * sin(t * 1.15), step: t * 2, lv: hero.lv, preview: true };
    dino(model);
    previewCam.position.set(0, 5, 11);
    previewCam.lookAt(0, 1.83, 0);
    renderer.setClearColor(0x263e60);
    const side = min(W, H);
    renderer.setViewport(0, 0, side, side);
    renderScene(previewCam);
    renderer.setViewport(0, 0, W, H);
    c.fillStyle = "#0d1b32";
    c.fillRect(0, 0, W, H);
    panel(350, 568, ink, "#93b7d6", 26, closeCloset);
    txt(revealed ? "NEW SKIN" : "SKINS", x, y - 246 * U, 25, gold);
    txt(owned.length + "/" + looks.length, x - 124 * U, y - 245 * U, 15, mint, 0);
    if (!spin) button("×", x + 139 * U, y - 248 * U, 40, 36, closeCloset, white);
    const src = renderer.domElement,
      px = (src.width * side) / W;
    box(x, y - 131 * U, 316, 180, "#263e60", null, 18);
    c.drawImage(src, 0, src.height - px, px, px, x - 90 * U, y - 221 * U, 180 * U, 180 * U);
    if (revealed)
      for (let j = 0; j < 10; j++) {
        const a = t * 0.45 + (j * 2 * PI) / 10;
        txt("✦", x + 115 * U * cos(a), y + (-131 + 66 * sin(a)) * U, 14 + 5 * sin(j + t * 4), gold, 0);
      }
    txt(looks[selected][0].toUpperCase(), x, y - 51 * U, 18, white);
    looks.forEach((v, i) => {
      const a = x + ((i % 4) - 1.5) * 79 * U,
        b = y + (3 + floor(i / 4) * 70) * U;
      const unlocked = owned.includes(i);
      box(a, b, 70, 60, unlocked ? "#39617a" : "#26354e", selected === i ? gold : i === equipped ? mint : null, 13);
      c.save();
      c.beginPath();
      c.roundRect(a - 33 * U, b - 28 * U, 66 * U, 56 * U, 11 * U);
      c.clip();
      c.drawImage(portraits, (i % 4) * 128, floor(i / 4) * 128, 128, 128, a - 34 * U, b - 34 * U, 68 * U, 68 * U);
      c.restore();
      if (!unlocked) {
        box(a - 24 * U, b + 15 * U, 8, 11, ink, white, 5);
        box(a - 24 * U, b + 20 * U, 15, 11, white, ink, 4);
      } else if (i === equipped) txt("✓", a - 23 * U, b + 17 * U, 17, mint);
      if (!spin)
        buttons.push({
          x: a,
          y: b,
          w: 70,
          h: 60,
          fn: () => {
            selected = i;
            revealed = false;
          },
        });
    });
    if (spin) return;
    const active = equipped === selected,
      unlocked = owned.includes(selected);
    if (rolls) button("ROLL ×" + rolls, x - 80 * U, y + 225 * U, 147, 51, rollSkin);
    const a = rolls ? x + 80 * U : x,
      w = rolls ? 147 : 220;
    if (unlocked)
      button(
        active ? (state === "win" ? "NEXT" : "EQUIPPED") : "EQUIP",
        a,
        y + 225 * U,
        w,
        51,
        () => {
          if (!active) {
            equipped = selected;
            saveLooks();
            beep(370, 820, 0.2);
          }
          closeCloset();
        },
        mint,
      );
    else txt("LOCKED", a, y + 225 * U, 16, "#9cb4cd", 0);
    if (!rolls && !unlocked) txt("Win a map to roll", x, y + 193 * U, 14, white, 0);
  }
  function renderScene(camera) {
    for (let b of Object.values(batches)) {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  let cleared = 0,
    campaign = null,
    mapPage = 0,
    mapsOpen = false;
  function currentMap() {
    return campaign?.stage ?? stage;
  }
  function openMaps() {
    endTour();
    if (edit || boss || !["hunt", "ready"].includes(state)) return;
    release();
    mapsOpen = true;
    mapPage = floor((currentMap() - 1) / 5);
  }
  function travel(n) {
    if (!mapsOpen || !Number.isInteger(n) || n < 1) return;
    if (n === stage) {
      mapsOpen = false;
      release();
      return;
    }
    if (campaign && n === campaign.stage) {
      resumeCampaign();
      return;
    }
    if (n > cleared) return;
    if (!campaign) campaign = { stage, kills, perks: [...perks], lv: hero.lv, xp: hero.xp, hp };
    mapsOpen = false;
    const replay = { stage: n, kills: campaign.kills, perks: campaign.perks };
    start(replay);
    save(replay);
  }
  function resumeCampaign() {
    if (!campaign) return;
    const point = campaign;
    campaign = null;
    mapsOpen = false;
    start(point);
    save(point);
  }
  function atlasButton() {
    const x = 32 * U,
      y = 39 * U;
    box(x, y, 48, 48, ink, null, 15);
    c.save();
    c.translate(x, y - 5 * U);
    c.scale(U, U);
    for (const [color, d] of [
      ["#65f2a4", "M-15 -8L-5 -12V7L-15 11Z"],
      ["#34af8f", "M-5 -12L5 -8V11L-5 7Z"],
      ["#fecc53", "M5 -8L15 -12V7L5 11Z"],
    ]) {
      c.fillStyle = color;
      c.fill(new Path2D(d));
    }
    c.restore();
    txt("MAPS", x, y + 13 * U, 10, white, 0);
    buttons.push({ x, y, w: 54, h: 54, fn: openMaps });
    const sy = 96 * U;
    box(x, sy, 48, 48, ink, null, 15);
    badge(equipped, x, sy - 4 * U, 0.68);
    txt("SKINS", x, sy + 13 * U, 10, white, 0);
    if (rolls) box(x + 19 * U, sy - 19 * U, 12, 12, gold, ink, 7);
    buttons.push({ x, y: sy, w: 54, h: 54, fn: openCloset });
  }
  function landscape(k, x, y, locked) {
    c.save();
    c.translate(x, y);
    c.scale(U, U);
    c.beginPath();
    c.roundRect(-38, -25, 76, 50, 10);
    c.clip();
    const sky = c.createLinearGradient(0, -25, 0, 20);
    sky.addColorStop(0, ["#3ac9fa", "#ff833e", "#6597ee", "#6f3471", "#bc86ff"][k]);
    sky.addColorStop(1, "#fff8c0");
    c.fillStyle = sky;
    c.fillRect(-40, -26, 80, 54);
    const circle = (a, b, r, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(a, b, r, 0, tau);
      c.fill();
    };
    const path = (d, col) => {
      c.fillStyle = col;
      c.fill(new Path2D(d));
    };
    circle(19, -12, 8, "#ffef9a");
    path("M-40 3L-25 -8L-14 -1L4 -16L24 1L31 -9L41 6V25H-40Z", ["#2eac90", "#df8746", "#698abe", "#402948", "#935b9b"][k]);
    path("M-40 6Q-15 -5 5 6T40 3V26H-40Z", "#" + zones[k][2]);
    path("M-40 16Q0 21 41 6V26H-40Z", "#" + zones[k][1]);
    if (k === 0) {
      path("M-18 17Q-24 0 -16 -12Q-19 0 -13 17Z", "#93522f");
      for (let j = 0; j < 6; j++) {
        c.save();
        c.translate(-16, -9);
        c.rotate(j * 1.04);
        path("M0 0Q5 -9 18 -3Q8 -4 0 2Z", j % 2 ? "#006c50" : "#89ee3e");
        c.restore();
      }
    } else if (k === 1) {
      path("M-20 18V4Q-31 6 -29 -7H-25V-1H-20V-15H-14V-5H-10V-11H-6Q-4 2 -14 0V18Z", "#23896a");
      circle(-16, -16, 3, "#ff4581");
    } else if (k === 2) {
      path("M-6 -6L4 -16L16 -6L9 -8L5 -4L1 -8Z M-28 15L-21 2H-25L-17 -14L-9 2H-13L-6 15Z", white);
    } else if (k === 3) {
      path("M-32 19L-14 -10H-4L18 19Z", "#392944");
      path("M-14 -10H-4L6 3L-6 -3L0 14L-12 0L-20 4Z", "#ff552a");
      for (let i = 0; i < 5; i++) circle(-16 + i * 4, -15 - (i % 3) * 3, 1.6, gold);
    } else {
      path("M-19 15L-16 -7H-13L-11 15Z", "#844152");
      for (let i = 0; i < 5; i++) circle(-25 + i * 5, -3 - (i % 3) * 5, 9, i % 2 ? "#ffd0e8" : "#fb64a7");
    }
    if (locked) {
      c.fillStyle = "#101b3385";
      c.fillRect(-40, -26, 80, 54);
    }
    c.restore();
  }
  function maps(mid, cy) {
    c.fillStyle = "#091a31b0";
    c.fillRect(0, 0, W, H);
    const close = () => {
      mapsOpen = false;
      release();
    };
    panel(350, 502, ink, "#d4ebff", 27, close);
    txt("MAPS", mid, cy - 211 * U, 26, gold);
    button("×", mid + 140 * U, cy - 214 * U, 40, 36, close, white);
    for (let i = 0; i < 5; i++) {
      const n = mapPage * 5 + i + 1,
        current = n === currentMap(),
        done = n <= cleared || current,
        y = cy + (i - 2) * 69 * U - 6 * U;
      box(mid, y, 316, 62, current ? "#493d2b" : done ? "#264b61" : "#203149", current ? gold : done ? "#64e4bd" : null, 13);
      landscape(i, mid - 115 * U, y, !done);
      txt(zones[i][0], mid + 21 * U, y - (current ? 8 : 0) * U, 17, done ? white : "#95a9c1", 0);
      if (current) txt("CONTINUE", mid + 21 * U, y + 13 * U, 11, gold, 0);
      const x = mid + 128 * U;
      if (done) {
        box(x, y, 36, 36, current ? gold : mint, null, 18);
        txt("▶", x + U, y, 17, ink, 0);
        buttons.push({ x: mid, y, w: 316, h: 62, fn: () => travel(n) });
      } else {
        c.beginPath();
        c.arc(x, y - 4 * U, 7 * U, PI, tau);
        c.strokeStyle = "#95a9c1";
        c.lineWidth = 4 * U;
        c.stroke();
        box(x, y + 5 * U, 21, 15, "#95a9c1", null, 4);
        box(x, y + 5 * U, 4, 7, ink, null);
      }
    }
    if (currentMap() > 5) {
      if (mapPage > 0) button("‹", mid - 137 * U, cy + 202 * U, 36, 38, () => mapPage--, white);
      if ((mapPage + 1) * 5 < currentMap()) button("›", mid + 137 * U, cy + 202 * U, 36, 38, () => mapPage++, white);
      txt("×" + (mapPage + 1), mid - 85 * U, cy - 211 * U, 16, white);
    }
    if (campaign) button("End replay", mid, cy + 202 * U, 186, 42, resumeCampaign);
    else txt(cleared ? "Replay or continue" : "Defeat the boss to unlock more", mid, cy + 201 * U, 15, white, 0);
  }
  function start(data) {
    stage = data?.stage || 1;

    perks = data?.perks?.slice() || [0, 0, 0, 0];
    kills = data?.kills || 0;
    zone = zones[(stage - 1) % zones.length];
    state = "ready";
    hp = min(maxHealth(), data?.hp ?? maxHealth());
    regenDelay = 0;
    boss = null;
    hurt = cd = dash = shake = ttl = 0;
    hero = { x: 0, z: 0, dir: 0.92, step: 0, lv: data?.lv || 1, xp: data?.xp || 0, pop: 0 };
    angle = hero.dir;
    enemies = [];
    stones.length = 0;
    food = [];
    pickups = [];
    buffs.fill(0);
    buffs[3] = data?.doubleXP || 0;
    hint = 4;
    props = [];
    nextEvent = 10 + r() * 12;
    encounter = null;
    finish = 0;
    knockouts = [];
    sparks = [];
    pops = [];
    fx = [];
    worldSeed = floor(r() * 2147483647);
    cells.clear();
    lastCell = "";
    streamWorld();
    release();
  }
  function save(point) {
    savePoint = point;
    lib.saveUserGameState({ point, muted, cleared, owned: [...owned], equipped, rolls, campaign: point === campaign ? null : campaign }).catch(() => {});
  }
  // Timed biome encounters share the hunt's movement and collision rules.
  let encounter = null,
    nextEvent = 0,
    finish = 0,
    knockouts = [],
    sparks = [];

  const smooth = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const eventNames = ["Sun Scarabs", "Gold Rush", "Ice Shards", "Ember Eggs", "Moonwings"];
  const accents = ["a8ff5a", "ffbf26", "6ceaff", "ff6433", "ff81cc"];
  function beginEvent() {
    const kind = (stage - 1) % 5;
    encounter = { kind, t: 16, next: 0, items: [], caught: 0, phase: r() * tau };
    beep(285, 960, 0.43, "triangle", 0.16);
  }
  function events(dt) {
    if (!encounter) {
      if ((nextEvent -= dt) <= 0) beginEvent();
      return;
    }
    const e = encounter,
      k = e.kind;
    e.t -= dt;
    e.next -= dt;
    if (e.t <= 0) {
      encounter = null;
      nextEvent = 24 + r() * 20;
      return;
    }
    if (e.next <= 0 && e.t > 0.75) {
      e.next = 1.03 + r() * 0.4;
      e.phase += 1.17;
      const a = hero.dir + sin(e.phase) * 0.58;
      for (let j = 0; j < (k === 1 ? 2 : 1); j++) {
        let range = 6.9 + j * 2.35;
        const x = hero.x + sin(a) * range,
          z = hero.z + cos(a) * range;
        if (!e.items.some((p) => hypot(p.x - x, p.z - z) < 1.9)) e.items.push({ x, z, life: 5, age: 0, dir: r() * tau, seed: r() * tau });
      }
    }
    for (const p of e.items) {
      p.life -= dt;
      p.age += dt;
      if (k === 0 || k === 4) {
        p.dir += sin(p.seed + time * 2) * dt * 2;
        p.x += dt * 1.35 * sin(p.dir);
        p.z += dt * 1.35 * cos(p.dir);
      }
      if (p.life > 0 && dist(p, hero) < 0.9 + size(hero)) {
        p.life = 0;
        e.caught++;
        if (k === 4) hp = min(maxHealth(), hp + 10);
        const complete = e.caught === 5;
        eat(p, complete ? 24 : 3, false);
        burst(p, accents[k], complete ? 25 : 8);
        beep(480 + e.caught * 85, 1150, 0.19, "triangle");
        if (complete) {
          const power = [0, 3, 2, 1, 3][k];
          buffs[power] = durations[power];
          e.t = 0;
          say(["MAGNET", "2× XP", "SPEED", "SHIELD", "2× XP"][k], 1.2);
          break;
        }
      }
    }
    e.items = e.items.filter((p) => p.life > 0);
  }
  // Each event has a distinct collectible silhouette and one compact progress badge.
  function drawEvent() {
    const e = encounter,
      k = e.kind;
    for (const item of e.items) {
      const t = time + item.seed,
        fly = k === 0 || k === 4;
      let h = 0.82 + 0.17 * sin(t * 4) + (fly ? 0.34 : 0);
      const scale = min(1, item.age * 6, item.life * 3);
      if (scale <= 0) continue;
      shadow(item, 0.72 * scale, 0.46 * scale);
      const p = local(item, scale, k === 1 ? t * 2 : k === 2 ? t : fly ? 0.55 * sin(t * 3) : 0);
      if (fly) {
        const beat = sin(t * 12);
        for (let j of [-1, 1]) {
          const x = j * (0.62 - 0.09 * beat);
          if (k === 0) {
            p("fffbd3", x, h + 0.18 * beat, -0.14, 0.55, 0.09, 0.28, "ball", 0.12, j * beat * 0.62);
            p("9af8ee", x * 0.87, h + 0.16 * beat, 0.24, 0.31, 0.083, 0.19, "ball", 0.12, j * beat * 0.52);
          } else {
            for (let i = 0; i < 2; i++) {
              const z = i ? 0.39 : -0.25;
              p("512691", x, h + 0.24 * beat, z, i ? 0.43 : 0.6, 0.17, i ? 0.4 : 0.52, "ball", 0.12, j * beat * 0.58);
              p(i ? "ff8ebc" : "df69ff", x, h + 0.31 * beat + 0.08, z, i ? 0.35 : 0.51, 0.15, i ? 0.33 : 0.44, "ball", 0.12, j * beat * 0.58);
              p("fff3db", x * 1.27, h + 0.42 * beat + 0.2, z, 0.135, 0.08, 0.14);
            }
          }
        }
        p(k === 0 ? "ffc517" : "76269f", 0, h, 0, k === 0 ? 0.41 : 0.17, 0.31, 0.62);
        if (k === 0) {
          p("fff595", 0, h + 0.16, 0, 0.31, 0.24, 0.5);
          p("f49213", 0, h + 0.35, 0, 0.046, 0.069, 0.48);
        }
        p("242446", 0, h, 0.44, 0.275, 0.26, 0.25);
        for (let j of [-1, 1]) p("fffabb", 0.13 * j, h + 0.12, 0.62, 0.064);
      } else if (k === 1) {
        p("b96109", 0, h, 0, 0.7, 0.25, 0.7, "tube", PI / 2);
        for (let j of [-1, 1]) {
          p("ffbf16", 0, h, j * 0.13, 0.68, 0.12, 0.68, "tube", PI / 2);
          p("ffe674", 0, h, j * 0.2, 0.54, 0.06, 0.54, "tube", PI / 2);
          p("ff9716", 0, h, j * 0.24, 0.28, 0.36, 0.078, "rock");
        }
      } else if (k === 2) {
        for (let i = -1; i <= 1; i++) {
          p("2876de", i * 0.32, h - 0.1, 0, 0.29, i ? 0.63 : 1.04, 0.36, "rock", 0, -i * 0.45);
          p("6cefff", i * 0.32, h + 0.1, 0.08, 0.255, i ? 0.59 : 0.96, 0.32, "rock", 0, -i * 0.45);
          p("efffff", i * 0.36, h + 0.31, 0.19, 0.09, 0.41, 0.13, "rock", 0, -i * 0.45);
        }
      } else {
        p("80224c", 0, h, 0, 0.61, 0.8, 0.61);
        p("ff4d21", 0, h + 0.13, 0, 0.55, 0.77, 0.55);
        for (let j = 0; j < 6; j++) {
          const a = (j * tau) / 6;
          p("ffdc56", 0.46 * sin(a), h + 0.21, 0.46 * cos(a), 0.13, 0.32, 0.13, "rock", 0.41);
          p("ffb420", 0.23 * sin(a), h + 1 + sin(t * 7 + j) * 0.11, 0.22 * cos(a), 0.12, 0.53, 0.12, "cone", 0.3);
        }
      }
      for (let j = 0; j < 3; j++) {
        const a = t * 2 + (j * tau) / 3,
          sz = 0.09 + 0.055 * sin(a * 4);
        p("fff8cb", sin(a) * 0.95, h + 0.4 + 0.43 * sin(a * 3 + j), cos(a) * 0.95, sz, 0.17, sz, "rock");
      }
    }
  }
  function eventBadge(x, y) {
    const e = encounter,
      k = e.kind,
      col = "#" + accents[k];
    box(x, y, 164, 45, ink, null, 14);
    c.save();
    c.translate(x - 60 * U, y);
    c.scale(U, U);
    function oval(cx, cy, rx, ry, angle, fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, angle, 0, tau);
      c.fill();
    }
    if (k === 0 || k === 4) {
      for (const j of [-1, 1]) {
        oval(j * 9, -4, 7, 10, j * 0.8, k === 0 ? "#fff1c4" : "#d974ff");
        oval(j * 8, 6, 6, 6, 0, k === 0 ? "#79efee" : "#fc86cc");
        oval(j * 11, -5, 2, 2, 0, white);
      }
      oval(0, 0, k === 0 ? 6 : 3, 11, 0, k === 0 ? gold : "#71349a");
      oval(0, -8, 4, 4, 0, k === 0 ? ink : "#ffbaff");
    } else if (k === 1) {
      oval(0, 0, 13, 14, 0, gold);
      oval(0, 0, 10, 11, 0, "#ff9b24");
      c.fillStyle = "#fff6a2";
      c.fill(new Path2D("M0 -9L6 0L0 9L-6 0Z"));
    } else if (k === 2) {
      for (let j = -1; j < 2; j++) {
        c.save();
        c.rotate(j * 0.48);
        c.fillStyle = j ? "#58bcff" : "#ceffff";
        c.fill(new Path2D("M0 -17L6 -6L4 10L0 14L-5 10L-6 -6Z"));
        c.restore();
      }
    } else {
      oval(0, 2, 11, 13, 0, "#ff4726");
      c.fillStyle = gold;
      c.fill(new Path2D("M-9 -5L-9 -15L-4 -9L0 -18L5 -9L9 -14L9 -4L0 1Z"));
      oval(2, 7, 3, 4, 0, gold);
    }
    c.restore();
    txt(eventNames[k], x, y - 8 * U, 11, white, 0);
    for (let i = 0; i < 5; i++) box(x + (i * 12 - 24) * U, y + 8 * U, 10, 7, i < e.caught ? col : "#485776", null, 3);
    c.beginPath();
    c.arc(x + 60 * U, y, 14 * U, -PI / 2, (tau * e.t) / 16 - PI / 2);
    c.strokeStyle = col;
    c.lineWidth = 2.5 * U;
    c.stroke();
    txt(Math.ceil(e.t), x + 60 * U, y, 12, white, 0);
  }
  function explode(o, col, big = false) {
    const scale = big ? 2.6 : 1.02 + size(o) * 0.43;

    for (let i = 0; i < (big ? 92 : 18); i++) {
      const a = i * 2.4,
        radius = (2 + r() * 4) * scale,
        life = (0.42 + r() * 0.4) * (big ? 1.5 : 1);
      sparks.push({
        x: o.x,
        z: o.z,
        y: scale,
        t: life,
        life,
        dx: sin(a) * radius,
        dz: cos(a) * radius,
        dy: 3 + r() * 6,
        kind: big ? "spark" : i % 4 === 0 ? "cut" : "drop",
        col: big ? (i % 4 === 0 ? "ffffff" : i % 3 === 0 ? "ffe055" : col) : i % 2 ? "ea2231" : "ac1029",
        scale,
        spin: rand(11),
      });
    }
  }
  function tickParticles(dt) {
    for (let o of knockouts) {
      o.age += dt;
      o.dir += dt * 5;
      o.lift = 0.48 * sin(min(1, o.age / 0.38) * PI);
      o.shrink = 1 - smooth(o.age / 0.38);
      if (!o.burst && o.age > 0.075) {
        o.burst = true;
        explode(o, ["ff554c", "ff992a", "eb50df", "12e2ca", "8645bd", "aa6033"][o.type]);
      }
    }
    knockouts = knockouts.filter((o) => o.age < 0.37);
    for (let f of sparks) {
      f.t -= dt;
      f.x += f.dx * dt;
      f.z += f.dz * dt;
      f.y += f.dy * dt;
      f.dy -= dt * 21;
    }
    sparks = sparks.filter((p) => p.t > 0 && p.y > 0);
  }
  function drawParticles() {
    for (let o of knockouts) dino(o);
    for (let f of sparks) {
      const a = (f.t / f.life) * f.scale * 0.14;
      if (f.kind === "cut") {
        const p = local({ x: f.x, z: f.z, lift: f.y }, min(1.05, a * 6.2), f.spin * f.t);
        p("ad1428", 0, 0, 0, 0.36, 0.19, 0.25, "rock", 0.35);
        p("ffb193", 0, 0.063, 0, 0.35, 0.17, 0.24, "rock", 0.35);
        p("fa3a44", 0, 0.12, 0, 0.29, 0.15, 0.21, "rock", 0.35);
        p("ffeac4", 0.09, 0.245, 0, 0.069, 0.042, 0.08);
      } else if (f.kind === "drop")
        put("ball", f.col, f.x, f.y, f.z, a * 0.63, a * 0.72, a * 1.25, Math.atan2(-f.dy, hypot(f.dx, f.dz)), Math.atan2(f.dx, f.dz));
      else put("box", f.col, f.x, f.y, f.z, a, a * 2.4, a * 0.7, f.t * f.spin, f.t * 6, f.spin);
    }
  }
  function arena() {
    // Layered basalt perimeter and inset flagstones. The inside edge follows the combat bounds.
    const color = accents[(stage - 1) % 5];
    const stone = [
      ["878396", "918b9d", "837f93", "8a8699"],
      ["a16f55", "b48362", "b27853", "a67358"],
      ["5988a9", "6194b5", "5782a3", "6292af"],
      ["613f52", "70475a", "543643", "603946"],
      ["84659a", "86699f", "7b6397", "8b709d"],
    ][(stage - 1) % 5];
    put("box", "393647", 0, -0.55, 0, 21, 1, 21);
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        put("box", stone[(i * 17 + j * 7 + i * j + 90) % 4], i * 3, -0.17, j * 3, 2.966, 0.32, 2.966);
      }
    for (let n = 0; n < 4; n++) {
      const lower = n < 2 ? smooth(finish / 1.48) * smooth(((n === 0 ? hero.z : hero.x) - 3) / 5) * 5 : 0;
      const side = local({ x: 0, z: 0, lift: -lower }, 1, (n * PI) / 2);
      side(color, 0, 0.012, 9.96, 20, 0.02, 0.1, "box");
      for (let i = -5; i <= 5; i++) {
        const a = i * 1.94,
          v = sin(i * 17 + n * 18),
          h = (1.34 + 0.42 * v) * (n === 0 ? 0.68 : 1);
        side("433e57", a, h * 0.5 - 1, 12.3, 1.66, h + 1.25, 1.73, "rock", 0.08, v * 0.14);
        side("696781", a, h - 0.32, 12.1, 1.47, 0.84, 1.55, "rock", 0.1, v * 0.21);
        side("aaa2b5", a, h + 0.11, 12.1, 1.19, 0.47, 1.26, "rock", 0.08, v * 0.19);
        side("343148", a + v, h - 1, 14.4, 2.23, 1.84, 2.77, "rock", 0.11, v);
        for (let l = 0; l < 3; l++) {
          const drift = sin(23 * i + l * 5 + n * 17);
          side("39374b", a + drift, -1.7, 17 + 3.4 * l, 2.1, 1.9 + drift, 2.65, "rock", drift * 0.51, v);
        }
        if (i === -4 || i === 4) {
          side("30283d", a, h + 0.68, 11.24, 0.54, 0.88, 0.54, "tube");
          side("edaa54", a, h + 1.1, 11.24, 0.59, 0.22, 0.59, "tube");
          side("ff7026", a, h + 1.61, 11.24, 0.44, 0.77 + 0.18 * sin(time * 11 + i), 0.44, "rock");
          side("fff181", a, h + 1.52, 10.98, 0.26, 0.56, 0.26, "rock");
          for (let j = 0; j < 4; j++) {
            const u = (time * 1.35 + j * 0.25 + n * 0.11) % 1;
            side("ffca47", a + 0.4 * sin(j + u * 5), h + 1.9 + 1.75 * u, 11, 0.085 * (1 - u), 0.15 * (1 - u), 0.085 * (1 - u), "rock");
          }
        }
      }
    }
    for (let i = 0; i < 36; i++) {
      const p = local({ x: 0, z: 0 }, 1, (i * tau) / 36);
      p("625d74", 0, 0.005, 5.25, 0.84, 0.019, 0.19, "box");
      if (i % 3 === 0) p("c2b9c9", 0, 0.006, 5.75, 0.28, 0.02, 0.5, "box");
    }
    for (let j = -1; j <= 1; j++) put("rock", "696579", j * 0.88, 0.001, 0, 0.26, 0.013, 1.7, 0, -0.25);
  }
  function finishBoss() {
    state = "cinema";
    finish = 0;
    shake = 0;
    dash = 0;
    hurt = 0;
    ttl = 0;
    pops = [];
    fx = [];
    boss.phase = "fall";
    boss.flash = 0.15;
    boss.facing = boss.dir;
    hero.facing = hero.dir;
    release();
    beep(115, 29, 0.95, "sawtooth", 0.08);
  }
  function film(dt) {
    const was = finish;
    finish += dt;
    const b = boss,
      t = finish;
    b.flash -= dt;
    b.dir = b.facing + smooth(t / 1.1) * PI * 0.8;
    b.lift = 1.5 * sin(PI * min(1, t / 1.15));
    b.shrink = 1 - smooth((t - 0.58) / 0.57);
    if (was < 1.04 && t >= 1.04) {
      explode(b, "ffb337", true);
      beep(90, 31, 0.45, "triangle", 0.26);
    }
    hero.dir = hero.facing + Math.atan2(sin(0.48 - hero.facing), cos(0.48 - hero.facing)) * smooth((t - 0.75) / 1.35);
    hero.lift = 1.05 * sin(PI * clamp((t - 1.95) / 0.64, 0, 1));
    if (was < 2.1 && t >= 2.1) {
      explode(hero, "ffda46", true);
      beep(410, 1220, 0.57, "triangle", 0.18);
    }
    if (t >= 3.25) {
      hero.lift = 0;
      folded = false;
      state = "win";
      if (rolls) openCloset();
    }
  }
  function trophy() {
    const t = smooth((finish - 0.72) / 1.43),
      p = local(
        {
          x: boss.x + (hero.x - boss.x) * t,
          z: boss.z + (hero.z - boss.z) * t,
          lift: 6.25 + sin(t * PI) * 2.5 - t * 1.18 + 0.12 * sin(time * 5),
        },
        1.35,
        finish * 3,
      );
    p("f6a319", 0, 0, 0, 0.72, 0.44, 0.72, "tube");
    for (let i = 0; i < 6; i++) p("ffe547", 0.54 * sin((i * PI) / 3), 0.4, 0.54 * cos((i * PI) / 3), 0.25, 0.78, 0.25, "cone");
    p("6ffbff", 0, 0.19, 0, 0.39, 0.45, 0.39, "rock");
  }
  function burst(o, col, n = 12) {
    for (let i = 0; i < n; i++)
      fx.push({
        x: o.x,
        z: o.z,
        y: 0.6,
        t: 0.5,
        v: r() * 6 + 2,
        a: rand(6),
        b: rand(6),
        col: i % 3 ? col : "ffffff",
      });
  }
  function pop(o, str, col = gold) {
    pops.push({ x: o.x, z: o.z, t: 0.82, str, col });
  }
  function say(s, t = 1.6) {
    message = s;
    ttl = t;
  }
  const levelCap = 30;
  function maxHealth() {
    return 100 + 25 * perks[2];
  }
  function cost(lv) {
    return Math.ceil((cfg.baseXP || 9) * 1.1 ** (lv - 1) * (1 + min(stage - 1, 8) * 0.04));
  }
  function eat(o, n, prey = n > 1) {
    if (buffs[3] > 0) n *= 2;
    hero.xp += n;
    let lv = hero.lv;
    while (lv < levelCap && hero.xp >= cost(lv)) {
      hero.xp -= cost(lv);
      lv++;
    }
    if (!prey) burst(o, n > 1 ? "ffa824" : "fff29b", n > 1 ? 21 : 6);
    if (prey || n === 1 || n === 2) bite(prey);
    else beep(480, 950);
    if (lv > hero.lv) {
      hero.lv = lv;
      hero.pop = 0.18;
      if (lv % 5 === 0) {
        say("EVOLVED!", 1.05);
        hero.pop = 0.46;
        burst(hero, "4efeff", 32);
      }
      if (lv === 10 || lv === 20 || lv === 25) {
        hp = maxHealth();
        regenDelay = 0;
        burst(hero, "ffd940", 36);
        save({ stage, perks, kills, lv, xp: hero.xp });
      }
      pop({ x: hero.x, z: hero.z - 3.5 }, "↑ " + lv + "!", mint);
      beep(320, 1250, 0.32, "triangle", 0.17);
    } else {
      pops = pops.filter((a) => a.str[0] !== "+");
      pop({ x: hero.x + 1.85, z: hero.z + 1 }, "+" + n);
    }
    if (prey) {
      kills++;
      knockouts.push({ ...o, age: 0 });
      beep(128, 42, 0.14, "triangle", 0.08);
      if (kills % 3 === 0 && hp < maxHealth()) {
        hp = min(maxHealth(), hp + 15);
        pop(hero, "+15", mint);
      }
    }
  }
  function damage(o) {
    if (hurt > 0 || dash > 0 || buffs[1] > 0 || state === "dead") return;
    hurt = 1.65;
    hp = max(0, hp - (boss ? 35 : 30));
    regenDelay = 5;
    shake = 0.42;

    burst(hero, "ff4146");
    beep(170, 38, 0.36, "sawtooth");
    let a = aim(o, hero);
    move(hero, a, 2.1, boss ? 9 : Infinity);
    if (!hp) {
      state = "dead";
      release();
      respawnTimer = 1.15;
      save({ stage, perks, kills, lv: max(1, hero.lv - 3), xp: 0 });
    }
  }
  function move(o, a, v, radius = Infinity) {
    o.x = clamp(o.x + sin(a) * v, -radius, radius);
    o.z = clamp(o.z + cos(a) * v, -radius, radius);
  }
  const powerIcons = [0, 7, 3, 4],
    powerColors = ["#60ffe2", "#73cfff", "#b8ff65", "#ffe36a"],
    durations = [12, 7, 9, 12];
  const stones = [];
  function hunt(dt) {
    for (let i = stones.length - 1; i >= 0; i--) {
      const a = stones[i];
      a.t += dt;
      if (a.t >= 0.82) {
        stones.splice(i, 1);
        burst(a, "a58a69", 9);
        if (dist(a, hero) < 1.32) damage(a.from);
        if (state === "dead") return;
      }
    }
    streamWorld();
    events(dt);
    if (state === "dead") return;
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      if (dist(p, hero) < size(hero) + 0.64) {
        buffs[p.kind] = durations[p.kind];
        burst(p, powerColors[p.kind].slice(1), 15);
        beep(450, 1360, 0.37, "triangle", 0.19);
        say(["MAGNET", "SHIELD", "SPEED", "2× XP"][p.kind], 0.9);
        pickups.splice(i, 1);
      }
    }
    for (let i = food.length - 1; i >= 0; i--) {
      const o = food[i];
      let d = dist(o, hero);
      if (d < (buffs[0] > 0 ? 6.6 : 1.38) + floor(hero.lv / 10) * 0.24 + perks[0] * 0.63 + size(hero) * 0.36) move(o, aim(o, hero), min(d, dt * 22));
      if (d < 0.74 * size(hero) + 0.29) {
        eat(o, 1);
        food.splice(i, 1);
      }
    }
    for (let i = enemies.length - 1; i >= 0; i--) {
      const o = enemies[i];
      let d = dist(o, hero),
        weak = o.lv <= hero.lv;
      o.t -= dt;
      if (o.t < 0) {
        o.t = 1 + r() * 2;
        o.target = rand(PI);
      }
      if (d > max(32, view || 0) && o.lv < hero.lv - 4) o.lv = hero.lv + floor(r() * 9) - 3;
      let hunting = d < (weak ? 4.5 : min(15, 10.5 + (o.lv - hero.lv) * 0.95)) && hurt < 1,
        dir = hunting ? aim(o, hero) + (weak ? PI : 0) : o.target;

      let speed = hunting ? (weak ? 4.2 : min(7.7, 4.85 + stage * 0.2)) : 1.1;
      if (o.type === 5) {
        o.rest = (o.rest ?? 1.3) - dt;
        if (o.mark) {
          speed = 0;
          dir = aim(o, o.mark);
          if ((o.raise -= dt) <= 0) {
            stones.push({ ...o.mark, t: 0, from: { x: o.x, z: o.z }, height: 3.1 * size(o) });
            o.mark = null;
            o.rest = 2.65;
            if (d < 12) beep(350, 115, 0.14, "triangle");
          }
        } else if (d < 11 && hurt < 1) {
          dir = aim(o, hero);
          speed = d > 8 ? 3.5 : 0;
          if (o.rest <= 0 && d < 9.5) {
            o.raise = 0.58;
            o.mark = { x: hero.x, z: hero.z };
          }
        }
      } else if (o.type === 4) {
        o.rest = (o.rest ?? 1) - dt;
        if (weak) {
          o.wind = o.rush = 0;
        } else if (o.rush > 0) {
          o.rush -= dt;
          dir = o.dir;
          speed = 16;
        } else if (o.wind > 0) {
          dir = o.dir;
          speed = 0;
          o.wind -= dt;
          if (o.wind <= 0) {
            o.rush = 0.51;
            o.rest = 3.6;
          }
        } else if (hunting && d > 4 && d < 8 && o.rest <= 0) {
          o.wind = 0.86;
          o.dir = dir;
          speed = 0;
        } else speed *= 0.77;
      }
      o.dir += Math.atan2(sin(dir - o.dir), cos(dir - o.dir)) * min(1, dt * 7);
      o.step += dt * (hunting ? 10 : 4);
      move(o, o.dir, dt * (encounter?.kind === 2 ? 0.18 : 1) * speed);
      if (d < (size(o) + size(hero)) * 0.72) {
        if (weak) {
          eat(o, 3 + min(4, floor(o.lv / 5)));
          enemies.splice(i, 1);
        } else damage(o);
      }
      if (state === "dead") return;
    }
    if (hero.lv >= levelCap) {
      buffs.fill(0);
      encounter = null;
      knockouts = [];
      sparks = [];

      hero.x = 0;
      hero.z = 5.5;
      lastCell = "";
      streamWorld();
      pops = [];
      fx = [];
      hero.dir = PI;
      hurt = cd = dash = 0;
      release();
      boss = {
        x: 0,
        z: -6.5,
        dir: 0,
        step: 0,
        phase: "arrive",
        t: 1.7,
        hp: 12 + min(8, (stage - 1) * 2),
        lift: 0,
        volley: [],
        combo: false,
        flash: 0,
        count: 0,
      };
      boss.max = boss.hp;
      hp = maxHealth();
      regenDelay = 0;
      state = "fight";
      say("BOSS!", 1.65);
      beep(135, 30, 0.8, "sawtooth");
    }
  }
  function wide() {
    return zone === zones[1] || zone === zones[4];
  }
  function rage(b) {
    return b.hp <= b.max / 3 ? 2 : b.hp <= (b.max * 2) / 3 ? 1 : 0;
  }
  // Each boss has its own moveset. Shared stun windows keep counterattacks readable.
  const patterns = [
    ["warn", "leap", "warn", "warn", "leap"],
    ["dust", "burrow", "dust", "burrow"],
    ["glacier", "hail", "glacier", "hail"],
    ["storm", "rift", "rift", "storm"],
    ["petals", "garden", "petals", "garden"],
  ];
  const tips = {
    dust: "DODGE!",
    burrow: "MOVE!",
    glacier: "FIND THE GAP",
    hail: "DODGE!",
    rift: "MOVE!",
    petals: "WEAVE!",
    garden: "MOVE!",
  };
  function special(b, kind) {
    const power = rage(b);
    b.items = [];
    b.elapsed = 0;
    b.pulse = 0;
    b.side = b.count % 4 < 2 ? 1 : -1;
    if (kind === "dust") {
      b.t = 4.4;
      for (let j = 0; j < 3 + power; j++) b.items.push({ x: -10 * b.side, z: -7 + (j * 14) / (2 + power), offset: j * 2 });
    }
    if (kind === "burrow" || kind === "garden" || kind === "rift") {
      b.t = kind === "burrow" ? 3.7 : 4.15;
      b.next = 0;
    }
    if (kind === "glacier") {
      b.t = 3.8;
      b.gap = clamp(hero.x + (hero.x >= 0 ? -5.5 : 5.5), -5.5, 5.5);
      b.wall = -10 * b.side;
    }
    if (kind === "hail" || kind === "petals") {
      b.t = 4.6;
      b.next = 0.47;
    }
    cd = min(cd, 0.55);
  }
  function specialFight(b, dt) {
    const kind = b.phase,
      rageLevel = rage(b);
    b.elapsed += dt;
    b.dir = aim(b, hero);
    b.step += dt * 3;
    if (kind === "dust") {
      for (const m of b.items) {
        m.x = b.side * (-10 + 5.25 * b.elapsed);
        m.z = sin(m.offset + b.elapsed * 2.15) * 2.1 - 7 + (m.offset * 7) / (2 + rageLevel);
        if (dist(hero, m) < 1.64) damage(m);
      }
    } else if (kind === "glacier") {
      b.wall = b.side * (-10 + max(0, b.elapsed - 0.76) * 7);
      if (abs(hero.z - b.wall) < 1 && abs(hero.x - b.gap) > 2.35) damage({ x: hero.x, z: b.wall });
    } else {
      b.next -= dt;
      if (b.next <= 0 && b.t > 1.08) {
        b.pulse++;
        if (kind === "burrow") {
          b.next = 1.18;
          b.items.push({ x: hero.x, z: hero.z, t: 1 });
        } else if (kind === "garden") {
          b.next = 1.24;
          for (let j = -1; j <= 1; j++) {
            const a = b.pulse * 1.35;
            b.items.push({
              x: clamp(hero.x + cos(a) * j * 4.4, -9, 9),
              z: clamp(hero.z + sin(a) * j * 4.4, -9, 9),
              t: 1,
            });
          }
        } else if (kind === "rift") {
          b.next = 1.2;
          b.items.push({ x: hero.x, z: hero.z, t: 1, axis: b.pulse % 2 });
          if (rageLevel > 0) b.items.push({ x: hero.x, z: hero.z, t: 1, axis: 1 - (b.pulse % 2) });
        } else {
          const petals = kind === "petals",
            count = petals ? 8 + rageLevel : 3 + rageLevel;
          b.next = (petals ? 0.87 : 1.28) - 0.08 * rageLevel;
          for (let j = 0; j < count; j++) {
            const a = petals ? (j * tau) / count + 0.45 * b.pulse : b.dir + (j - (count - 1) / 2) * 0.34;
            b.items.push({ x: b.x, z: b.z, t: 2.9, a });
          }
        }
        beep(185, 520, 0.18, "triangle");
      }
      for (const m of b.items) {
        m.t -= dt;
        if (kind === "hail" || kind === "petals") {
          if (kind === "petals") m.a += dt * 0.68 * b.side;
          move(m, m.a, dt * (kind === "hail" ? 7.4 : 6.3));
          if (abs(m.x) > 10 || abs(m.z) > 10) m.t = -1;
          if (m.t > 0 && m.t < 2.66 && dist(hero, m) < (kind === "hail" ? 0.81 : 1.05)) {
            damage(m);
            m.t = -1;
          }
        } else if (m.t <= 0) {
          if (kind === "burrow") {
            b.x = m.x;
            b.z = m.z;
            burst(m, "ffb65c", 30);
          }
          if (kind === "rift" ? abs(m.axis ? hero.x - m.x : hero.z - m.z) < 1.7 : dist(hero, m) < (kind === "burrow" ? 3.4 : 2.22)) damage(m);
          if (kind === "rift") for (let i = -9; i <= 9; i += 2) burst({ x: m.axis ? m.x : i, z: m.axis ? i : m.z }, "ff6024", 7);
          else burst(m, kind === "garden" ? "ff56bc" : "ffe597", 14);
          beep(135, 45, 0.28, "triangle", 0.22);
        }
      }
      b.items = b.items.filter((m) => m.t > 0);
    }
    if (b.t <= 0) {
      b.items = [];
      recover(b);
    }
  }
  function paintSpecial(b, marker) {
    const kind = b.phase;
    if (kind === "glacier") {
      for (let j = -10; j <= 10; j++) {
        if (abs(j - b.gap) < 2.45) continue;
        put("cone", "3aafe7", j, 0.96, b.wall, 0.86, 2.4 + 0.55 * cos(j * 22), 0.86);
        put("cone", "d9ffff", j, 1.4, b.wall, 0.64, 1.94 + 0.55 * cos(j * 22), 0.64);
      }
      put("box", "62ff92", b.gap, 0.05, b.wall, 4.52, 0.07, 1.5);
      for (let j of [-1, 1]) put("box", "ffffff", b.gap + 2.25 * j, 0.05, 0, 0.08, 0.05, 20);
    }
    for (const m of b.items) {
      if (kind === "dust") {
        shadow(m, 1.45);
        for (let l = 0; l < 12; l++) {
          const a = time * 6 + l * 2.4,
            r = 1.5 + 0.72 * sin(l);
          put("rock", "ffe28e", m.x + cos(a) * r, 1 + 0.88 * sin(a), m.z + sin(a) * r, 0.22, 0.11, 0.14, 0, a);
        }
        for (let i = 0; i < 6; i++) {
          const a = time * 11 - i * 0.8,
            w = 0.45 + i * 0.23;
          put("rock", i % 2 ? "ffb439" : "ffdd85", m.x + 0.32 * cos(a), 0.22 + i * 0.46, m.z + 0.32 * sin(a), w, 0.42, w * 0.78, 0, a, 0.13);
        }
      } else if (kind === "rift") {
        const w = 3.4;
        put("box", "c82928", m.axis ? m.x : 0, 0.055, m.axis ? 0 : m.z, m.axis ? w : 20, 0.05, m.axis ? 20 : w);
        const f = w * (1 - m.t);
        put("box", "ffad26", m.axis ? m.x : 0, 0.09, m.axis ? 0 : m.z, m.axis ? f : 20, 0.05, m.axis ? 20 : f);
        for (let j = -9; j <= 9; j += 2) put("rock", "ffea7e", m.axis ? m.x : j, 0.18, m.axis ? j : m.z, 0.31, 0.23, 0.31, time * 5);
      } else if (kind === "burrow") {
        marker(m, 3.4, 1 - m.t);
        for (let i = 0; i < 9; i++) {
          const a = time * 6 + (i * tau) / 9;
          put("rock", "feb44d", m.x + 2.65 * cos(a), 0.17, m.z + 2.65 * sin(a), 0.55, 0.44, 0.55);
        }
      } else if (kind === "garden") {
        marker(m, 2.22, 1 - m.t);
        for (let i = 0; i < 6; i++)
          put("cone", "ac166a", m.x + 1.25 * cos((i * tau) / 6), 0.21, m.z + 1.25 * sin((i * tau) / 6), 0.4, 2.7 * (1 - m.t), 0.4);
      } else if (kind === "hail") {
        put("cone", "8cfeff", m.x, 0.76, m.z, 0.48, 1.84, 0.48, PI / 2, m.a);
        put("rock", "326bdf", m.x, 0.73, m.z, 0.33, 0.32, 0.38);
      } else if (kind === "petals") {
        for (let i = 0; i < 5; i++) {
          const a = time * 5 + (i * tau) / 5;
          put("ball", "ff42a6", m.x + 0.38 * cos(a), 0.65, m.z + 0.38 * sin(a), 0.31, 0.23, 0.31);
        }
        put("ball", "fff156", m.x, 0.8, m.z, 0.31);
      }
    }
  }
  function attack(b, kind) {
    b.phase = kind;
    b.dir = aim(b, hero);
    b.t = max(0.78, 1.22 - stage * 0.025 - rage(b) * 0.09);
    if (kind === "warn") b.windTime = b.t;
    if (tips[kind]) special(b, kind);
    if (kind === "leap") {
      cd = min(cd, 0.55);
      b.origin = { x: b.x, z: b.z };
      b.mark = { x: hero.x, z: hero.z };
      b.t = 1.36;
    }
    if (kind === "storm") {
      b.t = 2.8;
      b.volley = [];
      b.next = 0;
      b.left = 3 + rage(b);
    }
    beep(210, 480, 0.35, "square", 0.04);
  }
  function recover(b) {
    b.count++;
    if (!b.combo && (rage(b) === 2 || (stage >= 3 && b.count % 3 === 1))) {
      b.combo = true;
      b.phase = "track";
      b.t = 0.55;
    } else {
      b.combo = false;
      b.phase = "stun";
      b.t = 3.1 - rage(b) * 0.15;
      cd = min(cd, 0.25);
    }
  }
  function fight(dt) {
    let b = boss;
    b.t -= dt;
    b.flash -= dt;
    let d = dist(b, hero);
    if (b.phase === "arrive" || b.phase === "track") {
      b.dir = aim(b, hero);
      if (b.phase === "track") {
        b.step += dt * 6;
        if (d > 7) move(b, b.dir, dt * 3, 8);
        else if (d < 5) move(b, b.dir + PI, dt * 4, 8);
      }
      if (b.t <= 0) {
        const pattern = patterns[(stage - 1) % 5];
        attack(b, pattern[b.count % pattern.length]);
      }
    } else if (tips[b.phase]) specialFight(b, dt);
    else if (b.phase === "leap") {
      const u = clamp(1 - b.t / 0.82, 0, 1);
      b.lift = 5 * sin(PI * u);
      b.x = b.origin.x + (b.mark.x - b.origin.x) * u;
      b.z = b.origin.z + (b.mark.z - b.origin.z) * u;
      if (b.t <= 0) {
        b.lift = 0;
        shake = 0.45;
        burst(b, "ff8f2f", 32);
        beep(145, 28, 0.46, "sawtooth");
        if (dist(hero, b) < 3.75) damage(b);
        b.phase = "wave";
        b.radius = 2;
        b.t = 1.5;
      }
    } else if (b.phase === "wave") {
      b.radius += dt * (8.4 + rage(b));
      if (abs(dist(hero, b) - b.radius) < 0.74) damage(b);
      if (b.t <= 0) recover(b);
    } else if (b.phase === "storm") {
      b.next -= dt;
      b.dir = aim(b, hero);
      if (b.next <= 0 && b.left > 0) {
        b.left--;
        b.next = 0.68 - rage(b) * 0.065;
        b.volley.push({ x: hero.x, z: hero.z, t: 1 });
        if (rage(b) > 0)
          b.volley.push({
            x: clamp(hero.x + sin(hero.dir) * 4, -9, 9),
            z: clamp(hero.z + cos(hero.dir) * 4, -9, 9),
            t: 1,
          });
        beep(720, 240, 0.3);
      }
      for (let m of b.volley) {
        m.t -= dt;
        if (m.t <= 0) {
          if (dist(m, hero) < 2.35) damage(m);
          burst(m, "ff8233", 12);
          shake = 0.18;
          beep(130, 38, 0.22, "triangle", 0.25);
        }
      }
      b.volley = b.volley.filter((m) => m.t > 0);
      if (!b.left && !b.volley.length) recover(b);
    } else if (b.phase === "warn") {
      if ((zone === zones[2] || zone === zones[4]) && b.t > 0.56) b.dir = aim(b, hero);
      if (b.t <= 0) {
        b.phase = "rush";
        b.t = 0.66;
        beep(260, 42, 0.4, "sawtooth");
      }
    } else if (b.phase === "rush") {
      b.step += dt * 21;
      move(b, b.dir, dt * (zone === zones[3] ? 33 : 25), 9);
      if (dist(b, hero) < (wide() ? 3.55 : 2.6)) damage(b);
      if (state === "dead") return;
      if (b.t <= 0 || (abs(b.x) >= 9 && sin(b.dir) * b.x > 0) || (abs(b.z) >= 9 && cos(b.dir) * b.z > 0)) {
        shake = 0.23;
        burst(b, "ffca32");
        recover(b);
      }
    } else {
      if (d < 3.25) {
        const before = rage(b);
        b.hp = max(0, b.hp - (dash > 0 ? 2 : 1));
        if (rage(b) > before) {
          hp = min(maxHealth(), hp + 15);
          say(rage(b) === 2 ? "FRENZY!" : "⚡ +15", 1.15);
          burst(b, "ff4939", 35);
        }
        b.flash = 0.2;
        shake = b.hp > 0 ? 0.25 : 0;
        burst(b, "ffdc35", 28);
        beep(260, 42, 0.28, "triangle", 0.3);
        pop(b, dash > 0 ? "CRITICAL!" : "CHOMP!");

        b.phase = "track";
        b.t = 1.24;
        move(b, aim(b, hero) + PI, 2, 8);
        if (b.hp <= 0) {
          finishBoss();
          choices = [0, 1, 2, 3].filter((i) => perks[i] < [4, 4, 3, 4][i]);
          if (choices.length > 3) choices.splice(floor(r() * 4), 1);
          choices.push(4);
          choices = choices.slice(0, 3);
          if (owned.length + rolls < looks.length) rolls++;
          if (!campaign) cleared = max(cleared, stage);
          if (campaign) {
            campaign = { ...campaign, kills };
            save(campaign);
          } else save({ stage: stage + 1, perks, kills });
        }
      } else if (b.t <= 0) {
        b.phase = "track";
        b.t = 0.8;
      }
    }
  }
  function boost() {
    if (cd > 0 || !["hunt", "fight"].includes(state)) return;
    cd = 3.1 - perks[1] * 0.4;
    dash = 0.245;
    const ax = stick ? stick.x - stick.sx : +!!keys.d - !!keys.a;
    const az = stick ? (stick.y - stick.sy) * 1.32 : +!!keys.s - !!keys.w;
    angle = hypot(ax, az) > (stick ? 4 * U : 0) ? Math.atan2(ax, az) : hero.dir;
    beep(190, 810, 0.17, "triangle");
  }
  function tick(dt) {
    if (closet || mapsOpen || state === "win") return;
    time += dt;
    ttl -= dt;
    shake = max(0, shake - dt);
    hero.pop = max(0, hero.pop - dt);
    for (let a of fx) {
      a.t -= dt;
      a.x += dt * a.a;
      a.z += dt * a.b;
      a.y += a.v * dt;
      a.v -= dt * 23;
    }
    fx = fx.filter((a) => a.t > 0 && a.y > 0);
    for (let a of pops) a.t -= dt;
    pops = pops.filter((a) => a.t > 0);
    tickParticles(dt);
    if (state === "cinema") {
      film(dt);
      return;
    }
    if (state === "ready") {
      tour = min(tourLength, tour + dt);
      hero.step = sin(time) * 0.25;
      if (tour < tourLength) for (const o of enemies) o.step += dt * 0.78;
      return;
    }
    if (state === "dead") {
      if ((respawnTimer -= dt) <= 0) {
        start(savePoint);
        state = "hunt";
        buffs[1] = 3;
        hint = 0;
        burst(hero, "64fff3", 32);
        beep(260, 860, 0.3);
        say("Lv." + hero.lv, 1);
      }
      return;
    }
    hint -= dt;
    for (let i = 0; i < buffs.length; i++) buffs[i] = max(0, buffs[i] - dt);
    cd -= dt;
    dash -= dt;

    hurt -= dt;
    const healingTime = max(0, dt - regenDelay);
    regenDelay = max(0, regenDelay - dt);
    hp = min(maxHealth(), hp + healingTime * 5);
    dx = stick ? stick.x - stick.sx : +!!keys.d - !!keys.a;
    dz = stick ? (stick.y - stick.sy) * 1.32 : +!!keys.s - !!keys.w;
    let moving = hypot(dx, dz) > (stick ? 4 * U : 0);
    if (moving || dash > 0) {
      let a = dash > 0 ? angle : Math.atan2(dx, dz);
      hero.dir += Math.atan2(sin(a - hero.dir), cos(a - hero.dir)) * min(1, dt * 20);
      hero.step += dt * 17;
      move(hero, a, dt * (dash > 0 ? 29 : (cfg.speed + 0.44 * perks[3]) * (buffs[2] > 0 ? 1.42 : 1)), boss ? 9 : Infinity);
      if (dash > 0 || r() < dt * 12) burst(hero, dash > 0 ? "50eaff" : "ffedc5", dash > 0 ? 3 : 1);
    }
    if (boss) fight(dt);
    else hunt(dt);
  }

  let buttons = [],
    cx,
    cz,
    unit;
  function box(x, y, w, h, fill, border = ink, r = 15) {
    c.beginPath();
    c.roundRect(x - (w * U) / 2, y - (h * U) / 2, w * U, h * U, r * U);
    c.fillStyle = fill;
    c.fill();
    if (border) {
      c.lineWidth = 3 * U;
      c.strokeStyle = border;
      c.stroke();
    }
  }
  function txt(str, x, y, n = 18, col = white, outline = 4) {
    c.font = "1000 " + n * U + 'px "Arial Rounded MT Bold",Arial,sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    if (outline) {
      c.strokeStyle = ink;
      c.lineWidth = outline * U;
      c.strokeText(str, x, y);
    }
    c.fillStyle = col;
    c.fillText(str, x, y);
  }
  function button(str, x, y, w, h, fn, col = gold) {
    box(x, y + 4 * U, w, h, ink);
    box(x, y, w, h, col);
    txt(str, x, y, 17, ink, 0);
    buttons.push({ x, y, w, h, fn });
  }
  function screen(o, y = 0) {
    return [W / 2 + (o.x - cx) * unit, H / 2 + ((o.z - cz) * 0.8 - y * 0.6) * unit];
  }
  // Resolution-independent emblems shared by the HUD and evolution cards.
  const art = [
    [
      ["#ff4054", "M-24 -20 H-7 V5 A7 7 0 0 0 7 5 V-20 H24 V5 A24 24 0 0 1 -24 5 Z"],
      [white, "M-24 -20H-7V-7H-24Z M7 -20H24V-7H7Z"],
      [gold, "M-4 -28L-11 -15H-3L-6 -5L8 -20H1L6 -28Z"],
    ],
    [[gold, "M-27 -20H-10L4 0L-10 20H-27L-13 0Z M-5 -20H12L27 0L12 20H-5L10 0Z"]],
    [
      ["#ff3656", "M0 26 C-56 -10 -13 -39 0 -18 C13 -39 56 -10 0 26Z"],
      [white, "M-4 -12H4V-5H11V3H4V10H-4V3H-11V-5H-4Z"],
    ],
    [
      ["#fff9e8", "M-5 12Q-22 8 -30 -17L1 -11L17 2L5 16Z"],
      ["#36a1ff", "M-22 12L4 1L4 -11L18 -16L27 8L-19 24Z"],
      [white, "M-23 17L26 1L29 10L-20 26Z M-5 3L0 1L5 7L0 9Z"],
    ],
    [[gold, "M0 -28L8 -9L29 -8L13 6L18 26L0 15L-18 26L-13 6L-29 -8L-8 -9Z"]],
    [
      [gold, "M-21 17L-28 -16L-12 -4L0 -24L12 -4L28 -16L21 17Z"],
      ["#ff9b27", "M-21 12H21V22H-21Z"],
    ],
    [
      [white, "M-2 -18L14 -19Q21 -34 26 -20Q34 -9 18 -8L4 2Z"],
      ["#ff4652", "M-24 -3Q-19 -27 4 -14Q22 -2 9 16Q-12 33 -24 11Z"],
      ["#fff4c2", "M-15 0A7 7 0 1 0 -1 0A7 7 0 1 0 -15 0Z"],
    ],
    [
      ["#1974ee", "M0 -27L24 -17L21 6Q18 19 0 29Q-18 19 -21 6L-24 -17Z"],
      [white, "M-13 -6L-4 3L12 -12L17 -6L-4 15L-18 0Z"],
    ],
  ].map((parts) => parts.map(([color, path]) => [color, new Path2D(path)]));
  function icon(id, x, y, scale = 1) {
    c.save();
    c.translate(x, y);
    c.scale(U * scale, U * scale);
    c.lineJoin = "round";
    c.lineWidth = 3.5;
    c.strokeStyle = ink;
    if (id === 0) c.rotate(0.44);
    for (const [color, path] of art[id]) {
      c.fillStyle = color;
      c.fill(path);
      c.stroke(path);
    }
    c.restore();
  }
  // Project each level from its owner only, even when rivals crowd the player.
  function rivalLabels() {
    for (const o of enemies) {
      const [x, y] = screen(o, 3.8 * size(o));
      if (x < -32 * U || x > W + 32 * U || y < -4 * U || y > H + 20 * U) continue;
      const tint = encounter?.kind === 2 ? "#82edff" : o.lv <= hero.lv ? mint : "#ff8271";
      txt("Lv." + o.lv, x, y - 8 * U, 16, tint, 4.5);
    }
  }
  // One short establishing shot per launch. Ready state keeps combat frozen.
  const tourLength = 3.6;
  let tour = edit ? tourLength : 0;
  function endTour() {
    if (tour < tourLength) {
      tour = tourLength;
      view = 0;
    }
  }
  function openingOverlay() {
    const fade = 1 - smooth((tour - 3.1) / 0.5);
    c.save();
    c.globalAlpha = fade;
    const bar = 0.092 * H * fade;
    c.fillStyle = "#101324";
    c.fillRect(0, 0, W, bar);
    c.fillRect(0, H - bar, W, bar);
    txt(zone[0].toUpperCase(), W / 2, H * 0.046, 21, gold, 0);
    txt("SKIP  ››", W / 2, H * 0.954, 14, white, 0);
    c.restore();
  }
  function draw() {
    outside = null;
    for (let b of Object.values(batches)) b.count = 0;
    if (closet) {
      wardrobe();
      return;
    }
    const growth = 1 + (0.265 * (hero.lv - 1)) / 29;
    let target = boss ? max((29 * W) / H, 24) : max((26 * W) / H, 18.3) * growth;
    view = view ? view + (target - view) * 0.13 : target;
    const movie = state === "cinema" || state === "win",
      zoom = smooth(finish / 1.76),
      focus = smooth((finish - 0.72) / 1.52);
    if (movie) view = target + (max(11, (13 * W) / H) - target) * zoom;
    const opening = state === "ready" && tour < tourLength && !mapsOpen;
    const sweep = smooth((tour - 0.2) / 2.05),
      settle = smooth((tour - 1.92) / 1.68);
    if (opening) {
      const close = max(8.7, (10 * W) / H),
        panorama = target * 1.19;
      view = close + (panorama - close) * sweep + (target - panorama) * settle;
    }
    unit = W / view;
    let depth = H / unit;
    cx = (boss ? 0 : hero.x) + rand(shake);
    cz = (boss ? 0 : hero.z - depth * 0.051) + rand(shake);
    if (movie) {
      cx = zoom * (hero.x + (boss.x - hero.x) * 0.5 * (1 - focus));
      cz = zoom * (hero.z + (boss.z - hero.z) * 0.5 * (1 - focus));
    }
    if (opening) {
      cx = 4.75 - 6.95 * sweep + 2.2 * settle;
      cz = 6.9 - 10.95 * sweep + (4.05 - depth * 0.051) * settle;
    }
    cam.left = -view / 2;
    cam.right = view / 2;
    cam.top = depth / 2;
    cam.bottom = -depth / 2;
    cam.updateProjectionMatrix();
    const yaw = opening ? -0.74 + 1.02 * sweep - 0.28 * settle : 0.74 * smooth(finish / 3.25),
      pitch = opening ? 0.47 + 0.58 * sweep - 0.122704782 * settle : 0.927295218 - 0.55 * zoom;
    const lookHeight = opening ? 1.06 * (1 - sweep) : zoom * 2.7;
    cam.position.set(cx + 80 * sin(yaw) * cos(pitch), lookHeight + 80 * sin(pitch), cz + 80 * cos(yaw) * cos(pitch));
    cam.lookAt(cx, lookHeight, cz);
    renderer.setClearColor(0x41c8de);
    put("box", boss ? "29273b" : zone[1], cx, -0.58, cz, view + 96, 1, depth * 1.25 + 96);
    const side = sin(yaw),
      forward = cos(yaw),
      groundDepth = depth / (2 * sin(pitch));
    let visible = (o) =>
      opening
        ? abs((o.x - cx) * forward - (o.z - cz) * side) < view / 2 + 2 && abs((o.x - cx) * side + (o.z - cz) * forward) < groundDepth + 4
        : abs(o.x - cx) < view / 2 + 2 && abs(o.z - cz) < depth * 0.625 + 4;
    if (!boss)
      for (let o of props) if (visible(o) && (!boss || o.type >= 2 || max(abs(o.x), abs(o.z)) > 10) && (o.type >= 2 || dist(o, hero) > 2.25)) plant(o);
    if (!boss) {
      if (encounter) drawEvent();
      for (let o of food) if (visible(o)) meat(o);
      for (let o of enemies) {
        if (visible(o)) dino(o);
        if (o.mark) impact(o.mark, 1);
      }
      for (const a of stones) {
        const f = a.t / 0.82;
        impact(a, 1 - f);
        put(
          "rock",
          "62576a",
          a.from.x + (a.x - a.from.x) * f + sin(PI * f) * (a.from.x > a.x ? 1 : -1) * 1.55,
          a.height * (1 - f) + 12 * f * (1 - f) + 0.25,
          a.from.z + (a.z - a.from.z) * f,
          0.51,
          0.48,
          0.52,
          time * 8,
          time * 6,
        );
      }
    } else {
      arena();
      function marker(o, radius, f) {
        put("disc", "ff242f", o.x, 0.055, o.z, radius, radius, 1, -PI / 2);
        ring(o, radius, "ff283e");
        ring(o, max(0.1, radius * f), "ffdc45");
      }
      if (tips[boss.phase]) paintSpecial(boss, marker);
      if (boss.phase === "leap") marker(boss.mark, 3.75, 1 - boss.t / 1.36);
      if (boss.phase === "wave") {
        ring(boss, boss.radius, "ff3e25");
        ring(boss, boss.radius * 0.94, "ffd649");
      }
      if (boss.phase === "storm")
        for (let m of boss.volley) {
          marker(m, 2.35, 1 - m.t);
          put("rock", "ff8024", m.x, 0.6 + 10 * m.t, m.z, 1.06, 1.22, 1.06, time * 5);
          put("rock", "763d44", m.x, 0.6 + 10 * m.t, m.z, 0.94, 1.1, 0.94, time * 5 + 1, 1);
        }
      if (boss.phase === "warn" || boss.phase === "rush") chargeLane(boss);
      if (boss.phase === "stun") {
        ring(boss, 3.25, "fff559");
        for (let i = 0; i < 3; i++)
          put("rock", "ffdd19", boss.x + 1.85 * cos(time * 4 + (i * tau) / 3), 6.2, boss.z + 1.85 * sin(time * 4 + (i * tau) / 3), 0.32);
      }
      if ((!movie || finish < 1.09) && !(boss.phase === "burrow" && boss.items.some((m) => m.t < 0.85))) dino(boss);
      if (movie) trophy();
    }
    dino(hero);
    drawParticles();
    for (let f of fx) put("rock", f.col, f.x, f.y, f.z, 0.32 * f.t);
    renderScene(cam);
    c.clearRect(0, 0, W, H);
    buttons = [];
    let mid = W / 2,
      cy = H / 2;
    if (mapsOpen) {
      maps(mid, cy);
      return;
    }
    if (opening) {
      openingOverlay();
      return;
    }
    if (movie) {
      let bar = H * 0.105 * smooth(finish / 0.38);
      c.fillStyle = "#101324";
      c.fillRect(0, 0, W, bar);
      c.fillRect(0, H - bar, W, bar);
      if (state === "win") pick(mid, cy);
      return;
    }
    if (!boss)
      for (let p of pickups)
        if (visible(p)) {
          const [a, b] = screen(p, 0.62 + 0.15 * sin(time * 4 + p.x));
          if (b < 64 * U || (b > H - 76 * U && abs(a - mid) < 55 * U)) continue;
          box(a, b + 2 * U, 35, 35, ink, null, 20);
          box(a, b, 35, 35, powerColors[p.kind], white, 20);
          icon(powerIcons[p.kind], a, b, 0.46);
        }
    let [x, y] = screen(hero, 4.7 * size(hero));
    y = max(111 * U, y - 19 * U);
    if (!boss) {
      rivalLabels();
      txt("Lv." + hero.lv, x, y, 20, gold, 5);
    }
    const rate = hp / maxHealth(),
      healing = rate < 1 && regenDelay <= 0 && state !== "dead";
    box(x, y + 17 * U, 84, 15, ink, null, 9);
    if (rate > 0)
      box(x - 39 * U * (1 - rate), y + 17 * U, 78 * rate, 10, buffs[1] > 0 ? "#73daff" : rate < 0.31 ? red : healing ? mint : "#26d584", null, 6);
    txt(Math.ceil(hp) + "/" + maxHealth(), x, y + 17 * U, 11, white, 2.4);
    if (healing) txt("+", x + 50 * U, y + 17 * U, 19, mint);
    for (let o of pops) {
      let [a, b] = screen(o);
      c.globalAlpha = min(1, o.t * 3);
      txt(o.str, a, b - (42 + 85 * (0.82 - o.t)) * U, 19, o.col);
      c.globalAlpha = 1;
    }
    if (hurt > 1.3 && hurt <= 1.65) {
      c.strokeStyle = "#ff394e99";
      c.lineWidth = 16 * U;
      c.strokeRect(0, 0, W, H);
    }
    if (!boss) {
      box(mid, 40 * U, 258, 58, ink, null, 21);
      txt(zone[0].toUpperCase(), mid, 27 * U, 16, white, 0);
      // Count all XP earned this biome, including the partially filled level.
      let total = 0,
        earned = hero.xp;
      for (let lv = 1; lv < levelCap; lv++) {
        const n = cost(lv);
        total += n;
        if (lv < hero.lv) earned += n;
      }
      const progress = clamp(earned / total, 0, 1);
      box(mid, 51 * U, 202, 17, "#414d63", null, 9);
      if (progress > 0) box(mid - 101 * (1 - progress) * U, 51 * U, 202 * progress, 17, "#29daba", null, 9);
      txt(earned + " / " + total, mid, 52 * U, 13, white, 3);
      icon(6, mid - 112 * U, 50 * U, 0.43);
      icon(5, mid + 112 * U, 50 * U, 0.47);
      const xp = hero.xp / cost(hero.lv);
      box(x, y + 28 * U, 79, 6, ink, null, 4);
      if (xp > 0) box(x - 37 * (1 - xp) * U, y + 28 * U, 74 * xp, 3, gold, null, 2);
    } else {
      box(mid, 40 * U, 258, 58, ink, null, 21);
      txt(zone[6].toUpperCase(), mid, 28 * U, 15, white, 0);
      box(mid, 51 * U, 232, 17, "#414d63", null);
      let fraction = max(0, boss.hp / boss.max);
      if (fraction) box(mid - 116 * (1 - fraction) * U, 51 * U, 232 * fraction, 17, red, null);
      txt(max(0, boss.hp) + " / " + boss.max, mid, 52 * U, 13, white, 3);
      if (boss) for (const j of [-1, 1]) box(mid + j * 39 * U, 51 * U, 3, 17, ink, null, 0);
    }
    let slots = 0;
    for (let i = 0; i < 4; i++)
      if (buffs[i] > 0) {
        const a = mid + (-113 + 37 * slots++) * U;
        box(a, 96 * U, 34, 43, ink, null, 10);
        icon(powerIcons[i], a, 89 * U, 0.4);
        txt(Math.ceil(buffs[i]) + "s", a, 108 * U, 11, powerColors[i], 0);
      }
    if (encounter) eventBadge(mid + 103 * U, 96 * U);
    if (edit) {
      txt("ARENA PREVIEW", mid, H - 48 * U);
      return;
    }
    if (["ready", "hunt", "fight"].includes(state)) {
      if (!boss) atlasButton();
      box(W - 32 * U, 39 * U, 39, 39, ink, null, 20);
      c.save();
      c.translate(W - 32 * U, 39 * U);
      c.scale(U, U);
      c.fillStyle = white;
      c.fill(new Path2D("M-11 -4H-7L0 -10V10L-7 4H-11Z"));
      c.lineWidth = 2;
      c.strokeStyle = white;
      c.stroke(new Path2D(muted ? "M4 -4L12 4M4 4L12 -4" : "M4 -5Q9 0 4 5M8 -9Q17 0 8 9"));
      c.restore();
      buttons.push({
        x: W - 32 * U,
        y: 39 * U,
        w: 48,
        h: 48,
        fn: () => {
          muted = !muted;
          syncSound();
        },
      });
      if (touch) {
        const a = 80 * U,
          b = H - 86 * U;
        box(a, b, 124, 124, "#14233960", "#ffffffaa", 62);
        box(a, b, 92, 92, "#14233930", "#ffffff66", 46);
        const mx = stick ? stick.x - a : 0,
          my = stick ? stick.y - b : 0;
        const reach = min(1, (40 * U) / max(1, hypot(mx, my)));
        box(a + mx * reach, b + my * reach + 3 * U, 56, 56, "#14233988", null, 28);
        box(a + mx * reach, b + my * reach, 56, 56, "#ffffffcc", white, 28);
      } else if (hint > 0) {
        box(mid, H - 62 * U, 322, 49, "#142339ed", white, 19);
        txt("WASD / Arrows", mid - 87 * U, H - 62 * U, 14, gold, 0);
        txt("Move", mid - 4 * U, H - 62 * U, 14, white, 0);
        txt("SPACE", mid + 56 * U, H - 62 * U, 15, gold, 0);
        txt("Dash", mid + 119 * U, H - 62 * U, 14, white, 0);
      }
      if (touch || hint <= 0) {
        let bx = W - 64 * U,
          by = H - 76 * U;
        box(bx, by + 4 * U, 87, 87, ink, ink, 50);
        box(bx, by, 85, 85, cd > 0 ? "#38465b" : gold, ink, 50);
        c.beginPath();
        c.arc(bx, by, 36 * U, -PI / 2, -PI / 2 + tau * (1 - max(0, cd) / (3.1 - perks[1] * 0.4)));
        c.strokeStyle = white;
        c.lineWidth = 3 * U;
        c.stroke();
        if (cd > 0) txt(cd.toFixed(1), bx, by, 24);
        else icon(1, bx, by, 0.96);
      }
      if (boss || ttl > 0)
        txt(
          ttl > 0
            ? message
            : tips[boss.phase]
              ? tips[boss.phase]
              : boss.phase === "stun"
                ? "❯❯  STRIKE!"
                : boss.phase === "wave"
                  ? "❯❯  DASH!"
                  : boss.phase === "warn" || boss.phase === "rush" || boss.phase === "leap" || boss.phase === "storm"
                    ? "DODGE!"
                    : "⚠",
          mid,
          abs(y - 139 * U) < 50 * U ? H - 186 * U : 139 * U,
          20,
          boss?.phase === "warn" ? "#ff8b79" : gold,
          5,
        );
      return;
    }
    if (state === "dead") {
      box(mid, cy, 176, 62, ink, null, 20);
      txt("Lv." + hero.lv + "  →  Lv." + max(1, hero.lv - 3), mid, cy, 20, gold);
      return;
    }
  }
  let outside = null,
    folded = false;
  function panel(w, h, fill, border, r, close) {
    box(W / 2, H / 2, w, h, fill, border, r);
    const path = new Path2D();
    path.roundRect((W - w * U) / 2, (H - h * U) / 2, w * U, h * U, r * U);
    outside = (x, y) => {
      if (c.isPointInPath(path, (x * hud.width) / W, (y * hud.height) / H)) return false;
      close();
      buttons = [];
      outside = null;
      return true;
    };
  }
  function pick(mid, cy) {
    if (folded) {
      button("PICK ONE", mid, H * 0.83, 164, 48, () => (folded = false));
      return;
    }
    c.fillStyle = "#07173199";
    c.fillRect(0, 0, W, H);
    panel(328, 218, "#182940", "#fff4d0", 29, () => (folded = true));
    txt("PICK ONE", mid, cy - 68 * U, 24, gold);
    choices.forEach((v, i) => {
      const x = mid + (i - (choices.length - 1) / 2) * 100 * U,
        y = cy + 22 * U;
      button(
        "",
        x,
        y,
        90,
        120,
        () => {
          let next = { ...savePoint, perks: [...perks] };
          if (v === 4) next.doubleXP = durations[3];
          else next.perks[v]++;
          campaign = null;
          start(next);
          save(next);
        },
        ["#71f1dc", "#ffbc49", "#ffacbd", "#8cdfff", "#fff19d"][v],
      );
      box(x, y - 14 * U, 70, 70, "#ffffff66", null, 36);
      icon(v, x, y - 14 * U, 0.97);
      txt(["+0.63 m", "−0.4 s", "+25", "+0.44 m/s", "2× XP"][v], x, y + 39 * U, v === 3 ? 14 : 17, ink, 0);
    });
  }
  function release() {
    stick = null;
    dx = dz = 0;
    for (let k in keys) keys[k] = false;
  }
  function unlock() {
    try {
      audio ??= new AudioContext();
      audio.resume();
      loadSound();
      syncSound();
    } catch {}
  }
  function begin() {
    endTour();
    if (state === "ready") {
      state = "hunt";
      beep(220, 580);
    }
  }
  const ac = new AbortController();
  function on(k, f) {
    window.addEventListener(k, f, { signal: ac.signal });
  }
  const splash = document.getElementById("splash"),
    play = document.getElementById("play"),
    wait = document.getElementById("wait");
  let launched = edit;
  splash.hidden = edit;
  play.hidden = true;
  wait.hidden = false;
  function launch() {
    if (launched || play.hidden) return;
    launched = true;
    splash.hidden = true;
    clock = performance.now();
    unlock();
    frame = requestAnimationFrame(loop);
  }
  play.addEventListener("click", launch, { signal: ac.signal });
  on("resize", () => {
    resize();
    if (!launched) draw();
  });
  if (!edit) {
    document.addEventListener("visibilitychange", syncSound, { signal: ac.signal });
    on("blur", release);
    on("pointerdown", (e) => {
      if (!launched) return;
      if (e.pointerType !== "touch") unlock();
      let x = e.clientX,
        y = e.clientY;
      if (tour < tourLength) {
        endTour();
        if (x < 59 * U && y >= 69 * U && y < 123 * U) {
          openCloset();
          return;
        }
        if (x < 59 * U && y < 67 * U) {
          openMaps();
          return;
        }
        if (y > H * 0.91 && abs(x - W / 2) < 74 * U) return;
        if (e.pointerType !== "touch" && hypot(x - 80 * U, y - H + 86 * U) > 96 * U) return;
      }
      if (outside?.(x, y)) return;
      for (let b of buttons)
        if (abs(x - b.x) < (b.w * U) / 2 && abs(y - b.y) < (b.h * U) / 2) {
          outside = null;
          b.fn();
          buttons = [];
          return;
        }
      if (closet || mapsOpen || !["ready", "hunt", "fight"].includes(state)) return;
      if (e.pointerType === "touch") touch = true;
      if ((touch || hint <= 0) && hypot(W - 64 * U - x, H - 76 * U - y) < 50 * U) {
        begin();
        boost();
        return;
      }
      if (touch && hypot(x - 80 * U, y - H + 86 * U) > 96 * U) return;
      begin();
      if (!stick) stick = { x, y, sx: touch ? 80 * U : x, sy: touch ? H - 86 * U : y, id: e.pointerId };
      hud.setPointerCapture?.(e.pointerId);
    });
    on("pointermove", (e) => {
      if (stick?.id === e.pointerId) {
        stick.x = e.clientX;
        stick.y = e.clientY;
      }
    });
    for (let ev of ["pointerup", "pointercancel"])
      on(ev, (e) => {
        if (launched && ev === "pointerup" && e.pointerType === "touch") unlock();
        if (stick?.id === e.pointerId) stick = null;
      });
    function key(e) {
      return { ArrowUp: "w", ArrowDown: "s", ArrowLeft: "a", ArrowRight: "d" }[e.key] || e.key.toLowerCase();
    }
    on("keydown", (e) => {
      if (e.repeat) return;
      if (!launched) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          launch();
        }
        return;
      }
      unlock();
      let k = key(e);
      endTour();
      if (closet) {
        if (k === "escape") closeCloset();
        return;
      }
      if (k === "m" && !mapsOpen) {
        openMaps();
        return;
      }
      if (mapsOpen) {
        if (k === "escape" || k === "m") mapsOpen = false;
        return;
      }
      if (["w", "a", "s", "d"].includes(k)) {
        begin();
        keys[k] = true;
      }
      if (k === " ") {
        e.preventDefault();
        begin();
        boost();
      }
    });
    on("keyup", (e) => (keys[key(e)] = false));
  }
  start();
  if (!edit)
    Promise.race([Promise.resolve().then(() => lib.getUserGameState()), new Promise((resolve) => setTimeout(resolve, 6000))])
      .then((res) => {
        if (ac.signal.aborted) return;
        let s = res?.state;
        if (!s) return;

        cleared = Math.max(0, Math.floor(s.cleared ?? (s.point?.stage || 1) - 1));
        campaign = s.campaign || null;
        if (mapsOpen) mapPage = floor((currentMap() - 1) / 5);
        owned = looks.map((_, i) => i).filter((i) => !i || (Array.isArray(s.owned) && s.owned.includes(i)));
        equipped = owned.includes(s.equipped) ? s.equipped : 0;
        rolls = clamp(floor(Number(s.rolls) || 0), 0, looks.length - owned.length);
        muted = !!s.muted;
        if (s.point && state === "ready" && stage === 1) start(s.point);
      })
      .catch(() => {})
      .then(() => {
        if (ac.signal.aborted) return;
        draw();
        frame = requestAnimationFrame(() => {
          wait.hidden = true;
          play.hidden = false;
        });
      });
  function loop(t) {
    let dt = min(0.08, (t - clock) / 1000);
    clock = t;
    if (!edit && !document.hidden) {
      const count = Math.ceil(dt / 0.025);
      for (let i = 0; i < count && state !== "win"; i++) tick(dt / count);
    }
    draw();
    frame = requestAnimationFrame(loop);
  }
  if (edit) frame = requestAnimationFrame(loop);
  window.stopDino = () => {
    cancelAnimationFrame(frame);
    ac.abort();
    music?.pause();
    audio?.close();
    renderer.domElement.remove();
    for (let b of Object.values(batches)) {
      b.dispose();
      b.geometry.dispose();
      b.material.dispose();
    }
    renderer.dispose();
  };
}
window.run = run;
