// Crownstead: hold a palisade town against marching hordes, gather their gold, raise towers and march to new realms.
// This file is the boot, input, main loop and event wiring. Rules are in src/sim.js, drawing in src/view.js.
import { REALMS, TOWERS, fmt } from './src/data.js';
import * as P from './src/save.js';
import { Sim } from './src/sim.js';
import { View, toGround, foeShot } from './src/view.js';
import * as UI from './src/ui.js';
import { fx, initAudio, unlock, song } from './src/audio.js';

let stop = null;
async function run(mode) {
  if (stop) stop();
  const edit = mode === 'edit', G = window.gameConfig, ac = new AbortController(), on = (el, n, f, o) => el.addEventListener(n, e => { if (!ac.signal.aborted) f(e); }, o), $ = id => document.getElementById(id), app = $('app'), cv = $('cv'), fade = $('fade'), hap = e => { if (lib.haptics) lib.haptics.play(e); };
  let view = null, frame = 0; stop = () => { ac.abort(); cancelAnimationFrame(frame); if (view) view.dispose(); };
  const capes = ['#2f6fe0', '#c3263a', '#2f9a4a', '#8a4be0', '#ff9a2e', '#2a2f4a'];
  lib.showGameParameters({ name: 'Crownstead', params: { 'King colour': { key: 'kingCape', type: 'color', onChange: v => { G.kingCape = v; if (view) { view.cape = v; view.hero(); } } }, 'Horde size': { key: 'hordeSize', type: 'slider', min: .5, max: 1.5, step: .1 }, 'Horde strength': { key: 'hordeStrength', type: 'slider', min: .5, max: 2, step: .1 }, 'King speed': { key: 'kingSpeed', type: 'slider', min: .7, max: 1.5, step: .05 }, 'Tower power': { key: 'towerPower', type: 'slider', min: .5, max: 2, step: .1 }, 'Coins earned': { key: 'coinScale', type: 'slider', min: .5, max: 3, step: .1 } } });
  // The platform frame is 720 x 1280; scale only when shown in another size
  const fit = () => { const s = Math.min(innerWidth / 720, innerHeight / 1280); app.style.transform = Math.abs(s - 1) < .002 ? '' : `scale(${s})`; }; fit(); on(window, 'resize', fit);
  fade.className = 'off'; if (!fade.querySelector('.ic')) fade.insertAdjacentHTML('afterbegin', UI.ic('gear')); const title = fade.lastChild;
  // Loading screen: key art, a bar that follows real work, then a Play button (its tap also unlocks sound)
  const boot = $('boot'), bar = $('prog').firstElementChild, art = $('art'), playB = $('play'), src = k => (lib.getAsset(k) || {}).url; boot.className = edit ? 'off' : ''; boot.style.display = edit ? 'none' : 'block'; playB.style.display = 'none'; $('prog').style.display = $('pct').style.display = 'block'; bar.style.width = '4%';
  const total = 10; let done = 0; const tickBar = v => { if (ac.signal.aborted) return v; done++; bar.style.width = Math.min(100, 4 + done / total * 96) + '%'; return v; }, wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]).then(tickBar), image = k => new Promise(r => { const u = src(k); if (!u) return r(); const i = new Image(); i.onload = i.onerror = r; i.src = u; }), paint = () => new Promise(r => setTimeout(r, 0));
  const pic = image('splash').then(() => { if (src('splash')) { art.style.backgroundImage = `url('${src('splash')}')`; art.className = 'on'; } });
  // Only the font and the main icons are waited for; menu icons and sounds follow while the player looks at the Play button
  const files = Promise.all([wait(pic, 1800), wait(document.fonts && document.fonts.load ? document.fonts.load('40px "Lilita One"') : 0, 2000), wait(image('icons'), 5000)]);
  await P.load(!edit).then(tickBar); if (ac.signal.aborted) return; await paint();
  const S = P.S; P.newDay(); let sim, moved = 0, idle = 0, dayT = 0, rankT = 0, cashSum = 0, cashT = 0, busy = false, wasReady = false, won = null, joy = null; const cheer = {};

  const near = (x, z) => Math.max(0, 1 - Math.hypot(x - view.look.x, z - view.look.z) / 19);
  const emit = (k, d) => {
    view.on(k, d); const p = sim.p;
    if (k === 'coin') { fx.coin(); cashSum += d.v; } if (k === 'loot') { fx.coin(); cashSum += d.n; } if (k === 'loose') { fx.loose(); hap('tick'); } if (k === 'pierce') fx.pierce();
    if (k === 'kill') { fx.kill(near(d.e.x, d.e.z)); if (d.e.F.big === 1) { fx.thud(near(d.e.x, d.e.z)); hap('tap'); } } if (k === 'crit') { fx.crit(); UI.float(d.e.x, 1.8 + (d.e.F.big || 0), d.e.z, fmt(d.d) + '!', '#ffb02e', 1.05); }
    if (k === 'fire') fx.fire(d.k, near(d.x, d.z)); if (k === 'arrow') fx.arrow(near(d.x, d.z)); if (k === 'land') { const v = near(d.tx, d.tz); if (d.k === 'bomb' || d.k === 'boulder' || d.k === 'meteor') fx.boom(v); if (d.k === 'ice') fx.ice(v * .6); if (d.k === 'dart') fx.chop(v); if (d.k === 'drop') fx.boom(v * .7); } if (k === 'boom') fx.boom(near(d.x, d.z)); if (k === 'thud') fx.thud(near(d.x, d.z)); if (k === 'lob') fx.lob(near(d.x, d.z)); if (k === 'drum') fx.drum(near(d.x, d.z)); if (k === 'popup') fx.thud(near(d.x, d.z)); if (k === 'impact') { fx.boom(near(d.x, d.z)); hap('thud'); } if (k === 'cast' && (d.k === 'roar' || d.k === 'summon')) fx.roar();
    if (k === 'hurt') { fx.hurt(); hap('tap'); } if (k === 'down') { fx.down(); hap('error'); UI.toast('Knocked out!'); } if (k === 'rise') fx.ready();
    if (k === 'pay') fx.pay(d.f); if (k === 'build') { fx.build(); hap('success'); UI.toast(d.name + (d.k === 'renown' ? ' ' + sim.st.ren : d.l > 1 ? ' ' + 'I'.repeat(Math.min(3, d.l)) : '')); P.save(); } if (k === 'decree') { UI.toast(d.name, d.text); fx.level(); P.save(); }
    if (k === 'choice') setTimeout(() => { if (!ac.signal.aborted && sim.choice === d) UI.choose(d, i => { sim.choose(i); if (won) { const w = won; won = null; setTimeout(() => { if (!ac.signal.aborted) UI.victory(w, S.realm, next(), share); }, 700); } }); }, d.k === 'tower' ? 60 : 900);
    if (k === 'wave') { const b = REALMS[sim.r]; if (d.k === 'boss') { fx.boss(); song('music_boss'); hap('warning'); UI.toast(b.boss.name, 'Dodge the red circles'); } else if (d.k) { fx.boss(); hap('warning'); UI.toast(b.cap + ' Captain'); } else { fx.wave(); if (d.road !== undefined) UI.toast('New road!', 'Guard another gate'); if (d.debut) { UI.toast(d.band.n + '!', d.band.tip, foeShot(d.band.k, sim.r)); hap('warning'); } else if (d.road === undefined) UI.toast('Wave ' + d.w, d.w > 1 ? d.band.n : ''); if (d.band.k === 'rider') fx.howl(); if (d.band.k === 'drummer') fx.drum(1); } }
    if (k === 'clear') { fx.clear(); hap('success'); if (d.k === 'boss') song(tune()); else UI.toast('Wave clear!', d.k ? UI.rubies(2) : ''); P.save(); }
    if (k === 'level') { fx.level(); hap('success'); UI.toast('Level ' + d.lvl, UI.rubies(d.rubies)); } if (k === 'star') { fx.win(); UI.toast('★'.repeat(d.n) + ' ' + sim.R.name, UI.rubies(d.rubies)); } if (k === 'order') { fx.level(); UI.toast('Order ready!'); }
    if (k === 'bossDown') { fx.win(); hap('success'); won = d; P.save(); } if (k === 'captainDown') { fx.win(); hap('success'); } if (k === 'repair') { fx.build(); if (d.worn.length) UI.toast('Walls rebuilt!'); } if (k === 'away') { fx.breach(); UI.toast('Your town needs you!', 'Towers weaken without you'); } if (k === 'breach') { fx.breach(); hap('error'); UI.toast('Barricade down!'); } if (k === 'rebuilt') { fx.build(); UI.float(p.x, 2.6, p.z, 'Mended!', '#7fe0ff'); }
    if (k === 'fall') { fx.fail(); hap('error'); song(tune()); UI.toast('The hall fell!', 'The wave starts again'); P.save(); } if (k === 'skill') { fx.skill(d.k); hap('success'); S.tip = 1; } if (k === 'bless') { fx.level(); hap('success'); UI.toast('Moon blessing', 'Faster towers'); } if (k === 'mount') { fx.ready(); hap('success'); UI.toast('Giddy up!'); }
  };
  const tune = () => REALMS[S.realm].night ? 'music_dusk' : 'music_day', next = () => S.realm + 1 < REALMS.length && (S.realm + 1 < S.realms.length || S.realms[S.realms.length - 1].boss) ? () => travel(S.realm + 1) : null;
  const enter = i => { S.realm = i; won = null; wasReady = false; idle = 0; sim = new Sim(i, emit); view.load(sim); song(tune()); UI.resetHud(); };
  // The first realm is built in slices, so the picture and the bar keep moving on a slow phone
  const first = async () => { sim = new Sim(S.realm, emit); for (const s of view.steps(sim)) { tickBar(); await paint(); if (ac.signal.aborted) return; } song(tune()); UI.resetHud(); };
  // What lies in the chest, on the mine pile and on the ground comes along
  const travel = i => { if (busy || i > S.realms.length || (i === S.realms.length && !S.realms[i - 1].boss)) return; S.cash += sim.chest + sim.pile + sim.coins.reduce((a, c) => a + c.v, 0) + sim.squires.reduce((a, c) => a + c.load, 0); const isNew = i === S.realms.length; if (isNew) S.realms.push(P.newRealm()); title.textContent = REALMS[i].name; fade.className = ''; busy = true; setTimeout(() => { if (ac.signal.aborted) return; enter(i); P.touch(); P.save(); setTimeout(() => { fade.className = 'off'; busy = false; UI.toast(REALMS[i].name); }, 150); }, 520); };
  function share(r) { const R = REALMS[r], c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, R.grass); g.addColorStop(1, R.dark); x.fillStyle = g; x.fillRect(0, 0, 720, 1080); x.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(360, 500); x.arc(360, 500, 900, i * .5236, i * .5236 + .26); x.fill(); } x.drawImage(foeShot('boss', r), 40, 180, 640, 640); x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = '#1d2a4a'; const t = (s, y, z, f) => { x.font = z + 'px "Lilita One","Arial Black",sans-serif'; x.lineWidth = z / 5; x.strokeText(s, 360, y); x.fillStyle = f; x.fillText(s, 360, y); }; t('I beat', 110, 60, '#fff'); t(R.boss.name, 190, 84, '#ffe27a'); t('Crownstead', 980, 96, '#fff'); lib.share({ image: c, title: 'I beat ' + R.boss.name + '!', description: 'Can your town hold the horde?' }).catch(() => {}); }

  view = new View(cv, G.kingCape); view.resize(720, 1280); const actions = { stop: () => { joy = null; UI.stick(); }, closed: () => {}, outfit: () => view.hero(), travel, sim: () => sim, skill: () => { unlock(); if (started && !UI.paused() && !busy && !sim.skill()) fx.no(); } }; UI.mount(actions, edit); await first(); if (ac.signal.aborted) return; tickBar();

  // Input: drag anywhere for a floating stick, or WASD / arrows; Space uses the royal power
  const keys = {}, at = e => { const r = app.getBoundingClientRect(); return [(e.clientX - r.left) * 720 / r.width, (e.clientY - r.top) * 1280 / r.height]; };
  on(cv, 'pointerdown', e => { unlock(); if (UI.paused()) return; const [x, y] = at(e); joy = { id: e.pointerId, x, y, dx: 0, dy: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (q) { /* pointer already gone */ } if (!edit) UI.stick(x, y, 0, 0); });
  on(cv, 'pointermove', e => { if (!joy || e.pointerId !== joy.id) return; const [x, y] = at(e); let dx = (x - joy.x) / 70, dy = (y - joy.y) / 70; const m = Math.hypot(dx, dy); if (m > 1) { joy.x = x - dx / m * 70; joy.y = y - dy / m * 70; dx /= m; dy /= m; } joy.dx = dx; joy.dy = dy; if (!edit) UI.stick(joy.x, joy.y, dx, dy); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(cv, n, e => { if (!joy || e.pointerId !== joy.id) return; if (edit && Math.hypot(joy.dx, joy.dy) < .15 && n === 'pointerup') { G.kingCape = capes[(capes.indexOf(G.kingCape) + 1) % capes.length]; view.cape = G.kingCape; view.hero(); } joy = null; UI.stick(); });
  on(window, 'pointerdown', unlock); on(window, 'keydown', e => { keys[e.key.toLowerCase()] = 1; unlock(); if (e.key === 'Escape') UI.close(); if (e.key === ' ' && !e.repeat && started && !edit) actions.skill(); if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault(); }); on(window, 'keyup', e => { keys[e.key.toLowerCase()] = 0; }); on(window, 'blur', () => { for (const k in keys) keys[k] = 0; joy = null; UI.stick(); });
  let warmT = 0, hidAt = 0, started = edit, last = 0; if (!edit) P.holdClock(true); const welcome = () => { P.newDay(); const r = P.awayPay(); if (r.sec > 180 && r.cash > 0) { P.holdClock(true); UI.away(r, () => { P.holdClock(false); S.last = Date.now(); P.touch(); P.save(); }); } else { P.holdClock(false); S.last = Date.now(); } };
  on(document, 'visibilitychange', () => { last = 0; if (!started || edit) return; if (document.hidden) { hidAt = Date.now(); P.touch(); P.save(); } else if (hidAt && Date.now() - hidAt > 180000 && !UI.paused()) { S.last = hidAt; welcome(); } }); on(window, 'pagehide', () => { if (started) { P.touch(); P.save(); } });

  function tick(dt) {
    let kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), ky = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); const km = Math.hypot(kx, ky); if (km) { kx /= km; ky /= km; } else if (joy) { kx = joy.dx; ky = joy.dy; }
    const [mx, mz] = toGround(kx, ky), p = sim.p;
    if (edit) { p.x = Math.max(-22, Math.min(22, p.x + mx * dt * 9)); p.z = Math.max(-22, Math.min(22, p.z + mz * dt * 9)); p.dir = .5; view.draw(dt, null, true); return; }
    const pause = UI.paused() || busy; if (!pause) { sim.step(dt, mx, mz); if (p.moving) { moved += dt; idle = 0; } else idle += dt; for (const t of sim.towers) { if (t.rally > .6 && !cheer[t.id] && sim.on) { cheer[t.id] = sim.t + 14; UI.float(t.x, 5.4, t.z, 'RALLY!', '#ffe27a', 1.15); fx.rally(); } if (t.rally < .1 && cheer[t.id] < sim.t) cheer[t.id] = 0; } }
    // The guide stays on through the first purchases, then only helps when the player stands idle or can afford something
    const learn = S.realms.length === 1 && sim.st.b.filter(b => b).length < 5, g = pause ? null : sim.guide(), show = g && g.k !== 'rest' && (learn || idle > 4 || g.k === 'pay'); UI.hint(moved < .5 && !S.kills && !pause);
    const ready = sim.charge >= 1; if (ready && !wasReady) { fx.ready(); hap('tap'); } wasReady = ready; UI.nudge(ready && !S.tip);
    if (started && warmT++ % 5 === 0) view.warm(); view.draw(dt, show && !(g.k === 'fight' && Math.hypot(g.at[0] - p.x, g.at[1] - p.z) < 3) ? g : null, false); UI.hud(sim, view, dt); view.tune(dt); cashT -= dt; if (cashSum >= 1 && cashT <= 0) { UI.float(p.x, 4, p.z, '+' + fmt(cashSum), '#ffe27a', .95); cashSum = 0; cashT = .55; }
    if (!pause) P.saveTick(dt); if ((dayT += dt) > 30) { dayT = 0; if (P.newDay()) UI.toast('New day!'); } if ((rankT += dt) > 150 && S.kills > S.best) { rankT = 0; S.best = S.kills; try { lib.addPlayerScoreToLeaderboard(S.kills).catch(() => {}); } catch (e) { /* no board outside the platform */ } }
  }
  function loop(now) { if (ac.signal.aborted) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; tick(dt); frame = requestAnimationFrame(loop); }
  if (window.__dev) window.__pc = { P, view, UI, get sim() { return sim; }, tick, travel, enter };
  if (edit) { frame = requestAnimationFrame(loop); return; }
  // One hidden frame compiles the shaders, so the first second of play is smooth
  await files; if (ac.signal.aborted) return; busy = true; tick(0); busy = false; $('prog').style.display = $('pct').style.display = 'none'; playB.style.display = 'block';
  // Behind the Play button: pad pictures, the first enemies, menu icons, sounds
  const ready = () => { if (ac.signal.aborted || started) return; if (view.warm()) setTimeout(ready, 12); }; setTimeout(() => { if (ac.signal.aborted) return; initAudio(ac.signal); image('gear_icons'); image('decree_icons'); ready(); }, 60);
  const start = () => { if (started || playB.style.display !== 'block') return; started = true; unlock(); fx.pick(); hap('success'); boot.className = 'off'; setTimeout(() => { boot.style.display = 'none'; }, 450); last = 0; frame = requestAnimationFrame(loop); welcome(); if (!UI.paused()) UI.toast(REALMS[S.realm].name); };
  on(playB, 'click', start); on(window, 'keydown', e => { if (e.key === 'Enter') start(); });
}
window.run = run;
