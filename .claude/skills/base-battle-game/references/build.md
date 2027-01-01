# Build, test, save

## Files to copy

| File | Job | Reuse |
|---|---|---|
| `src/data.js` | creatures, types, powers, champions, worlds, cards, curves | same shape, new content |
| `src/sim.js` | rules and rival AI, no DOM or drawing | adapt |
| `src/save.js` | progress, rewards, missions | nearly as is |
| `src/kit.js` | shape builder, toon shader, instanced `Batch` | as is |
| `src/models.js` | creatures, champions, buildings, scenery | keep structure, new models |
| `src/view.js` | world, crowds, effects, finale, light look, portraits | adapt |
| `src/ui.js`, `index.html` | menus, HUD, CSS | keep structure, new skin |
| `src/audio.js`, `game.js` | sound; boot, input, loop, tutorial, world switching | mostly as is |

Keep the leaderboard entry in `game_config.json` and give the new game its own.

## Astrocade rules

- Call `get_game_dev_guide` first. It is the authority and may have changed.
- `window.run(mode)` with `play` and `edit`. Use `lib` for saves, leaderboard and haptics. No `localStorage`.
- Frame 720x1280. Target Chrome 80: no CSS `inset`, `aspect-ratio` or flex `gap`; no `replaceAll`, `.at()`, `??=`, `||=` or canvas `roundRect`.
- Asset urls must be Astrocade CDN urls listed in `asset_map.json`; keep copies in `local-assets/` named by key.
- If loading a save fails, that visit must never overwrite stored progress. New fields need defaults.

## Test tools

Run from the repo root. Node 22 or newer; `check.mjs` also needs Chrome (set `CHROME` if it is elsewhere) and starts its own local server from the idle-arcade-game skill.

```
node .claude/skills/base-battle-game/scripts/bot.mjs "Reef Rumble" mix .7 1
node .claude/skills/base-battle-game/scripts/bot.mjs "Reef Rumble" crab .7 1
node .claude/skills/base-battle-game/scripts/check.mjs "Reef Rumble" <output folder> novice
node .claude/skills/base-battle-game/scripts/check.mjs "Reef Rumble" <output folder> tour lite
node .claude/skills/base-battle-game/scripts/check.mjs "Reef Rumble" <output folder> speed lite
```

- `bot.mjs <game> mix|<creature> [skill] [seed] [seconds]` plays the campaign with the rules alone and prints tries per level (X: not beaten in 8). Run mix and each starting creature at the same time and compare. A result ending in `timecap` stopped early: give it more seconds.
- `check.mjs ... novice` opens a fresh save and does only what the hand shows, with real presses, for battles 1 to 3. It fails if a lesson is not learned or battle 1 is lost.
- `check.mjs ... tour` plays every world with every power and champion, builds, upgrades and swaps, then checks win, loss and each page, with screenshots.
- `check.mjs ... speed` prints the slowest frames of each tap and the load of a busy battle. Run it alone; other work on the PC spoils the numbers.

They rely on these names: `data.js` with `UNITS`, `UK`, `TYPES`, `TK`, `SPELLS`, `SK`, `CHAMPS`, `REEFS`, `PER`, `LEVELS`, `UPS`, `makeLevel`, `mercyAt`, `drawCard`; creatures called `crab` and `turtle` in the tour's build test; `Sim` with `step`, `cast`, `callChamp`, `build`, `upgrade`, `swap`; `window.__rr` in `game.js`; element ids `play`, `hand`, `panel`, `shade`, `page`, `back`, `fight`. Keep the names, or adapt the scripts.

Open the screenshots and judge them; no errors does not mean it looks good. Also test by hand: pause, edit mode, reload with an old save, music over several minutes.

## Offline copy and saving

- `python build.py` in the game folder makes `Play.html`. It uses `build-local.py` at the repo root and a local Three.js from another game folder. Never upload `Play.html`, `build.py` or `local-assets/`.
- New game: `create_game`, then `save_draft`. For a full save call `begin_upload` for every file with its exact byte size, send the files, then `save_draft` with the ids and the last `sync_token`. Ids last 15 minutes. `save_draft` removes files that are left out, except `game_config.json` and `asset_map.json`, which keep their saved content.
- Few small edits: `edit_game_file` then `save_edits`.
- Drafts only. Publish only when the user explicitly says so. Commit to git only when asked.
