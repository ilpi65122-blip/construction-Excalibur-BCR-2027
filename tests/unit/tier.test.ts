import { describe, expect, it } from 'vitest';
import { pickTier, shouldDropToLite, type DeviceSignals } from '../../src/lib/tier';

const strong: DeviceSignals = {
  webgl2: true,
  reducedMotion: false,
  deviceMemory: 8,
  cores: 8,
  saveData: false,
  forcedStatic: false,
};

describe('R-T1 tier picker', () => {
  it('full on a strong device', () => expect(pickTier(strong)).toBe('full'));
  it('full when memory and cores are unknown', () =>
    expect(pickTier({ ...strong, deviceMemory: undefined, cores: undefined })).toBe('full'));
  it('lite without WebGL2', () => expect(pickTier({ ...strong, webgl2: false })).toBe('lite'));
  it('lite under 4 GB or under 4 cores', () => {
    expect(pickTier({ ...strong, deviceMemory: 3 })).toBe('lite');
    expect(pickTier({ ...strong, cores: 2 })).toBe('lite');
  });
  it('lite with Save-Data', () => expect(pickTier({ ...strong, saveData: true })).toBe('lite'));
  it('static with reduced motion or the footer switch, whatever the device', () => {
    expect(pickTier({ ...strong, reducedMotion: true })).toBe('static');
    expect(pickTier({ ...strong, saveData: true, forcedStatic: true })).toBe('static');
  });
});

describe('R-M1 frame budget', () => {
  it('drops after more than 5 slow frames', () => {
    expect(shouldDropToLite([40, 40, 40, 40, 40, 16])).toBe(false);
    expect(shouldDropToLite([40, 40, 40, 40, 40, 34])).toBe(true);
  });
});
