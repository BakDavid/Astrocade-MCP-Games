# Code, weak phones, tests, saving

Contents: files, Astrocade rules, weak phones, tests, test traps, saving.

## Files to copy

| File | Job | Reuse |
|---|---|---|
| `src/kit.js` | box geometry, shader, instanced `Herd` | as is |
| `src/view.js` | renderer, quality, particles, menu figures | mostly as is |
| `src/save.js` | progress and economy rules | keep shape |
| `src/data.js` | all content and numbers | same shape, new content |
| `src/hunt.js` | states, movement, cameras | adapt |
| `src/base.js`, `src/world.js`, `src/creatures.js` | places and models | keep structure, new models |
| `src/games.js` | mini games | adapt |
| `src/ui.js`, `index.html` | HUD, menus, CSS | keep structure, new skin |
| `src/audio.js`, `game.js` | sound; boot, input, loop | mostly as is |

Keep `data.js` and `save.js` free of DOM and rendering; the bot depends on it.

## Astrocade rules

- Call `get_game_dev_guide` first. It is the authority and may have changed.
- `window.run(mode)` with `play` and `edit`. Saves, leaderboard and haptics through `lib`. No `localStorage`.
- Frame 720 x 1280. Three.js r160 as a global.
- Asset urls must be Astrocade CDN urls in `asset_map.json`; keep copies in `local-assets/` named by key.
- `game_config.json` must include `persistent_storage_config` or the leaderboard is lost.
- If loading a save fails, that visit must never overwrite stored progress. New fields need defaults.

## Weak phones

`View` in `src/view.js` has five levels:

| Level | Resolution | Shadows | Particles |
|---|---|---|---|
| 0 | up to 1.5 | 2048 | all |
| 1 | 1 | 1024 | all |
| 2 | .8 | 1024, every second frame | 70% |
| 3 | .7 | dark patches only | 50% |
| 4 | .55 | dark patches, simple shader | 35% |

- **Start with a guess** (`tune`): graphics chip name, memory, cores. Starting high and stepping down slowly gives the weakest phones the worst first minute.
- **Correct it quickly** (`pace`): median real frame time over 1.2 seconds. Over 24 ms drops one level, over 50 ms drops two. The median ignores single hiccups.
- **Detect a 30 fps lock.** Some phones and battery savers cap at 30. If a drop does not change a time near 33 ms, restore the detail and stop.
- **Remember** the level per device in the save, with the date; allow climbing again after three days. One save can be used on several devices, so store a device key.
- **Keep the game's speed**: allow frames up to .12 s and split them into steps of .05 s or less. Capping dt instead makes slow phones play in slow motion.
- **Draw less**: near things first (`renderOrder`), scenery beside the map in sections so those out of view are skipped, faces that can never be seen dropped (`Geo.away`), shadows not redrawn every frame, idle particles skipped.

Measured with a software graphics driver, ms per frame: lowest level 110 to 150 before, 66 to 79 after; top level 324 to 715 before, 230 to 274 after. Triangles at the top level 109 to 134K before, 71 to 102K after. Processor slowed six times: start in 1.2 to 1.4 s. The numbers compare builds; they do not predict a phone.

## Tests

From the repo root, Node 22 or newer. Browser tests need Chrome (set `CHROME` if it is elsewhere).

```
node .claude/skills/hunt-and-hatch-game/scripts/bot.mjs "Snipe and Hatch" 4 .7
node .claude/skills/hunt-and-hatch-game/scripts/test.mjs "Snipe and Hatch" <output folder> play
node .claude/skills/hunt-and-hatch-game/scripts/test.mjs "Snipe and Hatch" <output folder> speed
node .claude/skills/hunt-and-hatch-game/scripts/test.mjs "Snipe and Hatch" <output folder> flicker
```

- `play`: fresh save, a whole hunt with real input, PC and touch controls, menus, mini games, egg camera in random spots; screenshots and errors.
- `speed`: ms per frame for each level in several places without a graphics card, and the level picker with made-up frame times.
- `flicker`: overlapping faces in the scenery, and pixels that jump while the camera moves a hair. Saves pictures with the bad spots marked.

`serve.mjs "<game>" [port]` serves the game with a stand-in `lib`; `?fresh` starts a new save, `?mode=edit` opens edit mode. The tests start it themselves.

They rely on `window.__g` (set in `game.js` when `__dev` is on) and on the names in the reference build. Keep the names or adapt the scripts.

No errors does not mean it looks good: open the screenshots. Also check losing a shot, a full zoo, rebirth, closing the gift early, an old save and edit mode.

## Test traps

- Do not run more than two browsers at once; frame rates become fiction.
- Freeze the loop and the level picker before comparing pictures, or the level changes in between.
- `__g.freeze()` stops the loop; move time with `__g.tick(1/60)`.

## Saving

- `python build.py` in the game folder makes `Play.html` for offline play. It uses `build-local.py` at the root and a local Three.js from `Master Thief 3D/`. Never upload `Play.html`, `build.py`, `local-assets/` or bot files.
- `save_draft` needs **every** source file each time; a missing one is refused or removed. `asset_map.json` and `game_config.json` keep their saved content if left out.
- Call `begin_upload` for each file with its exact byte size, then send them from the game folder with `python ../.claude/skills/hunt-and-hatch-game/scripts/upload.py <session transcript .jsonl>`, then `save_draft` with the ids and the last `sync_token`. Ids last 15 minutes: if a break came in between, start the uploads again. Check with `list_game_files`.
- Drafts only. Publish only when the user explicitly says so. Commit to git only when asked.
