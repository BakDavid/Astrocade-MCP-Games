// Mop & Order: drive to silly crime scenes, mop up the goo, haul the trash, find the clues and lock up the culprit.
// This file is the boot, input, main loop and event wiring. See README.md for the modules.
import { PLACES, CASES, FITS, fmt } from './src/data.js';
import * as P from './src/save.js';
import { View } from './src/view.js';
import { Play } from './src/play.js';
import * as UI from './src/ui.js';
import { fx, initAudio, unlock, song, sync } from './src/audio.js';

let stop = null;
async function run(mode) {
  if (stop) stop();
  const edit = mode === 'edit', C = window.gameConfig = window.gameConfig || {}, ac = new AbortController(), $ = id => document.getElementById(id), on = (el, n, f, o) => el.addEventListener(n, e => { if (!ac.signal.aborted) f(e); }, o), app = $('app'), cv = $('cv'), hap = e => { if (lib.haptics) lib.haptics.play(e); };
  let view = null, play = null, frame = 0, started = false; stop = () => { ac.abort(); cancelAnimationFrame(frame); if (view) view.dispose(); };
  lib.showGameParameters({ name: 'Mop & Order', params: { 'Suit colour': { key: 'suit', type: 'color', onChange: v => { C.suit = v; if (view) view.tint = v; } }, 'Cash earned': { key: 'cashScale', type: 'slider', min: .5, max: 3, step: .1 }, 'Walk speed': { key: 'walkSpeed', type: 'slider', min: .7, max: 1.6, step: .05 }, 'Mess size': { key: 'messScale', type: 'slider', min: .5, max: 1.6, step: .1 } } });
  const fit = () => { const s = Math.min(innerWidth / 720, innerHeight / 1280); app.style.transform = Math.abs(s - 1) < .002 ? '' : `scale(${s})`; }; fit(); on(window, 'resize', fit);
  const boot = $('boot'), bar = $('prog').firstElementChild, playB = $('play'), src = k => (lib.getAsset(k) || {}).url, paint = () => new Promise(r => setTimeout(r, 30)); boot.className = edit ? 'off' : ''; boot.hidden = edit; playB.hidden = true; $('prog').hidden = false; let done = 0; const step = v => { done++; bar.style.width = Math.min(100, 4 + done * 14) + '%'; return v; }, wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]).then(step), image = k => new Promise(r => { const u = src(k); if (!u) return r(); const i = new Image(); i.onload = i.onerror = r; i.src = u; });
  for (const [k, v] of [['icons', '--icons'], ['icons2', '--icons2']]) if (src(k)) app.style.setProperty(v, `url('${src(k)}')`); if (src('splash')) image('splash').then(() => { boot.style.backgroundImage = `url('${src('splash')}')`; });
  await Promise.all([P.load(!edit).then(step), wait(document.fonts && document.fonts.load ? document.fonts.load('40px "Lilita One"') : 0, 2500), wait(image('icons'), 6000), wait(image('icons2'), 6000), wait(image('splash'), 5000)]); if (ac.signal.aborted) return; await paint(); initAudio(ac.signal);
  const S = P.S; view = new View(cv, C.suit || '#ffc61a'); view.tune(S.gfx, v => { S.gfx = v; P.touch(); });

  const board = () => { try { lib.addPlayerScoreToLeaderboard(Math.min(9e15, Math.round(S.area))).catch(() => {}); } catch (e) { /* no board outside the platform */ } }, save = () => { P.touch(); P.save(); };
  let extra = {}; const at3 = (d, y, t, c, s) => { const q = view.project(d.x, y, d.z); if (q[2] < 1 && q[1] > 200 && !UI.busy()) UI.float(Math.max(70, Math.min(650, q[0])), q[1], t, c, s); };
  const emit = (k, d) => {
    if (k === 'mop') fx.mop(d); if (k === 'step') fx.step(); if (!play) return;
    if (k === 'enter') UI.mode(d >= 0); if (k === 'pay') { UI.bump('cash'); at3(d, 1.4, '+$' + fmt(d.n), d.big ? '#ffe45c' : '#a8ff6a', d.big ? 48 : 32); if (d.big) fx.coins(); else fx.pay(); }
    if (k === 'pick') { fx.pick(d); hap('tap'); } if (k === 'full') { fx.full(); hap('warning'); } if (k === 'dump') fx.dump(); if (k === 'bill') fx.bill(); if (k === 'soap') { fx.soap(); hap('tap'); } if (k === 'bump') { fx.smash(); hap('thud'); } if (k === 'tele') { fx.charged(); hap('success'); } if (k === 'smash') { fx.smash(); hap('thud'); } if (k === 'combo') { UI.combo(d); if (d) fx.combo(d); } if (k === 'charged') { fx.charged(); hap('success'); } if (k === 'frenzy') { fx.frenzy(); hap('success'); UI.flash(); UI.banner('FRENZY!', '#ffe45c', 120, 1000); }
    if (k === 'clue') { fx.clue(play.found); hap('success'); UI.toast(`${UI.ic('glass')} ${d.n}!`); } if (k === 'bonk') { fx.bonk(); hap('thud'); UI.combo(0); } if (k === 'spit') fx.spit(); if (k === 'splat') fx.splat(); if (k === 'mobdead') { fx.mobdead(d.boss); hap(d.boss ? 'success' : 'thud'); if (d.boss) UI.banner('SQUEAKY CLEAN!', '#8dff6e', 78); }
    if (k === 'event') { fx.event(d.k); hap('warning'); UI.event(d); } if (k === 'catch') { fx.catch(); hap('success'); UI.banner('GOTCHA!', '#ffe45c', 100, 800); } if (k === 'poof') fx.poof(); if (k === 'evwin') { fx.evwin(); } if (k === 'evlost') UI.toast(d === 'thief' ? 'The robber got away!' : 'They got away!');
    if (k === 'ready') { fx.ready(); hap('success'); UI.ready(); } if (k === 'done') { document.getElementById('toast').innerHTML = ''; const r = d; extra = P.finish(r.p, r.c, r.n, r.clues, r.area, r.daily); S.area = S.area || 1; board(); save(); fx.done(); hap('success'); UI.combo(0); UI.banner('ALL CLEAN!', '#8dff6e', 110, 2000); } if (k === 'results') UI.results(d, extra);
    if (k === 'pad' && started && !UI.busy()) { release(); hap('tap'); UI.page({ cases: 'cases' }[d] || d); }
  };
  play = new Play(view, emit);

  let drag = null, look = null, pinch = null; const release = () => { drag = look = pinch = null; play.stick = [0, 0]; UI.joy(); }, home = () => { release(); UI.wipe(-1, 0, () => { play.hq(); UI.mode(false); song('music_hq'); save(); }); }, job = (p, c, d) => { release(); fx.truck(); UI.wipe(p, c, () => { play.job(p, c, d); UI.mode(true); song('music_job'); if (CASES[p][c].tw === 'boss') play.intro = 2.6; }, d); };
  UI.mount({ frenzy: () => play.goFrenzy(), finish: () => play.finish(), haptic: hap, job, home, after: v => { if (v === 'hq') home(); else { const [p, c] = v.split('-').map(Number); job(p, c, false); } }, closed: () => {}, changed: a => { if (/pal|best|buycr/.test(a) && play.state === 'hq') play.team(); save(); }, franchise: () => { fx.fran(); hap('success'); UI.flash(); home(); setTimeout(() => UI.banner('FRANCHISE ' + (S.fran + 1), '#ff8ae2', 90, 2600), 1300); }, sound: () => { sync(); save(); }, away: () => { P.earn(awayC); awayC = 0; P.holdClock(false); save(); fx.coins(); } }, view, play, ac.signal); UI.mode(false); if (edit) $('labs').hidden = true;
  let awayC = 0; const welcome = () => { const r = P.awayPay(); if (r.sec > 180 && r.cash > 0) { awayC = r.cash; P.holdClock(true); UI.page('away', r.cash); } else { P.holdClock(false); S.last = Date.now(); } };

  // Input: the stick sits in the bottom left corner, a drag anywhere else turns the camera, pinch or wheel zooms
  let mouse = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches); const input = m => { mouse = m; UI.pc(m); }; input(mouse); const keys = {}, JX = 142, JY = 1120, JM = 86, at = e => { const r = app.getBoundingClientRect(); return [(e.clientX - r.left) * 720 / r.width, (e.clientY - r.top) * 1280 / r.height]; }, grab = e => { try { cv.setPointerCapture(e.pointerId); } catch (q) { /* pointer already gone */ } };
  const lean = (x, y) => { let dx = x - JX, dy = y - JY; const l = Math.hypot(dx, dy); if (l > JM) { dx *= JM / l; dy *= JM / l; } const w = l < 14 ? 0 : 1; play.stick = [dx / JM * w, -dy / JM * w]; UI.joy(dx, dy); };
  on(app, 'pointerdown', e => {
    unlock(); input(e.pointerType === 'mouse'); if (edit) { const i = FITS.findIndex(f => f.id === S.fit); S.fit = FITS[(i + 1) % FITS.length].id; return; } if (!started || UI.busy() || e.target.closest('button')) return; const [x, y] = at(e);
    if (!mouse && x < 290 && y > 900 && !drag) { drag = { id: e.pointerId }; lean(x, y); } else if (look && !pinch) pinch = { id: e.pointerId, x, y }; else if (!look) look = { id: e.pointerId, x, y }; grab(e);
  });
  on(window, 'pointermove', e => { const a = drag && e.pointerId === drag.id, b = look && e.pointerId === look.id, c = pinch && e.pointerId === pinch.id; if (!a && !b && !c) return; const [x, y] = at(e); if (a) return lean(x, y); if (pinch) { const o = Math.hypot(look.x - pinch.x, look.y - pinch.y), p = b ? look : pinch; p.x = x; p.y = y; play.zoomBy(Math.max(40, o) / Math.max(40, Math.hypot(look.x - pinch.x, look.y - pinch.y))); return; } play.orbit(x - look.x, y - look.y); look.x = x; look.y = y; });
  for (const n of ['pointerup', 'pointercancel']) on(window, n, e => { if (pinch && e.pointerId === pinch.id) pinch = null; else if (look && e.pointerId === look.id) { look = pinch; pinch = null; } if (drag && e.pointerId === drag.id) { drag = null; play.stick = [0, 0]; UI.joy(); } }); on(app, 'contextmenu', e => e.preventDefault());
  on(app, 'wheel', e => { if (!started || edit || UI.busy()) return; play.zoomBy(Math.exp(Math.max(-150, Math.min(150, e.deltaY * (e.deltaMode ? 30 : 1))) * .0014)); }, { passive: true });
  on(window, 'keydown', e => { const k = e.key.toLowerCase(); keys[k] = 1; unlock(); if (/^([wasd]|arrow.*)$/.test(k)) { input(true); if (k.length > 1) e.preventDefault(); } if (!started) { if (k === 'enter' || k === ' ') { e.preventDefault(); start(); } return; } if (k === 'escape' && !['res', 'bet', 'solve', 'after', 'away'].includes(UI.opened())) UI.close(); if (k === ' ') { e.preventDefault(); if (!e.repeat && !UI.busy()) play.goFrenzy(); } });
  on(window, 'keyup', e => { keys[e.key.toLowerCase()] = 0; }); on(window, 'blur', () => { for (const k in keys) keys[k] = 0; release(); });
  let hid = 0; on(document, 'visibilitychange', () => { last = 0; if (!started || edit) return; if (document.hidden) { hid = Date.now(); save(); } else if (hid) { const h = hid; hid = 0; if (Date.now() - h > 180000 && !UI.busy() && play.state === 'hq' && !awayC) { S.last = h; welcome(); } } }); on(window, 'pagehide', () => { if (started && !edit) save(); });

  let last = 0;
  function tick(dt) {
    play.keys[0] = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0); play.keys[1] = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0); play.turn = (keys.e ? 1 : 0) - (keys.q ? 1 : 0); play.paused = UI.busy() || edit; if (UI.busy() && (drag || look)) release();
    const n = Math.max(1, Math.ceil(dt / .05)); for (let i = 0; i < n; i++) play.update(dt / n); fx.quiet(); view.draw(dt, play.me); if (edit) return; UI.tick(dt); P.saveTick(dt);
  }
  // Slow phones get longer steps, split so nothing jumps through walls: the game keeps its real speed at low frame rates
  function loop(now) { if (ac.signal.aborted) return; const ms = last ? now - last : 0; last = now; tick(Math.min(.11, ms / 1000)); if (!edit) view.pace(ms); frame = requestAnimationFrame(loop); }
  if (window.__dev) window.__g = { P, view, play, UI, tick, job, home, get S() { return P.S; }, freeze: () => cancelAnimationFrame(frame) };
  if (edit) { started = true; frame = requestAnimationFrame(loop); return; }
  step(); await paint(); tick(.016); step(); await paint(); if (ac.signal.aborted) return; bar.style.width = '100%'; setTimeout(() => { $('prog').hidden = true; playB.hidden = false; }, 250);
  function start() { if (started || playB.hidden) return; started = true; unlock(); fx.click(); hap('success'); boot.className = 'off'; setTimeout(() => { boot.hidden = true; }, 420); last = 0; frame = requestAnimationFrame(loop); song('music_hq'); UI.hud(1); if (S.jobs) welcome(); else { S.last = Date.now(); job(0, 0, false); } }
  on(playB, 'click', start);
}
window.run = run; void PLACES;
