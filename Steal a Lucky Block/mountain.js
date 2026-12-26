export function buildMountain({
  T,
  scene,
  cube,
  mats,
  group,
  box,
  ring,
  white,
  ink,
  gold,
  bake,
  thin,
  surface,
  paints,
  turf,
  rises,
  heights,
  span,
  lucky,
  guardian,
  tag,
}) {
  const caches = [],
    guards = [],
    levels = [],
    pads = []
  const wall = [0xfc6324, 0x228ddc, 0xbd58ed, 0xe56427, 0x71304d, 0x4357c7, 0x4b258b]
  const glow = [0xffe729, 0x50ffff, 0xff68ae, 0xffe940, 0xff6725, 0x6cffef, 0xffed6b]
  const shadowMat = new T.MeshBasicMaterial({ color: 0x101539, transparent: true, opacity: 0.22 })
  const discGeo = new T.CircleGeometry(1, 20)
  function disc(parent, x, y, z, r) {
    const o = new T.Mesh(discGeo, shadowMat)
    parent.add(o)
    o.rotation.x = -Math.PI / 2
    o.position.set(x, y, z)
    o.scale.set(r, r * 0.8, 1)
    return o
  }
  // A single instanced pass for animated loot glints.
  const glints = new T.InstancedMesh(cube, new T.MeshBasicMaterial({ color: 0xfffca8 }), 63 * 6)
  glints.frustumCulled = false
  scene.add(glints)
  const shine = new T.Object3D()
  const blocks = []
  for (let t = 0; t < 7; t++) {
    const edge = -5 - span * t,
      h = heights[t],
      r = rises[t],
      floor = group(scene),
      trim = group(floor)
    levels.push(floor)
    floor.userData.trim = trim
    const ledge = group(floor)
    floor.userData.ledge = ledge
    const skirt = group(scene)
    surface(skirt, turf[t], 0, 0, edge - span / 2, 104, span, 1)
    floor.userData.skirt = skirt
    surface(ledge, turf[t], 0, h, edge - span / 2, 104, span, 1)
    surface(ledge, wall[t], 0, h - r / 2, edge, 104, r, 1, true)
    box(trim, turf[t], 0, h - 0.14, edge, 104, 0.28, 0.44)
    box(trim, glow[t], 0, h - 0.35, edge, 104, 0.14, 0.33)
    for (const s of [-1, 1]) {
      box(trim, wall[t], s * 52, h + 2 - r / 2, edge - span / 2, 1, 6 + r, span)
      for (let j = 0; j < 7; j++) {
        const x = s * (j % 2 ? 50 : 49),
          z = edge - 3 - j * 6,
          k = 2 + (j % 3)
        box(trim, wall[t], x, h + 2 + (j % 3) * 0.5, z, 4, 4 + (j % 3), 6)
        box(trim, turf[t], x, h + 4 + (j % 3), z, 4.2, 0.6, 6)
      }
      for (let j = 0; j < 3; j++) {
        const x = s * (11 + j * 14),
          z = edge - 29 - j * 4
        if (t === 0 || t === 2 || t === 3) {
          box(trim, 0x903d24, x, h + 2, z, 0.86, 4, 0.86)
          for (let q = 0; q < 3; q++) {
            box(
              trim,
              t === 2
                ? [0xe94cba, 0xff7cda, 0xffbddb][q]
                : t === 3
                  ? [0xf08426, 0xffb52f, 0xffef6a][q]
                  : [0x129d52, 0x44c832, 0xa7ee36][q],
              x,
              h + 4 + q * 1.36,
              z,
              4.2 - q * 1.08,
              2.4,
              4.2 - q * 1.08,
            )
          }
        } else {
          for (let q = -1; q <= 1; q++) {
            const a = box(
              trim,
              q === 0 ? glow[t] : wall[t],
              x + q * 1.05,
              h + 2,
              z,
              1.26,
              q ? 5 : 9,
              1.26,
            )
            a.rotation.z = -q * 0.41
            a.rotation.y = 0.6
          }
        }
        disc(floor, x, h + 0.025, z, 2.65)
        for (let k = 0; k < 6; k++) {
          box(
            trim,
            k % 2 ? glow[t] : white,
            x + ((k % 3) - 1) * 1.25,
            h + 0.31,
            z + 1 + Math.sin(k * 21) * 2,
            0.34,
            0.58,
            0.34,
          ).rotation.z = Math.sin(k) * 0.3
        }
      }
      for (const x of [6.8, 24]) {
        box(trim, wall[t], x * s, h + 1.25, edge, 1.52, 2.7, 1.52)
        box(trim, white, x * s, h + 2.55, edge, 1.7, 0.45, 1.7)
        box(trim, glow[t], x * s, h + 3.1, edge, 0.96, 0.96, 0.96).rotation.y = 0.7
      }
      if (t > 0) {
        for (const x of [0, 15, 25, -15, -25]) {
          const height = Math.min(6, r - 0.8)
          for (let row = 0; row < 3; row++) {
            const chevron = box(
              trim,
              row === 2 ? white : glow[t],
              x + s * 0.79,
              h - r + 0.85 + (height * (row + 0.4)) / 4,
              edge + 0.09,
              1.9,
              0.35,
              0.12,
            )
            chevron.rotation.z = -s * 0.51
          }
        }
        for (const x of [4, 11, 19, 29]) {
          box(trim, ink, x * s, h - r * 0.5, edge + 0.01, 0.72, r - 0.4, 0.17)
          box(trim, glow[t], x * s, h - r * 0.5, edge + 0.11, 0.39, r - 0.94, 0.09)
        }
      }
      for (let j = 0; j < 3; j++)
        box(trim, white, s * 0.63, h + 0.046, edge - 1 - j, 1.52, 0.07, 0.38).rotation.y = -s * 0.48
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const z = edge - 4 - 7 * j
        for (let k = 0; k < 4; k++) {
          const x = side * (4.4 + 0.68 * k + Math.sin(j) * 0.42)
          box(
            trim,
            t % 2 ? 0x10726a : 0x448333,
            x,
            h + 0.19,
            z + Math.sin(7 * k),
            0.16,
            0.41,
            0.13,
          ).rotation.z = 0.34 * side
          box(
            trim,
            [white, glow[t], 0xff622a, white][k],
            x,
            h + 0.44,
            z + Math.sin(7 * k),
            0.29,
            0.19,
            0.26,
          )
        }
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = side * (32 + Math.sin(j) * 4),
          z = edge - 5 - j * 9
        box(trim, wall[t], x, h + 0.29, z, 2.4, 0.58, 2.4)
        box(trim, turf[t], x, h + 0.65, z, 2.5, 0.18, 2.5)
        box(trim, ink, x, h + 1.66, z, 0.35, 2, 0.35)
        box(trim, glow[t], x, h + 2.68, z, 0.82, 0.82, 0.82).rotation.y = 0.65
      }
    }
    if (t === 6) box(trim, 0x8034cd, 0, h + 4, edge - span, 104, 8, 1)
    // Sprint strips on the escape lane. Outer vaults pay a premium.
    const pad = group(floor, 0, h + 0.04, edge - 20)
    box(pad, ink, 0, 0, 0, 4, 0.085, 4)
    box(pad, 0x13b1f5, 0, 0.06, 0, 3.8, 0.08, 3.8)
    for (const side of [-1, 1])
      for (let j = -1; j < 2; j++)
        box(pad, white, side * 0.73, 0.13, j, 1.69, 0.06, 0.36).rotation.y = side * 0.51
    bake(pad, thin)
    pads.push({ x: 0, z: edge - 20, h })
    bake(trim, thin)
    const banner = tag(0, h - r + Math.min(7, r * 0.68), edge + 0.22, r + 'm', '#fff', 33)
    banner.level = t
    const proto = lucky()
    scene.remove(proto)
    proto.traverse((o) => {
      if (o.isMesh && o.material !== mats.get(white)) {
        const color = new T.Color(paints[t]).multiplyScalar(o.material === mats.get(gold) ? 1 : 0.47)
        o.material = new T.MeshLambertMaterial({ color })
      }
    })
    bake(proto, thin)
    blocks.push(proto)
    for (const x of [-41, -25, -15, -7, 0, 7, 15, 25, 41]) {
      const z =
        edge -
        (x === 0 ? 8 : Math.abs(x) === 7 ? 15 : Math.abs(x) === 15 ? 6 : Math.abs(x) === 25 ? 18 : 25)
      const loot = proto.clone()
      floor.add(loot)
      const shadow = disc(floor, x, h + 0.07, z, 1.35),
        special = Math.abs(x) >= 25
      if (special) {
        const b = tag(x, h + 4.1, z, '×2', '#fff253', 31)
        b.box = loot
        ring(floor, 0xffff43, 2, 0.22, h + 0.09).position.set(x, h + 0.09, z)
      }
      caches.push({ x, z, h, t, loot, shadow, wait: 0, special })
    }
    const { g, limbs, head } = guardian(t)
    scene.add(g)
    const props = []
    if (t === 3)
      for (const k of [-1, 1]) {
        const fan = group(head, 2 * k, 0.03, 0.91)
        box(fan, ink, 0, 0, 0, 0.112, 1.48, 0.06)
        for (const i of [-1, 1]) box(fan, gold, 0, i * 0.68, 0.03, 0.14, 0.18, 0.07)
        bake(fan)
        props.push(fan)
      }
    const shadow = disc(scene, 0, h + 0.11, 0, 2.7)
    head.scale.setScalar(1.46)
    const far = g.clone()
    for (let j = 0; j < 4; j++) far.children[j + 1].rotation.x = j === 0 || j === 3 ? 0.24 : -0.24
    for (const o of [...far.children]) if (!o.visible) far.remove(o)
    bake(far, thin)
    scene.add(far)
    guards.push({
      g,
      far,
      head,
      limbs,
      props,
      t,
      x: 4,
      z: edge - 12,
      y: h,
      vx: 0,
      vz: 0,
      stride: 0,
      h,
      shadow,
    })
  }

  return { caches, guards, levels, pads, blocks, glints, shine }
}
