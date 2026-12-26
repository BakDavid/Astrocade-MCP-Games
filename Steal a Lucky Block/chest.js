// A single portrait canvas, only allocated while a gift is being revealed.
export function createChest({ state, root, voice, money, inputReset }) {
  let c, layer, time, grade, amount, rare, beat
  const pi = Math.PI,
    tau = 2 * pi,
    ink = '#1a1038',
    gold = '#ffd83c',
    light = '#fff9ab'
  const palettes = [
    ['#ffb53b', '#d94212'],
    ['#52faff', '#0074cc'],
    ['#e78aff', '#6220ca'],
    ['#ff8aaa', '#cc094b'],
    ['#ffe667', '#fa6609'],
  ]
  const sat = (x) => Math.min(1, Math.max(0, x)),
    ease = (x) => 1 - (1 - sat(x)) ** 3
  function paint(fill, line = 0, edge = ink) {
    c.fillStyle = fill
    c.fill()
    if (line) {
      c.lineWidth = line
      c.strokeStyle = edge
      c.stroke()
    }
  }
  function rect(x, y, w, h, r, color, line = 0) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    paint(color, line)
  }
  function oval(x, y, w, h, color, line = 0) {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, tau)
    paint(color, line)
  }
  function poly(coords, color, line = 0) {
    c.beginPath()
    for (let j = 0; j < coords.length; j += 2) c.lineTo(coords[j], coords[j + 1])
    c.closePath()
    paint(color, line)
  }
  function grad(a, b, ...colors) {
    const g = c.createLinearGradient(0, a, 0, b)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color + '00')
    oval(x, y, r, r, g)
  }
  function star(x, y, r, n, col, line = 0) {
    const pts = []
    for (let i = 0; i < 2 * n; i++) {
      const a = (i * pi) / n,
        d = i % 2 ? r * (n === 4 ? 0.27 : 0.52) : r
      pts.push(x + Math.sin(a) * d, y - Math.cos(a) * d)
    }
    poly(pts, col, line)
  }
  function label(str, y, size, col) {
    c.font = '1000 ' + size + 'px Arial, sans-serif'
    c.textAlign = 'center'
    c.lineWidth = size * 0.165
    c.strokeStyle = ink
    c.strokeText(str, 0, y + 5, 635)
    c.strokeText(str, 0, y, 635)
    c.fillStyle = col
    c.fillText(str, 0, y, 635)
  }
  function coin(x, y, r, spin) {
    c.save()
    c.translate(x, y)
    c.rotate(0.35 * Math.sin(spin))
    c.scale(r * (0.23 + 0.77 * Math.abs(Math.cos(spin))), r)
    oval(0, 0, 1, 1, '#ffb814', 0.13)
    oval(0, -0.08, 0.93, 0.87, light)
    oval(0, -0.05, 0.74, 0.72, '#e87904')
    oval(0, 0.04, 0.68, 0.61, gold)
    star(0, 0, 0.54, 5, '#fff7a1')
    c.restore()
  }
  function chest(t, open, kick) {
    const [hi, lo] = palettes[grade],
      pop = ease(t / 0.48)
    const y =
      715 -
      880 * (1 - pop) -
      kick * 87 +
      open * 80 -
      52 * Math.abs(Math.sin(sat((t - 0.48) / 0.35) * pi))
    const squash = 0.17 * Math.sin(pi * sat((t - 0.46) / 0.18)) + 0.09 * kick
    oval(0, 918, 195 * pop, 35, '#13053688')
    c.save()
    c.translate(0, y)
    c.rotate((pop - 1) * 0.52 + kick * 0.13 * Math.sin(t * 23))
    c.scale(1 + squash + open * 0.06, 1 - squash)
    const trim = grad(-160, 160, light, gold, '#ff9609', light, '#f98b08')
    const wood = grad(-140, 160, hi, lo, hi, lo)
    // Barrel lid with an inner lining revealed as the hinge opens.
    c.save()
    c.translate(0, -open * 74 - kick * 12)
    rect(-202, -153, 404, 174, 66, wood, 12)
    for (const x of [-157, 108]) {
      rect(x, -152, 49, 164, 14, trim, 8)
      rect(x + 7, -137, 9, 65, 4, light)
    }
    rect(-89, -134, 178, 15, 7, '#ffffff8c')
    if (open > 0) {
      c.save()
      c.translate(0, 8)
      c.scale(1, open)
      rect(-188, -148, 376, 160, 40, trim, 8)
      rect(-166, -126, 332, 125, 28, grad(-126, 0, ink, lo, hi, light), 8)
      for (let i = -2; i <= 2; i++) star(i * 53, -77, i === 0 ? 32 : 14, 4, light)
      c.restore()
    }
    rect(-213, -32, 426, 44, 12, trim, 9)
    rect(-198, -25, 396, 8, 4, light)
    c.restore()
    rect(-200, 17, 400, 156, 22, wood, 12)
    rect(-182, 100, 364, 11, 5, '#3f073c55')
    rect(-192, 138, 384, 22, 6, '#41093155')
    for (const x of [-158, 108]) {
      rect(x, 16, 50, 154, 8, trim, 8)
      rect(x + 6, 30, 9, 106, 4, light)
      for (const y of [55, 123]) oval(x + 26, y, 8, 8, '#fff395', 4)
    }
    rect(-208, 9, 416, 30, 7, trim, 8)
    if (open > 0) {
      oval(0, 7 - open * 27, 198, 41 * open, '#ffba00', 7)
      oval(0, 8 - open * 27, 188, 33 * open, '#fffdda')
      for (let j = 0; j < 9; j++)
        coin(-152 + 38 * j, 6 - open * (23 + 22 * Math.sin(j * 4)), 29 * open, j * 0.34)
    }
    const power = sat(t / 2)
    if (t > 0.65) {
      c.save()
      c.globalAlpha = sat(power * 0.7 + kick * 0.3) * (1 - 0.8 * open)
      glow(0, -6, 205 + open * 160, '#ffed50')
      rect(-196, -2, 392, 9, 5, '#fffec7')
      c.restore()
    }
    // Faceted central clasp.
    c.save()
    c.translate(0, 27 + open * 42)
    c.rotate(open * pi * 0.06)
    poly([0, -80, 80, 0, 0, 82, -80, 0], trim, 10)
    poly([0, -55, 54, 0, 0, 56, -54, 0], open ? light : hi, 7)
    poly([-48, 0, 0, 49, 48, 0, 0, 13], open ? gold : lo)
    if (open > 0.5) star(0, 0, 33, 5, '#ff9b0a')
    else {
      oval(0, -8, 15, 15, ink)
      poly([-6, -5, 6, -5, 13, 22, -13, 22], ink)
    }
    star(-35, -40, 13 + kick * 22, 4, 'white')
    c.restore()
    c.restore()
  }
  function draw() {
    const t = time,
      u = t - 2.16,
      open = ease(u / 0.39)
    const beats = [0.48, 0.9, 1.42, 1.84, 2.16, 2.52, 2.84]
    while (beat < beats.length && t >= beats[beat]) {
      const i = beat++
      if (i === 0) voice(164, 39, 0.32, 0.22, 'triangle')
      else if (i < 4) {
        voice(160 + i * 62, 65, 0.19, 0.15, 'triangle')
        voice(620 + i * 150, 1450, 0.23, 0.043)
      } else if (i === 4) {
        voice(94, 32, 0.6, 0.23, 'triangle')
        voice(290, 1640, 0.5, 0.1)
        voice(780, 2240, 0.4, 0.045, 'triangle')
      } else if (i === 5 || rare) {
        voice(1000 + i * 40, 1050 + i * 40, 0.55, 0.06)
        voice(1850, 1900, 0.37, 0.025, 'triangle', 0.08)
      }
    }
    const kick = Math.max(...beats.slice(1, 4).map((b) => Math.sin(pi * sat((t - b) / 0.3))))
    c.save()
    c.translate(360, 0)
    rect(-360, 0, 720, 1280, 0, grad(0, 1280, '#100d38', rare ? '#8123cf' : '#164cc5', '#140e41'))
    glow(0, 643, 535, rare ? '#ff8af5' : '#3be5ff')
    c.save()
    c.translate(0, 636)
    c.rotate(t * 0.14)
    for (let i = 0; i < 16; i++) {
      c.rotate(tau / 16)
      poly([0, 0, -94, -930, 94, -930], open ? '#fff5b92b' : '#ffffff15')
    }
    c.restore()
    for (let j = 0; j < 40; j++) {
      const x = ((j * 173) % 730) - 365,
        y = 1200 - ((j * 317 + t * 48) % 1150)
      star(x, y, 3 + 9 * (0.5 + 0.5 * Math.sin(t * 4 + j)), 4, '#fffdddac')
    }
    if (u > 0) {
      glow(0, 695, 540, '#ffe85e')
      c.save()
      c.translate(0, 735)
      c.scale(open, open)
      poly([-173, 0, -340, -580, 335, -580, 173, 0], grad(-580, 0, '#ffffcb00', '#ffed7580', '#ffffda'))
      c.restore()
    }
    chest(t, open, kick)
    if (u > 0) {
      const fly = ease((u - (rare ? 2.36 : 1.9)) / 0.56)
      for (let j = 0; j < 22 + grade * 4; j++) {
        const v = u - (j % 6) * 0.055
        if (v <= 0) continue
        const x = (j % 2 ? 1 : -1) * (104 + ((j * 91) % 370)) * v,
          y = 734 - (740 + ((j * 157) % 550)) * v + 738 * v * v
        if (y > 1330) continue
        if (j % 3) coin(x, y, 19 + (j % 18), v * 7 + j)
        else star(x, y, 30, 4, light)
      }
      for (let j = 0; j < 14; j++) {
        const v = sat((u - 0.17 - j * 0.03) / 0.74)
        if (v > 0 && v < 1)
          star(
            Math.sin(j * 2.4) * 335 * v,
            670 + Math.cos(j * 2.4) * 329 * v,
            32 * Math.sin(pi * v),
            4,
            'white',
          )
      }
      c.save()
      c.translate(-235 * fly, 405 - (rare ? 58 : 0) * (1 - fly) - 345 * fly + 135 * (1 - ease(u / 0.55)))
      const scale = (ease(u / 0.45) + 0.17 * Math.sin(pi * sat((u - 0.2) / 0.42))) * (1 - 0.85 * fly)
      c.scale(scale, scale)
      coin(0, -118, 73 + 4 * Math.sin(u * 5), 0)
      star(48, -165, 23 + 7 * Math.sin(t * 7), 4, 'white')
      label('+' + money(amount), 54, 114, grad(-45, 50, '#fffdea', '#ffeb38', '#ffb020'))
      if (rare && u > 0.6) {
        const p = ease((u - 0.6) / 0.33)
        c.save()
        c.translate(0, 145)
        c.scale(p, p)
        c.rotate(-0.05)
        rect(-177, -46, 354, 92, 26, grad(-46, 46, '#ff92fe', '#8e23f5'), 9)
        star(-138, 0, 28, 5, gold, 5)
        c.translate(16, 0)
        label('Rare roll', 17, 47, 'white')
        c.restore()
      }
      c.restore()
      if (u < 0.27) {
        c.globalAlpha = 0.85 * (1 - u / 0.27)
        rect(-360, 0, 720, 1280, 0, '#ffffdc')
      }
      layer.style.opacity = String(1 - sat((fly - 0.68) / 0.32))
    }
    c.restore()
  }
  function finishChest() {
    if (!state.chest || time < 3.12) return
    state.chest = false
    layer.remove()
    for (const el of root.querySelectorAll('[data-chest-locked]')) {
      el.inert = false
      delete el.dataset.chestLocked
    }
    layer = c = null
    state.paused = false
    state.lastActivity = performance.now()
    inputReset()
  }
  function openChest(i, prize, bonus) {
    grade = i
    amount = prize
    rare = bonus
    beat = time = 0
    layer = document.createElement('canvas')
    layer.width = 720
    layer.height = 1280
    layer.id = 'giftReveal'
    layer.style.zIndex = 15
    layer.setAttribute('aria-label', '+' + money(amount) + (rare ? ' and a rare roll' : ''))
    layer.onclick = finishChest
    for (const el of root.children)
      if (!el.inert) {
        el.inert = true
        el.dataset.chestLocked = ''
      }
    root.append(layer)
    c = layer.getContext('2d')
    c.lineJoin = 'round'
    state.chest = state.paused = true
    inputReset()
    draw()
  }
  function tickChest(dt) {
    if (document.hidden) return
    time += dt
    if (time >= (rare ? 5.08 : 4.62)) finishChest()
    else draw()
  }
  return { openChest, tickChest, finishChest }
}
