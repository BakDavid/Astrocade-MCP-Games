import { crosses } from './occlusion.js'
// Physical shops, interaction pads and a clear sprint lane to the bases.
export function buildMarket({
  fade,
  scene,
  group,
  box,
  T,
  state,
  hex,
  white,
  ink,
  gold,
  bake,
  thin,
  avatar,
  billboard,
  surface,
}) {
  const stalls = [],
    decor = group(scene)
  // One continuous tiled arcade with paired stalls on either side of the runner.
  surface(scene, 0xffbb73, 0, 0.06, 15.5, 32, 36, 2, false, true)
  surface(scene, 0x33b8d7, 0, 0.095, 15.5, 9, 40.8, 3, false, true)
  const posts = []
  for (const z of [1, 13, 25]) {
    const span = group(scene, 0, 0, z)
    for (const side of [-1, 1]) {
      const x = side * 7.7
      box(span, 0x7f3935, x, 5.25, 0, 0.52, 10.5, 0.52)
      box(span, 0xffbc41, x, 10.38, 0, 0.89, 0.54, 0.88)
      box(span, 0x753649, x, 0.65, 0, 1.08, 1.3, 1.08)
      box(span, 0xffce52, x, 1.31, 0, 1.16, 0.19, 1.16)
      box(span, 0x562243, x - side * 0.87, 10.09, 0, 2, 0.19, 0.25)
      box(span, 0xffef92, x - side * 1.6, 9.48, 0, 0.68, 0.94, 0.68)
      for (const y of [8.95, 9.98]) box(span, 0xa43734, x - side * 1.6, y, 0, 0.84, 0.17, 0.84)
    }
    for (let i = -6; i <= 6; i++) {
      const y = 9.65 + 0.023 * i * i
      box(span, 0x57243e, i * 1.18, y, 0, 1.25, 0.085, 0.09).rotation.z = i * 0.04
      const color = [0xfc425d, 0xffcc18, 0x1bdbb7, 0x9972ff][(i + 6 + z) % 4]
      box(span, color, i * 1.18, y - 0.33, 0, 0.76, 0.62, 0.09)
      box(span, color, i * 1.18, y - 0.61, 0, 0.54, 0.54, 0.09).rotation.z = 0.785
    }
    bake(span, thin)
    posts.push(span)
  }
  for (const side of [-1, 1]) {
    for (const x of [49]) {
      for (const z of [3, 19]) {
        box(decor, 0x522d83, x * side, 0.36, z, 4, 0.72, 4)
        box(decor, 0x66cc4a, x * side, 0.85, z, 4.14, 0.33, 4.14)
        box(decor, 0x95512c, x * side, 2.55, z, 0.91, 3.8, 0.91)
        for (let j = 0; j < 3; j++)
          box(decor, [0x119753, 0x34bf41, 0x85e643][j], x * side, 4.2 + j * 1.35, z, 4 - j, 1.9, 4 - j)
      }
    }
  }
  bake(decor, thin)
  // A shared footprint for the floor highlight and the rotated interaction bounds.
  const width = 4.65,
    offset = 5.2
  const square = new T.PlaneGeometry(width, width)
  const border = new T.CylinderGeometry(
    width / Math.SQRT2,
    width / Math.SQRT2,
    0.92,
    4,
    1,
    true,
    Math.PI / 4,
  )
  const glow = document.createElement('canvas')
  glow.width = 4
  glow.height = 64
  const ctx = glow.getContext('2d')
  const falloff = ctx.createLinearGradient(0, 0, 0, 64)
  falloff.addColorStop(0, '#ffffff00')
  falloff.addColorStop(1, '#ffffffff')
  ctx.fillStyle = falloff
  ctx.fillRect(0, 0, 4, 64)
  const lightMap = new T.CanvasTexture(glow)
  for (const [name, x, z, c, dark] of [
    ['SKINS', -30, 4, 0x14cfbf, 0x116c89],
    ['TRAILS', 30, 4, 0xff7357, 0x992761],
    ['JUMP', -10, 7, 0x26d967, 0x087e54],
    ['DASH', 10, 7, 0xff842f, 0xb34122],
    ['LUCK', -10, 19, 0x9362ff, 0x5137b0],
    ['GIFTS', 10, 19, 0xff559e, 0xa31a64],
  ]) {
    const g = group(scene, x, 0, z),
      side = Math.sign(x),
      angle = Math.abs(x) > 20 ? 0 : -side * 1.21
    g.rotation.y = angle
    const stall = group(g)
    box(stall, dark, 0, 0.22, 0, 9, 0.44, 5.7)
    box(stall, c, 0, 1.1, 1.76, 8, 1.85, 1.47)
    box(stall, 0xffdc98, 0, 2.05, 1.76, 8.35, 0.24, 1.65)
    box(stall, dark, 0, 2.5, -1.7, 8, 4.5, 0.38)
    for (const a of [-1, 1]) {
      box(stall, c, a * 3.79, 2.65, 0.4, 0.45, 4.9, 4.52)
      box(stall, white, a * 3.8, 2.3, 2.65, 0.35, 4.6, 0.34)
      for (let i = 0; i < 2; i++) {
        box(
          stall,
          name === 'GIFTS'
            ? 0xf92a70
            : name === 'JUMP'
              ? 0x39e587
              : name === 'DASH'
                ? 0xff6833
                : 0x9e62fa,
          a * (2.45 - i),
          2.35,
          1.7,
          0.79,
          0.55,
          0.72,
        )
        box(stall, gold, a * (2.45 - i), 2.35, 1.7, 0.16, 0.59, 0.78)
      }
    }
    box(stall, dark, 0, 5, 0, 9.3, 0.55, 5.65)
    for (let j = -4; j <= 4; j++) {
      const tone = j % 2 ? white : c
      box(stall, tone, j, 4.95, 2.36, 1.01, 0.36, 2.18).rotation.x = 0.31
      box(stall, tone, j, 4.42, 3.31, 1, 0.59, 0.36)
    }
    box(stall, c, 0, 5.5, -0.4, 8.65, 0.61, 4.37)
    box(stall, ink, 0, 6.53, 1.22, 7.74, 2.58, 0.65)
    box(stall, c, 0, 6.54, 1.55, 7.26, 2.14, 0.13)
    bake(stall, thin)
    const sign = billboard(0, 6.52, 1.67, name, 'white')
    sign.rotation.y = 0
    sign.scale.setScalar(0.78)
    g.add(sign)
    const vendor = avatar(dark, c)
    g.add(vendor.g)
    vendor.g.position.set(0, 1.23, 0.84)
    vendor.g.scale.setScalar(1.29)
    const x0 = x + Math.sin(angle) * offset,
      z0 = z + Math.cos(angle) * offset
    const zone = group(scene, x0, 0.145, z0)
    zone.rotation.y = angle
    const tile = document.createElement('canvas')
    tile.width = tile.height = 256
    const brush = tile.getContext('2d')
    brush.fillStyle = hex(c)
    brush.fillRect(0, 0, 256, 256)
    brush.strokeStyle = 'white'
    brush.lineWidth = 7
    brush.strokeRect(4, 4, 248, 248)
    brush.strokeStyle = '#ffffff80'
    brush.lineWidth = 3
    brush.strokeRect(17, 17, 222, 222)
    for (let j = 0; j < 4; j++) {
      brush.strokeStyle = 'white'
      brush.lineWidth = 12
      brush.beginPath()
      brush.moveTo(11, 54)
      brush.lineTo(11, 11)
      brush.lineTo(54, 11)
      brush.stroke()
      brush.translate(256, 0)
      brush.rotate(Math.PI / 2)
    }
    const marker = new T.Mesh(
      square,
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(tile), transparent: true, depthWrite: false }),
    )
    marker.rotation.x = -Math.PI / 2
    zone.add(marker)
    const veil = group(zone)
    const light = new T.MeshBasicMaterial({
      map: lightMap,
      color: c,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
    const sides = new T.Mesh(border, light)
    sides.position.y = 0.46
    veil.add(sides)
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    stalls.push({
      name,
      g,
      vendor,
      marker,
      veil,
      light,
      c,
      x: x0,
      z: z0,
      contains(p) {
        const dx = p.x - x0,
          dz = p.z - z0
        return Math.max(Math.abs(dx * cos - dz * sin), Math.abs(dx * sin + dz * cos)) <= width / 2
      },
    })
  }
  function drawMarket(camera, p, time, dt) {
    const x = Math.sign(camera.position.x) * 49
    fade(decor, crosses(camera, p, x, 3, 3, 10) || crosses(camera, p, x, 19, 3, 10), dt)
    for (const o of posts) {
      const z = o.position.z
      fade(
        o,
        Math.abs(camera.position.z - z) < 6 ||
          crosses(camera, p, 7.7, z, 1.3, 11) ||
          crosses(camera, p, -7.7, z, 1.3, 11),
        dt,
      )
    }
    for (const s of stalls) {
      const dx = camera.position.x - p.x,
        dz = camera.position.z - p.z
      const u = ((s.g.position.x - p.x) * dx + (s.g.position.z - p.z) * dz) / (dx * dx + dz * dz || 1)
      const gap = Math.hypot(s.g.position.x - p.x - u * dx, s.g.position.z - p.z - u * dz)
      fade(s.g, u > 0.02 && u < 1.24 && gap < 4.6 && camera.position.y * u < 9, dt)
      s.vendor.limbs[1].rotation.x = -1.85 + 0.65 * Math.sin(time * 3)
      const active = state.vendor === s
      const pulse = 0.5 + 0.5 * Math.sin(time * 3)
      s.marker.material.opacity = active ? 1 : 0.78 + 0.12 * pulse
      s.light.opacity = active ? 0.76 : 0.3 + 0.15 * pulse
      s.veil.scale.y = (active ? 1.38 : 0.64) + 0.22 * pulse
      s.light.color.set(active ? white : s.c)
    }
  }
  return { stalls, drawMarket }
}
