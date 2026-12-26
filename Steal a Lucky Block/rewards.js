export function createRewards({
  T,
  $,
  root,
  state,
  renderer,
  sun,
  cube,
  rand,
  white,
  gold,
  hex,
  grades,
  paints,
  pets,
  model,
  blocks,
  shine,
  beep,
  voice,
  money,
  rareChance,
  rate,
  income,
  ranch,
  save,
  inputReset,
}) {
  let prize = null,
    fit = 1
  const revealScene = new T.Scene(),
    lens = new T.PerspectiveCamera(42, 9 / 16, 0.1, 30)
  lens.position.z = 8.2
  revealScene.add(sun.clone(), new T.HemisphereLight(0xfffaff, 0xafbdff, 2.24))
  const confetti = new T.InstancedMesh(cube, new T.MeshBasicMaterial(), 108)
  confetti.frustumCulled = false
  revealScene.add(confetti)
  for (let i = 0; i < 108; i++)
    confetti.setColorAt(i, new T.Color([white, gold, 0x33ffea, 0xff6497][i % 4]))
  function showModel(m) {
    if (prize) revealScene.remove(prize)
    prize = m
    revealScene.add(m)
  }
  let grade = 0,
    windup = 0
  const rings = [],
    nova = new T.Group()
  revealScene.add(nova)
  for (let i = 0; i < 6; i++) {
    const strip = new T.Mesh(
      new T.TorusGeometry(1, 0.018, 6, 56),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.83, depthWrite: false }),
    )
    rings.push(strip)
    nova.add(strip)
  }
  const stars = new T.InstancedMesh(cube, new T.MeshBasicMaterial(), 90)
  stars.frustumCulled = false
  revealScene.add(stars)
  const shards = new T.InstancedMesh(cube, new T.MeshLambertMaterial(), 56)
  const shock = new T.Mesh(
    new T.TorusGeometry(1, 0.038, 6, 56),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
  )
  const light = new T.PointLight(white, 0, 9)
  light.position.set(-1, 1, 2.4)
  shock.position.z = -0.75
  shards.frustumCulled = false
  revealScene.add(shock, shards, light)
  // Reuse a hollow 4 x 4 x 4 shell for the split and ballistic debris.
  const chunks = []
  for (let x = -3; x <= 3; x += 2)
    for (let y = -3; y <= 3; y += 2)
      for (let z = -3; z <= 3; z += 2) {
        if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 3) continue
        chunks.push([x, y, z])
      }
  function shatter(time) {
    shards.visible = time > 0 && time < 1.25
    if (!shards.visible) return
    chunks.forEach(([x, y, z], i) => {
      const v = 0.14 + time * (0.8 + 0.41 * Math.sin(i * 17))
      const q = time * i * 0.16
      shine.position.set(
        x * v + Math.cos(i) * time,
        y * v + time * (1.9 - 4.1 * time),
        z * v * 0.45 - 0.15,
      )
      shine.rotation.set(q, 2 * q, q * 0.6)
      shine.scale.setScalar(0.255 * Math.max(0, 1 - time * 0.84))
      shine.updateMatrix()
      shards.setMatrixAt(i, shine.matrix)
    })
    shards.instanceMatrix.needsUpdate = true
  }
  let odds = 0,
    bumps = 0,
    lastBeat = 0
  function autoOpen() {
    inputReset()
    grade = state.pending.t
    bumps = 4 + Math.floor(grade / 2)
    chunks.forEach((_, i) =>
      shards.setColorAt(i, new T.Color(i % 5 === 0 ? white : i % 3 === 0 ? gold : paints[grade])),
    )
    shards.instanceColor.needsUpdate = true
    lastBeat = 0
    odds =
      state.data.lucky > 0 || state.data.rolls?.[grade] >= 3 ? 100 : rareChance(state.pending.special)
    state.opening = windup = 4.35 + 0.52 * grade
    state.hold = 3.05 + 0.19 * grade
    showModel(blocks[grade].clone())
    root.style.setProperty('--tone', hex(paints[grade]))
    root.style.setProperty('--spin', 13 - grade * 1.6 + 's')
    root.classList.add('show')
    $('#result').innerHTML = `<span style="background:var(--tone)">${grades[grade]}</span>
      <div id="luck"><b>★ Rare chance</b><strong>0%</strong>
      <div class="luckBar"><em></em></div><div class="pips">${'<i></i>'.repeat(bumps)}</div></div>`
    voice(55, 205 + grade * 35, windup - 0.44, 0.048, 'sine')
    voice(240, 1300, 0.63, 0.055, 'triangle', windup - 1.04)
    voice(108, 34, 0.5, 0.21, 'sine', windup - 0.16)
  }
  function hatch() {
    const t = state.pending.t,
      rich = state.pending.special
    state.data.rolls = state.data.rolls || Array(7).fill(0)
    const guaranteed = state.data.lucky > 0
    if (guaranteed) state.data.lucky--
    const rare = odds === 100 || rand() * 100 < odds
    state.data.rolls[t] = rare ? 0 : (state.data.rolls[t] || 0) + 1
    const id = t * 2 + Number(rare),
      bonus = [40, 170, 700, 3200, 14000, 66000, 310000][t] * (rare ? 2 : 1) * (rich ? 2 : 1)
    state.pending = null
    state.opening = 0
    state.data.total++
    const fresh = !state.data.seen.includes(id)
    if (fresh) state.data.seen.push(id)
    const before = income()
    state.data.team.push(id)
    state.data.team.sort((a, b) => b - a)
    const sold = state.data.team.length > state.data.slots ? rate(state.data.team.pop()) * 10 : 0
    state.data.cash += bonus + sold
    ranch()
    save()
    lib.addPlayerScoreToLeaderboard(income(), 10).catch(() => {})
    showModel(model(id))
    const bounds = new T.Box3().setFromObject(prize).getSize(new T.Vector3())
    fit = Math.min(1, 3.04 / bounds.x, 3.14 / bounds.y)
    state.reveal = state.hold
    $('#result').style.color = '#fff'
    for (let i = 0; i <= grade; i++) {
      voice(98 * 2 ** (i / 2), 65, 0.52, 0.11, 'triangle', i * 0.102)
      voice(520 * (1 + i * 0.5), 520 * (1 + i * 0.5), 1.25, 0.04, 'sine', i * 0.13)
    }
    const gain = income() - before
    $('#result').innerHTML = `<span style="background:var(--tone)">${grades[t]}${rare ? ' ★' : ''}</span>
    <div class="petName">${pets[id]}</div>
    ${fresh ? '<b class="newPet">★ NEW</b>' : ''}
    ${fresh ? '<b class="rescued">' + (state.data.seen.length === pets.length ? '★ All animals rescued!' : state.data.seen.length + ' / ' + pets.length + ' rescued') + '</b>' : ''}
    <div class="pay"><b>+${money(bonus + sold)}</b>
    <small>${gain > 0 ? '+' + money(gain) + '/s' : ''}${sold ? (gain ? ' · ' : '') + 'Auto-sold ' + money(sold) : ''}</small></div>`
    beep(810)
    state.turn = 0
  }
  function showPrize(dt) {
    const t = state.opening ? windup - state.opening : state.hold - state.reveal,
      u0 = state.opening ? t / windup : 1
    const power = grade / 6,
      phase = state.opening ? t : t + windup
    const hue = new T.Color(paints[grade])
    const split = state.opening ? 0.16 - state.opening : t + 0.16
    shatter(split)
    prize.visible = !(state.opening && split > 0)
    const count = 1 + Math.ceil(grade * 0.8)
    rings.forEach((r, i) => {
      r.visible = i < count
      if (!r.visible) return
      const size = state.opening
        ? 1.32 + 0.28 * Math.sin(t * 5 + i) + i * 0.1
        : 1.04 + Math.min(t * 3, 1.3) + 0.21 * i
      r.scale.setScalar(size)
      r.rotation.set(
        0.52 + Math.sin(phase * 2 + i) * 0.91,
        0.54 + Math.cos(phase * 2 + i) * 0.7,
        phase * 1.5,
      )
      r.material.color.copy(i % 2 ? new T.Color(white) : hue)
      r.material.opacity = state.opening ? 0.61 : 0.58 * Math.max(0, 1 - t * 0.9)
    })
    nova.position.z = -0.7
    nova.rotation.z = phase * (0.72 + power)
    stars.count = 18 + 12 * grade
    for (let i = 0; i < stars.count; i++) {
      const v = (phase * (0.59 + 0.02 * (i % 7)) + i * 0.618) % 1
      const a = i * 2.39 + phase * (0.45 + power),
        r = state.opening ? 3.5 - 2.2 * v : 1.4 + v * 2.7
      shine.position.set(Math.sin(a) * r, Math.cos(a) * r, -0.48)
      shine.rotation.set(0, 0, -a)
      shine.scale.set(0.01 + v * 0.025, 0.035 + v * (0.12 + power * 0.22), 0.02)
      shine.updateMatrix()
      stars.setMatrixAt(i, shine.matrix)
    }
    stars.instanceMatrix.needsUpdate = true
    lens.position.z = state.opening
      ? 9.5 - u0 * 2.4 + 0.12 * Math.sin(t * 11)
      : 8.2 - Math.exp(-t * 6) * 2.1
    $('#rays').style.filter =
      'brightness(' + (1 + (state.opening ? Math.pow(u0, 8) : Math.exp(-t * 5)) * (1.3 + power)) + ')'

    confetti.visible = !state.opening
    if (state.opening) {
      // Each impact banks part of the final roll. Hold the full chance before the reveal.
      const cycle = (windup - 1.65) / (bumps - 1)
      const step = Math.min(bumps, 1 + Math.floor(Math.max(0, t - 0.42) / cycle))
      const elapsed = t - 0.42 - (step - 1) * cycle
      if (step !== lastBeat && elapsed >= 0) {
        lastBeat = step
        const value = Math.round(odds * (step / bumps) ** 1.45)
        $('#luck strong').textContent = value + '%'
        $('#luck em').style.width = value + '%'
        $('#luck .pips').children[step - 1].className = 'lit'
        const pitch = 320 * 1.27 ** step
        voice(135, 45, 0.18, 0.13, 'sine')
        voice(pitch, pitch * 1.18, 0.24, 0.085, 'triangle')
      }
      const hit = elapsed < 0 ? 0 : Math.exp(-elapsed * 6)
      const squash = hit * Math.cos(elapsed * 18)
      const rush = Math.max(0, 1 - state.opening / 1.1)
      const arc = Math.min(1, Math.max(0, elapsed / cycle))
      const bounce = step === bumps ? 0 : Math.sin(arc * Math.PI)
      const size = (1.12 + 0.32 * u0 + 0.14 * hit) * (1 - 0.55 * rush ** 3)
      prize.rotation.y = 0.36 + (step * Math.PI) / 2 - (elapsed < 0 ? 1 : hit) * 1.5 + 9 * rush ** 3
      prize.rotation.x = 0.15 + 0.22 * bounce
      prize.rotation.z = (step % 2 ? 1 : -1) * 0.34 * squash + 0.15 * Math.sin(61 * t) * rush
      prize.position.y = elapsed < 0 ? 0.85 * (1 - t / 0.42) ** 2 : -0.19 + 0.57 * bounce + 0.23 * rush
      prize.scale.set(size * (1 + 0.19 * squash), size * (1 - 0.33 * squash), size)
      $('#luck strong').style.transform = 'scale(' + (1 + 0.31 * hit) + ')'
      lens.position.z += 0.44 * squash + 0.36 * rush
      lens.position.x = 0.063 * hit * Math.sin(t * 46)
      shock.scale.setScalar(1 + Math.max(0, elapsed) * 3.9)
      shock.material.opacity = 0.95 * hit ** 0.45
      light.intensity = hit * 3 + 12 * rush ** 4
      $('#rays').style.filter = 'brightness(' + (1 + 0.26 * hit + 2.6 * rush ** 5) + ')'
    } else {
      const u = state.hold - state.reveal
      lens.position.x = 0
      shock.scale.setScalar(1 + u * 5)
      shock.material.opacity = Math.max(0, 1 - 1.7 * u)
      light.intensity = 8 * Math.exp(-u * 6)
      confetti.count = 36 + 12 * grade
      for (let i = 0; i < confetti.count; i++) {
        const a = i * 2.4,
          r = (1 - Math.exp(-7 * u)) * (1.55 + (i % 5) * 0.21)
        shine.position.set(Math.sin(a) * r, Math.cos(a) * r + u * 1.84 - u * u * 1.96, -0.41)
        shine.rotation.set(a + u * 4, a, u * 6 + a)
        shine.scale.set(0.075, 0.143, 0.029)
        shine.updateMatrix()
        confetti.setMatrixAt(i, shine.matrix)
      }
      confetti.instanceMatrix.needsUpdate = true
      prize.rotation.y = Math.sin(u * 3) * 0.4 + Math.PI * 2 * Math.exp(-u * 8)
      prize.rotation.z = Math.sin(u * 4) * 0.08
      prize.position.y = 0.12 * Math.sin(u * 5)
      prize.scale.setScalar(fit * 0.91 * (1 - Math.exp(-7 * u) * Math.cos(12 * u)))
    }
    renderer.render(revealScene, lens)
  }

  return { autoOpen, hatch, showPrize }
}
