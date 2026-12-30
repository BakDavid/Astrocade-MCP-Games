// Music and big moments are recordings; bow shots, hits, coins and small blips are synthesised on the device.
import { S } from './save.js';
let ctx, out, music, id = '', want = 'music_day', on = false, duck = 0, noise, run = 0, runT = 0; const buf = {}, last = {}, now = () => performance.now();
const url = k => { const a = window.lib && lib.getAsset && lib.getAsset(k); return a && a.url; };
export function initAudio(signal) {
  for (const k of ['pop', 'coin', 'click', 'level', 'win', 'horn', 'power', 'boom', 'ice', 'flame', 'zap', 'roar', 'hurt', 'break', 'smack', 'fail', 'stone']) { const u = url('s_' + k); if (u && !buf[k]) fetch(u).then(r => r.arrayBuffer()).then(b => { buf[k] = b; decode(k); }).catch(() => {}); }
  const vis = () => { if (signal.aborted) return; if (document.hidden) { if (music) music.pause(); if (ctx) ctx.suspend(); } else if (on) { if (ctx) ctx.resume(); sync(); } }; document.addEventListener('visibilitychange', vis);
}
function decode(k) { const b = buf[k]; if (!ctx || !(b instanceof ArrayBuffer)) return; buf[k] = null; ctx.decodeAudioData(b, a => { buf[k] = a; }, () => {}); }
export function unlock() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); out = ctx.createDynamicsCompressor(); out.threshold.value = -17; out.ratio.value = 8; out.connect(ctx.destination); Object.keys(buf).forEach(decode); noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state === 'suspended') ctx.resume(); if (!on) { on = true; sync(); }
}
export function song(k) { want = k; sync(); }
export function sync() {
  if (!on) return; if (!S.mus) { if (music) music.pause(); return; }
  if (id !== want) { if (music) music.pause(); const u = url(want); id = want; music = u ? new Audio(u) : null; if (music) { music.loop = true; music.volume = .05; } }
  if (music && music.paused) music.play().catch(() => {});
}
setInterval(() => { if (music && !music.paused) { const t = now() < duck ? .1 : .3; music.volume += (t - music.volume) * .3; } }, 100);
const gate = (k, g) => { const n = now(); if (!ctx || !S.sfx || ctx.state !== 'running' || n - (last[k] || -1e4) < g) return false; last[k] = n; return true; };
function rec(k, vol, rate = 1, gap = 60, at = 0) { if (vol < .02 || !gate(k + at, gap)) return; const b = buf[k]; if (!(b instanceof AudioBuffer)) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out); s.start(ctx.currentTime + at); }
function tone(f, d, v, type = 'sine', to = f, at = 0) { const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .008); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(out); o.start(n); o.stop(n + d + .02); }
function wash(f0, f1, d, v) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.currentTime; s.buffer = noise; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(f); f.connect(g); g.connect(out); s.start(n, Math.random()); s.stop(n + d); }
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = i => 440 * Math.pow(2, scale[Math.floor(Math.min(scale.length - 1, Math.max(0, i)))] / 12), hush = ms => { duck = now() + ms; }, r1 = (a = .1) => 1 + (Math.random() * 2 - 1) * a;
export const fx = {
  click: () => rec('click', .8), no: () => gate('no', 300) && tone(180, .16, .14, 'triangle', 120),
  // The royal bow: a plucked string and a quick whistle, then a soft thunk for each hit
  loose: () => { if (gate('sw', 110)) { tone(300 * r1(.06), .11, .13, 'triangle', 95); wash(3800, 1500, .12, .1); } }, pierce: () => rec('smack', .13, 1.5 * r1(), 90),
  // Coins picked up in a row climb a scale, so sweeping a battlefield plays a rising run
  coin: () => { if (!gate('cn', 48)) return; if (now() - runT > 700) run = 0; runT = now(); tone(note(run) * 1.5, .1, .06, 'triangle', note(run) * 1.53); if (run % 1 < .34) rec('coin', .13, 1.1, 90); run = Math.min(10, run + .34); },
  kill: v => { if (v > .1 && gate('kl', 55)) { tone(380 * r1(.25), .09, .07 * v, 'triangle', 130); rec('pop', .11 * v, .85 * r1(), 70); } }, crit: () => rec('smack', .42, .8, 160),
  fire: (k, v) => { if (v < .12) return; if (k === 'bolt' && gate('bl', 90)) { wash(2600, 700, .1, .16 * v); tone(240, .08, .1 * v, 'square', 90); } if (k === 'frost') rec('ice', .13 * v, 1.2 * r1(), 260); if (k === 'flame') rec('flame', .13 * v, 1.1, 1150); if (k === 'mortar' && gate('mo', 200)) { tone(130, .22, .3 * v, 'sine', 45); wash(700, 200, .2, .2 * v); } if (k === 'storm') rec('zap', .14 * v, 1.2 * r1(), 240); },
  arrow: v => gate('ar', 110) && v > .2 && wash(4200, 1800, .08, .06 * v), boom: v => rec('boom', .3 * v, 1.1 * r1(), 130), ice: v => rec('ice', .16 * v, .9, 200), chop: v => { if (v > .15 && gate('ch', 100)) { tone(150 * r1(.2), .1, .14 * v, 'square', 70); wash(1100, 400, .08, .12 * v); } },
  pay: f => gate('pay', 46) && tone(280 + f * 640, .06, .06, 'square'), build: () => { hush(1100); rec('power', .34); rec('level', .5, 1, 60, .12); if (gate('ham', 200)) { tone(170, .1, .25, 'triangle', 80); tone(170, .1, .25, 'triangle', 80, .1); } }, pick: () => { rec('level', .4, 1.2); rec('click', .6); },
  wave: () => { hush(1200); rec('horn', .26, 1.1); }, boss: () => { hush(2200); rec('horn', .5, .85); rec('roar', .5, .9, 60, .5); }, roar: () => { hush(1300); rec('roar', .45, .85, 900); }, clear: () => { if (gate('clr', 600)) [0, .09, .18, .3].forEach((t, i) => tone(note(2 + i * 2), .3, .09, 'triangle', note(2 + i * 2), t)); }, win: () => { hush(2400); rec('win', .6); }, level: () => { hush(1300); rec('level', .55); }, fail: () => { hush(2200); rec('fail', .6); },
  lob: v => { if (v > .1 && gate('lob', 200)) { tone(120, .16, .3 * v, 'triangle', 60); wash(900, 2600, .3, .14 * v); } }, drum: v => { if (v > .12 && gate('drm', 420)) [0, .16, .28].forEach(t => tone(120, .13, .24 * v, 'sine', 62, t)); }, howl: () => { hush(900); tone(330, .5, .12, 'triangle', 560); tone(560, .7, .12, 'triangle', 420, .45); },
  hurt: () => gate('hu', 260) && (tone(190, .16, .2, 'sawtooth', 80), wash(700, 250, .12, .2)), down: () => { rec('hurt', .6); rec('fail', .3, 1.1, 60, .2); }, breach: () => { hush(900); rec('break', .3, 1.3, 500); }, ready: () => { if (gate('rdy', 900)) [0, .07, .14].forEach((t, i) => tone([660, 880, 1320][i], .28, .09, 'sine', [660, 880, 1320][i], t)); }, rally: () => gate('ra', 1500) && [0, .06].forEach((t, i) => tone([523, 784][i], .16, .07, 'square', [523, 784][i], t)),
  skill: k => { hush(1400); rec('power', .5); rec(k === 'frost' ? 'ice' : 'boom', .55, k === 'frost' ? .7 : .9, 60, .08); }, thud: v => { if (v > .15 && gate('th', 140)) tone(110, .2, .35 * v, 'sine', 40); },
};
