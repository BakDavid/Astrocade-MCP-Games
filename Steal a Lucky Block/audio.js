export function createAudio({ state }) {
  let audio
  const track = new Audio(
    'https://d16qq0o35va7kz.cloudfront.net/images/Google_113285622117126701486/1798294755714_01MASBGPC26G8906787WPMAG1N.mp3',
  )
  track.loop = true
  track.preload = 'auto'
  track.volume = 0.215
  let pending = false
  function syncMusic() {
    if (!state.started || !state.sound || document.hidden) {
      track.pause()
      return
    }
    if (track.paused && !pending) {
      pending = true
      track
        .play()
        .catch(() => {})
        .finally(() => (pending = false))
    }
  }
  document.addEventListener('visibilitychange', syncMusic)
  function voice(freq, end, duration, volume, type = 'sine', delay = 0) {
    if (!audio || !state.sound || audio.state !== 'running') return
    const t = audio.currentTime + delay,
      o = audio.createOscillator(),
      v = audio.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(end, t + duration)
    v.gain.setValueAtTime(0.0001, t)
    v.gain.exponentialRampToValueAtTime(volume, t + 0.009)
    v.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(v)
    v.connect(audio.destination)
    o.start(t)
    o.stop(t + duration + 0.01)
  }
  function beep(f) {
    if (f === 115 || f === 110) {
      voice(f, 40, 0.22, 0.21, 'triangle')
      return
    }
    if (f === 260 || f === 200) {
      voice(f, f * 3.4, 0.28, 0.13, 'triangle')
      voice(f / 2, f * 1.6, 0.15, 0.07)
      return
    }
    const seq = f === 810 ? [1, 1.25, 1.5, 2, 2.5] : f === 370 ? [1, 1.2, 1.5, 1.8] : [1, 1.5, 2]
    seq.forEach((v, i) => {
      voice(f * v, f * v, 0.46, 0.085, 'sine', i * (f === 370 ? 0.19 : 0.076))
      voice((f * v) / 2, (f * v) / 2, 0.27, 0.04, 'triangle', i * 0.077)
    })
  }
  function rhythm() {
    const volume = state.opening ? 0.075 : state.reveal ? 0.14 : state.carry ? 0.23 : 0.215
    if (Math.abs(volume - track.volume) > 0.003) track.volume += (volume - track.volume) * 0.1
  }
  function unlock() {
    syncMusic()
    if (!audio && window.AudioContext) audio = new AudioContext()
    if (audio?.state === 'suspended') audio.resume()
  }

  return { syncMusic, beep, voice, rhythm, unlock }
}
