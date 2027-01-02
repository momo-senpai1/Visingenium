/**
 * What two substances become. Only textbook reactions that follow from clear rules; everything else is refused,
 * because a wrong product would look just as convincing as a right one.
 */

import { balance, type Equation } from './balance';
import { metalE0 } from './couples';
import { parseSpecies, speciesKey, type Species } from './formula';
import { ANIONS, CATIONS, salt, saltFormula, saltOf, solubility, type Salt } from './ions';

export type Outcome =
  | { kind: 'reaction'; type: string; eq: Equation; notes: string[]; solid: string[]; gas: string[] }
  | { kind: 'none'; reason: string }
  | { kind: 'unknown'; reason: string };

const S = (f: string) => parseSpecies(f)!;
const is = (s: Species, f: string) => speciesKey(s) === speciesKey(S(f));
const element = (s: Species) => (s.charge === 0 && Object.keys(s.atoms).length === 1 ? Object.keys(s.atoms)[0]! : null);

/** the ion a metal usually forms with acids, salts and halogens */
const METAL_ION: Record<string, string> = { Li: 'Li', Na: 'Na', K: 'K', Ag: 'Ag', Mg: 'Mg', Ca: 'Ca', Ba: 'Ba', Zn: 'Zn', Fe: 'Fe', Cu: 'Cu', Pb: 'Pb', Ni: 'Ni', Co: 'Co', Mn: 'Mn', Sn: 'Sn', Cd: 'Cd', Al: 'Al', Cr: 'Cr' };
const HALOGEN: Record<string, string> = { F: 'F', Cl: 'Cl', Br: 'Br', I: 'I' };
const OXIDE: Record<string, string> = { Li: 'Li2O', Mg: 'MgO', Ca: 'CaO', Al: 'Al2O3', Zn: 'ZnO', Cu: 'CuO', Fe: 'Fe3O4', C: 'CO2', S: 'SO2', P: 'P4O10', H: 'H2O', Si: 'SiO2', Pb: 'PbO', Na: 'Na2O2', Ti: 'TiO2' };
const WITH_WATER: Record<string, string> = { CO2: 'H2CO3', SO2: 'H2SO3', SO3: 'H2SO4', P4O10: 'H3PO4' };
const REDUCING = ['S', 'I', 'SO3', 'Br'];

function reaction(type: string, left: (Species | string)[], right: string[], extra: Partial<{ notes: string[]; solid: string[]; gas: string[] }> = {}): Outcome {
  const r = balance(left.map((x) => (typeof x === 'string' ? S(x) : x)), [...new Set(right)].map(S));
  if (!r.ok) return { kind: 'unknown', reason: 'The products do not balance.' };
  return { kind: 'reaction', type, eq: r.eq, notes: extra.notes ?? [], solid: extra.solid ?? [], gas: extra.gas ?? [] };
}

/** what "cation + anion" turns into in water */
function product(cat: string, an: string): { formulas: string[]; drive: 'water' | 'gas' | 'solid' | 'weak' | null; solid?: string; gas?: string } {
  if (cat === 'H' && (an === 'OH' || an === 'O')) return { formulas: ['H2O'], drive: 'water' };
  if (cat === 'H' && (an === 'CO3' || an === 'HCO3')) return { formulas: ['H2O', 'CO2'], drive: 'gas', gas: 'CO2' };
  if (cat === 'H' && an === 'SO3') return { formulas: ['H2O', 'SO2'], drive: 'gas', gas: 'SO2' };
  if (cat === 'H' && an === 'S') return { formulas: ['H2S'], drive: 'gas', gas: 'H2S' };
  if (cat === 'NH4' && (an === 'OH' || an === 'O')) return { formulas: ['NH3', 'H2O'], drive: 'gas', gas: 'NH3' };
  const f = cat === 'Ag' && an === 'OH' ? 'Ag2O' : saltFormula(salt(cat, an));
  if (cat === 'H') return { formulas: [f], drive: ['CH3COO', 'PO4', 'F'].includes(an) ? 'weak' : null };
  if (cat === 'Ag' && an === 'OH') return { formulas: [f, 'H2O'], drive: 'solid', solid: f };
  return { formulas: [f], drive: solubility(cat, an) === 'no' ? 'solid' : null, solid: solubility(cat, an) === 'no' ? f : undefined };
}

function exchange(a: Species, b: Species, x: Salt, y: Salt): Outcome {
  if (x.cat === y.cat || x.an === y.an) {
    if (x.cat === 'H' && y.cat === 'H') return { kind: 'none', reason: 'Two acids only mix.' };
    return { kind: 'none', reason: 'Both have an ion in common, so swapping the ions gives the same substances.' };
  }
  const hasAcid = x.cat === 'H' || y.cat === 'H';
  const [acid, other] = x.cat === 'H' ? [x, y] : [y, x];
  // reactions with electrons do not follow the rules for ions
  const both = [x, y];
  const has = (cat: string, an: string) => both.some((s) => s.cat === cat) && both.some((s) => s.an === an);
  if (['Fe3', 'Cu'].some((c) => has(c, 'I')) || (has('Fe3', 'S') || has('Fe3', 'SO3') || has('Cr', 'S')) || (hasAcid && acid.an === 'NO3' && (REDUCING.includes(other.an) || other.cat === 'Fe')) || (hasAcid && other.an === 'CrO4'))
    return { kind: 'unknown', reason: 'Electrons can move here. Use the page “Redox equations”.' };
  if (!hasAcid) {
    for (const s of both) if (s.an === 'O') return { kind: 'unknown', reason: 'There is no simple rule for this oxide and this substance.' };
    for (const s of both) if (solubility(s.cat, s.an) === 'no') return { kind: 'none', reason: 'One of them does not dissolve in water, so its ions are not free to react.' };
  } else {
    if (other.an === 'S' && !['Li', 'Na', 'K', 'NH4', 'Mg', 'Ca', 'Ba', 'Sr', 'Fe', 'Zn', 'Mn'].includes(other.cat)) return { kind: 'none', reason: 'This sulfide is so hard to dissolve that dilute acids do not attack it.' };
    if (other.an === 'PO4') return { kind: 'unknown', reason: 'Phosphates and acids form several hydrogen phosphates side by side, depending on the amounts.' };
  }
  const p = product(x.cat, y.an);
  const q = product(y.cat, x.an);
  // trivalent carbonates and sulfides do not exist in water
  for (const [cat, an] of [[x.cat, y.an], [y.cat, x.an]] as const) if (['Al', 'Cr', 'Fe3'].includes(cat) && ['CO3', 'S', 'SO3', 'HCO3'].includes(an)) return { kind: 'unknown', reason: 'The salt that would form breaks up in water. There is no simple equation for it here.' };
  if (!p.drive && !q.drive) return { kind: 'none', reason: 'All ions stay dissolved: no solid, no gas and no water forms.' };
  if (hasAcid && !['OH', 'O'].includes(other.an) && [p, q].every((r) => r.drive !== 'gas' && r.drive !== 'solid') && solubility(other.cat, other.an) === 'no') return { kind: 'unknown', reason: 'There is no simple rule for this salt and this acid.' };
  // a weak acid does not drive a stronger one out of its salt
  if (hasAcid && acid.an === 'CH3COO' && ['F', 'SO3'].includes(other.an)) return { kind: 'unknown', reason: 'Both acids are of similar strength, so only a part reacts.' };
  const solid = [p.solid, q.solid].filter((f): f is string => !!f);
  const gas = [p.gas, q.gas].filter((f): f is string => !!f);
  const type = [p, q].some((r) => r.drive === 'gas') ? 'Gas formation' : [p, q].some((r) => r.drive === 'water') ? 'Neutralization' : solid.length ? 'Precipitation' : 'A weak acid is formed';
  const notes: string[] = [];
  if (hasAcid && acid.an === 'PO4') notes.push('This is the equation for all three protons of the phosphoric acid. With less base, hydrogen phosphates form.');
  if (hasAcid && acid.an === 'SO4') notes.push('This is the equation for both protons of dilute sulfuric acid.');
  for (const s of both) if (s.cat !== 'H' && s.an === 'OH' && solid.some((f) => ['Zn(OH)2', 'Al(OH)3', 'Pb(OH)2', 'Cr(OH)3', 'Sn(OH)2'].includes(f))) notes.push('With more base the solid dissolves again.');
  return reaction(type, [a, b], [...p.formulas, ...q.formulas], { solid, gas, notes });
}

const isFuel = (s: Species) => s.charge === 0 && !!s.atoms.C && !!s.atoms.H && Object.keys(s.atoms).every((e) => 'CHO'.includes(e)) && !saltOf(s) === true;
const canBurn = (s: Species) => isFuel(s) || is(s, 'CO') || is(s, 'CH3COOH');

/** `a` and `b` in either order; O2, H2 … for gases. */
export function react(a: Species, b: Species): Outcome {
  if (a.charge || b.charge) return { kind: 'unknown', reason: 'Enter whole substances without a charge, such as AgNO3 instead of Ag⁺.' };
  if (speciesKey(a) === speciesKey(b)) return { kind: 'none', reason: 'Both substances are the same.' };
  return one(a, b) ?? one(b, a) ?? { kind: 'unknown', reason: 'There is no rule for this pair here. If you know the products, enter the whole equation and it will be balanced.' };
}

function one(a: Species, b: Species): Outcome | null {
  const el = element(a);
  const other = element(b);
  const y = saltOf(b);
  const x = saltOf(a);

  if (is(b, 'O2')) {
    if (canBurn(a)) return reaction('Combustion', [a, b], a.atoms.H ? ['CO2', 'H2O'] : ['CO2'], { gas: ['CO2'], notes: a.atoms.H ? ['Complete combustion. With too little oxygen, CO and soot form as well.'] : [] });
    if (el && el in OXIDE) return reaction('Oxidation', [a, b], [OXIDE[el]!], { notes: el === 'Fe' ? ['Iron burns to Fe₃O₄. Rust forms slowly with water and is a different substance.'] : el === 'Na' ? ['Sodium burns mainly to the peroxide Na₂O₂.'] : [] });
    if (el && ['Au', 'Pt', 'Ag'].includes(el)) return { kind: 'none', reason: 'This metal does not burn in air.' };
    if (el && (el in HALOGEN || el === 'N' || ['He', 'Ne', 'Ar'].includes(el))) return { kind: 'none', reason: 'These do not react with each other under normal conditions.' };
  }
  if (is(a, 'H2') && other) {
    if (other in HALOGEN && b.atoms[other] === 2) return reaction('Synthesis', [a, b], [`H${other}`]);
    if (is(b, 'N2')) return reaction('Synthesis', [a, b], ['NH3'], { notes: ['An equilibrium: only a part reacts, even under pressure with a catalyst (Haber–Bosch).'] });
  }
  // a metal …
  if (el && el in METAL_ION) {
    const E = metalE0(el);
    if (other && other in HALOGEN && b.atoms[other] === 2) {
      const cat = el === 'Fe' && other !== 'I' ? 'Fe3' : METAL_ION[el]!;
      if (el === 'Cu' && other === 'I') return reaction('Synthesis', [a, b], ['CuI']);
      if (['Cr', 'Sn', 'Pb', 'Co', 'Mn', 'Ni'].includes(el) && other === 'F') return null;
      if (el === 'Sn') return reaction('Synthesis', [a, b], [`Sn${other}4`]);
      return reaction('Synthesis', [a, b], [saltFormula(salt(cat, other))]);
    }
    if (is(b, 'S') && ['Fe', 'Zn', 'Mg', 'Al', 'Na', 'K', 'Ca', 'Pb', 'Ag'].includes(el)) return reaction('Synthesis', [a, b], [saltFormula(salt(METAL_ION[el]!, 'S'))]);
    if (is(b, 'H2O')) {
      if (['Li', 'Na', 'K', 'Ca', 'Ba'].includes(el)) return reaction('Metal and water', [a, b], [saltFormula(salt(METAL_ION[el]!, 'OH')), 'H2'], { gas: ['H2'] });
      return { kind: 'none', reason: 'This metal does not react with cold water in a noticeable way.' };
    }
    if (y?.cat === 'H' && E !== undefined) {
      if (y.an === 'NO3') return { kind: 'unknown', reason: 'Nitric acid oxidizes metals itself and forms NO or NO₂ instead of hydrogen. Use the page “Redox equations”.' };
      if (['S', 'CO3', 'SO3', 'CrO4', 'F'].includes(y.an)) return null;
      if (E >= 0) return { kind: 'none', reason: 'The metal is nobler than hydrogen (E° > 0), so dilute acids do not dissolve it.' };
      if (el === 'Pb') return { kind: 'none', reason: 'A layer of a lead salt that does not dissolve protects the metal.' };
      return reaction('Metal and acid', [a, b], [saltFormula(salt(METAL_ION[el]!, y.an)), 'H2'], { gas: ['H2'], notes: el === 'Al' ? ['It starts slowly, because a layer of oxide has to dissolve first.'] : y.an === 'SO4' ? ['For dilute acid. Hot concentrated sulfuric acid forms SO₂.'] : [] });
    }
    if (y && y.cat !== 'H' && y.cat !== 'NH4' && E !== undefined && y.an !== 'O' && y.an !== 'OH') {
      const metal = y.cat === 'Fe3' ? 'Fe' : y.cat;
      if (metal === el) return y.cat === 'Fe3' ? reaction('Redox reaction', [a, b], [saltFormula(salt('Fe', y.an))]) : { kind: 'none', reason: 'The metal is already the one in the salt.' };
      if (solubility(y.cat, y.an) === 'no') return { kind: 'none', reason: 'One of them does not dissolve in water, so its ions are not free to react.' };
      if (['Li', 'Na', 'K', 'Ca', 'Ba'].includes(el)) return { kind: 'unknown', reason: 'This metal reacts with the water of the solution first.' };
      if (y.cat === 'Fe3' || y.cat === 'Cr') return { kind: 'unknown', reason: 'The ion can take up electrons in two steps. Use the page “Redox equations”.' };
      const F = metalE0(metal);
      if (F === undefined) return null;
      if (E >= F) return { kind: 'none', reason: 'The metal is nobler than the one in the salt, so nothing happens.' };
      return reaction('Displacement of a metal', [a, b], [saltFormula(salt(METAL_ION[el]!, y.an)), metal], { solid: [metal] });
    }
  }
  if (is(a, 'NH3')) {
    if (y?.cat === 'H' && !['CO3', 'SO3', 'S', 'CrO4'].includes(y.an)) return reaction('Neutralization', [a, b], [saltFormula(salt('NH4', y.an))], { notes: y.nCat > 1 ? ['This is the equation for all protons of the acid.'] : [] });
    if (y) return { kind: 'unknown', reason: 'Ammonia can form complexes with metal ions. There is no simple rule for that here.' };
  }
  // oxides of nonmetals
  for (const [oxide, acid] of Object.entries(WITH_WATER)) if (is(a, oxide)) {
    if (is(b, 'H2O')) return reaction('Acid from an oxide', [a, b], [acid], { notes: oxide === 'CO2' || oxide === 'SO2' ? ['Only a small part reacts. Most of the gas stays dissolved as it is.'] : [] });
    if (y?.an === 'OH' && oxide !== 'P4O10' && ['Li', 'Na', 'K', 'Ca', 'Ba', 'Sr'].includes(y.cat)) {
      const an = { CO2: 'CO3', SO2: 'SO3', SO3: 'SO4' }[oxide]!;
      const f = saltFormula(salt(y.cat, an));
      return reaction('Neutralization', [a, b], [f, 'H2O'], { solid: solubility(y.cat, an) === 'yes' ? [] : [f], notes: oxide === 'SO3' ? [] : ['With more gas, the hydrogen salt forms.'] });
    }
  }
  if (x?.an === 'O' && is(b, 'H2O')) {
    if (['Li', 'Na', 'K', 'Ca', 'Ba', 'Sr'].includes(x.cat)) return reaction('Base from an oxide', [a, b], [saltFormula(salt(x.cat, 'OH'))]);
    return { kind: 'none', reason: 'This oxide does not dissolve in water.' };
  }
  if (x && is(b, 'H2O')) return { kind: 'none', reason: 'The substance dissolves or stays as it is. No new substance forms.' };
  if (x && y) return exchange(a, b, x, y);
  return null;
}
export const KNOWN_IONS = { cations: Object.keys(CATIONS), anions: Object.keys(ANIONS) };

// ---------------------------------------------------------------------------
// Amounts

export interface AmountRow {
  s: Species;
  side: 'left' | 'right';
  coef: number;
  /** mol before and after */
  before: number;
  after: number;
}
/** Runs the reaction until one substance is used up. `moles`: of the left side, in order. */
export function runReaction(eq: Equation, moles: number[]): { rows: AmountRow[]; extent: number; limiting: number[] } {
  const extent = Math.max(0, Math.min(...eq.left.map((t, i) => (moles[i] ?? 0) / t.n)));
  const rows: AmountRow[] = [
    ...eq.left.map((t, i) => ({ s: t.s, side: 'left' as const, coef: t.n, before: moles[i] ?? 0, after: Math.max(0, (moles[i] ?? 0) - extent * t.n) })),
    ...eq.right.map((t) => ({ s: t.s, side: 'right' as const, coef: t.n, before: 0, after: extent * t.n })),
  ];
  return { rows, extent, limiting: eq.left.map((_, i) => i).filter((i) => rows[i]!.after <= 1e-9 * Math.max(rows[i]!.before, 1e-30)) };
}
/** molar volume of an ideal gas at 25 °C and 1.01325 bar, L/mol */
export const MOLAR_VOLUME = (8.314462618 * 298.15) / 101.325;
