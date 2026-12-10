import { describe, expect, it } from 'vitest';
import { blockTF } from '../loop';
import { freq, margins, normalize, series } from '../poly';
import { constValue, exprParams, exprTex, exprTF, TfExprError } from '../tfexpr';

const close = (a: number[], b: number[]) => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 10));
};

describe('formula transfer functions', () => {
  it('reads the exam plant in jω with its parameters', () => {
    const src = 'K_S * w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2) * (1 - T_A*jw)/(1 + T_A*jw)';
    expect(exprParams(src)).toEqual(['K_S', 'w_0', 'D', 'T_A']);
    const g = normalize(exprTF(src, { K_S: 4, w_0: 2, D: 0.5, T_A: 0.2 }));
    // static gain K_S; the all-pass keeps |G|; PT2 at ω0: |G| = K_S/(2D) = 4
    expect(freq(g, 1e-9).mag).toBeCloseTo(4, 6);
    expect(freq(g, 2).mag).toBeCloseTo(4, 6);
    expect(exprTex(src).usesJw).toBe(true);
    expect(exprTex(src).tex).toContain('\\omega_{0}^{2}');
  });

  it('gives the exam crossover: PD K_R(1 + T_v jω) with K_R = 1/4, T_v = 2/3 → ω_d ≈ 3', () => {
    const R = exprTF('K_R(1 + T_v jw)', { K_R: 0.25, T_v: 2 / 3 });
    const S = exprTF('K_S*w0^2/((jw)^2+2*D*w0*jw+w0^2)*(1-T_A*jw)/(1+T_A*jw)', { K_S: 4, w_0: 2, D: 0.5, T_A: 0.2 });
    const m = margins(series(R, S));
    expect(m.wc).toBeGreaterThan(2.5);
    expect(m.wc).toBeLessThan(3.5);
    expect(m.pm).toBeGreaterThan(40);
  });

  it('accepts s, implicit products, decimal commas, superscripts and Greek', () => {
    close(exprTF('4/(s(1+2s))').den, [0, 1, 2]);
    close(exprTF('1/2s').den, [0, 2]);
    close(exprTF('1/(0,5s+1)').den, [1, 0.5]);
    close(exprTF('ω₀²/(s² + 2ζω₀s + ω₀²)', { omega_0: 2, zeta: 0.5 }).den, [4, 2, 1]);
    close(exprTF('j*w + 1').num, [1, 1]);
  });

  it('turns e^(-T s) into a dead time', () => {
    expect(exprTF('e^(-T_t s)/(1 + 4s)', { T_t: 0.5 }).delay).toBeCloseTo(0.5);
    expect(exprTF('exp(-2*s)').delay).toBeCloseTo(2);
    expect(() => exprTF('1 + e^(-s)')).toThrow(TfExprError);
  });

  it('reports errors instead of guessing', () => {
    expect(() => exprTF('w + 1')).toThrow(TfExprError);
    expect(() => exprTF('(s+1')).toThrow(TfExprError);
    expect(() => exprTF('1/0')).toThrow(TfExprError);
    expect(() => exprTF('s^s')).toThrow(TfExprError);
    expect(() => exprTF('K_{\\href}')).toThrow(TfExprError);
  });

  it('evaluates constant parameter values', () => {
    expect(constValue('2/3')).toBeCloseTo(2 / 3);
    expect(constValue('0,25')).toBeCloseTo(0.25);
    expect(constValue('1/(2*pi)')).toBeCloseTo(1 / (2 * Math.PI));
    expect(constValue('K')).toBeNull();
    expect(constValue('s')).toBeNull();
  });

  it('is a block kind of the loop engine; a broken formula acts as 1', () => {
    close(blockTF({ kind: 'expr', expr: 'K/(T*s+1)', vars: { K: 2, T: 3 } }).den, [1, 3]);
    close(blockTF({ kind: 'expr', expr: '((' }).num, [1]);
  });
});
