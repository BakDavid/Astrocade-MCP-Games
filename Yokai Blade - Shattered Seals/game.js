/**
 * Yokai Blade: Shattered Seals — folklore-inspired top-down blade-ring brawler.
 * The warrior is ringed by curved blades fanned out radially and spinning. So is every
 * enemy. Blades that touch a body deal damage; blades that touch each other both shatter.
 * Grab the gold blades lying around (and dropped by defeated enemies) to rebuild your ring.
 * Rival ninjas also hunt for bubbles and come for you once they out-blade you.
 * The field wraps around: walk off one edge, appear on the other.
 * Survive waves that grow denser each minute, then defeat regional yokai warlords to restore four Moon Seals.
 * There is no game over: falling costs half your blades and you respawn on the spot.
 * Dash (Space / Shift / bottom-right button) for a quick invulnerable burst.
 * Sound: src/audio.js (Web Audio SFX + crossfading biome/boss music).
 *
 * Logic lives in src/sim.js + src/blades.js + src/difficulty.js (pure); input, render,
 * effects and ui are thin shells.
 */
import { createWorld, mergeConfig, step, advanceArea } from './src/sim.js';
import { biomeFor } from './src/biomes.js';
import { getAudio } from './src/audio.js';
import { createCutscene, updateCutscene, drawCutscene, ADVANCE_AT } from './src/cutscene.js';
import { ringPositions } from './src/blades.js';
import { createImageLoader, CORE_IMAGE_IDS } from './src/assets.js';
import { createEffects, emitHit, emitKill, emitClash, emitPickup, updateEffects, updateTrails, clearEffects, shiftEffects, emitDash, emitRespawn, emitPropBreak, ENEMY_COLORS } from './src/effects.js';
import { createInput } from './src/input.js';
import { createCamera, updateCamera, render, createArt, BLADE_COLORS } from './src/render.js';
import { TIER_COLORS, TIER_NAMES } from './src/bladeArt.js';
import { drawLoadingScreen, playButtonRect } from './src/loading.js';

// SkulHunter says even a tiny pause deserves a dramatic entrance.
let session = null;

function setupCanvas() {
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#2b2440;touch-action:none;user-select:none;-webkit-user-select:none';
  let canvas = document.getElementById('game');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'game';
    canvas.style.cssText = 'display:block;width:100vw;height:100vh;touch-action:none';
    document.body.appendChild(canvas);
  }
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', 'Yokai Blade: Shattered Seals, a folklore blade-ring survival game. Move, collect blades and power-ups, and reclaim four Moon Seals.');
  canvas.setAttribute('aria-describedby', 'game-accessibility-help');
  canvas.tabIndex = 0;
  return canvas;
}

function resize(canvas, ctx) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

function showSettings() {
  const P = (key, min, max, step) => ({ key, type: 'slider', min, max, step });
  window.lib?.showGameParameters?.({
    name: 'Yokai Blade',
    params: {
      'Player Speed': P('player.speed', 120, 600, 10),
      'Player Max Health': P('player.maxHp', 20, 500, 10),
      'Starting Blades': P('blades.count', 0, 12, 1),
      'Blade Ring Radius': P('blades.orbitRadius', 50, 200, 5),
      'Blade Spin Speed': P('blades.spinSpeed', 1, 8, 0.1),
      'Blade Damage': P('blades.damage', 1, 50, 1),
      'Max Blades': P('player.maxBlades', 4, 60, 1),
      'Stamina per Dash': P('player.dashCost', 5, 100, 5),
      'Stamina Regen /s': P('player.staminaRegen', 5, 100, 1),
      'Rare Bubble Chance': P('pickups.rare', 0, 0.5, 0.01),
      'Epic Bubble Chance': P('pickups.epic', 0, 0.3, 0.01),
      'Legendary Bubble Chance': P('pickups.legendary', 0, 0.15, 0.005),
      'Blades Kept on Respawn': P('player.respawnKeep', 0, 1, 0.05),
      'Respawn Peace (s)': P('player.respawnPeace', 3, 8, 0.5),
      'Boss First Appears (s)': P('boss.time', 120, 600, 15),
      'Boss Interval (s)': P('boss.every', 150, 600, 15),
      'Awakening Delay (s)': P('boss.awakenAfter', 20, 120, 5),
      'Boss Health': P('boss.hp', 100, 8000, 50),
      'Boss Blades': P('boss.blades', 4, 30, 1),
      'Crates Nearby': P('props.crates', 0, 12, 1),
      'Piñata Every (s)': P('props.pinataEvery', 5, 180, 5),
      'Power-up Interval (s)': P('powerups.spawnEvery', 10, 60, 2),
      'Power-up Duration (s)': P('powerups.duration', 5, 25, 1),
      'Enemy Blade Damage': P('enemyBlades.damage', 1, 50, 1),
      'Oni Blades': P('slime.blades', 0, 6, 1),
      'Kitsune Blades': P('bat.blades', 0, 4, 1),
      'Kappa Blades': P('brute.blades', 0, 10, 1),
      'Kappa Health': P('brute.hp', 20, 400, 5),
      'Loose Blades on Map': P('pickups.min', 0, 80, 1),
      'HP Regen /s': P('player.hpRegen', 0, 40, 1),
      'Rival Speed': P('rival.speed', 100, 400, 5),
      'Rival Health': P('rival.hp', 10, 200, 5),
      'Rival Max Blades': P('rival.maxBlades', 2, 40, 1),
      'Rivals at Once': P('rival.max', 0, 6, 1),
      'Spawn Interval (s)': P('spawn.interval', 0.3, 5, 0.1),
    },
  });
}

// Common audio preloads after the opening gesture; boss-specific cues warm on encounter.
const CORE_SOUND_IDS = ['music_meadow', 'sfx_hit', 'sfx_clash', 'sfx_kill', 'sfx_pickup', 'sfx_rare', 'sfx_dash', 'sfx_hurt', 'sfx_respawn', 'sfx_crate', 'sfx_warn'];
const RIVAL_ASSETS = { bandit: 'enemy_rival', samurai: 'rival_samurai', kunoichi: 'rival_kunoichi', robot: 'rival_robot' };

function biomeImageIds(area, includeBoss = false) {
  const b = biomeFor(area);
  return [b.tile, ...b.decor, ...Object.values(b.enemies).map((e) => e.img), ...(includeBoss ? [b.boss.img] : [])];
}

/** Sim event → sound effect. */
function playEventSound(sfx, ev) {
  switch (ev.type) {
    case 'hit': return sfx('sfx_hit', { vol: 0.32, gap: 70 });
    case 'kill': return sfx('sfx_kill', { vol: 0.5, gap: 50 });
    case 'clash': return sfx('sfx_clash', { vol: ev.brokeMine || ev.brokeTheirs ? 0.5 : 0.35, gap: 60, rate: ev.brokeMine || ev.brokeTheirs ? 1 : 1.25 });
    case 'pickup': return ev.tier ? sfx('sfx_rare', { vol: 0.75, gap: 80, jitter: 0 }) : sfx('sfx_pickup', { vol: 0.4, gap: 45 });
    case 'powerup': return sfx('sfx_rare', { vol: 0.9, gap: 120, jitter: 0 });
    case 'powerupspawn': return sfx('sfx_warn', { vol: 0.28, rate: 1.4, gap: 0 });
    case 'dash': return sfx('sfx_dash', { vol: 0.6, gap: 0 });
    case 'hurt': return sfx('sfx_hurt', { vol: 0.55, gap: 250 });
    case 'respawn': return sfx('sfx_respawn', { vol: 0.85, gap: 0 });
    case 'tierup': return sfx('sfx_warn', { vol: 0.4, rate: 1.3, gap: 0 });
    case 'bosswarn': return sfx('sfx_warn', { vol: 0.85, gap: 0 });
    case 'bossspawn': return sfx('sfx_roar', { vol: 1, gap: 0 });
    case 'bosswhirl': return sfx('sfx_roar', { vol: 0.55, rate: 1.35, gap: 0 });
    case 'bossenrage': return sfx('sfx_roar', { vol: 0.95, rate: 0.85, gap: 0 });
    case 'prophit': return sfx('sfx_hit', { vol: 0.3, rate: 0.8, gap: 80 });
    case 'propbreak': return ev.kind === 'pinata' ? sfx('sfx_pinata', { vol: 0.9, gap: 0 }) : sfx('sfx_crate', { vol: 0.7, gap: 0 });
    case 'rivalpickup': return sfx('sfx_pickup', { vol: 0.15, rate: 0.85, gap: 120 });
    default: return undefined;
  }
}

function run(mode) {
  if (session) session.stop();
  const canvas = setupCanvas();
  const ctx = canvas.getContext('2d');
  let dims = resize(canvas, ctx);
  const onResize = () => { dims = resize(canvas, ctx); };
  window.addEventListener('resize', onResize);

  const isEdit = mode === 'edit';
  const newWorld = (opts) => createWorld(window.gameConfig, Math.random, opts);
  let world = newWorld();
  const imageLoader = createImageLoader();
  const imgs = imageLoader.imgs;
  let art = null, input = null;
  const cam = createCamera();
  const fx = createEffects();
  let raf = 0, last = performance.now(), lastHaptic = 0, cs = null, ignoreNextStoryPointer = false, ignoreNextStoryKey = false;
  let state = 'loading', loadImageProgress = 0;
  let alive = true, artBuildQueued = false, activeAssetArea = null;
  let pcTipTimer = 0, pcIdleTime = 0, pcMovedSinceTip = false;
  const requestedImages = new Set(CORE_IMAGE_IDS), requestedEntityImages = new Set();
  const view = { hurt: 0, bladePulse: 0, touch: false, bannerTimer: 0, bannerText: '', bannerColor: '#fff' };
  const touch = !!window.lib?.shouldUseTouchControls?.() || ('ontouchstart' in window);
  const reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const liveRegion = document.getElementById('game-announcer');
  const accessiblePlay = document.getElementById('accessible-play');
  let announceTimer = 0;
  const announce = (message) => {
    if (!liveRegion) return;
    liveRegion.textContent = '';
    window.clearTimeout(announceTimer);
    announceTimer = window.setTimeout(() => { liveRegion.textContent = message; }, 45);
  };
  showSettings();
  const audio = isEdit ? null : getAudio();
  const sfx = (id, opts) => audio?.play(id, opts);
  const buzz = (now, preset, gap = 60) => { if (now - lastHaptic > gap) { window.lib?.haptics?.play?.(preset); lastHaptic = now; } };
  const banner = (text, color = '#fff', duration = 1.6) => { view.bannerText = text; view.bannerColor = color; view.bannerTimer = duration; };
  const closeCutscene = () => {
    if (!cs) return;
    const final = cs.final;
    cs = null;
    banner(final ? 'BOSS DEFEATED!' : 'BOSS DOWN!', final ? '#ffd15f' : '#fff0d0', 1.8);
    announce(final ? 'Boss defeated. New biome.' : 'Boss down. Something is stirring.');
  };

  const rebuildArt = () => {
    if (artBuildQueued || !alive) return;
    artBuildQueued = true;
    requestAnimationFrame(() => { if (alive) art = createArt(ctx, imgs); artBuildQueued = false; });
  };
  const ensureImages = (ids) => {
    const fresh = [...new Set(ids)].filter((id) => id && !requestedImages.has(id));
    if (!fresh.length) return;
    fresh.forEach((id) => requestedImages.add(id));
    imageLoader.load(fresh).then(rebuildArt);
  };
  const ensureBiome = (area, includeBoss = false) => ensureImages(biomeImageIds(area, includeBoss));
  const ensureWorldImages = () => {
    if (activeAssetArea !== world.area) { activeAssetArea = world.area; ensureBiome(world.area, false); }
    for (const e of world.enemies) {
      const id = e.type === 'rival' ? (RIVAL_ASSETS[e.skin] || 'enemy_rival')
        : e.type === 'boss' ? biomeFor(world.area).boss.img : null;
      if (id && !requestedEntityImages.has(id)) { requestedEntityImages.add(id); ensureImages([id]); }
    }
    for (const prop of world.props) {
      const id = prop.kind === 'pinata' ? 'prop_pinata' : 'prop_crate';
      if (!requestedEntityImages.has(id)) { requestedEntityImages.add(id); ensureImages([id]); }
    }
  };

  // SkulHunter says the page should blink, not grow a beard.
  const imageJob = imageLoader.load(CORE_IMAGE_IDS, (done, total) => { loadImageProgress = total ? done / total : 1; });
  imageJob.then(() => {
    if (!alive) return;
    art = createArt(ctx, imgs);
    state = isEdit ? 'playing' : 'ready';
    if (!isEdit && accessiblePlay) { accessiblePlay.hidden = false; accessiblePlay.disabled = false; }
    announce(isEdit ? 'Editor preview ready.' : 'Yokai Blade is ready. Activate PLAY or press Enter or Space to begin.');
  }).catch(() => {
    if (!alive) return;
    art = createArt(ctx, imgs);
    state = isEdit ? 'playing' : 'ready';
    if (!isEdit && accessiblePlay) { accessiblePlay.hidden = false; accessiblePlay.disabled = false; }
    announce(isEdit ? 'Editor preview ready.' : 'Yokai Blade is ready. Activate PLAY or press Enter or Space to begin.');
  });

  const startPlay = () => {
    if (state !== 'ready') return;
    state = 'playing';
    if (!touch) pcTipTimer = 7;
    if (accessiblePlay) { accessiblePlay.hidden = true; accessiblePlay.disabled = true; }
    canvas.focus?.({ preventScroll: true });
    announce('Run started.');
    audio?.unlock();
    input = createInput(canvas);
    audio?.preload([...new Set([...CORE_SOUND_IDS, biomeFor(world.area).music])]);
    ensureWorldImages();
  };
  const onStartPointer = (event) => {
    if (state !== 'ready') return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * dims.w / rect.width;
    const y = (event.clientY - rect.top) * dims.h / rect.height;
    const b = playButtonRect(dims.w, dims.h);
    if (x >= b.x && x <= b.x + b.w && y >= b.y - 10 && y <= b.y + b.h + 10) {
      event.preventDefault(); ignoreNextStoryPointer = true; startPlay();
    }
  };
  const onStartKey = (event) => {
    if (state === 'ready' && (event.code === 'Enter' || event.code === 'Space')) { event.preventDefault(); ignoreNextStoryKey = true; startPlay(); }
  };
  const onAccessiblePlay = () => startPlay();
  const onStoryPointer = (event) => {
    if (ignoreNextStoryPointer) { ignoreNextStoryPointer = false; return; }
    if (cs && cs.t >= ADVANCE_AT) { event.preventDefault(); closeCutscene(); }
  };
  const onStoryKey = (event) => {
    if (ignoreNextStoryKey) { ignoreNextStoryKey = false; return; }
    if (cs && cs.t >= ADVANCE_AT && (event.code === 'Enter' || event.code === 'Space' || event.code === 'Escape')) {
      event.preventDefault(); closeCutscene();
    }
  };
  accessiblePlay?.addEventListener('click', onAccessiblePlay);
  canvas.addEventListener('pointerdown', onStartPointer);
  canvas.addEventListener('pointerdown', onStoryPointer);
  window.addEventListener('keydown', onStartKey);
  window.addEventListener('keydown', onStoryKey);

  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.11);
    last = now;
    if (state !== 'playing') {
      drawLoadingScreen(ctx, dims.w, dims.h, { ready: state === 'ready', progress: loadImageProgress, time: reducedMotion ? 0 : now / 1000 });
      raf = requestAnimationFrame(frame);
      return;
    }
    if (isEdit) {
      // Editor preview: no gameplay, just the warrior and blade ring reflecting live config.
      const angle = world.player.ring.angle + mergeConfig(window.gameConfig).blades.spinSpeed * dt;
      const tm = world.time + dt;
      world = newWorld({ scatter: false });
      world.player.ring.angle = angle;
      world.time = tm;
    } else if (cs) {
      // boss finisher: the sim is frozen while the cutscene plays
      input.read();
      for (const cue of updateCutscene(cs, dt)) {
        if (cue.startsWith('slash')) sfx('sfx_slash', { vol: 0.9, gap: 0, rate: 1 + Number(cue.slice(5)) * 0.04 });
        if (cue === 'explode') sfx('sfx_explode', { vol: 1, gap: 0 });
        if (cue === 'advance') { sfx('sfx_fanfare', { vol: 0.9, gap: 0, jitter: 0 }); }
        if (cue.startsWith('slash')) {
          for (let i = 0; i < 3; i++) emitHit(fx, { x: cs.x + (Math.random() - 0.5) * 120, y: cs.y + (Math.random() - 0.5) * 120, dirX: Math.random() - 0.5, dirY: Math.random() - 0.5, enemy: 'boss' });
          fx.shake = Math.min(14, fx.shake + 9);
          window.lib?.haptics?.play?.('thud');
        }
        if (cue === 'explode') { emitKill(fx, { x: cs.x, y: cs.y, enemy: 'boss', r: 160 }); fx.shake = 14; window.lib?.haptics?.play?.('success'); }
        if (cue === 'advance') { if (cs.final) advanceArea(world); clearEffects(fx); cam.x = world.player.x; cam.y = world.player.y; }
        if (cue === 'end') closeCutscene();
      }
      world.events.length = 0;
    } else {
      const playerInput = input.read();
      step(world, playerInput, dt, { hw: dims.w / 2, hh: dims.h / 2 });
      if (!touch) {
        const active = Math.hypot(playerInput.x, playerInput.y) > 0.05 || playerInput.dash;
        if (active) { pcTipTimer = 0; pcIdleTime = 0; pcMovedSinceTip = true; }
        else if (pcTipTimer > 0) pcTipTimer = Math.max(0, pcTipTimer - dt);
        else if (pcMovedSinceTip) {
          pcIdleTime += dt;
          if (pcIdleTime >= 12) { pcTipTimer = 6; pcIdleTime = 0; pcMovedSinceTip = false; }
        }
        view.controlsTip = pcTipTimer > 0;
      }
      for (const ev of world.events) {
        playEventSound(sfx, ev);
        if (ev.type === 'hit') { emitHit(fx, ev); buzz(now, 'tick', 80); }
        if (ev.type === 'kill') { emitKill(fx, ev); buzz(now, 'tap'); }
        if (ev.type === 'clash') {
          const mine = ev.tierMine ? TIER_COLORS[ev.tierMine] : BLADE_COLORS.player;
          const theirs = ev.tierTheirs ? TIER_COLORS[ev.tierTheirs] : BLADE_COLORS[ev.pal] || ENEMY_COLORS[ev.enemy];
          emitClash(fx, ev, mine, theirs);
          buzz(now, 'thud', 40); view.bladePulse = 1;
        }
        if (ev.type === 'pickup') {
          emitPickup(fx, ev); buzz(now, ev.tier ? 'success' : 'tick', 50); view.bladePulse = 1;
          if (ev.tier > 0) {
            banner(`${TIER_NAMES[ev.tier]}!`, TIER_COLORS[ev.tier], 1.2);
            announce(`${TIER_NAMES[ev.tier]} blade collected.`);
          }
        }
        if (ev.type === 'powerupspawn') {
          banner('POWERUP NEARBY!', '#55dfff', 1.6);
          announce('A power-up appeared. Follow its colored marker on the minimap.');
        }
        if (ev.type === 'powerup') {
          const labels = { speed: 'SPEED BOOST!', damage: 'DAMAGE BOOST!', regen: 'HEALTH REGEN!' };
          const spoken = { speed: 'Speed boost', damage: 'Damage boost', regen: 'Health regeneration' };
          banner(labels[ev.powerup] || 'POWERUP!', ev.powerup === 'speed' ? '#55dfff' : ev.powerup === 'damage' ? '#ff8354' : '#70e078', 1.8);
          announce(`${spoken[ev.powerup] || 'Power-up'} collected for ${Math.ceil(ev.duration)} seconds.`);
          window.lib?.haptics?.play?.('success');
        }
        if (ev.type === 'wrap') { cam.x += ev.dx; cam.y += ev.dy; shiftEffects(fx, ev.dx, ev.dy); }
        if (ev.type === 'rivalpickup') emitPickup(fx, ev);
        if (ev.type === 'tierup') { banner('DANGER UP!', '#ff9f1c'); window.lib?.haptics?.play?.('warning'); }
        if (ev.type === 'hurt') { view.hurt = 1; window.lib?.haptics?.play?.('thud'); }
        if (ev.type === 'dash') { emitDash(fx, ev); window.lib?.haptics?.play?.({ intensity: 0.5, sharpness: 0.8 }); }
        if (ev.type === 'respawn') {
          // land somewhere quiet: snap the camera and drop old trails
          cam.x = ev.x; cam.y = ev.y; fx.trails.clear();
          emitRespawn(fx, ev); banner('RESPAWN!', '#bfe9ff'); announce(`Respawned. Enemies are harmless for ${world.cfg.player.respawnPeace} seconds.`); window.lib?.haptics?.play?.('error'); view.bladePulse = 1; }
        if (ev.type === 'bosswarn') { banner(ev.awakened ? 'AWAKENING SOON!' : 'BOSS INCOMING!', '#ff6868', 1.8); announce(ev.awakened ? 'A boss is awakening soon.' : 'A boss is approaching.'); audio?.preload(['music_boss', 'sfx_roar']); ensureBiome(world.area, true); window.lib?.haptics?.play?.('warning'); }
        if (ev.type === 'bossspawn') { banner(ev.awakened ? `AWAKENED BOSS: ${ev.name}!` : `BOSS: ${ev.name}!`, ev.awakened ? '#ff63ba' : (BLADE_COLORS[ev.pal] || '#d94dff'), 2); announce(`${ev.name} has appeared${ev.awakened ? ' in awakened form' : ''}.`); window.lib?.haptics?.play?.('warning'); }
        if (ev.type === 'bosswind') { banner('DODGE!', '#ff7a56', 0.9); announce('Boss attack incoming. Dash to avoid it.'); buzz(now, 'tap', 0); }
        if (ev.type === 'bossdead') { const nextArea = world.area + (ev.final ? 1 : 0); cs = createCutscene(ev.x, ev.y, nextArea, ev.img, world.bossesDefeated, ev.final, ev.awakened); ensureBiome(nextArea, true); audio?.preload([biomeFor(nextArea).music, 'sfx_slash', 'sfx_explode', 'sfx_fanfare']); window.lib?.haptics?.play?.('success'); }
        if (ev.type === 'bossenrage') { banner('ENRAGED!', '#ff5a5f'); window.lib?.haptics?.play?.('warning'); }
        if (ev.type === 'bosswhirl') { banner('WHIRLWIND!', '#d94dff', 1); buzz(now, 'thud', 0); }
        if (ev.type === 'pinataspawn') { banner('PIÑATA!', '#ff5ce1', 1.8); audio?.preload(['sfx_pinata']); }
        if (ev.type === 'prophit') { emitHit(fx, { x: ev.x, y: ev.y, dirX: 0, dirY: -1, enemy: ev.kind === 'pinata' ? 'boss' : 'brute' }); buzz(now, 'tick', 70); }
        if (ev.type === 'propbreak') { emitPropBreak(fx, ev); if (ev.kind === 'pinata') banner('MYTHIC DROP!', '#ff5ce1', 1.8); window.lib?.haptics?.play?.(ev.kind === 'pinata' ? 'success' : 'tap'); }
      }
      view.hurt = Math.max(0, view.hurt - dt * 3);
      view.bladePulse = Math.max(0, view.bladePulse - dt * 4);
      ensureWorldImages();
    }
    view.bannerTimer = Math.max(0, view.bannerTimer - dt);
    const paused = false;
    if (!paused) updateEffects(fx, dt);
    // trail follows each blade's outer tip
    const p = world.player, tipR = p.ring.length * 0.45;
    updateTrails(fx, ringPositions(p, p.ring).map((b) => ({ id: b.id, x: b.x + Math.cos(b.a) * tipR, y: b.y + Math.sin(b.a) * tipR })), world.time);
    if (audio) {
      // music follows the situation: biome theme, boss theme, silence during the finisher
      const bossAlive = world.enemies.some((e) => e.type === 'boss');
      audio.setMusic(cs && cs.t < ADVANCE_AT ? null : bossAlive ? 'music_boss' : biomeFor(world.area).music);
    }
    updateCamera(cam, cs && cs.t < ADVANCE_AT ? { x: cs.x, y: cs.y } : world.player, dt, world.player.ring.count);
    const sh = paused ? 0 : fx.shake;
    const shakeCam = sh > 0 ? { x: cam.x + (Math.random() - 0.5) * sh, y: cam.y + (Math.random() - 0.5) * sh } : cam;
    view.art = art; view.zoom = cam.zoom; view.cinematic = !!cs || isEdit; view.hidePlayer = !!cs && cs.t < ADVANCE_AT; view.touch = touch && !isEdit; view.dashPressed = !!input?.dashBtn.pressed;
    render(ctx, world, art, shakeCam, fx, cs ? null : input?.joy, dims.w, dims.h, view);
    if (cs) drawCutscene(ctx, art, cs, shakeCam, dims.w, dims.h);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  session = {
    stop() {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onStartKey);
      canvas.removeEventListener('pointerdown', onStartPointer);
      canvas.removeEventListener('pointerdown', onStoryPointer);
      window.removeEventListener('keydown', onStoryKey);
      accessiblePlay?.removeEventListener('click', onAccessiblePlay);
      input?.destroy();
      audio?.setMusic(null);
    },
  };
}

// The platform boots the game by calling window.run(mode); publishing bundles
// game.js into an IIFE, so run must be assigned to window explicitly.
window.run = run;
