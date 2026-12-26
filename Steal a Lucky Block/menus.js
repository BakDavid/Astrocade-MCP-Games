export function createMenus({
  T,
  $,
  root,
  state,
  renderer,
  sun,
  hex,
  paints,
  pets,
  model,
  beep,
  spend,
  boutique,
  money,
  rate,
  income,
  save,
  jumpHeight,
  price,
  rareChance,
  inputReset,
  rises,
  grades,
  giftMenu,
  ranch,
  notify,
}) {
  function panel(title, body) {
    if (state.reveal || state.opening) return
    state.paused = true
    inputReset()
    $('#screen').hidden = false
    $('h1').textContent = title
    $('#info').innerHTML = body
  }

  function store(shop, purchased = '') {
    if (state.reveal || state.opening) return
    const d = state.data
    const cards = [
      {
        id: 'JUMP',
        name: 'Jump',
        key: 'level',
        max: 63,
        cost: price(),
        color: '#19dba1',
        icon: '<path d="M7 32L32 6 57 32H43V46H21V32Z M21 51H43V57H21Z"/>',
        value: (i) => 3 + i * 2 + 'm',
        note: () => {
          const r = rises.find((r) => r > jumpHeight())
          return r ? grades[rises.indexOf(r)] + ' · ' + r + 'm' : '★ MAX'
        },
      },
      {
        id: 'DASH',
        name: 'Dash',
        key: 'boost',
        max: 5,
        cost: Math.round(150 * 5 ** d.boost),
        color: '#ff9032',
        icon: '<path d="M38 4L9 37H26L20 60 56 24H36Z"/>',
        value: (i) => (4 - 0.48 * i).toFixed(2) + 's',
        note: () => 'Cooldown',
      },
      {
        id: 'LUCK',
        name: 'Luck',
        key: 'fortune',
        max: 8,
        cost: [250, 1500, 8000, 40000, 180000, 850000, 3900000, 15000000][d.fortune],
        color: '#ae69ff',
        icon: '<path fill="#85ff5b" d="M31 33C4 18 27 1 32 12C40 1 60 19 34 31C48 4 67 30 55 34C62 46 41 56 34 36L40 56L30 59L31 38C15 61 2 41 10 34C-2 23 19 10 31 33Z"/>',
        value: (i) => rareChance(false, i) + '%',
        note: (i) => 'Rare · ×2  ' + rareChance(true, i) + '%',
      },
    ].filter((a) => !shop || a.id === shop)
    panel(
      shop ? cards[0].name : 'Upgrades',
      '<div class="wallet">' + money(d.cash) + '</div><div id="offers"></div>',
    )
    for (const a of cards) {
      const lvl = d[a.key],
        max = lvl >= a.max,
        ready = !max && d.cash >= a.cost
      const tile = document.createElement('div')
      tile.className = 'offer' + (purchased === a.id ? ' bought' : '')
      tile.style.setProperty('--accent', a.color)
      tile.innerHTML = `<svg viewBox="0 0 64 64" stroke="#181536" stroke-width="4" stroke-linejoin="round" fill="#ffef44">${a.icon}</svg>
      <div class="stats"><b>${a.name} <small>Lv ${lvl}</small></b><div>${a.value(lvl)} ${max ? '' : '→ <em>' + a.value(lvl + 1) + '</em>'}</div></div>
      <small>${a.note(lvl)}</small><button ${ready ? '' : 'disabled'}>${max ? '★ MAX' : money(a.cost)}</button>
      ${ready || max ? '' : '<small class="lack">−' + money(Math.ceil(a.cost - d.cash)) + '</small>'}`
      tile.querySelector('button').onclick = () => {
        if (!ready || d[a.key] !== lvl || d.cash < a.cost) return
        if (!spend(a.cost)) return
        d[a.key]++
        beep(600)
        save()
        store(shop, a.id)
      }
      $('#offers').append(tile)
    }
  }
  function openStyles(kind) {
    if (state.ready && !state.paused && !state.reveal && !state.opening) boutique(panel, kind)
  }
  const gallery = new T.Scene(),
    albumCam = new T.OrthographicCamera(-360, 360, 640, -640, 0.1, 2000)
  albumCam.position.z = 700
  const locked = new T.MeshBasicMaterial({ color: 0x0b102b })
  let page = 0
  function book() {
    if (state.opening || state.reveal) return
    const d = state.data
    page = Math.floor((d.seen.at(-1) || 0) / 2)
    panel(
      'Animal book',
      '<div id="spread"></div><nav><button id="prev" aria-label="Previous pair">‹</button><b id="page"></b><button id="next" aria-label="Next pair">›</button></nav>',
    )
    root.classList.add('catalog')
    $('#screen').classList.add('collection')
    const spread = $('#spread')
    function turn(delta) {
      page = (page + delta + 7) % 7
      if (delta) beep(250)
      gallery.clear()
      gallery.add(sun.clone(), new T.HemisphereLight(0xfffaff, 0xafbdff, 2.24))
      spread.innerHTML = ''
      for (let side = 0; side < 2; side++) {
        const id = page * 2 + side,
          known = d.seen.includes(id),
          owned = d.team.filter((x) => x === id).length
        const m = model(id)
        if (!known) {
          m.children[0].material = locked
          m.children[1].visible = false
        }
        m.scale.setScalar(65)
        m.position.set(side ? 157 : -157, 65, 0)
        m.rotation.y = side ? -0.17 : 0.17
        gallery.add(m)
        const leaf = document.createElement('div')
        leaf.className = 'leaf'
        leaf.innerHTML =
          '<b>№ ' +
          String(id + 1).padStart(2, '0') +
          '</b><div class="portrait"></div><h2>' +
          (known ? pets[id] : '???') +
          '</h2><strong>' +
          money(rate(id)) +
          '/s</strong><small>' +
          (known ? (owned ? 'Owned ×' + owned : 'Seen') : 'Undiscovered') +
          '</small>'
        spread.append(leaf)
      }
      $('#page').innerHTML = grades[page] + '<small>' + (page + 1) + ' / 7</small>'
      $('h1').textContent = 'Animal book  ' + d.seen.length + '/14'
      renderer.render(gallery, albumCam)
      if (delta)
        spread.animate(
          [
            { opacity: 0.55, transform: 'rotateY(' + delta * 18 + 'deg)' },
            { opacity: 1, transform: 'rotateY(0)' },
          ],
          { duration: 245, easing: 'ease-out' },
        )
    }
    $('#prev').onclick = () => turn(-1)
    $('#next').onclick = () => turn(1)
    let from = 0
    spread.onpointerdown = (e) => {
      from = e.clientX
      spread.setPointerCapture(e.pointerId)
    }
    spread.onpointerup = (e) => {
      if (Math.abs(e.clientX - from) > 24) turn(e.clientX < from ? 1 : -1)
    }
    turn(0)
  }
  function gifts() {
    if (state.ready && !state.reveal && !state.opening) giftMenu(panel)
  }
  function useNearby() {
    if (state.paused || state.opening || state.reveal || state.carry) return false
    if (state.exhibit) {
      boutique(panel, 'skin', state.exhibit.id)
      return true
    }
    if (state.vendor) {
      if (['SKINS', 'TRAILS'].includes(state.vendor.name)) {
        boutique(panel, state.vendor.name === 'SKINS' ? 'skin' : 'trail')
        return true
      }
      if (state.vendor.name === 'GIFTS') gifts()
      else store(state.vendor.name)
      return true
    }
    const i = state.stand,
      id = state.data.team[i]
    if (i < 0 || id == null) return false
    const amount = rate(id) * 20
    panel(
      'Sell ' + pets[id] + '?',
      '<p>−' +
        money(rate(id)) +
        '/s</p><strong>+' +
        money(amount) +
        '</strong><button id="sell">Confirm sale</button><button id="cancel">Keep</button>',
    )
    $('#cancel').onclick = () => $('#close').click()
    $('#sell').onclick = () => {
      if (state.stand !== i || state.data.team[i] !== id) return
      state.data.team.splice(i, 1)
      state.stand = -1
      state.data.cash += amount
      ranch()
      save()
      beep(700)
      $('#close').click()
      notify('+' + money(amount))
    }
    return true
  }
  return { openStyles, store, book, gifts, useNearby }
}
