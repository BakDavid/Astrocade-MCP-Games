// Input shell: keyboard (WASD / arrows + Space/Shift dash) and touch/mouse controls:
// a static joystick bottom-left and a dash button bottom-right (multi-touch).
// 536b756c48756e746572
export const JOY_RADIUS = 105;
export const DASH_RADIUS = 82;
// Joystick response: tiny dead zone, full speed after a short throw (fraction of JOY_RADIUS).
export const JOY_DEADZONE = 0.08;
export const JOY_FULL = 0.45;

/** Pure: knob offset (px) → movement vector, magnitude 0..1. Reaches full speed at JOY_FULL·radius. */
export function joystickVector(dx, dy, radius = JOY_RADIUS, dead = JOY_DEADZONE, full = JOY_FULL) {
  const d = Math.hypot(dx, dy) / radius;
  if (d <= dead) return { x: 0, y: 0 };
  const t = Math.min(1, (d - dead) / (full - dead));
  const mag = 0.35 + 0.65 * Math.sqrt(t); // starts moving briskly, ramps quickly to 1
  const n = Math.hypot(dx, dy);
  return { x: (dx / n) * mag, y: (dy / n) * mag };
}

/** Control layout in canvas CSS pixels for a w×h canvas. */
export function controlLayout(w, h) {
  return {
    joy: { x: 175, y: h - 215 },
    dash: { x: w - 150, y: h - 215 },
  };
}

export function createInput(canvas) {
  const keys = new Set();
  const joy = { active: false, id: null, bx: 0, by: 0, kx: 0, ky: 0 };
  const dashBtn = { id: null, pressed: false };
  let dashQueued = false;

  const onKey = (down) => (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'shift', 'j'].includes(k)) { if (down && !e.repeat) dashQueued = true; e.preventDefault(); return; }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      down ? keys.add(k) : keys.delete(k);
      e.preventDefault();
    }
  };
  const kd = onKey(true), ku = onKey(false);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  const blur = () => keys.clear();
  window.addEventListener('blur', blur);

  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.clientWidth, y: ((e.clientY - r.top) / r.height) * canvas.clientHeight };
  };
  const moveKnob = (p) => {
    let dx = p.x - joy.bx, dy = p.y - joy.by;
    const d = Math.hypot(dx, dy);
    if (d > JOY_RADIUS) { dx *= JOY_RADIUS / d; dy *= JOY_RADIUS / d; }
    joy.kx = joy.bx + dx; joy.ky = joy.by + dy;
  };
  const down = (e) => {
    const p = pos(e);
    const L = controlLayout(canvas.clientWidth, canvas.clientHeight);
    e.preventDefault();
    // dash button (generous hit area)
    if (Math.hypot(p.x - L.dash.x, p.y - L.dash.y) <= DASH_RADIUS + 40) {
      dashBtn.id = e.pointerId; dashBtn.pressed = true; dashQueued = true;
      canvas.setPointerCapture?.(e.pointerId);
      return;
    }
    // anywhere else on the left/centre drives the joystick, whose base stays put
    if (!joy.active && p.x < canvas.clientWidth * 0.62) {
      Object.assign(joy, { active: true, id: e.pointerId, bx: L.joy.x, by: L.joy.y });
      moveKnob(p);
      canvas.setPointerCapture?.(e.pointerId);
    }
  };
  const move = (e) => { if (joy.active && e.pointerId === joy.id) { moveKnob(pos(e)); e.preventDefault(); } };
  const up = (e) => {
    if (e.pointerId === joy.id) { joy.active = false; joy.id = null; }
    if (e.pointerId === dashBtn.id) { dashBtn.id = null; dashBtn.pressed = false; }
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  return {
    joy, dashBtn,
    read() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (joy.active) {
        const v = joystickVector(joy.kx - joy.bx, joy.ky - joy.by);
        x += v.x; y += v.y;
      }
      const dash = dashQueued; dashQueued = false;
      return { x, y, dash };
    },
    destroy() {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    },
  };
}
