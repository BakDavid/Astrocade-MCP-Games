export function bindControls({
  edit,
  $,
  root,
  state,
  renderer,
  clamp,
  keys,
  beep,
  unlock,
  syncMusic,
  zoomTo,
  save,
  interact,
  jump,
  sprint,
  inputReset,
  fingers,
  store,
  openStyles,
  book,
  gifts,
  useNearby,
  startStory,
  finishStory,
  finishChest,
}) {
  function resize() {
    state.scale = Math.min(innerWidth / 720, innerHeight / 1280)
    root.style.transform = 'translate(-50%,-50%) scale(' + state.scale + ')'
  }
  resize()
  window.addEventListener('resize', resize)
  if (!edit) {
    function activity(desktop) {
      if (state.desktop !== desktop) {
        state.desktop = desktop
        root.classList.toggle('desktop', desktop)
        state.hintUntil = performance.now() + 8000
      }
      state.lastActivity = performance.now()
    }
    activity(matchMedia('(pointer:fine)').matches || !navigator.maxTouchPoints)
    window.addEventListener('pointerdown', (e) => activity(e.pointerType === 'mouse'), true)
    $('#skipStory').onclick = finishStory
    $('#play').onclick = () => {
      if (!state.ready || state.started) return
      state.started = true
      root.inert = false
      unlock()
      beep(540)
      inputReset()
      $('#intro').hidden = true
      startStory()
    }
    $('#close').onclick = () => {
      root.classList.remove('catalog', 'dressing')
      $('#screen').classList.remove('collection', 'boutique')
      $('#screen').hidden = true
      state.paused = false
      state.lastActivity = performance.now()
    }
    const act = () => {
      if (!useNearby()) interact()
    }
    $('#action').onpointerdown = act
    $('#gift').onclick = gifts
    $('#book').onclick = () => {
      if (state.ready) book()
    }
    $('#shop').onclick = () => {
      if (state.ready) store()
    }
    $('#skins').onclick = () => openStyles('skin')
    $('#trails').onclick = () => openStyles('trail')
    $('#mute').onclick = () => {
      state.sound = !state.sound
      state.data.muted = !state.sound
      $('#mute').setAttribute('aria-pressed', String(!state.sound))
      save()
      syncMusic()
      $('#mute').classList.toggle('off', !state.sound)
      beep(540)
    }
    canvasWheel()
    function canvasWheel() {
      renderer.domElement.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault()
          if (state.story) return
          activity(true)
          if (!state.paused && !state.opening && !state.reveal)
            zoomTo((state.data.zoom || state.zoom) + Math.sign(e.deltaY) * 1.5)
        },
        { passive: false },
      )
    }
    $('#jump').onpointerdown = jump
    $('#dash').onpointerdown = sprint
    const canvas = renderer.domElement
    root.addEventListener('pointerdown', unlock, true)
    canvas.onpointerdown = (e) => {
      if (state.reveal > 0 && state.reveal < state.hold - 1.6) {
        state.reveal = 0.01
        return
      }
      if (state.paused || state.opening || state.reveal) return
      canvas.setPointerCapture(e.pointerId)
      const j = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dz: 0 }
      const r = $('#stick').getBoundingClientRect()
      const x = r.left + r.width / 2,
        y = r.top + r.height / 2
      if (!state.stick && Math.hypot(e.clientX - x, e.clientY - y) <= r.width * 0.5) {
        state.stick = j
        j.x = x
        j.y = y
        canvas.onpointermove(e)
      } else if (fingers.size < 2) {
        fingers.set(j.id, j)
        state.lineUp = false
        state.turn = null
      }
    }
    canvas.onpointermove = (e) => {
      if (state.stick?.id === e.pointerId) {
        let x = (e.clientX - state.stick.x) / state.scale,
          z = (e.clientY - state.stick.y) / state.scale,
          len = Math.max(60, Math.hypot(x, z))
        state.stick.dx = x / len
        state.stick.dz = z / len
        $('#stick div').style.transform =
          'translate(' + state.stick.dx * 57 + 'px,' + state.stick.dz * 57 + 'px)'
      }
      const f = fingers.get(e.pointerId)
      if (!f) return
      state.lastActivity = performance.now()
      if (fingers.size === 2) {
        const other = [...fingers.values()].find((a) => a !== f)
        const d0 = Math.hypot(other.x - f.x, other.y - f.y),
          d1 = Math.hypot(other.x - e.clientX, other.y - e.clientY)
        if (d0 > 8 && d1 > 8) zoomTo(((state.data.zoom || state.zoom) * d0) / d1)
      } else {
        state.yaw -= ((e.clientX - f.x) / state.scale) * 0.0058
        state.pitch = clamp(state.pitch - ((e.clientY - f.y) / state.scale) * 0.003, 0.05, 1.04)
      }
      f.x = e.clientX
      f.y = e.clientY
      state.lineUp = false
      state.turn = null
    }
    canvas.onlostpointercapture = (e) => {
      if (state.stick?.id === e.pointerId) {
        state.stick = null
        $('#stick div').style.transform = 'none'
      }
      fingers.delete(e.pointerId)
    }
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase()
      if (state.chest) {
        e.preventDefault()
        if (!e.repeat && ['escape', 'enter', ' '].includes(key)) finishChest()
        return
      }
      if (
        [
          'w',
          'a',
          's',
          'd',
          ' ',
          'e',
          'shift',
          'enter',
          'arrowleft',
          'arrowright',
          'arrowup',
          'arrowdown',
        ].includes(key)
      )
        activity(true)
      if (state.story) {
        if (!e.repeat && ['escape', 'enter', ' '].includes(key)) {
          e.preventDefault()
          finishStory()
        }
        return
      }
      if (!state.started) {
        if (!e.repeat && ['Enter', ' '].includes(e.key)) {
          e.preventDefault()
          $('#play').click()
        }
        return
      }
      unlock()
      if (state.reveal || state.opening) return
      const k = e.key.toLowerCase()
      if (k === 'escape' && !e.repeat) {
        if (state.paused) $('#close').click()
        return
      }
      if (state.paused && root.classList.contains('catalog') && !e.repeat) {
        if (k === 'arrowleft') $('#prev').click()
        if (k === 'arrowright') $('#next').click()
      }
      if (state.paused) return
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault()
      keys[k] = true
      if (!e.repeat && k === ' ') jump()
      if (!e.repeat && k === 'e') act()
      if (!e.repeat && k === 'shift') sprint()
      if ('wasd'.includes(k) && e.shiftKey && !e.repeat) sprint()
    })
    window.addEventListener('keyup', (e) => (keys[e.key.toLowerCase()] = false))
    window.addEventListener('blur', () => {
      inputReset()
      save()
    })
  } else for (const el of document.querySelectorAll('button,#stick')) el.hidden = true
}
