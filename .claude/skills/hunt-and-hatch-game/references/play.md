# Base, hunt, reveal, mini games

Contents: round, base, controls, launch, aim, flight, reveal, egg camera, mini games.

## The round

`Hunt` in `src/hunt.js` is one state machine: `home` → `launch` → `aim` → `fly` → `dice` → `egg` → `show`, then `back` to aim again or home. `miss` returns to aim; `game` runs a mini game. One `update(dt)` moves everything and sets the camera, so there is never a second camera fighting it.

"Next shot" returns straight to aiming. The launch show plays only when leaving the base, so it stays special.

## Base

- A yard of about 60 x 125 units, player start facing the hunt. Stalls stand in pairs left and right of a wide path, each with a keeper, a sign and a round pad in front (`PADS` in `src/base.js`). Standing on a pad opens it.
- Pens fill the far half, so the collection is the scenery. Standing at a pen offers pet, sell or buy the next pen. The best animal follows the player.
- Collision is a list of boxes (`SOLID`) and walkable rectangles (`AREAS`), solved by `push`. Cheap and enough.
- The mini game island is reached over a bridge, so it is a place to discover.
- The first hunt must be a few steps ahead at the start, with an arrow pointing to it. Everything else can wait.

## Controls

All in `game.js`. Coordinates are converted to the 720 x 1280 frame first.

| | Touch | PC |
|---|---|---|
| Walk | stick, bottom left (starts within x < 340, y > 900) | WASD or arrows |
| Turn | drag anywhere else | drag, Q and E |
| Zoom | pinch | wheel |
| Jump | round button, bottom right | Space |
| Aim and steer | drag | drag, WASD or arrows |
| Fire | big button | Space |

- The kind of input is read from each pointer event, not guessed once: a laptop with a touch screen has both. `UI.pc(mouse)` switches the layout.
- While the stick is held a second finger can still turn the camera. Track pointers by id and handle `pointercancel`.
- Walking sideways slowly turns the camera along; that stops while the player is turning it by hand. The camera stays in front of walls (`clearView`).
- The key guide fades after the player has used the keys.

## Launch

About 2.5 seconds: crouch, leap with a dust burst, somersault while the camera circles once, the tool spins free and is caught with a flash and a shake, then a dive into the scope. Three variants take turns, so two launches in a row never look alike. The tool is a separate mesh (`gunF`) while it flies, the hand one is hidden. Rotate the body about its middle, not its feet.

## Aim

- Zones are terraces that rise with distance, so far animals stay visible above near ones. Arrows or the wheel jump between zones.
- Everything visible can be hit; unreachable zones say which tool is needed. That is the best advert for the next tool.
- A dead-centre hit adds a golden die. A small sway keeps the scope alive.
- One animal in the first hunt stands close to the middle, so the first shot hits.

## Flight

The shot flies for a few seconds along a curve and the player steers it sideways through dice. Contact is generous (`magnet`), later zones add storm clouds that steal one. This is where skill enters, so it must feel smooth: smooth the steering, bank the dart, pull dice in when close.

## Reveal

Dice roll and multiply, one after another, with rising pitch. Then the egg grows step by step through the sizes with a wobble before each step: **the player watches luck grow and does not know where it stops.** A tap hurries it. The hatch shows name, size, mutation, "1 in N", pay, and what is new.

## Egg camera

The part that needed the most repair. Three things together solve it:

1. `clear(a)` moves the egg to an open spot near the hit, away from trees and walls, using the final size.
2. `frame()` tries 13 directions at 4 heights, for the start, middle and final sizes, and keeps the one that boxes in the scene block least. It runs once, before the reveal.
3. `view.cut()` switches the scenery to a material that discards pixels between camera and egg, for whatever is left.

Animals standing in the line of sight are not drawn. Test with random spots and sizes in every zone, not with one nice example.

## Mini games

`Mini` in `src/games.js`: 25 seconds or until a mistake, three star scores, the same camera and pointer system.

| Game | Play |
|---|---|
| Target Gallery | tap targets, leave the black ones |
| Clover Rain | walk to catch what falls, dodge clouds |
| Lucky Eggs | follow the clover under shuffled eggs |

- Pay scales with income: three stars give about 75 seconds of zoo income plus 5 clovers, so they never go stale and never beat hunting. The first starred round of each per day pays double.
- Show the score needed for the next star during play and on the result card.
- Use three different kinds of play: reaction, movement, attention.
