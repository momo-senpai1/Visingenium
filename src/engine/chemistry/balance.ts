/** Balancing: the smallest whole numbers with which every element and the charge are the same on both sides. */

import { parseSpecies, pretty, speciesKey, texSpecies, type Species } from './formula';

export interface Term {
  n: number;
  s: Species;
}
export interface Equation {
  left: Term[];
  right: Term[];
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));

/**
 * Null space of the element and charge balance, in exact fractions (columns = species). One vector of whole numbers,
 * or the number of independent solutions when that is not one.
 */
export function balanceVector(species: Species[]): number[] | { solutions: number } {
  const elements = [...new Set(species.flatMap((s) => Object.keys(s.atoms)))];
  const rows = [...elements.map((el) => species.map((s) => BigInt(s.atoms[el] ?? 0))), species.map((s) => BigInt(s.charge))];
  const cols = species.length;
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < cols && r < rows.length; c++) {
    const p = rows.findIndex((row, i) => i >= r && row[c] !== 0n);
    if (p < 0) continue;
    [rows[r], rows[p]] = [rows[p]!, rows[r]!];
    for (let i = 0; i < rows.length; i++) {
      if (i === r || rows[i]![c] === 0n) continue;
      const a = rows[r]![c]!;
      const b = rows[i]![c]!;
      const row = rows[i]!.map((v, k) => v * a - rows[r]![k]! * b);
      const g = row.reduce(gcd, 0n);
      rows[i] = g > 1n ? row.map((v) => v / g) : row;
    }
    pivots.push(c);
    r++;
  }
  const free = [...Array(cols).keys()].filter((c) => !pivots.includes(c));
  if (free.length !== 1) return { solutions: free.length };
  const f = free[0]!;
  // x[pivot] = −row[f]/row[pivot] · x[f]
  const den = pivots.reduce((l, c, i) => { const d = rows[i]![c]! < 0n ? -rows[i]![c]! : rows[i]![c]!; return (l / gcd(l, d)) * d; }, 1n);
  const x = Array<bigint>(cols).fill(0n);
  x[f] = den;
  pivots.forEach((c, i) => (x[c] = (-rows[i]![f]! * den) / rows[i]![c]!));
  const g = x.reduce(gcd, 0n);
  return x.map((v) => Number(v / g));
}

export type BalanceResult = { ok: true; eq: Equation } | { ok: false; reason: 'formula' | 'form' | 'impossible' | 'several' | 'side'; what?: string };

/** The ways to write the arrow, longer ones before their parts; all become → first. */
const ARROWS = ['<=>', '<->', '-->', '->', '=>', '⇌', '='];
const parts = (side: string) => (/\s\+\s/.test(side) ? side.split(/\s+\+\s+/) : side.split(/\+(?=[A-Z([\d])/)).map((p) => p.trim()).filter(Boolean);

/** Species of one side; numbers in front are ignored, because they are worked out. */
export function parseSide(side: string): Species[] | { bad: string } {
  const out: Species[] = [];
  for (const p of parts(side)) {
    const s = parseSpecies(p.replace(/^\d+\s*(?=[A-Z([e])/, ''));
    if (!s) return { bad: p };
    if (!out.some((o) => speciesKey(o) === speciesKey(s))) out.push(s);
  }
  return out;
}

export function balance(left: Species[], right: Species[]): BalanceResult {
  if (!left.length || !right.length) return { ok: false, reason: 'form' };
  const x = balanceVector([...left, ...right]);
  if (!Array.isArray(x)) return { ok: false, reason: x.solutions ? 'several' : 'impossible' };
  const sign = Math.sign(x.find((v) => v !== 0) ?? 0);
  const l = left.map((s, i) => ({ s, n: x[i]! * sign }));
  const r = right.map((s, i) => ({ s, n: -x[left.length + i]! * sign }));
  if ([...l, ...r].some((t) => t.n === 0)) return { ok: false, reason: 'impossible' };
  if ([...l, ...r].some((t) => t.n < 0)) return { ok: false, reason: 'side' };
  return { ok: true, eq: { left: l, right: r } };
}

export function balanceText(text: string): BalanceResult {
  const sides = ARROWS.reduce((s, a) => s.replaceAll(a, '→'), text).split('→').map((s) => s.trim());
  if (sides.length !== 2) return { ok: false, reason: 'form' };
  const [l, r] = sides.map(parseSide) as [ReturnType<typeof parseSide>, ReturnType<typeof parseSide>];
  if ('bad' in l) return { ok: false, reason: 'formula', what: l.bad };
  if ('bad' in r) return { ok: false, reason: 'formula', what: r.bad };
  return balance(l, r);
}

const side = (terms: Term[], f: (s: Species) => string, gap: string) => terms.map((t) => (t.n === 1 ? '' : `${t.n}${gap}`) + f(t.s)).join(' + ');
export const prettyEquation = (e: Equation, arrow = '→') => `${side(e.left, pretty, ' ')} ${arrow} ${side(e.right, pretty, ' ')}`;
export const texEquation = (e: Equation, arrow = '\\rightarrow') => `${side(e.left, texSpecies, '\\,')} ${arrow} ${side(e.right, texSpecies, '\\,')}`;
export const chargeOf = (terms: Term[]) => terms.reduce((q, t) => q + t.n * t.s.charge, 0);
export const atomsOfSide = (terms: Term[]) => {
  const out: Record<string, number> = {};
  for (const t of terms) for (const [el, n] of Object.entries(t.s.atoms)) out[el] = (out[el] ?? 0) + n * t.n;
  return out;
};
