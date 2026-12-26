import { ribbon } from './ribbons.js'
import { skins, trails } from './fashion.js'
export function createBoutique({
  T,
  renderer,
  root,
  $,
  state,
  hero,
  wear,
  outfit,
  sun,
  box,
  save,
  spend,
  beep,
  money,
  hex,
}) {
  const stage = new T.Scene(),
    lens = new T.OrthographicCamera(-360, 360, 640, -640, 0.1, 2000)
  stage.add(sun.clone(), new T.HemisphereLight(0xfffaff, 0xafbdff, 2))
  lens.position.z = 700
  const effects = ribbon(T, stage)
  const previews = []
  let current,
    colors,
    spin,
    time = 0,
    drag = null
  function drawPreview(dt) {
    if (!state.paused || !root.classList.contains('dressing')) return
    time += dt
    if (!drag) spin += dt * 0.42
    current.rotation.y = spin
    current.position.y = -123 + Math.sin(time * 3) * 6
    effects.preview(colors, time)
    renderer.render(stage, lens)
  }
  function boutique(panel, kind, id = state.data[kind]) {
    const d = state.data,
      list = kind === 'skin' ? skins : trails,
      owned = d[kind + 's']
    panel(
      kind === 'skin' ? 'Skin shop' : 'Trail shop',
      '<div class="wallet"></div><div id="fitting"><button id="prev" aria-label="Previous">‹</button><div id="rotate"></div><button id="next" aria-label="Next">›</button></div><div id="itemName"></div><div id="dots"></div><button id="take"></button>',
    )
    root.classList.add('catalog', 'dressing')
    $('#screen').classList.add('boutique')
    function show(i) {
      id = (i + list.length) % list.length
      const [name, cost] = list[id],
        has = owned.includes(id),
        on = d[kind] === id
      const modelId = kind === 'skin' ? id : d.skin
      if (current) stage.remove(current)
      current = previews[modelId] ??= outfit(modelId).g.clone()
      current.children[0].rotation.set(0, 0, 0)
      for (const limb of current.children[0].children) if (limb.isGroup) limb.rotation.set(0, 0, 0)
      current.scale.setScalar(128)
      stage.add(current)
      spin = -0.28
      drag = null
      colors = kind === 'trail' ? id : null
      $('#screen .wallet').textContent = money(d.cash)
      $('#itemName').textContent = name
      $('#dots').innerHTML = list
        .map(
          (item, k) =>
            '<b style="background:' + hex(item[3]) + '" class="' + (k === id ? 'focus' : '') + '"></b>',
        )
        .join('')
      const btn = $('#take')
      btn.disabled = on || (!has && d.cash < cost)
      btn.textContent = on ? '✓ Equipped' : has ? 'Equip' : (btn.disabled ? '' : 'Buy · ') + money(cost)
      btn.onclick = () => {
        if (btn.disabled || d[kind] === id) return
        if (!owned.includes(id)) {
          if (!spend(cost)) return
          owned.push(id)
        }
        d[kind] = id
        if (kind === 'skin') wear(hero, id)
        beep(810)
        save()
        show(id)
      }
      drawPreview(0)
    }
    $('#prev').onclick = () => show(id - 1)
    $('#next').onclick = () => show(id + 1)
    const area = $('#rotate')
    area.onpointerdown = (e) => {
      drag = { x: e.clientX, angle: spin }
      area.setPointerCapture(e.pointerId)
    }
    area.onpointermove = (e) => {
      if (drag) spin = drag.angle + ((e.clientX - drag.x) * 0.018) / state.scale
    }
    area.onlostpointercapture = () => (drag = null)
    show(id)
  }
  return { boutique, drawPreview }
}
