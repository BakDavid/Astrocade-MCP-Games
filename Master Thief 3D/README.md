# Master Thief 3D

A portrait 3D heist game. Tap to route around furniture, drag the stick, or use WASD / arrows. The hood or space activates cloak. Walk up behind a guard to steal their wallet, distract them and partially refill cloak. Pink cards open the diamond case and take cameras offline.

Escape with any loot to bank it. Escape with a diamond to choose between banking and risking the whole bag for a higher multiplier. Quick pickups chain, an unseen run adds 25%, and a sweep adds 50%. Floor stars track diamond extraction, sneaking out unseen with the diamond, and collecting all floor loot. Earn scarf colors at 6, 12 and 18 stars. Banked totals improve speed, reach and cloak automatically.

The top left opens a floor picker. All nine layouts are playable immediately. After floor nine they cycle with increasing stakes. The pause screen shows objectives and sound controls.

## Implementation
- game.js builds the scene, batches static objects and instances animated meshes. A single procedural floor texture bakes in lighting and shadows. Guard rays are clipped by cover. Tap navigation routes via a visibility graph. Saves and best banked haul use Astrocade APIs.
- index.html loads Three.js and defines the mobile UI. game_config.json tunes speeds and detection time. asset_map.json lists music and effects.
- Edit mode previews layouts. Local Play.html embeds the library and audio for offline play and stores its own progress. Local build files and QA captures are excluded from the Astrocade draft.
The pink lock above the diamond shows remaining cards. Tap it to route to a card. Filled slots turn green. The pause sound switch and floor navigation update in place.

The nine floor plans are expanded to 14 × 21 world units. Entry-side patrols turn toward the room interior, keeping the starting position clear throughout the patrol cycle.
