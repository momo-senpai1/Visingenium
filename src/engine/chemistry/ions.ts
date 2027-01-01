/** Salts, acids and bases as pairs of ions, and which of them dissolve in water (the usual solubility rules). */

import { parseSpecies, speciesKey, type Species } from './formula';

export const CATIONS: Record<string, number> = { H: 1, Li: 1, Na: 1, K: 1, NH4: 1, Ag: 1, Mg: 2, Ca: 2, Sr: 2, Ba: 2, Zn: 2, Fe: 2, Cu: 2, Pb: 2, Ni: 2, Co: 2, Mn: 2, Sn: 2, Cd: 2, Al: 3, Cr: 3, Fe3: 3 };
export const ANIONS: Record<string, number> = { F: 1, Cl: 1, Br: 1, I: 1, NO3: 1, ClO4: 1, OH: 1, HCO3: 1, CH3COO: 1, O: 2, S: 2, SO4: 2, SO3: 2, CO3: 2, CrO4: 2, PO4: 3 };

export interface Salt {
  cat: string;
  an: string;
  nCat: number;
  nAn: number;
}
const symbol = (cat: string) => (cat === 'Fe3' ? 'Fe' : cat);
const group = (ion: string, n: number) => (n === 1 ? ion : /^[A-Z][a-z]?$/.test(ion) ? `${ion}${n}` : `(${ion})${n}`);

export function salt(cat: string, an: string): Salt {
  const a = CATIONS[cat]!;
  const b = ANIONS[an]!;
  const g = a % b === 0 ? b : b % a === 0 ? a : 1;
  return { cat, an, nCat: b / g, nAn: a / g };
}
/** Fe₂(SO₄)₃, H₂SO₄, but CH₃COOH and (CH₃COO)₂Ca */
export function saltFormula({ cat, an, nCat, nAn }: Salt): string {
  if (an === 'CH3COO') return `${group(an, nAn)}${symbol(cat) === 'NH4' ? 'NH4' : symbol(cat)}`;
  return group(symbol(cat), nCat) + group(an, nAn);
}
export const cationSpecies = (cat: string): Species => parseSpecies(`${symbol(cat)}^${CATIONS[cat]}+`)!;
export const anionSpecies = (an: string): Species => parseSpecies(`${an}^${ANIONS[an]}-`)!;

const TABLE = new Map<string, Salt>();
for (const cat of Object.keys(CATIONS)) for (const an of Object.keys(ANIONS)) {
  // water and the oxides of H and NH4 are no salts
  if (an === 'O' && (cat === 'H' || cat === 'NH4')) continue;
  if (cat === 'H' && (an === 'OH' || an === 'HCO3')) continue;
  const s = salt(cat, an);
  const key = speciesKey(parseSpecies(saltFormula(s))!);
  if (!TABLE.has(key)) TABLE.set(key, s);
}
export const saltOf = (s: Species) => (s.charge === 0 ? TABLE.get(speciesKey(s)) : undefined);

const ALKALI = ['Li', 'Na', 'K', 'NH4', 'H'];
/** Solubility in water at room temperature; "some": sparingly soluble. */
export function solubility(cat: string, an: string): 'yes' | 'some' | 'no' {
  if (ALKALI.includes(cat)) return cat === 'Li' && (an === 'PO4' || an === 'F' || an === 'CO3') ? 'some' : 'yes';
  if (['NO3', 'ClO4', 'HCO3'].includes(an)) return 'yes';
  if (an === 'CH3COO') return cat === 'Ag' ? 'some' : 'yes';
  if (['Cl', 'Br', 'I'].includes(an)) return cat === 'Ag' ? 'no' : cat === 'Pb' ? (an === 'I' ? 'no' : 'some') : 'yes';
  if (an === 'F') return ['Ag', 'Sn', 'Cu', 'Ni', 'Co', 'Cd', 'Zn', 'Mn', 'Cr', 'Fe3', 'Fe', 'Al'].includes(cat) ? 'some' : cat === 'Ba' ? 'some' : 'no';
  if (an === 'SO4') return ['Ba', 'Sr', 'Pb'].includes(cat) ? 'no' : ['Ca', 'Ag'].includes(cat) ? 'some' : 'yes';
  if (an === 'OH') return cat === 'Ba' ? 'yes' : ['Ca', 'Sr'].includes(cat) ? 'some' : 'no';
  if (an === 'S') return ['Ca', 'Sr', 'Ba', 'Mg'].includes(cat) ? 'some' : 'no';
  if (an === 'CrO4') return ['Mg', 'Ca', 'Cu', 'Zn', 'Ni', 'Co', 'Mn', 'Cd'].includes(cat) ? 'some' : 'no';
  return 'no';
}
