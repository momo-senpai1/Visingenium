import { describe, expect, it } from 'vitest';
import { defaultsFor, ALL } from '@/components/control/SpecEditor';
import { blockGlyph, liveGlyph, normGlyph } from '../glyph';

const inBox = (g: { pts: [number, number][]; base: number } | null) => {
  expect(g).not.toBeNull();
  for (const [x, v] of g!.pts) {
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(1);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThanOrEqual(1);
  }
  expect(g!.base).toBeGreaterThanOrEqual(0);
  expect(g!.base).toBeLessThanOrEqual(1);
};

describe('block symbols', () => {
  it('every block type has a symbol in both variants, inside the box', () => {
    for (const k of ALL) {
      inBox(blockGlyph(defaultsFor(k), 'norm'));
      inBox(blockGlyph(defaultsFor(k), 'live'));
    }
  });

  it('textbook pictures: P is flat after the step, I is a ramp, PT2 with small D overshoots', () => {
    const p = normGlyph({ kind: 'P', K: 1 })!;
    expect(p.pts.at(-1)![1]).toBeCloseTo(p.pts[3]![1], 6);
    const i = normGlyph({ kind: 'I', K: 1 })!;
    expect(i.pts.at(-1)![1]).toBeGreaterThan(i.pts[10]![1]);
    const pt2 = normGlyph({ kind: 'PT2', K: 1, T: 1, zeta: 0.2 })!;
    expect(Math.max(...pt2.pts.map(([, v]) => v))).toBeGreaterThan(pt2.pts.at(-1)![1] + 0.05);
  });

  it('the real response of a formula block shows the all-pass dip below zero', () => {
    const g = liveGlyph({ kind: 'expr', expr: '16*(1 - 0.2*s)/(1 + 0.2*s)/(s^2 + 2s + 4)', vars: {} })!;
    inBox(g);
    expect(Math.min(...g.pts.map(([, v]) => v))).toBeLessThan(g.base - 0.01);
  });

  it('dead time keeps the response at zero first', () => {
    // window 5·T + T_t = 7 s: the rise starts at 0.12 + 0.88·2/7 ≈ 0.37 of the width
    const g = liveGlyph({ kind: 'PTt', K: 1, T: 1, Tt: 2 })!;
    const rise = g.pts.find(([, v]) => v > g.base + 1e-3)!;
    expect(rise[0]).toBeGreaterThan(0.36);
    expect(g.pts.filter(([x]) => x < 0.36).every(([, v]) => Math.abs(v - g.base) < 1e-9)).toBe(true);
  });

  it('a PD written as a formula gets the PD picture', () => {
    const g = blockGlyph({ kind: 'expr', expr: 'K*(1 + T*s)', vars: { K: 1, T: 1 } }, 'live')!;
    expect(g).toEqual(normGlyph({ kind: 'PD', K: 1 }));
  });

  it('an ideal PD has no step response and falls back to its textbook picture', () => {
    inBox(blockGlyph({ kind: 'PD', K: 1, Td: 0.5, ideal: true } as never, 'live'));
  });
});
