import { standZ, homeLine } from './plaza.js'
export function createHunters({
  state,
  scene,
  rand,
  hex,
  shade,
  dist,
  angle,
  rises,
  span,
  tier,
  ground,
  avatar,
  critter,
  teams,
  garages,
  tag,
  caches,
  blocks,
  p,
}) {
  const hunters = []
  // Local competitors use the same caches, with priority for the human's pickup.
  for (const i of [1, 3, 0, 4]) {
    const [name, c, dark] = teams[i],
      home = garages[i],
      side = Math.sign(home.x)
    const a = avatar(dark, c),
      which = hunters.length
    const sign = tag(0, 0, 0, name, hex(c), 36)
    const b = {
      ...a,
      name,
      home,
      side,
      which,
      sign,
      x: which === 0 ? -6 : which === 1 ? 8 : home.x,
      z: which === 0 ? -1 : which === 1 ? -16 : homeLine + 5,
      y: which === 1 ? 2 : 0,
      vy: 0,
      steps: 0,
      block: null,
      bag: null,
      round: 0,
      wait: which === 1 ? 0 : which * 0.46,
      shadow: shade(0.78),
      collection: [],
      steals: 0,
    }
    for (let k = 0; k < 2; k++) addTrophy(b, (i + k) % 6)
    hunters.push(b)
    if (which === 0) {
      b.target = caches.find((c) => c.t === 0 && c.x === -7)
      b.round = 1
    }
    if (which === 1) {
      b.bag = b.target = caches.find((c) => c.t === 0 && c.x === 7)
      b.bag.wait = 8
      b.block = blocks[0].clone()
      scene.add(b.block)
    }
  }
  function addTrophy(b, id) {
    const i = b.steals % 8
    if (b.collection[i]) scene.remove(b.collection[i])
    const m = critter(id)
    m.position.set(b.home.x + (i % 2 ? 6.28 : -6.28), 0.93, standZ(i))
    m.rotation.y = i % 2 ? -1.98 : 1.98
    b.collection[i] = m
    b.steals++
  }
  function newHunt(b) {
    const t = (b.round + b.which) % 3
    b.round++
    const options = caches.filter(
      (c) =>
        c.t === t &&
        c.x * b.side > 0 &&
        !c.wait &&
        c !== state.near &&
        c !== state.carry &&
        c !== state.pending &&
        !hunters.some((h) => h !== b && h.target === c),
    )
    b.target = options[(b.round + b.which - 1) % options.length]
    if (!b.target) b.wait = 0.6
  }
  function dropBag(b, caught) {
    if (!caught) addTrophy(b, 2 * b.bag.t + Number(rand() < 0.3))
    scene.remove(b.block)
    b.block = b.bag = b.target = null
    b.wait = caught ? 1.7 : 1.05
    if (caught) b.returning = true
  }
  // Follow the paths flanking the fountains before cutting across the arena.
  function homeTarget(b) {
    return { x: b.home.x, z: b.z < 0 && Math.abs(b.x - b.home.x) > 1 ? 0 : homeLine + 5 }
  }
  function hunt(dt) {
    for (const b of hunters) {
      if (b.wait > 0) {
        b.wait -= dt
        b.steps = 0
        continue
      }
      if (b.returning) {
        const goal = homeTarget(b),
          dx = goal.x - b.x,
          dz = goal.z - b.z,
          d = Math.hypot(dx, dz)
        if (d < 0.3 && goal.z > 0) {
          b.returning = false
          continue
        }
        const step = Math.min(d, dt * 10)
        b.x += (dx * step) / d
        b.z += (dz * step) / d
        b.body.rotation.y += angle(Math.atan2(dx, dz) - b.body.rotation.y) * dt * 10
        b.steps += step * 1.3
        b.vy -= 32 * dt
        b.y = Math.max(ground(b.z), b.y + b.vy * dt)
        if (b.y === ground(b.z)) b.vy = 0
        continue
      }
      if (!b.target) newHunt(b)
      if (!b.target) continue
      if (!b.bag && (b.target.wait || b.target === state.carry || b.target === state.near)) {
        b.target = null
        continue
      }
      const target = b.bag ? homeTarget(b) : b.z > 0 ? { x: b.home.x, z: -0.25 } : b.target
      const dx = target.x - b.x,
        dz = target.z - b.z,
        d = Math.hypot(dx, dz),
        step = Math.min(d, dt * (b.bag ? 9.5 : 8.1))
      const nx = b.x + (dx * step) / (d || 1),
        nz = b.z + (dz * step) / (d || 1)
      const gap = b.z + 5 + span * (tier(b.z) + 1),
        next = tier(b.z) + 1
      if (!b.bag && next <= b.target.t && gap < 3.6 && b.y === ground(b.z) && b.vy === 0)
        b.vy = Math.sqrt(64 * (rises[next] + 1.4))
      b.y += b.vy * dt - 16 * dt * dt
      b.vy -= 32 * dt
      b.x = nx
      if (ground(nz) <= b.y || ground(nz) <= ground(b.z)) b.z = nz
      if (b.y < ground(b.z)) {
        b.y = ground(b.z)
        b.vy = 0
      }
      b.steps += step * 1.17
      b.body.rotation.y += angle(Math.atan2(dx, dz) - b.body.rotation.y) * dt * 11
      if ((b.bag ? target.z > 0 : target === b.target) && d < 1.6 && b.y - ground(b.z) < 1) {
        if (b.bag) dropBag(b, false)
        else {
          b.bag = b.target
          b.bag.wait = 10
          b.block = blocks[b.bag.t].clone()
          scene.add(b.block)
          b.wait = 0.26
        }
      }
    }
  }
  function drawHunters() {
    for (const b of hunters) {
      const base = b.z > homeLine ? 0.24 : 0
      b.g.position.set(b.x, b.y + base + 0.1 + 0.21 * Math.abs(Math.sin(b.steps)), b.z)
      b.g.scale.set(1.16, 1.16 - 0.07 * Math.cos(b.steps * 2), 1.16)
      b.body.rotation.z = 0.095 * Math.sin(b.steps)
      b.shadow.position.set(b.x, ground(b.z) + base + 0.07, b.z)
      b.limbs.forEach(
        (l, i) =>
          (l.rotation.x =
            b.bag && i % 2 ? -2.8 : Math.sin(b.steps) * (i === 0 || i === 3 ? 0.73 : -0.73)),
      )
      if (b.block) {
        b.block.position.set(b.x, b.g.position.y + 3.54, b.z)
        b.block.scale.setScalar(1.31)
        b.block.rotation.y = state.time * 1.6
      }
      b.sign.pos.set(b.x, b.g.position.y + (b.bag ? 5 : 3.47), b.z)
      b.sign.range = dist(p, b) < 2.9 ? 0 : 30
    }
  }

  return { hunters, hunt, drawHunters, dropBag }
}
