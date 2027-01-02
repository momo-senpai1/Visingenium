import fs from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { bounds, fromStep, pack, readStl, size, triangles, unpack, type StepResult } from '../model';

/** a box of 2 × 3 × 4 as 12 triangles */
const box = (() => {
  const c = (i: number) => [i & 1 ? 2 : 0, i & 2 ? 3 : 0, i & 4 ? 4 : 0];
  return [[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]].map((t) => t.map(c));
})();
const binary = (header: string) => {
  const b = new ArrayBuffer(84 + 50 * box.length);
  new Uint8Array(b).set(new TextEncoder().encode(header));
  const v = new DataView(b);
  v.setUint32(80, box.length, true);
  box.forEach((t, i) => t.flat().forEach((x, k) => v.setFloat32(84 + i * 50 + 12 + k * 4, x, true)));
  return b;
};
const text = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;

describe('CAD files', () => {
  it('reads binary and text STL, and joins equal corners', () => {
    const written = `solid x\n${box.map((t) => `facet normal 0 0 0\nouter loop\n${t.map((p) => `vertex ${p.map((v) => v.toExponential(3)).join(' ')}`).join('\n')}\nendloop\nendfacet`).join('\n')}\nendsolid x`;
    for (const m of [readStl(binary('')), readStl(binary('solid from a program')), readStl(text(written))]) {
      expect(m!.unit).toBeNull();
      expect(triangles(m!)).toBe(12);
      expect(m!.groups[0]!.position).toHaveLength(24);
      expect(bounds(m!).size).toEqual([2, 3, 4]);
    }
  });
  it('refuses what is damaged', () => {
    expect(readStl(text('hello'))).toBeNull();
    expect(readStl(text('solid a\nendsolid a'))).toBeNull();
    expect(readStl(binary('').slice(0, 300))).toBeNull();
    expect(readStl(text('solid a\nvertex 1 2 x\nvertex 1 2 3\nvertex 1 2 4'))).toBeNull();
    expect(unpack(text('nothing at all'))).toBeNull();
    expect(unpack(pack(readStl(binary(''))!).slice(0, -20))).toBeNull();
  });
  it('keeps colours of faces, and comes back whole from the note', () => {
    const m = fromStep({ success: true, meshes: [{ color: [1, 0, 0], brep_faces: [{ first: 0, last: 0, color: null }, { first: 1, last: 1, color: [0, 0, 1] }], attributes: { position: { array: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0] } }, index: { array: [0, 1, 2, 1, 3, 2] } }] })!;
    expect(m.groups.map((g) => g.color)).toEqual([[1, 0, 0], [0, 0, 1]]);
    expect(m.groups.map((g) => g.position.length)).toEqual([9, 9]);
    expect(unpack(pack(m))).toEqual(m);
    expect(fromStep({ success: false, meshes: [] })).toBeNull();
  });
  it('reads a STEP file in millimetres', async () => {
    const require = createRequire(import.meta.url);
    const occt = (await require('occt-import-js')()) as { ReadStepFile: (f: Uint8Array, o: null) => StepResult };
    const file = fs.readFileSync('node_modules/occt-import-js/test/testfiles/simple-basic-cube/cube.stp');
    const m = fromStep(occt.ReadStepFile(new Uint8Array(file), null))!;
    expect(m.unit).toBe('mm');
    expect(triangles(m)).toBe(12);
    const [a, b, c] = bounds(m).size;
    expect(a).toBeGreaterThan(0);
    expect([b, c]).toEqual([a, a]);
  });
  it('writes sizes with four figures', () => {
    expect([size(47.6042, true), size(1250, false), size(0.034999, true)]).toEqual(['47,6', '1250', '0,035']);
  });
});
