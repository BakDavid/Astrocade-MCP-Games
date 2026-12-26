// Wordless boss finisher and visual-only regional reveal. The world is frozen during the cue.
import { drawSprite } from './render.js';
import { drawChapterVision, drawAwakeningEcho } from './storyView.js';

export const SLASHES = [0.45, 0.72, 0.99, 1.26, 1.62];
export const EXPLODE_AT = 2.3;
export const ADVANCE_AT = 3.1;
export const END_AT = 6.8;

export function createCutscene(x, y, area, img = 'boss_oni_shogun', seals = 0, final = true, awakened = false) {
  return { t: 0, x, y, area, img, seals, final, awakened, fired: new Set() };
}

/** Advance the timeline; returns the list of cue names crossed this frame. */
export function updateCutscene(cs, dt) {
  const before = cs.t;
  cs.t += dt;
  const cues = [];
  SLASHES.forEach((at, i) => { if (before < at && cs.t >= at) cues.push('slash' + i); });
  if (before < EXPLODE_AT && cs.t >= EXPLODE_AT) cues.push('explode');
  if (before < ADVANCE_AT && cs.t >= ADVANCE_AT) cues.push('advance');
  if (before < END_AT && cs.t >= END_AT) cues.push('end');
  return cues;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function drawCutscene(ctx, art, cs, cam, w, h) {
  const t = cs.t;
  const sx = w / 2 + (cs.x - cam.x), sy = h / 2 + (cs.y - cam.y);
  if (t < ADVANCE_AT) {
    ctx.fillStyle = `rgba(10,5,25,${0.45 * clamp01(t / 0.3)})`;
    ctx.fillRect(0, 0, w, h);
    if (t < EXPLODE_AT && art.imgs[cs.img]) {
      const hits = SLASHES.filter((a) => t >= a).length;
      const shake = hits * 2.5 + (t > 1.9 ? 8 : 0);
      const flash = SLASHES.some((a) => t >= a && t < a + 0.08);
      const img = flash ? art.flash[cs.img] : art.imgs[cs.img];
      drawSprite(ctx, img, sx + (Math.random() - 0.5) * shake, sy + (Math.random() - 0.5) * shake, 200 + hits * 4);
      if (t > 1.9) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp01((t - 1.9) / 0.4);
        ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + 0.3;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * 90, sy + Math.sin(a) * 90); ctx.stroke();
        }
        ctx.restore();
      }
    }
    SLASHES.forEach((at, i) => {
      const age = t - at;
      if (age < 0 || age > 0.42) return;
      const big = i === SLASHES.length - 1;
      const ang = [-0.6, 0.7, -1.4, 2.4, 0.1][i];
      const L = big ? 720 : 520, k = age / 0.42;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const grow = clamp01(age / 0.1);
      const x0 = sx - ux * L / 2, y0 = sy - uy * L / 2;
      const x1 = x0 + ux * L * grow, y1 = y0 + uy * L * grow;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = 'rgba(255,200,80,0.7)'; ctx.lineWidth = (big ? 60 : 38) * (1 - k * 0.5);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = (big ? 18 : 10) * (1 - k * 0.6);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
      if (art.imgs.hero_warden) {
        ctx.globalAlpha = 1 - k * 0.7;
        drawSprite(ctx, art.imgs.hero_warden, x1 + ux * 40, y1 + uy * 40, 96);
        ctx.globalAlpha = 1;
      }
    });
    if (t >= EXPLODE_AT) {
      const k = clamp01((t - EXPLODE_AT) / 0.6);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,240,200,${0.9 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 60 + k * 700, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1 - k; drawMoonShard(ctx, sx, sy, 28 + k * 28, t * 1.4);
      ctx.restore();
    }
    if (t > 2.5) { ctx.fillStyle = `rgba(255,255,255,${clamp01((t - 2.5) / (ADVANCE_AT - 2.5))})`; ctx.fillRect(0, 0, w, h); }
    const bar = 120 * clamp01(t / 0.35);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, bar); ctx.fillRect(0, h - bar, w, bar);
  } else {
    const k = (t - ADVANCE_AT) / (END_AT - ADVANCE_AT);
    ctx.fillStyle = `rgba(255,255,255,${clamp01(1 - k * 1.6)})`; ctx.fillRect(0, 0, w, h);
    const a = clamp01(k * 3.3) * clamp01((1 - k) * 2.4);
    ctx.globalAlpha = a;
    if (cs.final) drawChapterVision(ctx, cs.area, cs.seals, w, h, t);
    else drawAwakeningEcho(ctx, art, cs.img, w, h, t);
    ctx.globalAlpha = 1;
  }
}

function drawMoonShard(ctx, x, y, r, angle) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = '#ffe48f'; ctx.strokeStyle = '#fffbe3'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.55, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.55, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
