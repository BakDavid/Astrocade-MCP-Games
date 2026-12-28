# Style

Contents: the look, models, camera and light, ground, UI, motion, outfits, image prompts, sound.

## The look

Chunky toon 3D: rounded simple shapes, a thick dark navy outline on everything, bright saturated colours, soft warm light, dense lively crowds. Outline colour is `#1d2a4a`, used in the 3D scene and as UI borders, which is what ties the two together. Use dark navy, never pure black.

Each world picks a small palette: two water or terrain blues, a snow or ground tone, a warm floor, and one strong coat colour for the crowd so it reads as a mass. Warm working areas against cool surroundings pull the eye to where the action is. Pick a new palette for a new theme; keep the outline logic and the warm against cool contrast.

## Models

Everything is built in code from merged primitives (`Kit` in `Polar Catch/src/models.js`), so there are no model downloads.
- Characters are chibi: big head, short limbs, readable hat silhouette, mitten hands, a small backpack.
- Layer details: trim, belt, pockets, buttons, boots, scarf. This is what separates "polished" from "placeholder".
- Crowds are instanced with small variations in shade and phase, at a lower detail level.
- One shader animates walking limbs and swimming bodies.

## Camera and light

- Field of view 30, tilted down about 53 degrees, turned about 20 degrees. The layout itself stays square to the grid.
- The camera sits about 38 to 45 units away, following the captain and easing out slightly as the net grows.
- Hemisphere light plus one warm sun with soft shadows. The shadow area moves with the player.

## Ground

Drawn once to crisp canvas textures (`mark` in `src/view.js`): stitched plates with coloured corner brackets and a small symbol (grill orange, tray yellow, belt blue, cash green), which light up when stepped on. Buy pads are dark navy plates with a white rim that fills as you pay, an icon and a price. Add worn paths, planks at gates and ragged yard edges.

## UI

The frame is fixed at 720x1280; scale only if shown at another size. The font is Lilita One. White text on the scene gets a navy outline.
- HUD: level ring top left, cash and pearl pills, large rounded icon buttons down each side. Touch targets at least 96px. Keep the middle and bottom clear for the thumb.
- Input: drag anywhere for a floating stick, plus WASD and arrows.
- Panels: light blue sheet, thick navy border, orange title plate overlapping the top, round red close button, green buttons to buy, grey when not available.
- Few words. Icons, numbers and pictures first; no paragraphs.
- Check long labels at the highest upgrade level. "+120% > +140% rare fish" ran under its price button.

## Workshop menu

Top third: a stage with turning light rays, the live character, and either stats or the chosen outfit's name, rarity and button. Below: two tabs. Upgrade cards have an illustrated icon with level badge, name, `now > next` value, a segmented bar and a price button that shows how close you are. Update cards in place so buying never makes the list jump. Tapping an outfit previews it on the stage before buying.

## Motion and reward

- Every action answers: a pop, a float number, a sound and a light haptic. Bigger events get a toast, particles and a fanfare.
- Overshoot easing on things that appear (`cubic-bezier(.2,1.3,.5,1)`).
- Rising pitch while stacking or paying.
- Items fly in arcs to their destination instead of vanishing.
- Displayed amounts glide (`glide` in `src/view.js`): quick up, a hold of about half a second, then ease down.

## Outfits

About 15, in five rarity tiers (card colours blue, purple, orange, and so on). Each needs its own hat shape, coat, trim, fur, accent and trousers. The top three tiers leave a sparkle trail. Lock overlays must still show the outfit clearly, or nobody will want it.

## Image prompts that worked

Icons, 3x3 sheet, one download:
> A sprite sheet of 9 mobile game UI icons in a perfectly even 3x3 grid on a plain flat background, equal cells, each icon centered with generous empty margin and not touching neighbours. Style: chunky cartoon 3D-look icons, thick dark navy outline, bright saturated colors, soft top-left highlight, cosy [THEME] theme. Row 1: ... Row 2: ... Row 3: ... No text, no letters, no numbers.

Thumbnail:
> Bold toon-style key art with thick navy outlines and bright colors. [HERO] doing [CORE ACTION] with an absurdly large pile of [PRODUCT]. Behind, a huge cheering crowd in [COAT COLOUR]. Title text '[NAME]' in chunky rounded white letters with navy outline at the top. Strong focal point readable at small size.

Loading screen: pass the approved thumbnail as a reference, ask for a 9:16 layout with the logo in the top quarter and the bottom quarter calm and empty for the Play button. Later icon sheets: pass the first sheet as a reference so they match.

Show the user the thumbnail before setting it.

## Sound

Two looping tracks of about 80 seconds, cosy and bouncy for day (104 bpm, pizzicato, marimba) and dreamy for night (96 bpm, celesta, kalimba). Choose instruments that fit the new theme. Most small effects are synthesised in `src/audio.js`, which keeps downloads low. Settings has separate sound and music switches.
