# Jump to Steal a Lucky Block

Seven terraces hold 63 blocks. Four local AI hunters raid caches and return to their own color-coded bases. Guards patrol until a theft. A stolen block opens automatically when brought to the blue HOME base.

The first Play opens a skippable rescue scene in `prologue.js`. Skip, Space, Enter or Escape enters gameplay and saves the introduction as seen. The desktop guide appears on entry and after 5 seconds of inactivity. Touch input restores the joystick and action buttons.

Use WASD on desktop or the visible joystick on touchscreens. Drag elsewhere to orbit and pinch or scroll to zoom. Space jumps, E steals and Shift dashes while moving. The speaker controls all audio. Mute is saved for the next session. Jump upgrades, permanent luck and dash recovery cost cash. The strongest animals stay and surplus animals sell automatically. Approach an animal at HOME and tap Sell or press E to review the offer. Confirming pays 20 seconds of its income. Discoveries stay in the Index after sale. Swipe the book or use the arrow keys to turn pages.

Visit the six stalls between HOME and the arena. Claim play rewards after 1, 3, 6, 10 and 15 minutes each cycle. The 6 and 15 minute gifts also grant a rare roll.

Walk to a mannequin, the Skins stall or the Trails stall. Use the separate Skins and Trails buttons from anywhere. Drag to turn a preview. Buying equips the item, and switching between owned items is free. Outfits and trails are cosmetic and saved with your progress.

## Code map

- game.js initializes a fresh session, connects modules and runs the frame loop. Each factory takes its dependencies from the game object and returns its public functions and resources.
- state.js defines mutable session values. Only state.data is persisted. progression.js owns income, pricing, the home display and cloud storage.
- controls.js binds pointer, touch and keyboard events. actions.js handles discrete actions. camera.js handles zoom, orbit and terrain cutaways.
- simulation.js advances movement, collisions, pickups and guard pursuits. hunters.js runs the four AI competitors.
- catalog.js defines grades, colors, names and terrace heights. mountain.js and plaza.js build the course and bases. market.js builds the shops and interaction pads. gifts.js tracks playtime and claims.
- park.js builds the two gardens and displays. fashion.js defines the cosmetics. boutique.js handles the fitting room.
- graphics.js owns Three.js setup, mesh batching and ink outlines. avatars.js, brainrots.js and guardians.js build the models.
- ribbons.js draws the trail and its shop preview. occlusion.js fades obstructing scenery.
- render.js animates and draws the scene. rewards.js handles rolls and opening sequences. audio.js plays the Skyline loop and synthesizes effects.
- index.html defines the interface and loads Three.js and game.js. labels.js, hud.js and menus.js manage labels, status indicators, upgrades and the collection.
- game_config.json defines the editor settings and leaderboard. asset_map.json references the original Skyline background loop.

The Astrocade draft uses native module imports. No additional build step is required. The soundtrack and local-tests folders are excluded from uploads. The regression suites local-tests/modules.cjs and local-tests/market.cjs use headless Chrome with a simulated host bridge.

Press Play when the profile and first frame have loaded. The clock stays stopped until then. Market stalls share a single promenade. Guards chase carriers on every terrace during the escape. A red ring marks the pursuing guard. Yellow signals contact. Dash or jump clear before the guard catches you. Rival hunters run home after being caught.

Cliffs rise by 2, 5, 11, 21, 39, 71 and 129 metres. The jump stat is the maximum available power. Shorter cliffs automatically use a smaller jump to help land near the loot. The 63 upgrades cost more within each grade. Existing levels and animals carry over.

Opening a block shows four to seven impacts. The final rare chance is 27% for regular blocks and 54% for doubled blocks plus 3 percentage points per Luck level and 100% with a gift or after three misses in that grade. The roll uses the displayed final percentage once.
