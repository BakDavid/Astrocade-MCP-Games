// Fade only the obstructing instance, never the material shared by other props.
export function makeFade(T) {
  const cache = new WeakMap()
  return function fade(group, blocked, dt) {
    let entry = cache.get(group)
    if (!entry && !blocked) return
    if (!entry) {
      const parts = [],
        copies = new Map()
      group.traverse((mesh) => {
        if (!mesh.isMesh) return
        const base = mesh.material
        if (!copies.has(base)) {
          const glass = base.clone()
          glass.transparent = true
          if (base.isShaderMaterial) {
            glass.uniforms.amount = { value: 1 }
            glass.fragmentShader =
              'uniform float amount;\n' +
              glass.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a*=amount;}')
          }
          if (base.isMeshLambertMaterial && base.map) glass.side = T.DoubleSide
          copies.set(base, glass)
        }
        parts.push({ mesh, base, glass: copies.get(base) })
      })
      entry = { parts, opacity: 1 }
      cache.set(group, entry)
    }
    if (!blocked && entry.opacity === 1) return
    const target = blocked ? 0.14 : 1
    entry.opacity += (target - entry.opacity) * (1 - Math.exp(-dt * (blocked ? 24 : 12)))
    if (Math.abs(entry.opacity - target) < 0.006) entry.opacity = target
    for (const { mesh, base, glass } of entry.parts) {
      if (entry.opacity === 1) {
        mesh.material = base
        continue
      }
      mesh.material = glass
      if (glass.isShaderMaterial) glass.uniforms.amount.value = entry.opacity ** 1.65
      else glass.opacity = base.opacity * entry.opacity
    }
  }
}

// Closest point on the camera-to-player segment, in world coordinates.
export function crosses(camera, p, x, z, radius, top) {
  const dx = camera.position.x - p.x,
    dz = camera.position.z - p.z
  const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1)))
  return (
    Math.hypot(x - p.x - t * dx, z - p.z - t * dz) < radius &&
    p.y + 0.6 + (camera.position.y - p.y - 0.6) * t < top
  )
}
