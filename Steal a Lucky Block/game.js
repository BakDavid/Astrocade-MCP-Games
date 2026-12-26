import { buildScenery } from './scenery.js'
import { createChest } from './chest.js'
import { createPrologue } from './prologue.js'
import { createFashion } from './fashion.js'
import { buildPark } from './park.js'
import { createBoutique } from './boutique.js'
import { buildMarket } from './market.js'
import { createGifts } from './gifts.js'
// Jump to Steal a Lucky Block: climb, snatch, escape and crack blocks in the plaza.
import { createState } from './state.js'
import { createGraphics } from './graphics.js'
import { createCatalog } from './catalog.js'
import { createAvatars } from './avatars.js'
import { createBrainrots } from './brainrots.js'
import { createGuardians } from './guardians.js'
import { buildPlaza } from './plaza.js'
import { createLabels } from './labels.js'
import { buildMountain } from './mountain.js'
import { createPlayer } from './player.js'
import { createAudio } from './audio.js'
import { createCamera } from './camera.js'
import { createProgression } from './progression.js'
import { createActions } from './actions.js'
import { createRewards } from './rewards.js'
import { createMenus } from './menus.js'
import { bindControls } from './controls.js'
import { createHunters } from './hunters.js'
import { createSimulation } from './simulation.js'
import { createHud } from './hud.js'
import { createRenderer } from './render.js'

function run(mode) {
  const T = window.THREE,
    cfg = window.gameConfig,
    edit = mode === 'edit',
    $ = (s) => document.querySelector(s),
    root = $('main')

  lib.showGameParameters({
    name: 'Jump Mountain',
    params: {
      'Run speed': { key: 'speed', type: 'slider', min: 8, max: 16, step: 1 },
      'Chase difficulty': { key: 'pursuit', type: 'slider', min: 0.5, max: 1.5, step: 0.1 },
      'Pet income': { key: 'income', type: 'slider', min: 1, max: 5, step: 1 },
    },
  })
  $('#intro').hidden = edit
  root.inert = !edit
  const state = createState(edit)
  const game = { T, cfg, edit, $, root, state }
  Object.assign(game, createGraphics(game))
  Object.assign(game, createCatalog())
  Object.assign(game, createAvatars(game))
  Object.assign(game, createBrainrots(game))
  Object.assign(game, createGuardians(game))
  Object.assign(game, buildPlaza(game))
  Object.assign(game, createFashion(game))
  Object.assign(game, buildMarket(game))
  Object.assign(game, buildPark(game))
  Object.assign(game, createLabels(game))
  buildScenery(game)
  Object.assign(game, buildMountain(game))
  Object.assign(game, createPlayer(game))
  Object.assign(game, createAudio(game))
  Object.assign(game, createCamera(game))
  Object.assign(game, createProgression(game))
  Object.assign(game, createActions(game))
  Object.assign(game, createRewards(game))
  Object.assign(game, createChest(game))
  Object.assign(game, createGifts(game))
  Object.assign(game, createBoutique(game))
  Object.assign(game, createMenus(game))
  Object.assign(game, createPrologue(game))
  bindControls(game)
  Object.assign(game, createHunters(game))
  Object.assign(game, createSimulation(game))
  Object.assign(game, createHud(game))
  Object.assign(game, createRenderer(game))
  const { drive, draw, save } = game
  let last = performance.now(),
    saved = 0
  function frame(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
    last = now

    if (!state.started) {
      if (state.ready && $('#play').disabled) {
        draw(0)
        $('#play').disabled = false
        $('#play').textContent = 'PLAY'
      }
      requestAnimationFrame(frame)
      return
    }
    if (state.chest) {
      game.tickChest(dt)
      requestAnimationFrame(frame)
      return
    }
    if (state.story) {
      game.drawStory(dt)
      if (!state.story) draw(0)
      requestAnimationFrame(frame)
      return
    }
    if (!state.paused) {
      state.time += dt
      state.toast -= dt
      if (!edit && state.ready) {
        for (let left = dt; left > 0; left -= 0.016) drive(Math.min(0.016, left))
        game.tickGifts(dt)
        if (state.time - saved > 25) {
          save()
          saved = state.time
        }
      }
      if (!state.paused) draw(dt)
    } else {
      game.tickMenu(dt)
      game.drawPreview(dt)
    }
    requestAnimationFrame(frame)
  }
  frame(last)
}
window.run = run
