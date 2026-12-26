# Yokai Blade: Shattered Seals

A portrait-first 2D blade-ring survival brawler with a Japanese-folklore cartoon cast and a wordless four-province arc. Play as a masked guardian; collect floating blades, dash through yokai, challenge rival swordsmen, and defeat regional warlords. Boss victories trigger a visual finisher, light one of four seal icons, and change the arena. There is no game over: falling costs some blades, but you respawn nearby in the same region with a recovery window.

## Gameplay
- Move: WASD / arrows, or the static joystick at bottom-left. Touch anywhere in the left ~60% of the screen drives it. Dash: Space / Shift / J, or the bottom-right button. A dash is a 0.18s invulnerable burst at 1100px/s; it costs stamina and the bar/button shows recharge.
- The world wraps around (WORLD_SIZE 3840), the camera follows smoothly, and the arena streams its floor tiles and decorations. Camera zoom eases outward as the blade ring grows and inward if many blades are lost. Enemies and pickups are recycled/capped to keep the simulation light.
- Your gold blade ring starts with `blades.count`; blades have stable slots and redistribute evenly when gained or broken. Max player blades: 60. A clash breaks both blades, while a blade that touches a body deals damage.
- Pick up floating blade bubbles to grow your ring. Defeated enemies drop surviving blades and a bonus. Four blade rarities range from common to mythic; crates and piñatas can hold high-tier blades. Timed speed, damage, and regeneration power-ups appear around the arena; their active timers are shown in the HUD.
- Enemies chase and fight: quick oni, swift kitsune spirits, and sturdy kappa guardians. Rival shinobi, samurai, kunoichi, and a clockwork tanuki ronin also collect blades; they hunt once armed enough.
- Four regional warlords: the Oni Shogun, Frost Oni General, Jade Sand Dragon, and Ember Dragon Warden. Bosses stalk, wind up, charge, summon minions, and regrow blades. The HUD shows boss countdown/health; concise callouts flag boss entry, awakening, piñatas, rare drops, danger, and respawns.
- Region order: Sakura Shrine → Frost Moon Pass → Jade Dragon Dunes → Ember Sky Forge. Play begins immediately—there is no intro cutscene. Each regular warlord can be defeated, then returns awakened 45s later in the same biome; defeating its awakened form completes the region and triggers a five-slash finisher.
- The first warlord arrives after 180s; later warlord cycles arrive 240s after each region clear, with the awakened return 45s after the first form falls. Enemy pressure ramps gently every 120s within a region and resets for the next biome, while boss progression is preserved. Death keeps you in your current region, leaves dropped blades nearby, and grants a longer peace window; each new biome starts with a brief safe period.
- HUD: blade count, survival time, kills, minimap, a labeled boss countdown/health tracker, four seal icons, active power-up timers, and brief action callouts. Touch and keyboard controls are supported. Desktop players get a compact control hint at start and again after a long idle; it hides as soon as they move.

## Code structure
- `index.html` — SEO/social metadata, author, semantic title, accessible instructions/start control, and live announcer.
- `game.js` — entry point; assigns `window.run`, coordinates loading, play/edit modes, input, rendering, story and boss cutscenes, sound, and haptics.
- `src/sim.js` — pure simulation: movement, spawning, enemies, clashes, damage, blade pickups, timed power-ups, bosses, and area transitions.
- `src/blades.js` — pure radial ring system, slot distribution, segment math, and tiers.
- `src/difficulty.js` — pure difficulty curve and enemy selection.
- `src/biomes.js` — four region palettes, terrain, yokai looks, and warlord data.
- `src/story.js` — pure visual chapter data and seal progression.
- `src/storyView.js` — regional sigils, awakened-boss echo, and seal icons.
- `src/cutscene.js` — boss-finisher timeline and chapter reveals.
- `src/render.js` — canvas renderer; baked art, tiled floors, front-facing character art, blades, power-up badges, HUD, desktop controls hint, and minimap.
- `src/zoom.js` — pure blade-count-to-camera-zoom curve.
- `src/assets.js` — first-screen image set and deduplicating on-demand loader; later biomes, bosses, rivals, and props stream in only when needed.
- `src/loading.js` — animated title/loading screen; the Play gate waits for core visuals while audio preloads after the first gesture.
- `src/input.js`, `src/effects.js`, `src/audio.js`, `src/bladeArt.js` — controls, particles, Web Audio, and procedural blade visuals.
- `game_config.json` — creator-facing gameplay defaults; edit mode previews without running combat.
- `asset_map.json` — front-facing outlined cartoon hero, yokai/warlords and rivals, environments, props, and audio assets; obsolete side-facing art was removed.
- `tests/*.test.mjs` — pure logic tests. Run with `for f in tests/*.mjs; do node "$f"; done`.
