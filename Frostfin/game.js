import { harborAudio } from './src/audio.js';
import {
  species,
  initialize,
  prep,
  net,
  makeSchool,
  swim,
  netRadius,
  xpCap,
  targets,
  quota,
  stars as countLights,
  addXp,
  crewPay,
  titles,
} from './src/expedition.js';
// Frostfin • Run a chain of seafood grills using tap-to-walk or drag.
import { harbor3D } from './src/world.js';
import { art } from './src/art.js';
import {
  cash,
  islands,
  gates,
  opposite,
  landing,
  colorsByPort,
  ports,
  names,
  price,
  capacity,
  pier,
  fresh,
  daily,
  record,
  sale,
  step,
} from './src/harbor.js';
let dispose;
async function run(mode) {
  dispose?.();
  const surface = document.getElementById('world'),
    view = harbor3D(surface),
    canvas = document.querySelector('canvas[aria-label]'),
    c = canvas.getContext('2d'),
    cfg = window.gameConfig,
    edit = mode === 'edit';
  const {
    ink,
    white,
    gold,
    box,
    oval,
    line,
    at,
    text,
    shade,
    glow,
    coin,
    food,
    fish,
    person,
    post,
    scenery,
    grill,
  } = art(c);
  const { sin, cos, min, max, hypot, floor, abs } = Math;
  const events = new AbortController(),
    on = (el, name, fn) => el.addEventListener(name, fn, { signal: events.signal });
  let frame,
    audio,
    offset = 0,
    width = 400,
    height = 760;
  dispose = () => {
    events.abort();
    cancelAnimationFrame(frame);
    view.dispose();
    audio?.close();
  };
  lib.showGameParameters({
    name: 'Frostfin',
    params: {
      Parka: { key: 'coat', type: 'color' },
      Snowfall: { key: 'snow', type: 'slider', min: 0, max: 90, step: 5 },
      'Work speed': { key: 'pace', type: 'slider', min: 0.65, max: 1.75, step: 0.05 },
    },
  });
  function resize() {
    let scale = min(innerWidth / 400, innerHeight / 720);
    height = min(910, innerHeight / scale);
    offset = (height - 760) / 2;
    canvas.style.width = 400 * scale + 'px';
    canvas.style.height = height * scale + 'px';
    surface.style.width = canvas.style.width;
    surface.style.height = canvas.style.height;
    view.resize(400, height);
    let d = min(2, devicePixelRatio * scale);
    canvas.width = 400 * d;
    canvas.height = height * d;
    c.setTransform(d, 0, 0, d, 0, d * offset);
    c.lineJoin = c.lineCap = 'round';
  }
  resize();
  on(window, 'resize', resize);
  let heading = 0,
    via = null;
  let s = fresh(),
    saving = false,
    pending = false,
    storeOK = !edit,
    dirty = false,
    saveTime = 0;
  let t = 0,
    last = 0,
    msg = '',
    notice = 0,
    fade = 0,
    particles = [],
    keys = {},
    queue = 0,
    walk = false,
    face = 1;
  let x = 78,
    y = 437,
    goal = null,
    held = false,
    cd = 0,
    chosen = 0,
    cast = 0,
    heat = 0;
  const spots = [
      [-183, 376],
      [150, 576],
      [263, 305],
      [150, 413],
      [-55, 472],
      [188, 1010],
    ],
    pads = [
      [-30, 336],
      [50, 690],
      [319, 471],
      [281, 633],
      [411, 592],
      [316, 902],
      [358, 352],
      [-38, 679],
      [77, 985],
      [88, 318],
    ],
    colors = ['#2d8be4', '#ed6449', '#7064d1', '#26b6a2', '#f9a82a'];
  function toast(str) {
    msg = str;
    notice = 1.65;
  }
  function playCue(event) {
    if (!s.mute) audio?.cue(event);
  }
  function sound() {
    if (!s.mute) {
      audio ??= harborAudio();
      audio?.resume();
    }
  }
  async function save() {
    if (!storeOK || !dirty) return;
    if (saving) {
      pending = true;
      return;
    }
    saving = true;
    s.lastVisit = Date.now();
    dirty = false;
    try {
      let res = await lib.saveUserGameState(JSON.parse(JSON.stringify(s)));
      if (res?.success === false) throw Error();
    } catch {
      dirty = true;
      toast('Save failed • retrying');
    } finally {
      saving = false;
      if (pending) {
        pending = false;
        save();
      }
    }
  }
  const launch = document.getElementById('launch'),
    play = document.getElementById('play'),
    splash = document.getElementById('splash'),
    track = document.getElementById('track');
  let started = edit,
    built = -1,
    buildTime = 0;
  launch.hidden = edit;
  play.hidden = true;
  track.hidden = false;
  const meter = track.querySelector('i');
  meter.style.width = '25%';
  splash.classList.remove('loaded');
  on(splash, 'load', () => splash.classList.add('loaded'));
  splash.src = lib.getAsset('harbor_cover').url;
  if (splash.complete && splash.naturalWidth) splash.classList.add('loaded');
  const coverReady = splash.decode().catch(() => {});
  on(play, 'click', () => {
    sound();
    started = true;
    const pay = crewPay(s);
    if (pay > 0) {
      s.coins += pay;
      toast('Crew earnings  +' + cash(pay));
    }
    s.lastVisit = Date.now();
    dirty = true;
    save();
    launch.hidden = true;
    last = 0;
  });
  if (!edit)
    try {
      let r = await lib.getUserGameState();
      if (r?.success === false) throw Error();
      if (r?.state?.version === 1) s = r.state;
    } catch {
      storeOK = false;
      toast('Offline • progress won’t save');
    }
  if (events.signal.aborted) return;
  initialize(s);
  s.atlas ??= {};
  s.region ??= 0;
  s.gear ??= [0, 0, 0, 0];
  // Return deposits on retired linear bridges once, before creating the new routes.
  if (!s.spokes) {
    for (const dock of s.docks) {
      if (dock.paid?.[4]) {
        s.coins += dock.paid[4];
        delete dock.paid[4];
      }
    }
    s.spokes = true;
    dirty = true;
  }
  for (const d of s.docks) {
    d.netBought ??= s.pack > d.id;
    if (d.kitchen == null) {
      const untouched =
        d.id &&
        !d.bag &&
        !d.plates &&
        !d.tally &&
        !d.hand &&
        !d.shipped &&
        !d.lights &&
        !d.recipe &&
        !Object.keys(d.paid || {}).length &&
        d.lv.every((v) => v <= 1);
      if (untouched) {
        Object.assign(d, pier(d.id), { supply: 0, feed: 0, freight: false, netBought: false });
      }
      d.kitchen = !untouched && !d.locked;
      dirty = true;
    }
  }
  while (s.docks.length < 5) {
    const d = pier(s.docks.length);
    prep(d);
    d.locked = true;
    s.docks.push(d);
  }
  const open = (id) => !s.docks[id].locked;
  const restored = (d) => !d.locked && d.lights === 3 && d.recipe;
  const complete = () => s.docks.filter(restored).length;
  const route = (dir) => (p.id === 0 ? (open(dir) ? dir : -1) : dir === opposite[p.id] ? 0 : -1);
  const gateID = (i) => gates.indexOf(i);
  const destinations = () =>
    [1, 2, 3, 4].filter((i) => !open(i) && restored(s.docks[0]) && complete() >= [0, 1, 1, 2, 4][i]);
  const fare = (id) => ports[id][2];
  const exitOpen = (dir) => route(dir) >= 0 && !(built === (p.id || dir) && buildTime > 0);

  const schools = s.docks.map((d) => makeSchool(d.id));
  let p = s.docks[s.current],
    school = schools[p.id],
    netDir = -1.5,
    festival = 0,
    clock = 0,
    chapterTime = 0;
  let stick = null,
    drag = null,
    feedback = 0,
    travelPrompt = 0,
    ping = 0;
  const badge = [
    'Fisher',
    'Hotter grill',
    'Conveyor',
    'Wider net',
    'Emerald Inlet',
    'Freight dock',
    'Chef’s recipe',
    'Sunset Strait',
    'Pearl Lagoon',
    'Aurora Point',
  ];
  const hints = [
    'Net fish',
    'Drop off the catch',
    'Serve the queue',
    'Collect hot meals',
    'Pick up the catch',
    'Load the boat',
  ];
  const signature = [
    'Chef’s recipe',
    'Shore crane',
    'Trophy finder',
    'Express service',
    'Royal charter',
  ];
  function xp(n) {
    dirty = true;
    if (addXp(s, n)) {
      feedback = 1;
      burst(x, y, 25);
      toast('Lv. ' + s.rank);
      playCue('reward');
    }
  }
  function caught(f, n, discovery) {
    bills = 0;
    cast = 0.24;
    record(s, 0, n);
    xp(n);
    burst(f.x, f.z, 6, f.gold ? gold : '#b8f4ff');
    fx('text', f.x, f.z, f.x, f.z - 22, '+' + n, 0.5);
    if (f.kind === 2 && p.id === 4) burst(x, y, 10);

    if (f.kind === 2 || f.gold) {
      const tip = ports[p.id][3] * (f.gold ? 4 : s.docks[2]?.lights === 3 ? 16 : 8);
      s.coins += tip;
      fx('text', x, y, x + 12, y - 50, '+' + cash(tip), 0.8);
    }
    if (ping <= 0) {
      playCue('collect');
      ping = 0.09;
    }
  }
  function milestone() {
    const lights = countLights(p),
      before = p.lights;
    if (lights > p.lights) {
      const gift = ports[p.id][3] * 12 * (lights - p.lights) + (p.id === 0 && lights === 3 ? 380 : 0);
      const netGift = p.id > 0 && !p.netBought && !p.paid?.[3] && s.pack < 5;
      if (netGift) {
        p.netBought = true;
        s.pack++;
      }
      p.lights = lights;
      starFlight = 1;
      if (s.region < 2 && score(s.region) >= 9 && score(s.region) - (lights - before) < 9)
        toast(regions[s.region + 1] + ' unlocked');
      dirty = true;
      s.coins += gift;
      feedback = 1;
      xp(12);
      burst(x, y, 34);
      playCue('reward');
      fx('text', x, y - 28, x, y - 85, '+' + cash(gift), 0.9);
      if (netGift && score(s.region) !== 9) toast('Net +4');
      save();
    }
  }
  meter.style.width = '76%';
  const span = 1800;

  function fx(kind, x, y, X = x, Y = y, value = '', life = 0.45) {
    if (kind === 'raw' || kind === 'hot') {
      const hand = (x === -55 && X !== 150) || (x === 150 && y === 413);
      const from =
        x === 150
          ? y === 495
            ? 55
            : 14
          : x === -55 || x === -135
            ? 22
            : 34 + min(20, p.bag + p.plates) * 7;
      const slot = max(0, min(39, (Y === 576 ? p.raw : Y === 413 ? p.done : p.supply) - 1));
      const to = hand ? 44 : X === 284 ? 53 : 8 + 7 * floor(slot / 4);
      if (!hand && X !== 284) {
        X += slot % 2 ? 16 : -16;
        Y += slot % 4 > 1 ? 16 : -16;
      }
      particles.push({
        kind,
        x,
        y,
        X,
        Y,
        from,
        to,
        life,
        a: 0,
        hand,
        fromPlayer: x !== 150 && x !== -55 && x !== -135,
      });
      return;
    }
    {
      [x, y] = view.project(x, 40, y);
      if (kind !== 'coin') [X, Y] = view.project(X, 55, Y);
    }
    particles.push({ kind, x, y, X, Y, value, life, a: 0 });
  }
  function burst(x, y, n = 14, col = gold) {
    for (let i = 0; i < n; i++)
      fx(
        'spark',
        x,
        y,
        x + Math.random() * 124 - 62,
        y + Math.random() * 76 - 32,
        i % 3 ? col : white,
        0.35 + Math.random() * 0.42,
      );
  }
  function earn(v) {
    queue = 1;
    fx('coin', 275, 251, 277, 36 - offset);
    const receipt = particles.find((f) => f.sale && f.pier === p.id);
    if (receipt) {
      receipt.sale = (t - receipt.since > 1.5 ? 0 : receipt.sale) + v;
      if (receipt.sale === v) receipt.since = t;
      receipt.a = 0;
      receipt.value = '+' + cash(receipt.sale);
    } else {
      fx('text', 289, 234, 303, 185, '+' + cash(v), 0.62);
      Object.assign(particles.at(-1), { sale: v, pier: p.id, since: t });
    }
    dirty = true;
  }
  function effect(type, v) {
    if (type === 'cook') {
      heat = 0.32;
      fx('hot', 150, 495, 150, 413);
    }
    if (type === 'sell') earn(v);
    dirty = true;
  }
  let installment = 0,
    settle = 0;
  function expand(id) {
    if (p.id !== 0 || open(id)) return;
    const next = s.docks[id];
    next.locked = false;
    next.netBought = false;
    next.kitchen = false;
    next.lv = [0, 0, 0];
    next.freight = false;
    travelPrompt = id;
    built = id;
    buildTime = 1.15;
    burst(...pads[gates[id]], 35);
    save();
  }
  function crossBridge(to) {
    const dx = islands[p.id][0] - islands[to][0],
      dz = islands[p.id][1] - islands[to][1];
    x += dx;
    y += dz;
    if (goal) goal = [goal[0] + dx, goal[1] + dz];
    incomeFlash = incomeTime = outsideSales = 0;
    s.current = to;
    p = s.docks[to];
    school = schools[to];
    travelPrompt = 0;
    chapterTime = 0;
    via = null;
    standing = -1;
    installment = 0.09;
    settle = 0;
    progress = 0;
    queue = heat = 0;
    dirty = true;
    notice = 0;
    opening = 0;
    starFlight = 0;
    particles = [];
    bills = 0;
  }
  let opening = 0,
    starFlight = 0,
    bills = 0,
    standing = -1,
    progress = 0;
  function tiles() {
    badge[6] = signature[p.id];
    pads[6] = [
      [358, 352],
      [13, 360],
      [302, 817],
      [357, 354],
      [316, 902],
    ][p.id];
    const [crew, fire, belt] = p.lv,
      choices = p.id === 0 ? destinations() : [];
    let i = -1;
    if (p.kitchen && (p.id ? p.hand >= 6 || p.lv.some(Boolean) : p.served >= 3)) {
      if ((!p.id || p.paid?.[3]) && !p.netBought && s.pack < 5) i = 3;
      else if (!crew) i = 0;
      else if (!fire) i = !p.id || p.hand >= 10 ? 1 : -1;
      else if (!p.freight) i = 5;
      else if (!belt) i = !p.id || p.shipped >= quota(p) ? 2 : -1;
      else if (!p.recipe) i = !p.id || p.lights >= 2 ? 6 : -1;
      else if (!choices.length && restored(p))
        i = [0, 1, 2].filter((j) => p.lv[j] < 3).sort((a, b) => p.lv[a] - p.lv[b])[0] ?? -1;
    }
    return pads.map(([u, v], j) => {
      const basePrice = choices.includes(gateID(j))
        ? fare(gateID(j))
        : i !== j
          ? -1
          : i < 3
            ? price(p, i)
            : i === 3
              ? packCost()
              : ports[p.id][3] * (i === 5 ? 12 + 6 * p.id : 22 + 12 * p.id);
      const cost = basePrice > 0 ? basePrice * 3 ** s.region : basePrice;
      const paid = Math.min(Math.max(0, cost), p.paid?.[j] || 0),
        remaining = cost > 0 ? Math.max(0, cost - paid) : cost;
      return {
        u,
        v,
        total: cost,
        paid,
        cost: remaining,
        ready: s.coins >= remaining,
        lv: i < 3 ? p.lv[i] : i === 3 ? s.pack : 0,
      };
    });
  }
  function checkFloor(dt) {
    const offers = tiles();
    let n = offers.findIndex(({ u, v, total }) => total > 0 && hypot(u - x, v - y) < 43);
    const funded = p.paid ? offers.findIndex((tile) => tile.paid > 0 && tile.cost === 0) : -1;
    if (funded >= 0) n = funded;
    if (n !== standing || (walk && funded < 0)) {
      if (standing >= 0 && progress > 0) save();
      standing = n;
      progress = 0;
      installment = 0.09;
      settle = 0;
    }
    if (n >= 0 && (!walk || funded >= 0)) {
      const pad = offers[n];
      if (pad.total > 0) {
        p.paid ??= {};
        progress = pad.paid / pad.total;
        installment -= dt;
        if (pad.cost > 0 && s.coins > 0 && installment <= 0) {
          const amount = min(s.coins, pad.cost, Math.ceil(pad.total / (gateID(n) > 0 ? 15 : 9)));
          s.coins -= amount;
          p.paid[n] = pad.paid + amount;
          dirty = true;
          installment = 0.078;
          settle = 0.32;
          progress = p.paid[n] / pad.total;
          bills = max(0, bills - 2);
          const side = Math.round(progress * (gateID(n) > 0 ? 15 : 9)) % 2 ? 1 : -1;
          particles.push({
            kind: 'cash',
            a: 0,
            life: 0.32,
            x: x - 18,
            y: y + 14,
            X: pad.u + side * 22,
            Y: pad.v + 18,
            side,
          });
          audio?.throwCash(progress);
        }
        if (progress >= 1 && (settle -= dt) <= 0) {
          delete p.paid[n];
          if (n < 3) p.lv[n]++;
          else if (n === 3) {
            s.pack++;
            p.netBought = true;
          } else if (gateID(n) > 0) expand(gateID(n));
          else if (n === 5) p.freight = true;
          else p.recipe = true;
          bills = 0;
          progress = 0;
          dirty = true;
          playCue('reward');
          xp(8);
          feedback = 1;
          burst(x, y, 28);
          if (n === 6) toast(['+50%', 'Auto unload', 'Rare finder', '2× speed', '2× freight'][p.id]);
          save();
        }
      }
    }
    milestone();
    if (!s.claimed && s.count >= daily(s)[2]) {
      s.claimed = true;
      s.stars++;
      let amount = 30 * ports[s.docks.filter((d) => !d.locked).at(-1).id][3];
      s.coins += amount;
      toast('Daily order  +' + cash(amount));
      burst(x, y, 22);
      dirty = true;
      save();
    }
  }
  function guide() {
    if (p.bag) {
      if (x < -109 && y <= 520 && p.bag < capacity(s)) return 0;
      return 1;
    }
    if (p.plates) {
      if (p.id === 3 && !p.legacyBeacon && p.rushMeals < 16) return 2;
      if (
        p.freight &&
        (p.shipped < targets(p)[2][2] ||
          (p.recipe && !restored(p)) ||
          (s.region > 0 &&
            restored(p) &&
            p.id === 0 &&
            destinations().some((id) => s.coins < fare(id) * 3 ** s.region))) &&
        (p.hand || 0) >= targets(p)[1][2]
      )
        return 5;
      return 2;
    }
    if (
      p.id &&
      p.id !== 3 &&
      p.kitchen &&
      p.hand >= targets(p)[1][2] &&
      targets(p)[0][1] < targets(p)[0][2] &&
      p.raw < 24 &&
      p.done < 36
    )
      return 0;
    if (p.done || p.raw) return 3;
    if (p.supply && targets(p)[0][1] >= targets(p)[0][2]) return 4;
    return 0;
  }
  function direction() {
    if (!walk && standing >= 0) {
      const tile = tiles()[standing];
      if (tile?.paid && s.coins > 0) return { pos: pads[standing], name: badge[standing] };
    }

    let i = guide(),
      name = hints[i],
      pos = spots[i],
      priceTag = 0;
    const list = tiles();
    const forks = destinations();
    let n = list.findIndex((b) => b.cost > 0 && b.ready);
    if (!p.bag && !p.plates) {
      if (restored(p)) {
        let dir = 0;
        if (p.id && complete() < 5) dir = opposite[p.id];
        if (!p.id) {
          const todo = s.docks.find((d) => !d.locked && !restored(d));
          if (travelPrompt || todo) dir = travelPrompt || todo.id;
          else if (forks.length) {
            const branch = forks
              .slice()
              .sort(
                (i, j) =>
                  hypot(x - pads[gates[i]][0], y - pads[gates[i]][1]) -
                  hypot(x - pads[gates[j]][0], y - pads[gates[j]][1]),
              )[0];
            n = gates[branch];
            if (!list[n].ready) n = -1;
          }
        }
        if (dir) return { pos: landing[dir], name: '', dir };
      }
      if (n !== -1 && !(p.recipe && p.lights < 3))
        return { pos: pads[n], name: badge[n], priceTag: list[n].cost, pad: n };
      const [, v, q] = targets(p)[0];
      if (p.id !== 3 && v < q && p.raw < 48 && p.id > 0 && !p.done && !p.raw) i = 0;
      pos = spots[i];
      if (p.recipe && p.id === 3 && !p.legacyBeacon && p.rushMeals < 16 && p.done) i = 3;
    }
    if (p.kitchen && i === 1 && s.docks[1]?.recipe && x < -109)
      return { pos: [-63, 425], name: 'Return to shore' };
    if (i === 5)
      name =
        p.depart > 0
          ? 'Boat returns in ' + Math.ceil(p.depart) + 's'
          : 'Load boat  ' + p.cases + '/' + quota(p);
    if (i === 0) {
      let dist = Infinity;
      for (const f of school)
        if (!f.rest) {
          let d = hypot(f.x - x, f.z - y);
          if ((p.id === 2 || p.id === 4) && f.kind === 2 && targets(p)[0][1] < targets(p)[0][2])
            d -= 700;
          if (d < dist) {
            dist = d;
            pos = [f.x, f.z];
          }
        }
      name =
        (p.id === 2 || p.id === 4) && targets(p)[0][1] < targets(p)[0][2]
          ? 'Follow the rare fish'
          : hints[0];
    }
    return { pos, name, priceTag };
  }
  let outsideSales = 0,
    incomeTime = 0,
    incomeLabel = '',
    incomeFlash = 0;
  function elsewhere(type, value) {
    if (type === 'sell') outsideSales += value;
    dirty = true;
  }
  function update(dt) {
    audio?.mix(x, y, p.raw || heat > 0, festival || s.boost);
    record(s, -1);
    ping -= dt;
    chapterTime += dt;
    feedback = max(0, feedback - dt);
    opening = max(0, opening - dt * 1.35);
    starFlight = max(0, starFlight - dt * 1.4);
    clock += dt;
    const was = festival;
    festival =
      s.region === 2
        ? clock % 50 >= 30
          ? 50 - (clock % 50)
          : 0
        : clock % 95 >= (s.docks[1]?.lights === 3 ? 70 : 78)
          ? 95 - (clock % 95)
          : 0;
    if (festival && !was) {
      playCue('reward');
    }
    for (const dock of s.docks) if (!dock.locked) swim(schools[dock.id], clock, dt, festival > 0);
    buildTime = max(0, buildTime - dt);
    let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0),
      dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    if (stick) {
      dx = stick[0];
      dy = stick[1];
    }
    if (dx || dy) {
      goal = null;
      let [a, b] = view.unproject(200 + dx, 380 + dy),
        [u, v] = view.unproject(200, 380);
      dx = a - u;
      dy = b - v;
    }
    if (goal) {
      const cross = (y < 450 && goal[1] > 540) || (y > 540 && goal[1] < 450);
      if (
        !via &&
        ((x < 96 && goal[0] > 209) || (x > 209 && goal[0] < 96)) &&
        Math.abs(y - 496) < 56 &&
        Math.abs(goal[1] - 496) < 56
      )
        via = [150, 585];
      if (goal[0] !== 75 && cross && !via && min(x, goal[0]) < 211 && max(x, goal[0]) > 94)
        via = [goal === spots[0] || x < 133 ? 71 : 229, 496];
      if (via && hypot(via[0] - x, via[1] - y) < 8) via = null;
      if (goal[1] < 265 && goal[0] === 75 && y >= 284 && x >= -82 && abs(x - 75) > 15)
        via = y > 540 ? [75, 592] : y < 450 ? [75, 345] : [230, 365];
      if (goal[1] > 1072 && y <= 1072 && x >= -82 && abs(x - 75) > 15)
        via = y < 450 ? [75, 358] : y > 540 ? [75, 883] : [230, 617];
      if (x <= 454 && goal[0] > 454 && !via && (y < 545 || y > 637)) via = [417, 592];
      if (x >= -82 && goal[0] < -82 && goal[1] > 520 && !via && (y < 545 || y > 637)) via = [-55, 592];
      if (x < -82 && y <= 520 && goal[1] < 284 && goal[0] === 75) via = [-47, 330];
      if (x < -82 && y <= 520 && goal[1] > 520) via = [-50, 481];
      if (x < -82 && y > 520 && goal[1] <= 520) via = [-55, 590];
      if (x >= -82 && goal[0] < -82 && goal[1] <= 520 && y > 520) via = x > 85 ? [65, 592] : [-42, 470];
      if (!via && goal[1] >= 452 && goal[1] <= 540 && abs(goal[0] - 150) < 57)
        goal = [x < 150 ? 91 : 209, goal[1]];
      let target = via || goal;
      dx = target[0] - x;
      dy = target[1] - y;
    } else via = null;
    let dist = hypot(dx, dy),
      delta = min(
        dt *
          (1 + 0.08 * s.gear[0]) *
          (254 + (s.docks[0].lights === 3 ? 24 : 0) + s.pack * 12 + min(42, s.rank * 2)),
        goal ? dist : 999,
      );
    walk = dist > 0.5;
    if (walk) {
      heading = Math.atan2(dx, dy);
      let nextX = x + (dx / dist) * delta,
        nextY = y + (dy / dist) * delta;
      if (abs(nextX - 150) < 56 && abs(nextY - 496) < 44) {
        if (goal && !via) {
          via = [x < 150 ? 80 : 220, goal[1] < 496 ? 434 : 559];
        }
        if (abs(x - 150) >= 56) nextX = x;
        else nextY = y;
      }
      const bridge = y >= 545 && y <= 637;
      const north = exitOpen(4),
        south = exitOpen(3);
      if (
        (y < 284 && x >= -82) ||
        y > 1072 ||
        (((north && nextY < 284) || (south && nextY > 1072)) && abs(nextX - 75) <= 44 && x >= -82)
      ) {
        x = max(31, min(119, nextX));
        y = max(north ? -280 : 284, min(south ? 1645 : 1072, nextY));
        if (y < -255) crossBridge(route(4));
        else if (y > 1625) crossBridge(route(3));
      } else {
        x = max(
          exitOpen(2) && bridge ? -736 : y <= 520 ? -1090 : -82,
          min(exitOpen(1) && bridge ? 1104 : 454, nextX),
        );
        y =
          x > 454 || (x < -82 && bridge)
            ? max(545, min(637, nextY))
            : x < -82
              ? max(105, min(exitOpen(2) ? 484 : 520, nextY))
              : max(284, min(1072, nextY));
        if (x > 1086) crossBridge(route(1));
        if (x < -714 && bridge) crossBridge(route(2));
      }
      if (abs(dx) > 0.5) face = Math.sign(dx);
    }
    if (goal && dist <= delta + 0.5) {
      if (via) via = null;
      else goal = null;
    }
    let near =
      x < -109 && y <= 520
        ? 0
        : spots.findIndex(([X, Y], i) => i > 0 && hypot(X - x, Y - y) < (i === 2 ? 72 : 62));
    if ((near === 4 && p.bag) || (near === 5 && !p.freight)) near = -1;
    if (near === 0) {
      if (walk) netDir += Math.atan2(sin(heading - netDir), cos(heading - netDir)) * min(1, dt * 15);
      if (!p.plates && p.raw < 48) net(s, p, school, x, y, netDir, dt, caught);
    }
    if (p.kitchen && s.docks[1]?.recipe && x >= -109 && y <= 530 && p.bag && p.raw < 48) {
      const amount = min(p.bag, 48 - p.raw);
      for (let j = 0; j < min(7, amount); j++) fx('raw', x, y, 150, 576, '', 0.28 + j * 0.06);
      if (p.trophy) {
        p.trophy = false;
        p.rareHaul++;
      }
      p.raw += amount;
      p.bag -= amount;
      playCue('stack');
      dirty = true;
    }
    let speed = dt * cfg.pace;
    cd -= speed;
    cast -= dt;
    queue = max(0, queue - dt * 3.3);
    heat -= dt;
    s.boost = max(0, s.boost - dt);
    for (let q of s.docks)
      if (!q.locked)
        step(
          s,
          q,
          speed,
          q === p && (near === 1 || near === 3),
          q === p ? effect : elsewhere,
          s,
          q === p && near === 3 && !p.bag,
        );
    // Inactive crews run their real supply chains. Sales go directly into the active wallet.
    for (const region of Object.values(s.atlas)) {
      region.boost = max(0, region.boost - dt);
      for (const dock of region.docks) {
        if (dock.locked || !dock.kitchen) continue;
        dock.depart = max(0, (dock.depart || 0) - dt);
        step(s, dock, speed, false, elsewhere, region);
      }
    }
    incomeFlash = max(0, incomeFlash - dt);
    incomeTime += dt;
    if (incomeTime >= 8 && outsideSales) {
      incomeLabel = '+' + cash(outsideSales);
      incomeFlash = 1.6;
      incomeTime = outsideSales = 0;
    }
    if (cd <= 0 && near >= 0) {
      let room = capacity(s) - p.bag - p.plates;
      if (near === 5 && p.plates && p.freight && !p.depart) {
        const n = min(p.plates, quota(p) - p.cases);
        p.plates -= n;
        p.cases += n;
        p.shipped += n;
        xp(n);
        cd = 0.32;
        burst(190, 1049, 14);
        playCue('stack');
        if (p.cases === quota(p)) {
          let reward = quota(p) * ports[p.id][3] * (p.recipe ? 5 : 3) * (s.docks[4]?.recipe ? 2 : 1);
          reward = Math.round(reward * (1 + s.region * 0.5));
          s.coins += reward;
          p.cases = 0;
          p.depart = 5;
          toast('Shipment  +' + cash(reward));
          burst(190, 1059, 30);
          save();
        }
      } else if (near === 4 && room > 0 && p.supply && !p.plates) {
        let n = min(room, p.supply);
        p.bag += n;
        p.supply -= n;
        cd = 0.16;
        dirty = true;
        playCue('collect');
        for (let j = 0; j < min(n, 6); j++) fx('raw', -55, 472, x, y, '', 0.2 + j * 0.04);
      } else if (near === 1) {
        if (p.bag) {
          if (!p.kitchen) {
            p.kitchen = true;
            opening = 1;
            burst(150, 496, 32);
            playCue('reward');
            xp(6);
          }
          if (p.trophy) {
            p.trophy = false;
            p.rareHaul++;
          }
          p.bag--;
          p.raw++;
          if (p.bag % 3 === 0) playCue('stack');
          fx('raw', x + 24 * sin(heading), y + 24 * cos(heading), 150, 576);
          cd = 0.085;
          dirty = true;
        }
      } else if (near === 3) {
        if (p.done && room > 0 && !p.bag) {
          p.done--;
          p.plates++;
          playCue('collect');
          fx('hot', 150, 413, x - 14, y - 36);
          cd = 0.09;
          dirty = true;
        }
      } else if (near === 2 && p.plates) {
        p.plates--;
        fx('hot', x + 24 * sin(heading), y + 24 * cos(heading), 284, 239);
        bills = min(18, bills + 2);
        if (s.boost > 0) p.rushMeals++;
        earn(sale(s, p, true));
        xp(2);
        playCue('sale');
        cd = s.docks[3]?.recipe ? 0.095 : 0.19;
        if (p.hand === 120) {
          s.coins += ports[p.id][3] * 60;
          burst(275, 245, 30);
          toast('Gold flag! +' + cash(ports[p.id][3] * 60) + ' coins');
          save();
        } else if (s.chain === 0) {
          burst(275, 245, 30);
        }
      }
    }

    for (const dock of s.docks) dock.depart = max(0, (dock.depart || 0) - dt);
    checkFloor(dt);
    saveTime += dt;
    if (saveTime > 7) {
      saveTime = 0;
      save();
    }
  }
  // Active region uses the original save shape. Only inactive regions live in the atlas.
  const regions = ['Frostfin', 'Sunreef', 'Moonfall'];
  const labels = [
    ports.map((a) => a[0]),
    ['Coral Cay', 'Mango Bay', 'Ember Key', 'Shell Cove', 'Sunspire'],
    ['Lunar Bay', 'Opal Falls', 'Dusk Reef', 'Star Pool', 'Night Peak'],
  ];
  const skins = [
    ['Scout', cfg.coat, 0],
    ['Captain', '#2476cf', 3],
    ['Royal', '#a84bdd', 15],
    ['Fox', '#ff7426', 0],
    ['Penguin', '#214c80', 1],
    ['Chef', '#e43e3b', 5],
    ['Shark', '#3a92b5', 9],
    ['Dragon', '#23bc84', 18],
    ['Orbit', '#b4cbe4', 27],
  ];
  const gear = [
    ['Boots', '+8%'],
    ['Pack', '+2'],
    ['Grill', '+0.35/s'],
    ['Net', '+6'],
  ];
  const regionData = (r) => (r === s.region ? s : s.atlas[r]);
  const score = (r) => regionData(r)?.docks.reduce((sum, d) => sum + (d.lights || 0), 0) || 0;
  const unlocked = (r) => r === 0 || score(r - 1) >= 9;
  const medals = () => score(0) + score(1) + score(2);
  const points = () => medals() - s.gear.reduce((a, v) => a + (v * (v + 1)) / 2, 0);
  let page = -1,
    snapCamera = false;
  function showPage(n) {
    page = n;
    drag = stick = goal = via = null;
    held = walk = false;
    keys = {};
    playCue('tap');
  }
  function visit(r, index) {
    if (!unlocked(r)) return;
    if (r === s.region && (index == null || index === s.current)) {
      showPage(-1);
      return;
    }
    if (index != null && regionData(r)?.docks[index]?.locked) return;
    if (r !== s.region) {
      const { docks, current, coins, pack, chain, boost } = s;
      s.atlas[s.region] = { docks, current, coins, pack, chain, boost };
      let next = s.atlas[r];
      if (!next) {
        next = { docks: [], current: 0, coins: 0, pack: 0, chain: 0, boost: 0 };
        for (let i = 0; i < 5; i++) {
          let d = pier(i);
          prep(d);
          d.locked = i !== 0;
          d.kitchen = false;
          d.region = r;
          d.netBought = false;
          next.docks.push(d);
        }
      }
      Object.assign(s, next);
      s.region = r;
      delete s.atlas[r];
      for (let j = 0; j < 5; j++) schools[j] = makeSchool(j);
    }
    crossBridge(index ?? s.current);
    x = 78;
    y = 437;
    built = -1;
    buildTime = 0;
    cast = cd = 0;
    fade = 0.38;
    snapCamera = true;
    dirty = true;
    showPage(-1);
    save();
  }
  const skinOrder = [0, 3, 4, 1, 5, 6, 2, 7, 8];
  function bookTap(a, b) {
    if (page < 0) {
      for (let j = 0; j < 3; j++)
        if (hypot(a - 357, b - (101 + 69 * j - offset)) < 33) {
          showPage(j);
          return true;
        }
      if (restored(s.docks[0]) && hypot(a - 341, b - 694 - offset) < 52) {
        showPage(0);
        return true;
      }
      return false;
    }
    if (b < 134 || b > 582 || a < 23 || a > 377 || (a > 317 && b < 195)) {
      showPage(-1);
      return true;
    }
    b += 42;
    if (page === 0) {
      const i = floor((b - 258) / 115),
        v = b - 258 - i * 115;
      if (i >= 0 && i < 3 && v < 105 && unlocked(i)) {
        const j = floor((a - 49) / 60);
        if (v > 52 && j >= 0 && j < 5 && (regionData(i)?.docks[j]?.locked ?? j !== 0)) return true;
        visit(i, v > 52 && j >= 0 && j < 5 && regionData(i) ? j : undefined);
      }
    } else if (page === 1) {
      let j = floor((a - 36) / 110),
        k = floor((b - 253) / 113);
      if (j >= 0 && j < 3 && k >= 0 && k < 3) {
        const id = skinOrder[k * 3 + j];
        if (
          medals() >= skins[id][2] ||
          (id === 2 && (s.rank >= 16 || s.stars >= 3)) ||
          (id === 1 && s.rank >= 6)
        ) {
          s.skin = id;
          playCue('tap');
          dirty = true;
          save();
        }
      }
    } else {
      const k = floor((b - 270) / 80);
      if (k >= 0 && k < 4 && s.gear[k] < 4 && points() > s.gear[k] && a >= 249) {
        s.gear[k]++;
        playCue('reward');
        dirty = true;
        save();
      }
    }
    return true;
  }
  let portraits;
  function paint(y, h, top, bottom) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  }
  function gem(x, y, r, light, dark) {
    oval(x, y + 3, r + 1, r + 1, ink);
    oval(x, y, r, r, paint(y - r, r * 2, light, dark), ink, 2.4);
    oval(x, y - 1, r - 3, r - 3, null, '#ffffff68', 1.4);
    oval(x - r * 0.33, y - r * 0.64, r * 0.28, r * 0.095, '#ffffff80');
  }
  function navIcon(i, x, y, k = 1) {
    at(x, y, k, () => {
      if (i === 0) {
        oval(0, 0, 13, 13, '#153e67', '#ffdc72', 2);
        line([-11, 11, -4, -4, 11, -11, 4, 4], ink, 1.3, white);
        line([-4, -4, 11, -11, 4, 4], ink, 1, '#ff6354');
        oval(0, 0, 3, 3, gold, ink, 1);
      } else if (i === 1) {
        line(
          [-7, -12, -17, -5, -12, 4, -8, 2, -8, 14, 8, 14, 8, 2, 12, 4, 17, -5, 7, -12],
          ink,
          2,
          '#ff8b38',
        );
        oval(0, -9, 8, 6, '#ffedcd', ink, 2);
        oval(0, -10, 5, 3, '#9b453f');
        line([0, -3, 0, 13], ink, 1.7);
        line([-7, 9, 7, 9], white, 2);
        for (let d of [-1, 1]) box(d * 5 - 2, 2, 4, 4, 1, '#d94626');
      } else {
        at(
          0,
          0,
          1,
          () => {
            box(-4, -10, 8, 26, 3, '#c27540', ink, 2);
            box(-2, 1, 3, 11, 1, '#ffdf89');
            box(-13, -12, 23, 11, 3, '#f2fcff', ink, 2);
            box(-12, -7, 21, 5, 2, '#80a4c7');
            box(6, -13, 7, 14, 2, gold, ink, 1.6);
          },
          0.64,
        );
        line([-11, -5, -9, 0, -4, 2, -9, 3, -11, 8, -13, 3, -17, 2, -13, 0], null, 0, white);
      }
    });
  }
  const navColors = [
    ['#6cefff', '#1486c3'],
    ['#dc9fff', '#7b45ce'],
    ['#ffdc62', '#f47328'],
  ];
  function star(x, y, filled, radius = 11) {
    at(x, y, radius / 16, () => {
      const path = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 8.6 : 16;
        path.push(sin(a) * r, -cos(a) * r);
      }
      at(0, 2, 1, () => line(path, ink, 4, filled ? '#d97519' : '#102744'));
      line(path, filled ? '#fff5b0' : '#7190aa', 2.4, filled ? '#ffbf19' : '#203d58');
      if (!filled) return;
      for (let i = 0; i < 10; i++) {
        const j = (i + 1) % 10;
        line(
          [0, -1, path[2 * i], path[2 * i + 1], path[2 * j], path[2 * j + 1]],
          null,
          0,
          [
            '#ffda39',
            '#fff589',
            '#ffba13',
            '#ff9016',
            '#ffc129',
            '#ffdd38',
            '#ffa919',
            '#fff184',
            '#ffe651',
            '#fffac2',
          ][i],
        );
      }
      oval(-4, -4, 2, 1.4, '#fff');
    });
  }
  function compass() {
    for (let i = 0; i < 3; i++) {
      const x = 357,
        y = 101 + 69 * i - offset;
      gem(x, y, 29, ...navColors[i]);
      navIcon(i, x, y, 1.21);
      if (
        (!i && s.region < 2 && unlocked(s.region + 1) && !regionData(s.region + 1)) ||
        (i === 2 && s.gear.some((v) => v < 4 && v < points()))
      )
        oval(x + 21, y - 21, 5.5 + sin(t * 4) * 0.7, 5.5 + sin(t * 4) * 0.7, '#ff4936', white, 1.8);
    }
  }
  function gearArt(j, x, y) {
    gem(
      x,
      y,
      23,
      ...[
        ['#9decff', '#3381d7'],
        ['#b7ffe1', '#0d997f'],
        ['#ffdc79', '#ea5745'],
        ['#d39fff', '#754cce'],
      ][j],
    );
    at(x, y, 1, () => {
      if (j === 0) {
        line([-11, -12, 3, -12, 4, 1, 13, 5, 15, 12, -11, 12], ink, 2, '#cb7439');
        box(-13, -14, 18, 7, 3, '#fff6d8', ink, 1.6);
        box(-12, 8, 27, 6, 2, ink);
        for (let n = 0; n < 3; n++) line([-3, n * 4 - 4, 4, n * 4 - 4], gold, 1.8);
      } else if (j === 1) {
        box(-5, -16, 10, 8, 4, null, ink, 3);
        box(-13, -12, 26, 27, 7, '#ee632c', ink, 2);
        box(-13, -12, 26, 13, 6, '#ffac34', ink, 1.7);
        box(-4, -3, 8, 8, 2, gold, ink, 1.5);
        box(-8, 7, 16, 5, 2, '#a23837');
      } else if (j === 2) {
        line([-8, 13, 6, -3, 8, 13, -5, -3], ink, 3);
        line([-8, -3, -9, -10, -4, -7, 0, -18, 5, -10, 9, -12, 9, -3], ink, 1.4, gold);
        line([-15, -4, 15, -4, 10, 6, -10, 6], ink, 2, '#e8443a');
        line([-13, -2, 13, -2], white, 2);
      } else {
        line([-13, 14, 5, -3], ink, 6);
        line([-13, 14, 5, -3], gold, 3);
        oval(4, -5, 11, 11, '#4fc4df', ink, 2);
        for (let k = -1; k <= 1; k++) {
          line([4 + k * 5, -13, 4 + k * 5, 3], white, 1);
          line([-4, -5 + k * 5, 12, -5 + k * 5], white, 1);
        }
        oval(4, -5, 11, 11, null, gold, 2);
      }
    });
  }
  function book() {
    box(0, -100, 400, 960, 0, '#051930c2');
    box(19, 135, 362, 454, 30, '#061834', ink, 4);
    box(19, 126, 362, 455, 29, paint(126, 497, '#3b9ab6', '#173061'), '#b1f4ff', 3);
    box(26, 133, 348, 441, 23, paint(133, 483, '#164d78', '#0a2143'), ink, 2);
    const [a, b] = navColors[page];
    box(28, 133, 344, 84, 21, paint(133, 84, b, '#123052'));
    for (let j = 0; j < 20; j++) {
      const u = 41 + j * 16.6;
      oval(u, 200 + sin(j * 0.8) * 4, 16, 10, '#164774');
    }
    for (let j of [88, 303]) text('✦', j, 161 + sin(t * 3 + j) * 2, 16, a);
    gem(55, 159, 23, a, b);
    navIcon(page, 55, 159);
    text(['Harbor map', 'Wardrobe', 'Workshop'][page], 198, 163, 26, white, 4);
    gem(344, 158, 23, '#ff9b72', '#de3546');
    text('×', 344, 157, 31, white, 2);
    c.save();
    c.translate(0, -42);
    if (page === 0)
      regions.forEach((name, j) => {
        const y = 258 + j * 115,
          active = s.region === j,
          avail = unlocked(j),
          tint = ['#37bce6', '#45d5ad', '#bb95ff'][j];
        box(39, y + 4, 322, 104, 17, ink);
        box(
          39,
          y,
          322,
          104,
          17,
          paint(y, 104, ['#2877ac', '#168575', '#634392'][j], avail ? '#133e60' : '#102342'),
          active ? gold : ink,
          2.5,
        );
        for (let k = 0; k < 6; k++) {
          const tx = 198 + k * 9,
            ty = y + 39;
          line([tx - 13, ty, tx, ty - 13 - 9 * sin(k * 9), tx + 15, ty], null, 0, '#ffffff17');
        }
        oval(63, y + 25, 15, 15, tint, ink, 2);
        text(j + 1, 63, y + 25, 16, ink);
        text(name, 86, y + 24, 18, avail ? white : '#a2bad1', 0, 'left');
        if (avail) {
          const h = score(j) / 15;
          box(56, y + 44, 288, 4, 2, ink);
          if (h) box(56, y + 44, 288 * h, 4, 2, tint);
        }
        star(274, y + 23, true, 12);
        text(avail ? score(j) + '/15' : score(j - 1) + '/9', 315, y + 24, 15, avail ? gold : '#a9c2d6');
        if (!avail) {
          const w = score(j - 1) / 9;
          box(62, y + 81, 276, 6, 3, ink);
          if (w) box(62, y + 81, 276 * w, 6, 3, tint);
          text(regions[j - 1] + '  ·  60%', 200, y + 63, 15, '#c7e9f9');
          return;
        }
        line([78, y + 70, 319, y + 70], ink, 5);
        for (let k = 0; k < 5; k++) {
          const d = regionData(j)?.docks[k],
            x = 79 + k * 60,
            locked = d ? d.locked : k !== 0;
          oval(
            x,
            y + 70,
            21,
            21,
            locked ? '#15334c' : colorsByPort[k],
            active && p.id === k ? gold : ink,
            2.5,
          );
          if (locked) {
            oval(x, y + 68, 5, 6, null, '#81a6bc', 2);
            box(x - 7, y + 68, 14, 10, 3, '#81a6bc');
          } else fish(x, y + 70, 0.69, t, k, ports[k][5]);
          for (let a = 0; a < 3; a++) oval(x - 8 + a * 8, y + 93, 3, 3, a < d?.lights ? gold : ink);
        }
      });
    if (page === 1)
      skinOrder.forEach((id, j) => {
        const x = 89 + (j % 3) * 110,
          y = 253 + floor(j / 3) * 113,
          [name, tint, cost] = skins[id];
        const active =
          id ===
          (s.skin ??
            (s.stars >= 3 || s.rank >= 16 || s.docks[4].lights === 3 ? 2 : s.rank >= 6 ? 1 : 0));
        const avail =
          medals() >= cost || (id === 2 && (s.rank >= 16 || s.stars >= 3)) || (id === 1 && s.rank >= 6);
        box(x - 49, y + 4, 100, 105, 14, ink);
        box(
          x - 49,
          y,
          100,
          105,
          14,
          paint(
            y,
            105,
            active ? '#ffcb59' : avail ? '#68cddb' : '#557192',
            active ? '#236d68' : '#173050',
          ),
          active ? gold : ink,
          2.4,
        );
        oval(x, y + 36, 32, 32, '#356696', active ? gold : '#97cdf5', 2);
        c.save();
        c.beginPath();
        c.arc(x, y + 36, 31, 0, Math.PI * 2);
        c.clip();
        c.drawImage(
          portraits,
          (id % 3) * 240,
          floor(id / 3) * 240,
          240,
          240,
          x - 35,
          y + 1 + sin(t * 3 + j) * 1.25,
          70,
          70,
        );
        c.restore();
        if (active) {
          oval(x + 34, y + 15, 10, 10, '#53ffab', ink, 2);
          text('✓', x + 34, y + 15, 13, ink);
        }
        if (!active && !avail) star(x - 10, y + 92, true, 9);
        text(name, x, y + 76, 14, white, 2);
        text(
          active ? 'Equipped' : avail ? 'Wear' : cost,
          x + (!active && !avail ? 10 : 0),
          y + 93,
          12,
          active || !avail ? gold : '#8cecd5',
        );
      });
    if (page === 2) {
      box(153, 233, 94, 34, 17, ink, '#6cc6df', 2);
      star(179, 249, true, 16);
      text(points(), 215, 251, 21, white, 2);
      gear.forEach(([name, bonus], j) => {
        const y = 270 + 80 * j,
          n = s.gear[j],
          can = points() > n && n < 4;
        box(39, y + 4, 322, 71, 16, ink);
        box(39, y, 322, 71, 16, paint(y, 71, '#336990', '#193c61'), ink, 2);
        gearArt(j, 72, y + 35);
        text(name, 108, y + 23, 18, white, 0, 'left');
        text(bonus, 215, y + 23, 15, '#8cecd5');
        for (let i = 0; i < 4; i++) box(108 + i * 34, y + 43, 29, 10, 4, i < n ? gold : ink);
        box(251, y + 10, 101, 56, 15, ink);
        box(
          251,
          y + 6,
          101,
          56,
          15,
          can ? paint(y + 6, 56, '#b5ff92', '#44dba2') : '#143650',
          can ? '#edffd2' : '#427399',
          2,
        );
        if (n === 4) text('MAX', 302, y + 35, 18, gold);
        else {
          text(n + 1, 284, y + 35, 25, can ? ink : white);
          star(319, y + 33, true, 18);
        }
      });
    }
    c.restore();
  }

  function point(e) {
    let r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) * 400) / r.width, ((e.clientY - r.top) * height) / r.height - offset];
  }
  function aim(a, b) {
    via = null;
    [a, b] = view.unproject(a, b);
    const available = tiles();
    for (let i = 0; i < pads.length; i++) {
      if (available[i].cost < 0) continue;
      let [u, v] = pads[i];
      if (hypot(a - u, b - v) < 42) {
        goal = pads[i];
        return;
      }
    }
    if (a > 461 && exitOpen(1) && b > 455 && b < 710 && buildTime <= 0) {
      goal = [1740, 592];
      return;
    }
    if (a < -88 && exitOpen(2) && b > 524 && b < 670) {
      goal = [-1390, 592];
      return;
    }
    if (abs(a - 75) < 100 && ((b < 270 && exitOpen(4)) || (b > 1080 && exitOpen(3)))) {
      goal = landing[b < 270 ? 4 : 3];
      return;
    }
    if (a < -110 && b <= 524) {
      goal = [max(-1090, min(-135, a)), max(108, min(exitOpen(2) ? 484 : 510, b))];
      return;
    }
    if (a < 145 && b < 268) {
      goal = spots[0];
      return;
    }
    if (a >= 145 && b < 294) {
      goal = spots[2];
      return;
    }
    if (abs(a - 150) < 57 && b > 449 && b < 543) {
      goal = [x < 150 ? 96 : 204, p.bag ? 576 : 413];
      return;
    }
    let snap = spots.find(([u, v], i) => i > 0 && hypot(a - u, b - v) < 46);
    if (snap === spots[1] || snap === spots[3]) snap = [x < 150 ? 96 : 204, snap[1]];
    if (snap === spots[4]) snap = [-4, 472];
    goal = snap || [max(-82, min(454, a)), max(284, min(1072, b))];
  }
  on(canvas, 'pointerdown', (e) => {
    if (!started) return;
    sound();
    let [a, b] = point(e);
    if (!edit && bookTap(a, b)) return;
    if (edit) {
      cfg.coat = colors[floor(a / 80)];
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    held = true;
    drag = [a, b];
  });
  on(canvas, 'pointermove', (e) => {
    if (held && drag) {
      const [a, b] = point(e),
        dx = a - drag[0],
        dy = b - drag[1],
        d = hypot(dx, dy);
      if (d > 8 || stick) {
        goal = null;
        via = null;
        stick = d > 5 ? [dx / d, dy / d] : [0, 0];
        if (d > 46) drag = [a - (dx * 46) / d, b - (dy * 46) / d];
      }
    }
  });
  for (let ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(canvas, ev, (e) => {
      if (held && ev === 'pointerup' && !stick) aim(...point(e));
      held = false;
      stick = null;
      drag = null;
    });
  on(window, 'keydown', (e) => {
    if (edit || !started) return;
    let k = e.key.toLowerCase();
    if (k === 'escape' || k === 'm') {
      showPage(page >= 0 ? -1 : 0);
      return;
    }
    if (page >= 0) return;
    keys[k] = true;
    sound();
  });
  on(window, 'keyup', (e) => (keys[e.key.toLowerCase()] = false));
  on(window, 'blur', () => {
    held = false;
    keys = {};
    stick = null;
    drag = null;
    save();
  });
  on(document, 'visibilitychange', () => {
    last = 0;
    if (document.hidden) {
      audio?.suspend();
      save();
    } else audio?.resume();
  });
  on(window, 'pagehide', save);
  function crest(kind, x, y, k = 1) {
    at(x, y, k, () => {
      if (kind === 0) {
        if (p.id === 3) {
          line([0, -16, 11, -16, 4, -3, 14, -3, -7, 17, -2, 4, -12, 4], ink, 2, gold);
        } else {
          fish(1, 1, 0.8, t, p.id, p.id === 2 || p.id === 4 ? '#ffb22e' : ports[p.id][5]);
          if (p.id === 1 || p.id === 4) {
            line([-17, -11, -13, 11, 0, 15, 13, 11, 17, -11], ink, 2);
            line([-14, 7, 14, 7], '#9c6039', 3);
          }
          if (p.id === 2 || p.id === 4) text('★', 9, -10, 14, gold, 2);
        }
      } else if (kind === 1) {
        oval(0, 7, 17, 5, '#bee9f5', ink, 2);
        oval(0, 4, 18, 5, white, ink, 2);
        oval(0, -1, 13, 7, '#ff9941', ink, 2);
        for (let i = -1; i <= 1; i++) line([i * 6 - 1, -4, i * 6 + 2, 1], '#9e4c28', 2);
        for (let i of [-5, 5]) line([i, -10, i - 2, -13, i, -16], '#ee6740', 2);
      } else {
        box(-10, -10, 17, 13, 2, white, ink, 2);
        box(-12, -13, 21, 5, 2, '#ff624d', ink, 1.6);
        box(-6, -7, 8, 5, 1, '#30b8da');
        line([-18, 0, 18, 0, 10, 11, -12, 11], ink, 2, '#e55737');
        line([-14, 5, 14, 5], white, 2);
        line([-17, 13, -8, 11, 0, 14, 9, 11, 17, 13], '#23b8de', 3);
      }
    });
  }
  function world(dt) {
    c.clearRect(0, -100, 400, 960);
    view.draw({
      region: s.region,
      skin: edit ? 0 : s.skin,
      flights: particles.filter((f) => f.kind === 'raw' || f.kind === 'hot'),
      schools,
      opening,
      islands,
      gates,
      colorsByPort,
      finder: s.docks[2]?.recipe || p.id === 4 || p.id === 2,
      crane: s.docks[1]?.recipe,
      rank: s.rank,
      net: { dir: netDir, radius: netRadius(s) },
      docks: s.docks,
      ports,
      span,
      built,
      buildTime,
      bills,
      stars: s.docks[4]?.lights === 3 ? 3 : s.stars,
      t,
      dt,
      p,
      x,
      y,
      walk,
      heading,
      cast,
      queue,
      heat,
      goal,
      coat: edit || !s.skin ? cfg.coat : skins[s.skin][1],
      guide: guide(),
      port: ports[p.id],
      spots,
      tiles: tiles(),
      progress,
      standing,
    });
    if (page >= 0) return;
    const d = direction(),
      [tx, ty] = d.pos;
    let [u0, v0] = view.project(x, 6, y),
      [u1, v1] = view.project(tx, 8, ty),
      ang = Math.atan2(v1 - v0, u1 - u0),
      len = hypot(v1 - v0, u1 - u0);
    if (len > 68 && !(x < -109 && y <= 520 && guide() === 0)) {
      const range = min(87, len - 24),
        pulse = sin(t * 4);
      const effective = range + pulse * 3;
      for (let j = 0; j < 3; j++) {
        const d = (0.37 + j * 0.17) * range;
        oval(
          u0 + cos(ang) * d,
          v0 + sin(ang) * d,
          2 + j * 0.55,
          2 + j * 0.55,
          '#fff5b4',
          '#93593888',
          1.5,
        );
      }
      guideArrow(u0 + effective * cos(ang), v0 + effective * sin(ang), ang, min(1, range / 68));
      if (!d.priceTag && len > 139 && u1 > 23 && u1 < 377 && v1 > 133 - offset && v1 < 650 + offset) {
        oval(u1, v1, 22 + 3 * pulse, 11 + 1.5 * pulse, null, '#153f6077', 5);
        oval(u1, v1, 22 + 3 * pulse, 11 + 1.5 * pulse, null, '#fff7b5', 2.4);
      }
    }
    tiles().forEach((pad, i) => {
      if (pad.total <= 0) return;
      const isHere = i === standing && !walk;
      const [u, v] = view.project(pad.u, 0, pad.v);

      const to = gateID(i),
        w = pad.cost > 9999 ? 88 : pad.cost > 999 ? 78 : 68;
      if (u < w / 2 + 2 || u > 398 - w / 2 || v < 158 - offset || v > 652 + offset) {
        if (to > 0 && p.id === 0 && destinations().length > 1 && !travelPrompt && !p.bag && !p.plates) {
          const dx = u - u0,
            dy = v - v0,
            m = max(
              0.01,
              min(
                (dx > 0 ? 362 - u0 : u0 - 38) / max(1, abs(dx)),
                (dy > 0 ? 625 + offset - v0 : v0 - 155 + offset) / max(1, abs(dy)),
              ),
            );
          const xx = u0 + dx * m,
            yy = v0 + dy * m;
          at(xx, yy, 1, () => {
            box(-34, -17, 68, 34, 12, ink, colorsByPort[to], 2.5);
            fish(-14, 0, 0.7, t, to, ports[to][5]);
            text(cash(pad.cost), 12, 0, 12, white);
          });
        }
        return;
      }
      at(u, v + 37, 1, () => {
        box(-w / 2, -13, w, 27, 9, '#0e203e', pad.ready ? '#7cffe1' : '#aec6d6', 2);
        coin(-w / 2 + 12, 0, 0.78);
        text(cash(pad.cost), 9, 0, 16, white, 2);
        if (pad.paid) box(-w / 2 + 4, 10, ((w - 8) * pad.paid) / pad.total, 4, 2, '#68ffbc');
      });
      if (!isHere && hypot(x - pad.u, y - pad.v) < 145) {
        const title = to > 0 ? ['', 'Crane', 'Tracker', 'Express', 'Charter'][to] : badge[i];
        text(title, u, v - 67 + sin(t * 3) * 3, 14, to > 0 ? colorsByPort[to] : white, 4);
      }
    });
    if (p.freight) {
      let [u, v] = view.project(187, 79, 1075);
      text(p.cases + '/' + quota(p), u, v, 15, white, 4);
    }
    if (p.bag + p.plates) {
      let [u, v] = view.project(x, max(106, 45 + min(21, p.bag + p.plates) * 7), y);
      let load = p.bag + p.plates;
      text(load + '/' + capacity(s), u, v, 15, white, 4);
      box(u - 26, v + 10, 52, 7, 4, ink);
      box(u - 24, v + 12, (48 * load) / capacity(s), 3, 2, load >= capacity(s) ? '#ff6746' : '#50ebbf');
    }
    if (!p.kitchen) return;
    let [u, v] = view.project(290, 102, 192);
    box(u - 18, v - 15, 37, 29, 9, white, ink, 1.5);
    if (queue > 0.4) line([u - 10, v, u - 3, v + 6, u + 10, v - 7], '#18aa69', 4);
    else food(u, v, 1, true);
  }
  function effects(dt) {
    for (let f of particles) {
      f.a += dt;
      let q = min(1, f.a / f.life),
        u = f.x + (f.X - f.x) * q,
        v = f.y + (f.Y - f.y) * q - sin(q * Math.PI) * 42;
      if (f.kind === 'cash') {
        const [cx, cy] = view.project(
          f.x + (f.X - f.x) * q,
          48 * (1 - q) + 9 + 87 * sin(q * Math.PI),
          f.y + (f.Y - f.y) * q,
        );
        at(
          cx + f.side * 31 * sin(Math.PI * q),
          cy,
          0.92 + sin(q * Math.PI) * 0.25,
          () => {
            box(-15, -7, 31, 18, 3, '#10814d', '#082e35', 2);
            box(-15, -10, 31, 17, 3, '#84fa68', '#0f643b', 1.8);
            box(-11, -7, 23, 11, 2, '#21ba66');
            oval(0, -2, 5, 5, '#a8ff77');
            box(-2.5, -10, 5, 20, 1, '#ffec9d');
          },
          f.side * (q * 3.14 - 0.65),
        );
      }

      if (f.kind === 'coin') box(u - 11, v - 6, 22, 12, 2, '#6aec43', '#145c34', 2);
      if (f.kind === 'spark') oval(u, v, 3 * (1 - q), 4 * (1 - q), f.value);
      if (f.sale) {
        const [tx, ty] = view.project(277, 85, 269);
        text(f.value, tx, ty - 15 * q, 19, gold, 4);
      } else if (f.kind === 'text') text(f.value, u, v, 21, gold, 4);
    }
    particles = particles.filter((f) => f.a < f.life);
    for (let i = 0; i < (s.region === 1 ? 0 : cfg.snow); i++)
      oval(
        (i * 73 + 50 + sin(i + t) * 16) % 400,
        ((i * 197 + t * (23 + (i % 28))) % 940) - 90,
        1 + (i % 3) * 0.45,
        1 + (i % 3) * 0.45,
        s.region === 2 ? '#ffde72cc' : '#ffffffaa',
      );
  }
  function eventRibbon(x, y, type, left, duration) {
    const rush = type === 1,
      dailyCard = type === 2;
    const a = rush ? '#ffcd59' : dailyCard ? '#92ffcf' : '#70f6fc',
      b = rush ? '#dd4938' : dailyCard ? '#1e9972' : '#3971d6';
    const fill = min(1, left / duration),
      pulse = 1 + 0.06 * sin(t * 5);
    box(x + 13, y - 16, 148, 40, 16, '#07193293');
    box(x + 13, y - 19, 148, 39, 16, paint(y - 19, 39, b, ink), ink, 2.4);
    box(x + 22, y - 16, 128, 2, 1, '#ffffff50');
    text(rush ? '2× Coins' : dailyCard ? 'Daily' : '2× Catch', x + 70, y - 4, 14, white, 2);
    text(
      dailyCard ? left + '/' + duration : Math.ceil(left) + 's',
      x + 132,
      y - 4,
      dailyCard ? 11 : 14,
      a,
      2,
    );
    box(x + 32, y + 7, 117, 6, 3, ink);
    box(x + 33, y + 8, 115 * fill, 4, 2, a);
    gem(x + 9, y, 22, a, b);
    if (rush) coin(x + 9, y, 1.35 * pulse);
    else if (dailyCard) crest([0, 1, 1][daily(s)[0]], x + 9, y, 0.74);
    else fish(x + 9, y, 0.88 * pulse, t, 0, '#ffb92b');
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.7 + i / 3) % 1;
      text(
        '✦',
        x + 9 + cos(i * 2 + q) * 24,
        y + sin(i * 2 + q) * 23,
        12 * sin(Math.PI * q) + 1,
        '#fff6b3',
      );
    }
  }
  function guideArrow(u, v, angle, k) {
    at(
      u,
      v,
      k,
      () => {
        const shape = [-16, -11, 15, 0, -16, 11, -10, 0];
        c.shadowColor = '#063157a8';
        c.shadowBlur = 6;
        c.shadowOffsetY = 3;
        line(shape, ink, 5, '#ffad21');
        c.shadowBlur = 0;
        c.shadowOffsetY = 0;
        line(shape, '#fffdde', 2, '#ffb323');
        line([-13, -9, 12, 0, -8, 0], null, 0, '#fff37c');
      },
      angle,
    );
  }
  function hud() {
    const Y = 36 - offset,
      B = 712 + offset;

    const wash = (y, h, a, b) => {
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      return g;
    };
    // An enamel nameplate, level medallion and wallet.
    const inset = '#123254',
      rim = '#0b233e',
      paper = '#fff5cd';
    box(20, Y - 16, 218, 43, 17, '#10234465');
    box(20, Y - 20, 218, 43, 17, wash(Y - 20, 43, '#275e85', '#173758'), rim, 3);
    box(47, Y - 16, 184, 1.5, 1, '#ffffff50');
    text(labels[s.region][p.id], 65, Y - 4, 15, white, 2, 'left');
    box(65, Y + 8, 92, 7, 4, rim);
    if (s.xp) box(66, Y + 9, (90 * s.xp) / xpCap(s), 5, 3, '#40eac7');
    for (let i = 0; i < 3; i++) star(174 + 24 * i, Y + 1, p.lights > i);
    at(36, Y, 1 + feedback * 0.08, () => {
      oval(0, 3, 26, 26, rim);
      oval(0, 0, 26, 26, wash(Y - 36, 50, '#fff291', '#ff9d20'), rim, 2.6);
      oval(0, 0, 21, 21, '#166a98', '#fff3bc', 2);
      oval(0, -2, 19, 17, '#238ac0');
      text(s.rank, 0, 1, 23, white, 3);
    });
    box(272, Y - 14, 114, 37, 18, '#061d3877');
    box(272, Y - 17, 114, 37, 18, wash(Y - 16, 36, '#267287', '#10435c'), rim, 3);
    box(299, Y - 13, 74, 2, 1, '#ffffff50');
    coin(277, Y, 1.55);
    text(cash(s.coins), 335, Y + 2, 20, paper, 3);
    // Show one unfinished goal and bank its star in the header.
    const tasks = targets(p);
    const task = guide();
    let order = task === 5 ? [2, 0, 1] : task === 2 || task === 3 || p.id === 3 ? [1, 0, 2] : [0, 1, 2];
    let i = order.find((k) => tasks[k][1] < tasks[k][2] && (k !== 2 || p.freight));
    if (i !== undefined && p.kitchen) {
      const [, value, need] = tasks[i],
        row = Y + 54;
      const label =
        i === 0 ? ['Catch', 'Full nets', 'Rare', 'Rush', 'Rare haul'][p.id] : i === 1 ? 'Serve' : 'Ship';
      box(12, row - 19, 180, 43, 17, '#08274255');
      box(12, row - 22, 180, 42, 16, '#12324bf2', rim, 2);
      oval(34, row - 1, 18, 18, '#fff0bb', gold, 2);
      crest(i, 34, row - 1, 0.8);
      text(label, 87, row - 6, 13, white);
      text(value + '/' + need, 151, row - 6, 15, gold);
      box(59, row + 6, 120, 6, 3, '#051731');
      if (value) box(59, row + 6, 120 * min(1, value / need), 6, 3, '#42f2c0');
    }
    if (starFlight > 0) {
      const f = 1 - starFlight,
        tx = 174 + 24 * (p.lights - 1);
      at(99 + (tx - 99) * f, Y + 53 * (1 - f) - 20 * sin(f * Math.PI), 1 + 1.6 * sin(f * Math.PI), () =>
        star(0, 0, true),
      );
    }
    let caption = '';
    if (notice > 0) caption = msg;
    else if (!s.total && !p.bag && !p.plates && clock < 4) caption = 'Drag to move';
    else if (!p.kitchen) caption = p.bag ? 'Open grill' : 'Catch';
    else if (s.total < 3 && !direction().priceTag)
      caption = ['Catch', 'Drop', 'Serve', 'Collect', 'Collect', 'Ship'][guide()];
    else if (guide() === 5 && p.depart > 0) caption = Math.ceil(p.depart) + 's';
    else if (p.id === 3 && !p.legacyBeacon && p.rushMeals < 16 && !s.boost)
      caption = '⚡  ' + s.chain + (s.region === 1 ? '/12' : '/18');
    else if (p.id === 4 && p.trophy) caption = '★  →  Shore';
    if (stick && drag) {
      oval(drag[0], drag[1], 34, 34, '#10305d66', '#ffffff80');
      oval(drag[0] + 22 * stick[0], drag[1] + 22 * stick[1], 16, 16, '#ffffffaa');
    }
    if (caption) {
      c.font = '900 16px "Trebuchet MS",Arial,sans-serif';
      const w = min(305, c.measureText(caption).width + 32);
      const center = restored(s.docks[0]) ? 151 : 200;
      box(
        center - w / 2,
        B - 17,
        w,
        34,
        17,
        notice > 0 ? '#ffe481' : '#132d4ae8',
        notice > 0 ? '#733d21' : '#a9ecf4',
        2,
      );
      text(caption, center, B, 15, notice > 0 ? ink : white);
    }
    if (festival)
      eventRibbon(24, Y + 107, 0, festival, s.region === 2 ? 20 : s.docks[1].lights === 3 ? 25 : 17);
    if (s.boost) eventRibbon(24, Y + (festival ? 160 : 107), 1, s.boost, s.region === 1 ? 20 : 15);
    if (!festival && !s.boost && !s.claimed && clock % 36 > 30)
      eventRibbon(24, Y + 107, 2, s.count, daily(s)[2]);
    if (restored(s.docks[0])) {
      const a = 341,
        b = B - 18,
        choices = destinations();
      const pins = [
        [0, 0],
        [27, 24],
        [-27, -24],
        [-31, 20],
        [31, -20],
      ];
      oval(a, b, 52, 52, '#0d2843e2', '#f9e4a5', 2);
      for (let j = 1; j < 5; j++) {
        const [u, v] = pins[j];
        line([a, b, a + u, b + v], open(j) ? colorsByPort[j] : '#577490', 4);
      }
      for (let j = 0; j < 5; j++) {
        const u = a + pins[j][0],
          v = b + pins[j][1],
          q = choices.includes(j);
        if (j === p.id) oval(u, v, 14, 14, null, gold, 2.5);
        oval(
          u,
          v,
          q ? 11 + sin(t * 5) : 10,
          q ? 11 + sin(t * 5) : 10,
          open(j) || q ? colorsByPort[j] : '#36506f',
          ink,
          2,
        );
        text(
          restored(s.docks[j]) ? '★' : open(j) ? '•' : q ? '+' : '×',
          u,
          v + 1,
          15,
          open(j) || q ? ink : '#94acc8',
        );
      }
    }
  }
  function packCost() {
    return [45, 220, 900, 3200, 8500][s.pack];
  }
  function loop(now) {
    let dt = last ? min(0.065, (now - last) / 1000) : 0;
    last = now;
    t += dt;
    notice -= dt;

    if (!started) {
      frame = requestAnimationFrame(loop);
      return;
    }
    if (!edit && !document.hidden && page < 0) update(dt);
    if (snapCamera) {
      dt = 0;
      snapCamera = false;
    }
    if (page === 1 && !portraits) portraits = view.wardrobe(skins);
    world(dt);
    if (page < 0) effects(dt);
    if (page < 0) hud();
    if (!edit && page < 0) compass();
    if (incomeFlash > 0 && page < 0 && !(festival && s.boost)) {
      const h = 140 - offset;
      box(223, h - 13, 99, 26, 13, '#0e395ce8', '#8bf9c3', 1.6);
      crest(2, 241, h, 0.57);
      text(incomeLabel, 285, h, 14, '#9bffd5', 2);
    }
    if (page >= 0) book();
    if (edit) text('Tap to change parka', 200, 575 + offset, 16, white, 3);
    if (fade > 0 && page < 0) {
      fade = max(0, fade - dt);
      box(0, -100, 400, 960, 0, 'rgba(230,250,255,' + fade * 1.6 + ')');
    }

    frame = requestAnimationFrame(loop);
  }
  world(0);
  if (!edit) {
    await Promise.race([coverReady, new Promise((resolve) => setTimeout(resolve, 3000))]);
    if (events.signal.aborted) return;
    meter.style.width = '100%';
    await new Promise((resolve) => setTimeout(resolve, 360));
    if (events.signal.aborted) return;
    track.hidden = true;
    play.hidden = false;
  }
  frame = requestAnimationFrame(loop);
}
window.run = run;
