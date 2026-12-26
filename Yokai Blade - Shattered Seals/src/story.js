// Visual-only story progression: no dialogue, exposition, or reading is needed.
export const SEAL_COUNT = 4;

export const VISUAL_CHAPTERS = [
  { sigil: 'sakura', color: '#ff8fa6' },
  { sigil: 'snow', color: '#84e5ff' },
  { sigil: 'jade', color: '#73e6bb' },
  { sigil: 'flame', color: '#ff9a53' },
];

export function chapterForArea(area) {
  return VISUAL_CHAPTERS[((area % VISUAL_CHAPTERS.length) + VISUAL_CHAPTERS.length) % VISUAL_CHAPTERS.length];
}

export function sealProgress(bossesDefeated) {
  return Math.min(SEAL_COUNT, Math.max(0, Math.floor(bossesDefeated)));
}

export function isMoonSealRestored(bossesDefeated) {
  return bossesDefeated >= SEAL_COUNT;
}
