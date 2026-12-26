// A short, skippable sequence in the live world. Simulation and reward clocks stay stopped.
export function createPrologue({
  T,
  scene,
  camera,
  renderer,
  state,
  root,
  $,
  model,
  blocks,
  guards,
  voice,
  beep,
  save,
  inputReset,
  pets,
}) {
  let cast, box, actors, stars, guard, guardPose, home, shot, beat
  const length = 8.6
  const ease = (x) => {
    x = Math.max(0, Math.min(1, x))
    return x * x * (3 - 2 * x)
  }
  const caption = $('#mission')
  function startStory() {
    state.lastActivity = performance.now()
    state.hintUntil = state.lastActivity + 8000
    if (state.data.storySeen) return
    state.story = true
    state.storyTime = 0
    shot = beat = -1
    root.classList.add('story')
    $('#film').hidden = false
    home = camera.clone()
    guard = guards[0].g
    guardPose = { position: guard.position.clone(), rotation: guard.rotation.clone() }
    cast = new T.Group()
    scene.add(cast)
    cast.position.z = 15
    actors = [4, 13, 0].map((id) => model(id))
    box = blocks[0].clone()
    cast.add(...actors, box)
    stars = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xfff49a }), 48)
    stars.frustumCulled = false
    cast.add(stars)
    drawStory(0)
  }
  function finishStory() {
    if (!state.story) return
    state.story = false
    guard.position.copy(guardPose.position)
    guard.rotation.copy(guardPose.rotation)
    scene.remove(cast)
    stars.geometry.dispose()
    stars.material.dispose()
    actors = stars = box = cast = null
    camera.copy(home)
    root.classList.remove('story')
    $('#film').hidden = true
    inputReset()
    state.data.storySeen = true
    state.lastActivity = performance.now()
    state.hintUntil = state.lastActivity + 8000
    save()
  }
  const spark = new T.Object3D()
  function drawStory(dt) {
    if (document.hidden) return
    const t = (state.storyTime += dt)
    if (t >= length) {
      finishStory()
      return
    }
    const next = t < 3.65 ? 0 : t < 6.1 ? 1 : 2
    const line = t < 1.38 ? 0 : next + 1
    if (shot !== line) {
      shot = line
      caption.innerHTML = [
        '<b>One sunny day…</b>',
        '<b>Trapped</b> in Lucky Blocks!',
        'Steal the <b>blocks!</b>',
        'Bring all <b>' + pets.length + ' animals</b> home!',
      ][line]
      caption.animate(
        [
          { transform: 'scale(.78)', opacity: 0 },
          { transform: 'scale(1.05)', opacity: 1 },
          { transform: 'scale(1)' },
        ],
        { duration: 340 },
      )
      if (line === 1) voice(210, 850, 0.8, 0.085, 'triangle')
      if (line === 2) voice(155, 47, 0.65, 0.15, 'triangle')
      if (line === 3) beep(540)
    }
    $('#filmBar').style.transform = 'scaleX(' + t / length + ')'
    cast.visible = next === 0
    if (next === 0) {
      const pop = ease((t - 1.05) / 0.55),
        fall = ease((t - 2.95) / 0.64)
      const u = ease(t / 3.65)
      camera.position.set(-1.5 + 2.35 * u, 4.2 - 0.95 * u, 26.8 - 2.65 * u)
      camera.lookAt(0, 2.1 + 0.68 * pop, 15)
      box.position.set(0, 4.8 - 0.95 * pop - 1.57 * fall + 0.1 * Math.sin(t * 5), 0)
      box.rotation.set(0.16, 0.42 + t * 1.1 + fall * 4, 0.09 * Math.sin(t * 8))
      box.scale.setScalar(0.001 + pop * (1.22 + 0.57 * fall))
      actors.forEach((m, i) => {
        const local = t - 1.55 - [0, 0.36, 0.18][i]
        const pull = ease(local / 0.95)
        if (local >= 0 && beat < [0, 2, 1][i]) {
          beat = [0, 2, 1][i]
          voice(330 + beat * 110, 950, 0.31, 0.06)
        }
        const a = t * 3 + i * 2.09
        m.position.set(
          (i - 1) * 2.52 * (1 - pull) + Math.sin(a) * pull * (1 - pull) * 3,
          1.4 + 0.22 * Math.abs(Math.sin(t * 4 + i)) + pull * 2.42,
          (i === 1 ? 0.75 : 0) + Math.cos(a) * pull,
        )
        m.rotation.set(0, (1 - i) * 0.3 + 0.18 * Math.sin(a) + pull * 5, 0.08 * Math.sin(a) + pull * 1.3)
        m.scale.setScalar((i === 1 ? 0.98 : 0.83) * (1 - pull))
        m.visible = pull < 0.999
      })
      for (let i = 0; i < 48; i++) {
        const q = (i * 0.618 + t * 0.7) % 1,
          a = i * 2.4 + t * 3,
          r = (1 - q) * 3.65
        spark.position.set(Math.sin(a) * r, 0.6 + 3.4 * q, Math.cos(a) * r * 0.58)
        spark.rotation.set(a, a, a)
        spark.scale.setScalar(0.012 + Math.sin(q * Math.PI) * (0.04 + 0.09 * pop))
        spark.updateMatrix()
        stars.setMatrixAt(i, spark.matrix)
      }
      stars.instanceMatrix.needsUpdate = true
    } else if (next === 1) {
      const v = ease((t - 3.65) / 2.45)
      camera.position.set(-3 + 4.4 * v, 4.6 + 1.5 * v, -4 + 1.5 * v)
      camera.lookAt(0.45, 4.95 + 0.7 * v, -14)
      guard.position.set(1.35 + 0.32 * Math.sin(t * 3), 2.16 + 0.2 * Math.abs(Math.sin(t * 5)), -17)
      guard.rotation.set(0.1, -0.38 + 0.58 * Math.sin(t * 3), 0.08 * Math.sin(t * 4))
    } else {
      guard.position.copy(guardPose.position)
      guard.rotation.copy(guardPose.rotation)
      const v = ease((t - 6.1) / 2.5)
      camera.position.set(0, 6, 41).lerp(home.position, v)
      camera.lookAt(0, 1.4, 17)
      camera.quaternion.slerp(home.quaternion, v)
    }
    renderer.render(scene, camera)
  }
  return { startStory, drawStory, finishStory }
}
