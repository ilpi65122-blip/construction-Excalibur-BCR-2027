/** Pure scroll-story maths, shared by the lite and full tiers and unit-tested. p is section progress 0..1. */

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress of p inside the window [from, to], clamped to 0..1. */
export const span = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));

/** S1: hook lowers (p 0–0.4), then lifts the I out of the word (p 0.4–0.8), then holds. */
export function liftState(p: number, lift: number) {
  const lower = span(p, 0, 0.4);
  const up = span(p, 0.4, 0.8);
  const iLift = lerp(0, lift, up);
  const hookAbove = lerp(380, 0, lower); // how far the hook hangs above the I
  return { iLift, hookOffset: -hookAbove - iLift };
}

/** S1 (WEB-0019): the hook follows scroll, cable length = lerp(short, long, p). */
export const cableLength = (p: number, short: number, long: number) => lerp(short, long, clamp01(p));

/** S1 swing in radians: sin(t·2)·0.03 (brief), t in seconds. */
export const swing = (tSec: number) => Math.sin(tSec * 2) * 0.03;

/** S2: band translateX = −p·(band width − viewport width). */
export const bandX = (p: number, bandWidth: number, viewport: number) =>
  -p * Math.max(0, bandWidth - viewport);

/** S2: wheel rotation in degrees for a distance travelled (distance ÷ radius, in radians). */
export const wheelDeg = (distance: number, radius: number) => ((distance / radius) * 180) / Math.PI;

/** S3: doors open 0 → 110° over the first 60 % of the section. */
export const doorDeg = (p: number) => lerp(0, 110, span(p, 0, 0.6));

/** S4: opacity of frame i (0-based) of n, one frame per 1/n of p, crossfading. */
export function frameOpacity(p: number, i: number, n: number): number {
  const pos = clamp01(p) * (n - 1); // 0..n-1
  return clamp01(1 - Math.abs(pos - i));
}

/** S4 day counter: day = round(1 + p·(days − 1)); with 640 days, round(1 + p·639) runs 001 → 640. */
export const dayAt = (p: number, days: number) => Math.round(1 + clamp01(p) * (days - 1));

/**
 * S3 full tier (WEB-0010): the camera swings from the van's side to behind it while the doors open,
 * then flies in through the open doors until the screen is dark.
 * angleDeg: 20 = side view (as S2 ends), 90 = straight behind. dist: camera distance from the rear doors.
 * dark: 0..1, how far the screen has gone dark; the S3 text fades in as it does and stays to the end.
 */
export function portalCamera(p: number) {
  const angleDeg = lerp(20, 90, span(p, 0, 0.3));
  const dist = lerp(1500, 40, span(p, 0.35, 0.7));
  const dark = span(p, 0.6, 0.75);
  return { angleDeg, dist, dark };
}

/** S2 full tier: how far the 3D van has driven (world units), the same share of the way as the 2D van. */
export const vanDrive = (p: number, travel: number) => lerp(-travel / 2, travel / 2, clamp01(p));

/** S4 day counter shown with three digits: 1 → "001". */
export const dayLabel = (day: number) => String(day).padStart(3, '0');

/** S5 floor picker: level n (1 = lowest) as shown, "07". */
export const levelLabel = (n: number) => String(n).padStart(2, '0');
