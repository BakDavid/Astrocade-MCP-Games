import { homeLine, baseOffset } from './plaza.js'
export function createSimulation({
  cfg,
  $,
  root,
  state,
  gold,
  clamp,
  dist,
  angle,
  span,
  tier,
  ground,
  caches,
  guards,
  pads,
  hero,
  p,
  keys,
  burst,
  reset,
  beep,
  voice,
  income,
  notify,
  jump,
  inputReset,
  autoOpen,
  hatch,
  hunters,
  display,
  stalls,
  exhibits,
  obstacles,
  hunt,
  dropBag,
}) {
  let alarm = 0
  function drive(dt) {
    if (state.reveal) {
      state.reveal = Math.max(0, state.reveal - dt)
      if (!state.reveal) {
        root.classList.remove('show')
        $('#result').textContent = ''
        burst(gold)
        inputReset()
      }
      return
    }
    if (state.opening) {
      state.opening -= dt
      if (state.opening <= 0) hatch()
      return
    }
    state.boost = Math.max(0, state.boost - dt)
    state.queue = Math.max(0, state.queue - dt)
    if (state.queue && p.y === ground(p.z)) jump()
    state.cool = Math.max(0, state.cool - dt)
    state.dash = Math.max(0, state.dash - dt)
    state.grace -= dt
    state.data.cash += income() * dt
    if (keys.arrowleft || keys.arrowright) {
      state.lineUp = false
      state.turn = null
      state.yaw += dt * 2.7 * (!!keys.arrowright - !!keys.arrowleft)
    }
    state.pitch = clamp(state.pitch + dt * (!!keys.arrowdown - !!keys.arrowup), 0.08, 0.92)
    if (state.turn !== null) {
      const d = angle(state.turn - state.yaw)
      state.yaw += clamp(d, -dt * 9, dt * 9)
      if (Math.abs(d) < 0.03) state.turn = null
    }
    let dx = (state.stick?.dx || 0) + !!keys.d - !!keys.a,
      dz = (state.stick?.dz || 0) + !!keys.s - !!keys.w
    if (Math.hypot(dx, dz) < 0.12) dx = dz = 0

    const len = Math.max(1, Math.hypot(dx, dz)),
      speed = cfg.speed * (state.dash ? 2.28 : state.boost ? 1.66 : 1)
    let vx = (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / len,
      vz = (dz * Math.cos(state.yaw) + dx * Math.sin(state.yaw)) / len
    if (state.turn !== null || state.pending) {
      vx = 0
      vz = 0
    }
    p.x = clamp(p.x + vx * dt * speed, -46, 46)
    const z = clamp(p.z + vz * dt * speed, -5 - span * 7 + 2, 21.5 + baseOffset)
    const gravity = p.gravity || 32
    p.y += p.vy * dt - gravity * 0.5 * dt * dt
    p.vy -= gravity * dt
    if (ground(z) <= p.y + 0.06 || ground(z) <= ground(p.z)) p.z = z

    if (state.carry && state.lineUp && p.z >= 0) {
      state.lineUp = false
      if (Math.abs(p.x) < 4 && Math.abs(dx) < 0.3) state.turn = Math.atan2(-p.x, p.z - homeLine)
    }
    for (const shop of stalls) {
      if (p.y > 5) continue
      const dx = p.x - shop.g.position.x,
        dz = p.z - shop.g.position.z
      const d = Math.hypot(dx, dz)
      if (d < 3.5 && d > 0.001) {
        p.x += dx * (3.5 / d - 1)
        p.z += dz * (3.5 / d - 1)
      }
    }
    if (p.z > 9)
      for (const o of obstacles) {
        if (p.y > o.h) continue
        const d = dist(o, p)
        if (d < o.r && d > 0.001) {
          p.x += (p.x - o.x) * (o.r / d - 1)
          p.z += (p.z - o.z) * (o.r / d - 1)
        }
      }
    const floor = ground(p.z)
    if (p.y <= floor) {
      if (p.vy < -10) {
        state.justLanded = 0.13
        beep(115)
      }
      p.gravity = 32
      p.y = floor
      p.vy = 0
    }
    state.justLanded = Math.max(0, state.justLanded - dt)
    if (Math.hypot(vx, vz) > 0.08) {
      hero.body.rotation.y += angle(Math.atan2(vx, vz) - hero.body.rotation.y) * dt * 15
      state.walk += dt * Math.min(17, speed * 1.14)
    } else state.walk = 0
    const pad = pads[tier(p.z)]
    if (pad && pad !== state.lastPad && dist(p, pad) < 2.4 && p.y < pad.h + 0.85) {
      state.lastPad = pad
      state.boost = 1.05
      beep(200)
      burst(0x27eaff)
    }
    if (state.carry && p.z >= homeLine && Math.abs(p.x) < 9.7) {
      state.boost = 0
      state.pending = state.carry
      state.carry = null
      state.pending.wait = 8
      state.turn = null
      p.vy = 0
      p.y = 0
      autoOpen()
      return
    }
    state.near = null
    state.stand = state.carry ? -1 : display.findIndex((o) => dist(o.position, p) < 3.15 && p.y < 2)
    state.exhibit = !state.carry && p.y < 2 && exhibits.find((o) => dist(o, p) < 3.6)
    state.vendor = state.carry ? null : stalls.find((o) => p.y < 2 && o.contains(p))
    for (const c of caches) {
      c.wait = Math.max(0, c.wait - dt)
      if (
        !state.pending &&
        !state.carry &&
        !c.wait &&
        tier(p.z) === c.t &&
        dist(p, c) < 3.2 &&
        p.y - c.h < 3.6
      )
        state.near = c
    }
    hunt(dt)
    for (const g of guards) {
      // Guards defend their own terrace. Accelerate toward a moving target, even on patrol return.
      const chase = !!state.carry && g.t <= state.carry.t && tier(p.z) === g.t
      if (chase && !g.chasing) g.warning = 0.85
      if (!chase) g.lock = 0
      g.chasing = chase
      g.warning = Math.max(0, (g.warning || 0) - dt)
      g.rival = chase ? null : hunters.find((b) => b.bag?.t === g.t && tier(b.z) === g.t)
      const target = chase ? p : g.rival
      const x = target ? target.x : 4 + Math.sin(state.time * 0.58 + g.t) * 7
      const z = target ? target.z : -17 - span * g.t + Math.cos(state.time + g.t) * 2
      const d = Math.hypot(x - g.x, z - g.z)
      const speed = chase ? (8.4 + g.t * 0.5) * cfg.pursuit : g.rival ? 7 + g.t * 0.46 : 6
      const k = Math.min(5, speed / (d || 1)),
        ease = 1 - Math.exp(-dt * (target ? 10 : 5))
      g.vx += ((x - g.x) * k - g.vx) * ease
      g.vz += ((z - g.z) * k - g.vz) * ease
      const edge = -5 - span * g.t
      g.x = clamp(g.x + g.vx * dt, -46, 46)
      g.z = clamp(g.z + g.vz * dt, edge - span + 0.3, edge - 0.3)
      g.stride += dt * (1.3 + Math.hypot(g.vx, g.vz) * 0.77)
      if (chase) {
        alarm -= dt
        if (d < 7 && alarm <= 0) {
          alarm = 0.15 + d * 0.052
          voice(170, 72, 0.19, 0.095)
        }
        // Require sustained contact so a fast crossing is escapable.
        const danger = d < 2.45 && !g.warning && state.grace < 0 && !state.dash && p.y < g.h + 3
        g.lock = danger ? (g.lock || 0) + dt : 0
        if (g.lock >= 0.32) {
          reset()
          notify('Caught!')
          beep(110)
        }
      } else if (g.rival && d < 1.68 && g.rival.wait <= 0 && g.rival.y < g.h + 3) {
        dropBag(g.rival, true)
        g.rival = null
      }
    }
  }

  return { drive }
}
