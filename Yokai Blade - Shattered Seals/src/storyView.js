// Wordless regional reveals and seal visuals. The run starts immediately; no intro card/cutscene.
import { chapterForArea, isMoonSealRestored, sealProgress, SEAL_COUNT } from './story.js';

export function drawChapterVision(ctx, area, bossesDefeated, w, h, t = 0) {
  const chapter = chapterForArea(area), cx = w / 2, cy = h * 0.39;
  const restored = isMoonSealRestored(bossesDefeated), progress = sealProgress(bossesDefeated);
  const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 250);
  halo.addColorStop(0, hexRgb(chapter.color, 0.26)); halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo; ctx.fillRect(cx - 260, cy - 260, 520, 520);
  if (restored) drawWholeMoon(ctx, cx, cy, 140, t);
  else drawRegionSigil(ctx, chapter.sigil, cx, cy, 138, chapter.color, t);
  drawSealProgress(ctx, cx, h * 0.71, progress, 4);
}

/** A spectral preview foreshadows the same warlord's awakened phase. */
export function drawAwakeningEcho(ctx, art, imgId, w, h, t = 0) {
  const img = art?.imgs?.[imgId], cx = w / 2, cy = h * 0.43;
  const pulse = 0.5 + Math.sin(t * 5) * 0.12;
  const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 270);
  glow.addColorStop(0, `rgba(255,72,174,${0.28 + pulse * 0.18})`);
  glow.addColorStop(1, 'rgba(35,10,55,0)');
  ctx.fillStyle = glow; ctx.fillRect(cx - 280, cy - 280, 560, 560);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255,190,82,${0.55 + pulse * 0.25})`; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, 115 + pulse * 14, t * 0.6, Math.PI * 2 + t * 0.6); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,65,163,0.5)'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(cx, cy, 160, -t * 0.8, Math.PI * 1.35 - t * 0.8); ctx.stroke();
  ctx.restore();
  if (img) {
    const size = Math.min(w * 0.48, 330), height = size * img.height / img.width;
    ctx.save(); ctx.globalAlpha = 0.72 + pulse * 0.22; ctx.shadowColor = '#ff5ba8'; ctx.shadowBlur = 35;
    ctx.drawImage(img, cx - size / 2, cy - height / 2, size, height); ctx.restore();
  }
  for (let i = 0; i < 8; i++) {
    const a = t * 0.9 + i * Math.PI / 4, r = 200 + Math.sin(t * 3 + i) * 18;
    ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a);
    ctx.fillStyle = i % 2 ? '#ff61b3' : '#ffd15f'; ctx.strokeStyle = '#21172f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8, 0); ctx.lineTo(0, 12); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}

export function drawSealProgress(ctx, cx, y, count, scale = 1) {
  const spacing = 48 * scale, r = 13 * scale;
  for (let i = 0; i < SEAL_COUNT; i++) {
    const x = cx + (i - (SEAL_COUNT - 1) / 2) * spacing;
    ctx.save();
    ctx.lineWidth = 4 * scale; ctx.strokeStyle = 'rgba(29,24,44,0.88)';
    ctx.fillStyle = i < count ? '#ffd05b' : 'rgba(255,247,224,0.24)';
    ctx.beginPath(); ctx.arc(x, y, r + 2 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = i < count ? '#fff0b0' : 'rgba(255,255,255,0.62)'; ctx.lineWidth = 2.2 * scale;
    ctx.beginPath(); ctx.arc(x, y, r - 3 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

export function drawRegionSigil(ctx, sigil, x, y, r, color, time = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 0.6) * 0.025);
  ctx.shadowColor = color; ctx.shadowBlur = 25; ctx.strokeStyle = '#20172f';
  ctx.lineWidth = r * 0.13; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.fillStyle = color;
  if (sigil === 'sakura') {
    for (let i = 0; i < 5; i++) {
      ctx.save(); ctx.rotate(i * Math.PI * 0.4);
      ctx.beginPath(); ctx.ellipse(0, -r * 0.39, r * 0.2, r * 0.34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = '#ffd76f'; ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (sigil === 'snow') {
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, -r * 0.72); ctx.lineTo(0, r * 0.72); ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(0, -r * 0.48); ctx.lineTo(side * r * 0.22, -r * 0.26); ctx.moveTo(0, -r * 0.48); ctx.lineTo(-side * r * 0.22, -r * 0.26); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2); ctx.fill();
  } else if (sigil === 'jade') {
    ctx.beginPath(); ctx.arc(0, 0, r * 0.48, -0.5, Math.PI * 1.65); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = r * 0.21;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.48, -0.5, Math.PI * 1.65); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(r * 0.36, -r * 0.34, r * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.28, -r * 0.45); ctx.lineTo(r * 0.14, -r * 0.68); ctx.lineTo(r * 0.45, -r * 0.56); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(0, r * 0.72); ctx.bezierCurveTo(-r * 0.72, r * 0.16, -r * 0.28, -r * 0.05, -r * 0.1, -r * 0.45);
    ctx.bezierCurveTo(r * 0.46, -r * 0.18, r * 0.66, r * 0.3, 0, r * 0.72); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe596'; ctx.beginPath(); ctx.moveTo(0, r * 0.46); ctx.bezierCurveTo(-r * 0.25, r * 0.1, r * 0.12, -r * 0.04, r * 0.1, -r * 0.26);
    ctx.bezierCurveTo(r * 0.48, r * 0.02, r * 0.3, r * 0.3, 0, r * 0.46); ctx.fill();
  }
  ctx.restore();
}

function drawWholeMoon(ctx, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.shadowColor = '#ffe99b'; ctx.shadowBlur = 38;
  ctx.fillStyle = '#fff0bd'; ctx.strokeStyle = '#282039'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(178,140,94,0.18)';
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * 0.08; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.53, Math.sin(a) * r * 0.53, r * 0.11, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function hexRgb(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
}
