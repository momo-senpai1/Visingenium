/** Curves of the circuit simulator, shared by the result tabs and the results sent to myPen. */

import { acSweep, pinsOf, type ACResult, type CCircuit, type CComponent, type TransientResult } from './solver';

export const METERS = ['probe', 'voltmeter', 'ammeter'];

/** Every meter, and the current of the components in `extra`, over time. */
export function meterCurves(circuit: CCircuit, tr: TransientResult, extra: string[]): { component: CComponent; unit: 'V' | 'A'; y: number[] }[] {
  return circuit.components
    .filter((c) => METERS.includes(c.kind) || extra.includes(c.id))
    .map((c) => {
      const net = (p: string) => tr.nets[tr.netOf.get(`${c.id}:${p}`)!] ?? [];
      if (c.kind === 'ammeter' || !METERS.includes(c.kind)) return { component: c, unit: 'A', y: tr.currents.get(c.id) ?? [] };
      const pins = pinsOf(c);
      if (pins.length === 1) return { component: c, unit: 'V', y: net(pins[0]!) };
      const b = net('b');
      return { component: c, unit: 'V', y: net('a').map((v, i) => v - (b[i] ?? 0)) };
    });
}

export interface BodeTrace {
  name: string;
  db: number[];
  /** degrees, without jumps of 360° */
  ph: number[];
  /** −3 dB frequency [Hz] */
  fc?: number;
}

export const bodeInputs = (circuit: CCircuit) => circuit.components.filter((c) => ['vsource', 'acsource', 'battery', 'isource'].includes(c.kind));
export const bodeOutputs = (circuit: CCircuit) => circuit.components.filter((c) => ['probe', 'voltmeter'].includes(c.kind));
export const bodeSweep = (circuit: CCircuit, inputId: string, fMin = 1, fMax = 1e6) => acSweep(circuit, inputId, fMin, fMax, 241);

export function bodeTraces(r: ACResult, outs: CComponent[]): BodeTrace[] {
  return outs.map((o) => {
    const pins = pinsOf(o);
    const n1 = r.nets[r.netOf.get(`${o.id}:${pins[0]}`)!]!;
    const n2 = pins.length > 1 ? r.nets[r.netOf.get(`${o.id}:${pins[1]}`)!]! : null;
    const H = r.f.map((_, i) => ({ re: n1.re[i]! - (n2?.re[i] ?? 0), im: n1.im[i]! - (n2?.im[i] ?? 0) }));
    let off = 0;
    let prev = 0;
    const ph = H.map((h, i) => {
      const p = (Math.atan2(h.im, h.re) * 180) / Math.PI;
      if (i) {
        while (p + off - prev > 180) off -= 360;
        while (p + off - prev < -180) off += 360;
      }
      prev = p + off;
      return prev;
    });
    const db = H.map((h) => 20 * Math.log10(Math.max(Math.hypot(h.re, h.im), 1e-12)));
    const lv = Math.max(...db) - 3.0103;
    const i3 = db.findIndex((v, i) => i > 0 && (db[i - 1]! - lv) * (v - lv) < 0);
    // log-frequency interpolation between the two grid points around the −3 dB level
    const fc = i3 > 0 ? r.f[i3 - 1]! * (r.f[i3]! / r.f[i3 - 1]!) ** ((db[i3 - 1]! - lv) / (db[i3 - 1]! - db[i3]!)) : undefined;
    return { name: o.name, db, ph, fc };
  });
}
