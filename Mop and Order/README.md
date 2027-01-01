# Mop & Order

Portrait 3D cleanup game. Drive to silly crime scenes, mop up the goo, haul trash to the dumpster, find three clues and lock up the culprit.

- Touch: joystick bottom left, drag elsewhere turns the camera, pinch zooms. PC: WASD, Space for Frenzy, drag and wheel.
- 10 places, 30 cases that each have their own floor plan, surroundings and time of day; belts, ice, bumpers and teleporters; 10 tools, 8 upgrades, 18 pals, 8 outfits, franchises.
- Every case has three stars: finish, beat the clock, find all clues.
- All luck features (crates, wheel, double or nothing) use game money only and show their odds.

## Files
- `game.js` start-up, input, main loop, events
- `src/data.js` places, cases, prices, odds
- `src/save.js` progress and economy rules
- `src/play.js` player, mop, trash, clues, pals, surprises, camera
- `src/dirt.js` the goo layer that is really wiped away
- `src/levels.js`, `src/plans.js` 30 floor plans, one per case, and what surrounds each
- `src/props.js`, `src/scenery.js`, `src/models.js` furniture, outdoor scenery, characters
- `src/kit.js`, `src/view.js` mesh tools, renderer, particles, automatic quality
- `src/ui.js`, `src/audio.js` menus and sound

Leaderboard score: total area cleaned.
