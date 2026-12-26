// Four folklore-inspired arenas with a yokai cast and distinct regional warlords.
// Enemy roles remain slime / bat / brute so encounter balance stays data-driven.
export const BIOMES = [
  {
    name: 'Sakura Shrine', music: 'music_meadow', tile: 'floor_grass', decor: ['deco_bush', 'deco_rock'], minimap: 'rgba(55,55,90,0.92)', bg: '#5fae4e',
    enemies: {
      slime: { img: 'yokai_oni', size: 2.7, pal: 'slime' },
      bat: { img: 'yokai_kitsune', size: 2.4, pal: 'bat' },
      brute: { img: 'yokai_kappa', size: 2.9, pal: 'brute' },
    },
    boss: { img: 'boss_oni_shogun', name: 'ONI SHOGUN', pal: 'boss', size: 2.9, mods: { hp: 1, blades: 0, spin: 1, summon: 0, charge: 1, regen: 1 } },
  },
  {
    name: 'Frost Moon Pass', music: 'music_tundra', tile: 'floor_snow', tileTint: 'rgba(70,110,160,0.38)', decor: ['deco_pine', 'deco_ice'], minimap: 'rgba(70,100,130,0.92)', bg: '#dfeef7',
    enemies: {
      slime: { img: 'yokai_oni', size: 2.7, pal: 'frost' },
      bat: { img: 'yokai_kitsune', size: 2.4, pal: 'frost' },
      brute: { img: 'yokai_kappa', size: 2.9, pal: 'frost' },
    },
    boss: { img: 'boss_frost_shogun', name: 'FROST ONI GENERAL', pal: 'boss_frost', size: 2.9, mods: { hp: 1.05, blades: 2, spin: 1.15, summon: 0, charge: 0.9, regen: 0.95 } },
  },
  {
    name: 'Jade Dragon Dunes', music: 'music_dunes', tile: 'floor_sand', decor: ['deco_cactus', 'deco_sandrock'], minimap: 'rgba(130,95,40,0.92)', bg: '#e8c27a',
    enemies: {
      slime: { img: 'yokai_oni', size: 2.7, pal: 'sand' },
      bat: { img: 'yokai_kitsune', size: 2.4, pal: 'sand' },
      brute: { img: 'yokai_kappa', size: 2.9, pal: 'sand' },
    },
    boss: { img: 'boss_sand_dragon', name: 'JADE SAND DRAGON', pal: 'boss_sand', size: 3.05, mods: { hp: 1.15, blades: 2, spin: 1.1, summon: 4, charge: 1, regen: 1 } },
  },
  {
    name: 'Ember Sky Forge', music: 'music_magma', tile: 'floor_lava', decor: ['deco_lavarock', 'deco_lavapool'], minimap: 'rgba(70,30,25,0.92)', bg: '#3a2e2c',
    enemies: {
      slime: { img: 'yokai_oni', size: 2.7, pal: 'ember' },
      bat: { img: 'yokai_kitsune', size: 2.4, pal: 'ember' },
      brute: { img: 'yokai_kappa', size: 2.9, pal: 'ember' },
    },
    boss: { img: 'boss_fire_dragon', name: 'EMBER DRAGON WARDEN', pal: 'boss_magma', size: 3.0, mods: { hp: 1.35, blades: 4, spin: 1.2, summon: 1, charge: 1.3, regen: 0.8 } },
  },
];

export function biomeFor(area) { return BIOMES[((area % BIOMES.length) + BIOMES.length) % BIOMES.length]; }
