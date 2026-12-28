# Build, test, save

## File layout to copy

| File | Job | Reuse for a new game |
|---|---|---|
| `src/data.js` | all content and cost tables | same shape, all new content |
| `src/save.js` | progress, prices, daily systems | nearly as is |
| `src/sim.js` | rules, no DOM or rendering; `guide()` and `route()` | adapt to the theme |
| `src/models.js` | `Kit`, `Batch`, toon shader, then the models | keep the top part, new models |
| `src/view.js` | scene, crowds, stacks, effects | adapt |
| `src/ui.js` | HUD, menus, `dragScroll` | keep the structure, new skin and icons |
| `src/audio.js` | music, recorded and synthesised effects | mostly as is |
| `game.js` | boot, loading screen, input, loop, edit mode | mostly as is |

Keep `src/sim.js` free of DOM and rendering. That is what lets a bot play hours of game in under a minute.

## Astrocade rules

- Call `get_game_dev_guide` first; it is the authority and may have changed since this was written.
- `window.run(mode)` with `play` and `edit`. Use `lib` for saves, leaderboard, haptics and sharing. No `localStorage`.
- Asset urls must be Astrocade CDN urls, listed in `asset_map.json`. Keep local copies in `local-assets/`, named by asset key.
- Target Chrome 80: no newer syntax or CSS without a fallback.
- `game_config.json` needs `persistent_storage_config` or the leaderboard is lost.
- If loading a save fails, that visit must never overwrite stored progress. New fields need defaults so old saves still open.

## Performance

Polar Catch draws about 300K triangles in about 53 draw calls. Treat that as the ceiling, since it has not been measured on a real phone. Instance every crowd and stack, cut scenery into tiles, use low detail for crowds, and let resolution drop automatically when frames run slow (`tune`). Compile shaders during loading.

## Test tools

Run from the repo root. Both need Node only.

```
node .claude/skills/idle-arcade-game/scripts/bot.mjs "Polar Catch" 0 2
node .claude/skills/idle-arcade-game/scripts/serve.mjs "Polar Catch"
```

- `bot.mjs <game folder> <world> <max game hours>` plays one world and prints when each pad was built, plus `STUCK` entries. It stops after 50 seconds of real time. Run worlds a few at a time rather than all at once, to spare the computer.
- `serve.mjs <game folder> [port]` serves the game with a stand-in `lib` and local assets on port 8123. Add `?fresh` for a new save, `?mode=edit` for edit mode. Run it in the background and stop it when done.
- In the served page, `auto(60, 1)` lets the bot play 60 seconds, and `__pc` exposes the save, simulation, view and UI for jumping ahead.

They expect the Polar Catch exports: `Sim(bay, emit)` with `step`, `guide`, `route`, `pads` and `k`; `save.js` with `S`, `newBay`, `newDay`, `netCap`, `autoRate`; and `window.__pc` when `window.__dev` is set. Keep those names in a new game, or adapt the scripts.

Then look, at 720x1280: loading screen, first minute, each zone, every world including night, low supply (watch for blinking for a full minute), every menu, buying, dragging lists, edit mode, an old save, and the console.

## Offline copy and saving

- `build.py` in the game folder makes `Play.html` for offline play. Do not upload it, `build.py` or `local-assets/`.
- New game: `create_game`, then `save_draft`. Large files go through `begin_upload`; delete any script that held the signed links.
- Existing game: `edit_game_file` then `save_edits` is simplest for a few small edits. Otherwise send every file, because `save_draft` removes files left out. Check sizes with `list_game_files`.
- Drafts only. Publish only when the user explicitly says so. Commit to git only when asked.
