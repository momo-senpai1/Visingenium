import { describe, expect, it } from 'vitest';
import { fall, PLACES } from '@/engine/mechanics/fall';
import { finalSpeed, LIQUIDS, rise, startUp } from '../particles';

const water = LIQUIDS[0]!;
const ball = { h: 2, m: 0.6, d: 0.24, e: 0.8, v0: 0, angle: 0, g: 9.81, rho: 0, mu: 1 };

describe('falling ball', () => {
  it('follows free fall and loses e² of its height', () => {
    const r = fall(ball);
    expect(r.bounces[0]!.t).toBeCloseTo(0.6386, 3);
    expect(r.bounces[0]!.vIn).toBeCloseTo(6.264, 3);
    expect(r.bounces[0]!.top).toBeCloseTo(1.28, 3);
    expect(r.bounces[1]!.top).toBeCloseTo(0.8192, 3);
    expect(r.rests).toBe(true);
    expect(fall({ ...ball, ...PLACES.moon }).bounces[0]!.t).toBeCloseTo(Math.sqrt(4 / 1.62), 3);
  });
  it('is slower in air and reaches its final speed', () => {
    const air = { ...ball, ...PLACES.earth, h: 400, m: 0.0027, d: 0.04 };
    const r = fall(air);
    // table tennis ball: about 9 m/s
    expect(r.vEnd!).toBeGreaterThan(8);
    expect(r.vEnd!).toBeLessThan(10);
    expect(Math.abs(r.pts.at(-1)!.vy)).toBeCloseTo(r.vEnd!, 1);
    expect(fall({ ...ball, ...PLACES.earth }).bounces[0]!.t).toBeGreaterThan(0.6386);
  });
  it('throws a parabola without air', () => {
    const r = fall({ ...ball, h: 0.0001, v0: 10, angle: Math.PI / 4, e: 0 });
    expect(r.bounces[0]!.x).toBeCloseTo(10.19, 1);
  });
});

describe('bubbles and spheres', () => {
  it('has the known final speeds', () => {
    // small bubble: Stokes
    expect(finalSpeed(1e-4, 1.2, water, false).v * 1000).toBeGreaterThan(4.5);
    expect(finalSpeed(1e-4, 1.2, water, false).v * 1000).toBeLessThan(5.6);
    expect(finalSpeed(2e-3, 1.2, water, true).v).toBeCloseTo(0.28, 1);
    expect(finalSpeed(2e-3, 1.2, water, false).v).toBeCloseTo(0.17, 1);
    // steel sinks, cork rises
    expect(finalSpeed(0.01, 7850, water, null).v).toBeLessThan(-1);
    expect(finalSpeed(0.01, 200, water, null).v).toBeGreaterThan(0);
    // steel ball in glycerol: Stokes within a few percent at Re < 1
    const g = LIQUIDS.find((l) => l.id === 'glycerol')!;
    const st = finalSpeed(0.002, 7850, g, null);
    expect(-st.v).toBeCloseTo(((7850 - 1261) * 9.81 * 0.002 ** 2) / (18 * g.mu), 3);
  });
  it('lets a bubble grow on its way up', () => {
    const r = rise(2e-3, 10, water, false);
    expect(r.at(-1)!.d / r[0]!.d).toBeCloseTo(Math.cbrt((101325 + 998 * 98.1) / 101325), 4);
    expect(r.at(-1)!.t).toBeGreaterThan(20);
    expect(r.at(-1)!.t).toBeLessThan(90);
  });
  it('speeds up to the final speed', () => {
    for (const d of [1e-4, 1e-3, 1e-2]) {
      const s = startUp(d, 7850, water);
      expect(s.at(-1)!.v / finalSpeed(d, 7850, water, null).v).toBeCloseTo(1, 1);
    }
  });
});
