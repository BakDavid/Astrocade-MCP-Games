// IDs are stable across saves. Cost, jacket, trim and highlight.
export const skins = [
  ['Pilot', 0, 0x1e2850, 0xff293a, 0x37e8ff],
  ['Sprout', 120, 0x117357, 0x51e976, 0xffee6e],
  ['Moon Cat', 750, 0x382066, 0xab65ff, 0xff8bd1],
  ['Reef Rider', 3600, 0x06518d, 0x12cafa, 0xfeffff],
  ['Sunset Ronin', 21000, 0x2a233e, 0xef3348, 0xffbe38],
  ['Star Ranger', 125000, 0xedeaff, 0x3162fe, 0x37faff],
  ['Crown Royale', 750000, 0x7520b8, 0xffb820, 0xfff8b5],
]
export const trails = [
  ['Ice', 0, 0x50eaff, 0xffffff],
  ['Melon', 200, 0x48ff8d, 0xff3976],
  ['Ember', 1200, 0xff5421, 0xffe929],
  ['Nebula', 9900, 0x9a48ff, 0xff80ec],
  ['Aurora', 62000, 0x1cfdda, 0x646bff],
  ['Sunburst', 285000, 0xffa51b, 0xfff49e],
]
export function createFashion({ scene, avatar, box, ink, white, gold }) {
  const library = []
  function outfit(id) {
    if (library[id]) return library[id]
    const [, , coat, trim, light] = skins[id]
    const a = avatar(
      coat,
      trim,
      id === 0
        ? null
        : ({ body, head, limbs }) => {
            const cap = (...args) => box(head, ...args),
              gear = (...args) => box(body, ...args)
            cap(coat, 0, 0.32, 0, 0.96, 0.31, 0.94)
            cap(coat, 0, 0.04, -0.37, 0.95, 0.58, 0.23)
            gear(trim, 0, 1.3, 0, 0.99, 0.17, 0.71)
            gear(ink, 0, 0.66, 0, 0.91, 0.14, 0.6)
            gear(light, 0, 0.68, 0.32, 0.2, 0.16, 0.06)
            gear(trim, 0, 0.99, -0.33, 0.68, 0.62, 0.22)
            gear(light, 0, 1, -0.46, 0.29, 0.29, 0.08).rotation.z = 0.785
            for (const s of [-1, 1]) {
              const leg = limbs[s < 0 ? 0 : 2],
                arm = limbs[s < 0 ? 1 : 3]
              box(leg, trim, 0, -0.39, 0.05, 0.41, 0.19, 0.56)
              box(arm, trim, 0, -0.11, 0, 0.35, 0.29, 0.55)
              box(arm, light, 0, -0.45, 0, 0.31, 0.1, 0.51)
              gear(light, s * 0.29, 1.06, 0.29, 0.075, 0.39, 0.066).rotation.z = -s * 0.18
              cap(trim, s * 0.43, 0.08, 0, 0.125, 0.51, 0.86)
              if (id === 1) {
                cap(trim, 0.19 * s, 0.68, 0, 0.4, 0.18, 0.21).rotation.z = s * 0.48
                cap(white, 0.23 * s, 0.38, 0.48, 0.22, 0.21, 0.08)
                cap(ink, 0.23 * s, 0.38, 0.53, 0.105, 0.12, 0.04)
                gear(0x1eae44, s * 0.43, 1.1, -0.41, 0.4, 0.65, 0.14).rotation.z = -s * 0.65
              }
              if (id === 2) {
                cap(trim, s * 0.32, 0.56, 0, 0.29, 0.36, 0.28).rotation.z = -s * 0.23
                cap(light, s * 0.32, 0.57, 0.15, 0.13, 0.2, 0.04)
                cap(light, s * 0.29, -0.09, 0.425, 0.14, 0.055, 0.04)
                gear(trim, s * 0.47, 0.88, -0.4, 0.16, 0.71, 0.13).rotation.z = s * 0.32
              }
              if (id === 3) {
                cap(ink, s * 0.5, 0.23, 0.21, 0.06, 0.12, 0.12)
                cap(white, s * 0.28, 0.16, 0.45, 0.095, 0.15, 0.09)
                gear(trim, s * 0.52, 0.96, -0.24, 0.52, 0.21, 0.27).rotation.z = s * 0.58
              }
              if (id === 4) {
                cap(light, s * 0.48, 0.52, 0, 0.155, 0.62, 0.17).rotation.z = -s * 0.54
                gear(ink, s * 0.36, 1.06, -0.55, 0.13, 1.36, 0.12).rotation.z = -s * 0.54
                gear(light, s * 0.6, 1.45, -0.55, 0.32, 0.08, 0.14).rotation.z = -s * 0.54
              }
              if (id === 5) {
                cap(trim, s * 0.5, 0.02, 0, 0.17, 0.46, 0.51)
                gear(trim, s * 0.36, 0.94, -0.44, 0.24, 0.68, 0.27)
                gear(light, s * 0.36, 0.58, -0.44, 0.2, 0.16, 0.2)
              }
              if (id === 6) {
                cap(trim, s * 0.37, 0.55, 0, 0.16, 0.37, 0.75)
                gear(coat, s * 0.38, 0.87, -0.49, 0.38, 0.95, 0.14).rotation.z = s * 0.2
                gear(trim, s * 0.57, 0.87, -0.49, 0.075, 1, 0.15).rotation.z = s * 0.2
              }
            }
            if (id === 1) cap(0x208849, 0, 0.52, 0, 0.1, 0.36, 0.1)
            if (id === 2) cap(light, 0, 0.29, 0.49, 0.18, 0.18, 0.06).rotation.z = 0.785
            if (id === 3) cap(trim, 0, 0.54, -0.14, 0.16, 0.47, 0.4).rotation.x = -0.44
            if (id === 4) {
              cap(ink, 0, -0.19, 0.41, 0.89, 0.28, 0.13)
              cap(trim, 0, 0.25, 0, 1.11, 0.12, 1.07)
              cap(light, 0, 0.3, 0.56, 0.235, 0.235, 0.08).rotation.z = 0.78
            }
            if (id === 5) {
              cap(ink, 0, 0.01, 0.415, 0.94, 0.46, 0.19)
              cap(light, 0, 0.06, 0.52, 0.77, 0.13, 0.045)
              cap(white, -0.24, 0.13, 0.55, 0.16, 0.06, 0.03)
            }
            if (id === 6) {
              cap(trim, 0, 0.36, 0, 1.05, 0.23, 1.02)
              for (let i = -1; i <= 1; i++) cap(gold, i * 0.36, 0.55, 0.385, 0.24, i ? 0.32 : 0.5, 0.2)
              cap(0xff1961, 0, 0.44, 0.53, 0.19, 0.19, 0.055).rotation.z = 0.785
            }
          },
    )
    scene.remove(a.g)
    library[id] = a
    return a
  }
  function wear(hero, id) {
    const next = outfit(id),
      yaw = hero.body.rotation.y
    scene.remove(hero.g)
    Object.assign(hero, next)
    hero.body.rotation.y = yaw
    scene.add(hero.g)
  }
  return { outfit, wear }
}
