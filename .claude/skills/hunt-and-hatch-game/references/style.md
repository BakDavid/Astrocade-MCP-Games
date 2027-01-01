# Look, menus, sound

Contents: blocks, creatures, world, flicker, menus, art and sound.

## Blocks

- Everything is boxes from `Geo` in `src/kit.js`, merged into few meshes. No textures, no model files, so the game loads fast.
- One shader (`toyMat`) does all: soft bevel lines on box edges, floor tiles, glow, small colour differences between bricks, the mutation looks (golden, frosty, rainbow...), leg swing and scenery cutting. One shader also means one compile.
- Saturated colours, a light hemisphere, one warm sun, dark navy outlines on text. Eyes with a white glint bring blocks to life.
- It is a general toy-block look. Use no Roblox names, logos, faces or avatars.

## Creatures

Creatures are recipes in `data.js`, not code: body, legs, neck, head size, snout, ears, tail, horns, mane, pattern, glow. 40 animals come from four builders (`quad`, `bird`, `crab`, `frog`) in `src/creatures.js`. For a new theme write new builders for its body shapes, or everything looks like the same dog.

- Exaggerate the one feature that names the animal.
- Eggs take their colours from the animal, so the player can guess.
- Outfits change hat, colours and back piece; the player is seen from behind.

## World

- Each zone has its own ground, cliff, tree shape and colour (`ZONES`, `plant`). Tree kinds: leaf, acacia, coral, pine, candy, ember, crystal, star.
- Beside the map: land in sections, side hills, floating islands, balloons that drift, mountains and clouds behind. The eye must never reach an empty edge.

## Flicker

Reported twice by the user, with two separate causes:

1. **Two faces in the same plane.** Lift paths, tiles, leaves and signs at least .03 above what they lie on, more for large ground seen from afar. Layered things need a different height each. Raise the camera's near distance (.5 here) before adding offsets.
2. **Random colour per brick computed in the pixel shader.** Rounding differs between frames, so whole bricks blink. Give every corner of a brick the same seed as a vertex value and let the colour change smoothly with it, so a tiny rounding error gives a tiny change (`vS` in `kit.js`). Never feed an interpolated value into a hash.

Shadows also shimmer when their camera follows the player: move it in whole shadow pixels (`focus` in `src/view.js`).

`test.mjs "<game>" <out> flicker` finds both kinds. Run it after every scenery change and look at its pictures: thin lines along edges are normal (2 700 to 4 300 pixels per view in the reference build), a filled patch is flicker. The face list of the reference build still has small or far away entries that do not show; compare against it instead of aiming for zero.

## Menus

- Few words, no emojis. Chunky glossy buttons with a dark outline and a lower lip. All titles centred.
- Every menu has something to look at: turning rifle, outfit on a live figure, gift box, egg book.
- Outfits: tapping a card dresses the live 3D figure at once; a separate button buys. Menu figures are drawn by the same renderer (`tryOn`, `drawLive`), so there is no second WebGL context.
- Gift: a box waits on stage, a tap makes it shake, the lid flies off with rays and bits, then the reward appears. Day 7 has its own golden box. Closing early must still pay.
- A dot marks stalls where something can be bought or claimed.
- Hide the HUD that a state does not need. Aim shows only the scope, FIRE and back.

## Art and sound

- One 4 x 4 icon sheet, one splash, one thumbnail, two music loops, about 16 short effects. About 1.3 MB in total.
- Icon prompts: ask for a flat grid with plain background and equal cells, and check the order against `IC` in `src/ui.js`.
- Dice and egg sounds rise in pitch with each step. This carries the excitement more than any particle.
- Effects must be audible on phone speakers: warm and short, little deep bass.
