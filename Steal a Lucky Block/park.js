import { crosses } from './occlusion.js'
import { skins } from './fashion.js'
export function buildPark({
  fade,
  scene,
  group,
  box,
  ring,
  bake,
  thin,
  surface,
  white,
  gold,
  ink,
  outfit,
  avatar,
}) {
  const lamps = [],
    exhibits = [],
    zones = [],
    obstacles = []
  for (const s of [-1, 1]) {
    const plaza = group(scene),
      land = group(plaza),
      water = group(plaza),
      crown = group(plaza),
      cx = s * 30
    zones.push({ plaza, water, cx, crown })
    surface(plaza, 0x83dc59, s * 34, 0.03, 16, 36, 37, 2, false, true)
    for (const x of [20, 40]) surface(plaza, 0xffd69a, s * x, 0.065, 16, 6, 40, 2, false, true)
    for (const z of [11, 28]) surface(plaza, 0xffcf96, s * 33, 0.085, z, 34, 5, 2, false, true)
    surface(plaza, 0xffce95, cx, 0.07, 12, 10, 14, 2, false, true)
    // Two tier stone fountains with a moving crown of droplets.
    for (const [w, h, c] of [
      [8, 0.32, 0xc0adcc],
      [7.6, 0.64, white],
      [6.85, 0.68, 0x16c7ed],
      [2, 1.48, 0xb7bddf],
      [3.6, 1.69, white],
      [3.18, 1.74, 0x49faff],
      [0.82, 2.48, 0x7685b7],
      [1.44, 2.71, white],
    ]) {
      box(h > 0.7 ? crown : land, c, cx, h / 2, 19, w, h, w)
    }
    obstacles.push({ x: cx, z: 19, r: 4.6, h: 2.9 })
    box(crown, gold, cx, 3.27, 19, 0.83, 0.83, 0.83).rotation.z = 0.785
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      for (let j = 0; j < 7; j++) {
        const u = j / 7,
          r = 0.54 + u * 2.35
        box(
          water,
          j % 3 ? 0x59edff : white,
          cx + Math.sin(a) * r,
          2.54 + u * 3 - u * u * 5,
          19 + Math.cos(a) * r,
          0.18,
          0.27,
          0.18,
        )
      }
    }
    for (const x of [24, 36, 45]) {
      for (const z of [8, 25]) {
        const px = x * s,
          lamp = group(plaza)
        lamps.push({ px, z, lamp })
        box(lamp, 0x28445d, px, 2.25, z, 0.2, 4.5, 0.2)
        box(lamp, ink, px, 0.42, z, 0.54, 0.84, 0.54)
        box(lamp, 0xfff8b4, px, 4.84, z, 0.69, 1, 0.69)
        for (const h of [4.34, 5.4]) box(lamp, 0x28445d, px, h, z, 0.91, 0.16, 0.91)
        box(lamp, gold, px, 5.61, z, 0.35, 0.32, 0.35)
        bake(lamp, thin)
      }
      for (const z of [15, 23.5]) {
        const px = x * s
        for (const y of [0.34, 0.65]) box(land, y < 0.5 ? 0xd59370 : 0x199457, px, y, z, 2.2, 0.53, 1.86)
        for (let j = 0; j < 6; j++)
          box(
            land,
            [0xff5570, white, gold][j % 3],
            px + ((j % 3) - 1) * 0.6,
            1 + Math.sin(j) * 0.09,
            z + (j < 3 ? -0.34 : 0.34),
            0.39,
            0.38,
            0.39,
          )
      }
    }
    for (const x of [16.4, 43.6]) {
      const px = x * s,
        dir = Math.sign(cx - px)
      // The backrest is on the outside, facing the seat toward the fountain.
      for (let i = -1; i <= 1; i++) box(land, 0xd97536, px + i * 0.38, 0.79, 19, 0.34, 0.2, 4)
      for (const k of [-1, 1]) {
        box(land, ink, px, 0.44, 19 + 1.53 * k, 1.18, 0.85, 0.22)
        box(land, ink, px - dir * 0.52, 1.19, 19 + 1.53 * k, 0.19, 1.1, 0.19)
      }
      for (const y of [1.18, 1.59]) box(land, 0xf09b51, px - dir * 0.5, y, 19, 0.2, 0.33, 4)
      obstacles.push({ x: px, z: 19, r: 1.55, h: 1.8 })
    }
    // Life-size display models share the geometry used by the fitting room.
    for (let i = 0; i < 3; i++) {
      const id = (s < 0 ? [2, 4, 6] : [3, 1, 5])[i],
        x = s * [8.5, 25, 35][i],
        z = i ? 31.8 : 28.2
      const base = group(plaza, x, 0, z),
        stand = group(base),
        color = skins[id][3]
      for (const [w, h, c, y] of [
        [3.5, 0.37, ink, 0.19],
        [3.26, 0.19, color, 0.46],
        [3.06, 0.15, white, 0.62],
      ])
        box(stand, c, 0, y, 0, w, h, w)
      bake(stand, thin)
      const m = outfit(id).g.clone()
      base.add(m)
      m.scale.setScalar(1.47)
      m.position.y = 0.69
      const halo = ring(base, color, 1.36, 0.11, 0.73)
      exhibits.push({ x, z, id, m, base, halo })
      obstacles.push({ x, z, r: 1.96, h: 4.55 })
    }
    const guest = avatar(s < 0 ? 0x2559b1 : 0x328c6e, s < 0 ? 0xff9931 : 0xff5178)
    plaza.add(guest.g)
    guest.g.position.set(43.48 * s, 0.34, 19)
    guest.g.rotation.y = (-s * Math.PI) / 2
    guest.limbs[0].rotation.x = guest.limbs[2].rotation.x = -1.38
    // Low hedges frame the lawns without blocking camp doors.
    for (const k of [-1, 1]) {
      for (const z of [3, 20]) {
        const x = cx + k * (z === 20 ? 6.6 : 0)
        if (z !== 20 && k === 1) continue
        const w = z === 20 ? 1.5 : 5,
          depth = z === 20 ? 4 : 1.55
        box(land, 0x166049, x, 0.42, z, w, 0.72, depth)
        box(land, 0x37bc54, x, 0.86, z, w + 0.14, 0.51, depth + 0.14)
        box(land, 0x92e948, x, 1.14, z, w + 0.08, 0.14, depth + 0.08)
        for (let i = -1; i <= 1; i++)
          box(land, i ? 0xff7689 : white, x + i * w * 0.32, 1.27, z + i * depth * 0.25, 0.34, 0.28, 0.36)
      }
    }
    bake(crown, thin)
    bake(land, thin)
    bake(water, null)
  }
  function drawPark(camera, p, t, dt) {
    for (const { lamp, px, z } of lamps) fade(lamp, crosses(camera, p, px, z, 1.12, 5.9), dt)
    for (const zone of zones) {
      zone.plaza.visible = p.z > -48
      const dx = camera.position.x - p.x,
        dz = camera.position.z - p.z
      const u = ((zone.cx - p.x) * dx + (19 - p.z) * dz) / (dx * dx + dz * dz || 1)
      const blocked =
        u > 0 &&
        u < 1.1 &&
        Math.hypot(zone.cx - p.x - u * dx, 19 - p.z - u * dz) < 2.6 &&
        u * camera.position.y < 4
      fade(zone.crown, blocked, dt)
      fade(zone.water, blocked, dt)
      zone.water.position.y = Math.sin(6 * t) * 0.105
    }
    for (const a of exhibits) {
      const x = camera.position.x - p.x,
        z = camera.position.z - p.z
      const u = ((a.x - p.x) * x + (a.z - p.z) * z) / (x * x + z * z || 1)
      fade(
        a.base,
        u > 0.03 &&
          u < 1.1 &&
          Math.hypot(a.x - p.x - u * x, a.z - p.z - u * z) < 1.65 &&
          camera.position.y * u < 5,
        dt,
      )
      a.m.rotation.y =
        Math.atan2(camera.position.x - a.x, camera.position.z - a.z) + Math.sin(t * 1.6 + a.id) * 0.22
      a.halo.material.opacity = 0.7 + 0.3 * Math.sin(t * 3 + a.id)
    }
  }
  return { drawPark, exhibits, obstacles }
}
