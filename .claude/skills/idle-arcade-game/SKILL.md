---
name: idle-arcade-game
description: Build or extend a polished portrait 3D arcade-idle game for Astrocade in the style and progression of Polar Catch - walk, gather, process, serve, collect cash, stand on pads to build, hire helpers, open zones, sail to new worlds. Use whenever the user wants a new idle, tycoon, "my mini mart"-type, stacking, serving or cooking game, asks for something "like Polar Catch" or "in that style", wants a new theme on the same formula (farm, bakery, mine, space...), or wants Polar Catch's look, pads, workshop, outfits, daily rewards or pacing in another game, even if they never say "idle".
---

# Idle arcade game (the Polar Catch formula)

Polar Catch is the reference build, in `Polar Catch/` at the repo root. Its code is the source of truth: read it, reuse it, and trust it over the numbers quoted here if they differ. Also follow `AGENTS.md`.

The goal is long sessions and return visits earned by constant visible progress. There is no energy, no timer that blocks play and no punishment for missing a day.

## What to read

| When | Read |
|---|---|
| Designing the loop, costs, zones or return systems | `references/progression.md` |
| Drawing anything, writing UI, prompting for art or sound | `references/style.md` |
| Writing or reusing code, testing, saving to Astrocade | `references/build.md` |

For a new game read all three. For a small change read only the matching one.

## Workflow

1. **Fix the theme in one line** and map it to the formula: what is gathered, where, what it becomes, who queues for it, what carries the player to the next world. Ask only if the user gave no theme at all. If they shared a video, study it first.
2. **Make a new folder** for a new game. Never build over Polar Catch or another game.
3. **Give it its own identity.** Reuse the systems, not the content: new setting, characters, palette, creatures, names, key art, music, and at least one mechanic the theme makes possible. A reskin with fish renamed to carrots is a failure, because players who saw the first game will notice at once.
4. **Write the rules first**, free of DOM and rendering, then let the bot play them. Pacing problems are cheap to fix now and expensive once the art is in.
5. **Build the look and the UI**, then play it in the browser at 720x1280 and read the screenshots critically.
6. **Run the checklist below**, fix what fails, and repeat.
7. **Save a private draft** and give the user the link. Publishing needs their explicit approval every time.

## Checklist: what the user already had to correct once

These came from the user's own playtest of Polar Catch. Get them right the first time.

- **One grid.** Pads, belts, counters, trays, fences and gates are square to the base and share lines. Do not rotate pads toward the camera.
- **Nothing blinks.** When supply runs low, amounts hover between 0 and 1. Items must physically travel along belts, stacks must ease up and down with a short hold before shrinking, and stations must slow down rather than stop and start.
- **Close camera.** The captain and the stacks should be big on a phone. If in doubt, move closer.
- **Plenty of zones.** Several distinct areas per world, each with its own look and a reason to go there, not just a second copy of the first.
- **A showpiece upgrade menu**, never a plain list: live rotating character on a stage, illustrated cards, before and after values, a visible reaction to buying.
- **Outfits worth wanting.** Detailed silhouettes with their own hat, colours and trail, in rarity tiers, some bought and some earned.
- **Loading screen** with key art and a real progress bar, then a Play button. That tap also unlocks sound.
- **Designed ground markings.** Stitched plates with coloured corners, worn paths, planks at gates. No plain lines or circles.
- **Show capture progress.** Anything that takes more than an instant to catch gets its own small bar above it that drains while the net holds on and refills if it escapes.
- **HUD elements that follow something never jump.** If script places an element with `transform`, a CSS animation on that same element overrides it. Animate its children instead, and test the full-load state while moving.
- **Drag scrolling in menus** with a mouse as well as a finger. A drag must never press the button beneath it.

## Be honest about what is known

The pacing numbers come from a bot that plays perfectly; real players take longer. Nothing here is backed by retention data yet. If the user has real figures from Astrocade (session length, return rate), let those override this skill and update it.

When you finish, say plainly what was not tested, such as a real phone, sound by ear, or running inside Astrocade.
