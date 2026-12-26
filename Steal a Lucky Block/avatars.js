export function createAvatars({ scene, group, box, white, ink, gold, bake }) {
  function lucky() {
    const g = group(scene)
    box(g, 0xff9800, 0, 0, 0, 1.2, 1.2, 1.2)
    for (let i = 0; i < 5; i++) {
      const face = group(g)
      if (i === 4) face.rotation.x = -Math.PI / 2
      else face.rotation.y = (i * Math.PI) / 2
      box(face, gold, 0, 0, 0.604, 1.08, 1.08, 0.025)
      for (let x of [-0.46, 0.46])
        for (let y of [-0.46, 0.46]) box(face, white, x, y, 0.635, 0.083, 0.083, 0.033)
      for (let [x, y, w, h] of [
        [0, 0.32, 0.49, 0.14],
        [-0.2, 0.22, 0.14, 0.19],
        [0.2, 0.18, 0.14, 0.29],
        [0.1, 0.04, 0.32, 0.14],
        [0, -0.04, 0.14, 0.2],
        [0, -0.32, 0.16, 0.16],
      ])
        box(face, white, x, y, 0.63, w, h, 0.04)
    }
    return g
  }
  function avatar(c, accent = 0xff293a, dress) {
    const g = group(scene),
      body = group(g),
      limbs = []
    box(body, c, 0, 0.93, 0, 0.85, 0.77, 0.53)
    const head = group(body, 0, 1.65, 0)
    head.rotation.x = 0
    box(head, 0xffcb89, 0, 0, 0, 0.83, 0.76, 0.8)
    for (let s of [-1, 1]) {
      box(head, ink, s * 0.18, 0.03, 0.41, 0.075, 0.14, 0.04)
      const leg = group(body, s * 0.215, 0.6, 0),
        arm = group(body, s * 0.56, 1.23, 0)
      box(leg, ink, 0, -0.26, 0, 0.37, 0.52, 0.45)
      box(leg, white, 0, -0.47, 0.05, 0.38, 0.18, 0.54)
      box(arm, c, 0, -0.24, 0, 0.27, 0.54, 0.48)
      box(arm, 0xffcb89, 0, -0.59, 0, 0.28, 0.26, 0.45)
      limbs.push(leg, arm)
    }
    box(head, ink, 0, -0.16, 0.41, 0.22, 0.055, 0.04)
    box(head, ink, 0.12, -0.124, 0.414, 0.047, 0.063, 0.045)
    for (const k of [-1, 1]) box(head, white, k * 0.18, 0.075, 0.44, 0.038, 0.05, 0.024)
    if (dress) dress({ body, head, limbs })
    else {
      box(head, accent, 0, 0.35, 0, 0.93, 0.29, 0.88)
      box(head, accent, 0, 0.285, 0.48, 0.98, 0.1, 0.16)
      box(head, white, 0, 0.51, 0, 0.24, 0.05, 0.24)
      box(body, ink, 0, 1, -0.33, 0.58, 0.55, 0.24)
      box(body, 0xf45325, 0, 1, -0.41, 0.7, 0.62, 0.27)
      box(body, 0xffbc22, 0, 0.92, -0.575, 0.55, 0.3, 0.11)
      box(body, white, 0, 1.08, -0.64, 0.15, 0.23, 0.06).rotation.z = -0.42
      for (let s of [-1, 1]) box(body, 0xff6929, s * 0.35, 1.14, -0.27, 0.12, 0.43, 0.11)
      box(head, 0x39211b, 0, 0.13, -0.39, 0.86, 0.27, 0.12)
      box(head, 0xd01829, 0, 0.31, -0.42, 0.51, 0.15, 0.13)
      box(body, 0x42f4d0, 0, 0.98, 0.276, 0.24, 0.34, 0.05).rotation.z = -0.42
      // Pilot jacket, headphones, high-tops and twin jump jets.
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1,
          leg = limbs[i * 2],
          arm = limbs[i * 2 + 1]
        box(head, 0x211933, side * 0.435, 0.045, 0, 0.128, 0.39, 0.39)
        box(head, 0x16e9fa, side * 0.508, 0.046, 0, 0.042, 0.25, 0.25)
        box(head, 0x34203a, side * 0.29, 0.16, 0.41, 0.13, 0.052, 0.04).rotation.z = side * 0.19
        box(head, 0x43223a, side * 0.37, 0.12, 0.28, 0.1, 0.24, 0.18)
        box(arm, accent, 0, -0.17, 0, 0.318, 0.24, 0.52)
        box(arm, 0x34e6ff, 0, -0.41, 0, 0.31, 0.069, 0.51)
        box(arm, 0x1b1933, 0, -0.65, 0, 0.32, 0.2, 0.48)
        box(leg, accent, 0, -0.39, 0.06, 0.403, 0.19, 0.54)
        box(leg, 0x4effef, 0, -0.46, -0.229, 0.26, 0.067, 0.07)
        box(body, 0x201e3f, side * 0.35, 0.96, -0.46, 0.185, 0.64, 0.27)
        box(body, 0x73faff, side * 0.35, 0.82, -0.596, 0.12, 0.24, 0.032)
        box(body, white, side * 0.16, 1.14, 0.29, 0.036, 0.26, 0.05)
      }
      box(body, accent, 0, 1.3, -0.08, 1.02, 0.16, 0.79)
      box(body, 0x121739, 0, 1, -0.595, 0.42, 0.46, 0.085)
      box(body, 0x43f9ff, 0.04, 1.08, -0.65, 0.145, 0.202, 0.036).rotation.z = -0.49
      box(body, 0x43f9ff, -0.033, 0.935, -0.65, 0.129, 0.236, 0.036).rotation.z = -0.55
      box(head, 0x121839, 0, 0.306, -0.449, 0.53, 0.112, 0.069)
      box(head, white, 0, 0.37, 0.449, 0.25, 0.174, 0.065)
      box(head, 0xff3131, 0, 0.37, 0.49, 0.11, 0.09, 0.04)
    }
    for (const l of limbs) bake(l)
    for (const l of limbs) body.remove(l)
    bake(body)
    for (const l of limbs) body.add(l)
    return { g, body, limbs }
  }

  return { avatar, lucky }
}
