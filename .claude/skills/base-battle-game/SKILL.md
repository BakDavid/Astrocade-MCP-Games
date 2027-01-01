---
name: base-battle-game
description: Build or extend a polished portrait 3D base-versus-base battle game for Astrocade in the style and progression of Reef Rumble - two clans face each other, nests hatch armies by themselves, the player builds, upgrades and swaps buildings, casts powers, calls a champion, picks upgrade cards and blows up the rival castle, across worlds of levels plus a league. Use whenever the user wants a 1v1 clan or tribe battle, castle or base battle, auto-battler, tug of war, tower rush, spawner or "Tribal Clash" / clash style game, asks for something "like Reef Rumble" or "in that style", or wants its counter types, adapting rival AI, first-battle tutorial hand, slow-motion castle explosion, browsable world map, champions and powers page, or its low-end phone optimisation in another game, even if they only name one of those parts. For dragging a squad between lanes against a horde use lane-battle-game; for walk-around idle, tycoon or shop games use idle-arcade-game.
---

# Base battle game (the Reef Rumble formula)

Reef Rumble is the reference build, in `Reef Rumble/` at the repo root. Its code is the source of truth: read it, reuse it, and trust it over the numbers quoted here if they differ. Also follow `AGENTS.md`.

What makes it work: armies march by themselves, so the player's job is decisions - what to build, what counters the rival, when to cast. The rival answers back, so no single trick wins for long.

## What to read

| When | Read |
|---|---|
| Rules, counters, rival AI, maps, difficulty, tutorial | `references/battle.md` |
| Levels, cards, upgrades, league, return systems, menus | `references/progression.md` |
| Models, buildings, finale, UI, music and sound | `references/style.md` |
| Smooth running on weak phones | `references/speed.md` |
| Reusing code, test tools, saving drafts | `references/build.md` |

For a new game read all five. For one part, such as "make my game run on old phones", read only the matching file and carry over that part.

## Workflow

1. **Fix the theme in one line** and map it: who the two clans are, what hatches them, what the base is, what lies between. If the user shared a video, study it first. Take the loop, never its characters, names or sounds.
2. **Make a new folder.** Never build over Reef Rumble or another game.
3. **Give it its own identity**: new setting, creatures, palette, buildings, powers, champions, key art and music, plus at least one mechanic the theme makes possible. Renamed crabs are not a new game.
4. **Write the rules first** (`src/sim.js`, no DOM or drawing) and let `bot.mjs` play them, spam against mix.
5. **Build the look and menus**, then play at 720x1280 and read the screenshots critically.
6. **Build for weak phones from the start** (`references/speed.md`). Adding it later meant rewriting the drawing code.
7. **Run the checklist and all three modes of `check.mjs`**, fix, repeat.
8. **Save a private draft** and give the user the link. Publishing needs their explicit approval every time.

## Checklist: what the user already had to correct once

**Battle**
- Spamming one unit must not win. It did in the first version ("too easy, I can spam the same units and win always"). Counters, crowding and an adapting rival fixed it.
- Bases, nests and towers are told apart at a glance by shape, material and badge, never only by clan colour.
- The rival castle falls in a slow-motion explosion, not a plain pop.

**First minutes**
- A new player taps Play and is in battle 1 at once.
- A hand shows each action the first time: build, power, upgrade; then counters in battle 2 and the champion in battle 3. It must agree with the game's own advice arrows.
- After any change to a panel or button the hand points at, run `check.mjs novice`. Adding "Change to" to the nest panel silently broke the upgrade lesson: the hand pointed at the wrong button.

**Menus**
- Everything that matters fits on one screen. The user did not know there were more abilities until they scrolled. If a page must continue, show a bouncing arrow at the bottom.
- Daily gifts and missions are designed pages, not plain lists.
- Design through layout. Do not add a painted background to a page unless asked.
- Players can browse locked worlds and see what they unlock. A control that looks clickable must do something.
- Moving between worlds is smooth: no frozen frame.

**Sound**
- Menu music loops without a gap or stop.
- Sounds heard often (build, upgrade) are short, soft knocks. A brass fanfare on every upgrade was rejected.

**Finish**
- Runs on low-end phones, with a light look that turns on by itself.

## Be honest about what is known

Balance comes from bots and speed from a slowed-down desktop browser. The user confirmed that the optimised draft "runs smoothly" on their own phone, model unknown. There are no low-end device tests and no retention figures yet. If the user has real numbers from Astrocade, let those override this skill and update it.

When you finish, say plainly what was not tested.
