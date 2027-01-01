/**
 * Standard reduction potentials at 25 °C against the standard hydrogen electrode
 * (CRC Handbook of Chemistry and Physics, "Electrochemical Series").
 */
export interface Couple {
  id: string;
  ox: string;
  red: string;
  E0: number;
  medium: 'acid' | 'base' | 'any';
  /** a metal that can be an electrode in a solution of its ion */
  metal?: boolean;
}
const c = (ox: string, red: string, E0: number, medium: Couple['medium'] = 'any', metal = false): Couple => ({ id: `${ox}/${red}${medium === 'base' ? ' (base)' : ''}`, ox, red, E0, medium, metal });

export const COUPLES: Couple[] = [
  c('F2', 'F^-', 2.866),
  c('S2O8^2-', 'SO4^2-', 2.01),
  c('H2O2', 'H2O', 1.776, 'acid'),
  c('MnO4^-', 'MnO2', 1.679, 'acid'),
  c('MnO4^-', 'Mn^2+', 1.507, 'acid'),
  c('PbO2', 'Pb^2+', 1.455, 'acid'),
  c('Cr2O7^2-', 'Cr^3+', 1.36, 'acid'),
  c('Cl2', 'Cl^-', 1.358),
  c('O2', 'H2O', 1.229, 'acid'),
  c('MnO2', 'Mn^2+', 1.224, 'acid'),
  c('IO3^-', 'I2', 1.195, 'acid'),
  c('Br2', 'Br^-', 1.066),
  c('NO3^-', 'NO', 0.957, 'acid'),
  c('Ag^+', 'Ag', 0.7996, 'any', true),
  c('Fe^3+', 'Fe^2+', 0.771),
  c('O2', 'H2O2', 0.695, 'acid'),
  c('I2', 'I^-', 0.5355),
  c('Cu^2+', 'Cu', 0.3419, 'any', true),
  c('SO4^2-', 'H2SO3', 0.172, 'acid'),
  c('Sn^4+', 'Sn^2+', 0.151),
  c('S4O6^2-', 'S2O3^2-', 0.08),
  c('H^+', 'H2', 0, 'acid'),
  c('Pb^2+', 'Pb', -0.1262, 'any', true),
  c('Sn^2+', 'Sn', -0.1375, 'any', true),
  c('Ni^2+', 'Ni', -0.257, 'any', true),
  c('Co^2+', 'Co', -0.28, 'any', true),
  c('Cd^2+', 'Cd', -0.403, 'any', true),
  c('Fe^2+', 'Fe', -0.447, 'any', true),
  c('CO2', 'H2C2O4', -0.49, 'acid'),
  c('Cr^3+', 'Cr', -0.744, 'any', true),
  c('Zn^2+', 'Zn', -0.7618, 'any', true),
  c('Mn^2+', 'Mn', -1.185, 'any', true),
  c('Al^3+', 'Al', -1.662, 'any', true),
  c('Mg^2+', 'Mg', -2.372, 'any', true),
  c('Na^+', 'Na', -2.71, 'any'),
  c('Ca^2+', 'Ca', -2.868, 'any'),
  c('K^+', 'K', -2.931, 'any'),
  c('Li^+', 'Li', -3.0401, 'any'),
  c('ClO^-', 'Cl^-', 0.81, 'base'),
  c('MnO4^-', 'MnO2', 0.595, 'base'),
  c('MnO4^-', 'MnO4^2-', 0.558, 'base'),
  c('O2', 'OH^-', 0.401, 'base'),
  c('NO3^-', 'NO2^-', 0.01, 'base'),
  c('CrO4^2-', 'Cr(OH)3', -0.13, 'base'),
  c('H2O', 'H2', -0.8277, 'base'),
  c('SO4^2-', 'SO3^2-', -0.93, 'base'),
];
export const coupleById = (id: string) => COUPLES.find((x) => x.id === id);
/** E° of a metal in contact with its most common ion, used for "does it dissolve / is it displaced" */
export const metalE0 = (el: string) => (el === 'Fe' ? -0.447 : COUPLES.find((x) => x.red === el)?.E0) ?? (el === 'Ba' ? -2.912 : undefined);
