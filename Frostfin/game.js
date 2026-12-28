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
  function beep(hz) {
    if (!s.mute) audio?.cue(hz);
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
    beep(400, 0.2, 860);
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
  for (const d of s.docks) d.netBought ??= s.pack > d.id;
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
      beep(540, 0.36, 1650);
    }
  }
  function caught(f, n, discovery) {
    bills = 0;
    cast = 0.24;
    record(s, 0, n);
    xp(n);
    burst(f.x, f.z, 6, f.gold ? gold : '#b8f4ff');
    fx('text', f.x, f.z, f.x, f.z - 22, '+' + n, 0.5);
    if (f.kind === 2 && p.id === 4) toast('Rare!');
    else if (discovery) toast(species[p.id][f.kind].name);
    if (f.kind === 2 || f.gold) {
      const tip = ports[p.id][3] * (f.gold ? 4 : s.docks[2]?.lights === 3 ? 16 : 8);
      s.coins += tip;
      fx('text', x, y, x + 12, y - 50, '+' + cash(tip), 0.8);
    }
    if (ping <= 0) {
      beep(396 + 17 * p.bag, 0.12, 1080);
      ping = 0.09;
    }
  }
  function milestone() {
    const lights = countLights(p);
    if (lights > p.lights) {
      const gift = ports[p.id][3] * 12 * (lights - p.lights) + (p.id === 0 && lights === 3 ? 380 : 0);
      const netGift = p.id > 0 && !p.netBought && !p.paid?.[3] && s.pack < 5;
      if (netGift) {
        p.netBought = true;
        s.pack++;
      }
      p.lights = lights;
      s.coins += gift;
      feedback = 1;
      xp(12);
      burst(x, y, 34);
      beep(520, 0.45, 1860, 'triangle');
      toast(
        lights < 3
          ? netGift
            ? '★   Net +4'
            : '★  +' + cash(gift)
          : [
              'Swift boots unlocked',
              'Golden shoals last longer',
              'Double rare tips',
              'Express grills unlocked',
              'All five beacons lit!  ★  Crown',
            ][p.id],
      );
      save();
    }
  }
  meter.style.width = '76%';
  const span = 1400;

  function fx(kind, x, y, X = x, Y = y, value = '', life = 0.45) {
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
    fx('text', 289, 234, 303, 185, '+' + cash(v), 0.7);
    beep(740, 0.115, 1460);
    dirty = true;
  }
  function effect(type, v) {
    if (type === 'fish') fx('raw', -135, 434, -55, 472, '', 0.36);
    if (type === 'feed') fx('raw', -55, 472, 150, 576, '', 0.64);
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
    next.lv = [1, 1, 1];
    next.freight = true;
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
    toast(ports[p.id][0]);
  }
  let bills = 0,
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
    if (p.id ? p.tally > 0 || p.hand > 0 || p.lights > 0 : p.served >= 3) {
      if ((!p.id || p.paid?.[3]) && !p.netBought && s.pack < 5) i = 3;
      else if (!crew) i = 0;
      else if (!fire) i = 1;
      else if (!p.freight) i = 5;
      else if (!belt) i = 2;
      else if (!p.recipe) i = 6;
      else if (!choices.length && restored(p))
        i = [0, 1, 2].filter((j) => p.lv[j] < 3).sort((a, b) => p.lv[a] - p.lv[b])[0] ?? -1;
    }
    return pads.map(([u, v], j) => {
      const cost = choices.includes(gateID(j))
        ? fare(gateID(j))
        : i !== j
          ? -1
          : i < 3
            ? price(p, i)
            : i === 3
              ? packCost()
              : ports[p.id][3] * (i === 5 ? 12 + 6 * p.id : 22 + 12 * p.id);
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
          beep(390);
          xp(8);
          feedback = 1;
          burst(x, y, 28);
          toast(
            gateID(n) > 0
              ? badge[n]
              : n === 6
                ? [
                    'Meals worth 50% more',
                    'Crane unloads at shore',
                    'Rare fish marked',
                    'Serve twice as fast',
                    'Double freight pay',
                  ][p.id]
                : badge[n] + ' ✓',
          );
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
        (p.shipped < targets(p)[2][2] || (p.recipe && !restored(p))) &&
        (p.hand || 0) >= targets(p)[1][2]
      )
        return 5;
      return 2;
    }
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
      if (p.id !== 3 && v < q && p.raw < 48 && p.id > 0) i = 0;
      if (p.recipe && p.id === 3 && !p.legacyBeacon && p.rushMeals < 16 && p.done) i = 3;
    }
    if (i === 1 && s.docks[1]?.recipe && x < -109) return { pos: [-63, 425], name: 'Return to shore' };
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
  function update(dt) {
    audio?.mix(x, y, p.raw || heat > 0, festival || s.boost);
    record(s, -1);
    ping -= dt;
    chapterTime += dt;
    feedback = max(0, feedback - dt);
    clock += dt;
    const was = festival;
    festival = clock % 95 >= (s.docks[1]?.lights === 3 ? 70 : 78) ? 95 - (clock % 95) : 0;
    if (festival && !was) {
      toast('Golden shoal  •  Double catch');
      beep(510, 0.3, 1470);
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
        dt * (254 + (s.docks[0].lights === 3 ? 24 : 0) + s.pack * 12 + min(42, s.rank * 2)),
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
          exitOpen(2) && bridge ? -536 : y <= 520 ? -690 : -82,
          min(exitOpen(1) && bridge ? 904 : 454, nextX),
        );
        y =
          x > 454 || (x < -82 && bridge)
            ? max(545, min(637, nextY))
            : x < -82
              ? max(105, min(520, nextY))
              : max(284, min(1072, nextY));
        if (x > 886) crossBridge(route(1));
        if (x < -514 && bridge) crossBridge(route(2));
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
    if (s.docks[1]?.recipe && x >= -109 && y <= 530 && p.bag && p.raw < 48) {
      const amount = min(p.bag, 48 - p.raw);
      for (let j = 0; j < min(7, amount); j++) fx('raw', x, y, 150, 576, '', 0.28 + j * 0.06);
      if (p.trophy) {
        p.trophy = false;
        p.rareHaul++;
      }
      p.raw += amount;
      p.bag -= amount;
      beep(345);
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
          q === p
            ? effect
            : () => {
                dirty = true;
              },
        );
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
        beep(340, 0.17, 740);
        if (p.cases === quota(p)) {
          let reward = quota(p) * ports[p.id][3] * (p.recipe ? 5 : 3) * (s.docks[4]?.recipe ? 2 : 1);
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
        beep(345, 0.13, 720);
        for (let j = 0; j < min(n, 6); j++) fx('raw', -55, 472, x, y, '', 0.2 + j * 0.04);
      } else if (near === 1) {
        if (p.bag) {
          if (p.trophy) {
            p.trophy = false;
            p.rareHaul++;
          }
          p.bag--;
          p.raw++;
          if (p.bag % 3 === 0) beep(345);
          fx('raw', x - 17, y - 35, 150, 576);
          cd = 0.085;
          dirty = true;
        }
      } else if (near === 3) {
        if (p.done && room > 0 && !p.bag) {
          p.done--;
          p.plates++;
          if (p.plates % 3 === 1) beep(340);
          fx('hot', 150, 413, x - 14, y - 36);
          cd = 0.09;
          dirty = true;
        }
      } else if (near === 2 && p.plates) {
        p.plates--;
        fx('hot', x - 14, y - 36, 284, 239);
        bills = min(18, bills + 2);
        if (s.boost > 0) p.rushMeals++;
        earn(sale(s, p, true));
        xp(2);
        cd = s.docks[3]?.recipe ? 0.095 : 0.19;
        if (p.hand === 120) {
          s.coins += ports[p.id][3] * 60;
          burst(275, 245, 30);
          toast('Gold flag! +' + cash(ports[p.id][3] * 60) + ' coins');
          save();
        } else if (s.chain === 0) {
          burst(275, 245, 30);
          toast('Gold rush! Double pay for 15s');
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
      goal = [1340, 592];
      return;
    }
    if (a < -88 && exitOpen(2) && b > 524 && b < 670) {
      goal = [-990, 592];
      return;
    }
    if (abs(a - 75) < 100 && ((b < 270 && exitOpen(4)) || (b > 1080 && exitOpen(3)))) {
      goal = landing[b < 270 ? 4 : 3];
      return;
    }
    if (a < -110 && b <= 524) {
      goal = [max(-690, min(-135, a)), max(108, min(510, b))];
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
      schools,
      islands,
      gates,
      colorsByPort,
      finder: s.docks[2]?.recipe || p.id === 4,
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
      coat: cfg.coat,
      guide: guide(),
      port: ports[p.id],
      spots,
      tiles: tiles(),
      progress,
      standing,
    });
    const d = direction(),
      [tx, ty] = d.pos;
    let [u0, v0] = view.project(x, 6, y),
      [u1, v1] = view.project(tx, 8, ty),
      ang = Math.atan2(v1 - v0, u1 - u0),
      len = hypot(v1 - v0, u1 - u0);
    if (len > 55) {
      c.save();
      for (let j = 0; j < 4; j++) {
        let stepDist = 42 + j * 18 + ((t * 52) % 18);
        if (stepDist > len - 11) break;
        c.globalAlpha = 0.6 + j * 0.11;
        at(
          u0 + stepDist * cos(ang),
          v0 + stepDist * sin(ang),
          0.8,
          () => line([-6, -9, 4, 0, -6, 9, 0, 9, 10, 0, 0, -9], '#bd761c', 1, '#ffec50'),
          ang,
        );
      }
      c.restore();
      const m = min(
        1,
        (u1 > u0 ? 380 - u0 : u0 - 20) / max(0.01, abs(u1 - u0)),
        (v1 > v0 ? 661 + offset - v0 : v0 - 120 + offset) / max(0.01, abs(v1 - v0)),
      );
      if (
        (m < 1 || chapterTime < 8 || d.priceTag) &&
        !(m < 1 && d.pad && gateID(d.pad) > 0 && destinations().length > 1)
      ) {
        const u = u0 + (u1 - u0) * m,
          v = v0 + (v1 - v0) * m;
        if (m < 1 && d.priceTag)
          text(d.name, max(64, min(336, u)), max(154 - offset, min(609 + offset, v - 24)), 14, white, 4);
        at(
          u,
          v - (m < 1 ? 0 : (d.priceTag ? 92 : 42) + 5 * sin(t * 5)),
          1,
          () => line([-11, -6, -5, -6, -5, -16, 5, -16, 5, -6, 11, -6, 0, 7], ink, 2.4, gold),
          m < 1 ? ang - Math.PI / 2 : 0,
        );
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
      if (!isHere) {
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
      if (f.kind === 'raw' || f.kind === 'hot') food(u, v, 1.1, f.kind === 'hot', ports[p.id][5]);
      if (f.kind === 'coin') box(u - 11, v - 6, 22, 12, 2, '#6aec43', '#145c34', 2);
      if (f.kind === 'spark') oval(u, v, 3 * (1 - q), 4 * (1 - q), f.value);
      if (f.kind === 'text') text(f.value, u, v, 21, gold, 4);
    }
    particles = particles.filter((f) => f.a < f.life);
    for (let i = 0; i < cfg.snow; i++)
      oval(
        (i * 73 + 50 + sin(i + t) * 16) % 400,
        ((i * 197 + t * (23 + (i % 28))) % 940) - 90,
        1 + (i % 3) * 0.45,
        1 + (i % 3) * 0.45,
        '#ffffffaa',
      );
  }
  function hud() {
    const Y = 36 - offset,
      B = 712 + offset;
    function star(x, y, filled) {
      let a = [];
      for (let i = 0; i < 10; i++) {
        let size = i % 2 ? 5 : 10,
          theta = (i * Math.PI) / 5;
        a.push(x + sin(theta) * size, y - cos(theta) * size);
      }
      line(a, filled ? '#f99e22' : '#677d98', 1.8, filled ? gold : '#314763');
    }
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
    text(ports[p.id][0], 65, Y - 4, 15, white, 2, 'left');
    box(65, Y + 8, 92, 7, 4, rim);
    if (s.xp) box(66, Y + 9, (90 * s.xp) / xpCap(s), 5, 3, '#40eac7');
    for (let i = 0; i < 3; i++) star(177 + 21 * i, Y + 1, p.lights > i);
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
    const tasks = targets(p),
      current = tasks.findIndex(([, v, q]) => v < q);
    const row = Y + 56;
    // Persistent quest strip, with a bright edge on the current objective.
    for (let i = 0; i < 3; i++) {
      const left = 11 + i * 128,
        [, value, need] = tasks[i],
        done = value >= need,
        focus = i === current;
      const bar = done ? '#5ef4ba' : focus ? '#ffba31' : '#7acbec';
      box(left, row - 19, 121, 47, 14, '#071a3860');
      box(left, row - 23, 121, 47, 14, done ? '#117568' : focus ? '#fff5cf' : '#18395bed', rim, 2.4);
      if (focus) box(left + 2, row - 21, 117, 43, 12, null, '#ffb536', 2.4);
      oval(left + 23, row - 2, 17, 17, done ? '#83f8bd' : '#d7f5ff', rim, 1.6);
      crest(i, left + 23, row - 2, 0.82);
      if (done) text('✓', left + 78, row - 3, 24, white, 2);
      else
        text(
          min(value, need) + '/' + need,
          left + 79,
          row - 4,
          need >= 100 ? 15 : 18,
          focus ? ink : white,
        );
      box(left + 13, row + 12, 95, 6, 3, rim);
      if (value) box(left + 14, row + 13, 93 * min(value / need, 1), 4, 2, bar);
    }
    const d = direction(),
      here = tiles()[standing];
    let caption = '';
    if (notice > 0) caption = msg;
    else if (!s.total && !p.bag && !p.plates && clock < 4) caption = 'Drag to move';
    else if (here?.paid && !walk) caption = here.paid + ' / ' + here.total;
    else if (d.dir) caption = ports[route(d.dir)][0];
    else if (d.priceTag) caption = gateID(d.pad) > 0 ? ports[gateID(d.pad)][0] : '';
    else if (s.total < 10) caption = ['Catch', 'Drop', 'Serve', 'Collect', 'Collect', 'Ship'][guide()];
    else if (guide() === 5 && p.depart > 0) caption = Math.ceil(p.depart) + 's';
    else if (guide() === 5 && p.shipped === 0) caption = 'Ship';
    else if (p.id === 3 && !p.legacyBeacon && p.rushMeals < 16 && !s.boost)
      caption = '⚡  ' + s.chain + '/18';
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
    if (festival || s.boost) {
      box(144, Y + 88, 112, 25, 11, ink);
      text(
        (s.boost ? '$' : '★') + ' ×2   ' + Math.ceil(s.boost || festival) + 's',
        200,
        Y + 101,
        14,
        gold,
      );
    } else if (!s.claimed && clock % 36 > 30) {
      const [kind, , q] = daily(s);
      box(142, Y + 88, 116, 27, 11, ink);
      crest([0, 1, 1][kind], 160, Y + 101, 0.58);
      text('☀ ' + s.count + '/' + q, 213, Y + 101, 14, white);
    }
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
    if (!edit && !document.hidden) update(dt);
    world(dt);
    effects(dt);
    hud();
    if (edit) text('Tap to change parka', 200, 575 + offset, 16, white, 3);
    if (fade > 0) {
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
