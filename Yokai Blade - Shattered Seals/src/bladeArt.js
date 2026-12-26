// Procedural cartoon scimitar blades, baked once per colour into small canvases.
// Local coords: hilt at x<0, blade base at x=0, tip at x=L hooking toward -y.

export const BLADE_PALETTES = {
  player: ['#ffc83d', '#c77a12', '#fff3b0'],
  slime: ['#ff5a5f', '#a3202a', '#ffc9c9'],
  bat: ['#b07cff', '#5b2db3', '#eadcff'],
  brute: ['#7bd34f', '#2f7d1f', '#dcffc4'],
  rival_bandit: ['#ff8a2b', '#b34d0a', '#ffe0bf'],
  rival_samurai: ['#e0283f', '#6e0a18', '#ffc2cb'],
  rival_kunoichi: ['#ff6fb5', '#b02a6e', '#ffd6ec'],
  rival_robot: ['#3fd9ff', '#0f7fa3', '#d4f6ff'],
  boss: ['#d94dff', '#5e0f7a', '#f6d1ff'],
  frost: ['#7fd8ff', '#1f5f9e', '#ffffff'],
  sand: ['#e0b04a', '#7a5216', '#fff2c4'],
  ember: ['#ff7a1a', '#7a1a00', '#ffe08a'],
  boss_frost: ['#a8f2ff', '#2a4fa8', '#ffffff'],
  boss_sand: ['#ffd23f', '#6b4a00', '#fff7d1'],
  boss_magma: ['#ff3b1f', '#4a0800', '#ffd27a'],
  // rarity palettes (shared by everyone who carries such a blade)
  tier1: ['#38b6ff', '#0b4f9e', '#d6f1ff'],
  tier2: ['#a65bff', '#4b1696', '#efdcff'],
  tier3: ['#ff4a2e', '#8a1205', '#fff1a8'],
  tier4: ['#ff5ce1', '#3a1aa8', '#7ffff0'],
};
const OUTLINE = '#1d1a2b';

function bladePath(g, L) {
  const w = L * 0.34;
  g.beginPath();
  g.moveTo(0, w * 0.5);
  g.bezierCurveTo(L * 0.35, w * 1.25, L * 0.85, w * 0.7, L, -L * 0.3);
  g.bezierCurveTo(L * 0.7, w * 0.05, L * 0.35, -w * 0.05, 0, -w * 0.5);
  g.closePath();
}

export function drawBlade(g, L, [col, dark, light], silhouette = null) {
  const w = L * 0.34;
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (silhouette) {
    g.strokeStyle = g.fillStyle = silhouette;
    g.lineWidth = L * 0.16; g.beginPath(); g.moveTo(-L * 0.2, 0); g.lineTo(0, 0); g.stroke();
    g.lineWidth = L * 0.15; g.beginPath(); g.moveTo(-L * 0.02, -w * 0.75); g.lineTo(-L * 0.02, w * 0.75); g.stroke();
    bladePath(g, L); g.lineWidth = L * 0.09; g.stroke(); g.fill();
    return;
  }
  // hilt stub + guard
  g.lineWidth = L * 0.16; g.strokeStyle = OUTLINE;
  g.beginPath(); g.moveTo(-L * 0.2, 0); g.lineTo(0, 0); g.stroke();
  g.lineWidth = L * 0.08; g.strokeStyle = '#6b4a2b';
  g.beginPath(); g.moveTo(-L * 0.18, 0); g.lineTo(-L * 0.02, 0); g.stroke();
  g.lineWidth = L * 0.15; g.strokeStyle = OUTLINE;
  g.beginPath(); g.moveTo(-L * 0.02, -w * 0.75); g.lineTo(-L * 0.02, w * 0.75); g.stroke();
  g.lineWidth = L * 0.07; g.strokeStyle = dark;
  g.beginPath(); g.moveTo(-L * 0.02, -w * 0.72); g.lineTo(-L * 0.02, w * 0.72); g.stroke();
  // blade
  bladePath(g, L);
  g.lineWidth = L * 0.09; g.strokeStyle = OUTLINE; g.stroke();
  const gr = g.createLinearGradient(0, w, L * 0.3, -w * 0.6);
  gr.addColorStop(0, dark); gr.addColorStop(0.5, col); gr.addColorStop(1, light);
  g.fillStyle = gr; bladePath(g, L); g.fill();
  g.beginPath();
  g.moveTo(L * 0.14, -w * 0.22);
  g.bezierCurveTo(L * 0.4, -w * 0.1, L * 0.7, w * 0.05, L * 0.9, -L * 0.2);
  g.lineWidth = L * 0.06; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.stroke();
  g.beginPath();
  g.moveTo(L * 0.12, w * 0.62);
  g.bezierCurveTo(L * 0.4, w * 0.95, L * 0.7, w * 0.55, L * 0.82, w * 0.12);
  g.lineWidth = L * 0.05; g.strokeStyle = 'rgba(0,0,0,0.18)'; g.stroke();
}

export const TIER_COLORS = ['#ffc83d', '#38b6ff', '#a65bff', '#ff4a2e', '#ff5ce1'];
export const TIER_NAMES = ['', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'];

export const BAKE_L = 128; // bake resolution: blade length in canvas pixels

/** Returns { canvas, ox, oy } — origin (blade base) offset inside the canvas, in baked px. */
export function bakeBlade(palette, silhouette = null) {
  const L = BAKE_L, pad = L * 0.1;
  const x0 = -L * 0.28 - pad, x1 = L + pad, y0 = -L * 0.4 - pad, y1 = L * 0.42 + pad;
  const c = document.createElement('canvas');
  c.width = Math.ceil(x1 - x0); c.height = Math.ceil(y1 - y0);
  const g = c.getContext('2d');
  g.translate(-x0, -y0);
  drawBlade(g, L, palette, silhouette);
  return { canvas: c, ox: -x0, oy: -y0 };
}

/**
 * Draws a baked blade so the blade's mid-length sits at (x,y), pointing along angle a.
 * len = on-screen blade length; mirror flips the hook side.
 */
export function drawBakedBlade(ctx, baked, x, y, a, len, mirror = 1) {
  const s = len / BAKE_L;
  ctx.save();
  ctx.translate(x - Math.cos(a) * len * 0.5, y - Math.sin(a) * len * 0.5);
  ctx.rotate(a);
  ctx.scale(s, s * mirror);
  ctx.drawImage(baked.canvas, -baked.ox, -baked.oy);
  ctx.restore();
}
