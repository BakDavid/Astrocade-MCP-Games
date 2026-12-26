import { ribbon } from './ribbons.js'
import { homeLine, baseOffset } from './plaza.js'
export function createRenderer({
  T,
  edit,
  fade,
  state,
  scene,
  camera,
  renderer,
  box,
  ring,
  white,
  dist,
  angle,
  ground,
  garages,
  treeline,
  boundary,
  garageEffects,
  caches,
  guards,
  levels,
  glints,
  shine,
  hero,
  shadow,
  display,
  p,
  slotLabels,
  bits,
  rhythm,
  updateCamera,
  money,
  rate,
  showPrize,
  drawHunters,
  drawMarket,
  drawPark,
  drawHud,
}) {
  const highlight = ring(scene, 0xffed48, 1.66, 0.14, 0)
  const threat = ring(scene, 0xff2444, 2.45, 0.23, 0)
  const runner = ribbon(T, scene)
  const ripple = ring(scene, white, 1, 0.09, 0)
  function draw(dt) {
    if (!edit) rhythm()
    if (state.opening || state.reveal) {
      showPrize(dt)
      return
    }
    const fast = state.dash > 0 || state.boost > 0
    runner.move(p, hero.body.rotation.y, state.data.trail, fast, state.time, dt)
    const { sin, cos, floor, t, lift, back } = updateCamera(dt)
    drawHunters()
    drawPark(camera, p, state.time, dt)
    drawMarket(camera, p, state.time, dt)
    for (const { halo, i, slot } of garageEffects) {
      halo.visible = p.z > -32 && Math.abs(halo.position.x - p.x) < 34
      if (halo.visible) {
        halo.position.y = 0.9 + 0.025 * Math.sin(state.time * 3 + slot)
        halo.material.opacity = 0.67 + 0.26 * Math.sin(state.time * 3 + slot)
      }
    }
    fade(boundary, Math.abs(camera.position.x) > 51, dt)
    fade(treeline, camera.position.z >= baseOffset + 24, dt)
    for (const b of garages) {
      const behind = camera.position.z >= 20.7 + baseOffset && Math.abs(p.x - b.x) <= 19
      fade(b.wall, behind, dt)
      fade(b.sign, behind, dt)
    }
    const air = lift > 0.08,
      step = Math.sin(state.walk),
      bounce = Math.abs(step)
    const stretch = air
      ? Math.min(0.15, Math.abs(p.vy) * 0.011)
      : state.justLanded
        ? -state.justLanded * 2.35
        : state.walk
          ? 0.14 * (bounce - 0.5)
          : 0.025 * Math.sin(state.time * 3)
    const ease = 1 - Math.exp(-dt * 22)
    hero.body.rotation.z += ((air ? -0.11 : step * 0.115) - hero.body.rotation.z) * ease
    hero.body.rotation.x +=
      ((state.dash ? 0.64 : air ? (p.vy > 0 ? -0.18 : 0.32) : state.walk ? 0.24 : 0) -
        hero.body.rotation.x) *
      ease
    hero.g.position.set(p.x, p.y + (p.z > homeLine ? 0.31 : 0.16) + (air ? 0 : bounce * 0.24), p.z)
    hero.g.scale.set(1.25 - stretch * 0.52, 1.25 + stretch, 1.25 - stretch * 0.52)
    hero.limbs.forEach((l, i) => {
      const arm = i % 2,
        side = i < 2 ? 1 : -1
      const target =
        arm && state.carry
          ? -2.82
          : air
            ? arm
              ? -2.42
              : side * 0.86 + 0.15
            : step * side * (arm ? -1.14 : 1.04)
      l.rotation.x += (target - l.rotation.x) * ease
      l.rotation.z += ((arm ? side * (air ? 0.68 : 0.16 + bounce * 0.2) : 0) - l.rotation.z) * ease
    })
    shadow.position.set(p.x, floor + (p.z > homeLine ? 0.31 : 0.16), p.z)
    ripple.visible = state.justLanded > 0
    if (ripple.visible) {
      ripple.position.set(p.x, floor + 0.12, p.z)
      ripple.scale.setScalar(2.5 - state.justLanded * 13)
      ripple.material.opacity = state.justLanded * 6
    }

    slotLabels.forEach((v, i) => {
      if (!display[i]) v.el.textContent = ''
    })
    display.forEach((o, i) => {
      o.position.y = 0.85
      slotLabels[i].el.textContent = money(rate(state.data.team[i])) + '/s'
    })
    highlight.visible = !!state.near
    if (state.near) {
      const c = state.near
      highlight.position.set(c.x, c.h + 0.13, c.z)
      highlight.scale.setScalar((c.special ? 1.26 : 1) + 0.07 * Math.sin(state.time * 7))
    }
    let spark = 0
    for (const c of caches) {
      const active = c === state.carry || c === state.pending
      const dz = (c.z - p.z) * cos - (c.x - p.x) * sin,
        dx = (c.x - p.x) * cos + (c.z - p.z) * sin
      const blocked = dz > -0.9 && dz < back + 1 && Math.abs(dx) < 1.9
      c.shadow.visible = !active && !c.wait && levels[c.t].visible
      c.loot.visible = active || (c.shadow.visible && dist(p, c) < 62)
      if (!c.loot.visible) continue
      const rayY = p.y + 1.35 + (camera.position.y - p.y - 1.35) * Math.max(0, dz / back)
      fade(c.loot, !active && blocked && dz > -0.42 && Math.abs(rayY - c.h - 1.57) < 2.3, dt)
      if (active && c.loot.parent !== scene) scene.add(c.loot)
      c.loot.position.set(
        active ? p.x : c.x,
        active
          ? p.y + 3.99 + (state.opening ? 0.38 * Math.sin(state.opening * 13) : 0)
          : c.h + 1.57 + 0.19 * Math.sin(state.time * 2.7),
        active ? p.z : c.z,
      )
      c.loot.scale.setScalar(active ? 1.33 : c.special ? 2.36 : 1.9)
      c.loot.rotation.y = Math.sin(state.time * 1.4) * 0.52
      if (!active && dist(p, c) < 32) {
        for (let j = 0; j < 3; j++) {
          const a = state.time * 1.7 + j * 2.094 + c.x,
            k = Math.max(0, Math.sin(a * 2.4))
          if (k < 0.06) continue
          shine.position.copy(c.loot.position)
          shine.position.x += Math.cos(a) * 1.61
          shine.position.y += Math.sin(a * 1.28) * 1.16
          shine.position.z += Math.sin(a) * 1.61
          shine.rotation.set(0, -state.yaw, 0.14)
          for (let i = 0; i < 2; i++) {
            shine.scale.set(i ? 0.066 * k : 0.43 * k, i ? 0.49 * k : 0.066 * k, 0.061)
            shine.updateMatrix()
            glints.setMatrixAt(spark++, shine.matrix)
          }
        }
      }
    }
    glints.count = spark
    glints.instanceMatrix.needsUpdate = true
    threat.visible = false
    for (const g of guards) {
      const chase = g.chasing
      if (chase) {
        threat.visible = true
        threat.position.set(g.x, g.h + 0.14, g.z)
        threat.material.opacity = g.lock ? 1 : 0.6 + 0.27 * Math.sin(state.time * 12)
        threat.material.color.setHex(g.lock ? 0xffe630 : 0xff2444)
      }
      const swing = Math.sin(g.stride),
        run = Math.min(1, Math.hypot(g.vx, g.vz) / 7),
        hop = Math.abs(swing),
        squash = (hop - 0.5) * run * 0.2
      g.g.visible = dist(g, p) < 68
      g.far.visible = !g.g.visible
      const depth = (g.z - p.z) * cos - (g.x - p.x) * sin
      fade(
        g.g,
        depth > 0.35 &&
          depth < back + 1 &&
          Math.abs((g.x - p.x) * cos + (g.z - p.z) * sin) < 2.8 &&
          Math.abs(p.y + 1.5 + ((camera.position.y - p.y - 1.5) * depth) / back - g.h - 3) < 5,
        dt,
      )
      g.shadow.visible = true
      g.head.scale.set(1.46 - squash, 1.46 + squash + 0.045 * Math.cos(state.time * 4), 1.46)
      for (const fan of g.props) fan.rotation.z = state.time * (chase ? 33 : 15)

      g.head.rotation.z = swing * (0.06 + run * 0.11)
      g.head.rotation.x = (chase || g.rival ? 0.29 : 0.05) + 0.08 * Math.sin(2 * g.stride)
      const y = ground(g.z)
      g.g.position.set(
        g.x,
        y + 0.12 + (g.t === 3 ? 0.57 * Math.sin(state.time * 2.7) : 0) + hop * (0.12 + run * 0.49),
        g.z,
      )
      g.shadow.position.set(g.x, y + 0.07, g.z)
      const facing = chase
        ? Math.atan2(p.x - g.x, p.z - g.z)
        : g.rival
          ? Math.atan2(g.rival.x - g.x, g.rival.z - g.z)
          : Math.hypot(g.vx, g.vz) > 0.25
            ? Math.atan2(g.vx, g.vz)
            : g.g.rotation.y
      g.g.rotation.y += angle(facing - g.g.rotation.y) * Math.min(1, dt * (chase ? 13 : 6))
      g.far.position.copy(g.g.position)
      g.far.rotation.y = g.g.rotation.y
      g.limbs.forEach(
        (l, i) => (l.rotation.x = swing * (0.16 + 0.68 * run) * (i === 0 || i === 3 ? 1 : -1)),
      )
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]
      b.y -= 20 * dt
      b.o.position.x += b.x * dt
      b.o.position.y += b.y * dt
      b.o.position.z += b.z * dt
      b.o.rotation.z += dt * 8
      if (b.o.position.y < ground(b.o.position.z) || b.y < -11) {
        scene.remove(b.o)
        bits.splice(i, 1)
      }
    }
    drawHud(t, cos)
    renderer.render(scene, camera)
  }

  return { draw }
}
