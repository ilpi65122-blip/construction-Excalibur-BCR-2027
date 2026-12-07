import { describe, expect, it } from 'vitest';
import { bandX, dayAt, doorDeg, frameOpacity, liftState, swing, wheelDeg } from '../../src/lib/story';

describe('scroll story maths (brief and spec S1–S5)', () => {
  it('S1 hook lowers, then lifts the I', () => {
    expect(liftState(0, 330)).toEqual({ iLift: 0, hookOffset: -380 });
    expect(liftState(0.4, 330)).toEqual({ iLift: 0, hookOffset: -0 });
    expect(liftState(0.8, 330)).toEqual({ iLift: 330, hookOffset: -330 });
    expect(liftState(1, 330).iLift).toBe(330);
  });
  it('S1 swing is sin(t·2)·0.03', () => {
    expect(swing(0)).toBe(0);
    expect(swing(Math.PI / 4)).toBeCloseTo(0.03);
  });
  it('S2 band moves by p·(band − viewport), never right', () => {
    expect(bandX(0.5, 3000, 1000)).toBe(-1000);
    expect(bandX(1, 800, 1000)).toBe(-0);
  });
  it('S2 wheel turns distance ÷ radius', () => expect(wheelDeg(Math.PI * 50, 50)).toBeCloseTo(180));
  it('S3 doors open to 110°', () => {
    expect(doorDeg(0)).toBe(0);
    expect(doorDeg(0.6)).toBe(110);
    expect(doorDeg(1)).toBe(110);
  });
  it('S4 one frame fully visible per step, crossfading between', () => {
    expect(frameOpacity(0, 0, 5)).toBe(1);
    expect(frameOpacity(1, 4, 5)).toBe(1);
    expect(frameOpacity(0.125, 0, 5)).toBeCloseTo(0.5);
    expect(frameOpacity(0.125, 1, 5)).toBeCloseTo(0.5);
  });
  it('S5 day = round(1 + p·(days − 1))', () => {
    expect(dayAt(0, 214)).toBe(1);
    expect(dayAt(1, 214)).toBe(214);
    expect(dayAt(0.5, 640)).toBe(321);
  });
});
