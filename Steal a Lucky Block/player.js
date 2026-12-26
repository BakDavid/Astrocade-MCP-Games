import { standZ } from './plaza.js'
export function createPlayer({ state, scene, rand, box, white, shade, avatar, tag }) {
  const hero = avatar(0x1e2850),
    shadow = shade(0.85),
    display = [],
    p = { x: 0, z: 31, y: 0, vy: 0 }
  hero.body.rotation.y = Math.PI
  const slotLabels = Array.from({ length: 8 }, (_, i) =>
    tag(i % 2 ? 6.28 : -6.28, 3.54, standZ(i), '', '#92ff43', 22),
  )
  const bits = [],
    keys = {}
  function burst(c) {
    for (let j = 0; j < 16; j++)
      bits.push({
        o: box(scene, j % 2 ? c : white, p.x, p.y + 0.5, p.z, 0.18, 0.22, 0.17),
        x: rand() * 10 - 5,
        y: 2 + rand() * 7,
        z: rand() * 10 - 5,
      })
  }

  function reset() {
    if (state.carry) state.carry.wait = 0
    state.carry = null
    state.lineUp = false
    state.turn = null
    p.x = p.y = p.vy = state.yaw = 0
    p.z = 31
    state.pitch = 0.32
    state.cool = 0
    state.dash = state.boost = state.queue = 0
    state.near = null
  }

  return { hero, shadow, display, p, slotLabels, bits, keys, burst, reset }
}
