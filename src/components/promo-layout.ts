// Pure sizing for the floating StellarTimeLock wallet button (no React Native imports, so tests can load it).
/** Pill height and the gap kept above and below it. */
export const PROMO_PILL_HEIGHT = 48;
export const PROMO_FLOAT_GAP = 16;

/** Space a scroll area keeps at its bottom so nothing hides behind the floating button. */
export function promoReserve(insetBottom: number): number {
  return insetBottom + PROMO_FLOAT_GAP * 2 + PROMO_PILL_HEIGHT;
}
