// Snipe & Hatch: walk your base, step onto the shooting range, launch into the sky, scope an animal, steer the dart through lucky dice and hatch the egg it turns into.
// This file is the boot, input, main loop and event wiring. See README.md for the modules.
import { SPECIES, MUTS, fmt, FITS } from './src/data.js';
import * as P from './src/save.js';
import { View } from './src/view.js';
import { Hunt } from './src/hunt.js';
import * as UI from './src/ui.js';
import { fx, initAudio, unlock, song, sync } from './src/audio.js';

let stop = null;
async function run(mode) {
  if (stop) stop();
  const edit = mode === 'edit', G = window.gameConfig = window.gameConfig || {}, ac = new AbortController(), $ = id => document.getElementById(id), on = (el, n, f, o) => el.addEventListener(n, e => { if (!ac.signal.aborted) f(e); }, o), app = $('app'), cv = $('cv'), hap = e => { if (lib.haptics) lib.haptics.play(e); };
  let view = null, frame = 0, started = false; stop = () => { ac.abort(); cancelAnimationFrame(frame); if (view) view.dispose(); };
  lib.showGameParameters({ name: 'Snipe & Hatch', params: { 'Jacket': { key: 'jacket', type: 'color', onChange: v => { G.jacket = v; if (view) { view.coat = v; view.dress(P.S.fit, P.S.rifle); } } }, 'Luck': { key: 'luckScale', type: 'slider', min: .5, max: 5, step: .5 }, 'Cash earned': { key: 'cashScale', type: 'slider', min: .5, max: 3, step: .1 }, 'Dart speed': { key: 'dartSpeed', type: 'slider', min: .7, max: 1.5, step: .05 }, 'Animals per zone': { key: 'animalsPerZone', type: 'slider', min: 4, max: 10, step: 1 } } });
  const fit = () => { const s = Math.min(innerWidth / 720, innerHeight / 1280); app.style.transform = Math.abs(s - 1) < .002 ? '' : `scale(${s})`; }; fit(); on(window, 'resize', fit);
  const boot = $('boot'), bar = $('prog').firstElementChild, playB = $('play'), src = k => (lib.getAsset(k) || {}).url, paint = () => new Promise(r => setTimeout(r, 30)); boot.className = edit ? 'off' : ''; boot.hidden = edit; playB.hidden = true; $('prog').hidden = false; let done = 0; const step = v => { done++; bar.style.width = Math.min(100, 4 + done * 16) + '%'; return v; }, wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]).then(step), image = k => new Promise(r => { const u = src(k); if (!u) return r(); const i = new Image(); i.onload = i.onerror = r; i.src = u; });
  if (src('icons')) app.style.setProperty('--icons', `url('${src('icons')}')`);
  if (src('splash')) image('splash').then(() => { boot.style.backgroundImage = `url('${src('splash')}')`; });
  await Promise.all([P.load(!edit).then(step), wait(document.fonts && document.fonts.load ? document.fonts.load('40px "Lilita One"') : 0, 2500), wait(image('icons'), 6000), wait(image('splash'), 5000)]); if (ac.signal.aborted) return; await paint(); initAudio(ac.signal);
  const S = P.S; view = new View(cv, G.jacket); view.tune(S.gfx, v => { S.gfx = v; P.touch(); }); view.dress(S.fit, S.rifle);

  const emit = (k, d) => {
    if (k === 'launch') { UI.show(); song('music_hunt'); } if (k === 'whoosh') { fx.whoosh(); fx.flip(); hap('thud'); } if (k === 'aimed') UI.scopeIn(hunt.first);
    if (k === 'fire') { fx.fire(d.bull); hap('thud'); UI.flight(d.bull, S.n < 2); } if (k === 'die') { fx.die(d.n, d.k); hap('tick'); UI.die(d.k); } if (k === 'zap') { fx.zap(); hap('error'); UI.zap(); } if (k === 'miss') { fx.miss(); hap('warning'); UI.word('MISS!', '#ff7a6a', 850); P.touch(); }
    if (k === 'hit') { fx.hit(); hap('thud'); UI.flash(); UI.roll(d, () => { if (!ac.signal.aborted && hunt.state === 'dice') hunt.rolled(); }); }
    if (k === 'grow') { fx.grow(d.i); hap(d.i > 3 ? 'thud' : 'tap'); UI.egg(d); } if (k === 'mutate') { fx.mut(); hap('success'); UI.mutate(d); } if (k === 'wobble') fx.wob();
    if (k === 'hatch') { const r = P.keep(d); UI.flash(); fx.hatch(d.z > 3 || d.m > 3 || SPECIES[d.s].k === 4); hap('success'); UI.show(); last2 = r; setTimeout(() => { if (!ac.signal.aborted && hunt.state === 'show' && last2 === r) { UI.card(r); fx.coins(); } }, 650); P.save(); if (r.record) { try { lib.addPlayerScoreToLeaderboard(Math.min(9e15, S.best)).catch(() => {}); } catch (e) { /* no board outside the platform */ } } }
    if (k === 'grab') { fx.grab(); hap('thud'); } if (k === 'mstart') { release(); UI.mstart(d); song('music_hunt'); } if (k === 'mcount') { UI.mcount(d); fx.count(d); } if (k === 'mtick') fx.count(1); if (k === 'mshot') { fx.pew(); hap('tick'); } if (k === 'mhit') { UI.mhit(d); fx.score(d.combo, d.v); hap('tap'); } if (k === 'mbad') { UI.float(d.x, Math.max(360, d.y), d.n ? '-' + d.n : 'Oh no!', '#ff7a6a'); fx.zap(); hap('error'); } if (k === 'mswap') fx.swap(); if (k === 'mpick') UI.mword('PICK!', '#ffe45c', 900); if (k === 'mtap') { fx.click(); hap('tap'); }
    if (k === 'mend') { release(); UI.mresult(d); fx.medal(d.stars); fx.coins(); hap('success'); P.save(); }
    if (k === 'step') fx.step(); if (k === 'jump') fx.jump(); if (k === 'pen') UI.nearPen(d);
    if (k === 'pad' && started && !edit) { if (d === 'range') go(); else if (d[0] === 'g' && d.length === 2) { fx.click(); hunt.play(d); } else { release(); hap('tap'); UI.page(d); } }
    if (k === 'home') { UI.show('home', 'hud'); song('music_home'); UI.home(); P.save(); } if (k === 'legend') { fx.rare(); UI.toast((d.mut ? MUTS[d.mut].name + ' ' : '') + SPECIES[d.s].name + ' appeared!'); }
  };
  let last2 = null, drag = null, look = null, pinch = null; const release = () => { drag = look = pinch = null; hunt.looking = false; hunt.stick = [0, 0]; UI.joy(); }; const hunt = new Hunt(view, emit);
  const go = () => { if (hunt.state !== 'home') return; release(); fx.click(); hunt.start(!S.n); };
  UI.mount({ mini: again => { const k = hunt.mini && hunt.mini.k; if (!k) return; if (again) hunt.play(k); else hunt.leave(); }, fire: () => { if (hunt.far) { fx.no(); return; } UI.aimMoved(); hunt.fire(); }, torange: () => { release(); hunt.spawnAt(0, 31, 0); fx.whoosh(); }, jump: () => hunt.jumpUp(), next: () => { if (hunt.state === 'show') { fx.click(); hunt.again(); } }, home: () => { UI.scopeOut(); hunt.home(); }, bought: k => { hap('success'); if (k === 'rifle' || k === 'fit') { view.dress(S.fit, S.rifle); hunt.reach(); } P.save(); }, reborn: () => { fx.reb(); hap('success'); UI.flash(); view.dress(S.fit, S.rifle); hunt.home(); UI.toast('Rebirth ' + S.reb + '!'); P.touch(); P.save(); }, sound: () => { sync(); P.touch(); P.save(); }, sold: () => { hunt.syncZoo(); P.save(); }, pen: () => { view.setPens(S.pens); hunt.syncZoo(); hap('success'); P.save(); }, petted: (i, q) => { const o = hunt.zooA[i]; if (o) { o.j = 1; o.wait = 1; o.yaw = .1; } if (!q) hap('tap'); }, haptic: hap, event: e => { if (started) { fx.rare(); UI.toast(e.name + '!' + (e.sub ? ' ' + e.sub : '')); } }, away: () => { S.cash += awayC; awayC = 0; P.holdClock(false); P.touch(); P.save(); fx.coins(); } }, view, hunt, ac.signal);
  let awayC = 0; const welcome = () => { const r = P.awayPay(); if (r.sec > 120 && r.cash > 0) { awayC = r.cash; P.holdClock(true); UI.page('away', r.cash); } else { P.holdClock(false); S.last = Date.now(); } };

  // Input: in the base the stick sits in the bottom left corner and a drag anywhere else turns the camera. In the hunt a drag aims and steers
  let mouse = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches); const input = m => { mouse = m; UI.pc(m); }; input(mouse); const clampW = v => Math.max(-150, Math.min(150, v)), keys = {}, JX = 150, JY = 1112, JM = 86, at = e => { const r = app.getBoundingClientRect(); return [(e.clientX - r.left) * 720 / r.width, (e.clientY - r.top) * 1280 / r.height]; }, grab = e => { try { cv.setPointerCapture(e.pointerId); } catch (q) { /* pointer already gone */ } };
  const lean = (x, y) => { let dx = x - JX, dy = y - JY; const l = Math.hypot(dx, dy); if (l > JM) { dx *= JM / l; dy *= JM / l; } const w = l < 14 ? 0 : 1; hunt.stick = [dx / JM * w, -dy / JM * w]; UI.joy(dx, dy); if (w) UI.walked(); }, onStick = (x, y) => mouse ? hunt.state === 'game' : x < (hunt.state === 'game' ? 720 : 340) && y > (hunt.state === 'game' ? 700 : 900);
  on(app, 'pointerdown', e => {
    unlock(); input(e.pointerType === 'mouse'); if (edit) { const i = FITS.findIndex(f => f.id === S.fit); S.fit = FITS[(i + 1) % FITS.length].id; view.dress(S.fit, S.rifle); return; } if (!started || UI.busy()) return; const btn = e.target.closest('button,.hit'), [x, y] = at(e), st = hunt.state;
    if (st === 'game' && !btn && hunt.mini.k !== 'g1') { hunt.mini.tap(x, y); return; }
    if (st === 'home' || st === 'game') { if (btn) return; if (onStick(x, y) && !drag) { if (st === 'game') { const f = mouse || x >= 340; ox = f ? x - JX : 0; oy = f ? y - JY : 0; } else ox = oy = 0; drag = { id: e.pointerId }; lean(x - ox, y - oy); } else if (st === 'home' && look && !pinch) { pinch = { id: e.pointerId, x, y }; } else if (st === 'home' && !look) { look = { id: e.pointerId, x, y }; hunt.looking = true; } grab(e); return; }
    if (drag) return; if (st === 'launch') hunt.rush = true; if (st === 'dice' || st === 'egg') UI.hurry(); if (btn) return; drag = { id: e.pointerId, x, y, x0: x, y0: y }; grab(e);
  });
  let ox = 0, oy = 0; on(window, 'pointermove', e => { if (look && pinch && (e.pointerId === look.id || e.pointerId === pinch.id)) { const [x, y] = at(e), p = e.pointerId === look.id ? look : pinch, a = Math.hypot(look.x - pinch.x, look.y - pinch.y); p.x = x; p.y = y; const b = Math.hypot(look.x - pinch.x, look.y - pinch.y); if (hunt.state === 'home') hunt.zoomBy(Math.max(40, a) / Math.max(40, b)); return; } if (look && e.pointerId === look.id) { const [x, y] = at(e); hunt.orbit(x - look.x, y - look.y); look.x = x; look.y = y; return; } if (!drag || e.pointerId !== drag.id) return; const [x, y] = at(e); if (hunt.state === 'home' || hunt.state === 'game') { lean(x - ox, y - oy); return; } if (drag.x === undefined) return; hunt.drag(x - drag.x, y - drag.y); drag.x = x; drag.y = y; if (Math.hypot(x - drag.x0, y - drag.y0) > 24) { if (hunt.state === 'aim') UI.aimMoved(); if (hunt.state === 'fly') UI.steered(); } });
  for (const n of ['pointerup', 'pointercancel']) on(window, n, e => { if (pinch && e.pointerId === pinch.id) pinch = null; else if (look && e.pointerId === look.id) { look = pinch; pinch = null; hunt.looking = !!look; } if (drag && e.pointerId === drag.id) { drag = null; hunt.stick = [0, 0]; UI.joy(); } }); on(app, 'contextmenu', e => e.preventDefault());
  on(app, 'wheel', e => { if (!started || edit || UI.busy()) return; if (hunt.state === 'home') hunt.zoomBy(Math.exp(clampW(e.deltaY * (e.deltaMode ? 30 : 1)) * .0014)); if (hunt.state === 'aim') hunt.jump(e.deltaY < 0 ? 1 : -1); }, { passive: true });
  on(window, 'keydown', e => { const k = e.key.toLowerCase(); keys[k] = 1; unlock(); if (/^([wasd]|arrow.*)$/.test(k)) { input(true); if (k.length > 1) e.preventDefault(); } if (!started) { if (k === 'enter' || k === ' ') start(); return; } if (k === 'escape') UI.close(); if (e.repeat || UI.busy()) return; if (k === ' ' || k === 'enter') { e.preventDefault(); if (hunt.state === 'home') hunt.jumpUp(); else if (hunt.state === 'aim') $('fire').click(); else if (hunt.state === 'show' && !$('card').hidden) $('next').click(); else if (hunt.state === 'dice') UI.hurry(); else if (hunt.state === 'launch') hunt.rush = true; } });
  on(window, 'keyup', e => { keys[e.key.toLowerCase()] = 0; }); on(window, 'blur', () => { for (const k in keys) keys[k] = 0; release(); });
  let hid = 0; on(document, 'visibilitychange', () => { last = 0; if (!started || edit) return; if (document.hidden) { hid = Date.now(); P.touch(); P.save(); } else if (hid && Date.now() - hid > 120000 && !UI.busy() && hunt.state === 'home') { S.last = hid; welcome(); } else if (hid) { S.cash += Math.min(P.awayHours() * 3600, (Date.now() - hid) / 1000) * P.income() * P.AWAY; hid = 0; } }); on(window, 'pagehide', () => { if (started && !edit) { P.touch(); P.save(); } });

  let last = 0;
  function tick(dt) {
    hunt.keys[0] = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0); hunt.keys[1] = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0); hunt.turn = (keys.e ? 1 : 0) - (keys.q ? 1 : 0); hunt.paused = UI.busy() || edit; UI.keyTip(dt, keys); if (hunt.keys[0] || hunt.keys[1]) { UI.aimMoved(); UI.walked(); if (hunt.state === 'fly') UI.steered(); }
    const n = Math.max(1, Math.ceil(dt / .05)); for (let i = 0; i < n; i++) hunt.update(dt / n); view.draw(dt); if (edit) return; if (!awayC) S.cash += P.income() * dt; UI.tick(dt); P.saveTick(dt);
  }
  // Slow phones get longer steps, split so nothing jumps through walls: the game keeps its real speed at low frame rates
  function loop(now) { if (ac.signal.aborted) return; const ms = last ? now - last : 0; last = now; tick(Math.min(.12, ms / 1000)); if (!edit) view.pace(ms); frame = requestAnimationFrame(loop); }
  if (window.__dev) window.__g = { P, view, hunt, UI, tick, get S() { return S; }, freeze: () => cancelAnimationFrame(frame) };
  UI.show('home', 'hud'); if (edit) { UI.show(); started = true; frame = requestAnimationFrame(loop); return; }
  step(); await paint(); tick(.016); step(); await paint(); if (ac.signal.aborted) return; bar.style.width = '100%'; setTimeout(() => { $('prog').hidden = true; playB.hidden = false; }, 250);
  // Everyone starts in the base, facing the range. A returning player also gets any pay that waited
  function start() { if (started || playB.hidden) return; started = true; unlock(); fx.click(); hap('success'); boot.className = 'off'; setTimeout(() => { boot.hidden = true; }, 420); last = 0; frame = requestAnimationFrame(loop); song('music_home'); UI.home(); if (S.n) welcome(); else S.last = Date.now(); }
  on(playB, 'click', start);
}
window.run = run;
