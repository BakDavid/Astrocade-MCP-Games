// Skyloaf: mow wheat on floating islands, catch what the wind carries off, bake it, feed the sky travellers and fly on to new islands.
// This file is the boot, input, main loop and event wiring. Rules are in src/sim.js, drawing in src/view.js.
import { BAYS, fmt } from './src/data.js';
import { KITCHENS, BOUNDS } from './src/layout.js';
import * as P from './src/save.js';
import { Sim } from './src/sim.js';
import { View, toGround, cropShot } from './src/view.js';
import * as UI from './src/ui.js';
import { fx, initAudio, unlock, song, setSizzle, setWind } from './src/audio.js';

let stop = null;
async function run(mode) {
  if (stop) stop();
  const edit = mode === 'edit', G = window.gameConfig, ac = new AbortController(), on = (el, n, f) => el.addEventListener(n, e => { if (!ac.signal.aborted) f(e); }), $ = id => document.getElementById(id), app = $('app'), cv = $('cv'), fade = $('fade'), hap = e => { if (lib.haptics) lib.haptics.play(e); };
  let view = null, frame = 0; stop = () => { ac.abort(); cancelAnimationFrame(frame); if (view) view.dispose(); };
  const coats = ['#3fa7d6', '#e8605a', '#7fbf5a', '#ffb41f', '#8a6bd8', '#fff7ea'];
  lib.showGameParameters({ name: 'Skyloaf', params: { 'Baker shirt': { key: 'coat', type: 'color', onChange: v => { G.coat = v; if (view) { view.coat = v; view.hero(); } } }, 'Crop amount': { key: 'cropDensity', type: 'slider', min: .6, max: 1.2, step: .1 }, 'Walking speed': { key: 'walkSpeed', type: 'slider', min: .7, max: 1.5, step: .05 }, 'Cash earned': { key: 'cashScale', type: 'slider', min: .5, max: 3, step: .1 }, 'Wind lines': { key: 'windStreaks', type: 'slider', min: 0, max: 40, step: 2 } } });
  // The platform frame is 720 x 1280; scale only when shown in another size
  const fit = () => { const s = Math.min(innerWidth / 720, innerHeight / 1280); app.style.transform = Math.abs(s - 1) < .002 ? '' : `scale(${s})`; }; fit(); on(window, 'resize', fit);
  fade.className = 'off'; if (!fade.querySelector('.ic')) fade.insertAdjacentHTML('afterbegin', UI.ic('gold'));
  // Loading screen: key art, a bar that follows real work, then a Play button (its tap also unlocks sound)
  const boot = $('boot'), bar = $('prog').firstElementChild, art = $('art'), playB = $('play'), src = k => (lib.getAsset(k) || {}).url; boot.className = edit ? 'off' : ''; boot.style.display = edit ? 'none' : 'block'; playB.style.display = 'none'; $('prog').style.display = $('pct').style.display = 'block'; bar.style.width = '4%';
  const total = 7; let done = 0; const tickBar = v => { if (ac.signal.aborted) return v; done++; bar.style.width = Math.min(100, 4 + done / total * 96) + '%'; return v; }, wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]).then(tickBar), image = k => new Promise(r => { const u = src(k); if (!u) return r(); const i = new Image(); i.onload = i.onerror = r; i.src = u; }), paint = () => new Promise(r => setTimeout(r, 30));
  if (src('splash')) wait(image('splash'), 9000).then(() => { art.style.backgroundImage = `url('${src('splash')}')`; art.className = 'on'; }); else tickBar();
  await Promise.all([P.load(!edit).then(tickBar), wait(document.fonts && document.fonts.load ? document.fonts.load('40px "Lilita One"') : 0, 2500), wait(image('icons'), 5000), wait(image('gear_icons'), 5000)]); if (ac.signal.aborted) return; await paint();
  const S = P.S; initAudio(ac.signal); P.newDay(); let sim, guideOn = 0, tipT = 0, mapSoon = 0, dayT = 0, rankT = 0;

  const emit = (k, d) => {
    view.on(k, d); const p = sim.p;
    if (k === 'swing') fx.swing(); if (k === 'cut') { fx.cut(d.n); hap('tick'); if (d.big) { fx.thunk(); hap('tap'); } } if (k === 'gust') { hap('tap'); if (!S.tip && S.fish > 20 && p.swim) { S.tip = 1; UI.toast('Wind!', 'Flying wheat counts double'); } }
    if (k === 'whirl') { fx.whirl(); hap('success'); UI.float(d.x, 2.4, d.z, '+' + d.n, '#bff4ff', 1.5); } if (k === 'mark') fx.no(); if (k === 'bolt') { fx.zap(); hap(d.hurt ? 'error' : 'thud'); }
    if (k === 'catch') { fx.fish(p.net.length / P.netCap()); if (d.wind) { fx.air(); if (d.f.sp < 2) UI.float(d.f.x, d.f.y + .8, d.f.z, '×' + +P.windMult().toFixed(1), '#bff4ff', .85); } if (d.f.sp > 1) { hap('tap'); UI.float(d.f.x, 1.2, d.f.z, '+' + d.sp.units, '#ffe27a', 1.3); } else if (d.f.gold && !d.wind) UI.float(d.f.x, 1, d.f.z, '×5', '#ffe27a', .8); if (d.first) UI.newCrop(d.sp); if (d.full) { fx.full(); hap('thud'); } }
    if (k === 'field') fx.rustle(); if (k === 'land') fx.rustle(.5); if (k === 'drop' && d.x === undefined) fx.drop(); if (k === 'pick') { fx.pick(p.carry); hap('tick'); } if (k === 'give') fx.give(p.carry);
    if (k === 'cash') { const L = KITCHENS[d.s].cash; if (!d.auto) { fx.cash(); hap('tick'); cashSum += d.n; if (S.cash && cashT <= 0) { UI.float(p.x, 2.6, p.z, '+$' + fmt(cashSum)); cashSum = 0; cashT = .3; } } else if (Math.hypot(p.x - L[0], p.z - L[1]) < 9) UI.float(L[0], 1.6, L[1], '+$' + fmt(d.n), '#a9ff8a', .75); }
    if (k === 'pay') fx.pay(d.f); if (k === 'build') { fx.build(); hap('success'); UI.toast(d.name + (d.k === 'renown' ? ' ' + sim.st.ren : ''), d.k === 'tower' ? UI.pearls(10) : ''); P.save(); if (d.k === 'ship') mapSoon = 2; }
    if (k === 'served' && d.vip) { fx.vip(); UI.toast('VIP fed!', UI.pearls(1)); } if (k === 'level') { fx.level(); hap('success'); UI.toast('Level ' + d.lvl, UI.pearls(d.pearls)); P.save(); } if (k === 'star') { fx.win(); UI.toast('★'.repeat(d.n) + ' ' + sim.B.name, UI.pearls(d.pearls)); }
    if (k === 'order') { fx.level(); UI.toast('Order ready!'); } if (k === 'tide') { fx.tide(); hap('success'); UI.toast('Golden gale!'); } if (k === 'legend') { fx.legend(); hap('warning'); UI.toast(d.name, 'Stay close to make a friend'); } if (k === 'legendCaught') { fx.win(); hap('success'); P.save(); setTimeout(() => { if (!ac.signal.aborted) UI.legend(d, share); }, 900); }
  };
  let cashSum = 0, cashT = 0;
  const enter = i => { S.bay = i; sim = new Sim(i, emit); view.load(sim); song(BAYS[i].night ? 'music_night' : 'music_day'); UI.resetHud(); };
  const sail = i => { for (const k of sim.k) S.cash += k.pile; fade.className = ''; busy = true; setTimeout(() => { if (ac.signal.aborted) return; enter(i); P.touch(); P.save(); setTimeout(() => { fade.className = 'off'; busy = false; UI.toast(BAYS[i].name); }, 120); }, 480); };
  let busy = false;
  function share(sp) { const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, BAYS[sp.bay].sky[0]); g.addColorStop(1, BAYS[sp.bay].sky[1]); x.fillStyle = g; x.fillRect(0, 0, 720, 1080); x.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(360, 480); x.arc(360, 480, 900, i * .5236, i * .5236 + .26); x.fill(); } x.drawImage(cropShot(sp), 60, 180, 600, 600); x.font = '78px "Lilita One","Arial Black",sans-serif'; x.textAlign = 'center'; x.lineWidth = 16; x.lineJoin = 'round'; x.strokeStyle = '#33265a'; x.fillStyle = '#ffe27a'; x.strokeText(sp.name, 360, 140); x.fillText(sp.name, 360, 140); if (lib.share) lib.share({ image: c, title: 'I befriended ' + sp.name + '!', description: 'Can you win over today’s sky beast?' }).catch(() => {}); }

  view = new View(cv, G.coat); view.resize(720, 1280); const actions = { stop: () => { joy = null; UI.stick(); }, closed: () => {}, outfit: () => view.hero(), sail }; UI.mount(actions, edit); enter(S.bay);

  // Input: drag anywhere for a floating stick, or WASD / arrows
  let joy = null, moved = 0; const keys = {}, at = e => { const r = app.getBoundingClientRect(); return [(e.clientX - r.left) * 720 / r.width, (e.clientY - r.top) * 1280 / r.height]; };
  on(cv, 'pointerdown', e => { unlock(); if (UI.paused()) return; const [x, y] = at(e); joy = { id: e.pointerId, x, y, dx: 0, dy: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (q) { /* pointer already gone */ } if (!edit) UI.stick(x, y, 0, 0); });
  on(cv, 'pointermove', e => { if (!joy || e.pointerId !== joy.id) return; const [x, y] = at(e); let dx = (x - joy.x) / 70, dy = (y - joy.y) / 70; const m = Math.hypot(dx, dy); if (m > 1) { joy.x = x - dx / m * 70; joy.y = y - dy / m * 70; dx /= m; dy /= m; } joy.dx = dx; joy.dy = dy; if (!edit) UI.stick(joy.x, joy.y, dx, dy); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(cv, n, e => { if (!joy || e.pointerId !== joy.id) return; if (edit && Math.hypot(joy.dx, joy.dy) < .15 && n === 'pointerup') { const i = coats.indexOf(G.coat); G.coat = coats[(i + 1) % coats.length]; view.coat = G.coat; S.fit = 'miller'; view.hero(); } joy = null; UI.stick(); });
  on(window, 'pointerdown', unlock); on(window, 'keydown', e => { keys[e.key.toLowerCase()] = 1; unlock(); if (e.key === 'Escape') UI.close(); if (e.key.startsWith('Arrow')) e.preventDefault(); }); on(window, 'keyup', e => { keys[e.key.toLowerCase()] = 0; }); on(window, 'blur', () => { for (const k in keys) keys[k] = 0; joy = null; UI.stick(); });
  let hidAt = 0, started = edit; if (!edit) P.holdClock(true); const welcome = () => { P.newDay(); const r = P.awayPay(); if (r.sec > 180 && r.cash > 0) { P.holdClock(true); UI.away(r, () => { P.holdClock(false); S.last = Date.now(); P.touch(); P.save(); }); } else { P.holdClock(false); S.last = Date.now(); } };
  on(document, 'visibilitychange', () => { last = 0; if (!started) return; if (document.hidden) { hidAt = Date.now(); P.touch(); P.save(); } else if (started && hidAt && Date.now() - hidAt > 180000 && !edit && !UI.paused()) { S.last = hidAt; welcome(); } }); on(window, 'pagehide', () => { if (started) { P.touch(); P.save(); } });

  let last = 0;
  function tick(dt) {
    let kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), ky = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); const km = Math.hypot(kx, ky); if (km) { kx /= km; ky /= km; } else if (joy) { kx = joy.dx; ky = joy.dy; }
    const [mx, mz] = toGround(kx, ky);
    if (edit) { sim.t += dt; sim.p.x = Math.max(BOUNDS[0] + 6, Math.min(BOUNDS[1] - 6, sim.p.x + mx * dt * 9)); sim.p.z = Math.max(BOUNDS[2] + 6, Math.min(BOUNDS[3] - 6, sim.p.z + mz * dt * 9)); sim.p.dir = .5; sim.growCrops(dt); view.draw(dt, null, true); return; }
    const pause = UI.paused() || busy; if (!pause) { sim.step(dt, mx, mz); if (sim.p.moving) { moved += dt; tipT = 0; } else tipT += dt; }
    // The guide stays on through the first purchases, then only helps when the player stands idle
    const st = sim.st.b, learn = S.bays.length === 1 && !(st[0] && st[1] && st[2]); guideOn = learn || tipT > 6 ? 1 : 0; UI.hint(moved < .6 && S.fish === 0 && !pause);
    view.draw(dt, guideOn && !pause ? sim.guide() : null, false); UI.hud(sim, view, dt); setSizzle(pause ? 0 : view.heat); setWind(pause ? 0 : sim.wind.v); view.tune(dt); cashT -= dt;
    if (mapSoon > 0 && !pause) { mapSoon -= dt; if (mapSoon <= 0) UI.map(); }
    if (!pause) P.saveTick(dt); if ((dayT += dt) > 30) { dayT = 0; if (P.newDay()) UI.toast('New day!'); } if ((rankT += dt) > 150 && S.fish > S.best) { rankT = 0; S.best = S.fish; try { lib.addPlayerScoreToLeaderboard(S.fish).catch(() => {}); } catch (e) { /* no board outside the platform */ } }
  }
  function loop(now) { if (ac.signal.aborted) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; tick(dt); frame = requestAnimationFrame(loop); }
  if (window.__dev) window.__pc = { P, view, UI, get sim() { return sim; }, tick, sail, enter };
  if (edit) { frame = requestAnimationFrame(loop); return; }
  // One hidden frame compiles the shaders, so the first second of play is smooth
  tickBar(); await paint(); busy = true; tick(0); busy = false; tickBar(); await paint(); if (ac.signal.aborted) return;
  bar.style.width = '100%'; setTimeout(() => { if (ac.signal.aborted) return; $('prog').style.display = $('pct').style.display = 'none'; playB.style.display = 'block'; }, 320);
  const start = () => { if (started || playB.style.display !== 'block') return; started = true; unlock(); fx.build(); hap('success'); boot.className = 'off'; setTimeout(() => { boot.style.display = 'none'; }, 450); last = 0; frame = requestAnimationFrame(loop); welcome(); if (!UI.paused()) UI.toast(BAYS[S.bay].name); };
  on(playB, 'click', start); on(window, 'keydown', e => { if (e.key === 'Enter' || e.key === ' ') start(); });
}
window.run = run;
