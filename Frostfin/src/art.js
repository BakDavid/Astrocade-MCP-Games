// Layered, hand-drawn sprites for the harbor
const { sin, cos, PI } = Math;
export function art(c) {
  const ink = '#142f4b',
    white = '#fffefa',
    gold = '#ffd457';
  c.lineJoin = c.lineCap = 'round';
  function fill(f, s, w = 2) {
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function box(x, y, w, h, r, f, s, d) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    fill(f, s, d);
  }
  function oval(x, y, w, h, f, s, d) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 7);
    fill(f, s, d);
  }
  function line(a, s, w = 2, f) {
    c.beginPath();
    c.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
    if (f) c.closePath();
    fill(f, s, w);
  }
  function at(x, y, k, fn, r = 0, flip = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(k * flip, k);
    fn();
    c.restore();
  }
  function text(t, x, y, size, color = white, stroke = 0, align = 'center') {
    c.font = '900 ' + size + 'px "Trebuchet MS",Arial,sans-serif';
    c.textAlign = align;
    c.textBaseline = 'middle';
    if (stroke) {
      c.lineWidth = stroke;
      c.strokeStyle = ink;
      c.strokeText(t, x, y);
    }
    c.fillStyle = color;
    c.fillText(t, x, y);
  }
  function shade(x, y, r) {
    oval(x + 3, y + 1, r, r * 0.39, '#152c5344');
  }
  function glow(x, y, r, color) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, '#ffb14200');
    oval(x, y, r, r, g);
  }
  function coin(x, y, k = 1) {
    at(x, y, k, () => {
      oval(0, 2, 11, 11, '#eb8622', '#843e23');
      oval(0, 0, 11, 11, gold, '#fff4ad');
      oval(0, 0, 7, 7, '#ffab17', '#d57911', 1);
      line([0, -4, 3, 0, 0, 4, -3, 0], null, 0, '#ffed93');
    });
  }
  function food(x, y, k, cooked, color) {
    at(
      x,
      y,
      k,
      () => {
        oval(0, 2, 12, 7, cooked ? '#943926' : '#335871', ink, 1.3);
        oval(0, -1, 12, 7, cooked ? '#ff9833' : color, cooked ? '#ffdd71' : white, 1.5);
        for (let i = -1; i <= 1; i++)
          line([i * 5 - 2, -4, i * 5 + 2, 2], cooked ? '#a4461b' : '#ffffff98', 1.8);
      },
      -0.13,
    );
  }
  function fish(x, y, k, t, id, color) {
    at(
      x,
      y,
      k,
      () => {
        let a = sin(t) * 4;
        if (id === 1) {
          for (let j of [-1, 1]) {
            for (let i = 0; i < 3; i++)
              line([j * 6, i * 3, j * 14, i * 4 - 2, j * 17, i * 4 + a], ink, 2);
            oval(14 * j, -6 + a, 5, 5, color, ink, 1.3);
          }
          oval(0, 0, 11, 8, color, ink, 1.5);
          for (let j of [-1, 1]) oval(j * 5, -6, 2, 3, ink);
          return;
        }
        line([-10, 0, -23, -9 + a, -21, 7 + a, -10, 2], ink, 1.4, color);
        line([-8, -5, -5, -12, 5, -5], ink, 1.4, color);
        oval(0, 0, 17, 8, color, ink, 1.4);
        oval(2, 3, 13, 4, '#ffefd4');
        line([-4, 0, -9, 5, 1, 2], ink, 1, color);
        for (let i = 0; i < 3; i++) oval(-8 + i * 5, -4, 1.4, 1, '#123c6880');
        oval(10, -2, 3, 3, white);
        oval(11, -2, 2, 2, ink);
        if (id === 3)
          for (let i = 0; i < 2; i++) line([14, 0, 23, -6 + i * 7, 30, -5 + i * 8], white, 1);
      },
      0.12 * sin(t * 0.4),
    );
  }
  return { ink, white, gold, box, oval, line, at, text, shade, glow, coin, food, fish };
}
