/** Galvanic cells (Nernst) and electrolysis (Faraday). */

import { coupleById, type Couple } from './couples';
import { parseSpecies } from './formula';
import { halfReaction } from './redox';

export const FARADAY = 96485.33212;
const R = 8.314462618;
export const electronsOf = (c: Couple) => halfReaction(parseSpecies(c.ox)!, parseSpecies(c.red)!, c.medium === 'base' ? 'base' : 'acid')!.electrons;

/** E of a metal in a solution of its ion (concentration in mol/L), T in K */
export const nernst = (E0: number, z: number, c: number, T: number) => E0 + ((R * T) / (z * FARADAY)) * Math.log(c);

export interface CellSide {
  couple: Couple;
  c: number;
  z: number;
  E: number;
}
/** The side with the higher potential is the cathode (+). */
export function galvanic(a: { id: string; c: number }, b: { id: string; c: number }, T: number) {
  const side = (x: { id: string; c: number }): CellSide => {
    const couple = coupleById(x.id)!;
    const z = electronsOf(couple);
    return { couple, c: x.c, z, E: nernst(couple.E0, z, x.c, T) };
  };
  const [p, q] = [side(a), side(b)];
  const aIsCathode = p.E >= q.E;
  const [cathode, anode] = aIsCathode ? [p, q] : [q, p];
  return { cathode, anode, aIsCathode, U: cathode.E - anode.E, U0: cathode.couple.E0 - anode.couple.E0 };
}

export interface Electrolyte {
  id: string;
  label: string;
  /** formula and electrons for one particle, whether it is a gas; `minus`: used up at the electrode */
  cathode: { product: string; z: number; gas?: boolean; eq: [string, string] };
  anode: { product: string; z: number; gas?: boolean; dissolves?: boolean; eq: [string, string] };
  /** least voltage from standard potentials in water, V; null for melts, where that table does not hold */
  U0: number | null;
  note?: string;
}
const H2 = { product: 'H2', z: 2, gas: true, eq: ['2 H⁺ + 2 e⁻', 'H₂'] as [string, string] };
const H2base = { ...H2, eq: ['2 H₂O + 2 e⁻', 'H₂ + 2 OH⁻'] as [string, string] };
const O2 = { product: 'O2', z: 4, gas: true, eq: ['2 H₂O', 'O₂ + 4 H⁺ + 4 e⁻'] as [string, string] };
const O2base = { ...O2, eq: ['4 OH⁻', 'O₂ + 2 H₂O + 4 e⁻'] as [string, string] };
const Cl2 = { product: 'Cl2', z: 2, gas: true, eq: ['2 Cl⁻', 'Cl₂ + 2 e⁻'] as [string, string] };
/** Only cases whose products are known from practice; overpotentials decide which ion is discharged and cannot be read from E°. */
export const ELECTROLYTES: Electrolyte[] = [
  { id: 'water', label: 'Water with sulfuric acid', cathode: H2, anode: O2, U0: 1.229 },
  { id: 'naoh', label: 'Sodium hydroxide solution', cathode: H2base, anode: O2base, U0: 1.229 },
  { id: 'cuso4', label: 'Copper sulfate, inert electrodes', cathode: { product: 'Cu', z: 2, eq: ['Cu²⁺ + 2 e⁻', 'Cu'] }, anode: O2, U0: 0.887 },
  { id: 'curef', label: 'Copper sulfate, copper electrodes', cathode: { product: 'Cu', z: 2, eq: ['Cu²⁺ + 2 e⁻', 'Cu'] }, anode: { product: 'Cu', z: 2, dissolves: true, eq: ['Cu', 'Cu²⁺ + 2 e⁻'] }, U0: 0, note: 'Copper moves from the anode to the cathode. This is how copper is refined.' },
  { id: 'cucl2', label: 'Copper chloride solution', cathode: { product: 'Cu', z: 2, eq: ['Cu²⁺ + 2 e⁻', 'Cu'] }, anode: Cl2, U0: 1.016, note: 'Oxygen would need less voltage by E°, but it forms so slowly on carbon that chlorine comes first.' },
  { id: 'nacl', label: 'Sodium chloride solution', cathode: H2base, anode: Cl2, U0: 2.186, note: 'Sodium hydroxide stays in the solution (chlor-alkali process).' },
  { id: 'agno3', label: 'Silver nitrate solution', cathode: { product: 'Ag', z: 1, eq: ['Ag⁺ + e⁻', 'Ag'] }, anode: O2, U0: 0.429 },
  { id: 'niso4', label: 'Nickel plating, nickel anode', cathode: { product: 'Ni', z: 2, eq: ['Ni²⁺ + 2 e⁻', 'Ni'] }, anode: { product: 'Ni', z: 2, dissolves: true, eq: ['Ni', 'Ni²⁺ + 2 e⁻'] }, U0: 0, note: 'In practice some hydrogen forms as well, so the efficiency is below 100 %.' },
  { id: 'naclmelt', label: 'Molten sodium chloride', cathode: { product: 'Na', z: 1, eq: ['Na⁺ + e⁻', 'Na'] }, anode: Cl2, U0: null },
  { id: 'al2o3', label: 'Molten aluminium oxide', cathode: { product: 'Al', z: 3, eq: ['Al³⁺ + 3 e⁻', 'Al'] }, anode: { product: 'CO2', z: 4, gas: true, eq: ['C + 2 O²⁻', 'CO₂ + 4 e⁻'] }, U0: null, note: 'The carbon anode burns to CO₂ and has to be replaced.' },
];
/** mol of a product for current I [A], time t [s] and efficiency η */
export const faraday = (I: number, t: number, z: number, eta = 1) => (I * t * eta) / (z * FARADAY);
