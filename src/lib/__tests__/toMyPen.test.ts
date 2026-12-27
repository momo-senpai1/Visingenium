import { describe, expect, it } from 'vitest';
import { bodeOutputs, bodeSweep, bodeTraces, meterCurves } from '@/engine/circuits/curves';
import { simulateTransient, type CCircuit, type CKind, type CParams } from '@/engine/circuits/solver';
import { decodeSheet } from '@/store/sheetsStore';
import { myPenLink, takeTicket, thinned, type MyPenResult } from '../toMyPen';

const part = (id: string, kind: CKind, params: CParams = {}) => ({ id, kind, name: id, params });
/** 1 kΩ and 1 µF: 159.15 Hz */
const rc: CCircuit = {
  components: [
    part('u', 'acsource', { amp: 1, freq: 159.155, offset: 0, wave: 'sine' }),
    part('r', 'resistor', { R: 1000 }),
    part('c', 'capacitor', { C: 1e-6 }),
    part('Ua', 'voltmeter'),
    part('g', 'ground'),
  ],
  wires: (
    [
      ['u:a', 'r:a'],
      ['r:b', 'c:a'],
      ['c:b', 'g:a'],
      ['u:b', 'g:a'],
      ['Ua:a', 'c:a'],
      ['Ua:b', 'c:b'],
    ] as const
  ).map(([a, b], i) => ({ id: `w${i}`, a, b })),
};

describe('results for myPen', () => {
  it('finds the corner frequency of an RC low-pass', () => {
    const [ua] = bodeTraces(bodeSweep(rc, 'u'), bodeOutputs(rc));
    expect(ua!.name).toBe('Ua');
    expect(ua!.fc).toBeGreaterThan(157);
    expect(ua!.fc).toBeLessThan(161);
    expect(ua!.ph.at(-1)).toBeCloseTo(-90, 0);
  });
  it('measures voltages across a voltmeter and currents on request', () => {
    const tr = simulateTransient(rc, 0.05, 4000);
    const [r, ua] = meterCurves(rc, tr, ['r']);
    expect([r!.unit, ua!.unit]).toEqual(['A', 'V']);
    expect(Math.max(...ua!.y.slice(2000))).toBeCloseTo(Math.SQRT1_2, 1);
  });
  it('thins curves without losing a short peak', () => {
    const x = Array.from({ length: 5000 }, (_, i) => i / 7);
    const c = thinned(
      'u',
      x,
      x.map((_, i) => (i === 3333 ? 9 : 0)),
    );
    expect(c.x.length).toBeLessThan(260);
    expect(Math.max(...c.y)).toBe(9);
    expect(c.x.at(-1)).toBeCloseTo(4999 / 7, 1);
    expect(thinned('u', [1, 2], [NaN, 3]).y).toEqual([0, 3]);
  });
  it('packs a result into a link the app can read', async () => {
    const result: MyPenResult = {
      v: 1,
      title: 'Schaltung',
      charts: [],
      table: [
        ['', 'U'],
        ['R1', '5 V'],
      ],
      notes: ['f₋₃dB ≈ 159 Hz'],
    };
    const link = new URL(await myPenLink('abcd1234', result));
    expect([link.protocol, link.host, link.searchParams.get('ticket')]).toEqual(['mypen:', 'result', 'abcd1234']);
    expect(await decodeSheet(link.searchParams.get('data')!)).toEqual(result);
  });
  it('takes the ticket out of the address', () => {
    const q = new URLSearchParams('mypen=abcd1234&x=1');
    takeTicket(q, '/circuits');
    expect(q.toString()).toBe('x=1');
  });
});
