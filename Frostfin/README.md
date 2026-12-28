# Frostfin Grill Harbor

Press Play. Drag, tap to walk, or use WASD or the arrows. Steer the net through schools. Larger catches need a little more time inside the hoop. Golden shoals double the haul. Carry fish to the blue corners beside the grill, collect plates at the yellow corners and serve the queue. The hired fisher has a separate bank stockpile. Stop on an upgrade marking to throw bills onto it. Cash displays use 1k, 1M, 1B and larger units. Purchases use exact amounts. The price counts down and partial payments stay on the pad when you leave.

## Harbor Lights

The first three sales reveal the wider net. Hire a fisher, upgrade the grill, open freight, automate with a belt and learn the local recipe. Deliver hot meals to the boat for bulk rewards. Earn three stars at each pier through fishing, hand service and freight. Spruce Bay’s beacon grants 380 extra coins for a bridge to Emerald Inlet or Sunset Strait. Restore either destination and buy its featured upgrade to reach Pearl Lagoon. Restore all three outer piers to reach Aurora Point. Each outer island’s first quest expands your net. The three icons track local goals, hand service and freight. The map shows available, open and restored islands. Each has a broad fishing channel with 13 schools and a south promenade leading to the freight launch. Stock stays at each pier. Crews keep working while you explore.

Restoring the five beacons grants faster boots, longer golden shoals, double rare tips, faster grills and a crown. Catch 15 species. Level up for movement, net reach, pay and outfit changes. Hand service pays double and 18 manual sales trigger a 15-second rush. Earn a gold flag at 120 manual sales per pier. Daily orders rotate at midnight UTC with automatic rewards and a crown after three completed days. Equipped crews earn capped income while away.

New piers include a working crew, grill, belt and boat. Emerald Inlet rewards full nets and unlocks automatic unloading. Hunt Flare tuna at Sunset Strait and unlock a rare fish tracker. Pearl Lagoon rewards serving during rushes and unlocks faster service. Return with rare catches at Aurora Point and earn double freight pay through its charter.

The original 64-second instrumental Driftwood starts with Play. src/audio.js mixes it with the waterfall, grill, net and register effects.

## Source

game.js runs input, feedback, walk-on purchases and Astrocade state. src/expedition.js manages fish, milestones, leveling and crew earnings. src/harbor.js owns production, prices and daily rotation. src/world.js renders the Three.js harbor using src/surface.js and the adapted Polar Catch character kit in src/toon.js. src/art.js draws HUD effects. Edit mode exposes coat color, snowfall and work speed.
