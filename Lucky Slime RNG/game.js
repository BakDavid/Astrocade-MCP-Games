// Lucky Slime RNG: roll for slimes on lucky reels, let them fight for coins, open floating islands, fuse, collect and rebirth for more luck.
// This file is the boot, input, main loop and event wiring. See README.md for the modules.
import { SPECIES, ITEM, FITS, ZONES, unkey, oddsOf, nameOf, fmt } from './src/data.js';
import * as P from './src/save.js';
import { View } from './src/view.js';
import { Play } from './src/play.js';
import { Reels } from './src/roll.js';
import * as UI from './src/ui.js';
import { fx, initAudio, unlock, song, sync } from './src/audio.js';

let stop = null;
async function run(mode) {
  if (stop) stop();
  const edit = mode === 'edit', C = window.gameConfig = window.gameConfig || {}, ac = new AbortController(), $ = id => document.getElementById(id), on = (el, n, f, o) => el.addEventListener(n, e => { if (!ac.signal.aborted) f(e); }, o), app = $('app'), cv = $('cv'), hap = e => { if (lib.haptics && P.S.vib) lib.haptics.play(e); };
  let view = null, frame = 0, started = false; stop = () => { ac.abort(); cancelAnimationFrame(frame); if (view) view.dispose(); };
  lib.showGameParameters({ name: 'Lucky Slime RNG', params: { 'Hood colour': { key: 'hood', type: 'color', onChange: v => { C.hood = v; if (view) { view.tint = v; view.dress(P.S.fit); } } }, 'Luck': { key: 'luckScale', type: 'slider', min: .5, max: 5, step: .5 }, 'Coins earned': { key: 'coinScale', type: 'slider', min: .5, max: 3, step: .1 }, 'Roll speed': { key: 'rollSpeed', type: 'slider', min: .6, max: 2, step: .1 } } });
  const fit = () => { const s = Math.min(innerWidth / 720, innerHeight / 1280); app.style.transform = Math.abs(s - 1) < .002 ? '' : `scale(${s})`; }; fit(); on(window, 'resize', fit);
  const boot = $('boot'), bar = $('prog').firstElementChild, playB = $('play'), src = k => (lib.getAsset(k) || {}).url, paint = () => new Promise(r => setTimeout(r, 30)); boot.className = edit ? 'off' : ''; boot.hidden = edit; playB.hidden = true; $('prog').hidden = false; let done = 0; const step = v => { done++; bar.style.width = Math.min(100, 4 + done * 14) + '%'; return v; }, wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]).then(step), image = k => new Promise(r => { const u = src(k); if (!u) return r(); const i = new Image(); i.onload = i.onerror = r; i.src = u; });
  for (const [k, v] of [['icons', '--icons'], ['icons2', '--icons2']]) if (src(k)) app.style.setProperty(v, `url('${src(k)}')`); if (src('splash')) image('splash').then(() => { boot.style.backgroundImage = `url('${src('splash')}')`; });
  await Promise.all([P.load(!edit).then(step), wait(document.fonts && document.fonts.load ? document.fonts.load('40px "Lilita One"') : 0, 2500), wait(image('icons'), 6000), wait(image('icons2'), 6000), wait(image('splash'), 5000)]); if (ac.signal.aborted) return; await paint(); initAudio(ac.signal);
  const S = P.S; view = new View(cv, C.hood, S.gq, S.gfx); const gfx = () => view.prefer(S.gq, S.gfx, v => { S.gfx = v; P.touch(); }); gfx(); view.dress(S.fit);

  let hitT = 0, queue = null; const board = () => { try { lib.addPlayerScoreToLeaderboard(Math.min(9e15, S.best)).catch(() => {}); } catch (e) { /* no board outside the platform */ } }, tune = () => song([5, 7, 9, 10, 11, 15].includes(play.cur) ? 'music_b' : 'music_a');
  const emit = (k, d) => {
    if (k === 'hit') { const t = performance.now(); if (UI.busy() || t - hitT < (view.level > 2 ? 160 : 70)) return; hitT = t; const s = view.project(d.x, d.y, d.z); if (s[2] < 1 && s[1] > 180) UI.float(s[0], s[1], fmt(d.d)); } if (k === 'punch') fx.punch(); if (k === 'step') fx.step();
    if (k === 'kill') { fx.kill(d.boss); if (d.boss) hap('thud'); const s = view.project(d.x, 1.6, d.z); if (s[2] < 1 && s[1] > 180 && !UI.busy()) UI.float(s[0], s[1], '+' + fmt(d.c), '#ffe45c', d.boss ? 58 : d.gold ? 48 : 38); }
    if (k === 'got') { if (d === 'goop') fx.goop(); else fx.coin(); UI.bump(d === 'goop' ? 'goop' : 'coin'); } if (k === 'boss') { fx.boss(); hap('warning'); UI.banner('BOSS!', '#ff6a5a'); } if (k === 'loot') { S.star += 2; if (d) { P.give(d); UI.toast(UI.ic(d) + ' ' + ITEM[d].name); } }
    if (k === 'pick') { S.picked = 1; fx.pick(S.charge); hap('tap'); UI.float(360, 840, 'Next roll x' + P.charge().toFixed(1), '#c9ff7a', 42); } if (k === 'chest') { fx.chest(); hap('success'); UI.toast(`${UI.ic('coin')} +${fmt(d.c)} ${UI.ic('star')} +${d.star}${d.item ? ' ' + UI.ic(d.item) : ''}`); P.save(); }
    if (k === 'gate') UI.gate(d); if (k === 'zone' && started) { tune(); UI.banner(ZONES[d].name, ZONES[d].tint); }
    if (k === 'clover') { hap('tap'); view.burst(play.me.x, 4, play.me.z, 14, [d.c[2], '#ffffff'], 8, .34, .9, 6); play.cheer = .5; } if (k === 'landed') { hap('tap'); play.cheer = Math.max(play.cheer, .35); } if (k === 'rolled') after(d);
    if (k === 'rev0') { UI.close(); UI.rev0(d); fx.riser(d.fast); } if (k === 'rev1') { const o = d.o, u = unkey(d.k); UI.rev1(d, o); fx.reveal(SPECIES[u.id].band + u.f); hap('success'); } if (k === 'rev2') { UI.rev2(); play.cheer = .9; if (queue) { const q = queue; queue = null; P.touch(); P.save(); if (q.length) show(q); } }
  };
  const play = new Play(view, emit), reels = new Reels(view, emit);
  // Roll, then show the big moment only for slimes that deserve one
  function roll() { if (reels.on || play.rev || edit) return; const r = P.roll(); reels.start(r, UI.busy()); play.rolling = 1; if (r.reels.some(o => o.record)) board(); }
  const worth = o => { const u = unkey(o.k), b = SPECIES[u.id].band; return o.fresh && b > 1 || o.record && o.odds > 2e4 || o.look && u.f > 1; };
  const show = l => { const o = l.shift(); queue = l; play.reveal(o.k, !!S.auto); play.rev.o = o; };
  function after(r) { play.rolling = 0; play.team(); let l = r.reels.filter(worth).sort((a, b) => a.odds - b.odds); if (UI.busy()) { for (const o of l) UI.toast(nameOf(o.k) + '!'); l = []; } if (l.length) { reels.clear(); show(l.slice(-2)); } }

  let drag = null, look = null, pinch = null; const release = () => { drag = look = pinch = null; play.looking = false; play.stick = [0, 0]; UI.joy(); };
  UI.mount({ roll: () => { if (play.rev) return; if (reels.on) { reels.hurry(); return; } hap('tap'); roll(); }, haptic: hap, changed: a => { if (a === 'fit') view.dress(S.fit); play.team(); P.save(); }, zone: () => { const n = S.zone - 1; fx.zone(); hap('success'); UI.flash(); view.shake = .7; view.burst(0, 4, -90 * n - 45, 80, [ZONES[S.zone].tint, '#ffffff', '#ffd24a'], 12, .5, 1.4); play.gate = false; play.gateUp(); UI.gate(0); UI.toast('Luck x1.6!'); P.save(); }, go: i => { release(); play.goto(i); fx.zone(); UI.flash(); P.save(); },
    reborn: () => { fx.reb(); hap('success'); UI.flash(); release(); play.cur = -1; play.goto(0); play.cheer = 1.5; UI.banner('REBIRTH ' + S.reb, '#ff8ae2'); P.save(); }, graphics: () => { gfx(); P.touch(); }, sound: () => { sync(); P.touch(); P.save(); }, event: e => { play.ev = e; view.setSky(play.cur, 0, e); if (started && e && S.rolls > 14 && !UI.busy()) { fx.event(); UI.toast(e.name + '! ' + e.sub); } }, away: () => { S.coin += awayC; awayC = 0; P.holdClock(false); P.touch(); P.save(); fx.coins(); } }, view, play, ac.signal);
  let awayC = 0; const welcome = () => { const r = P.awayPay(); if (r.sec > 120 && r.coin > 0) { awayC = r.coin; P.holdClock(true); UI.page('away', r.coin); } else { P.holdClock(false); S.last = Date.now(); } };

  // Input: the stick sits in the bottom left corner, a drag anywhere else turns the camera, pinch or wheel zooms
  let mouse = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches); const input = m => { mouse = m; UI.pc(m); }; input(mouse); const keys = {}, JX = 142, JY = 1120, JM = 86, at = e => { const r = app.getBoundingClientRect(); return [(e.clientX - r.left) * 720 / r.width, (e.clientY - r.top) * 1280 / r.height]; }, grab = e => { try { cv.setPointerCapture(e.pointerId); } catch (q) { /* pointer already gone */ } };
  const lean = (x, y) => { let dx = x - JX, dy = y - JY; const l = Math.hypot(dx, dy); if (l > JM) { dx *= JM / l; dy *= JM / l; } const w = l < 14 ? 0 : 1; play.stick = [dx / JM * w, -dy / JM * w]; UI.joy(dx, dy); };
  on(app, 'pointerdown', e => {
    unlock(); input(e.pointerType === 'mouse'); if (edit) { const i = FITS.findIndex(f => f.id === S.fit); S.fit = FITS[(i + 1) % FITS.length].id; view.dress(S.fit); return; } if (!started || UI.busy()) return; if (play.rev) { play.skip(); return; } if (e.target.closest('button,.hit')) return; const [x, y] = at(e);
    if (!mouse && x < 270 && y > 900 && !drag) { drag = { id: e.pointerId }; lean(x, y); } else if (look && !pinch) pinch = { id: e.pointerId, x, y }; else if (!look) { look = { id: e.pointerId, x, y }; play.looking = true; } grab(e);
  });
  on(window, 'pointermove', e => { const a = drag && e.pointerId === drag.id, b = look && e.pointerId === look.id, c = pinch && e.pointerId === pinch.id; if (!a && !b && !c) return; const [x, y] = at(e); if (a) return lean(x, y); if (pinch) { const o = Math.hypot(look.x - pinch.x, look.y - pinch.y), p = b ? look : pinch; p.x = x; p.y = y; play.zoomBy(Math.max(40, o) / Math.max(40, Math.hypot(look.x - pinch.x, look.y - pinch.y))); return; } play.orbit(x - look.x, y - look.y); look.x = x; look.y = y; });
  for (const n of ['pointerup', 'pointercancel']) on(window, n, e => { if (pinch && e.pointerId === pinch.id) pinch = null; else if (look && e.pointerId === look.id) { look = pinch; pinch = null; play.looking = !!look; } if (drag && e.pointerId === drag.id) { drag = null; play.stick = [0, 0]; UI.joy(); } }); on(app, 'contextmenu', e => e.preventDefault());
  on(app, 'wheel', e => { if (!started || edit || UI.busy()) return; play.zoomBy(Math.exp(Math.max(-150, Math.min(150, e.deltaY * (e.deltaMode ? 30 : 1))) * .0014)); }, { passive: true });
  on(window, 'keydown', e => { const k = e.key.toLowerCase(); keys[k] = 1; unlock(); if (/^([wasd]|arrow.*)$/.test(k)) { input(true); if (k.length > 1) e.preventDefault(); } if (!started) { if (k === 'enter' || k === ' ') { e.preventDefault(); start(); } return; } if (k === 'escape') UI.close(); if (k === ' ' || k === 'enter') { e.preventDefault(); if (e.repeat || UI.busy()) return; if (play.rev) play.skip(); else $('roll').click(); } });
  on(window, 'keyup', e => { keys[e.key.toLowerCase()] = 0; }); on(window, 'blur', () => { for (const k in keys) keys[k] = 0; release(); });
  let hid = 0; on(document, 'visibilitychange', () => { last = 0; if (!started || edit) return; if (document.hidden) { hid = Date.now(); P.touch(); P.save(); } else if (hid) { const h = hid; hid = 0; if (Date.now() - h > 120000 && !UI.busy() && !play.rev && !awayC) { S.last = h; welcome(); } } }); on(window, 'pagehide', () => { if (started && !edit) { P.touch(); P.save(); } });

  let last = 0, auto = 0;
  function tick(dt) {
    play.keys[0] = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0); play.keys[1] = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0); play.turn = (keys.e ? 1 : 0) - (keys.q ? 1 : 0); play.paused = UI.busy() || edit; if (UI.busy() && (drag || look)) release();
    const n = Math.max(1, Math.ceil(dt / .05)); for (let i = 0; i < n; i++) { if (i) view.herd.begin(); play.update(dt / n); } if (!edit) reels.tick(dt); if (play.rev) { UI.revTick(play.rev); if (S.auto && play.rev.open && play.rev.out > 2) play.endRev(); } view.calm = UI.busy() && !play.rev; view.draw(dt); if (edit) return;
    if (S.auto && !reels.on && !play.rev && P.up('auto')) { auto += dt; if (auto > .35) { auto = 0; roll(); } } UI.tick(dt, play.me, reels.on && !reels.hidden); P.saveTick(dt);
  }
  // Slow phones get longer steps, split so nothing jumps through walls: the game keeps its real speed at low frame rates
  function loop(now) { if (ac.signal.aborted) return; const ms = last ? now - last : 0; last = now; tick(Math.min(.11, ms / 1000)); if (!edit) view.pace(ms); frame = requestAnimationFrame(loop); }
  if (window.__dev) window.__g = { P, view, play, reels, UI, tick, roll, get S() { return P.S; }, freeze: () => cancelAnimationFrame(frame) };
  if (edit) { started = true; frame = requestAnimationFrame(loop); return; }
  step(); await paint(); view.warmUp([...SPECIES.slice(0, 12).map((q, i) => 's:' + i + ':0'), ...FITS.map(f => 'h:' + f.id)]); step(); await paint(); tick(.016); step(); await paint(); if (ac.signal.aborted) return; bar.style.width = '100%'; setTimeout(() => { $('prog').hidden = true; playB.hidden = false; }, 250);
  // The neighbour islands are finished while the title screen is up
  (function idle() { if (!started && !ac.signal.aborted && view.idle()) setTimeout(idle, 16); })();
  function start() { if (started || playB.hidden) return; started = true; unlock(); fx.click(); hap('success'); boot.className = 'off'; setTimeout(() => { boot.hidden = true; }, 420); last = 0; frame = requestAnimationFrame(loop); tune(); UI.hud(1); UI.banner(ZONES[play.cur].name, ZONES[play.cur].tint); if (S.rolls) welcome(); else S.last = Date.now(); }
  on(playB, 'click', start);
}
window.run = run;
