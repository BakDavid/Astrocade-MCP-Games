import { homeLine } from './plaza.js'
export function createHud({
  keys,
  T,
  $,
  state,
  camera,
  hex,
  grades,
  paints,
  clamp,
  dist,
  rises,
  span,
  tier,
  tags,
  guards,
  levels,
  p,
  money,
  rate,
  income,
  jumpHeight,
  price,
}) {
  const view = new T.Vector3()
  const track = rises.map((_, i) => {
    const a = document.createElement('span')
    a.style.background = hex(paints[i])
    $('#track').append(a)
    return a
  })
  function drawHud(t, cos) {
    for (const t of tags) {
      const d = t.pos.distanceTo(camera.position)
      view.copy(t.pos).project(camera)
      t.el.hidden =
        (t.box && !t.box.visible) ||
        (t.level != null &&
          (!levels[t.level].visible ||
            tier(p.z) >= t.level ||
            t.level > tier(p.z) + 1 ||
            t.level === 0)) ||
        state.toast > 0 ||
        d > t.range ||
        view.z > 1 ||
        view.z < 0 ||
        Math.abs(view.x) > 0.79 ||
        view.y > 0.64 ||
        view.y < -0.4 ||
        (t.level === 0 && d < 14)
      if (!t.el.hidden)
        t.el.style.transform =
          'translate(' +
          (1 + view.x) * 360 +
          'px,' +
          (1 - view.y) * 640 +
          'px) translate(-50%,-50%) scale(' +
          clamp(30 / d, 0.8, 1.24) +
          ')'
    }

    const label = (selector, value) => {
      const a = $(selector)
      if (a.textContent !== value) a.textContent = value
    }
    if (state.desktop) {
      const now = performance.now()
      const moving =
        keys.w ||
        keys.a ||
        keys.s ||
        keys.d ||
        keys.arrowleft ||
        keys.arrowright ||
        keys.arrowup ||
        keys.arrowdown
      if (moving) {
        state.lastActivity = now
        state.hintUntil = Math.min(state.hintUntil, now + 1800)
      }
      const show =
        state.started &&
        !state.opening &&
        !state.reveal &&
        !document.hidden &&
        (now < state.hintUntil || now - state.lastActivity >= 5000)
      $('#keyGuide').classList.toggle('up', show)
      $('#keyGuide').setAttribute('aria-hidden', String(!show))
      $('#dashClock').hidden = !state.cool
      label('#dashClock', state.cool ? 'Shift  ' + state.cool.toFixed(1) + 's' : '')
    }
    label('#money', money(state.data.cash))
    label('#rate', income() ? '+' + money(income()) + '/s' : '')
    label('#power', jumpHeight() + 'm')
    label('#count', state.data.seen.length + '/14')
    track.forEach((a, i) => {
      a.classList.toggle('here', i === t)
      a.style.opacity = i === t || jumpHeight() >= rises[i] ? 1 : 0.46
    })
    const gap = p.z + 5 + span * (t + 1)
    $('#pursuit').hidden = !state.carry || t < 0 || t > state.carry.t
    if (state.carry && t >= 0)
      $('#pursuit div').style.transform = 'scaleX(' + clamp(1 - dist(p, guards[t]) / 17, 0.04, 1) + ')'
    label(
      '#zone',
      state.carry
        ? '⌂  ' + Math.ceil(Math.hypot(p.x, homeLine - p.z)) + 'm'
        : state.pending
          ? ''
          : t < 0
            ? ''
            : grades[t],
    )
    $('#zone').style.color = state.carry ? '#fff' : hex(paints[Math.max(0, t)])
    label('#dash small', state.cool ? state.cool.toFixed(1) : '')
    $('#dash').style.filter = state.cool ? 'grayscale(.8)' : 'none'
    $('#action').hidden = !state.near && state.stand < 0 && !state.vendor && !state.exhibit
    label(
      '#action',
      state.exhibit ? 'TRY ON' : state.stand >= 0 ? 'SELL' : state.vendor ? state.vendor.name : 'STEAL!',
    )
    $('#shop').classList.toggle('pulse', !!price() && state.data.cash >= price())
    label(
      '#hint',
      !state.ready
        ? '…'
        : state.stand >= 0 ||
            state.vendor ||
            state.exhibit ||
            state.pending ||
            state.near ||
            state.carry ||
            cos < 0.2
          ? ''
          : t < 6 && gap < 4
            ? jumpHeight() < rises[t + 1]
              ? '↑ ' + rises[t + 1] + 'm'
              : state.desktop
                ? 'Space · Jump'
                : 'Jump!'
            : !state.data.total && t < 0 && cos > 0.6 && p.z < 3
              ? state.desktop
                ? 'Space · Jump'
                : '↑  Jump'
              : '',
    )
    $('#toast').hidden = state.toast <= 0
  }

  return { drawHud }
}
