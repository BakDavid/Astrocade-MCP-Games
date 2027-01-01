// Reef Rumble: raise nests, hatch a sea-creature army and push the rival clan off the reef.
// This file is the boot, input, main loop and event wiring. Rules are in src/sim.js, drawing in src/view.js.
import { UNITS, TYPES, LEVELS, SPELLS, CHAMPS, REEFS, makeLevel, makeRival, HATS } from './src/data.js';
import * as P from './src/save.js';
import { Sim } from './src/sim.js';
import { View } from './src/view.js';
import * as UI from './src/ui.js';
import { fx, initAudio, unlock, song } from './src/audio.js';

let stop = null;
async function run(mode) {
  if (stop) stop(); const edit = mode === 'edit', G = window.gameConfig || {}, ac = new AbortController(), on = (el, n, f, o) => el.addEventListener(n, e => { if (!ac.signal.aborted) f(e); }, o), $ = id => document.getElementById(id), app = $('app'), cv = $('cv'), hap = e => { if (lib.haptics) lib.haptics.play(e); };
  let view = null, frame = 0; stop = () => { ac.abort(); cancelAnimationFrame(frame); if (view) view.dispose(); };
  lib.showGameParameters({ name: 'Reef Rumble', params: { 'Clan colour': { key: 'clanColor', type: 'color', onChange: v => { G.clanColor = v; if (view) { view.red = v; if (demo) menuScene(0); } } }, 'Rival strength': { key: 'rivalPower', type: 'slider', min: .5, max: 2, step: .05 }, 'Pearls dug': { key: 'pearlRate', type: 'slider', min: .5, max: 2, step: .1 }, 'Gems won': { key: 'gemScale', type: 'slider', min: .5, max: 3, step: .1 } } });
  const fit = () => { const s = Math.min(innerWidth / 720, innerHeight / 1280); app.style.transform = Math.abs(s - 1) < .002 ? '' : `scale(${s})`; if (view) view.resize(s); }; fit(); on(window, 'resize', fit);
  // Loading: key art, a bar that follows real work, then Play (its tap also unlocks sound)
  const boot = $('boot'), bar = $('prog').firstElementChild, playB = $('play'), src = k => (lib.getAsset(k) || {}).url; boot.className = edit ? 'off' : ''; boot.style.display = edit ? 'none' : 'block'; playB.style.display = 'none'; $('prog').style.display = 'block'; let done = 0; const tick0 = v => { done++; bar.style.width = Math.min(100, 4 + done / 7 * 96) + '%'; return v; }, wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]).then(tick0), image = k => new Promise(r => { const u = src(k); if (!u) return r(); const i = new Image(); i.onload = i.onerror = r; i.src = u; }), paint = () => new Promise(r => setTimeout(r, 30));
  wait(image('splash'), 9000).then(() => { if (src('splash')) { $('art').style.backgroundImage = `url('${src('splash')}')`; $('art').className = 'on'; } });
  await Promise.all([P.load(!edit).then(tick0), wait(document.fonts && document.fonts.load ? document.fonts.load('40px "Lilita One"') : 0, 2500), wait(image('icons'), 6000), wait(image('spells'), 6000), wait(image('ups'), 6000)]); if (ac.signal.aborted) return; await paint(); initAudio(ac.signal);

  let sim = null, demo = true, L = null, sel = -1, aim = null, drag = null, ended = 0, cheer = 0, busy = false, choiceT = 0, started = edit, last = 0, tut = {};
  const emit = (k, d) => {
    if (!view || view.sim !== sim && k !== 'x') return; view.on(k, d); if (demo) return; const mine = d && d.s === 0;
    if (k === 'pearl') { fx.coin(); UI.float(d.x, 2.6, d.z, '+' + Math.round(d.n), '#fff4fb', .8); } if (k === 'build') { fx.build(); if (mine) hap('tap'); } if (k === 'adapt' && d.s === 1) { fx.horn(); UI.toast('Rival adapts!', UNITS[d.k].n + ' nest: ' + TYPES[UNITS[d.k].c].n); } if (k === 'hatch' && mine) fx.pop(1); if (k === 'shoot') { if (d.k === 'bubble') fx.bub(.8); else if (d.k === 'spine') fx.spine(.8); else fx.lob(.9); }
    if (k === 'hit' && !d.u.bld) { fx.hit(.5); if (d.by === 0 && d.edge > 1 && Math.random() < .3) UI.float(d.u.x, d.u.y + 1.4, d.u.z, Math.round(d.n) + '!', '#a9ff6a', .85); else if (d.by === 0 && d.n > 45) UI.float(d.u.x, d.u.y + 1.4, d.u.z, Math.round(d.n) + '', '#ffe14d', .85); } if (k === 'die') { fx.die(.8); if (d.champ) { fx.raze(.7); hap('thud'); if (d.s) UI.toast('Champion down!'); } } if (k === 'boom') fx.boom(d.k === 'puffer' ? .8 : d.k === 'urchin' ? .7 : .35); if (k === 'slam') fx.slam(); if (k === 'ram') fx.ram(); if (k === 'zap') fx.zap(.8); if (k === 'bolt') fx.zap(1.6); if (k === 'mend') fx.mend(); if (k === 'geyser') { fx.boom(1); hap('thud'); }
    if (k === 'cast') { fx.cast(d.k); if (!mine) UI.toast(SPELLS[d.k].n + '!'); } if (k === 'champ') { fx.champ(); hap('thud'); UI.toast(CHAMPS[d.ci].n + '!'); } if (k === 'ready' && d.s === 0) { fx.ready(); hap('tick'); }
    if (k === 'raze' && view.cine) { fx.strain(); hap('thud'); UI.closePanel(); UI.film(true); } else if (k === 'raze') { fx.raze(1); hap('thud'); if (d.kind !== 'hall') UI.toast(d.s ? 'Smashed!' : 'Nest lost!', d.s ? '+35 pearls' : ''); if (d.s === 0 && d.kind === 'tower') UI.toast('Cannon lost!'); } if (k === 'clam') { fx.clam(); UI.toast('Giant pearl!'); } if (k === 'claim') { fx.claim(); if (d.s === 0) { hap('success'); UI.float(d.c.x, 2, d.c.z, '+45', '#ffe14d', 1.4); } else UI.toast('They took the pearl'); } if (k === 'cannon' && d.own >= 0) { fx.horn(); UI.toast(d.own ? 'Cannon captured!' : 'The cannon is yours!'); } if (k === 'rip') { fx.rip(); UI.toast('Riptide!', 'The weaker army loses its castle'); hap('warning'); } if (k === 'vent') fx.pop(1); if (k === 'flow') UI.toast(d > 0 ? 'The current helps you' : 'The current turns');
    if (k === 'choice' && d.s === 0) { choiceT = .25; } if (k === 'over') { ended = view.cine ? 5.6 : 2.2; UI.closePanel(); UI.hand(); sel = -1; if (d === 1 && view.cine) cheer = 3.35; else if (d === 1) { fx.win(); hap('success'); UI.toast('Victory!'); } else { fx.fail(); hap('error'); UI.toast('The castle fell'); } }
  };
  // Weak phones start in the light look: little memory, very few cores, or found too slow last time
  const light = !!P.S.lite || /[?&]lite/.test(location.search) || (navigator.maxTouchPoints > 0 && (navigator.deviceMemory || 8) <= 4) || (navigator.hardwareConcurrency || 8) <= 2; view = new View(cv, light); app.classList.toggle('lite', light); view.onLite = () => { P.S.lite = 1; P.touch(); app.classList.add('lite'); }; if (G.clanColor) view.red = G.clanColor; fit();
  // Behind the menus two clans fight on their own
  view.cue = (k, n) => { if (k === 'crack') { fx.crack(n); hap('tick'); } else { fx.finale(); hap('error'); UI.flash(); } };
  // Each reef keeps its fight, so coming back to it is instant. warmUp does the slow work in small steps
  const fights = {}, menuHats = () => [P.S.hat, 'none'];
  function* warmUp(r) {
    if (!fights[r]) { const l = makeLevel(Math.min(LEVELS - 1, r * 8 + 5)); l.reef = r; l.col = REEFS[r].team; l.boss = false; l.slots = 4; const me = { ...P.army(), deck: ['crab', 'shrimp', 'turtle', 'manta', 'lobster'], lvl: () => l.power, hall: 9, spells: [], champ: 0, champMul: l.power }; let s = null; s = new Sim(l, me, (k, d) => { if (s === sim) emit(k, d); }); s.sides[1].hall.hp = s.sides[1].hall.mhp *= 9; s.brain[0] = { t: 0, pick: .5, cast: 5, wit: .9 }; for (const S of s.sides) S.pearls = 420; for (let i = 0; i < 260; i++) { s.step(.1); if (i % 6 === 5) yield; } fights[r] = s; }
    yield* view.prep(fights[r], menuHats());
  }
  let job = null, idle = null, idleT = 0;
  const veil = $('veil'), arrive = r => { demo = true; view.film = false; sim = fights[r]; view.load(sim, menuHats()); view.zoom = 0; idleT = .5; idle = null; };
  const menuScene = r => { job = null; veil.className = ''; if (view.wish || (fights[r] && (fights[r].over || fights[r].t > 190))) delete fights[r]; for (const s of warmUp(r)) { /* all at once under the curtain */ } arrive(r); song('music_menu'); };
  // On the map the title changes at once, the water closes over the old reef and opens when the next one is ready
  const travel = r => { idle = null; if (fights[r] && (fights[r].over || fights[r].t > 190)) delete fights[r]; veil.style.backgroundColor = REEFS[r].deep; veil.className = 'on'; job = { r, it: warmUp(r), t: performance.now() + 160 }; };
  // Runs steps until the time is used up. True when finished
  const work = (it, ms) => { const end = performance.now() + ms; do { if (it.next().done) return true; } while (performance.now() < end); return false; };
  const swap = f => { if (busy) return; busy = true; $('fade').className = 'on'; setTimeout(() => { if (ac.signal.aborted) return; f(); setTimeout(() => { $('fade').className = ''; busy = false; last = 0; }, 60); }, 300); };
  const begin = n => { L = n < 0 ? makeRival(P.S.tr, P.S.fights * 13 + 7) : makeLevel(n); if (n === 0 && !P.S.wins) L.hall = .42; L.power *= (G.rivalPower || 1) * (L.league ? 1 : P.mercy(n)); job = idle = null; veil.className = ''; const me = P.army(); if (n === 0) me.spells = ['geyser']; me.dig *= G.pearlRate || 1; if (n === 0 && !P.S.wins) me.start = 10; demo = false; view.film = true; ended = cheer = 0; sel = -1; aim = drag = null; choiceT = 0; tut = {}; const rh = L.n > 4 ? HATS[1 + (L.n * 3 + L.seed) % (HATS.length - 1)].id : 'none'; sim = new Sim(L, me, emit); view.load(sim, [P.S.hat, rh]); UI.battle(sim, view); song(L.boss ? 'music_boss' : 'music_battle'); UI.toast(L.league ? L.name : L.boss ? L.name : 'Level ' + (L.n + 1), L.boss ? 'Reef chief' : L.league ? 'League battle' : L.name); if (L.n !== 0 && !(P.S.tut & 8)) UI.ringCard(() => { P.S.tut |= 8; P.touch(); }); };
  UI.mount({ fight: n => swap(() => begin(n)), home: () => swap(() => { UI.home(true); menuScene(UI.homeReef()); }), reef: travel, quit: () => { sim.over = 2; finish(); } }); tick0();
  const finish = () => { ended = 0; const r = P.result(L, sim); UI.results(L, r, sim); };

  // Input. Powers: drag from the button onto the reef, or tap the button and then the reef. Pads: tap
  const at = e => { const r = app.getBoundingClientRect(); return [(e.clientX - r.left) * 720 / r.width, (e.clientY - r.top) * 1280 / r.height]; }, radius = j => j === 9 ? 1.8 : SPELLS[sim.sides[0].o.spells[j]].r, ready = j => { const S = sim.sides[0]; return j === 9 ? S.o.champ >= 0 && S.champCd <= 0 : j < S.cds.length && S.cds[j] <= 0; };
  const target = (x, y) => { let [gx, gz] = view.ground(x, y); gx = Math.max(-6.4, Math.min(6.4, gx)); gz = Math.max(-12, Math.min(12, gz)); if (sel === 9) gz = Math.max(1, gz); return { x: gx, z: gz, r: radius(sel), c: sel === 9 ? '#ffe14d' : SPELLS[sim.sides[0].o.spells[sel]].col }; };
  const fire = a => { const ok = sel === 9 ? sim.callChamp(0, a.x, a.z) : sim.cast(0, sel, a.x, a.z); if (ok) { hap('thud'); P.S.tut |= sel === 9 ? 4 : 2; } sel = -1; aim = null; };
  on(app, 'pointerdown', e => {
    unlock(); if (!demo && view.cine && view.cine.t > .7 && ended > .3 && !UI.shaded()) { ended = .01; return; } if (demo || !sim || sim.over || UI.shaded() || busy || edit) return; if (view.zoom > 0) { view.zoom = Math.min(view.zoom, .02); view.draw(.03); UI.hud(sim, view, .2, sel); } const [x, y] = at(e), sp = e.target.closest && e.target.closest('.sp'); if (sp) { const j = +sp.id.slice(1); UI.closePanel(); if (!ready(j)) { fx.no(); return; } fx.click(); if (sel === j) { sel = -1; aim = null; return; } sel = j; drag = { id: e.pointerId, x, y, far: false }; try { app.setPointerCapture(e.pointerId); } catch (q) { /* pointer gone */ } return; }
    if (e.target !== cv) return; if (sel >= 0) { aim = target(x, y); drag = { id: e.pointerId, x, y, far: true }; return; } const t = UI.tagAt(view, x, y); if (t) UI.pad(sim, t); else UI.closePanel();
  });
  on(app, 'pointermove', e => { if (!drag || e.pointerId !== drag.id || sel < 0 || !sim) return; const [x, y] = at(e); if (Math.hypot(x - drag.x, y - drag.y) > 40) drag.far = true; if (drag.far) aim = y < 1100 ? target(x, y - (e.pointerType === 'touch' ? 40 : 0)) : null; });
  on(app, 'pointerup', e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (sel < 0 || !sim || sim.over || UI.shaded()) { aim = null; return; } if (d.far) { if (aim) fire(aim); else sel = -1; aim = null; } }); on(app, 'pointercancel', () => { drag = null; aim = null; sel = -1; });
  on(window, 'keydown', e => { unlock(); if (demo || !sim || sim.over || UI.shaded()) return; const j = { 1: 0, 2: 1, 3: 9 }[e.key]; if (j !== undefined && ready(j)) { sel = sel === j ? -1 : j; aim = null; } if (e.key === ' ') { sim.sides[0].hold = !sim.sides[0].hold; fx.horn(); e.preventDefault(); } if (e.key === 'Escape') { if (sel >= 0) { sel = -1; aim = null; } else UI.pause(); } }); on(cv, 'pointermove', e => { if (sel >= 0 && !drag && e.pointerType === 'mouse' && sim) aim = target(...at(e)); });
  on(document, 'visibilitychange', () => { last = 0; if (document.hidden) { P.save(); if (!demo && sim && !sim.over && started && !UI.shaded()) UI.pause(); } }); on(window, 'pagehide', () => P.save());

  // First battle: a hand points at the next useful tap, then stays away
  function guide() {
    const S = sim.sides[0]; if (L.n > 2 || sim.over || UI.shaded() || view.zoom > 0) return UI.hand(); const p = $('panel'), mid = e => { const r = e.getBoundingClientRect(), a = app.getBoundingClientRect(), k = 720 / a.width; return [(r.left + r.width / 2 - a.left) * k, (r.top + r.height * .6 - a.top) * k]; };
    if (L.n === 0) { if (p) { const b = p.querySelector('.nx') ? p.querySelector('.go:not(.off)') : p.querySelector('.bc .good:not(.no)') || p.querySelector('.bc button:not(.no):not(.poor)') || p.querySelector('.bc button:not(.no)'); if (b) return UI.hand(...mid(b)); return UI.hand(); } if (S.built === 0 && S.pearls >= 60) { const t = UI.tagOf(t => !t.q.b && !t.tower && t.q.x > 0 && t.q.z < 9); if (t) return UI.hand(...view.at(t.q.x, 0, t.q.z)); } if (!(P.S.tut & 2) && S.cds[0] <= 0) { const f = sim.units.filter(u => u.s === 1 && u.z > -7)[0]; if (f && sel < 0) { const [x, y] = view.at(f.x, 0, f.z); return UI.hand(334, 1200, x - 334, y - 1200); } } if (S.built > 0 && sim.t > 12 && !S.nests.some(q => q.b && q.b.l > 1)) { const t = UI.tagOf(t => t.q.b && t.q.b.kind === 'nest' && S.pearls >= sim.costUp(t.q.b)); if (t) return UI.hand(...view.at(t.q.x, .8, t.q.z)); } }
    if (L.n === 2 && !(P.S.tut & 4) && S.o.champ >= 0 && S.champCd <= 0 && sel < 0) return UI.hand(630, 1200, -270, -480); UI.hand();
  }
  function tick(dt) {
    if (edit) { sim.step(dt); view.draw(dt); return; } if (!sim) return; if (demo) {
      if (job) { const shut = performance.now() >= job.t; if (!job.done) job.done = work(job.it, shut ? 14 : 4); if (job.done && shut) { arrive(job.r); job = null; view.draw(0); veil.className = ''; } return; }
      if ($('page').style.display === 'block') return; sim.step(dt); if (sim.over || sim.t > 190) { travel(UI.homeReef()); return; } view.draw(dt); if (!view.lite) view.tune(dt);
      // Spare moments prepare the reefs next door
      if (!UI.shaded() && (idleT -= dt) <= 0) { if (!idle) { const h = UI.homeReef(), n = [h + 1, h - 1].find(q => REEFS[q] && !(fights[q] && fights[q].ready)); if (n === undefined) { idleT = 9; return; } idle = { n, it: warmUp(n) }; } if (work(idle.it, 2)) { fights[idle.n].ready = 1; idle = null; } }
      return;
    }
    const halt = UI.shaded() || busy; let k = 1; if (UI.panelOpen()) k = .25; if (sel >= 0) k = .45; if (sim.over) k = .4; if (view.zoom > 0) k = 0;
    if (!halt) { sim.step(dt * k); if (sim.sides[0].choice && !sim.over && (choiceT -= dt) <= 0) UI.choose(sim, sim.sides[0], i => sim.take(sim.sides[0], i)); if (cheer > 0 && (cheer -= dt) <= 0) { fx.win(); hap('success'); UI.toast('Victory!'); } if (ended > 0 && (ended -= dt) <= 0) finish(); }
    view.draw(halt ? dt * .3 : dt * (k < 1 && !sim.over && view.zoom <= 0 ? .5 : 1), aim); UI.hud(sim, view, dt, sel); guide(); view.tune(dt); P.saveTick(dt);
  }
  function loop(now) { if (ac.signal.aborted) return; frame = requestAnimationFrame(loop); if (demo && !job && view.lite && now - last < 28) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; tick(dt); }
  if (window.__dev) window.__rr = { P, UI, view, get sim() { return sim; }, tick, begin, menuScene, finish, auto(sec, wit = .7) { sim.brain[0] = { t: 0, pick: 1, cast: 6, wit }; view.zoom = 0; for (let t = 0; t < sec && !sim.over; t += .04) sim.step(.04); sim.brain[0] = null; if (sim.sides[0].choice) sim.take(sim.sides[0], 0); sim.sides[0].tide = 0; view.bits = []; view.ghosts = []; view.sync(); for (let i = 0; i < 12; i++) tick(.04); return [sim.t | 0, sim.count(0), sim.count(1), sim.over]; } };
  if (edit) { menuScene(0); on(cv, 'pointerdown', () => { const c = ['#ff5436', '#ff9d1f', '#ff5fa2', '#f2c21f', '#d9304e']; G.clanColor = c[(c.indexOf(G.clanColor) + 1) % c.length]; view.red = G.clanColor; menuScene(0); }); frame = requestAnimationFrame(loop); return; }
  // New players land straight in battle 1. The first frame is drawn behind the art so shaders are ready
  await paint(); if (P.S.wins) { UI.home(true); menuScene(UI.homeReef()); } else begin(0); view.draw(0); tick0(); await paint(); if (ac.signal.aborted) return; bar.style.width = '100%'; setTimeout(() => { $('prog').style.display = 'none'; playB.style.display = 'block'; }, 300);
  setTimeout(() => { if (src('bg_gift')) new Image().src = src('bg_gift'); }, 2500);
  const start = () => { if (started || playB.style.display !== 'block') return; started = true; unlock(); fx.pick(); hap('success'); boot.className = 'off'; setTimeout(() => { boot.style.display = 'none'; }, 450); last = 0; frame = requestAnimationFrame(loop); if (P.S.wins && P.giftReady()) UI.page('gift'); }; on(playB, 'click', start); on(window, 'keydown', e => { if (e.key === 'Enter') start(); });
}
window.run = run;
