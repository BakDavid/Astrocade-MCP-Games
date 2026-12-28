# Style

Contents: the look, characters, costumes, UI kit, screens, motion, image prompts, sound.

## The look

Glossy 3D toy army: chunky rounded characters, saturated colours, soft light, dense crowds. The squad has one strong colour, the horde one opposing colour that changes per world, so both read as a mass at a glance. The camera looks up the lane from behind the squad.

UI outline is dark navy `#0b1a3a`, never pure black.

## Characters

Built in code with `Sculpt` (`src/sculpt.js`): shapes blended as distance fields, meshed on the device, with baked soft shading. No model downloads.
- `part({c, team, k, h})` starts a piece; `ball`, `limb`, `box`, `ring` add blended shapes; `cut: 1` carves. `team` 1 takes the squad colour, 2 skin, 3 glows.
- Use the crisp shapes (`orb`, `cone`, `cyl`, `cube`, `hoop`) for thin or sharp details. Blended shapes thinner than the cell size `h` come out ragged: feathers, brims and blades should be crisp.
- A part with its own colour must not also have `team: 1`, or the squad colour tints it.
- Mark small details `fine: 1` so they drop out at distance.
- Big head, clear hat, thick limbs, visible eyes. Hats must not cover the eyes.
- Better weapons add armour, visors and packs, so an upgrade shows from behind.

## Costumes

In `dress` and `LOOK` (`src/models.js`). Each has headgear, matching trousers, boots, gloves and vest, and a back piece: dinosaur with tail, firefighter with air tanks, bunny with carrot, knight with cape, polar bear with skis, ninja with swords, golden wings. Pick shapes that read from above and behind with 100 on screen. Keep each near the plain soldier's triangle count (about 4,500, 1,500 on the lowest setting).

## UI kit

The CSS in `Hold the Bridge/index.html` is reusable as is: `.btn` (green, red, gold, grey), `.panel`, `.ribbon`, `.bar`, `.pill`, `.tabs`, `.rays`, `.out`.
- Font Lilita One, white with navy outline and a hard drop below.
- Buttons: two-step gradient, 5px navy border, light inner top edge, dark inner bottom edge, solid shadow. They sink when pressed.
- Green means go or buy, gold means selected, grey means not yet, red closes.
- Rarity backgrounds: blue, green, purple, gold.
- Touch targets at least 96px in the 720x1280 frame.
- Icons come from one painted 8x4 atlas (`ICONS` in `src/ui.js`), also used on the gates.

## Screens

- **Home**: the live squad and hero stand on the chosen world's bridge with the horde behind. World name, big arrows and progress dots on top; ten level buttons with the boss portrait last; one huge Play button showing the level; four tabs at the bottom (upgrades, heroes, weapons, endless); chest, missions and gift as real buttons on the right.
- **Upgrades, weapons, heroes, costumes**: a large showpiece on a stage with light rays, one clear action, and a grid of choices below. Bars preview the gain from the next level.
- **Rank-up**: three tall cards that deal in, coloured by type, with picture, short name and rank pips. Epic cards glow.
- **Chest**: full screen, chest shakes, bursts, cards fly out one at a time.
- **Result**: stars stamp in, coins count up, chest or hero reveal, Next as the biggest button. After a loss, Upgrade and Retry.
- **HUD**: pause, level bar with wave marks, coins, hero skill button at the lower right. Nothing else.

## Motion

Overshoot on things that appear, gentle float on showpieces, a breathing main button. Pages keep their scroll position after buying.

## Image prompts

- Icons, 9 to 12 per sheet: "Icon sheet for a premium casual mobile battle game: exactly 9 separate icons in a strict, evenly spaced 3 by 3 grid, each centered in its cell with wide empty space around it, nothing overlapping. Chunky glossy 3D rendered toy style, rounded shapes, rich saturated colors, soft studio light from top left, crisp highlights, no text, no letters, no frames, no ground shadow. Row 1: ..."
- Chest: make it closed first, then ask for the exact same chest open with the first as reference.
- Cover: high three-quarter view up the lane, squad from behind at the bottom, huge horde in the middle, one enormous enemy.
- Menu portraits of characters are rendered by the game itself (`portrait` in `src/view.js`), so they always match.

## Sound

Prompt that worked: "One single [event], [two or three texture words], very short dry tail, premium mobile game sound, only one shot then silence". Without "one single" and "then silence" results come back as busy loops. Vary pitch, cap how many play at once and lower the music under big hits.

Music: "Driving cinematic hybrid orchestral battle theme for a stylized mobile war game", with tempo, lead instrument and "full rich studio production, seamless loop, no vocals". Two battle tracks at 60 to 80 s, one boss, one menu. The first, simpler prompts sounded cheap and were rejected.
