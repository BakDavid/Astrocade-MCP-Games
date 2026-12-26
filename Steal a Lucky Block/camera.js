import { crosses } from './occlusion.js'
export function createCamera({ fade, state, camera, clamp, heights, span, tier, ground, levels, p }) {
  function zoomTo(value) {
    state.data.zoom = clamp(value, 9, 23)
  }
  function updateCamera(dt) {
    camera.fov += (67 + (state.dash ? 9 : state.boost ? 5 : 0) - camera.fov) * Math.min(1, dt * 11)
    camera.updateProjectionMatrix()
    const sin = Math.sin(state.yaw),
      cos = Math.cos(state.yaw),
      floor = ground(p.z),
      t = tier(p.z)
    state.zoom += ((state.data.zoom || 15.5) - state.zoom) * Math.min(1, dt * 13)
    const lift = Math.max(0, p.y - floor),
      tilt = state.pitch + Math.min(0.33, lift * 0.02),
      back = (state.zoom + Math.min(lift * 0.25, 4)) * Math.cos(tilt)
    camera.position.set(p.x - sin * back, 2.52 + back * Math.tan(tilt) + p.y, p.z + cos * back)
    camera.rotation.order = 'YXZ'
    camera.rotation.set(-tilt, -state.yaw, 0)
    camera.updateMatrixWorld()
    levels.forEach((g, i) => {
      // Only fade a tall lip if it actually crosses the sightline.
      const edge = -5 - span * i
      const dz = p.z - edge
      const blocked =
        cos < -0.01 &&
        i === t + 1 &&
        camera.position.z < edge &&
        heights[i] > p.y + 0.32 + (dz * Math.tan(tilt)) / -cos
      let scenery = false
      if (i === t) {
        for (const s of [-1, 1])
          for (let j = 0; j < 3; j++)
            if (crosses(camera, p, s * (11 + j * 14), edge - 29 - j * 4, 2.9, heights[i] + 10))
              scenery = true
      }
      fade(g.userData.ledge, blocked, dt)
      fade(g.userData.trim, blocked || scenery || (i === t && Math.abs(camera.position.x) > 47), dt)
      g.visible = Math.abs(edge - span / 2 - camera.position.z) < 237
      g.userData.skirt.visible = blocked
      g.userData.skirt.position.y = floor
    })
    return { sin, cos, floor, t, lift, back }
  }
  return { zoomTo, updateCamera }
}
