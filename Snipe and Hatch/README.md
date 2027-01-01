# Snipe & Hatch

A portrait 3D collecting game in a chunky block style. Walk around your base, step onto the shooting range, launch into the sky, scope an animal, steer the dart through lucky dice, and hatch the egg the animal turns into. Nothing gets hurt: hits become eggs, eggs become zoo animals.

## Loop
- **Base**: a yard you walk in third person. The stick in the bottom left corner walks, a drag anywhere else turns the camera, a pinch or the mouse wheel zooms, a button jumps. On a computer the stick and jump button are hidden and a key guide shows WASD or arrows, Space, drag and scroll (Q/E also turn); any touch brings the touch controls back. Walk onto a pad to use it: the range starts a hunt, the stalls open rifles, upgrades, outfits, gift, quests and Rebirth. Stand at a zoo pen to pet, sell, or buy the next pen. Your best animal follows you.
- **Mini games**: a bridge on the left leads to an island with Target Gallery (tap targets), Clover Rain (catch what falls) and Lucky Eggs (follow the clover). Up to three stars; three stars pay about 75 seconds of zoo income and 5 clovers. The first starred round of each game every day pays double.
- **Launch**: a leap with one of three rifle tricks. A tap speeds it up.
- **Aim**: drag to move the scope, press FIRE (Space on a computer). The arrows jump between zones. A dead-centre hit is a bullseye and adds a golden die.
- **Steer**: drag while the dart flies to collect dice. From the third zone storm clouds steal a die.
- **Roll**: dice multiply into luck. Golden dice count double, rainbow dice four times.
- **Hatch**: luck decides how far the egg climbs through nine sizes (NORMAL to MYTHIC). Eight mutations multiply the value again.
- **Earn**: animals pay cash every second, also while away. The weakest one is sold when the zoo is full.
- **Grow**: 10 rifles reach 8 zones with 40 animals, 5 upgrades, 12 pens, then Rebirth (double income, more luck, one more die up to five times).

## Reasons to return
Offline earnings (2 to 12 hours), a daily gift that never resets, one wanted animal a day, rotating quests, sky events on a shared clock (100 seconds of every 4 minutes), a collection where each finished zone pays +10% for good, 8 outfits with a 3D preview before buying, daily double mini game rewards, petting zoo animals, and a leaderboard for the rarest catch ("1 in N"). No energy, no ads, nothing to buy.

## Code
- `game.js` boot, input, main loop, event wiring, edit mode.
- `src/data.js` all content and cost tables. `src/save.js` progress and economy rules. Neither touches the page, so the economy can be simulated in Node.
- `src/hunt.js` walking in the base, animals, launch, scope, dart flight, egg and reveal, and all camera work. `frame()` picks the egg camera direction that walls and trees block least; `view.cut()` skips scenery still in the way.
- `src/games.js` the three mini games. Their star scores are `MINIS` in `data.js`, the pay is `miniPay` in `save.js`.
- `src/kit.js` box geometry, the toy shader (bevels, floor tiles, glow, mutation looks, leg swing) and instancing.
- `src/creatures.js` animals from the recipes in `data.js`, eggs, ranger, rifles, dice. `src/world.js` terraces, mountains, side hills, floating islands and balloons. `src/base.js` the yard, stalls, pens, mini game island, pads and collisions.
- `src/view.js` renderer, sky, particles, menu portraits, automatic quality (steps down when the frame rate drops).
- `src/ui.js` HUD and menus. `src/audio.js` music and effects.

The `icons` image is a 4 x 4 sheet; its order is `IC` in `src/ui.js`. Progress uses `lib.saveUserGameState`; if loading fails, that visit never overwrites stored progress. `game_config.json` tunes jacket colour, luck, cash, dart speed and animals per zone. In edit mode a tap changes the outfit.

## Speed on weak phones

`View.quality` has five levels: resolution, shadow size and refresh rate, particle share, and at the lowest one a simpler shader. Levels 3 and 4 have no real shadows, only dark patches under characters and eggs. `View.tune` guesses a first level from the graphics chip, memory and cores; `View.pace` reads real frame times and drops within seconds, two levels at once when very slow. The level is saved per device as `gfx` and may climb again after a few days. A phone locked to 30 frames a second is detected and keeps its detail.

Near things are drawn first (`View.order`), the land beside the map is built in sections that are skipped out of view, and idle particles cost nothing. Long frames are split into short steps, so the game keeps its real speed.
