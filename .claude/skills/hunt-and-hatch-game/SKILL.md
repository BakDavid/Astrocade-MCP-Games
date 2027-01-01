---
name: hunt-and-hatch-game
description: Build or extend a polished portrait 3D collecting game for Astrocade in the style and progression of Snipe & Hatch - walk a character around a blocky 3D base, step on a pad to launch into a hunt, aim and steer a shot through luck multipliers, then watch an egg grow and hatch into a creature that earns cash in your zoo. Use whenever the user wants a sniping, fishing, digging, throwing, catching, pet, egg hatching, gacha or "1 in N" luck game, a Roblox-style blocky look, a walkable 3D hub, asks for something "like Snipe & Hatch", or wants its third-person camera, touch and PC controls, mini games, reveal camera, outfit preview, gift opening, rebirth, sky events, flicker fixes or automatic low-end phone quality in another game, even if they only name one part. For serving or pad-building tycoons use idle-arcade-game; for squads against hordes lane-battle-game; for two bases fighting base-battle-game.
---

# Hunt and hatch game (the Snipe & Hatch formula)

Snipe & Hatch is the reference build, in `Snipe and Hatch/` at the repo root. Its code is the source of truth: read it, reuse it, and trust it over the numbers quoted here if they differ. Also follow `AGENTS.md`.

What makes it work: a round takes about 20 seconds, skill feeds luck, luck is shown growing on screen before the answer is known, and every result stays in the base as something that walks around and pays.

## What to read

| When | Read |
|---|---|
| Designing the base, controls, hunt, reveal, mini games, cameras | `references/play.md` |
| Designing luck, costs, collection, rebirth, reasons to return | `references/progression.md` |
| Block models, world, menus, image and sound prompts, flicker | `references/style.md` |
| Reusing code, weak phones, testing, saving drafts | `references/build.md` |

For a new game read all four. For one part, such as "give my game that camera", read only the matching file and carry over that part.

## Workflow

1. **Fix the theme in one line** and map it: what is hunted, with what tool, what flies or sinks, what multiplies luck on the way, what the catch turns into, where it lives. If the user shared a video, study it first. Ask only if there is no theme at all.
2. **Make a new folder.** Never build over Snipe & Hatch or another game.
3. **Give it its own identity.** Reuse the systems, not the content: new setting, creatures, tool, palette, base layout, key art and music, plus at least one mechanic the theme makes possible. Animals renamed to fish is not a new game. Take no names, characters or logos from the game in the video.
4. **Write content and economy first** (`data.js`, `save.js`, free of DOM and rendering) and let the bot play them.
5. **Build base, hunt and reveal**, then menus. Play at 720x1280 and read the screenshots critically.
6. **Run the checklist and the scripts**, fix, repeat.
7. **Save a private draft** and give the user the link. Publishing needs their explicit approval every time.

## Checklist: what the user already had to correct once

**Base**
- The base is a real 3D place where the player walks a character. Not a menu drawn over a scene. The hunt starts by walking to it.
- The map has no bare sky at its sides: land, hills, water, floating islands, something moving.
- Mini games live in the base and pay both cash and the premium currency.

**Controls**
- Touch: joystick in the bottom left corner, a drag anywhere else turns the camera, pinch zooms. Jump and the other action button are about as big as the joystick.
- PC: no joystick and no jump button. Show a small key guide instead (move, jump, turn, zoom). The mouse wheel zooms. Any touch brings the touch controls back.

**Moments**
- Nothing blocks the camera during the reveal, for any size, in any spot.
- The launch is a show: the character flips and juggles the tool, with several variants. A tap speeds it up.
- The daily gift is opened, not just claimed: box, tap, shake, burst, reward.
- Outfits can be tried on in 3D before buying.

**Finish**
- No flickering surfaces, on the ground, on trees or in mini games, while the camera moves.
- Runs on weak phones by choosing its own detail level, and remembers it.

## Be honest about what is known

Balance comes from a bot, speed and looks from headless Chrome on one PC. As of 31 December 2026 the game is an unpublished draft: no player figures, no real phone tests. If the user has real numbers, let those override this skill and update it.

When you finish, say plainly what was not tested.
