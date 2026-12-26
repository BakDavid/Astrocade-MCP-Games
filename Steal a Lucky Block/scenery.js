// Layered silhouettes beyond the play space, batched into one static mesh.
export function buildScenery({ T, scene, group, box, bake, ground, mats }) {
  const slopes = group(scene)
  // Low-poly peaks with a continuous slope across the snow line.
  function ridge(x, z, y, h, lower, upper, color, angle) {
    const geometry = new T.CylinderGeometry(upper, lower, h, 6, 1, false, angle)
    if (!mats.has(color)) mats.set(color, new T.MeshLambertMaterial({ color }))
    const part = new T.Mesh(geometry, mats.get(color))
    part.position.set(x, y + h / 2, z)
    slopes.add(part)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const z = 78 - i * 18,
        y = ground(z),
        x = side * (76 + 4 * Math.sin(i * 4))
      const top = y + 10 + Math.sin(i * 1.83 + side) * 5 + 3 * Math.cos(i * 3)
      const cap = i < 10 ? 0x7adf55 : i < 16 ? 0x48d6a5 : 0xb9edff
      box(slopes, 0x337f89, x, top / 2 - 5, z, 24, top + 10, 20)
      box(slopes, 0x2aae72, x, top - 1, z, 24.3, 4, 20.2)
      box(slopes, cap, x, top + 1, z, 24.6, 1.3, 20.4)
      for (let j = 0; j < 3; j++) {
        const tx = x + side * (j * 4 - 7),
          tz = z + 6 * Math.sin(i * 7 + j * 2)
        const size = 0.83 + 0.32 * Math.cos(j * 4 + i)
        box(slopes, 0x43526c, tx, top + 3, tz, size, 4, size)
        for (let k = 0; k < 3; k++) {
          const w = (4.8 - k * 1.3) * size
          box(
            slopes,
            [0x16796a, 0x16986a, i < 16 ? 0x51cf73 : 0xe9fdff][k],
            tx,
            top + 3 + (k * 1.65 + 1) * size,
            tz,
            w,
            2.4 * size,
            w,
          )
        }
      }
    }
    for (let i = 0; i < 13; i++) {
      const z = 88 - i * 32,
        x = side * (101 + 8 * Math.cos(i * 3)),
        base = ground(z)
      const h = 34 + 13 * Math.sin(i * 2.35 + side) + 6 * Math.cos(i * 4)
      const snow = h > 33,
        angle = i * 0.79
      const w = 30 + 5 * Math.cos(i * 2)
      const foot = base + 7
      ridge(x, z, -10, foot + 10, w + 4, w, 0x346799, angle)
      ridge(x, z, foot, h * 0.49, w, w * 0.57, 0x4c85b9, angle)
      ridge(x, z, foot + 0.49 * h, h * 0.25, w * 0.57, w * 0.35, 0x639fce, angle)
      ridge(x, z, foot + 0.74 * h, h * 0.26, w * 0.35, 2, snow ? 0xf8fdff : 0x79b2df, angle)
    }
  }
  const temporary = slopes.children.filter((o) => o.geometry.type === 'CylinderGeometry')
  bake(slopes, null)
  for (const part of temporary) part.geometry.dispose()
}
