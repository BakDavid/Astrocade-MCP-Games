// Sound shell: Web Audio SFX + crossfading looped music. One AudioContext for the
// whole page (survives run() reloads); it unlocks on the first touch / key press.
const MUSIC_VOL = 0.32;

let shared = null;

export function getAudio() {
  if (shared) return shared;
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = AC ? new AC() : null;
  const buffers = new Map(), loading = new Map(), failed = new Set(), lastPlay = new Map();
  let master = null, musicBus = null, sfxBus = null;
  if (ctx) {
    master = ctx.createGain(); master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = MUSIC_VOL; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
  }
  let music = null; // { id, src, gain }
  let wantMusic = null;

  function load(id) {
    if (!ctx) return Promise.resolve(null);
    if (buffers.has(id)) return Promise.resolve(buffers.get(id));
    if (failed.has(id)) return Promise.resolve(null);
    if (loading.has(id)) return loading.get(id);
    const a = window.lib?.getAsset?.(id);
    if (!a?.url) return Promise.resolve(null);
    const p = fetch(a.url).then((r) => { if (!r.ok) throw new Error(`Audio ${id}: ${r.status}`); return r.arrayBuffer(); })
      .then((b) => ctx.decodeAudioData(b))
      .then((buf) => { buffers.set(id, buf); if (wantMusic === id && (!music || music.id !== id)) startMusic(id); return buf; })
      .catch(() => { failed.add(id); return null; })
      .finally(() => loading.delete(id));
    loading.set(id, p);
    return p;
  }

  function play(id, { vol = 1, rate = 1, jitter = 0.06, gap = 40 } = {}) {
    if (!ctx || ctx.state !== 'running') return;
    const buf = buffers.get(id);
    if (!buf) { load(id); return; }
    const now = performance.now();
    if (now - (lastPlay.get(id) || 0) < gap) return; // don't machine-gun the same sound
    lastPlay.set(id, now);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jitter);
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(sfxBus);
    src.start();
  }

  function startMusic(id) {
    const buf = buffers.get(id);
    if (!buf || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (music) {
      const old = music;
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setValueAtTime(old.gain.gain.value, t);
      old.gain.gain.linearRampToValueAtTime(0, t + 1.2);
      old.src.stop(t + 1.3);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + 1.2);
    src.connect(gain); gain.connect(musicBus);
    src.start();
    music = { id, src, gain };
  }

  /** Ask for a music track (crossfades; no-op if already playing). null = silence. */
  function setMusic(id) {
    wantMusic = id;
    if (!ctx) return;
    if (!id) { if (music) { const t = ctx.currentTime; music.gain.gain.linearRampToValueAtTime(0, t + 1); music.src.stop(t + 1.1); music = null; } return; }
    if (music && music.id === id) return;
    if (buffers.has(id)) startMusic(id); else load(id);
  }

  /** Briefly duck the music (e.g. under a fanfare). */
  function duck(amount = 0.25, secs = 2.5) {
    if (!ctx) return;
    const t = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setValueAtTime(musicBus.gain.value, t);
    musicBus.gain.linearRampToValueAtTime(MUSIC_VOL * amount, t + 0.2);
    musicBus.gain.linearRampToValueAtTime(MUSIC_VOL, t + secs);
  }

  function unlock() {
    if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume().then(() => { if (wantMusic && (!music || music.id !== wantMusic)) setMusic(wantMusic); }).catch(() => {});
  }
  const onGesture = () => unlock();
  window.addEventListener('pointerdown', onGesture, true);
  window.addEventListener('keydown', onGesture, true);
  window.addEventListener('touchstart', onGesture, true);

  function preload(ids, onProgress) {
    let count = 0;
    onProgress?.(0, ids.length);
    return Promise.all(ids.map((id) => load(id).finally(() => {
      count++;
      onProgress?.(count, ids.length);
    })));
  }

  shared = { ctx, load, play, setMusic, duck, unlock, preload };
  return shared;
}
