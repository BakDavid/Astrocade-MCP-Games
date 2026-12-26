export function createCatalog() {
  const grades = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Cosmic', 'Secret']
  const paints = [0xffbd00, 0x13cfff, 0xc357ff, 0xff7424, 0xff2664, 0x1af6fc, 0xfded58]
  const turf = [0x8beb34, 0x2fe9cd, 0xff8ad7, 0xffd266, 0x8d6899, 0x59d6fa, 0xb18cff]
  const pets = [
    'Bunzilla',
    'Donut Dove',
    'Shark Kicks',
    'Avocardo',
    'Berry Bat',
    'Noodlepod',
    'Mango Drake',
    'Punchapple',
    'Lava Ramen',
    'Volt Wyrm',
    'Axolaser',
    'Halo Pop',
    'Void Berry',
    'Solar Rex',
  ]
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const rises = [2, 5, 11, 21, 39, 71, 129],
    heights = rises.map((_, i) => rises.slice(0, i + 1).reduce((a, b) => a + b, 0)),
    span = 42
  const tier = (z) => clamp(Math.floor((-z - 5) / span), -1, 6)
  const ground = (z) => heights[tier(z)] || 0
  const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

  return { grades, paints, turf, pets, clamp, dist, angle, rises, heights, span, tier, ground }
}
