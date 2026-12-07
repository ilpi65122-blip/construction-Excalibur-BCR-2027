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

/** S5: day = round(1 + p·(days − 1)). */
export const dayAt = (p: number, days: number) => Math.round(1 + clamp01(p) * (days - 1));
