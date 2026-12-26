// Canvas renderer — sprites from the asset map, with shape fallbacks if an image is missing.
import { formatTime, decorChunk, DECOR_CHUNK, WORLD_SIZE, mod, bossCountdown } from './sim.js';
import { ringPositions, easeOutBack } from './blades.js';
import { JOY_RADIUS, DASH_RADIUS, controlLayout } from './input.js';
import { BLADE_PALETTES, bakeBlade, drawBakedBlade, TIER_COLORS } from './bladeArt.js';
import { TIERS } from './blades.js';
import { biomeFor, BIOMES } from './biomes.js';
import { drawSealProgress } from './storyView.js';
import { zoomForBladeCount } from './zoom.js';

export function createCamera() { return { x: 0, y: 0, zoom: 1 }; }

export function updateCamera(cam, player, dt, bladeCount = 4) {
  const k = 1 - Math.exp(-10 * dt);
  cam.x += (player.x - cam.x) * k;
  cam.y += (player.y - cam.y) * k;
  const zoomK = 1 - Math.exp(-2.6 * dt);
  cam.zoom += (zoomForBladeCount(bladeCount) - cam.zoom) * zoomK;
}

const OUTLINE = '#1d1a2b';
const ENEMY_STYLE = {
  slime: { img: 'yokai_oni', size: 2.7, rate: 9, squash: 0.07, color: '#e5484d' },
  bat: { img: 'yokai_kitsune', size: 2.3, rate: 7, squash: 0, color: '#9b5de5' },
  brute: { img: 'yokai_kappa', size: 2.9, rate: 6, squash: 0, color: '#6aa84f' },
  rival: { img: 'enemy_rival', size: 3.4, rate: 16, squash: 0, color: '#ff8a2b' },
  boss: { img: 'boss_oni_shogun', size: 2.9, rate: 4, squash: 0.03, color: '#9b5cff' },
};
export const BLADE_COLORS = Object.fromEntries(Object.entries(BLADE_PALETTES).map(([k, p]) => [k, p[0]]));
const BLADE_SCALE = 1.15; // drawn blade length relative to ring.length

const RIVAL_IMG = { bandit: 'enemy_rival', samurai: 'rival_samurai', kunoichi: 'rival_kunoichi', robot: 'rival_robot' };
const RIVAL_SIZE = { bandit: 3.4, samurai: 3.0, kunoichi: 2.8, robot: 3.1 };
const BAKE_WIDTH = { hero_warden: 220, yokai_oni: 170, yokai_kitsune: 180, yokai_kappa: 210,
  boss_oni_shogun: 430, boss_frost_shogun: 430, boss_sand_dragon: 460, boss_fire_dragon: 460,
  enemy_rival: 190, rival_samurai: 170, rival_kunoichi: 160, rival_robot: 175, deco_bush: 190, deco_rock: 190,
  deco_pine: 190, deco_ice: 170, deco_cactus: 170, deco_sandrock: 190, deco_lavarock: 190, deco_lavapool: 200, prop_crate: 150, prop_pinata: 180 };

/** Downscale a big source image once so per-frame draws are cheap. */
function bake(img, width) {
  const c = document.createElement('canvas');
  const h = Math.max(1, Math.round(width * img.naturalHeight / img.naturalWidth));
  c.width = width; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, width, h);
  return c;
}

/** Soap-bubble shell: clear centre, tinted rim, glossy highlight. */
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

function bakeBubble(size, tint = null) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = size / 2 - 4, m = size / 2;
  const gr = g.createRadialGradient(m, m, r * 0.35, m, m, r);
  if (tint) { gr.addColorStop(0, hexA(tint, 0.12)); gr.addColorStop(0.75, hexA(tint, 0.35)); gr.addColorStop(1, hexA(tint, 0.85)); }
  else { gr.addColorStop(0, 'rgba(190,235,255,0.10)'); gr.addColorStop(0.8, 'rgba(150,215,255,0.32)'); gr.addColorStop(1, 'rgba(120,200,255,0.6)'); }
  g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
  g.lineWidth = 4; g.strokeStyle = 'rgba(29,26,43,0.55)'; g.stroke();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(m, m, r - 3, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath(); g.ellipse(m - r * 0.42, m - r * 0.45, r * 0.24, r * 0.12, -0.7, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(m - r * 0.12, m - r * 0.68, r * 0.06, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,190,240,0.45)'; g.lineWidth = 3;
  g.beginPath(); g.arc(m, m, r - 7, 0.2, 1.3); g.stroke();
  return c;
}

/** Builds baked sprites, patterns, flash silhouettes and blade art once images are loaded. */
export { drawSprite };

export function createArt(ctx, srcImgs) {
  const imgs = {};
  for (const [id, wpx] of Object.entries(BAKE_WIDTH)) if (srcImgs[id]) imgs[id] = bake(srcImgs[id], wpx);
  const art = { imgs, patterns: {}, flash: {} };
  // tiles drawn with drawImage (much cheaper than pattern fills on most devices)
  art.tiles = {};
  // 640 divides WORLD_SIZE → seamless wrap
  for (const b of BIOMES) {
    if (!srcImgs[b.tile]) continue;
    const tile = bake(srcImgs[b.tile], 640);
    if (b.tileTint) {
      // tone down bright floors (snow) so the action stays readable
      const g = tile.getContext('2d');
      g.globalCompositeOperation = 'multiply'; g.fillStyle = b.tileTint; g.fillRect(0, 0, tile.width, tile.height);
    }
    art.tiles[b.tile] = tile;
  }
  const silhouette = (img, color) => {
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    return c;
  };
  for (const id of ['prop_crate', 'prop_pinata', 'yokai_oni', 'yokai_kitsune', 'yokai_kappa', 'enemy_rival', 'rival_samurai', 'rival_kunoichi', 'rival_robot', 'boss_oni_shogun', 'boss_frost_shogun', 'boss_sand_dragon', 'boss_fire_dragon']) if (imgs[id]) art.flash[id] = silhouette(imgs[id], '#ffffff');
  {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,200,80,0.45)'); gr.addColorStop(1, 'rgba(255,200,80,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    art.goldGlow = c;
  }
  art.bubbles = TIER_COLORS.map((col, i) => bakeBubble(128, i ? col : null));
  art.tierGlow = TIER_COLORS.map((col) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, hexA(col, 0.55)); gr.addColorStop(1, hexA(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return c;
  });
  art.blades = {};
  for (const [k, pal] of Object.entries(BLADE_PALETTES)) art.blades[k] = bakeBlade(pal);
  art.bladeShadow = bakeBlade(BLADE_PALETTES.player, 'rgba(10,20,10,0.32)');
  return art;
}

function drawSprite(ctx, img, x, y, w, rot = 0, sx = 1, sy = 1) {
  const h = w * img.height / img.width;
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function shadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(20,30,10,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.7, r * 0.95, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
}

const decorCache = new Map();
function chunkDecor(cx, cy) {
  const k = cx + ',' + cy;
  let d = decorCache.get(k);
  if (!d) {
    d = decorChunk(cx, cy);
    decorCache.set(k, d);
    if (decorCache.size > 400) decorCache.delete(decorCache.keys().next().value);
  }
  return d;
}

/** Infinite grass: on-screen tiles only, plus chunked decorations. */
function drawFloor(ctx, world, art, cam, w, h, zoom = 1) {
  const ox = Math.round(w / 2 - cam.x), oy = Math.round(h / 2 - cam.y);
  ctx.save();
  ctx.translate(ox, oy);
  const l = cam.x - w / (2 * zoom) - 2, t = cam.y - h / (2 * zoom) - 2, r = cam.x + w / (2 * zoom) + 2, b = cam.y + h / (2 * zoom) + 2;
  const biome = biomeFor(world.area || 0);
  const tile = art.tiles[biome.tile];
  if (tile) {
    const T = tile.width;
    for (let ty = Math.floor(t / T) * T; ty < b; ty += T)
      for (let tx = Math.floor(l / T) * T; tx < r; tx += T) ctx.drawImage(tile, tx, ty);
  } else { ctx.fillStyle = biome.bg; ctx.fillRect(l, t, r - l, b - t); }
  const C = DECOR_CHUNK, pad = 60;
  for (let cy = Math.floor((t - pad) / C); cy <= Math.floor((b + pad) / C); cy++)
    for (let cx = Math.floor((l - pad) / C); cx <= Math.floor((r + pad) / C); cx++)
      for (const d of chunkDecor(cx, cy)) {
        if (d.x < l - pad || d.x > r + pad || d.y < t - pad || d.y > b + pad) continue;
        const img = art.imgs[biome.decor[d.kind === 'bush' ? 0 : 1]];
        shadow(ctx, d.x, d.y, d.size * 0.45);
        // upright props (trees, crystals, cacti) only lean a little; round ones spin freely
        const rot = biome === BIOMES[0] || biome === BIOMES[3] ? d.rot : (d.rot - 3) * 0.05;
        if (img) drawSprite(ctx, img, d.x, d.y, d.size * (biome === BIOMES[1] && d.kind === 'bush' ? 1.25 : 1), rot);
      }
  ctx.restore();
}

export function render(ctx, world, art, cam, fx, joy, w, h, view = {}) {
  const zoom = Math.max(0.65, Math.min(1.15, view.zoom ?? cam.zoom ?? 1));
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(zoom, zoom); ctx.translate(-w / 2, -h / 2);
  drawFloor(ctx, world, art, cam, w, h, zoom);
  const t = world.time;
  ctx.save();
  ctx.translate(w / 2 - cam.x, h / 2 - cam.y);
  const vx0 = cam.x - w / (2 * zoom) - 200 / zoom, vx1 = cam.x + w / (2 * zoom) + 200 / zoom;
  const vy0 = cam.y - h / (2 * zoom) - 200 / zoom, vy1 = cam.y + h / (2 * zoom) + 200 / zoom;
  const inView = (o) => o.x > vx0 && o.x < vx1 && o.y > vy0 && o.y < vy1;

  // loose blades, each floating inside a bubble
  for (const k of world.pickups) {
    if (!inView(k)) continue;
    const tier = k.tier || 0;
    const bob = k.pull ? 0 : Math.sin(t * 3 + k.a * 3) * 5;
    const wob = 1 + Math.sin(t * 5 + k.a * 7) * 0.04;
    const R = (32 + tier * 6) * (k.pull ? 0.85 : 1);
    ctx.fillStyle = 'rgba(20,30,10,0.18)';
    ctx.beginPath(); ctx.ellipse(k.x, k.y + R - 2, R * 0.7, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (tier && art.tierGlow) {
      const g = R * (3 + Math.sin(t * 4 + k.a) * 0.3);
      ctx.drawImage(art.tierGlow[tier], k.x - g / 2, k.y + bob - g / 2, g, g);
    }
    const img = art.blades?.[tier ? 'tier' + tier : 'player'];
    if (img) drawBakedBlade(ctx, img, k.x, k.y + bob, k.a + t * (0.8 + tier * 0.6), 34 + tier * 4);
    const bub = art.bubbles?.[tier];
    if (bub) ctx.drawImage(bub, k.x - R * wob, k.y + bob - R / wob, R * 2 * wob, R * 2 / wob);
    if ((k.amount ?? 1) > 1) outlinedText(ctx, `×${k.amount}`, k.x + R * 0.7, k.y + bob - R * 0.7, 24, TIER_COLORS[tier], 'center');
  }

  // crates and piñatas
  for (const o of world.props || []) {
    if (!inView(o)) continue;
    const id = o.kind === 'pinata' ? 'prop_pinata' : 'prop_crate';
    const img = art.imgs[id];
    shadow(ctx, o.x, o.y + (o.kind === 'pinata' ? 14 : 4), o.r);
    let y = o.y, rot = 0, sz = o.r * 2.6;
    if (o.kind === 'pinata') {
      y -= 10 + Math.sin(t * 3 + o.wob) * 8; rot = Math.sin(t * 2.2 + o.wob) * 0.15; sz = o.r * 2.9;
      const g = o.r * (4.2 + Math.sin(t * 5) * 0.4);
      if (art.tierGlow) ctx.drawImage(art.tierGlow[4], o.x - g / 2, y - g / 2, g, g);
    }
    const punch = o.flash > 0 ? 1.12 : 1;
    if (img) drawSprite(ctx, o.flash > 0 ? art.flash[id] : img, o.x, y, sz * punch, rot);
    else { ctx.fillStyle = o.kind === 'pinata' ? '#ff5ce1' : '#9a6a3a'; ctx.fillRect(o.x - o.r, y - o.r, o.r * 2, o.r * 2); }
    if (o.hp < o.maxHp) {
      const bw = o.r * 1.8, bx = o.x - bw / 2, by = y - sz * 0.62;
      ctx.fillStyle = OUTLINE; roundRect(ctx, bx - 3, by - 3, bw + 6, 13, 6); ctx.fill();
      ctx.fillStyle = o.kind === 'pinata' ? '#ff5ce1' : '#ffc83d'; roundRect(ctx, bx, by, bw * Math.max(0, o.hp / o.maxHp), 7, 4); ctx.fill();
    }
  }

  // SkulHunter believes a little color makes a tough boss feel less rude.
  // Timed powerups sit above loose pickups and props so their silhouettes stay distinct.
  for (const powerup of world.powerups || []) if (inView(powerup)) drawPowerup(ctx, powerup, t);

  // enemies + their blade rings
  for (const e of world.enemies) {
    if (!inView(e)) continue;
    const st = ENEMY_STYLE[e.type] || ENEMY_STYLE.slime;
    if (e.type === 'boss' && e.awakened) drawAwakenedAura(ctx, e, t);
    shadow(ctx, e.x, e.y, e.r);
    const ph = t * st.rate + e.id * 1.7;
    const bob = Math.sin(ph);
    let sx = 1 + bob * st.squash, sy = 1 - bob * st.squash, dy = 0;
    if (e.type === 'bat') { sx = 1 + Math.sin(ph) * 0.06; sy = 1 - Math.sin(ph) * 0.06; dy = Math.sin(ph * 0.7) * 7; }
    if (e.type === 'brute') { sx = sy = 1; dy = -Math.abs(bob) * 4; }
    // regular enemies and the boss wear the current biome's look
    const look = e.type === 'boss' ? biomeFor(world.area || 0).boss : biomeFor(world.area || 0).enemies[e.type];
    let rot = 0, imgId = look?.img || st.img, size = look?.size || st.size;
    if (e.type === 'rival') { sx = sy = 1; dy = -Math.abs(bob) * 4; rot = bob * 0.08; imgId = RIVAL_IMG[e.skin] || st.img; size = RIVAL_SIZE[e.skin] || size; }
    let ex = e.x;
    if (e.type === 'boss' && e.phase === 'wind') { ex += Math.sin(t * 90) * 5; sx = sy = 1.06; }
    const awakenScale = e.type === 'boss' && e.awakened ? 1.15 : 1;
    const img = art.imgs[imgId];
    if (img) {
      const punch = e.flash > 0 ? 1 + 0.18 * (e.flash / 0.12) : 1;
      drawSprite(ctx, e.flash > 0 ? art.flash[imgId] : img, ex, e.y + dy, e.r * size * punch * awakenScale, rot, sx, sy);
      if (e.type === 'boss' && e.phase === 'wind') {
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 30);
        drawSprite(ctx, art.flash[imgId], ex, e.y + dy, e.r * size * punch * awakenScale, rot, sx, sy);
        ctx.globalAlpha = 1;
      }
    } else {
      ctx.fillStyle = e.flash > 0 ? '#fff' : st.color; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    drawRing(ctx, art, e, e.ring, e.pal || look?.pal || e.type);
    if (e.type === 'rival') {
      // blade-count badge so you can size up a rival at a glance
      const bx = e.x, by = e.y - e.r - 44;
      ctx.fillStyle = OUTLINE; roundRect(ctx, bx - 34, by - 18, 68, 36, 18); ctx.fill();
      ctx.fillStyle = e.mode === 'hunt' ? '#ff3b3b' : '#4a4560'; roundRect(ctx, bx - 30, by - 14, 60, 28, 14); ctx.fill();
      if (art.blades?.[e.pal]) drawBakedBlade(ctx, art.blades[e.pal], bx - 14, by, -0.6, 22, 1);
      outlinedText(ctx, String(e.ring.count), bx + 12, by + 1, 24, '#fff', 'center');
    }
    if (e.type !== 'boss' && e.hp < e.maxHp && e.maxHp >= 40) {
      const bw = e.r * 1.8, bx = e.x - bw / 2, by = e.y - e.r * 1.35;
      ctx.fillStyle = OUTLINE; roundRect(ctx, bx - 3, by - 3, bw + 6, 14, 7); ctx.fill();
      ctx.fillStyle = '#8be04e'; roundRect(ctx, bx, by, bw * Math.max(0, e.hp / e.maxHp), 8, 4); ctx.fill();
    }
  }

  const p = world.player;
  if (!view.hidePlayer) {
  // player
  shadow(ctx, p.x, p.y, p.r);
  const blink = p.invuln > 0 && !world.over && Math.floor(t * 20) % 2 === 0;
  ctx.globalAlpha = world.over ? 0.45 : blink ? 0.4 : 1;
  if (art.imgs.hero_warden && p.dashT > 0) {
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.25 - i * 0.06;
      drawSprite(ctx, art.imgs.hero_warden, p.x - p.dashX * i * 34, p.y - p.dashY * i * 34, p.r * 3.4);
    }
    ctx.globalAlpha = blink ? 0.4 : 1;
  }
  if (p.invuln > 1 && !world.over) {
    // respawn shield
    ctx.save(); ctx.globalAlpha = Math.min(1, p.invuln - 1) * 0.6;
    ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2 + Math.sin(t * 10) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = blink ? 0.4 : 1;
  }
  if (art.imgs.hero_warden) {
    const moving = p.moving ? 1 : 0;
    const wob = Math.sin(t * 16) * 0.09 * moving;
    drawSprite(ctx, art.imgs.hero_warden, p.x, p.y - Math.abs(Math.sin(t * 16)) * 4 * moving, p.r * 3.4, wob);
  } else {
    ctx.fillStyle = '#4aa3ff'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  drawTrails(ctx, fx, t);
  drawRing(ctx, art, p, p.ring, 'player');
  if (!world.over && !view.cinematic) {
    // health bar floating above the warrior's head
    const bw = 96, bh = 16, bx = p.x - bw / 2, by = p.y - p.r - 126;
    const f = Math.max(0, p.hp / p.maxHp);
    ctx.fillStyle = OUTLINE; roundRect(ctx, bx - 4, by - 4, bw + 8, bh + 8, 12); ctx.fill();
    ctx.fillStyle = '#5a1f2a'; roundRect(ctx, bx, by, bw, bh, 8); ctx.fill();
    if (f > 0) {
      ctx.fillStyle = f > 0.3 ? '#5fe36b' : '#ff5a5f'; roundRect(ctx, bx, by, bw * f, bh, 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; roundRect(ctx, bx + 4, by + 3, Math.max(0, (bw - 8) * f), 4, 2); ctx.fill();
    }
    // stamina (dash fuel) just below
    const sf = Math.max(0, p.stamina / p.staminaMax), sy = by + bh + 5, sh = 9;
    const canDash = p.stamina >= world.cfg.player.dashCost;
    ctx.fillStyle = OUTLINE; roundRect(ctx, bx - 4, sy - 3, bw + 8, sh + 6, 8); ctx.fill();
    ctx.fillStyle = '#263248'; roundRect(ctx, bx, sy, bw, sh, 5); ctx.fill();
    if (sf > 0) { ctx.fillStyle = canDash ? '#ffd23f' : '#8a7a40'; roundRect(ctx, bx, sy, bw * sf, sh, 5); ctx.fill(); }
    // dash-cost notch
    const nx = bx + bw * (world.cfg.player.dashCost / p.staminaMax);
    ctx.fillStyle = OUTLINE; ctx.fillRect(nx - 1.5, sy, 3, sh);
  }

  }
  drawEffects(ctx, fx);
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.restore();

  if (!view.cinematic) drawControls(ctx, world, joy, view, w, h);

  if (view.hurt > 0) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
    g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(255,40,40,${0.55 * view.hurt})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  if (!view.cinematic) drawHud(ctx, world, w, view);
  if (view.controlsTip && !view.touch && !view.cinematic) drawControlsTip(ctx, w, h);
  if (view.bannerTimer > 0 && view.bannerText) drawBanner(ctx, view, w, h);

}

/** Curved blades fanned radially outward; base near the owner, claw tip sweeping with the spin. */
function drawRing(ctx, art, owner, ring, colorKey) {
  if (!ring.count) return;
  const baked = art.blades?.[colorKey];
  const mirror = ring.spin < 0 ? 1 : -1; // claw tip leads into the spin
  const len = ring.length * BLADE_SCALE;
  const positions = ringPositions(owner, ring);
  // rare blades glow
  for (const bp of positions) {
    if (!bp.tier || !art.tierGlow) continue;
    const g = len * (1.5 + bp.tier * 0.25);
    ctx.drawImage(art.tierGlow[bp.tier], bp.x - g / 2, bp.y - g / 2, g, g);
  }
  for (const bp of positions) {
    const L = len * TIERS[bp.tier].size * Math.max(0.01, easeOutBack(bp.pop));
    if (colorKey === 'player') drawBakedBlade(ctx, art.bladeShadow, bp.x + 3, bp.y + 7, bp.a, L, mirror);
    drawBakedBlade(ctx, bp.tier ? art.blades['tier' + bp.tier] : baked, bp.x, bp.y, bp.a, L, mirror);
  }
}

/** Warm additive ribbons following each of the warrior's blade tips. */
function drawTrails(ctx, fx, now) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const tr of fx.trails.values()) {
    const n = tr.length;
    if (n < 3) continue;
    const span = Math.max(1e-3, now - tr[0].t);
    for (const [maxW, alpha] of [[22, 0.18], [8, 0.45]]) {
      const left = [], right = [];
      for (let i = 0; i < n; i++) {
        const p0 = tr[Math.max(0, i - 1)], p1 = tr[Math.min(n - 1, i + 1)];
        let dx = p1.x - p0.x, dy = p1.y - p0.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        const k = 1 - (now - tr[i].t) / span;
        const hw = (maxW * k * k) / 2;
        left.push(tr[i].x - dy * hw, tr[i].y + dx * hw);
        right.push(tr[i].x + dy * hw, tr[i].y - dx * hw);
      }
      ctx.fillStyle = `rgba(255,205,90,${alpha})`;
      ctx.beginPath(); ctx.moveTo(left[0], left[1]);
      for (let i = 2; i < left.length; i += 2) ctx.lineTo(left[i], left[i + 1]);
      for (let i = right.length - 2; i >= 0; i -= 2) ctx.lineTo(right[i], right[i + 1]);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function drawEffects(ctx, fx) {
  for (const tx of fx.texts || []) {
    const k = tx.t / tx.life;
    ctx.globalAlpha = 1 - k * k;
    outlinedText(ctx, tx.text, tx.x, tx.y - k * 60, tx.size * (1 + Math.max(0, 0.15 - k) * 3), tx.color, 'center');
  }
  ctx.globalAlpha = 1;
  for (const r of fx.rings) {
    const k = r.t / r.life, rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - k) * (1 - k));
    ctx.globalAlpha = 1 - k;
    if (r.fill) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.strokeStyle = r.color; ctx.lineWidth = r.w * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.lineCap = 'round';
  for (const p of fx.parts) {
    const k = p.t / p.life;
    ctx.globalAlpha = 1 - k * k;
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color; ctx.lineWidth = p.size;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke();
    } else if (p.kind === 'shard') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.t * p.spin);
      ctx.fillStyle = p.color; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-p.size, -p.size * 0.35); ctx.lineTo(p.size, 0); ctx.lineTo(-p.size, p.size * 0.35); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    } else {
      ctx.fillStyle = OUTLINE;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k * 0.6) + 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k * 0.6), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Static joystick (bottom-left) and dash button (bottom-right) on touch devices. */
function drawControls(ctx, world, joy, view, w, h) {
  const L = controlLayout(w, h);
  const touch = view.touch;
  if (touch || (joy && joy.active)) {
    const bx = joy?.active ? joy.bx : L.joy.x, by = joy?.active ? joy.by : L.joy.y;
    ctx.fillStyle = 'rgba(20,20,40,0.22)'; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(bx, by, JOY_RADIUS, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const kx = joy?.active ? joy.kx : bx, ky = joy?.active ? joy.ky : by;
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(kx, ky, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (!touch) return;
  const p = world.player, cost = world.cfg.player.dashCost;
  const ready = p.stamina >= cost && p.dashCd <= 0, frac = Math.min(1, p.stamina / cost);
  const { x, y } = L.dash, R = DASH_RADIUS * (view.dashPressed ? 0.92 : 1);
  ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(x, y + 6, R + 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ready ? '#ffc83d' : '#6b6480';
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  if (!ready) {
    ctx.strokeStyle = '#ffc83d'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(x, y, R - 6, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
  // double-chevron dash icon
  ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = ready ? OUTLINE : '#3b3550';
  for (const off of [-16, 14]) {
    ctx.beginPath(); ctx.moveTo(x + off - 12, y - 24); ctx.lineTo(x + off + 12, y); ctx.lineTo(x + off - 12, y + 24); ctx.stroke();
  }
}

function powerupColor(type) {
  return type === 'speed' ? '#55dfff' : type === 'damage' ? '#ff8354' : '#70e078';
}

function drawPowerup(ctx, item, t) {
  const color = powerupColor(item.type), bob = Math.sin(t * 4 + item.id) * 5;
  const pulse = 1 + Math.sin(t * 6 + item.id) * 0.08, y = item.y + bob;
  const glow = ctx.createRadialGradient(item.x, y, 4, item.x, y, 48 * pulse);
  glow.addColorStop(0, color + '88'); glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(item.x, y, 48 * pulse, 0, Math.PI * 2); ctx.fill();
  shadow(ctx, item.x, item.y + 30, item.r * 0.9);
  ctx.save(); ctx.translate(item.x, y); ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(25,20,42,0.94)'; ctx.strokeStyle = '#20172f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 31, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.fillStyle = color;
  if (item.type === 'speed') {
    ctx.lineWidth = 6;
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(-7 + i * 12, -10); ctx.lineTo(4 + i * 12, 0); ctx.lineTo(-7 + i * 12, 10); ctx.stroke(); }
  } else if (item.type === 'damage') {
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-11, 13); ctx.lineTo(10, -12); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-13, -5); ctx.lineTo(0, 8); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(11, -14); ctx.lineTo(15, -18); ctx.lineTo(13, -9); ctx.closePath(); ctx.fill();
  } else {
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.stroke();
  }
  ctx.restore();
}

function drawAwakenedAura(ctx, boss, t) {
  const pulse = 0.5 + Math.sin(t * 7) * 0.5;
  const r = boss.r * (2.5 + pulse * 0.35);
  const glow = ctx.createRadialGradient(boss.x, boss.y, boss.r * 0.35, boss.x, boss.y, r);
  glow.addColorStop(0, `rgba(255,90,185,${0.12 + pulse * 0.1})`); glow.addColorStop(1, 'rgba(255,50,170,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(boss.x, boss.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,195,90,${0.48 + pulse * 0.36})`; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(boss.x, boss.y, boss.r * (1.65 + pulse * 0.08), t * 0.7, Math.PI * 1.65 + t * 0.7); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = t * 0.9 + i * Math.PI / 2, d = boss.r * 2.05;
    ctx.fillStyle = i % 2 ? '#ff56bb' : '#ffcf62';
    ctx.beginPath(); ctx.arc(boss.x + Math.cos(a) * d, boss.y + Math.sin(a) * d, 6 + pulse * 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBanner(ctx, view, w, h) {
  const text = view.bannerText; let size = Math.min(46, w * 0.085);
  ctx.save(); ctx.globalAlpha = Math.min(1, view.bannerTimer * 3.2);
  ctx.font = `1000 ${size}px system-ui, sans-serif`;
  const maxTextWidth = w - 110;
  if (ctx.measureText(text).width > maxTextWidth) { size *= maxTextWidth / ctx.measureText(text).width; ctx.font = `1000 ${size}px system-ui, sans-serif`; }
  const width = Math.min(w - 48, ctx.measureText(text).width + 54), height = size * 1.55;
  const x = (w - width) / 2, y = h * 0.275;
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(24,18,40,0.92)'; ctx.strokeStyle = '#20172f'; ctx.lineWidth = 5;
  roundRect(ctx, x, y - height / 2, width, height, height / 2); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 7; ctx.strokeStyle = '#20172f'; ctx.fillStyle = view.bannerColor || '#fff';
  ctx.strokeText(text, w / 2, y); ctx.fillText(text, w / 2, y);
  ctx.restore();
}

function drawControlsTip(ctx, w, h) {
  const bw = Math.min(w - 40, 640), bh = 66, x = (w - bw) / 2, y = h - 118;
  ctx.save(); ctx.fillStyle = 'rgba(25,20,42,0.92)'; ctx.strokeStyle = '#6b6380'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, bw, bh, 20); ctx.fill(); ctx.stroke();
  const pieces = [
    ['WASD / ARROWS', '#7be4ff'], ['  MOVE', '#ffffff'], ['   •   ', '#9a91ad'],
    ['SPACE / SHIFT / J', '#ffd15f'], ['  DASH', '#ffffff'],
  ];
  ctx.font = '850 21px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const total = pieces.reduce((sum, [text]) => sum + ctx.measureText(text).width, 0);
  let px = (w - total) / 2;
  for (const [text, color] of pieces) { ctx.fillStyle = color; ctx.fillText(text, px, y + bh / 2); px += ctx.measureText(text).width; }
  ctx.restore();
}

function drawBuffStatus(ctx, world) {
  const buffs = world.player.buffs || {}, entries = [
    ['speed', 'SPEED', '#55dfff'], ['damage', 'DAMAGE', '#ff8354'], ['regen', 'REGEN', '#70e078'],
  ].filter(([key]) => buffs[key] > 0);
  let x = 28, y = 158;
  for (const [key, label, color] of entries) {
    const text = `${label} ${Math.ceil(buffs[key])}s`;
    ctx.font = '800 17px system-ui, sans-serif'; const bw = ctx.measureText(text).width + 32, bh = 34;
    ctx.fillStyle = 'rgba(25,20,42,0.9)'; ctx.strokeStyle = color; ctx.lineWidth = 3;
    roundRect(ctx, x, y, bw, bh, 16); ctx.fill(); ctx.stroke();
    outlinedText(ctx, text, x + bw / 2, y + bh / 2, 16, '#fff', 'center');
    x += bw + 8;
  }
}

function drawBossBar(ctx, world) {
  const boss = world.enemies.find((e) => e.type === 'boss');
  const x = 28, y = 110, bw = 430;
  let fill = 0, color = '#8a5cff', bh = 16;
  if (boss) {
    fill = Math.max(0, boss.hp / boss.maxHp);
    color = boss.awakened ? '#ff55b4' : (BLADE_COLORS[boss.pal] || '#d94dff');
    bh = boss.awakened ? 28 : 24;
  } else {
    const cd = bossCountdown(world);
    if (!cd) return;
    fill = cd.frac;
    if (cd.warning) {
      const pulse = 0.5 + 0.5 * Math.sin(world.time * 12);
      color = pulse > 0.5 ? '#ff5a5f' : '#ffd1d1';
    }
  }
  let label, labelColor = '#d9c8ff';
  if (boss) {
    label = boss.awakened ? `AWAKENED BOSS: ${boss.name}` : `BOSS: ${boss.name}`;
    if (boss.awakened) labelColor = '#ff82cf';
  } else {
    const cd = bossCountdown(world);
    if (cd) {
      const left = formatTime(Math.ceil(cd.left));
      label = cd.awakened ? (cd.warning ? `AWAKENED BOSS IN ${left}` : `AWAKENING IN ${left}`)
        : (cd.warning ? `BOSS INCOMING ${left}` : `BOSS IN ${left}`);
      if (cd.warning) labelColor = cd.awakened ? '#ff82cf' : '#ff7777';
    }
  }
  if (label) {
    let labelSize = 20; ctx.font = `900 ${labelSize}px system-ui, sans-serif`;
    const maxLabel = bw;
    if (ctx.measureText(label).width > maxLabel) { labelSize *= maxLabel / ctx.measureText(label).width; }
    outlinedText(ctx, label, x + 4, y - 12, labelSize, labelColor, 'left');
  }
  ctx.fillStyle = OUTLINE; roundRect(ctx, x, y, bw, bh, bh / 2); ctx.fill();
  ctx.fillStyle = boss ? '#3a1450' : '#2b2440'; roundRect(ctx, x + 4, y + 4, bw - 8, bh - 8, bh / 2); ctx.fill();
  if (fill > 0) {
    ctx.fillStyle = color; roundRect(ctx, x + 4, y + 4, (bw - 8) * fill, bh - 8, bh / 2); ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, Math.max(0, w), h, r); else ctx.rect(x, y, Math.max(0, w), h);
}

function outlinedText(ctx, text, x, y, size, color = '#fff', align = 'left') {
  ctx.font = `900 ${size}px sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(5, size / 5); ctx.lineJoin = 'round'; ctx.strokeStyle = OUTLINE; ctx.fillStyle = color;
  ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
}

function drawHud(ctx, world, w, view) {
  const p = world.player;
  // blade count: blade icon + number, pulses when it changes
  const pulse = 1 + (view.bladePulse || 0) * 0.35;
  const icon = view.art?.blades?.player;
  ctx.save(); ctx.translate(30, 52); ctx.scale(pulse, pulse);
  if (icon) drawBakedBlade(ctx, icon, 22, 0, -0.6, 46, 1);
  ctx.restore();
  outlinedText(ctx, String(p.ring.count), 86, 54, 52 * pulse, p.ring.count ? '#ffc83d' : '#ff5a5f');
  outlinedText(ctx, formatTime(world.time), w / 2, 52, 44, '#fff', 'center');
  outlinedText(ctx, `⚔ ${world.kills}`, w - 28, 52, 42, '#fff', 'right');
  drawMinimap(ctx, world, w - 28 - MM, 96, view.zoom ?? 1);
  drawSealProgress(ctx, w - 28 - MM / 2, 96 + MM + 30, world.bossesDefeated, 0.7);
  drawBossBar(ctx, world);
  drawBuffStatus(ctx, world);
}

const MM = 176; // minimap shows the whole wrap-around world
function drawMinimap(ctx, world, x, y, zoom = 1) {
  const p = world.player, s = MM / WORLD_SIZE;
  const W = WORLD_SIZE;
  // the run starts at the origin, so offset by half a world to start in the map's centre
  const mxOf = (wx) => x + mod(wx + W / 2, W) * s, myOf = (wy) => y + mod(wy + W / 2, W) * s;
  const cx = mxOf(p.x), cy = myOf(p.y);
  ctx.save();
  ctx.fillStyle = OUTLINE; roundRect(ctx, x - 5, y - 5, MM + 10, MM + 10, 26); ctx.fill();
  ctx.fillStyle = biomeFor(world.area || 0).minimap; roundRect(ctx, x, y, MM, MM, 22); ctx.fill();
  ctx.beginPath(); roundRect(ctx, x, y, MM, MM, 22); ctx.clip();
  // screen-view box (drawn at each wrapped copy so it splits across edges)
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
  const viewW = (360 / zoom) * s, viewH = (640 / zoom) * s;
  for (const ox of [-MM, 0, MM]) for (const oy of [-MM, 0, MM]) ctx.strokeRect(cx - viewW + ox, cy - viewH + oy, viewW * 2, viewH * 2);
  for (const k of world.pickups) {
    const tier = k.tier || 0, sz = tier ? 6 : 4;
    ctx.fillStyle = TIER_COLORS[tier];
    ctx.fillRect(mxOf(k.x) - sz / 2, myOf(k.y) - sz / 2, sz, sz);
  }
  for (const o of world.props || []) {
    const pin = o.kind === 'pinata';
    ctx.fillStyle = pin ? '#ff5ce1' : '#b07a42'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    const sz = pin ? 10 : 7;
    ctx.fillRect(mxOf(o.x) - sz / 2, myOf(o.y) - sz / 2, sz, sz); ctx.strokeRect(mxOf(o.x) - sz / 2, myOf(o.y) - sz / 2, sz, sz);
  }
  for (const item of world.powerups || []) {
    ctx.fillStyle = powerupColor(item.type); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mxOf(item.x), myOf(item.y), 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  for (const e of world.enemies) {
    const big = e.type === 'rival' || e.type === 'boss';
    ctx.fillStyle = e.pal ? BLADE_COLORS[e.pal] : MINIMAP_COLORS[e.type] || '#ff5a5f';
    ctx.beginPath(); ctx.arc(mxOf(e.x), myOf(e.y), e.type === 'boss' ? 9 : big ? 6 : e.type === 'brute' ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
    if (big) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.stroke(); }
  }
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
const MINIMAP_COLORS = { slime: '#ff5a5f', bat: '#c79bff', brute: '#9be86a', rival: '#ff8a2b' };
