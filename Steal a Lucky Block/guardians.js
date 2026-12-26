export function createGuardians({
  T,
  group,
  box,
  white,
  ink,
  gold,
  bake,
  ball,
  tube,
  cone,
  hoop,
  paints,
}) {
  // Seven distinct patrol silhouettes. The wooden striker and sneaker shark
  // are based on the creator's supplied gameplay images.
  const softBrick = new T.BoxGeometry(2, 2, 2, 4, 4, 4)
  {
    const a = softBrick.attributes.position,
      v = new T.Vector3(),
      core = new T.Vector3()
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i)
      core.copy(v).clampScalar(-0.79, 0.79)
      v.sub(core).normalize().multiplyScalar(0.21).add(core)
      a.setXYZ(i, v.x, v.y, v.z)
    }
    softBrick.computeVertexNormals()
    // Keep the bevel's duplicate corner vertices together when expanding its silhouette.
    const rim = softBrick.attributes.normal.clone()
    for (let i = 0; i < rim.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(softBrick.attributes.position, i)
      const core = v.clone().clampScalar(-0.79, 0.79)
      v.sub(core).normalize()
      rim.setXYZ(i, v.x, v.y, v.z)
    }
    softBrick.setAttribute('rim', rim)
  }
  function guardian(t) {
    const g = new T.Group(),
      limbs = [],
      head = group(g, 0, 4.35, 0)
    const wood = 0xb65b24,
      coffee = 0x663425,
      cream = 0xffe6bd,
      blue = 0x148edf,
      green = 0x549a3a
    const base = [wood, blue, cream, green, coffee, 0x7dc641, 0xffb521][t]
    function piece(parent, shape, c, x, y, z, w, h, d, a = 0, b = 0) {
      const o = box(parent, c, x, y, z, w, h, d)
      if (shape === ball && Math.max(w, h, d) > 0.44) {
        o.geometry = softBrick
        o.scale.multiplyScalar(0.94)
      } else if (shape === tube && w > 0.2) {
        o.geometry = softBrick
        o.scale.y *= 0.5
      } else o.geometry = shape
      o.rotation.z = a
      o.rotation.x = b
      return o
    }
    const orb = (...args) => piece(head, ball, ...args),
      rod = (...args) => piece(head, tube, ...args),
      tip = (...args) => piece(head, cone, ...args)
    const pair = (f) => {
      f(-1)
      f(1)
    }
    let face = 1,
      eye = 0.34
    if (t === 0) {
      rod(wood, 0, 0.14, 0, 1, 3.54, 1)
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI) / 9
        box(head, 0x964323, 0.996 * Math.sin(a), 0.13, 0.996 * Math.cos(a), 0.038, 3.05, 0.038)
      }
      rod(0xe19749, 0, 1.93, 0, 1.04, 0.078, 1.04)
      for (let i = 1; i < 4; i++)
        piece(head, hoop, wood, 0, 1.975, 0, i * 0.3, i * 0.3, 0.04, 0, Math.PI / 2)
      orb(0xca6729, 0, 0.02, 1.05, 0.14, 0.25, 0.22)
    } else if (t === 1) {
      orb(blue, 0, 0, 0, 1.22, 0.84, 2.13)
      orb(white, 0, -0.39, 0.28, 1.16, 0.55, 1.88)
      tip(blue, 0, 1.08, -0.63, 0.43, 1.32, 0.56, 0, -0.35)
      pair((k) => {
        orb(blue, k * 1.35, -0.18, 0.06, 0.98, 0.18, 0.47, k * -0.35)
        orb(blue, 0, k * 0.46, -2.1, 0.18, 0.94, 0.33, 0, k * -0.56)
      })
      face = 2.045
      orb(blue, 0, -0.8, -1.7, 0.26, 0.61, 0.27)
      orb(0x1085ef, 0, -1.35, -1.68, 0.37, 0.31, 0.64)
      orb(white, 0, -1.56, -1.68, 0.38, 0.1, 0.66)
    } else if (t === 2) {
      rod(cream, 0, 0, 0, 0.91, 2.11, 0.91)
      rod(coffee, 0, 1.06, 0, 0.89, 0.06, 0.89)
      rod(white, 0, 0.99, 0, 0.97, 0.12, 0.97)
      piece(head, hoop, cream, 1, 0, 0, 0.59, 0.79, 0.51)
      rod(ink, 0, 0.35, 0, 0.93, 0.69, 0.93)
      box(head, 0xe21d47, -1.03, 0.41, -0.5, 1.39, 0.19, 0.18).rotation.z = 0.34
      pair((k) => orb(white, k * 0.12, 1.096, 0, 0.16, 0.024, 0.32, k * 0.55))
      face = 0.9
    } else if (t === 3) {
      orb(green, 0, 0, 0, 1.26, 0.79, 2.29)
      box(head, green, 0, -0.16, 1.49, 1.64, 0.72, 2)
      box(head, cream, 0, -0.55, 1.57, 1.69, 0.2, 2)
      pair((k) => {
        box(head, 0x566579, k * 1.94, 0.07, -0.26, 3.22, 0.16, 1.19)
        rod(0x263646, k * 2, 0.03, 0.43, 0.36, 0.83, 0.36, 0, 1.57)
        orb(ink, k * 0.54, 0.17, 2.13, 0.11, 0.08, 0.14)
        for (let j = 0; j < 5; j++) tip(white, k * 0.8, -0.52, 1 + j * 0.29, 0.1, 0.28, 0.1, Math.PI)
      })
      tip(0x455b36, 0, 0.68, -1.94, 0.34, 1.14, 0.91)
      box(head, green, 0, -0.15, -2.36, 2.1, 0.13, 0.69)
      pair((k) => {
        orb(ink, k * 0.39, 0.15, 2.32, 0.09, 0.11, 0.14)
        for (let j = 0; j < 3; j++) tip(white, k * 0.49 * j, -0.39, 2.47, 0.12, 0.33, 0.13, Math.PI)
      })
      face = 2.04
      eye = 0.58
    } else if (t === 4) {
      orb(0x874631, 0, 0, 0, 1.36, 1.22, 1.15)
      pair((k) => {
        orb(coffee, k * 1.18, 0.33, 0, 0.64, 0.83, 0.33, k * -0.44)
        orb(0xe58c83, k * 1.18, 0.33, 0.2, 0.43, 0.58, 0.23, k * -0.44)
        tip(cream, k * 0.5, -0.51, 1.19, 0.18, 0.89, 0.19, k * 0.32)
      })
      for (let j = 0; j < 6; j++)
        orb(0xa27567, 0, -0.1 - j * 0.21, 1.25 + 0.02 * j * j, 0.24, 0.24, 0.26)
      for (let j = -1; j < 2; j++) orb(0x5dba37, j * 0.3, 1.19, 0, 0.2, 0.66, 0.29, -j * 0.76)
      face = 1.19
    } else if (t === 5) {
      rod(0x6bb349, 0, 0.11, 0, 1.05, 2.11, 1.05)
      orb(0x6bb349, 0, 1.11, 0, 1.04, 0.7, 1.04)
      pair((k) => {
        rod(green, k * 1.33, 0.16, 0, 0.27, 1.16, 0.27)
        orb(cream, k * 0.38, -0.16, 0.97, 0.48, 0.41, 0.27)
        box(head, ink, k * 0.43, 0.46, 1.04, 0.76, 0.53, 0.23)
        for (let i = 0; i < 4; i++) tip(white, k * 1.03, i * 0.51 - 0.74, 0, 0.06, 0.39, 0.08, -k * 1.36)
      })
      orb(ink, 0, -0.04, 1.26, 0.18, 0.12, 0.1)
      pair((s) => {
        for (let j = 0; j < 3; j++) tip(cream, s * 1.52, j * 0.35 - 0.2, 0, 0.07, 0.29, 0.09, -s * 1.32)
      })
      for (let j = 0; j < 4; j++) tip(cream, j * 0.32 - 0.48, 1.73, 0, 0.074, 0.21, 0.08)
      face = 1.14
      eye = 0.46
    } else {
      orb(0x804229, 0, 0.12, 0, 1.22, 1.19, 1.08)
      pair((k) => {
        orb(cream, k * 0.39, 0.18, 0.63, 0.61, 0.79, 0.5)
        orb(0xab5732, k * 1.14, 0.34, 0, 0.51, 0.5, 0.3)
        orb(gold, k * 0.86, -0.82, 0, 0.33, 1.03, 0.34, k * 0.93)
        orb(gold, k * 1.04, 1.11, -0.16, 0.28, 0.97, 0.21, -k * 0.63)
      })
      orb(cream, 0, -0.26, 0.99, 0.73, 0.47, 0.35)
      rod(gold, 0, 1.26, 0, 0.81, 0.39, 0.81)
      for (let i = 0; i < 6; i++)
        tip(gold, 0.64 * Math.cos(i * 1.047), 1.63, 0.64 * Math.sin(i * 1.047), 0.22, 0.61, 0.22)
      face = 1.1
    }
    pair((k) => {
      orb(white, k * 0.406, eye, face, 0.335, 0.363, 0.19)
      orb(ink, k * 0.389, eye, face + 0.146, 0.197, 0.235, 0.102)
      orb(white, k * 0.389 - 0.065, eye + 0.106, face + 0.236, 0.076, 0.068, 0.025)
      box(head, ink, k * 0.421, eye + 0.35, face + 0.144, 0.74, 0.1, 0.13).rotation.z = k * 0.22
    })
    if (t !== 4 && t !== 3) {
      const z = face + [0.06, 0.165, 0.04, 0, 0, 0.18, 0.27][t]
      orb(ink, 0, -0.389, z, 0.48, 0.175, 0.094)
      for (let j = -2; j < 3; j++) box(head, white, j * 0.14, -0.342, z + 0.092, 0.125, 0.11, 0.034)
    }
    bake(head)
    for (const k of [-1, 1]) {
      const leg = group(g, k * 0.79, 2.91, 0),
        arm = group(g, k * 2.08, 4.42, 0)
      piece(leg, tube, t === 0 ? wood : ink, 0, -1.16, 0, 0.34, 2.63, 0.34)
      leg.visible = t !== 3
      const shoe = t === 1 ? 0x1085ef : t === 0 ? wood : paints[t]
      piece(leg, ball, shoe, 0, -2.32, 0.32, 0.69, 0.51, 1.18)
      piece(leg, ball, t === 0 ? wood : white, 0, -2.68, 0.37, 0.73, 0.22, 1.21)
      if (t !== 0)
        for (let j = 0; j < 3; j++)
          box(leg, white, 0, -1.9 - j * 0.04, 0.57 + j * 0.18, 0.73, 0.09, 0.11)
      if (t !== 1 && t !== 3) {
        piece(arm, tube, base, 0, -1.12, 0, 0.29, 2.62, 0.29)
        piece(arm, ball, t === 0 ? wood : ink, 0, -2.41, 0, 0.48, 0.54, 0.53)
        if (t === 0 && k === 1) {
          piece(arm, tube, 0x713312, 0, -2.27, 0.68, 0.175, 2.21, 0.175, 0, 1.35)
          piece(arm, tube, 0xe0943f, 0, -1.83, 2.59, 0.34, 2.26, 0.34, 0, 1.35)
        }
        bake(arm)
      }
      bake(leg)
      limbs.push(leg, arm)
    }
    return { g, limbs, head }
  }

  return { guardian }
}
