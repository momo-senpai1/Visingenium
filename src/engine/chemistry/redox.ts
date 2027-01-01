/** Redox reactions: oxidation numbers, half reactions in acid or base, and their sum without electrons. */

import { balanceVector, type Equation, type Term } from './balance';
import { parseSpecies, speciesKey, type Species } from './formula';
import { ANIONS, CATIONS, saltOf } from './ions';

const S = (f: string) => parseSpecies(f)!;
const ONE = ['Li', 'Na', 'K', 'Rb', 'Cs'];
const TWO = ['Be', 'Mg', 'Ca', 'Sr', 'Ba'];
const PEROXIDES = ['H2O2', 'Na2O2', 'K2O2', 'BaO2', 'HO2^-', 'O2^2-'].map((f) => speciesKey(S(f)));

/** Oxidation number of every element, or null when the simple rules do not decide it. Means for several atoms of one kind. */
export function oxidationNumbers(s: Species): Record<string, number> | null {
  const els = Object.keys(s.atoms);
  if (!els.length) return null;
  if (els.length === 1) return { [els[0]!]: s.charge / s.atoms[els[0]!]! };
  const out: Record<string, number> = {};
  const metals = els.filter((e) => ONE.includes(e) || TWO.includes(e) || e === 'Al');
  for (const e of els) {
    if (e === 'F') out[e] = -1;
    else if (ONE.includes(e)) out[e] = 1;
    else if (TWO.includes(e)) out[e] = 2;
    else if (e === 'Al') out[e] = 3;
    else if (e === 'H') out[e] = metals.length && els.length === 2 ? -1 : 1;
  }
  if (els.includes('O')) out.O = els.includes('F') && els.length === 2 ? 2 : PEROXIDES.includes(speciesKey(s)) ? -1 : -2;
  const rest = () => els.filter((e) => !(e in out));
  // the most electronegative one of what is left takes its usual negative number
  if (rest().length > 1) {
    const hit = [['Cl', -1], ['Br', -1], ['I', -1], ['N', -3], ['S', -2]].find(([e]) => rest().includes(e as string) && !els.includes('O'));
    if (hit) out[hit[0] as string] = hit[1] as number;
  }
  if (rest().length > 1) {
    // a salt such as CuSO4: the ions decide
    const salt = saltOf(s);
    if (!salt) return null;
    const an = oxidationNumbers(S(`${salt.an}^${ANIONS[salt.an]}-`));
    if (!an) return null;
    Object.assign(out, an, { [salt.cat === 'Fe3' ? 'Fe' : salt.cat]: CATIONS[salt.cat]! });
    if (salt.cat === 'NH4') return null;
  }
  const sum = () => els.reduce((q, e) => q + (out[e] ?? 0) * s.atoms[e]!, 0);
  const [last] = rest();
  if (last) out[last] = (s.charge - sum()) / s.atoms[last]!;
  return Math.abs(sum() - s.charge) < 1e-9 ? out : null;
}

export type Medium = 'acid' | 'base';
export interface HalfReaction {
  /** written as a reduction: oxidized form and electrons on the left */
  eq: Equation;
  electrons: number;
}
const H2O = S('H2O');
const Hp = S('H^+');
const OH = S('OH^-');
export const ELECTRON = S('e-');

/** Balances ox + … + n e⁻ → red + … with water and H⁺ (acid) or OH⁻ (base). Null when that is not possible. */
export function halfReaction(ox: Species, red: Species, medium: Medium): HalfReaction | null {
  const helpers = [H2O, medium === 'acid' ? Hp : OH, ELECTRON].filter((h) => ![ox, red].some((s) => speciesKey(s) === speciesKey(h)));
  const attempt = (list: Species[]) => {
    const x = balanceVector(list);
    if (!Array.isArray(x) || x[0] === 0 || x[1] === 0 || Math.sign(x[0]!) === Math.sign(x[1]!)) return null;
    const f = x[0]! > 0 ? 1 : -1;
    const terms = list.map((s, i) => ({ s, n: x[i]! * f }));
    const e = terms.find((t) => t.s === ELECTRON)?.n ?? 0;
    // electrons have to stand beside the oxidized form
    if (e <= 0) return null;
    return { eq: { left: terms.filter((t) => t.n > 0), right: terms.filter((t) => t.n < 0).map((t) => ({ s: t.s, n: -t.n })) }, electrons: e };
  };
  // with fewer helpers first: Fe³⁺/Fe²⁺ and O₂/H₂O₂ need no water, and the balance would not be unique with it
  for (const list of [[ELECTRON], helpers.filter((h) => h !== H2O), helpers]) {
    const r = attempt([ox, red, ...list]);
    if (r) return r;
  }
  return null;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const times = (e: Equation, k: number): Equation => ({ left: e.left.map((t) => ({ ...t, n: t.n * k })), right: e.right.map((t) => ({ ...t, n: t.n * k })) });
export const reversed = (e: Equation): Equation => ({ left: e.right, right: e.left });

export interface RedoxResult {
  /** already multiplied, reduction as written, oxidation turned round */
  reduction: Equation;
  oxidation: Equation;
  factors: [number, number];
  electrons: number;
  total: Equation;
}

/** `reduced`: half reaction of the oxidizing agent, `oxidized`: of the reducing agent (both given as reductions). */
export function combine(reduced: HalfReaction, oxidized: HalfReaction): RedoxResult | null {
  const lcm = (reduced.electrons * oxidized.electrons) / gcd(reduced.electrons, oxidized.electrons);
  const f1 = lcm / reduced.electrons;
  const f2 = lcm / oxidized.electrons;
  const reduction = times(reduced.eq, f1);
  const oxidation = times(reversed(oxidized.eq), f2);
  // what stands on both sides is taken away
  const net = new Map<string, Term>();
  const add = (terms: Term[], sign: number) => {
    for (const t of terms) {
      const k = speciesKey(t.s) + (t.s === ELECTRON ? 'e' : '');
      net.set(k, { s: t.s, n: (net.get(k)?.n ?? 0) + sign * t.n });
    }
  };
  add([...reduction.left, ...oxidation.left], 1);
  add([...reduction.right, ...oxidation.right], -1);
  const all = [...net.values()].filter((t) => t.n !== 0);
  if (!all.length) return null;
  const g = all.reduce((a, t) => gcd(a, Math.abs(t.n)), 0);
  const total = { left: all.filter((t) => t.n > 0).map((t) => ({ s: t.s, n: t.n / g })), right: all.filter((t) => t.n < 0).map((t) => ({ s: t.s, n: -t.n / g })) };
  return total.left.length && total.right.length ? { reduction, oxidation, factors: [f1, f2], electrons: lcm, total } : null;
}
