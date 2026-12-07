export type Tier = 'full' | 'lite' | 'static';

export interface DeviceSignals {
  /** JavaScript ran (always true when this code runs; kept for clarity of R-T1). */
  webgl2: boolean;
  reducedMotion: boolean;
  /** navigator.deviceMemory in GB; undefined when the browser does not tell. */
  deviceMemory?: number;
  /** navigator.hardwareConcurrency; undefined when unknown. */
  cores?: number;
  saveData: boolean;
  /** The visitor pressed "Reduce motion" in the footer (remembered in localStorage). */
  forcedStatic: boolean;
}

/** R-T1: one tier per visit, never mixed. */
export function pickTier(s: DeviceSignals): Tier {
  if (s.forcedStatic || s.reducedMotion) return 'static';
  if (s.saveData) return 'lite';
  const memoryOk = s.deviceMemory === undefined || s.deviceMemory >= 4;
  const coresOk = s.cores === undefined || s.cores >= 4;
  return s.webgl2 && memoryOk && coresOk ? 'full' : 'lite';
}

/** R-M1: a section drops to lite after more than 5 frames over 33 ms. */
export function shouldDropToLite(frameTimesMs: readonly number[]): boolean {
  return frameTimesMs.filter((ms) => ms > 33).length > 5;
}
