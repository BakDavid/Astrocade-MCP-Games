---
name: lane-battle-game
description: Build or extend a polished portrait 3D lane shooter / crowd battle game for Astrocade in the style and progression of Hold the Bridge - drag an auto-firing squad between lanes, grow it through gates, free weapon statues, hold off a marching horde, pick rank-up perks, beat bosses across worlds of levels. Use whenever the user wants a level-based action game, crowd runner, gate or "+2 / x2" game, horde or wave shooter, last-war style ad game or boss battler, asks for something "like Hold the Bridge" or "in that style", or wants its menu, level select, upgrades, chests, hero and weapon cards, costumes, daily gift, missions, endless mode, difficulty curve or bosses in another game, even if they only name one of those parts. For two bases or clans fighting each other use base-battle-game; for walk-around idle, tycoon or shop games use idle-arcade-game instead.
---

# Lane battle game (the Hold the Bridge formula)

Hold the Bridge is the reference build, in `Hold the Bridge/` at the repo root. Its code is the source of truth: read it, reuse it, and trust it over the numbers quoted here if they differ. Also follow `AGENTS.md`.

What makes it work: every second is a choice between growing, arming and surviving; every battle ends with something won; and there is always a next thing in sight.

## What to read

| When | Read |
|---|---|
| Designing lanes, enemies, waves, bosses, difficulty | `references/battle.md` |
| Designing levels, upgrades, cards, chests, return systems | `references/progression.md` |
| Menus, HUD, models, costumes, image and sound prompts | `references/style.md` |
| Reusing code, testing, speed on old phones, saving drafts | `references/build.md` |

For a new game read all four. For one part, such as "give my game that menu", read only the matching file and carry over that part.

## Workflow

1. **Fix the theme in one line** and map it: who the squad is, what the three lanes are, what marches at them, what the statues hold. If the user shared a video, study it first. Ask only if there is no theme at all.
2. **Make a new folder.** Never build over Hold the Bridge or another game.
3. **Give it its own identity.** Reuse the systems, not the content: new setting, characters, palette, enemies, bosses, key art and music, plus at least one mechanic the theme makes possible. Renaming soldiers is not a new game.
4. **Write the rules first**, free of DOM and rendering, and let the bot play them.
5. **Build the look and menus**, then play at 720x1280 and read the screenshots critically.
6. **Run the checklist**, fix, repeat.
7. **Save a private draft** and give the user the link. Publishing needs their explicit approval every time.

## Checklist: what the user already had to correct once

**Battle**
- Levels last minutes, not seconds: 6 or 7 growing waves.
- Every big enemy attacks when it arrives. Club giants and world bosses both charge and hit the squad up close, with a clear warning first.
- A strong, upgraded squad must still be pushed. Check late upgrades, not just a fresh save.
- Costs rise in even steps. An easy first statue followed by a 1000-damage one is a wall. Fill the gap with small boosts.
- Gates favour the player: generous contact, no unlucky near misses.
- Anything the player must shoot needs a clear line of fire for long enough to finish it. Leave empty space in front of it, and carry progress over if it is missed.
- Every lane layout is checked with every hero skill and gadget, so each finds its targets.
- Statues, gates and other key pieces are visible from level 1.

**First minute**
- A new player taps Play and is in level 1 at once, with enemies on screen and the squad firing. No menu, pop-up or daily gift first. Returning players get the home screen.
- After loading, wait on a Play button. That tap also unlocks sound.

**Menus**
- Few words. No emojis, and no arrow icons on ordinary buttons. World switching is the exception: big arrow buttons, because dots alone are hard to see.
- Chunky, glossy, layered buttons and panels. Side icons sit on real button bases so they stand out from the scene.
- Showpieces, never plain lists: rank-up cards, weapon rack, costume stage, chest opening, daily gifts, endless page.
- No large empty areas, no oversized modals, all titles centred.
- Pages scroll by dragging with a mouse as well as a finger. A drag never presses what is under it.
- Costumes change the silhouette: headgear, outfit and a back piece, since the squad is seen from behind. A colour swap is not a costume. Show locked ones clearly so players want them.

**Finish**
- Detailed sculpted characters. Bosses have their own look, attacks and death animation.
- Sounds that are warm and punchy on phone speakers.
- Control tips for both PC and touch, matching the input in use, gone after the first move.
- Runs on older phones by lowering detail automatically.

## Be honest about what is known

Balance comes from bots, checks from headless Chrome on one PC. There are no retention figures and no real phone tests yet. If the user has real numbers from Astrocade, let those override this skill and update it.

When you finish, say plainly what was not tested.
