// Music and chimes are recordings; the kitchen sizzle, juicy accents and small blips are synthesised on the device.
import { S } from './save.js';
let ctx, out, sizzle, glow, music, id = '', want = 'music_day', on = false, duck = 0, noise; const buf = {}, last = {};
const url = k => { const a = window.lib && lib.getAsset && lib.getAsset(k); return a && a.url; };
export function initAudio(signal) {
  for (const k of ['s_pop', 's_coin', 's_click', 's_level', 's_win', 's_horn', 's_power', 's_chop']) { const u = url(k); if (u && !buf[k]) fetch(u).then(r => r.arrayBuffer()).then(b => { buf[k] = b; decode(k); }).catch(() => {}); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (music) music.pause(); if (ctx) ctx.suspend(); } else if (on) { if (ctx) ctx.resume(); sync(); } }, { signal });
}
function decode(k) { const b = buf[k]; if (!ctx || !(b instanceof ArrayBuffer)) return; buf[k] = null; ctx.decodeAudioData(b, a => { buf[k] = a; }, () => {}); }
export function unlock() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); out = ctx.createDynamicsCompressor(); out.threshold.value = -15; out.connect(ctx.destination); Object.keys(buf).forEach(decode);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Sizzle: high hiss with random crackles
    const sb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), q = sb.getChannelData(0); let c = 0; for (let i = 0; i < q.length; i++) { if (Math.random() < .0016) c = Math.random(); c *= .985; q[i] = (Math.random() * 2 - 1) * (.16 + c * .8); }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2600; sizzle = ctx.createGain(); sizzle.gain.value = 0; s.buffer = sb; s.loop = true; s.connect(f); f.connect(sizzle); sizzle.connect(out); s.start();
    // Frenzy: a low roar of flame that follows the heat of the knife
    const w = ctx.createBufferSource(), wf = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 1.6; lfo.frequency.value = .45; lg.gain.value = 190; lfo.connect(lg); lg.connect(wf.frequency); lfo.start(); glow = ctx.createGain(); glow.gain.value = 0; w.buffer = noise; w.loop = true; w.connect(wf); wf.connect(glow); glow.connect(out); w.start(); }
  if (ctx.state === 'suspended') ctx.resume(); if (!on) { on = true; sync(); }
}
export const setSizzle = v => { if (sizzle) sizzle.gain.setTargetAtTime(S.sfx ? v * .07 : 0, ctx.currentTime, .25); };
export const setGlow = v => { if (glow) glow.gain.setTargetAtTime(S.sfx ? v * .16 : 0, ctx.currentTime, .3); };
export function song(k) { want = k; sync(); }
export function sync() {
  if (!on) return; if (!S.mus) { if (music) music.pause(); return; }
  if (id !== want) { if (music) music.pause(); const u = url(want); id = want; music = u ? new Audio(u) : null; if (music) { music.loop = true; music.volume = .3; } }
  if (music && music.paused) music.play().catch(() => {});
}
setInterval(() => { if (music && !music.paused) { const t = performance.now() < duck ? .1 : .3; music.volume += (t - music.volume) * .3; } }, 100);
const gate = (k, g) => { const n = performance.now(); if (!ctx || !S.sfx || ctx.state !== 'running' || n - (last[k] || -1e4) < g) return false; last[k] = n; return true; };
function rec(k, vol, rate = 1, gap = 60, at = 0) { if (!gate(k + at, gap)) return; const b = buf[k]; if (!(b instanceof AudioBuffer)) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out); s.start(ctx.currentTime + at); }
function tone(f, d, v, type = 'sine', to = f, at = 0) { const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .008); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(out); o.start(n); o.stop(n + d + .02); }
function wash(f0, f1, d, v) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.currentTime; s.buffer = noise; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(f); f.connect(g); g.connect(out); s.start(n, Math.random()); s.stop(n + d); }
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = i => 392 * Math.pow(2, scale[Math.min(scale.length - 1, Math.max(0, i))] / 12);
export const fx = {
  click: () => rec('s_click', .8),
  // Tapping quickly walks up the scale; a hot knife rings brighter
  chop: (n, heat, big) => { rec('s_chop', .75, .92 + heat * .35 + Math.random() * .1, 45); if (gate('chop', 45)) { tone(big ? 95 : 140, .1, .22, 'triangle', 55); if (n > 2) tone(note(Math.min(10, n >> 1)), .12, .07, 'triangle', note(Math.min(10, n >> 1))); } }, far: () => gate('far', 120) && rec('s_chop', .13, .85, 120), splat: () => gate('splat', 70) && wash(2600, 700, .12, .12), whack: () => gate('whack', 100) && (tone(190, .1, .22, 'triangle', 80), wash(3200, 900, .1, .2)),
  crack: d => gate('crack', 60) && (wash(7200, 2600, d ? .4 : .12, d ? .4 : .25), tone(d ? 1500 : 1900, .1, .08, 'sine', 900)), roll: () => gate('roll', 200) && wash(260, 480, .55, .16), bite: () => gate('bite', 250) && wash(3000, 1500, .06, .07),
  // Each bundle in a haul climbs a pentatonic scale, so a full basket plays a rising run
  fish: f => { if (gate('fish', 45)) { tone(note(Math.floor(f * 10)), .13, .1, 'triangle', note(Math.floor(f * 10)) * 1.02); rec('s_pop', .16, .9 + f * .6, 40); } },
  full: () => gate('full', 900) && [0, .08, .16].forEach((t, i) => tone(note(5 + i * 2), .22, .1, 'triangle', note(5 + i * 2), t)),
  drop: () => gate('drop', 55) && wash(3800, 2200, .12, .1), pick: n => gate('pick', 42) && tone(300 + Math.min(700, n * 14), .07, .07, 'square', 340 + Math.min(720, n * 15)), give: n => gate('give', 45) && tone(900 - Math.min(500, n * 9), .07, .06, 'triangle'),
  cash: () => rec('s_coin', .3, .95 + Math.random() * .2, 90), pay: f => gate('pay', 48) && tone(260 + f * 620, .06, .07, 'square'), build: () => { duck = performance.now() + 1100; rec('s_power', .4); rec('s_level', .5, 1, 60, .12); if (gate('ham', 200)) { tone(170, .1, .25, 'triangle', 80); tone(170, .1, .25, 'triangle', 80, .1); } },
  win: () => { duck = performance.now() + 2400; rec('s_win', .6); }, level: () => { duck = performance.now() + 1300; rec('s_level', .6); }, tide: () => { duck = performance.now() + 1800; rec('s_level', .5, .84); if (gate('tide', 500)) [0, .1, .2, .3, .4].forEach((t, i) => tone(note(i * 2), .5, .09, 'sine', note(i * 2), t)); },
  find: n => { if (gate('find', 80)) { rec('s_coin', .35, 1.1); [0, .08, .16].forEach((t, i) => tone(note(n + i * 2), .28, .11, 'triangle', note(n + i * 2), t)); } }, caw: () => { if (gate('caw', 900)) { duck = performance.now() + 1200; [0, .13, .26, .39].forEach(t => tone(1150, .09, .07, 'sawtooth', 780, t)); rec('s_level', .4, 1.1, 60, .5); } },
  legend: () => { duck = performance.now() + 2200; rec('s_horn', .5); }, frenzy: () => { duck = performance.now() + 1500; rec('s_power', .6, 1.2); if (gate('fren', 400)) wash(300, 5000, .6, .4); }, whirl: () => gate('whirl', 300) && (wash(500, 4200, .5, .4), [0, .07, .14, .21].forEach((t, i) => tone(note(i * 2 + 2), .25, .09, 'triangle', note(i * 2 + 2), t))), no: () => gate('no', 300) && tone(180, .16, .14, 'triangle', 120), vip: () => gate('vip', 300) && [0, .09, .18].forEach((t, i) => tone([660, 880, 1320][i], .25, .1, 'sine', [660, 880, 1320][i], t)),
};
