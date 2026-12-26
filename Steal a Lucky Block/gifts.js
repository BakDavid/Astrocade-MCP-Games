// A repeating 15-minute reward track. Elapsed time and unclaimed gifts persist.
export function createGifts({ state, $, save, beep, income, money, openChest }) {
  const marks = [60, 180, 360, 600, 900]
  function goal(n) {
    return Math.floor(n / 5) * 900 + marks[n % 5]
  }
  function clock(n) {
    const s = Math.ceil(Math.max(0, n))
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
  }
  function tickGifts(dt) {
    if (document.hidden) return
    const d = state.data,
      prev = d.played
    d.played += dt
    const target = goal(d.gifts),
      ready = d.played >= target
    if (prev < target && ready) {
      beep(680)
      save()
    }
    const t = ready ? 'Claim' : d.lucky ? '★ ' + d.lucky : clock(target - d.played)
    if ($('#gift small').textContent !== t) $('#gift small').textContent = t
    $('#gift').classList.toggle('pulse', ready)
  }
  function chest(i) {
    const tint = ['#ff8b38', '#28d7fc', '#ad67ff', '#ff4281', '#ffbc17'][i]
    return `<svg viewBox="0 0 100 90" aria-hidden="true" fill="${tint}" stroke="#191332" stroke-width="5" stroke-linejoin="round">
 <path fill="#fff77a" stroke="none" d="M12 1l4 11 11 4-11 4-4 11-4-11-8-4 8-4M83 0l3 8 8 3-8 3-3 8-3-8-8-3 8-3"/>
 <path d="M9 42Q9 17 26 17H74Q91 17 91 42V77H9Z"/>
 <path fill="#23085a" opacity=".28" stroke="none" d="M11 61H89V75H11Z"/>
 <path fill="#ffdb42" d="M16 19H29V78H16ZM71 19H84V78H71ZM6 39H94V51H6Z"/>
 <path fill="#fff076" d="M50 31L65 46 50 63 35 46Z"/>
 <path stroke="#fff" d="M37 26H61"/></svg>`
  }
  function giftMenu(panel) {
    const d = state.data,
      n = d.gifts,
      i = n % 5,
      base = Math.floor(n / 5) * 900
    const prizes = marks.map((m, j) =>
      Math.max([50, 150, 360, 720, 1500][j], income() * [12, 18, 24, 30, 45][j]),
    )
    const rare = (j) => j === 2 || j === 4
    panel(
      'Play rewards',
      '<div id="rewardTrack"><div class="meter"><div></div></div>' +
        marks
          .map(
            (m, j) =>
              `<div class="tier ${j < i ? 'taken' : j === i ? 'current' : ''}">${chest(j)}<b>${m / 60}m</b><div>${j < i ? 'Claimed' : '+' + money(prizes[j])}${j >= i && rare(j) ? '<small>★ Rare roll</small>' : ''}</div><span>${j < i ? '✓' : j === i ? '▶' : '•'}</span></div>`,
          )
          .join('') +
        '<button id="collect"></button></div>',
    )
    const b = $('#collect')
    function update() {
      const left = goal(n) - d.played
      b.disabled = left > 0
      b.textContent = left > 0 ? clock(left) : 'Claim  +' + money(prizes[i])
      $('.meter div').style.width = Math.min(100, (d.played - base) / 9) + '%'
    }
    update()
    b.onclick = () => {
      if (d.gifts !== n || d.played < goal(n)) return
      d.gifts++
      d.cash += prizes[i]
      if (rare(i)) d.lucky++
      save()
      $('#close').click()
      tickGifts(0)
      openChest(i, prizes[i], rare(i))
    }
    refresh = update
  }
  let refresh
  function tickMenu(dt) {
    if (!refresh || $('#screen').hidden || !$('#rewardTrack')) return
    tickGifts(dt)
    refresh()
  }
  return { tickGifts, giftMenu, tickMenu }
}
