/** pH of mixtures and titration curves from the charge balance, with concentrations instead of activities (25 °C). */

export interface Solute {
  id: string;
  formula: string;
  /** charge of the fully protonated form of the acid system, and its pKa values */
  top: number;
  pKa: number[];
  /** strong ions that come along: Na⁺ counts +1, Cl⁻ counts −1 */
  strong: number;
  /** protons it can give away (acids) or take up (bases) down to the last equivalence point */
  protons: number;
  kind: 'acid' | 'base';
  /** largest concentration that dissolves at 25 °C, mol/L */
  limit?: number;
}
const acid = (id: string, formula: string, pKa: number[], strongProtons = 0): Solute => ({ id, formula, top: -strongProtons, pKa, strong: 0, protons: strongProtons + pKa.length, kind: 'acid' });
const strongBase = (id: string, formula: string, n: number, limit?: number): Solute => ({ id, formula, top: 0, pKa: [], strong: n, protons: n, kind: 'base', limit });
/** pKa at 25 °C and zero ionic strength (CRC Handbook of Chemistry and Physics). A strong proton is counted as given away. */
export const SOLUTES: Solute[] = [
  acid('hcl', 'HCl', [], 1),
  acid('hno3', 'HNO3', [], 1),
  acid('h2so4', 'H2SO4', [1.99], 1),
  acid('h3po4', 'H3PO4', [2.16, 7.21, 12.32]),
  acid('acetic', 'CH3COOH', [4.756]),
  acid('formic', 'HCOOH', [3.75]),
  acid('hf', 'HF', [3.2]),
  acid('oxalic', 'H2C2O4', [1.25, 3.81]),
  acid('citric', 'C6H8O7', [3.13, 4.76, 6.4]),
  { id: 'nh4cl', formula: 'NH4Cl', top: 1, pKa: [9.25], strong: -1, protons: 1, kind: 'acid' },
  strongBase('naoh', 'NaOH', 1),
  strongBase('koh', 'KOH', 1),
  strongBase('baoh2', 'Ba(OH)2', 2, 0.27),
  strongBase('caoh2', 'Ca(OH)2', 2, 0.02),
  { id: 'nh3', formula: 'NH3', top: 1, pKa: [9.25], strong: 0, protons: 1, kind: 'base' },
  { id: 'na2co3', formula: 'Na2CO3', top: 0, pKa: [6.35, 10.33], strong: 2, protons: 2, kind: 'base' },
  { id: 'nahco3', formula: 'NaHCO3', top: 0, pKa: [6.35, 10.33], strong: 1, protons: 1, kind: 'base' },
  { id: 'naac', formula: 'CH3COONa', top: 0, pKa: [4.756], strong: 1, protons: 1, kind: 'base' },
];
export const soluteById = (id: string) => SOLUTES.find((s) => s.id === id)!;
const PKW = 13.995;

/** share of each form, from fully protonated to the last one */
export function shares(pKa: number[], pH: number): number[] {
  const h = 10 ** -pH;
  let v = 1;
  const parts = [1, ...pKa.map((pk) => (v *= 10 ** -pk / h))];
  const sum = parts.reduce((a, b) => a + b, 0);
  return parts.map((p) => p / sum);
}
/** `c`: total concentrations in the mixture, mol/L */
export function pHOf(parts: { s: Solute; c: number }[]): number {
  const charge = (pH: number) => 10 ** -pH - 10 ** (pH - PKW) + parts.reduce((q, { s, c }) => q + c * (s.strong + shares(s.pKa, pH).reduce((a, x, i) => a + x * (s.top - i), 0)), 0);
  let lo = -2;
  let hi = 17;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (charge(m) > 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

export interface Titration {
  curve: { V: number; pH: number }[];
  equivalence: { V: number; pH: number; n: number }[];
  /** half way to an equivalence point pH ≈ pKa */
  half: { V: number; pH: number }[];
}
/** `sample` (volume in mL) with `titrant` added up to `Vmax` mL */
export function titration(sample: Solute, c0: number, V0: number, titrant: Solute, c1: number, Vmax: number, n = 400): Titration {
  const at = (V: number) => pHOf([{ s: sample, c: (c0 * V0) / (V0 + V) }, { s: titrant, c: (c1 * V) / (V0 + V) }]);
  const step = (c0 * V0) / (c1 * titrant.protons);
  const eq = Array.from({ length: sample.protons }, (_, i) => (i + 1) * step).filter((V) => V <= Vmax);
  // more points where the curve is steep
  const near = eq.flatMap((V) => [-0.02, -0.01, -0.004, -0.001, 0, 0.001, 0.004, 0.01, 0.02].map((d) => V * (1 + d)));
  const Vs = [...new Set([...Array.from({ length: n + 1 }, (_, i) => (i * Vmax) / n), ...near])].filter((V) => V >= 0 && V <= Vmax).sort((a, b) => a - b);
  return { curve: Vs.map((V) => ({ V, pH: at(V) })), equivalence: eq.map((V, i) => ({ V, pH: at(V), n: i + 1 })), half: eq.map((V) => ({ V: V - step / 2, pH: at(V - step / 2) })) };
}

export const INDICATORS = [
  { name: 'Methyl orange', from: 3.1, to: 4.4, colors: ['#e5484d', '#f5a623'] },
  { name: 'Methyl red', from: 4.4, to: 6.2, colors: ['#e5484d', '#f2d024'] },
  { name: 'Bromothymol blue', from: 6.0, to: 7.6, colors: ['#f2d024', '#3b82f6'] },
  { name: 'Phenolphthalein', from: 8.2, to: 10.0, colors: ['transparent', '#e24fa0'] },
] as const;
/** the indicator whose middle lies closest to the equivalence point, if the point lies inside or close to its range */
export function indicatorFor(pH: number) {
  const best = [...INDICATORS].sort((a, b) => Math.abs((a.from + a.to) / 2 - pH) - Math.abs((b.from + b.to) / 2 - pH))[0]!;
  return pH > best.from - 0.8 && pH < best.to + 0.8 ? best : null;
}
/** molar enthalpy of H⁺ + OH⁻ → H₂O at 25 °C, kJ/mol */
export const H_NEUTRAL = -55.8;
