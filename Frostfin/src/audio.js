// Play starts and unlocks all audio on the same user gesture.
export function harborAudio() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return null;
  const ac = new A(),
    bus = ac.createDynamicsCompressor(),
    buffers = {},
    loops = {},
    last = {};
  bus.connect(ac.destination);
  function source(key, volume, rate = 1, loop = false) {
    if (!buffers[key]) return;
    const node = ac.createBufferSource(),
      gain = ac.createGain();
    node.buffer = buffers[key];
    node.playbackRate.value = rate;
    node.loop = loop;
    gain.gain.value = volume;
    node.connect(gain);
    gain.connect(bus);
    node.start();
    return gain.gain;
  }
  for (const key of ['drift', 'rapids', 'pan', 'till', 'scoop']) {
    fetch(lib.getAsset(key).url)
      .then((r) => r.arrayBuffer())
      .then((b) => ac.decodeAudioData(b))
      .then((buf) => {
        if (ac.state === 'closed') return;
        buffers[key] = buf;
        if (['drift', 'rapids', 'pan'].includes(key)) loops[key] = source(key, 0, 1, true);
      })
      .catch(() => console.warn('Missing audio', key));
  }
  function play(key, volume, delay) {
    const t = ac.currentTime;
    if (t - (last[key] ?? -2) < delay || !buffers[key]) return;
    last[key] = t;
    source(key, volume, 0.94 + Math.random() * 0.15);
  }
  function note(hz, vol, duration, delay = 0, bend = 1) {
    const t = ac.currentTime + delay;
    for (let k of [1, 2.01, 3.98]) {
      const o = ac.createOscillator(),
        v = ac.createGain();
      o.frequency.setValueAtTime(hz * k, t);
      o.frequency.exponentialRampToValueAtTime(hz * k * bend, t + duration * 0.6);
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(vol / (k * k), t + 0.008);
      v.gain.exponentialRampToValueAtTime(0.0001, t + duration / k + 0.01);
      o.connect(v);
      v.connect(bus);
      o.start(t);
      o.stop(t + duration + 0.02);
    }
  }
  let count = 0;
  return {
    resume() {
      if (ac.state === 'suspended') ac.resume();
    },
    suspend() {
      ac.suspend();
    },
    close() {
      ac.close();
    },
    mix(x, y, hot, boost) {
      const t = ac.currentTime;
      loops.drift?.setTargetAtTime(boost ? 0.38 : 0.3, t, 0.25);
      loops.rapids?.setTargetAtTime(
        0.045 + 0.34 * Math.max(0, 1 - Math.hypot(x + 260, y - 95) / 560),
        t,
        0.18,
      );
      loops.pan?.setTargetAtTime(
        hot ? 0.38 * Math.max(0, 1 - Math.hypot(x - 150, y - 495) / 290) : 0,
        t,
        0.14,
      );
    },
    throwCash(q) {
      note(280 + q * 390, 0.038, 0.105, 0, 1.26);
      note(860 + q * 400, 0.032, 0.17, 0.29, 0.86);
      if (q > 0.99) play('till', 0.17, 0.55);
    },
    cue(hz) {
      if (hz === 740) {
        play('till', 0.24, 0.92);
        note([587, 740, 880, 1175][count++ % 4], 0.045, 0.26);
        return;
      }
      if (hz === 190) {
        play('pan', 0.016, 6);
        return;
      }
      if (hz === 345 || hz === 340) {
        note(420, 0.055, 0.16, 0, 0.49);
        note(670, 0.04, 0.12, 0.045, 0.58);
        return;
      }
      if (hz === 162) {
        note(185, 0.05, 0.22, 0, 0.72);
        return;
      }
      if ([390, 520, 540, 510, 400].includes(hz)) {
        (hz === 390 ? [440, 554, 740] : [587, 740, 880, 1175, 1480]).forEach((v, i) =>
          note(v, 0.064, 0.56, i * 0.082),
        );
        return;
      }
      play('scoop', 0.14, 0.49);
      note(360 + hz * 0.53, 0.055, 0.22, 0, 1.52);
    },
  };
}
