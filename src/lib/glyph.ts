/**
 * Block symbols for block diagrams (DIN 19226 style): a small picture of the step response of
 * each block. Two variants:
 *  - 'norm': the textbook picture of the block type (P = step, I = ramp, PT1 = exponential …),
 *  - 'live': the real step response of the block with its parameters (needed for formula blocks).
 * Points are normalised: x ∈ [0, 1] (time), v ∈ [0, 1] (value), base = value of y = 0.
 */

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { blockTF, type BlockSpec } from '@/engine/control/loop';
import { normalize, roots, stepResponse, tf } from '@/engine/control/poly';
import { safeStorage } from '@/components/mechanics/common';

export type GlyphMode = 'norm' | 'live';
export interface Glyph {
  pts: [number, number][];
  /** v of the time axis (y = 0) */
  base: number;
}

/** chosen variant (shared by the loop page and the simulator), and formula-or-symbol on the simulator canvas */
export const useGlyphMode = create<{ mode: GlyphMode; simFormula: boolean; setMode: (m: GlyphMode) => void; setSimFormula: (v: boolean) => void }>()(
  persist((set) => ({ mode: 'norm', simFormula: false, setMode: (mode) => set({ mode }), setSimFormula: (simFormula) => set({ simFormula }) }), {
    name: 'ts-block-glyph',
    version: 1,
    storage: createJSONStorage(() => safeStorage),
  }),
);

const T0 = 0.12; // the step happens here
const N = 60;

/** scale raw (x, y) samples into the unit box; y = 0 stays on the axis */
function fit(raw: [number, number][]): Glyph | null {
  const ok = raw.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (ok.length < 2) return null;
  const ys = ok.map(([, y]) => y);
  let lo = Math.min(0, ...ys);
  let hi = Math.max(0, ...ys);
  if (hi - lo < 1e-12) hi = lo + 1;
  // a little headroom so a flat line does not sit on the frame
  const pad = (hi - lo) * 0.06;
  if (lo < 0) lo -= pad;
  hi += pad;
  return { pts: ok.map(([x, y]) => [x, (y - lo) / (hi - lo)]), base: (0 - lo) / (hi - lo) };
}

const sample = (f: (s: number) => number): [number, number][] => {
  const out: [number, number][] = [
    [0, 0],
    [T0, 0],
  ];
  for (let i = 0; i <= N; i++) {
    const x = T0 + ((1 - T0) * i) / N;
    out.push([x, f(x - T0)]);
  }
  return out;
};

const pt1 = (s: number, T = 0.16) => (s < 0 ? 0 : 1 - Math.exp(-s / T));

/** step response of n equal lags, x = t/T */
function ptn(x: number, n: number) {
  let sum = 0;
  let term = 1;
  for (let k = 0; k < n; k++) {
    sum += term;
    term *= x / (k + 1);
  }
  return 1 - Math.exp(-x) * sum;
}

/** textbook picture of a block type (null: no fixed picture, e.g. formula blocks) */
export function normGlyph(spec: BlockSpec): Glyph | null {
  const z = spec.zeta ?? 0.5;
  switch (spec.kind) {
    case 'P':
      return fit(sample(() => 1));
    case 'I':
      return fit(sample((s) => s));
    case 'D':
      return fit(sample((s) => Math.exp(-s / 0.07)));
    case 'PI':
      return fit(sample((s) => 0.35 + s));
    case 'PD':
      return fit(sample((s) => 0.45 + 0.55 * Math.exp(-s / 0.07)));
    case 'PID':
      return fit(sample((s) => 0.3 + 0.55 * Math.exp(-s / 0.06) + 0.6 * s));
    case 'PT1':
      return fit(sample((s) => pt1(s)));
    case 'PT2': {
      if (z >= 1) return fit(sample((s) => ptn(s / 0.1, 2)));
      const zz = Math.max(0.12, z);
      const w = 14;
      const wd = w * Math.sqrt(1 - zz * zz);
      return fit(sample((s) => 1 - Math.exp(-zz * w * s) * (Math.cos(wd * s) + (zz / Math.sqrt(1 - zz * zz)) * Math.sin(wd * s))));
    }
    case 'PTn': {
      const n = Math.min(6, Math.max(1, Math.round(spec.n ?? 3)));
      return fit(sample((s) => ptn(s / (0.3 / n), n)));
    }
    case 'IT1':
      return fit(sample((s) => s - 0.15 * (1 - Math.exp(-s / 0.15))));
    case 'PTt':
      return fit(sample((s) => pt1(s - 0.25)));
    case 'lead': {
      // (1 + Ts)/(1 + αTs): starts at 1/α, ends at 1
      const a = Math.min(3, Math.max(1 / 3, 1 / (spec.alpha ?? 0.1)));
      return fit(sample((s) => 1 + (a - 1) * Math.exp(-s / 0.15)));
    }
    case 'custom':
    case 'expr':
      return null;
  }
}

/** the real step response of the block (null when it has none, e.g. an ideal PD) */
export function liveGlyph(spec: BlockSpec): Glyph | null {
  try {
    const g = blockTF(spec);
    const delay = g.delay ?? 0;
    const r = normalize(tf(g.num, g.den));
    if (r.num.length > r.den.length) return null;
    // time window: about five times the slowest time constant (and room for an unstable pole to grow)
    let tc = 0;
    for (const p of roots(r.den)) {
      if (Math.hypot(p.re, p.im) < 1e-9) continue;
      const a = Math.abs(p.re) > 1e-9 ? 1 / Math.abs(p.re) : Math.PI / Math.abs(p.im);
      tc = Math.max(tc, p.re > 1e-9 ? a / 1.7 : a);
    }
    for (const z of roots(r.num)) if (Math.hypot(z.re, z.im) > 1e-9) tc = Math.max(tc, 0.4 / Math.hypot(z.re, z.im));
    const tRat = tc > 0 ? 5 * tc : Math.max(1, delay * 3);
    const total = tRat + delay;
    const sr = stepResponse(r, tRat, N);
    if (sr.improper || !sr.y.length) return null;
    const raw: [number, number][] = [
      [0, 0],
      [T0 + ((1 - T0) * delay) / total, 0],
    ];
    sr.t.forEach((tt, i) => raw.push([T0 + ((1 - T0) * (tt + delay)) / total, sr.y[i]!]));
    return fit(raw);
  } catch {
    return null;
  }
}

/** the symbol for a block in the chosen variant: a formula block always shows its real response,
 *  a block without a step response (ideal PD) always its textbook picture */
export function blockGlyph(spec: BlockSpec, mode: GlyphMode): Glyph | null {
  const ideal = (spec as BlockSpec & { ideal?: boolean }).ideal;
  const g = mode === 'live' && !ideal ? (liveGlyph(spec) ?? normGlyph(spec)) : (normGlyph(spec) ?? liveGlyph(spec));
  return g ?? improperGlyph(spec);
}

/** a block with more zeros than poles (ideal PD/D as a formula): the D or PD picture */
function improperGlyph(spec: BlockSpec): Glyph | null {
  try {
    const g = blockTF(spec);
    const r = normalize(tf(g.num, g.den));
    if (r.num.length <= r.den.length) return null;
    const hasP = Math.abs(r.num[0] ?? 0) > 1e-12;
    return normGlyph({ kind: hasP ? 'PD' : 'D', K: 1 });
  } catch {
    return null;
  }
}
