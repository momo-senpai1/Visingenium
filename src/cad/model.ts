/** A 3D model as triangles: read from STL or from what the STEP reader returns, and packed small for the note. */

export interface Group {
  /** 0–1 each; null: no colour in the file */
  color: [number, number, number] | null;
  position: Float32Array;
  index: Uint32Array;
}
export interface Model {
  /** STL files hold no unit */
  unit: 'mm' | null;
  parts: number;
  groups: Group[];
}

export const triangles = (m: Model) => m.groups.reduce((n, g) => n + g.index.length / 3, 0);

export function bounds(m: Model) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const { position: p } of m.groups)
    for (let i = 0; i < p.length; i++) {
      const k = i % 3;
      if (p[i]! < lo[k]!) lo[k] = p[i]!;
      if (p[i]! > hi[k]!) hi[k] = p[i]!;
    }
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
}

/** Corners that lie on the same place become one, triangles without an area go. */
function joined(corners: Float32Array): Group {
  const at = new Map<string, number>();
  const position: number[] = [];
  const index = new Uint32Array(corners.length / 3);
  let n = 0;
  const tri = [0, 0, 0];
  for (let i = 0; i < corners.length; i += 9) {
    for (let c = 0; c < 3; c++) {
      const [x, y, z] = [corners[i + c * 3]!, corners[i + c * 3 + 1]!, corners[i + c * 3 + 2]!];
      const key = `${x},${y},${z}`;
      let k = at.get(key);
      if (k === undefined) {
        k = position.length / 3;
        at.set(key, k);
        position.push(x, y, z);
      }
      tri[c] = k;
    }
    if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) {
      index.set(tri, n);
      n += 3;
    }
  }
  return { color: null, position: Float32Array.from(position), index: index.slice(0, n) };
}

/** Binary or text STL. Null when it is neither, or damaged. */
export function readStl(data: ArrayBuffer): Model | null {
  const view = new DataView(data);
  let corners: Float32Array;
  const count = data.byteLength >= 84 ? view.getUint32(80, true) : 0;
  // Many binary files begin with "solid" too, so the length decides.
  if (count > 0 && data.byteLength >= 84 + count * 50 && data.byteLength < 84 + count * 50 + 1024) {
    corners = new Float32Array(count * 9);
    for (let i = 0; i < count; i++) for (let k = 0; k < 9; k++) corners[i * 9 + k] = view.getFloat32(84 + i * 50 + 12 + k * 4, true);
  } else {
    const text = new TextDecoder().decode(data);
    if (!/^\s*solid/i.test(text)) return null;
    const found: number[] = [];
    for (const m of text.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)) found.push(Number(m[1]), Number(m[2]), Number(m[3]));
    if (found.length % 9) return null;
    corners = Float32Array.from(found);
  }
  if (!corners.length || corners.some((v) => !Number.isFinite(v))) return null;
  const g = joined(corners);
  return g.index.length ? { unit: null, parts: 1, groups: [g] } : null;
}

type Rgb = [number, number, number];
export interface StepResult {
  success: boolean;
  meshes: { color?: Rgb; brep_faces?: { first: number; last: number; color: Rgb | null }[]; attributes: { position: { array: number[] } }; index: { array: number[] } }[];
}

/** Everything with the same colour becomes one group, so that an assembly of many parts still turns smoothly. */
export function fromStep(r: StepResult): Model | null {
  if (!r.success) return null;
  const all = new Map<string, { color: Rgb | null; position: number[]; index: number[] }>();
  let parts = 0;
  for (const m of r.meshes) {
    const [p, idx] = [m.attributes.position.array, m.index.array];
    if (!idx.length) continue;
    parts++;
    const faces = m.brep_faces?.length ? m.brep_faces : [{ first: 0, last: idx.length / 3 - 1, color: null }];
    // the corners of this part that a group already holds
    const held = new Map<string, Map<number, number>>();
    for (const f of faces) {
      const color = f.color ?? m.color ?? null;
      const key = String(color);
      let g = all.get(key);
      if (!g) all.set(key, (g = { color, position: [], index: [] }));
      let here = held.get(key);
      if (!here) held.set(key, (here = new Map()));
      for (let i = f.first * 3; i <= f.last * 3 + 2; i++) {
        const v = idx[i]!;
        let k = here.get(v);
        if (k === undefined) {
          k = g.position.length / 3;
          here.set(v, k);
          g.position.push(p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!);
        }
        g.index.push(k);
      }
    }
  }
  const groups = [...all.values()].filter((g) => g.index.length).map((g) => ({ color: g.color, position: Float32Array.from(g.position), index: Uint32Array.from(g.index) }));
  return groups.length ? { unit: 'mm', parts, groups } : null;
}

const MARK = 0x314d504d; // "MPM1"

/** mark, length of the description, description (JSON, filled up to 4 bytes), then corners and triangles of every group */
export function pack(m: Model): ArrayBuffer {
  let head = JSON.stringify({ unit: m.unit, parts: m.parts, groups: m.groups.map((g) => ({ color: g.color?.map((c) => Number(c.toFixed(4))) ?? null, p: g.position.length, i: g.index.length })) });
  while (new TextEncoder().encode(head).length % 4) head += ' ';
  const h = new TextEncoder().encode(head);
  const out = new ArrayBuffer(8 + h.length + m.groups.reduce((n, g) => n + (g.position.length + g.index.length) * 4, 0));
  new Uint32Array(out, 0, 2).set([MARK, h.length]);
  new Uint8Array(out, 8, h.length).set(h);
  let at = 8 + h.length;
  for (const g of m.groups) {
    new Float32Array(out, at, g.position.length).set(g.position);
    at += g.position.length * 4;
    new Uint32Array(out, at, g.index.length).set(g.index);
    at += g.index.length * 4;
  }
  return out;
}

export function unpack(data: ArrayBuffer): Model | null {
  try {
    const [mark, length] = new Uint32Array(data, 0, 2);
    if (mark !== MARK) return null;
    const h = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, length))) as { unit: 'mm' | null; parts: number; groups: { color: Rgb | null; p: number; i: number }[] };
    let at = 8 + length!;
    const groups = h.groups.map((g) => {
      const position = new Float32Array(data, at, g.p);
      const index = new Uint32Array(data, at + g.p * 4, g.i);
      at += (g.p + g.i) * 4;
      if (index.some((k) => k * 3 >= g.p)) throw new Error('damaged');
      return { color: g.color, position, index };
    });
    return groups.length ? { unit: h.unit, parts: h.parts, groups } : null;
  } catch {
    return null;
  }
}

/** 47.6, 1250 or 0.035: four figures are enough for a drawing */
export const size = (v: number, comma: boolean) => {
  const s = String(Number(v.toPrecision(4)));
  return comma ? s.replace('.', ',') : s;
};
