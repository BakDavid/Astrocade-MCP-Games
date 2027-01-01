# Style

Contents: the look, creatures, buildings, finale, UI, pictures, sound.

## The look

Toon 3D built in code (`src/kit.js`, `src/models.js`), no model downloads: flat two-step shading, thick navy outline `#0b1a3a`, saturated colours. The player's clan is coral red; the rival's colour changes per world and contrasts with its ground.

`Kit` joins balls, cones, cylinders and boxes into one mesh with colours per vertex. `team` parts take the clan colour. Big eyes, big claws, one clear silhouette per creature, readable from above at 60 px. Hats are worn by the whole army and change the silhouette.

## Buildings

| | Shape | Material | Badge |
|---|---|---|---|
| Castle | round, tall, tiered, flag | cream and gold | crown |
| Nest | low basket with eggs, its creature sitting in it | brown wood | creature type |
| Cannon | square fort, long barrel | grey stone | cannon |

Test it: would someone tell them apart in a grey picture? Clan colour is a trim, never the main difference.

## Finale

`startFilm` and `drawFilm` in `src/view.js`, about 5 s, a tap skips it: camera moves in, black bars, castle shakes and cracks, a beat of near silence, white flash, slow-motion blast with large pieces, shockwave and debris that lands, then "Victory!". Sound is timed to it through `view.cue`.

## UI

Same CSS family as the other games: font Lilita One, white with navy outline, chunky glossy buttons with a hard shadow, ribbons, touch targets of at least 96 px in the 720x1280 frame. Few words, no emojis. Green go or buy, gold selected, grey not yet, red closes.

## Pictures

One painted key art, three icon sheets (3x3 or 4x4, up to 768 px, WebP quality .86), and a painted background only where the user wants one. Portraits of creatures and buildings are rendered by the game itself, so they always match. Icon sheet prompt: see `lane-battle-game/references/style.md`.

## Sound

- Frequent sounds are synthesised in `src/audio.js` (`knock`, `tone`, `rec`): short, soft, varied in pitch, limited per second (`gate`). Generated files are only for rare, big moments.
- **Seamless music**: a generated track rarely loops by itself. Find two matching moments inside it, list them in `LOOP`, and let `weave` blend the end into the start; WebAudio then loops between those points. An `<audio loop>` element leaves a gap.
- Three tracks: menu, battle, boss.
