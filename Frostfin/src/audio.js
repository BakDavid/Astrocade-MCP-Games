// Play starts and unlocks all audio on the same user gesture.
export function harborAudio() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return null;
  const ac = new A(),
    bus = ac.createDynamicsCompressor(),
    buffers = {},
    loops = {},
    last = {};
  // Only compress peaks when several game actions overlap.
  bus.threshold.value = -6;
  bus.knee.value = 5;
  bus.ratio.value = 6;
  bus.connect(ac.destination);
  // Short, fixed sounds fit between consecutive pickups and fast hand sales.
  function makeEffect(seconds, sample) {
    const buffer = ac.createBuffer(1, Math.ceil(seconds * ac.sampleRate), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ac.sampleRate;
      data[i] = sample(t) * Math.min(1, t / 0.0015, (seconds - t) / 0.009);
    }
    return buffer;
  }
  const tau = 2 * Math.PI;
  const pop = makeEffect(0.073, (t) => {
    const phase = tau * (290 * t + 3.8 * (1 - Math.exp(-t / 0.009)));
    return 0.32 * Math.exp(-t / 0.018) * (Math.sin(phase) + 0.14 * Math.sin(2 * phase));
  });
  const coin = makeEffect(0.088, (t) => {
    const strike = (Math.random() - 0.5) * Math.exp(-t / 0.005);
    const ring =
      0.68 * Math.sin(tau * 1180 * t) +
      0.54 * Math.sin(tau * 1873 * t) +
      0.36 * Math.sin(tau * 3070 * t) +
      0.22 * Math.sin(tau * 4117 * t);
    return 0.24 * (1.45 * strike + ring * Math.exp(-t / 0.015));
  });
  function playEffect(id, buffer) {
    const t = ac.currentTime;
    const gap = t - (last[id] ?? -2);
    if (gap < buffer.duration - 0.006) return;
    last[id] = t;
    const node = ac.createBufferSource();
    const gain = ac.createGain();
    node.buffer = buffer;
    gain.gain.value = gap < 0.26 ? 0.72 : 1;
    node.connect(gain);
    gain.connect(bus);
    node.start(t);
  }
  function startLoop(key) {
    const node = ac.createBufferSource(),
      gain = ac.createGain();
    node.buffer = buffers[key];
    node.loop = true;
    gain.gain.value = 0;
    function band(type, hz, stages, volume) {
      let head = node;
      for (let i = 0; i < stages; i++) {
        const filter = ac.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = hz;
        filter.Q.value = -3; // Web Audio low/high-pass resonance is in dB.
        head.connect(filter);
        head = filter;
      }
      const level = ac.createGain();
      level.gain.value = volume;
      head.connect(level);
      level.connect(gain);
    }
    if (key === 'drift') {
      // Keep bass and soft percussion on separate paths around the whistled lead.
      band('lowpass', 760, 4, 1);
      band('highpass', 3600, 3, 0.78);
    } else {
      band('lowpass', key === 'rapids' ? 2800 : 4600, 1, 1);
    }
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
        if (['drift', 'rapids', 'pan'].includes(key)) loops[key] = startLoop(key);
      })
      .catch(() => console.warn('Missing audio', key));
  }
  // Keep each effect's cooldown independent.
  function clip(id, key, start, length, volume, rate, cutoff, cooldown) {
    const t = ac.currentTime;
    if (!buffers[key] || t - (last[id] ?? -2) < cooldown) return;
    last[id] = t;
    const node = ac.createBufferSource(),
      tone = ac.createBiquadFilter(),
      env = ac.createGain();
    node.buffer = buffers[key];
    node.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    tone.type = 'lowpass';
    tone.frequency.value = cutoff;
    tone.Q.value = -3;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.005);
    env.gain.setValueAtTime(volume, t + length * 0.45);
    env.gain.linearRampToValueAtTime(0, t + length);
    node.connect(tone);
    tone.connect(env);
    env.connect(bus);
    node.start(t, start);
    node.stop(t + length);
  }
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
      loops.drift?.setTargetAtTime(boost ? 0.73 : 0.65, t, 0.25);
      loops.rapids?.setTargetAtTime(
        0.18 + 1.04 * Math.max(0, 1 - Math.hypot(x + 260, y - 95) / 560),
        t,
        0.18,
      );
      loops.pan?.setTargetAtTime(
        hot ? 0.59 * Math.max(0, 1 - Math.hypot(x - 150, y - 495) / 290) : 0,
        t,
        0.14,
      );
    },
    throwCash(q) {
      clip('paper', 'till', 0.02, 0.105, 1.22, 0.51 + 0.17 * q, 2400, 0.17);
    },
    cue(id) {
      switch (id) {
        case 'collect':
          return playEffect(id, pop);
        case 'sale':
          return playEffect(id, coin);
        case 'stack':
          return clip(id, 'scoop', 0.25, 0.13, 0.29, 0.72, 1550, 0.2);
        case 'tap':
          return clip(id, 'till', 0.043, 0.1, 0.98, 0.59, 2200, 0.08);
        case 'reward':
          return clip(id, 'till', 0.145, 0.63, 0.74, 0.82, 3800, 0.45);
      }
    },
  };
}
