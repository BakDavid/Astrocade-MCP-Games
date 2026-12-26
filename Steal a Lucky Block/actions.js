export function createActions({
  rises,
  tier,
  $,
  state,
  white,
  paints,
  ground,
  p,
  keys,
  burst,
  beep,
  jumpHeight,
}) {
  const fingers = new Map()
  function inputReset() {
    for (const k in keys) delete keys[k]
    fingers.clear()
    state.stick = null
    $('#stick div').style.transform = 'none'
  }
  function interact() {
    if (!state.ready || state.paused || state.opening || state.reveal) return
    if (state.near && !state.carry) {
      state.carry = state.near
      state.near = null
      state.lastPad = null
      state.boost = 0
      // Face the entrance to the shopping lane before lining up with home.
      state.turn = Math.atan2(-p.x, p.z)
      state.lineUp = true
      state.grace = state.carry.t === 0 ? 1.95 : 1.35
      beep(490)
      burst(paints[state.carry.t])
    }
  }
  function jump() {
    if (!state.ready || state.paused || state.opening || state.pending || state.reveal) return
    if (p.y > ground(p.z) + 0.01 || p.vy > 0) {
      state.queue = 0.14
      return
    }
    state.queue = 0
    // Match the next cliff so a late-game jump stays controllable in the plaza.
    const height = Math.min(jumpHeight(), (rises[tier(p.z) + 1] || 3) + 1)
    p.gravity = Math.max(32, (2 * height) / 0.85 ** 2)
    p.vy = Math.sqrt(2 * p.gravity * (height + 0.06))
    beep(260)
    burst(white)
  }
  function sprint() {
    if (
      (keys.w ||
        keys.a ||
        keys.s ||
        keys.d ||
        (state.stick && Math.hypot(state.stick.dx, state.stick.dz) > 0.12)) &&
      state.ready &&
      !state.pending &&
      !state.paused &&
      !state.reveal &&
      state.cool <= 0
    ) {
      state.dash = 0.43
      state.cool = 4 - 0.48 * state.data.boost
      beep(200)
    }
  }

  return { interact, jump, sprint, inputReset, fingers }
}
