// Minimal title screen: a moonseal emblem instead of the playable character.
export function playButtonRect(w, h) {
  const bw = Math.min(360, w - 56), bh = Math.min(112, Math.max(88, h * 0.105));
  return { x: (w - bw) / 2, y: h * 0.735 - bh / 2, w: bw, h: bh };
}

export function drawLoadingScreen(ctx, w, h, { ready = false, progress = 0, time = 0 } = {}) {
  const cx = w / 2;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#211b36'); bg.addColorStop(0.55, '#35254d'); bg.addColorStop(1, '#17162d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(cx, h * 0.47, 12, cx, h * 0.47, Math.max(w, h) * 0.48);
  glow.addColorStop(0, 'rgba(248,177,63,0.15)'); glow.addColorStop(1, 'rgba(248,177,63,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 26; i++) {
    const x = (i * 137.5 + w * 0.11) % w, y = (i * 211 + h * 0.07) % h;
    ctx.fillStyle = i % 3 ? '#b8c7f0' : '#ffd36b';
    ctx.beginPath(); ctx.arc(x, y, i % 4 === 0 ? 2.3 : 1.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  const titleY = h * 0.205;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `1000 ${Math.min(74, w * 0.112)}px system-ui, sans-serif`;
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(5, w * 0.012); ctx.strokeStyle = '#17152b';
  ctx.strokeText('YOKAI', cx, titleY + 8); ctx.fillStyle = '#fff4d5'; ctx.fillText('YOKAI', cx, titleY + 8);
  ctx.font = `1000 ${Math.min(63, w * 0.096)}px system-ui, sans-serif`;
  ctx.strokeText('BLADE', cx, titleY + Math.min(76, h * 0.09));
  ctx.fillStyle = '#ffc342'; ctx.fillText('BLADE', cx, titleY + Math.min(76, h * 0.09));

  // Gold sword ring circles a simple torii-and-moon crest—no hero portrait on the loading screen.
  const cy = h * 0.47, r = Math.min(w * 0.235, h * 0.145, 110);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(time * 0.18);
  ctx.strokeStyle = 'rgba(255,208,98,0.32)'; ctx.lineWidth = Math.max(2, r * 0.045);
  ctx.beginPath(); ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 0.2, bx = Math.cos(a) * r, by = Math.sin(a) * r;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(a + Math.PI * 0.5);
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, r * 0.055);
    ctx.strokeStyle = '#241a30'; ctx.fillStyle = '#ffc63e';
    ctx.beginPath(); ctx.moveTo(-r * 0.105, r * 0.11); ctx.quadraticCurveTo(-r * 0.22, -r * 0.20, 0, -r * 0.40);
    ctx.quadraticCurveTo(r * 0.12, -r * 0.19, r * 0.105, r * 0.11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  ctx.save(); ctx.translate(cx, cy);
  const sealR = r * 0.52;
  ctx.fillStyle = '#f7e3b8'; ctx.strokeStyle = '#21172f'; ctx.lineWidth = Math.max(5, r * 0.09);
  ctx.beginPath(); ctx.arc(0, 0, sealR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(80,57,83,0.55)'; ctx.lineWidth = Math.max(3, r * 0.035);
  ctx.beginPath(); ctx.arc(0, 0, sealR * 0.77, 0, Math.PI * 2); ctx.stroke();
  // Stylized torii silhouette inside the seal.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#cf4855'; ctx.lineWidth = Math.max(7, r * 0.13);
  ctx.beginPath(); ctx.moveTo(-sealR * 0.5, -sealR * 0.2); ctx.lineTo(sealR * 0.5, -sealR * 0.2);
  ctx.moveTo(-sealR * 0.64, -sealR * 0.4); ctx.quadraticCurveTo(0, -sealR * 0.58, sealR * 0.64, -sealR * 0.4);
  ctx.moveTo(-sealR * 0.35, -sealR * 0.18); ctx.lineTo(-sealR * 0.35, sealR * 0.45);
  ctx.moveTo(sealR * 0.35, -sealR * 0.18); ctx.lineTo(sealR * 0.35, sealR * 0.45);
  ctx.moveTo(-sealR * 0.47, sealR * 0.45); ctx.lineTo(sealR * 0.47, sealR * 0.45); ctx.stroke();
  ctx.restore();

  if (ready) {
    const b = playButtonRect(w, h), pulse = 1 + Math.sin(time * 3.5) * 0.018;
    ctx.save(); ctx.translate(cx, b.y + b.h / 2); ctx.scale(pulse, pulse); ctx.translate(-cx, -(b.y + b.h / 2));
    ctx.shadowColor = 'rgba(255,191,55,0.48)'; ctx.shadowBlur = 26;
    ctx.fillStyle = '#ffc342'; ctx.strokeStyle = '#17152b'; ctx.lineWidth = 6;
    roundRect(ctx, b.x, b.y, b.w, b.h, 30); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `1000 ${Math.min(43, b.h * 0.45)}px system-ui, sans-serif`;
    ctx.fillStyle = '#211a32'; ctx.fillText('PLAY', cx, b.y + b.h * 0.49);
    ctx.restore();
  } else {
    const pct = Math.max(0, Math.min(1, progress)), bw = Math.min(430, w - 88), bh = 22;
    const x = cx - bw / 2, y = h * 0.735 - bh / 2;
    ctx.fillStyle = '#17152b'; ctx.strokeStyle = '#0d1126'; ctx.lineWidth = 4;
    roundRect(ctx, x, y, bw, bh, 12); ctx.fill(); ctx.stroke();
    if (pct > 0) { ctx.fillStyle = '#ffc342'; roundRect(ctx, x + 3, y + 3, Math.max(4, (bw - 6) * pct), bh - 6, 9); ctx.fill(); }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr); ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
}
