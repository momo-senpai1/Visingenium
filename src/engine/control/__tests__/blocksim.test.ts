import { describe, expect, it } from 'vitest';
import { freq, margins, pade, roots } from '../poly';
import { filterTF, linearTF, openLoopTF, simulate, stepWindow, thinCurve, windowInfo, type SimBlock, type SimWire } from '../blocksim';

const loop = (ctrl: SimBlock['data'], plant: SimBlock['data']): { b: SimBlock[]; w: SimWire[] } => ({
  b: [
    { id: 'w', data: { kind: 'source', name: 'w', wave: 'step', amp: 1 } },
    { id: 's', data: { kind: 'sum', name: 'e', signs: '+-' } },
    { id: 'c', data: ctrl },
    { id: 'g', data: plant },
    { id: 'sc', data: { kind: 'scope', name: 'Scope', inputs: 2 } },
  ],
  w: [
    { source: 'w', target: 's', targetHandle: 'in0' },
    { source: 'g', target: 's', targetHandle: 'in1' },
    { source: 's', target: 'c', targetHandle: 'in0' },
    { source: 'c', target: 'g', targetHandle: 'in0' },
    { source: 'g', target: 'sc', targetHandle: 'in0' },
    { source: 'w', target: 'sc', targetHandle: 'in1' },
  ],
});

describe('step figures of a scope signal', () => {
  // y = PT1(T = 1) of w (step at t = 1) plus z (step at t = 11)
  const b = (wave: 'step' | 'sine' = 'step'): SimBlock[] => [
    { id: 'w', data: { kind: 'source', name: 'w', wave: 'step', amp: 1, t0: 1 } },
    { id: 'z', data: { kind: 'source', name: 'z', wave, amp: 0.5, t0: 11 } },
    { id: 's', data: { kind: 'sum', name: 's', signs: '++' } },
    { id: 'g', data: { kind: 'tf', name: 'G', spec: { kind: 'PT1', K: 1, T: 1 } } },
    { id: 'o', data: { kind: 'gain', name: 'o', K: 1 } },
  ];
  const w: SimWire[] = [
    { source: 'w', target: 's', targetHandle: 'in0' },
    { source: 'z', target: 's', targetHandle: 'in1' },
    { source: 's', target: 'g', targetHandle: 'in0' },
    { source: 'w', target: 'o', targetHandle: 'in0' },
  ];
  it('counts from the step and stops before the disturbance', () => {
    const r = simulate(b(), w, 21, 21000);
    const win = stepWindow(b(), w, 'g')!;
    expect(win).toEqual({ t0: 1, t1: 11 });
    const info = windowInfo(r.t, r.y.get('g')!, win)!;
    expect(info.settling).toBeCloseTo(Math.log(50), 2);
    expect(info.rise!).toBeCloseTo(Math.log(9), 2);
    expect(info.overshoot).toBeLessThan(0.01);
  });
  it('ignores sources that do not reach the signal, and gives nothing for other waveforms', () => {
    expect(stepWindow(b('sine'), w, 'o')).toEqual({ t0: 1, t1: Infinity });
    expect(stepWindow(b('sine'), w, 'g')).toBeNull();
  });
  it('gives nothing while the signal is still moving', () => {
    const r = simulate(b(), w, 2, 2000);
    expect(windowInfo(r.t, r.y.get('g')!, { t0: 1, t1: Infinity })).toBeNull();
  });
  it('keeps a peak of a single sample when thinning a curve', () => {
    const t = Array.from({ length: 5001 }, (_, i) => i / 100);
    const p = thinCurve(t, t.map((_, i) => (i === 1003 ? 13.2 : 0)));
    expect(p.length).toBeLessThan(900);
    expect(p.find((q) => q.y === 13.2)?.x).toBeCloseTo(10.03, 6);
    expect(p.at(-1)!.x).toBe(50);
  });
});

describe('block diagram simulator', () => {
  it('P controller + PT1: y = 0.8 (1 − e^{−5t})', () => {
    const { b, w } = loop({ kind: 'gain', name: 'R', K: 4 }, { kind: 'tf', name: 'G', spec: { kind: 'PT1', K: 1, T: 1 } });
    const r = simulate(b, w, 2, 2000);
    const y = r.y.get('g')!;
    expect(y[200]!).toBeCloseTo(0.8 * (1 - Math.exp(-1)), 2);
    expect(y.at(-1)!).toBeCloseTo(0.8, 3);
    expect(r.scopes[0]!.traces.map((t) => t.name)).toEqual(['G', 'w']);
    const lin = linearTF(b, w, 'w', 'g');
    expect(lin.ok).toBe(true);
    expect(lin.T!.num[0]! / lin.T!.den[0]!).toBeCloseTo(0.8, 6);
    expect(lin.T!.den.length).toBe(2);
    expect(lin.T!.den[0]!).toBeCloseTo(5, 6);
  });
  it('PI + PT1 removes the steady-state error and matches the closed loop poles', () => {
    const { b, w } = loop({ kind: 'tf', name: 'R', spec: { kind: 'PI', K: 2, Ti: 1 } }, { kind: 'tf', name: 'G', spec: { kind: 'PT1', K: 1, T: 1 } });
    const r = simulate(b, w, 10, 2000);
    expect(r.y.get('g')!.at(-1)!).toBeCloseTo(1, 3);
    const lin = linearTF(b, w, 'w', 'g');
    // PI zero cancels the PT1 pole: T = 2/(s + 2)
    expect(lin.T!.den.length).toBe(2);
    expect(lin.T!.den[0]!).toBeCloseTo(2, 4);
  });
  it('dead time shifts the response', () => {
    const b: SimBlock[] = [
      { id: 'u', data: { kind: 'source', name: 'u', wave: 'step' } },
      { id: 'g', data: { kind: 'tf', name: 'G', spec: { kind: 'PTt', K: 1, T: 1, Tt: 1 } } },
    ];
    const r = simulate(b, [{ source: 'u', target: 'g', targetHandle: 'in0' }], 3, 3000);
    const y = r.y.get('g')!;
    expect(y[900]!).toBeCloseTo(0, 6);
    expect(y[2000]!).toBeCloseTo(1 - Math.exp(-1), 2);
  });
  it('solves an algebraic loop exactly, with saturation', () => {
    const b: SimBlock[] = [
      { id: 'u', data: { kind: 'source', name: 'u', wave: 'step', amp: 1 } },
      { id: 's', data: { kind: 'sum', name: 'e', signs: '+-' } },
      { id: 'k', data: { kind: 'gain', name: 'K', K: 3 } },
      { id: 'q', data: { kind: 'sat', name: 'S', lo: -0.5, hi: 0.5 } },
    ];
    const w: SimWire[] = [
      { source: 'u', target: 's', targetHandle: 'in0' },
      { source: 'k', target: 's', targetHandle: 'in1' },
      { source: 's', target: 'k', targetHandle: 'in0' },
      { source: 'k', target: 'q', targetHandle: 'in0' },
    ];
    const r = simulate(b, w, 1, 10);
    expect(r.y.get('k')!.at(-1)!).toBeCloseTo(0.75, 9);
    expect(r.y.get('q')!.at(-1)!).toBeCloseTo(0.5, 9);
    expect(r.warnings.some((x) => /Algebraic/.test(x.key))).toBe(true);
  });
  it('unstable loop is reported', () => {
    const { b, w } = loop({ kind: 'gain', name: 'R', K: 20 }, { kind: 'tf', name: 'G', spec: { kind: 'PTn', K: 1, T: 1, n: 3 } });
    const lin = linearTF(b, w, 'w', 'g');
    expect(lin.T!.den.length).toBe(4);
    const r = simulate(b, w, 200, 4000);
    expect(r.warnings.some((x) => /unstable/.test(x.key)) || Math.abs(r.y.get('g')!.at(-1)!) > 1e6).toBe(true);
  });
  it('disturbance input: transfer function to the output', () => {
    const { b, w } = loop({ kind: 'gain', name: 'R', K: 4 }, { kind: 'tf', name: 'G', spec: { kind: 'PT1', K: 1, T: 1 } });
    // disturbance added at the plant input
    b.push({ id: 'z', data: { kind: 'source', name: 'z', wave: 'step' } }, { id: 's2', data: { kind: 'sum', name: 'u', signs: '++' } });
    const w2 = w.filter((x) => !(x.source === 'c' && x.target === 'g'));
    w2.push({ source: 'c', target: 's2', targetHandle: 'in0' }, { source: 'z', target: 's2', targetHandle: 'in1' }, { source: 's2', target: 'g', targetHandle: 'in0' });
    const lin = linearTF(b, w2, 'z', 'g');
    expect(lin.T!.num[0]! / lin.T!.den[0]!).toBeCloseTo(0.2, 6);
  });
  it('open loop cut at the summing point', () => {
    const { b, w } = loop({ kind: 'gain', name: 'R', K: 4 }, { kind: 'tf', name: 'G', spec: { kind: 'PT1', K: 1, T: 1 } });
    const L = openLoopTF(b, w, 's');
    expect(L.ok).toBe(true);
    expect(L.T!.num[0]! / L.T!.den[0]!).toBeCloseTo(4, 6);
    expect(L.T!.den.length).toBe(2);
  });
  it('filter block: Butterworth low-pass −3 dB at f_c, simulated step settles at 1', () => {
    const d = { kind: 'filter' as const, name: 'F', approx: 'butterworth' as const, ftype: 'lowpass' as const, order: 4, fc: 2 };
    expect(20 * Math.log10(freq(filterTF(d), 2 * Math.PI * 2).mag)).toBeCloseTo(-3.01, 1);
    const r = simulate([{ id: 'u', data: { kind: 'source', name: 'u', wave: 'step' } }, { id: 'f', data: d }], [{ source: 'u', target: 'f', targetHandle: 'in0' }], 5, 2000);
    expect(r.y.get('f')!.at(-1)!).toBeCloseTo(1, 3);
  });

  describe('parallel branches behind an integrator and a dead time', () => {
    const src = (id: string, target: string, k = 0): SimWire => ({ source: id, target, targetHandle: `in${k}` });
    const blocks: Record<string, SimBlock['data']> = {
      w: { kind: 'source', name: 'w', wave: 'step' },
      e: { kind: 'sum', name: 'e', signs: '+-' },
      R: { kind: 'tf', name: 'GR', spec: { kind: 'I', K: 0.375 } },
      G1: { kind: 'tf', name: 'G1', spec: { kind: 'PT1', K: 5.4, T: 0.278 } },
      K2: { kind: 'gain', name: 'K2', K: 0.2 },
      S1: { kind: 'sum', name: 'S1', signs: '++' },
      Gt: { kind: 'tf', name: 'Gt', spec: { kind: 'expr', expr: 'e^(-T_t*s)', vars: { T_t: 0.43 } } },
      K3: { kind: 'gain', name: 'K3', K: 1.6 },
      x: { kind: 'sum', name: 'x', signs: '++' },
      H: { kind: 'gain', name: 'H', K: 1 },
    };
    const w = [src('w', 'e'), src('H', 'e', 1), src('e', 'R'), src('R', 'G1'), src('R', 'K2'), src('R', 'K3'), src('G1', 'S1'), src('K2', 'S1', 1), src('S1', 'Gt'), src('Gt', 'x'), src('K3', 'x', 1), src('x', 'H')];
    /** L(jω) = K_I/(jω)·((K1/(1 + jωT) + K2)·Padé + K3), written out by hand */
    const byHand = (om: number) => {
      const d = 1 + (0.278 * om) ** 2;
      const a = { re: 5.4 / d + 0.2, im: (-5.4 * 0.278 * om) / d };
      const p = freq(pade(0.43), om);
      const g = { re: a.re * p.re - a.im * p.im + 1.6, im: a.re * p.im + a.im * p.re };
      return { re: (0.375 * g.im) / om, im: (-0.375 * g.re) / om };
    };
    // the order of the blocks on the sheet must not matter; the first one used to give a phase margin of 215.6°
    it.each(['w,e,R,G1,K2,S1,Gt,K3,x,H', 'H,x,K3,Gt,S1,K2,G1,R,e,w', 'K2,e,w,H,Gt,K3,G1,S1,R,x', 'x,R,w,G1,H,S1,K3,e,Gt,K2'])('order %s', (order) => {
      const b = order.split(',').map((id) => ({ id, data: blocks[id]! }));
      const L = openLoopTF(b, w, 'e').T!;
      const T = linearTF(b, w, 'w', 'x').T!;
      for (const om of [0.05, 0.5, 2, 3, 7, 20]) {
        const l = byHand(om);
        const f = freq(L, om);
        expect(Math.hypot(f.re - l.re, f.im - l.im) / Math.hypot(l.re, l.im)).toBeLessThan(1e-9);
        // T (1 + L) = L
        const t = freq(T, om);
        expect(t.re * (1 + l.re) - t.im * l.im).toBeCloseTo(l.re, 8);
        expect(t.re * l.im + t.im * (1 + l.re)).toBeCloseTo(l.im, 8);
      }
      const m = margins(L);
      expect(m.pm!).toBeCloseTo(28.3, 1);
      expect(m.gm!).toBeCloseTo(6.0, 1);
      expect(L.den.length - 1).toBe(5);
      expect(T.den.length - 1).toBe(5);
      expect(roots(T.den).every((p) => p.re < 0)).toBe(true);
    });
  });
  it('long chain with many small loops is solved quickly', () => {
    const b: SimBlock[] = [{ id: 'w', data: { kind: 'source', name: 'w', wave: 'step' } }];
    const w: SimWire[] = [];
    for (let k = 0; k < 15; k++) {
      b.push({ id: `s${k}`, data: { kind: 'sum', name: `s${k}`, signs: '+-' } }, { id: `g${k}`, data: { kind: 'gain', name: `g${k}`, K: 1 } });
      w.push({ source: k ? `g${k - 1}` : 'w', target: `s${k}`, targetHandle: 'in0' }, { source: `s${k}`, target: `g${k}`, targetHandle: 'in0' }, { source: `g${k}`, target: `s${k}`, targetHandle: 'in1' });
    }
    const T = linearTF(b, w, 'w', 'g14').T!;
    expect(T.num[0]! / T.den[0]!).toBeCloseTo(2 ** -15, 12);
  });
});
