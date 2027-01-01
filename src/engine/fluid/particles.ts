/** Single spheres and bubbles in a liquid: drag, final speed, and a bubble that grows on its way up. */

/** Schiller & Naumann (1933) up to Re = 1000, then Newton's constant value. Below the drag crisis (Re < 2·10⁵). */
export const sphereDrag = (Re: number) => (Re <= 0 ? 0 : Re < 1000 ? (24 / Re) * (1 + 0.15 * Re ** 0.687) : 0.44);

export interface Liquid {
  id: string;
  label: string;
  rho: number;
  /** Pa s */
  mu: number;
  /** surface tension, N/m */
  sigma: number;
}
/** at 20 °C; honey and oil vary a lot, their values are typical ones */
export const LIQUIDS: Liquid[] = [
  { id: 'water', label: 'Water', rho: 998, mu: 1.002e-3, sigma: 0.0728 },
  { id: 'sea', label: 'Sea water', rho: 1025, mu: 1.08e-3, sigma: 0.0737 },
  { id: 'ethanol', label: 'Ethanol', rho: 789, mu: 1.2e-3, sigma: 0.0223 },
  { id: 'oil', label: 'Olive oil (typical)', rho: 911, mu: 0.084, sigma: 0.032 },
  { id: 'glycerol', label: 'Glycerol', rho: 1261, mu: 1.41, sigma: 0.0634 },
  { id: 'honey', label: 'Honey (typical)', rho: 1420, mu: 10, sigma: 0.06 },
];
export const SOLIDS = [
  { id: 'steel', label: 'Steel', rho: 7850 },
  { id: 'aluminium', label: 'Aluminium', rho: 2700 },
  { id: 'glass', label: 'Glass', rho: 2500 },
  { id: 'plastic', label: 'Polystyrene', rho: 1050 },
  { id: 'ice', label: 'Ice', rho: 917 },
  { id: 'cork', label: 'Cork', rho: 200 },
] as const;
export const G = 9.81;

/**
 * Tomiyama et al. (1998): bubbles are spheres when small and flatten when large (Eötvös number).
 * `clean`: slightly contaminated water; otherwise tap water, where a small bubble has a stiff skin like a solid sphere.
 */
export function bubbleDrag(Re: number, Eo: number, clean: boolean) {
  const stiff = (24 / Re) * (1 + 0.15 * Re ** 0.687);
  return Math.max(clean ? Math.min(stiff, 72 / Re) : stiff, ((8 / 3) * Eo) / (Eo + 4));
}

export interface Final {
  /** m/s, positive upwards */
  v: number;
  Re: number;
  Eo: number;
  cd: number;
}
/** `clean` = null: a solid sphere */
export function finalSpeed(d: number, rhoP: number, l: Liquid, clean: boolean | null): Final {
  const diff = l.rho - rhoP;
  const Eo = (Math.abs(diff) * G * d * d) / l.sigma;
  const cdAt = (Re: number) => (clean === null ? sphereDrag(Re) : bubbleDrag(Re, Eo, clean));
  if (diff === 0) return { v: 0, Re: 0, Eo, cd: 0 };
  let lo = 0;
  let hi = 100;
  for (let i = 0; i < 100; i++) {
    const v = (lo + hi) / 2;
    const Re = (l.rho * v * d) / l.mu;
    if (0.75 * cdAt(Re) * l.rho * v * v < Math.abs(diff) * G * d) lo = v;
    else hi = v;
  }
  const Re = (l.rho * lo * d) / l.mu;
  return { v: Math.sign(diff) * lo, Re, Eo, cd: cdAt(Re) };
}

export interface RisePoint {
  t: number;
  /** depth below the surface, m */
  z: number;
  d: number;
  v: number;
  p: number;
}
/** air at 20 °C, kg/m³ per Pa */
const airDensity = (p: number) => p / (287.05 * 293.15);
export const P0 = 101325;
/** A bubble from the depth `depth` to the surface: constant amount of gas and temperature, always at its final speed. */
export function rise(d0: number, depth: number, l: Liquid, clean: boolean, n = 300): RisePoint[] {
  const pAt = (z: number) => P0 + l.rho * G * z;
  const dAt = (z: number) => d0 * Math.cbrt(pAt(depth) / pAt(z));
  const vAt = (z: number) => finalSpeed(dAt(z), airDensity(pAt(z)), l, clean).v;
  const out: RisePoint[] = [];
  let t = 0;
  let last = vAt(depth);
  for (let i = 0; i <= n; i++) {
    const z = depth * (1 - i / n);
    const v = vAt(z);
    if (i) t += (2 * (depth / n)) / (v + last);
    out.push({ t, z, d: dAt(z), v, p: pAt(z) });
    last = v;
  }
  return out;
}
/** A solid sphere from rest, with the added mass of the liquid it pushes along. Upwards positive. */
export function startUp(d: number, rhoP: number, l: Liquid, n = 200): { t: number; v: number }[] {
  const { v: vEnd } = finalSpeed(d, rhoP, l, null);
  if (!vEnd) return [{ t: 0, v: 0 }];
  const V = (Math.PI / 6) * d ** 3;
  const m = (rhoP + 0.5 * l.rho) * V;
  const F = (l.rho - rhoP) * V * G;
  const a = (v: number) => (F - Math.sign(v) * sphereDrag((l.rho * Math.abs(v) * d) / l.mu) * 0.5 * l.rho * v * v * (Math.PI / 4) * d * d) / m;
  const T = (6 * Math.abs(vEnd) * m) / Math.abs(F);
  // exact relaxation is stiff for small spheres: short steps relative to it
  const sub = 40;
  const h = T / n / sub;
  const out = [{ t: 0, v: 0 }];
  let v = 0;
  for (let i = 1; i <= n; i++) {
    for (let k = 0; k < sub; k++) {
      const k1 = a(v);
      const k2 = a(v + (h / 2) * k1);
      v += h * k2;
    }
    out.push({ t: (i * T) / n, v });
  }
  return out;
}
