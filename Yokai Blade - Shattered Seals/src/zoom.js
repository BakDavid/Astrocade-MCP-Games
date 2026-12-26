// View scale reacts smoothly to the player's blade-ring size.
export function zoomForBladeCount(count) {
  const n = Math.max(0, Math.min(60, count || 0));
  if (n <= 4) return 1 + (4 - n) * 0.0375; // losing the starter ring eases in
  return Math.max(0.65, 1 - (n - 4) * 0.00625); // a fuller ring eases out
}
