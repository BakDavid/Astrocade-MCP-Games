# Running well on weak phones

Contents: results, rules, no freezes, cheap drawing, light look, measuring, traps.

## Results in Reef Rumble

Processor slowed 6 times, desktop graphics card:

| | Before | After (light look) |
|---|---|---|
| Start to Play button | 5.2 s | 3.0 s |
| Worst frame when changing world | 872 to 2185 ms | 150 to 190 first, then 35 to 60 |
| Worst frame at battle start | 1480 ms | 42 to 204 |
| Triangles in a busy battle | 393K | about 160K |
| Memory for scripts | 56 MB | 63 to 88 MB (normal look up to 136) |

Memory rose because worlds are kept ready. That is the price of instant switching; watch it if worlds grow.

## No freezes

- **Slow work is a generator, run in slices.** `*warmUp` in `game.js` and `*prep` in `src/view.js` `yield` often; `work(it, ms)` runs them for a few ms per frame. The same generator runs at once behind a loading curtain.
- **Answer the tap first.** Title and dots change at once, a short veil in the world's colour closes, the world is built behind it, the veil opens (`travel`).
- **Prepare the neighbours** in spare moments, so the next tap is instant.
- **Menu pictures are drawn lazily**, a few per frame (`drawPics`), and stocked while idle (`stock`). `readyStage` draws one hidden frame so the first menu figure does not wait for its shader.
- Time veils and fades with the clock, not with frame steps, or they hang on slow phones.

## Cheap drawing

- `Batch` in `src/kit.js`: one instanced draw per creature type and clan, written straight into its buffer, uploading only the copies in use.
- Cache by world: ground texture, scenery, buildings, herds. Reuse, do not rebuild.
- Bake scenery into a few meshes and `trim()` faces that are never seen.
- Three detail levels per model (`lod`: 0 portrait, .5 battlefield, 1 weak phone).
- Never draw more dots than the screen has (`fitTo`, `resize`). This alone was 2.25 times fewer.
- Effects live in the ground shader instead of extra see-through layers.
- HUD labels move only when their position changes.

## Light look

`goLite` in `src/view.js`: simplest shapes, shadows painted on the sand instead of a shadow map, no edge smoothing, fewer particles, 30 frames a second on the map. It must still look good; check its screenshots like the normal look.

It starts at once on touch devices with 4 GB of memory or less, on two processor cores or fewer, or if a former visit needed it (`P.S.lite`). Otherwise `tune` watches frame times: lower resolution first, then the light look at the next scene change, never in mid-battle. `?lite` in the address forces it.

## Measuring

`check.mjs "<game>" <out> speed` and again with `lite`. Measure before changing anything, and after each step. Frames of ordinary taps should stay under about 60 ms at 6 times slowdown; the first of a kind may reach about 200. When a frame is slow, use Chrome's profiler before guessing: twice the cause was CSS, not 3D.

## Traps found the hard way

- **Page-wide `repeating-conic-gradient` with a mask cost 400 ms.** Paint light rays once into a small canvas and stretch it (`shine` in `src/ui.js`).
- Reading `scrollHeight` right after setting `innerHTML` forces layout; do it in the next frame.
- `Math.hypot` is slow in hot loops; use a square root helper.
- Icon sheets of 1200 px shown at 100 px waste memory. 768 px cut them by over a third.
- Preload only what the first screen needs; the rest after Play.
