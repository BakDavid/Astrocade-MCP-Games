# Build, test, save

## Files to copy

| File | Job | Reuse |
|---|---|---|
| `src/data.js` | content, curves, level generator | same shape, new content |
| `src/save.js` | progress, stats, chests, missions | nearly as is |
| `src/sim.js` | rules, no DOM or rendering | adapt |
| `src/sculpt.js` | character sculptor, `simplify`, `bake` | as is |
| `src/models.js`, `src/boss.js` | characters, gear, scenery, boss rig | keep structure, new models |
| `src/view.js` | scene, crowds, effects, quality steps, portraits | adapt |
| `src/ui.js`, `index.html` | menus, HUD, CSS kit, drag scrolling | keep structure, new skin |
| `src/audio.js`, `game.js` | sound; boot, input, loop, rewards | mostly as is |

Keep `src/sim.js` free of DOM and rendering; that is what lets bots play whole campaigns.

## Astrocade rules

- Call `get_game_dev_guide` first. It is the authority and may have changed.
- `window.run(mode)` with `play` and `edit`. Use `lib` for saves, leaderboard and haptics. No `localStorage`.
- Frame 720x1280. Target Chrome 80: no CSS `inset`, `aspect-ratio` or flex `gap`; no `replaceAll`, `.at()`, `??=` or canvas `roundRect`.
- Asset urls must be Astrocade CDN urls listed in `asset_map.json`; keep copies in `local-assets/` named by key.
- `game_config.json` must include `persistent_storage_config` or the leaderboard is lost.
- If loading a save fails, that visit must never overwrite stored progress. New fields need defaults.

## Speed on older phones

Six quality steps (`STEPS` in `src/view.js`) set resolution, shadows, how near detailed models are used, effects and model detail. `firstStep` guesses from the device, `bench` times real frames behind the loading screen, `pace` steps down during play. Swap models only between fights, or play stutters. Put `#q0` (best) to `#q5` (lightest) on the address to force a step.

Reference: about 600 to 780K triangles in a very busy scene at the best step, 215 to 280K at the lightest. Everything in a crowd is instanced and scenery is merged. Compile and warm up before the first fight.

## Test tools

Run from the repo root. Node 22 or newer; the browser scripts also need Chrome (set `CHROME` if it is elsewhere) and a built `Play.html`.

```
node .claude/skills/lane-battle-game/scripts/bot.mjs "Hold the Bridge" levels 1,8,20 1 .75 3
node .claude/skills/lane-battle-game/scripts/bot.mjs "Hold the Bridge" campaign .75 50
node .claude/skills/lane-battle-game/scripts/play.mjs "Hold the Bridge" <output folder>
```

- `bot.mjs <game> levels <list> [upgrade multiplier] [skill] [tries]` plays chosen levels with ordinary upgrades for that level. Use a multiplier of 1.6 to check that strong players are still pushed.
- `bot.mjs <game> campaign [skill] [seconds]` plays from level 1, buying upgrades as it goes, and stops after that many seconds of real time (default 50). A full campaign takes 2 to 3 minutes: pass 240 and run it in the background.
- `play.mjs <game> <output folder>` opens a fresh save in Chrome, checks that Play drops straight into level 1, takes screenshots of the first seconds, home, each menu page and one battle per world, and lists errors.

They rely on these names: `data.js` with `makeLevel`, `LANE`, `UPGRADES`, `WEAPONS`, `HEROES`, `WORLDS`, `rng`, `upCost`, `clearCoins`, `heroPassive`; `Sim` with `step`, `choices`, `perk`, `nextWave`, `useSkill`; and `window.__game`. Keep the names, or adapt the scripts.

Reading the results: in Hold the Bridge the bot with ordinary upgrades loses some single levels (level 20, for example, lost 2 of 2) yet clears them in a campaign within a few tries. Judge walls by the campaign, and use `levels` to compare before and after a change.

After a balance change run both skills (.75 and .45) and the affected layout. After a look change open the screenshots and judge them; no errors does not mean it looks good. Also test pause, losing, reload with an old save, edit mode, and skills in every layout.

## Offline copy and saving

- `python build.py` in the game folder makes `Play.html`. It uses `build-local.py` at the repo root and a local copy of Three.js from another game folder, so check both paths when copying. Never upload `Play.html`, `build.py` or `local-assets/`.
- New game: `create_game`, then `save_draft`. For a full save call `begin_upload` for every file with its exact byte size, send the files to the returned addresses, then `save_draft` with the ids, `game_config.json` inline and the last `sync_token`. Ids last 15 minutes. `save_draft` removes files that are left out.
- Few small edits: `edit_game_file` then `save_edits`.
- Drafts only. Publish only when the user explicitly says so. Commit to git only when asked.
