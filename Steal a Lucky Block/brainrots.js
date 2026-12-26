export function createBrainrots({
  T,
  scene,
  cube,
  group,
  box,
  white,
  gold,
  bake,
  thin,
  ball,
  tube,
  cone,
  hoop,
}) {
  const models = new Map()
  function model(id, boss = false) {
    const key = id + ':' + boss
    if (models.has(key)) return models.get(key).clone()
    const g = new T.Group(),
      c = [
        0xffad21, 0xff658c, 0x3797fa, 0x74d843, 0xff415d, 0xbc66ff, 0xff8424, 0xffd12a, 0xf4483e,
        0x8e60ff, 0x49e9ff, 0xfe56be, 0x312570, 0xffce34,
      ][id]
    const black = 0x150f2d,
      pink = 0xff7693,
      mint = 0x43f89c,
      cream = 0xffebb2
    function part(shape, color, x, y, z, w, h, d, az = 0, ax = 0, ay = 0) {
      const o = box(g, color, x, y, z, w, h, d)
      o.geometry = shape
      o.rotation.set(ax, ay, az)
      return o
    }
    const orb = (...args) => part(ball, ...args),
      rod = (...args) => part(tube, ...args),
      spike = (...args) => part(cone, ...args),
      brick = (...args) => part(cube, ...args)
    const both = (fn) => {
      fn(-1)
      fn(1)
    }
    // Breakfast, ocean, candy, desert, volcanic, neon and celestial hybrids.
    if (id === 0) {
      // Bunzilla
      rod(0xe0821a, 0, -0.52, 0, 1.02, 0.35, 1.02)
      rod(0x632331, 0, -0.26, 0, 1.09, 0.29, 1.09)
      brick(0xffcc18, 0, -0.09, 0, 1.75, 0.12, 1.75, 0, 0, 0.7)
      for (let i = 0; i < 12; i++)
        orb(0x5bcf26, Math.sin(i * 0.524) * 0.9, 0.05, Math.cos(i * 0.524) * 0.9, 0.28, 0.14, 0.27)
      orb(c, 0, 0.31, 0, 1.11, 0.63, 1.11)
      both((s) => {
        spike(c, s * 0.7, 0.94, 0, 0.38, 0.76, 0.35, -s * 0.2)
        spike(pink, s * 0.71, 0.95, 0.18, 0.21, 0.45, 0.2, -s * 0.2)
      })
      for (let i = 0; i < 7; i++)
        orb(cream, Math.sin(i * 4) * 0.68, 0.84, Math.cos(i * 4) * 0.51, 0.055, 0.05, 0.14, i)
    } else if (id === 1 || id === 11) {
      orb(c, 0, 0, 0, 0.95, 0.84, 0.83)
      part(hoop, id === 1 ? 0xd98543 : 0x6647de, 0, 0, 0, 1.24, 1.24, 1)
      part(hoop, c, 0, 0, 0.11, 1.21, 1.21, 1)
      for (let i = 0; i < 17; i++)
        brick(
          [gold, mint, white][i % 3],
          1.01 * Math.sin(i * 2.6),
          1.01 * Math.cos(i * 2.6),
          0.42,
          0.19,
          0.075,
          0.08,
          i * 2,
        )
      both((s) => {
        orb(id === 1 ? cream : mint, s * 1.35, 0.2, 0, 0.29, 0.71, 0.21, -s * 0.8)
        orb(white, s * 1.41, -0.09, 0.06, 0.24, 0.49, 0.21, -s * 1.1)
      })
      if (id === 11) part(hoop, gold, 0, 1.51, 0, 0.84, 0.84, 0.28, 0, 1.36)
    } else if (id === 2 || id === 10) {
      orb(c, 0, 0, 0, 1.14, 0.91, 1.12)
      orb(white, 0, -0.39, 0.14, 1.02, 0.56, 1)
      spike(c, 0, 1, -0.28, 0.45, 1.08, 0.32, -0.28)
      both((s) => {
        orb(c, s * 1.22, -0.16, 0, 0.74, 0.22, 0.48, -s * 0.45)
        if (id === 10)
          for (let i = 0; i < 3; i++)
            orb(pink, s * 1.1, 0.23 + i * 0.18, 0.12, 0.17, 0.63, 0.17, -s * (0.55 + i * 0.7))
        else {
          brick(0x252155, s * 0.6, -0.61, 0.64, 0.65, 0.25, 0.68)
          orb(0xff452c, s * 0.62, -0.68, 0.91, 0.45, 0.2, 0.44)
        }
      })
    } else if (id === 3 || id === 7) {
      orb(c, 0, -0.06, 0, 1, 1.16, 0.94)
      orb(id === 3 ? 0xdaff8a : 0xffae28, 0, -0.05, 0.27, 0.87, 1.04, 0.8)
      orb(id === 3 ? 0x983f22 : cream, 0, -0.52, 0.98, 0.4, 0.36, 0.25)
      both((s) => {
        orb(0x22974e, 0.26 * s, 1.2, 0, 0.3, 0.64, 0.21, -s * 0.72)
        orb(0xff263b, s * 1.14, -0.27, 0.52, 0.45, 0.5, 0.5)
        orb(0xac1134, s * 1.13, -0.65, 0.44, 0.38, 0.18, 0.37)
      })
    } else if (id === 4 || id === 12) {
      orb(c, 0, 0, 0, 1.02, 1.03, 1)
      for (let i = 0; i < 7; i++)
        orb(
          id === 4 ? 0x50c543 : gold,
          Math.sin(i * 0.9) * 0.42,
          1,
          Math.cos(i * 0.9) * 0.34,
          0.24,
          0.49,
          0.24,
          i * 0.8,
        )
      both((s) => {
        spike(black, s * 1.37, 0.14, 0, 0.63, 1.06, 0.18, -s * 1.08)
        orb(c, s * 0.86, 0.8, 0, 0.24, 0.51, 0.22, -s * 0.54)
        for (let j = 0; j < 3; j++)
          orb(gold, s * (0.63 + j * 0.12), -0.48 + j * 0.28, 0.69 - j * 0.08, 0.05, 0.1, 0.05)
      })
    } else if (id === 5 || id === 8) {
      rod(id === 5 ? white : 0x292039, 0, 0.04, 0, 1, 0.95, 1)
      rod(c, 0, 0.33, 0, 1.04, 0.6, 1.04)
      rod(cream, 0, 0.67, 0, 1.07, 0.15, 1.07)
      for (let i = 0; i < 6; i++)
        orb(gold, Math.sin(i) * 0.45, 0.76, Math.cos(i) * 0.51, 0.42, 0.13, 0.19, i)
      both((s) => {
        rod(0x9a4c13, 0.49 + s * 0.17, 1.02, 0, 0.045, 1.4, 0.045, -0.35 + s * 0.17)
        for (let i = 0; i < 3; i++)
          orb(c, s * (0.28 + i * 0.38), -0.62, -0.26 + i * 0.29, 0.23, 0.54, 0.27, s * 0.42)
      })
    } else {
      orb(c, 0, 0, 0, 1.07, 0.95, 1)
      orb(cream, 0, -0.19, 0.67, 0.88, 0.59, 0.56)
      both((s) => {
        spike(gold, s * 0.64, 0.91, 0, 0.28, 0.99, 0.32, -s * 0.38)
        orb(c, s * 1.12, 0.54, 0, 0.3, 0.7, 0.25, -s * 0.89)
        for (let i = 0; i < 3; i++)
          orb(
            id === 9 ? mint : 0xff502a,
            s * (1.07 + i * 0.21),
            -0.06 + i * 0.22,
            -0.43,
            0.31,
            0.63,
            0.18,
            -s * 1.08,
          )
        orb(black, s * 0.21, -0.19, 1.22, 0.07, 0.07, 0.05)
      })
    }
    const front = [1.06, 0.84, 1.09, 1, 0.96, 1.02, 1.08, 1, 0.99, 1.08, 1.09, 0.84, 0.97, 1.08][id]
    both((s) => {
      const x = s * 0.41
      orb(white, x, 0.23, front - 0.04, 0.316, 0.362, 0.183)
      orb(black, x - s * 0.03, 0.22, front + 0.085, 0.197, 0.256, 0.125)
      orb(white, x - 0.066, 0.345, front + 0.2, 0.08, 0.096, 0.033)
      orb(white, x + 0.065, 0.143, front + 0.205, 0.03, 0.036, 0.023)
      if (boss) brick(black, x, 0.555, front + 0.13, 0.72, 0.15, 0.13, s * 0.38)
      else orb(pink, s * 0.7, -0.078, front - 0.055, 0.155, 0.077, 0.055)
    })
    const mouth = id === 0 ? -0.086 : id === 6 || id === 9 || id === 13 ? -0.41 : -0.19
    orb(
      black,
      0,
      mouth,
      front + 0.14,
      boss ? 0.45 : id % 3 === 0 ? 0.27 : 0.22,
      boss ? 0.223 : id % 3 === 0 ? 0.096 : 0.159,
      0.071,
    )
    orb(0xff4266, 0, mouth - 0.079, front + 0.194, boss ? 0.29 : 0.146, 0.073, 0.028)
    if (boss)
      both((s) => spike(white, s * 0.24, mouth + 0.053, front + 0.215, 0.083, 0.192, 0.07, Math.PI))
    if (!boss && id !== 2) {
      const feet = id === 1 || id === 11 || id === 3 || id === 7 ? -1.28 : -0.98
      both((s) => {
        rod(black, 0.47 * s, feet + 0.18, 0, 0.126, 0.52, 0.126)
        orb(black, s * 0.47, feet, 0, 0.35, 0.18, 0.44)
        orb(white, s * 0.47, feet - 0.085, 0.06, 0.36, 0.09, 0.46)
      })
    }
    if (id === 8 || id === 13) {
      rod(gold, 0, 1.12, 0, 0.55, 0.25, 0.55)
      for (let i = 0; i < 5; i++)
        spike(gold, 0.42 * Math.sin(i * 1.257), 1.38, 0.42 * Math.cos(i * 1.257), 0.2, 0.6, 0.2)
    }
    if (id === 9) both((s) => brick(mint, s * 0.94, 0.34, 0.63, 0.36, 0.15, 0.17, s * 0.57))
    if (id === 7)
      for (let i = -1; i < 2; i++) spike(0x16963a, i * 0.27, 1.41, 0, 0.19, 0.89, 0.16, -i * 0.58)
    bake(g, thin)
    models.set(key, g)
    return g.clone()
  }
  function critter(id) {
    const g = group(scene),
      m = model(id)
    m.position.y = 1.16
    g.add(m)
    return g
  }

  return { model, critter }
}
