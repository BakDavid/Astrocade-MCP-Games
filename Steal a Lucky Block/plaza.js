export const baseOffset = 32
export const homeLine = 4 + baseOffset
export const standZ = (i) => baseOffset + 8.2 + 3.86 * Math.floor(i / 2)
export function buildPlaza({ T, scene, group, box, ring, white, ink, gold, bake, thin, surface }) {
  const land = group(scene, 0, 0, baseOffset),
    treeline = group(scene, 0, 0, baseOffset)
  // Five adjoining team garages. The central return lane stays clear.
  const garages = [],
    garageEffects = []
  const teams = [
    ['MINT', 0x1ac982, 0x144765],
    ['NOVA', 0xfa4994, 0x7d2557],
    ['HOME', 0x199cff, 0x2545a6],
    ['BOLT', 0xff9421, 0x9b432d],
    ['ONYX', 0x9a60fb, 0x453499],
  ]
  surface(scene, 0x9973ef, 0, 0, 11 + baseOffset / 2, 104, 32 + baseOffset, 3, false, true)
  function billboard(x, y, z, title, color) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 144
    const ctx = canvas.getContext('2d')
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '1000 104px Arial'
    ctx.strokeStyle = '#100c1e'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 16
    ctx.strokeText(title, 256, 77)
    ctx.fillStyle = color
    ctx.fillText(title, 256, 73)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const o = new T.Mesh(
      new T.PlaneGeometry(8, 2.25),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    )
    o.position.set(x, y, z)
    o.rotation.y = Math.PI
    scene.add(o)
    return o
  }
  for (let i = 0; i < 5; i++) {
    const [name, c, dark] = teams[i],
      x = (i - 2) * 20
    const deck = group(scene, x, 0, baseOffset),
      wall = group(scene, x, 0, baseOffset)
    const local = i === 2
    box(deck, dark, 0, 0.05, 14.4, 19, 0.13, 19.5)
    box(deck, 0xeffaff, 0, 0.131, 14.4, 18.3, 0.04, 19)
    box(deck, 0x8bc4ed, 0, 0.16, 14.4, 17.7, 0.04, 18.6)
    for (let side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const z = 8.2 + j * 3.86
        box(deck, dark, side * 6.28, 0.4, z, 4.35, 0.42, 3.35)
        box(deck, c, side * 6.28, 0.65, z, 3.99, 0.19, 3.04)
        box(deck, 0x172b59, side * 6.28, 0.775, z, 3.68, 0.083, 2.73)
        box(deck, 0x87ff7d, side * 4.04, 0.265, z, 0.71, 0.12, 1.59)
      }
      for (let z of [6, 12, 18, 22]) {
        box(deck, dark, side * 9.15, 0.84, z, 0.61, 1.44, 0.61)
        box(deck, c, side * 9.15, 1.55, z, 0.8, 0.42, 0.8)
        box(deck, white, side * 9.15, 1.88, z, 0.54, 0.27, 0.54)
      }
      box(deck, c, side * 9.15, 0.62, 14, 0.32, 0.5, 16)
      box(wall, dark, side * 7.95, 3.65, 23.2, 2.3, 7.3, 2.1)
      box(wall, c, side * 7.95, 3.75, 22.07, 1.61, 6.51, 0.36)
      box(wall, white, side * 7.95, 3.73, 21.82, 0.38, 4.43, 0.2)
      box(wall, c, side * 7.95, 7.65, 23.15, 2.85, 0.9, 2.8)
      box(wall, gold, side * 7.95, 8.35, 23.1, 1.13, 1.13, 1.13).rotation.y = 0.65
    }
    box(wall, dark, 0, 3.1, 24.3, 17.2, 6.3, 1.55)
    box(wall, c, 0, 3.16, 23.39, 12.95, 5.68, 0.43)
    box(wall, 0x141d3f, 0, 7.12, 23, 14.2, 2.86, 1.5)
    for (let j = -4; j <= 4; j++) {
      box(wall, j % 2 ? white : c, j * 1.52, 5.4, 22.07, 1.5, 0.46, 1.36).rotation.x = 0.12
    }
    for (let side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const z = 8.2 + j * 3.86
        const halo = ring(scene, c, 1.14, 0.083, 0.9)
        halo.position.set(x + side * 6.28, 0.9, z + baseOffset)
        garageEffects.push({ halo, i, slot: 2 * j + (side > 0 ? 1 : 0) })
      }
    }
    box(wall, c, 0, 8.78, 23, 14.96, 0.68, 2.18)
    box(wall, white, 0, 5.57, 22.58, 13.3, 0.32, 1.25)
    for (let a of [-1, 1]) {
      box(wall, gold, a * 5.45, 7.18, 22, 0.95, 0.95, 0.45).rotation.z = 0.785
      box(wall, dark, a * 9.2, 2, 24.2, 0.72, 4.3, 1.65)
    }
    // A gold cup and wings mark the player's vault.
    if (local) {
      box(wall, ink, 0, 1.2, 21.28, 3.25, 1.29, 2.44)
      box(wall, gold, 0, 2.5, 21.28, 0.66, 1.95, 0.72)
      box(wall, gold, 0, 3.45, 21.28, 2.55, 1.56, 1.4)
      box(wall, 0xffd847, 0, 4.34, 21.28, 3.05, 0.44, 1.73)
      box(wall, white, 0, 3.43, 20.54, 0.82, 0.82, 0.18).rotation.z = 0.785
      for (let a of [-1, 1])
        for (let n = 0; n < 3; n++)
          box(wall, gold, a * (1.9 + n * 0.41), 3.16 + n * 0.4, 21.24, 1.67, 0.35, 0.47).rotation.z =
            -a * 0.3
    }
    bake(deck, thin)
    bake(wall, thin)
    garages.push({
      x,
      wall,
      deck,
      sign: billboard(x, 7.13, 22.19 + baseOffset, name, local ? '#ffeb53' : 'white'),
    })
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const x = side * (2 + j * 4.8)
      box(treeline, 0x74422a, x, 5, 28, 1.2, 10, 1.2)
      box(treeline, 0x139561, x, 8, 28, 4.9, 5.3, 4.9)
      box(treeline, 0x65d745, x, 11 + Math.sin(j) * 1.3, 28, 3.5, 3.6, 3.5)
    }
    for (let j = 0; j < 13; j++) {
      const z = 23 - j * 5
      box(land, 0x4768d7, side * 52, 3, z, 1, 6, 5)
      box(land, 0x84e62b, side * 52, 6.2, z, 1.3, 0.54, 5)
    }
  }
  const clouds = group(scene)
  for (let i = 0; i < 45; i++) {
    const x = Math.sin(i * 12) * 56,
      z = 35 - i * 3.6,
      h = 19 + Math.sin(i) * 6 + i * 1.35
    box(clouds, white, x, h, z, 14, 2, 5)
    box(clouds, white, x + 1, h + 1, z, 7, 3, 4)
  }
  bake(land, thin)
  bake(treeline, thin)
  bake(clouds, null)

  return { teams, garages, garageEffects, billboard, treeline, boundary: land }
}
