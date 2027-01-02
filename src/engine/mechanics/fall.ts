/** A ball that falls or is thrown, with quadratic air drag and bounces on level ground. */

import { sphereDrag } from '@/engine/fluid/particles';

export interface FallInput {
  h: number;
  m: number;
  /** diameter, m */
  d: number;
  /** coefficient of restitution */
  e: number;
  v0: number;
  /** above the horizontal, rad */
  angle: number;
  g: number;
  /** density of the air, kg/m³; 0 without air */
  rho: number;
  /** viscosity of the air, Pa s */
  mu: number;
}
export interface FallPoint {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface FallResult {
  pts: FallPoint[];
  bounces: { t: number; x: number; vIn: number; vOut: number; /** top of the next arc */ top: number }[];
  /** terminal velocity, null without air */
  vEnd: number | null;
  /** the ball came to rest within the time that was calculated */
  rests: boolean;
}
export const dragForce = (s: FallInput, v: number) => (s.rho > 0 && v > 0 ? sphereDrag((s.rho * v * s.d) / s.mu) * 0.5 * s.rho * v * v * Math.PI * (s.d / 2) ** 2 : 0);

/** y is the height of the lowest point of the ball above the ground. */
export function fall(s: FallInput, tMax = 20, maxBounces = 25): FallResult {
  const dt = 0.002;
  let p: FallPoint = { t: 0, x: 0, y: s.h, vx: s.v0 * Math.cos(s.angle), vy: s.v0 * Math.sin(s.angle) };
  const pts = [p];
  const bounces: FallResult['bounces'] = [];
  const acc = (vx: number, vy: number): [number, number] => {
    const v = Math.hypot(vx, vy);
    const k = v > 0 ? dragForce(s, v) / (s.m * v) : 0;
    return [-k * vx, -s.g - k * vy];
  };
  const step = (q: FallPoint, h: number): FallPoint => {
    const f = (vx: number, vy: number) => [vx, vy, ...acc(vx, vy)] as [number, number, number, number];
    const a = f(q.vx, q.vy);
    const b = f(q.vx + (h / 2) * a[2], q.vy + (h / 2) * a[3]);
    const c = f(q.vx + (h / 2) * b[2], q.vy + (h / 2) * b[3]);
    const d = f(q.vx + h * c[2], q.vy + h * c[3]);
    const w = (i: 0 | 1 | 2 | 3) => (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
    return { t: q.t + h, x: q.x + w(0), y: q.y + w(1), vx: q.vx + w(2), vy: q.vy + w(3) };
  };
  let rests = false;
  let top = 0;
  while (p.t < tMax) {
    const n = step(p, dt);
    if (n.y < 0) {
      // the moment of the hit by bisection
      let lo = 0;
      let hi = dt;
      for (let i = 0; i < 40; i++) {
        const m = (lo + hi) / 2;
        if (step(p, m).y > 0) lo = m;
        else hi = m;
      }
      const hit = { ...step(p, (lo + hi) / 2), y: 0 };
      if (bounces.length) bounces.at(-1)!.top = top;
      const vOut = -s.e * hit.vy;
      pts.push(hit);
      bounces.push({ t: hit.t, x: hit.x, vIn: -hit.vy, vOut, top: 0 });
      top = 0;
      p = { ...hit, vy: vOut };
      pts.push(p);
      if (vOut < 0.02 * Math.sqrt(s.g) || bounces.length >= maxBounces) {
        rests = vOut < 0.02 * Math.sqrt(s.g);
        break;
      }
      continue;
    }
    p = n;
    top = Math.max(top, p.y);
    pts.push(p);
  }
  if (bounces.length && !rests) bounces.at(-1)!.top = top;
  let vEnd: number | null = null;
  if (s.rho > 0) {
    let lo = 0;
    let hi = 1e4;
    for (let i = 0; i < 80; i++) {
      const v = (lo + hi) / 2;
      if (dragForce(s, v) < s.m * s.g) lo = v;
      else hi = v;
    }
    vEnd = lo;
  }
  return { pts, bounces, vEnd, rests };
}
export const PLACES = { earth: { g: 9.81, rho: 1.204, mu: 1.82e-5 }, moon: { g: 1.62, rho: 0, mu: 1 }, mars: { g: 3.71, rho: 0.02, mu: 1.1e-5 }, jupiter: { g: 24.79, rho: 0.16, mu: 9e-6 } } as const;
export type Place = keyof typeof PLACES;
