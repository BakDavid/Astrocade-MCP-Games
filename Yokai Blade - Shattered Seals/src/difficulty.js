// Pure difficulty curve: a measured ramp gives each longer region room to breathe.
export const TIER_SECONDS = 120;

export function tierAt(time) { return Math.floor(time / TIER_SECONDS); }

export function difficulty(time, spawnCfg) {
  const t = tierAt(time);
  return {
    tier: t,
    // Slow, readable ramp; progression is measured within each biome.
    interval: Math.max(1, spawnCfg.interval * Math.pow(0.92, t)),
    maxEnemies: Math.min(spawnCfg.maxEnemies + 20, spawnCfg.maxEnemies + 4 * t),
    batch: 1 + Math.floor(t / 4),
    hpMult: 1 + 0.18 * t,
    speedMult: Math.min(1.3, 1 + 0.05 * t),
  };
}

/** Relative spawn weights per enemy type at a given time. */
export function enemyWeights(time) {
  const t = tierAt(time);
  return {
    slime: 1,
    bat: time >= 30 ? 0.3 + 0.08 * t : 0,
    brute: t >= 2 ? 0.08 + 0.05 * t : 0,
  };
}

export function pickEnemyType(time, rng) {
  const w = enemyWeights(time);
  const total = w.slime + w.bat + w.brute;
  let r = rng() * total;
  for (const k of ['slime', 'bat', 'brute']) { r -= w[k]; if (r < 0) return k; }
  return 'slime';
}
