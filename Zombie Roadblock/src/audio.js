// Recorded effects through one mixer: tight trims, small pitch changes so nothing repeats exactly, voice limits,
// and music that steps back for big moments. A marching loop swells as the horde gets close.
import { S } from './save.js';
let ctx, out, bus, horde, hordeG, music, musicId = '', want = 'music_menu', unlocked = false, duckT = 0; const buf = {}, last = {};
// name: [asset, start, length, volume, shortest gap between plays, pitch wobble]
const TABLE = {
  pistol: ['s_rifle', .02, .26, .3, .09, .07], rifle: ['s_rifle', .02, .22, .3, .1, .08], minigun: ['s_rifle', .02, .13, .26, .085, .06], shotgun: ['s_shotgun', 0, .32, .34, .16, .06], flamer: ['s_flame', .3, .34, .2, .2, .1], frost: ['s_ice', 0, .4, .34, .13, .08],
  laser: ['s_laser', 0, .24, .2, .1, .06], rocket: ['s_rocket', 0, .7, .36, .2, .06], tesla: ['s_zap', .1, .3, .2, .13, .1], plasma: ['s_plasma', 0, .4, .34, .12, .06], rail: ['s_laser', 0, .5, .28, .14, .04],
  pop: ['s_pop', 1.02, .2, .6, .05, .24], smack: ['s_smack', .02, .42, .28, .09, .16], chip: ['s_slime', 0, .26, .6, .09, .2], gate: ['s_gate', 0, .9, .6, .05, 0], coin: ['s_coin', 0, .5, .8, .06, .06], bad: ['s_bad', 0, 1.1, .5, .3, 0], hurt: ['s_bite', 0, .4, .5, .16, .16],
  boom: ['s_boom', 0, 1.5, .5, .09, .1], fall: ['s_fall', 0, 1.8, .85, .2, .05], unlock: ['s_burst', 0, 1.6, .8, .3, 0], moon: ['s_moon', 0, 4, .7, 1, 0], truck: ['s_truck', 0, 2.4, .75, 1, 0], cure: ['s_cure', 0, 1.8, .7, .25, .08], scream: ['s_scream', 0, 1.4, .4, .9, .12], turret: ['s_rifle', .02, .13, .14, .1, .1], roar: ['s_roar', 0, 2, .6, 1.2, .1], horn: ['s_siren', 0, 1.9, .32, 1, .02], win: ['s_win', 0, 2.5, .85, 1, 0], fail: ['s_fail', 0, 2.2, .7, 1, 0],
  level: ['s_level', 0, 1.6, .7, .2, 0], power: ['s_power', 0, 1.5, .7, .3, .03], click: ['s_click', .01, .25, .8, .04, .04], freeze: ['s_ice', 0, 1.3, .75, .3, .02], zap: ['s_zap', 0, 1.3, .55, .15, .08], flame: ['s_flame', .2, 1.5, .5, .4, .05],
};
const url = id => { const a = window.lib && lib.getAsset && lib.getAsset(id); return a && a.url; };
const el = id => { const u = url(id); if (!u) return null; const e = new Audio(u); e.preload = 'auto'; return e; };
export function initAudio() {
  const ids = new Set(Object.values(TABLE).map(t => t[0])); ids.add('s_horde');
  for (const id of ids) { const u = url(id); if (u) fetch(u).then(r => r.arrayBuffer()).then(b => { buf[id] = b; decode(id); }).catch(() => {}); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (music) music.pause(); if (ctx) ctx.suspend(); } else if (unlocked) { if (ctx) ctx.resume(); sync(); } });
}
function decode(id) { const b = buf[id]; if (!ctx || !(b instanceof ArrayBuffer)) return; buf[id] = null; ctx.decodeAudioData(b, a => { buf[id] = a; if (id === 's_horde') startHorde(); }, () => {}); }
export function unlock() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) {
    ctx = new A(); out = ctx.createGain(); out.gain.value = .9; bus = ctx.createGain(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .004; c.release.value = .16; bus.connect(c); c.connect(out); out.connect(ctx.destination);
    hordeG = ctx.createGain(); hordeG.gain.value = 0; hordeG.connect(out); for (const id of Object.keys(buf)) decode(id);
  } }
  if (ctx && ctx.state === 'suspended') ctx.resume(); if (!unlocked) { unlocked = true; sync(); }
}
function startHorde() { if (horde || !buf.s_horde) return; horde = ctx.createBufferSource(); horde.buffer = buf.s_horde; horde.loop = true; horde.loopStart = .3; horde.loopEnd = buf.s_horde.duration - .1; horde.connect(hordeG); horde.start(); }
export function crowd(v) { if (hordeG && ctx) hordeG.gain.setTargetAtTime(S.sfx ? v : 0, ctx.currentTime, .4); }
export function song(id) { want = id; sync(); }
const level = () => (want === 'music_menu' ? .34 : .3) * (performance.now() < duckT ? .35 : 1);
export function sync() {
  if (!unlocked) return; if (!S.mus) { if (music) music.pause(); return; }
  if (musicId !== want) { const old = music; if (old) { let v = old.volume; const f = setInterval(() => { v -= .03; if (v <= 0) { clearInterval(f); old.pause(); } else old.volume = v; }, 40); } music = el(want); musicId = want; if (music) { music.loop = true; music.volume = level(); } }
  if (music && music.paused) music.play().catch(() => {});
}
setInterval(() => { if (music && !music.paused) { const t = level(), v = music.volume; music.volume = Math.max(0, Math.min(1, v + (t - v) * .3)); } }, 90);
const duck = ms => { duckT = Math.max(duckT, performance.now() + ms); };
function play(k, vol = 1, pitch = 1, at = 0) {
  const t = TABLE[k]; if (!ctx || !S.sfx || ctx.state !== 'running') return; const now = ctx.currentTime; if (!at && now - (last[k] || -9) < t[4]) return; const b = buf[t[0]]; if (!(b instanceof AudioBuffer)) return; last[k] = now;
  const s = ctx.createBufferSource(), g = ctx.createGain(), r = pitch * (1 + (Math.random() * 2 - 1) * t[5]), v = t[3] * vol * (.88 + Math.random() * .24), n = now + at, len = Math.min(t[2], b.duration - t[1]) / r;
  s.buffer = b; s.playbackRate.value = r; g.gain.setValueAtTime(v, n); g.gain.setValueAtTime(v, n + len * .6); g.gain.linearRampToValueAtTime(.0001, n + len); s.connect(g); g.connect(bus); s.start(n, t[1]); s.stop(n + len + .02);
}
let gateRun = 0, gateAt = 0; const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
export const sfx = {
  fire(id) { play(id); }, pop(near) { play(Math.random() < .3 ? 'smack' : 'pop', near ? 1 : .55); }, chip() { play('chip'); },
  gate(good) { if (!good) { play('bad'); return; } const t = performance.now(); gateRun = t - gateAt < 2400 ? Math.min(SCALE.length - 1, gateRun + 1) : 0; gateAt = t; play('gate', 1, .84 * Math.pow(2, SCALE[gateRun] / 12)); },
  lose() { play('hurt'); }, boom(v = .5) { play('boom', v * 1.5, v > .4 ? .9 : 1.25); }, fall() { play('fall'); duck(700); }, unlock() { play('unlock'); duck(1500); }, win() { play('win'); duck(2600); }, fail() { play('fail'); duck(2300); }, roar(boss) { play('roar', 1, boss ? .78 : 1); duck(900); }, horn() { play('horn'); duck(1200); },
  click() { play('click'); }, no() { play('bad', .7, 1.2); }, buy() { play('coin', 1); play('level', .5, 1.35, .05); }, star(i) { play('gate', 1.3, .84 * Math.pow(2, [0, 4, 7][i] / 12)); play('smack', .8); }, coin() { play('coin', .8, 1); }, level() { play('level'); duck(1100); },
  moon() { play('moon'); duck(3000); }, truck() { play('truck'); duck(1200); }, cure() { play('cure'); }, scream() { play('scream'); }, turret() { play('turret'); }, wood() { play('smack', 1, .7); }, splat() { play('chip', 1.6, .7); },
  freeze() { play('freeze'); }, zap() { play('zap'); }, flame() { play('flame'); }, power() { play('power'); duck(900); }, warn() { play('horn', .7, 1.5); }, rally() { play('power', 1, .8); play('horn', .8, 1.2, .1); duck(1200); }, combo(i) { play('gate', .7, Math.pow(2, Math.min(12, i * 2) / 12)); },
};
export const buzz = p => { if (S.sfx) try { lib.haptics.play(p); } catch (e) { /* host without haptics */ } };
