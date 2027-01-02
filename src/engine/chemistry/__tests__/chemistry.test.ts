import { describe, expect, it } from 'vitest';
import { atomsOfSide, balanceText, chargeOf, prettyEquation, type Equation } from '../balance';
import { indicatorFor, pHOf, soluteById, titration } from '../acid';
import { COUPLES, coupleById } from '../couples';
import { ELECTROLYTES, electronsOf, faraday, galvanic } from '../electro';
import { molarMass, parseSpecies, plain, pretty, speciesKey, texSpecies } from '../formula';
import { MOLAR_VOLUME, react, runReaction } from '../react';
import { combine, halfReaction, oxidationNumbers, type Medium } from '../redox';

const S = (f: string) => parseSpecies(f)!;
const eq = (t: string) => {
  const r = balanceText(t);
  return r.ok ? prettyEquation(r.eq) : r.reason;
};
const isBalanced = (e: Equation) => {
  expect(atomsOfSide(e.left)).toEqual(expect.objectContaining(atomsOfSide(e.right)));
  expect(atomsOfSide(e.right)).toEqual(expect.objectContaining(atomsOfSide(e.left)));
  expect(chargeOf(e.left)).toBe(chargeOf(e.right));
};

describe('formulas', () => {
  it('reads charges the way they are typed', () => {
    const q = (f: string) => [S(f).body, S(f).charge];
    expect(q('Fe3+')).toEqual(['Fe', 3]);
    expect(q('MnO4-')).toEqual(['MnO4', -1]);
    expect(q('SO42-')).toEqual(['SO4', -2]);
    expect(q('SO4^2-')).toEqual(['SO4', -2]);
    expect(q('SO₄²⁻')).toEqual(['SO4', -2]);
    expect(q('Cr2O72-')).toEqual(['Cr2O7', -2]);
    expect(q('NH4+')).toEqual(['NH4', 1]);
    expect(q('[Fe(CN)6]4-')).toEqual(['[Fe(CN)6]', -4]);
    expect(q('I3-')).toEqual(['I3', -1]);
    expect(q('Na+')).toEqual(['Na', 1]);
    expect(speciesKey(S('SO4 2-'))).toBe(speciesKey(S('SO4^2-')));
  });
  it('counts atoms, also in brackets and crystal water', () => {
    expect(S('Fe2(SO4)3').atoms).toEqual({ Fe: 2, S: 3, O: 12 });
    expect(S('CuSO4·5H2O').atoms).toEqual({ Cu: 1, S: 1, O: 9, H: 10 });
    expect(molarMass(S('CuSO4·5H2O'))).toBeCloseTo(249.68, 1);
    expect(molarMass(S('H2O'))).toBeCloseTo(18.015, 3);
    for (const bad of ['', 'Xx2', 'H2(O', 'h2o', 'H0', '2']) expect(parseSpecies(bad)).toBeNull();
  });
  it('writes them', () => {
    expect(pretty(S('SO42-'))).toBe('SO₄²⁻');
    expect(pretty(S('CuSO4*5H2O'))).toBe('CuSO₄·5H₂O');
    expect(texSpecies(S('Fe3+'))).toBe('\\mathrm{Fe}^{3+}');
    for (const c of COUPLES) for (const f of [c.ox, c.red]) expect(plain(S(f))).toBe(f);
  });
});

describe('balancing', () => {
  it('finds the smallest whole numbers', () => {
    expect(eq('H2 + O2 -> H2O')).toBe('2 H₂ + O₂ → 2 H₂O');
    expect(eq('C3H8+O2=CO2+H2O')).toBe('C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O');
    expect(eq('KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2')).toBe('2 KMnO₄ + 16 HCl → 2 KCl + 2 MnCl₂ + 8 H₂O + 5 Cl₂');
    expect(eq('MnO4- + Fe2+ + H+ -> Mn2+ + Fe3+ + H2O')).toBe('MnO₄⁻ + 5 Fe²⁺ + 8 H⁺ → Mn²⁺ + 5 Fe³⁺ + 4 H₂O');
  });
  it('says no instead of guessing', () => {
    expect(eq('H2 + O2 -> CO2')).toBe('impossible');
    expect(eq('H2 + O2')).toBe('form');
    expect(eq('H2 + Qq -> H2O')).toBe('formula');
    expect(eq('H2O2 + KMnO4 + H2SO4 -> K2SO4 + MnSO4 + O2 + H2O')).toBe('several');
    expect(eq('H2O + O2 -> H2')).toBe('side');
  });
});

describe('two substances', () => {
  const r = (a: string, b: string) => {
    const o = react(S(a), S(b));
    if (o.kind === 'reaction') isBalanced(o.eq);
    return o.kind === 'reaction' ? prettyEquation(o.eq) : o.kind;
  };
  it('knows the textbook reactions, in either order', () => {
    expect(r('HCl', 'NaOH')).toBe('HCl + NaOH → H₂O + NaCl');
    expect(r('Ca(OH)2', 'H3PO4')).toBe('3 Ca(OH)₂ + 2 H₃PO₄ → Ca₃(PO₄)₂ + 6 H₂O');
    expect(r('CaCO3', 'HCl')).toBe('CaCO₃ + 2 HCl → CaCl₂ + H₂O + CO₂');
    expect(r('AgNO3', 'NaCl')).toBe('AgNO₃ + NaCl → AgCl + NaNO₃');
    expect(r('CuSO4', 'NaOH')).toBe('CuSO₄ + 2 NaOH → Cu(OH)₂ + Na₂SO₄');
    expect(r('Zn', 'HCl')).toBe('Zn + 2 HCl → ZnCl₂ + H₂');
    expect(r('Zn', 'CuSO4')).toBe('Zn + CuSO₄ → ZnSO₄ + Cu');
    expect(r('C2H5OH', 'O2')).toBe('C₂H₅OH + 3 O₂ → 2 CO₂ + 3 H₂O');
    expect(r('Na', 'H2O')).toBe('2 Na + 2 H₂O → 2 NaOH + H₂');
    expect(r('Fe', 'Cl2')).toBe('2 Fe + 3 Cl₂ → 2 FeCl₃');
    expect(r('NH3', 'HCl')).toBe('NH₃ + HCl → NH₄Cl');
    expect(r('CO2', 'Ca(OH)2')).toBe('CO₂ + Ca(OH)₂ → CaCO₃ + H₂O');
    expect(r('CuO', 'H2SO4')).toBe('CuO + H₂SO₄ → CuSO₄ + H₂O');
    expect(r('Fe2O3', 'HCl')).toBe('Fe₂O₃ + 6 HCl → 2 FeCl₃ + 3 H₂O');
    expect(r('NH4Cl', 'NaOH')).toBe('NH₄Cl + NaOH → NH₃ + H₂O + NaCl');
    expect(r('CH3COONa', 'HCl')).toBe('CH₃COONa + HCl → NaCl + CH₃COOH');
    for (const [a, b] of [['O2', 'CH4'], ['H2O', 'CaO'], ['HCl', 'Zn']] as const) expect(r(a, b)).toContain('→');
  });
  it('sees when nothing happens', () => {
    for (const [a, b] of [['NaCl', 'KNO3'], ['Cu', 'HCl'], ['Cu', 'ZnSO4'], ['AgCl', 'HNO3'], ['BaSO4', 'HCl'], ['CuS', 'HCl'], ['Au', 'O2']] as const) expect([a, b, r(a, b)]).toEqual([a, b, 'none']);
  });
  it('refuses what it has no rule for', () => {
    for (const [a, b] of [['Cu', 'HNO3'], ['CuSO4', 'KI'], ['FeCl3', 'Na2CO3'], ['C6H6', 'Br2'], ['CuSO4', 'NH3'], ['KMnO4', 'HCl'], ['Fe3+', 'I-'], ['FeCl3', 'Cu']] as const) expect([a, b, r(a, b)]).toEqual([a, b, 'unknown']);
  });
  it('gives balanced equations for every pair of ions it knows', () => {
    const all = ['HCl', 'H2SO4', 'HNO3', 'CH3COOH', 'H3PO4', 'NaOH', 'Ca(OH)2', 'Al(OH)3', 'NH3', 'CO2', 'SO2', 'CaO', 'Fe2O3', 'AgNO3', 'Pb(NO3)2', 'BaCl2', 'Na2CO3', 'NaHCO3', 'Na2S', 'K2CrO4', 'KI', 'FeCl3', 'FeSO4', 'CuSO4', 'Al2(SO4)3', 'NH4Cl', 'Zn', 'Fe', 'Al', 'Mg', 'Na', 'Cu', 'Ag', 'O2', 'H2', 'Cl2', 'S', 'N2', 'H2O', 'CH4'];
    for (const a of all) for (const b of all) r(a, b);
  });
  it('runs until something is used up', () => {
    const b = balanceText('HCl + NaOH -> NaCl + H2O');
    if (!b.ok) throw new Error();
    const x = runReaction(b.eq, [0.01, 0.005]);
    expect(x.rows.map((q) => q.after)).toEqual([0.005, 0, 0.005, 0.005]);
    expect(x.limiting).toEqual([1]);
    expect(MOLAR_VOLUME).toBeCloseTo(24.465, 2);
  });
});

describe('redox', () => {
  const half = (id: string, m: Medium) => halfReaction(S(coupleById(id)!.ox), S(coupleById(id)!.red), m)!;
  it('knows oxidation numbers', () => {
    const n = (f: string) => oxidationNumbers(S(f));
    expect(n('MnO4^-')).toEqual({ Mn: 7, O: -2 });
    expect(n('Cr2O7^2-')).toEqual({ Cr: 6, O: -2 });
    expect(n('H2O2')).toEqual({ H: 1, O: -1 });
    expect(n('NaH')).toEqual({ Na: 1, H: -1 });
    expect(n('KMnO4')).toEqual({ K: 1, Mn: 7, O: -2 });
    expect(n('CuSO4')).toEqual({ Cu: 2, S: 6, O: -2 });
    expect(n('NH4^+')).toEqual({ N: -3, H: 1 });
    expect(n('S4O6^2-')).toEqual({ S: 2.5, O: -2 });
    expect(n('OF2')).toEqual({ O: 2, F: -1 });
    expect(n('C2H5OH')!.C).toBe(-2);
    expect(n('FeS')).toEqual({ Fe: 2, S: -2 });
    expect(n('Fe(SCN)3')).toBeNull();
  });
  it('balances every couple of the table with atoms, charge and electrons', () => {
    for (const c of COUPLES) {
      const m = c.medium === 'base' ? 'base' : 'acid';
      const h = halfReaction(S(c.ox), S(c.red), m);
      expect(h, c.id).not.toBeNull();
      isBalanced(h!.eq);
    }
    expect(half('MnO4^-/Mn^2+', 'acid').electrons).toBe(5);
    expect(half('Cr2O7^2-/Cr^3+', 'acid').electrons).toBe(6);
    expect(half('MnO4^-/MnO2 (base)', 'base').electrons).toBe(3);
    expect(half('O2/OH^- (base)', 'base').electrons).toBe(4);
    expect(half('H2O2/H2O', 'acid').electrons).toBe(2);
  });
  it('adds them up without electrons', () => {
    const x = combine(half('MnO4^-/Mn^2+', 'acid'), half('Fe^3+/Fe^2+', 'acid'))!;
    expect(prettyEquation(x.total)).toBe('MnO₄⁻ + 8 H⁺ + 5 Fe²⁺ → Mn²⁺ + 4 H₂O + 5 Fe³⁺');
    expect(chargeOf(x.total.left)).toBe(17);
    expect(x.factors).toEqual([1, 5]);
    const y = combine(half('Cr2O7^2-/Cr^3+', 'acid'), half('CO2/H2C2O4', 'acid'))!;
    expect(prettyEquation(y.total)).toBe('Cr₂O₇²⁻ + 8 H⁺ + 3 H₂C₂O₄ → 2 Cr³⁺ + 7 H₂O + 6 CO₂');
    for (const a of COUPLES) for (const b of COUPLES) {
      if (a === b || (a.medium === 'base') !== (b.medium === 'base')) continue;
      const m = a.medium === 'base' ? 'base' : 'acid';
      const z = combine(half(a.id, m), half(b.id, m));
      if (z) isBalanced(z.total);
    }
  });
});

describe('acids and bases', () => {
  const mix = (a: string, ca: number, b?: string, cb = 0) => pHOf([{ s: soluteById(a), c: ca }, ...(b ? [{ s: soluteById(b), c: cb }] : [])]);
  it('gives the known pH values', () => {
    expect(mix('hcl', 0.01 / 0.15, 'naoh', 0.005 / 0.15)).toBeCloseTo(1.477, 2);
    expect(mix('hcl', 0)).toBeCloseTo(7, 1);
    expect(mix('acetic', 0.1)).toBeCloseTo(2.88, 1);
    expect(mix('acetic', 0.1, 'naac', 0.1)).toBeCloseTo(4.756, 1);
    expect(mix('naoh', 0.1)).toBeCloseTo(13, 1);
    expect(mix('nh3', 0.1)).toBeCloseTo(11.12, 1);
    expect(mix('na2co3', 0.1)).toBeCloseTo(11.65, 1);
    expect(mix('nahco3', 0.1)).toBeCloseTo(8.34, 1);
    expect(mix('h2so4', 0.05)).toBeCloseTo(1.24, 1);
    expect(mix('caoh2', 0.01)).toBeCloseTo(12.3, 1);
  });
  it('draws a titration with its equivalence points', () => {
    const t = titration(soluteById('acetic'), 0.1, 100, soluteById('naoh'), 0.1, 200);
    expect(t.equivalence).toHaveLength(1);
    expect(t.equivalence[0]!.V).toBeCloseTo(100, 6);
    expect(t.equivalence[0]!.pH).toBeCloseTo(8.73, 1);
    expect(t.half[0]!.pH).toBeCloseTo(4.76, 1);
    expect(indicatorFor(t.equivalence[0]!.pH)?.name).toBe('Phenolphthalein');
    expect(t.curve.every((p, i) => !i || p.pH >= t.curve[i - 1]!.pH)).toBe(true);
    expect(titration(soluteById('h3po4'), 0.1, 10, soluteById('naoh'), 0.1, 40).equivalence.map((e) => Math.round(e.V))).toEqual([10, 20, 30]);
    const b = titration(soluteById('na2co3'), 0.1, 10, soluteById('hcl'), 0.1, 40);
    expect(b.equivalence.map((e) => Math.round(e.V))).toEqual([10, 20]);
    expect(b.equivalence[0]!.pH).toBeCloseTo(8.3, 0);
  });
});

describe('electrochemistry', () => {
  it('gives the voltage of the Daniell cell and follows Nernst', () => {
    const c = galvanic({ id: 'Zn^2+/Zn', c: 1 }, { id: 'Cu^2+/Cu', c: 1 }, 298.15);
    expect(c.U).toBeCloseTo(1.1037, 4);
    expect(c.cathode.couple.red).toBe('Cu');
    expect(galvanic({ id: 'Cu^2+/Cu', c: 1 }, { id: 'Cu^2+/Cu', c: 0.1 }, 298.15).U).toBeCloseTo(0.0296, 3);
    expect(electronsOf(coupleById('Al^3+/Al')!)).toBe(3);
  });
  it('gives the mass by Faraday and least voltages that fit the table', () => {
    // 1 A for one hour: 1.186 g copper
    expect(faraday(1, 3600, 2) * 63.546).toBeCloseTo(1.1855, 3);
    const E = (id: string) => coupleById(id)!.E0;
    const U = Object.fromEntries(ELECTROLYTES.map((e) => [e.id, e.U0]));
    expect(U.cuso4).toBeCloseTo(E('O2/H2O') - E('Cu^2+/Cu'), 2);
    expect(U.cucl2).toBeCloseTo(E('Cl2/Cl^-') - E('Cu^2+/Cu'), 2);
    expect(U.nacl).toBeCloseTo(E('Cl2/Cl^-') - E('H2O/H2 (base)'), 2);
    expect(U.agno3).toBeCloseTo(E('O2/H2O') - E('Ag^+/Ag'), 2);
  });
});

describe('reaction arrow', () => {
  it.each(['->', '-->', '=>', '=', '<=>', '<->', '⇌', '→'])('reads %s with and without spaces', (a) => {
    const want = balanceText('H2 + O2 → H2O');
    expect(want.ok).toBe(true);
    expect(balanceText(`H2 + O2 ${a} H2O`)).toEqual(want);
    expect(balanceText(`H2+O2${a}H2O`)).toEqual(want);
  });
  it('wants exactly one arrow', () => {
    expect(balanceText('H2 + O2')).toMatchObject({ ok: false, reason: 'form' });
    expect(balanceText('H2 -> O2 -> H2O')).toMatchObject({ ok: false, reason: 'form' });
  });
});
