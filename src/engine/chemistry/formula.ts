/** Chemical formulas: reading, atoms, charge, molar mass and the way they are written. */

/** Standard atomic weights, abridged (IUPAC 2021), g/mol; [mass number] for elements without a stable isotope. */
export const ATOMIC_MASS: Record<string, number> = Object.fromEntries(
  (
    'H 1.008 He 4.0026 Li 6.94 Be 9.0122 B 10.81 C 12.011 N 14.007 O 15.999 F 18.998 Ne 20.180 Na 22.990 Mg 24.305 Al 26.982 Si 28.085 P 30.974 S 32.06 Cl 35.45 Ar 39.95 K 39.098 Ca 40.078 ' +
    'Sc 44.956 Ti 47.867 V 50.942 Cr 51.996 Mn 54.938 Fe 55.845 Co 58.933 Ni 58.693 Cu 63.546 Zn 65.38 Ga 69.723 Ge 72.630 As 74.922 Se 78.971 Br 79.904 Kr 83.798 Rb 85.468 Sr 87.62 Y 88.906 ' +
    'Zr 91.224 Nb 92.906 Mo 95.95 Ru 101.07 Rh 102.91 Pd 106.42 Ag 107.87 Cd 112.41 In 114.82 Sn 118.71 Sb 121.76 Te 127.60 I 126.90 Xe 131.29 Cs 132.91 Ba 137.33 La 138.91 Ce 140.12 Pr 140.91 ' +
    'Nd 144.24 Sm 150.36 Eu 151.96 Gd 157.25 Tb 158.93 Dy 162.50 Ho 164.93 Er 167.26 Tm 168.93 Yb 173.05 Lu 174.97 Hf 178.49 Ta 180.95 W 183.84 Re 186.21 Os 190.23 Ir 192.22 Pt 195.08 Au 196.97 ' +
    'Hg 200.59 Tl 204.38 Pb 207.2 Bi 208.98 Th 232.04 Pa 231.04 U 238.03 Ra 226 Rn 222 Po 209 Pu 244'
  )
    .split(' ')
    .reduce<[string, number][]>((all, w, i, list) => (i % 2 ? all : [...all, [w, Number(list[i + 1])]]), []),
);

export type Atoms = Record<string, number>;
export interface Species {
  /** formula without charge, e.g. "SO4" */
  body: string;
  atoms: Atoms;
  charge: number;
}

const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻';
const DOWN = '₀₁₂₃₄₅₆₇₈₉';
const ELECTRON: Species = { body: 'e', atoms: {}, charge: -1 };

/** Atoms of a formula without charge: brackets of any kind and crystal water ("CuSO4·5H2O"). */
function atomsOf(text: string): Atoms | null {
  const total: Atoms = {};
  for (const part of text.split(/[·*•]/)) {
    const m = /^(\d*)(.+)$/.exec(part);
    if (!m) return null;
    const stack: Atoms[] = [{}];
    const s = m[2]!;
    let i = 0;
    const number = () => {
      const d = /^\d+/.exec(s.slice(i))?.[0] ?? '';
      i += d.length;
      return d ? Number(d) : 1;
    };
    while (i < s.length) {
      const c = s[i]!;
      if (c === '(' || c === '[') {
        stack.push({});
        i++;
      } else if (c === ')' || c === ']') {
        i++;
        if (stack.length < 2) return null;
        const inner = stack.pop()!;
        const n = number();
        for (const [el, k] of Object.entries(inner)) stack.at(-1)![el] = (stack.at(-1)![el] ?? 0) + k * n;
      } else {
        const el = /^[A-Z][a-z]?/.exec(s.slice(i))?.[0];
        const known = el && el in ATOMIC_MASS ? el : el && el[0]! in ATOMIC_MASS && el.length === 1 ? el : undefined;
        if (!known) return null;
        i += known.length;
        const n = number();
        if (n === 0) return null;
        stack.at(-1)![known] = (stack.at(-1)![known] ?? 0) + n;
      }
    }
    if (stack.length !== 1) return null;
    const f = m[1] ? Number(m[1]) : 1;
    for (const [el, k] of Object.entries(stack[0]!)) total[el] = (total[el] ?? 0) + k * f;
  }
  return Object.keys(total).length ? total : null;
}

/**
 * Reads "Fe3+", "MnO4-", "SO42-", "SO4^2-", "[Fe(CN)6]4-", "SO₄²⁻" and "e-". Without "^" the digits before the sign are
 * the charge for a single atom ("Fe3+"), otherwise only the last one of several ("SO42-", but "MnO4-" is 1−).
 */
export function parseSpecies(text: string): Species | null {
  let s = text.trim().replace(/\((aq|s|l|g)\)$/i, '').replace(/\s+/g, '').replace(/[−–]/g, '-');
  s = s.replace(new RegExp(`[${DOWN}]`, 'g'), (c) => String(DOWN.indexOf(c)));
  s = s.replace(new RegExp(`[${UP}]+`), (m) => `^${[...m].map((c) => '0123456789+-'[UP.indexOf(c)]).join('')}`);
  if (/^e(\^?-)?$/.test(s)) return ELECTRON;
  let charge = 0;
  let body = s;
  const clear = /^(.+)\^(?:(\d*)([+-])|([+-])(\d+))$/.exec(s);
  if (clear) {
    body = clear[1]!;
    charge = Number(clear[2] || clear[5] || 1) * ((clear[3] ?? clear[4]) === '-' ? -1 : 1);
  } else if (/[+-]$/.test(s)) {
    const [, front, digits, sign] = /^(.*?)(\d*)([+-])$/.exec(s)!;
    const single = /^[A-Z][a-z]?$/.test(front!);
    let n = 1;
    let rest = digits!;
    if (front!.endsWith(']')) [n, rest] = [Number(digits || 1), ''];
    else if (single && digits!.length === 1 && !(front === 'I' && digits === '3')) [n, rest] = [Number(digits), ''];
    else if (digits!.length > 1) [n, rest] = [Number(digits!.at(-1)), digits!.slice(0, -1)];
    body = front! + rest;
    charge = sign === '-' ? -n : n;
  }
  if (Math.abs(charge) > 8) return null;
  const atoms = atomsOf(body);
  return atoms && { body, atoms, charge };
}

export const molarMass = (s: Species) => Object.entries(s.atoms).reduce((m, [el, n]) => m + n * ATOMIC_MASS[el]!, 0);

const sup = (s: string) => [...s].map((c) => UP['0123456789+-'.indexOf(c)]).join('');
const signOf = (q: number, minus = '-') => (Math.abs(q) === 1 ? '' : String(Math.abs(q))) + (q < 0 ? minus : '+');

/** "SO₄²⁻" */
export function pretty(s: Species): string {
  if (s === ELECTRON || s.body === 'e') return 'e⁻';
  const body = s.body.replace(/(^|[·*•])(\d+)|(\d+)/g, (_, dot: string | undefined, lead: string | undefined, d: string | undefined) => (d ? [...d].map((c) => DOWN[Number(c)]).join('') : `${dot ? '·' : ''}${lead}`)).replace(/[*•]/g, '·');
  return body + (s.charge ? sup(signOf(s.charge)) : '');
}
/** LaTeX, upright */
export function texSpecies(s: Species): string {
  const body = s.body.replace(/(^|[·*•])(\d+)|(\d+)/g, (_, dot: string | undefined, lead: string | undefined, d: string | undefined) => (d ? `_{${d}}` : `${dot ? '\\cdot ' : ''}${lead}`));
  return `\\mathrm{${body}}${s.charge ? `^{${signOf(s.charge)}}` : ''}`;
}
/** one key for the same particle, however it was typed */
export const speciesKey = (s: Species) => `${Object.entries(s.atoms).sort(([a], [b]) => a.localeCompare(b)).map(([e, n]) => e + n).join('')}|${s.charge}`;
/** the formula as it can be typed again */
export const plain = (s: Species) => (s.body === 'e' ? 'e-' : s.body + (s.charge ? `^${signOf(s.charge)}` : ''));
