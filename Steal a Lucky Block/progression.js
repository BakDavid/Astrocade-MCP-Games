import { standZ } from './plaza.js'
export function createProgression({
  wear,
  hero,
  rises,
  cfg,
  edit,
  $,
  state,
  scene,
  critter,
  display,
  zoomTo,
}) {
  let cloud = true,
    dirty = false,
    saving = false
  const money = (n) =>
    '$' +
    (n > 999999 ? (n / 1e6).toFixed(2) + 'M' : n > 9999 ? (n / 1000).toFixed(1) + 'K' : Math.floor(n))
  const rate = (id) =>
    [2, 5, 12, 25, 55, 110, 220, 440, 900, 1800, 3600, 7200, 14400, 28800][id] * cfg.income
  const income = () => state.data.team.reduce((a, id) => a + rate(id), 0)
  function ranch() {
    for (const o of display) scene.remove(o)
    display.length = 0
    state.data.team.forEach((id, i) => {
      const o = critter(id)
      o.position.set(i % 2 ? 6.28 : -6.28, 0.8, standZ(i))
      o.rotation.y = i % 2 ? -1.57 : 1.57
      display.push(o)
    })
  }
  function notify(msg) {
    $('#toast').textContent = msg
    state.toast = 2
  }
  function spend(amount) {
    if (!Number.isFinite(amount) || amount < 0 || state.data.cash < amount) return false
    state.data.cash -= amount
    if (amount)
      $('#money').animate(
        [
          { color: '#fff', transform: 'scale(1.16)' },
          { color: '#ffe348', transform: 'scale(1)' },
        ],
        { duration: 320 },
      )
    $('#money').textContent = money(state.data.cash)
    return true
  }
  async function save() {
    $('#money').textContent = money(state.data.cash)
    if (!state.ready || edit || !cloud) return
    dirty = true
    if (saving) return
    saving = true
    try {
      while (dirty) {
        dirty = false
        await lib.saveUserGameState(JSON.parse(JSON.stringify(state.data)))
      }
    } catch {
      notify('Save unavailable')
    } finally {
      saving = false
    }
  }
  if (!edit)
    lib
      .getUserGameState()
      .then((r) => {
        if (r?.success === false) throw Error('load')
        if (r?.state?.team)
          state.data = { ...state.data, ...r.state, level: Math.min(maxLevel, r.state.level || 0) }
        if (state.data.music === false) state.data.muted = true
        delete state.data.music
        state.sound = !state.data.muted
        $('#mute').classList.toggle('off', !state.sound)
        $('#mute').setAttribute('aria-pressed', String(!state.sound))
        state.data.slots = 8
        if (state.data.skin) wear(hero, state.data.skin)
        zoomTo(state.data.zoom || 15.5)
        state.zoom = state.data.zoom
        ranch()
        state.ready = true
      })
      .catch(() => {
        cloud = false
        state.ready = true
        notify('Playing without cloud data')
      })
  const maxLevel = (rises.at(-1) - 3) / 2
  const jumpHeight = () => 3 + state.data.level * 2
  function price() {
    const h = jumpHeight(),
      next = rises.findIndex((r) => r > h)
    if (next < 0) return 0
    const base = [0, 30, 480, 4200, 28000, 165000, 920000][next]
    const fraction = (h - rises[next - 1]) / (rises[next] - rises[next - 1])
    return next === 1 ? base : Math.round(base * (1 + 1.6 * fraction))
  }
  const rareChance = (special = false, level = state.data.fortune) => (special ? 54 : 27) + 3 * level
  return { spend, rareChance, money, rate, income, ranch, notify, save, jumpHeight, price }
}
