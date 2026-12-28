/* Hold the Bridge
 * A portrait lane shooter. Drag a squad between three lanes: gates that add soldiers, bronze statues that hold
 * stronger weapons, and a bridge where a marching horde never stops. src/sim.js holds the rules, src/view.js draws them. */
import { makeLevel, WEAPONS, HEROES, clearCoins } from './src/data.js';
import { Sim, endlessLevel } from './src/sim.js';
import { View } from './src/view.js';
import { UI } from './src/ui.js';
import * as Sv from './src/save.js';
import { initAudio, unlock, song, sfx, buzz, crowd } from './src/audio.js';
const { S } = Sv, $ = id => document.getElementById(id);
let view, ui, sim = null, paused = false, scale = 1, hold = 0, last = 0, ranking = false, keys = {}, drag = null, ended = 0, finished = false, booted = false;
const cfg = () => window.gameConfig || {};

function level(L) { const c = cfg(), lv = makeLevel(L, { hpk: c.enemyHealth || 1 }); lv.march *= c.marchSpeed || 1; return lv; }
const track = lv => (lv.isBoss && lv.waves === 1 ? 'music_boss' : lv.L % 2 ? 'music_battle' : 'music_battle2');
function begin(s) { sim = s; paused = ranking = false; finished = false; ended = 0; scale = 1; hold = 0; drag = null; view.mode = 'play'; view.sqN = undefined; view.setStage(sim.level.wi, sim.level.layout, sim.level.lanes); view.prep(sim.level, sim.stats.hero); ui.battle(sim); song(track(sim.level)); }
const api = {
  start(L) { begin(new Sim(level(L), Sv.stats(), { seed: L + Math.floor(Math.random() * 999) })); if (sim.level.isBoss) ui.banner(sim.level.bossName, 'boss:' + sim.level.wi, 'enemy'); },
  endless() { const st = Sv.stats(); begin(new Sim(endlessLevel(1, st.seed), st, { endless: true, seed: st.seed })); },
  preview(wi) { if (view.mode === 'menu') view.setStage(wi, 'classic', { left: 'gates', mid: 'horde', right: 'gates' }); },
  home() { sim = null; view.regeo(); view.settle = 1; ranking = false; crowd(0); view.mode = 'menu'; view.world = -1; song('music_menu'); ui.showHome(); view.parts.length = view.puffs.length = view.bodies.length = view.texts.length = view.joiners.length = 0; },
  pause(on) { if (!sim || sim.state !== 'play') on = false; paused = on; ui.paused(on); },
  skill() { if (sim && !paused && !ranking && sim.useSkill()) { buzz('thud'); S.seen.sk = 1; } else if (sim) sfx.no(); },
  perk(id, epic) { sim.perk(id, epic); if (sim.state !== 'wave') { ranking = false; if (sim.pending) rank(); else hold = .12; ui.build(sim); return; } sim.nextWave(); view.setStage(sim.level.wi, sim.level.layout, sim.level.lanes); view.prep(sim.level, sim.stats.hero); song(track(sim.level)); $('lvl').textContent = sim.wave; finished = false; ended = 0; scale = 1; },
  after(a) { const L = sim ? sim.level.L : S.level, endless = sim && sim.endless; if (a === 'next') api.start(Math.min(L + 1, S.level)); else if (a === 'retry') endless ? api.endless() : api.start(L); else { api.home(); if (a === 'upgrade') ui.sheet('upgrades'); } },
};

function flush() { const c = sim.count; Sv.track('kills', sim.kills - (sim.sentK || 0)); sim.sentK = sim.kills; for (const [k, m] of [['gates', 'gates'], ['statues', 'statues'], ['giants', 'giants'], ['skills', 'skills']]) { const d = '_' + k; Sv.track(m, c[k] - (sim[d] || 0)); sim[d] = c[k]; } }
function rank() { ranking = true; sfx.level(); buzz('success'); ui.perkPick(sim); }
function finish() {
  finished = true; flush(); crowd(0);
  if (sim.state === 'wave') { if (sim.wave % 5 === 0) { S.chests++; ui.toast('+1', 'chest'); } if (sim.wave > S.wave) S.wave = sim.wave; Sv.save(); ui.perkPick(sim); return; }
  const L = sim.level.L, won = sim.state === 'won'; let coins = Math.round(sim.coins), chests = 0, stars = 0, hero;
  if (sim.endless) {
    const best = sim.kills > S.score; if (best) { S.score = sim.kills; try { const p = lib.addPlayerScoreToLeaderboard(sim.kills); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no leaderboard here */ } } S.wave = Math.max(S.wave, sim.wave);
    S.coins += coins; Sv.save(true); sfx.fail(); song('music_menu'); ui.result({ endless: true, wave: sim.wave, kills: sim.kills, coins, best }); return;
  }
  if (won) {
    S.streak = Math.min(5, (S.streak || 0) + 1);
    const n = sim.sq.n, first = L === S.level, t = sim.level.stars; stars = sim.revived ? 1 : n >= t[1] ? 3 : 2; coins += Math.round(clearCoins(L) * (first ? 1 : .25) * (1 + .1 * (S.streak - 1)) * (cfg().coinScale || 1)); Sv.setStars(L, stars); Sv.track('wins', 1);
    if (first) { S.level = L + 1; if (sim.level.isBoss) { S.chests += 2; chests += 2; } const i = HEROES.findIndex(h => h.unlock === L); if (i > 0) hero = i; }
    chests += Sv.starChests(); sfx.win(); buzz('success'); S.coins += coins; Sv.save(true); song('music_menu');
    ui.result({ win: true, stars, men: n, need: t[1], revived: sim.revived, streak: S.streak, coins, chests, hero, perks: sim.perks, kills: sim.kills });
  } else { S.streak = 0; S.coins += coins; Sv.save(true); sfx.fail(); buzz('error'); song('music_menu'); ui.result({ coins, pct: Math.min(99, Math.floor(sim.levelKills / sim.level.total * 100)) }); }
}
function hear(e) {
  switch (e.type) {
    case 'fire': sfx.fire(WEAPONS[e.w].id); break; case 'die': sfx.pop(e.e.z > -14); break; case 'statueHit': sfx.chip(); break;
    case 'gate': { const bad = e.n < 0; sfx.gate(!bad); buzz(bad ? 'warning' : 'tick'); if (e.g.kind === 'coin') sfx.coin(); break; }
    case 'weapon': sfx.unlock(); buzz('success'); hold = .1; S.seen['w' + WEAPONS[e.w].id] = 1; ui.banner(WEAPONS[e.w].name, 'weapon:' + WEAPONS[e.w].id); break;
    case 'supply': if (e.kind === 'nuke' || e.kind === 'men') sfx.unlock(); else sfx.power(); buzz('success'); if (e.kind === 'freeze') sfx.freeze(); break;
    case 'boom': sfx.boom(e.big ? .5 : .25); break; case 'giantDown': sfx.fall(); buzz('thud'); if (e.e.type === 'boss') sfx.roar(true); break;
    case 'lose': sfx.lose(); buzz('tap'); break; case 'slam': sfx.boom(.7); buzz('thud'); break; case 'smash': sfx.boom(.5); break; case 'giantCharge': sfx.roar(); break; case 'giantHit': sfx.boom(e.hit ? .8 : .4); if (e.hit) { hold = Math.max(hold, .045); buzz('thud'); } break; case 'bossSmash': sfx.boom(e.hit ? 1 : .5); if (e.hit) { hold = .07; buzz('error'); } break; case 'bossSwing': sfx.fire('rocket'); break; case 'bossDash': sfx.roar(true); break; case 'bossLand': sfx.boom(.6); buzz('thud'); break; case 'rally': sfx.rally(); buzz('thud'); break;
    case 'boss': song('music_boss'); sfx.roar(true); buzz('warning'); ui.banner(e.e.name, 'boss:' + sim.level.wi, 'enemy'); break; case 'bossRoar': case 'rage': sfx.roar(true); buzz('warning'); break; case 'bossAttack': if (e.a !== 'summon') sfx.warn(); else sfx.roar(); break;
    case 'skill': { const id = HEROES[e.hero].id; ({ nika: () => { sfx.power(); sfx.freeze(); }, volt: sfx.zap, ember: sfx.flame }[id] || sfx.power)(); break; }
    case 'wave': sfx.horn(); buzz('warning'); if (e.n === e.of) ui.banner('Final Wave', '', 'enemy'); break; case 'streak': sfx.combo(e.n / 100); break; case 'thief': sfx.coin(); break; case 'thiefDown': sfx.buy(); buzz('success'); break;
    case 'second': scale = .35; sfx.rally(); buzz('error'); ui.banner('Second Wind!', 'hero:' + sim.stats.hero); break; case 'bolt': sfx.zap(); break; case 'nova': sfx.freeze(); break;
    case 'lost': scale = .45; break;
  }
}
function advance(dt) {
  if (ranking) return;
  if (keys.l || keys.r) sim.sq.tx = Math.max(-4.15, Math.min(4.15, sim.sq.x + (keys.r ? 1.1 : 0) - (keys.l ? 1.1 : 0)));
  if (hold > 0) { hold -= dt; return; }
  if (scale < 1 && sim.state !== 'lost') scale = Math.min(1, scale + dt * .75);
  let t = dt * scale; while (t > 0) { const d = Math.min(t, 1 / 40); sim.step(d); t -= d; }
  const ev = sim.events; sim.events = []; for (const e of ev) { view.handle(e, sim); hear(e); }
  if (sim.pending && sim.state === 'play' && !ranking) rank();
  if (Math.random() < .1) { let n = 0; for (const e of sim.enemies) if (e.z > -30) n++; crowd(Math.min(.5, n / 130)); } ui.tick(sim);
  if (sim.state !== 'play' && !finished && !(view.dying && sim.state !== 'lost')) { ended += dt; if (ended > (sim.state === 'wave' ? .7 : sim.state === 'won' ? 1.2 : 1.3)) finish(); }
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, Math.max(.001, (now - last) / 1000)); last = now;
  if (sim && !paused && view.mode === 'play') advance(dt);
  if (!paused && !ranking && !document.hidden) view.pace(dt);
  view.render(paused ? .0001 : ranking ? dt * .06 : dt, sim, { hero: S.hero, menuWeapon: S.level > 60 ? 'plasma' : S.level > 30 ? 'laser' : S.level > 8 ? 'minigun' : 'rifle' });
}
function input() {
  const dev = pc => document.body.classList.toggle('pc', pc); let fine = false; try { fine = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { /* assume touch */ } dev(fine);
  window.addEventListener('pointerdown', e => dev(e.pointerType === 'mouse'), true); window.addEventListener('keydown', () => dev(true), true);
  const st = $('stage'), W = () => st.getBoundingClientRect().width;
  st.addEventListener('pointerdown', e => { unlock(); if (!sim || paused || ranking || e.target.closest('button')) return; drag = { id: e.pointerId, x: e.clientX, tx: sim.sq.tx }; });
  window.addEventListener('pointermove', e => { if (!drag || !sim || e.pointerId !== drag.id) return; const v = drag.tx + (e.clientX - drag.x) / W() * 13.5, c = Math.max(-4.15, Math.min(4.15, v)); if (c !== v) { drag.tx = c; drag.x = e.clientX; } sim.sq.tx = c; if (Math.abs(e.clientX - drag.x) > 30) ui.moved(); });
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, e => { if (drag && e.pointerId === drag.id) drag = null; });
  const key = d => e => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') keys.l = d; else if (k === 'arrowright' || k === 'd') keys.r = d; else if (d && k === ' ' && sim) { e.preventDefault(); if (!e.repeat) api.skill(); } else if (d && k === 'escape' && sim) api.pause(!paused); else return; if (d && sim && !paused && (keys.l || keys.r)) ui.moved(); };
  window.addEventListener('keydown', key(true)); window.addEventListener('keyup', key(false)); window.addEventListener('blur', () => { keys = {}; drag = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && sim && sim.state === 'play') api.pause(true); });
}
function fit() { const k = Math.min(innerWidth / 720, innerHeight / 1280); $('stage').style.transform = `translate(-50%,-50%) scale(${k})`; if (view) view.resize(); }

async function run(mode) {
  try { lib.showGameParameters({ name: 'Hold the Bridge', params: { 'Enemy health': { key: 'enemyHealth', type: 'slider', min: .5, max: 2, step: .05 }, 'March speed': { key: 'marchSpeed', type: 'slider', min: .6, max: 1.6, step: .05 }, 'Coin reward': { key: 'coinScale', type: 'slider', min: .5, max: 3, step: .1 }, 'Extra soldiers': { key: 'extraSoldiers', type: 'slider', min: 0, max: 30, step: 1 } } }); } catch (e) { /* standalone */ }
  if (booted) { if (mode === 'edit') { api.home(); $('load').hidden = true; } return; } booted = true;
  fit(); window.addEventListener('resize', fit);
  const font = document.fonts ? Promise.race([document.fonts.load('40px "Lilita One"'), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : 0; await Sv.load(); await font;
  view = new View($('gl'), $('fx')); view.setUniform(S.uniform); ui = new UI(view, api); view.beat = k => { if (k === 'step') sfx.boom(.22); else if (k === 'crack') { sfx.boom(.3); buzz('tick'); } else if (k === 'knee') { sfx.fall(); buzz('thud'); } else { sfx.boom(1); sfx.unlock(); sfx.coin(); buzz('success'); } }; initAudio(); input();
  window.__game = { api, S, view, get sim() { return sim; }, ui };
  api.home(); last = performance.now(); { const m = { hero: S.hero, menuWeapon: S.level > 60 ? 'plasma' : S.level > 30 ? 'laser' : S.level > 8 ? 'minigun' : 'rifle' }; view.render(.016, null, m); view.bench(m); if (S.level > 1) api.home(); last = performance.now(); } requestAnimationFrame(frame);
  // The game waits for a tap, which also lets the browser play sound. A first launch then drops straight into the fight.
  const enter = () => { $('load').classList.add('gone'); setTimeout(() => { $('load').hidden = true; }, 450); };
  if (mode === 'edit') { enter(); return; }
  $('lb').hidden = $('home').hidden = true; $('load').classList.add('ready'); $('go').hidden = false; $('go').addEventListener('click', () => { unlock(); sfx.click(); buzz('tap'); if (S.level === 1) api.start(1); else $('home').hidden = false; enter(); }, { once: true });
}
window.run = run;
