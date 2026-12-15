import { describe, expect, it } from 'vitest';
import {
  bandX,
  cableLength,
  dayLabel,
  levelLabel,
  dayAt,
  doorDeg,
  frameOpacity,
  liftState,
  portalCamera,
  swing,
  vanDrive,
  wheelDeg,
} from '../../src/lib/story';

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
  it('S3 (3D) camera goes behind the van, flies in, then the screen goes dark', () => {
    expect(portalCamera(0)).toEqual({ angleDeg: 20, dist: 1500, dark: 0 });
    expect(portalCamera(0.3).angleDeg).toBe(90);
    expect(portalCamera(0.5).dist).toBeLessThan(1500);
    expect(portalCamera(0.6).dark).toBe(0);
    expect(portalCamera(0.7).dist).toBe(40);
    expect(portalCamera(0.75).dark).toBe(1);
    // doors are fully open (doorDeg 110 at p 0.6) before the camera reaches them
    expect(doorDeg(0.6)).toBe(110);
  });
  it('S2 (3D) van drives the whole way across, centred', () => {
    expect(vanDrive(0, 700)).toBe(-350);
    expect(vanDrive(0.5, 700)).toBe(0);
    expect(vanDrive(2, 700)).toBe(350);
  });
});

describe('WEB-0019 reference effects', () => {
  it('cable length = lerp(short, long, p), clamped', () => {
    expect(cableLength(0, 2, 12)).toBe(2);
    expect(cableLength(0.5, 2, 12)).toBe(7);
    expect(cableLength(1, 2, 12)).toBe(12);
    expect(cableLength(1.4, 2, 12)).toBe(12);
    expect(cableLength(-1, 2, 12)).toBe(2);
  });
  it('day counter runs 001 to 640', () => {
    expect(dayLabel(dayAt(0, 640))).toBe('001');
    expect(dayLabel(dayAt(1, 640))).toBe('640');
    expect(dayLabel(dayAt(0.1, 640))).toBe('065');
  });
  it('level labels are two digits', () => {
    expect(levelLabel(7)).toBe('07');
    expect(levelLabel(15)).toBe('15');
  });
});
