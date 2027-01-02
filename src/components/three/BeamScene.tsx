/** The loaded beam in space: bent shape, enlarged by a factor that is named, coloured by bending stress. */

import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { nf } from '@/components/mechanics/common';
import { Segmented } from '@/components/ui/segmented';
import { pointComponents, sectionProps, type BeamModel, type BeamResult, type Section } from '@/engine/mechanics/beam';
import { t } from '@/i18n';
import { arrow, roundDown, Scale, Scene3D, signed, skin, solidMat, type Tag } from './Scene3D';

/** outlines of the section as [across, up] in m, up from the middle; edges are split so that the colour can change along them */
function outlines(s: Section): { rings: [number, number][][]; round: boolean } {
  const circle = (d: number): [number, number][] => Array.from({ length: 36 }, (_, i) => [(d / 2000) * Math.cos((i * Math.PI) / 18), (d / 2000) * Math.sin((i * Math.PI) / 18)]);
  if (s.kind === 'circle') return { rings: [circle(s.d)], round: true };
  if (s.kind === 'tube') return { rings: s.d > 0 ? [circle(s.D), circle(s.d)] : [circle(s.D)], round: true };
  const [b, h] = [s.b / 2000, s.h / 2000];
  if (s.kind === 'rect') return { rings: [[[-b, -h], [b, -h], [b, h], [-b, h]]], round: false };
  const [w, f] = [s.tw / 2000, h - s.tf / 1000];
  return { rings: [[[-b, -h], [b, -h], [b, -f], [w, -f], [w, f], [b, f], [b, h], [-b, h], [-b, f], [-w, f], [-w, -f], [-b, -f]]], round: false };
}

export default function BeamScene({ model, r, section }: { model: BeamModel; r: BeamResult; section: Section }) {
  const [mode, setMode] = useState<'auto' | 'true' | 'none'>('auto');
  const sec = sectionProps(section);
  const wMax = Math.abs(r.max.w.v);
  const factor = mode === 'none' ? 0 : mode === 'true' ? 1 : Math.max(1, roundDown(model.L / 14 / Math.max(wMax, 1e-12)));
  const height = section.kind === 'circle' ? section.d : section.kind === 'tube' ? section.D : section.h;
  // thin beams are drawn thicker, otherwise nothing could be seen
  const thick = Math.max(1, roundDown(model.L / 16 / (height / 1000)));
  const sigma = (i: number, up: number) => (r.N[i]! * 1e3) / sec.A - (r.M[i]! * 1e6 * up * 1000) / sec.I;
  const sMax = Math.max(1e-9, ...r.x.flatMap((_, i) => [Math.abs(sigma(i, height / 2000)), Math.abs(sigma(i, -height / 2000))]));

  const { object, tags } = useMemo(() => {
    const g = new THREE.Group();
    const labels: Tag[] = [];
    const n = r.x.length;
    const slope = (i: number) => {
      const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
      return r.x[b]! > r.x[a]! ? (-factor * (r.w[b]! - r.w[a]!)) / (r.x[b]! - r.x[a]!) : 0;
    };
    const place = (i: number, z: number, up: number) => {
      const q = Math.atan(slope(i));
      return new THREE.Vector3(r.x[i]! - Math.sin(q) * up * thick, -factor * r.w[i]! + Math.cos(q) * up * thick, z * thick);
    };
    const { rings, round } = outlines(section);
    const step = 5;
    const pick = r.x.map((_, i) => i).filter((i) => i % 2 === 0 || i === n - 1);
    const fine = rings.map((ring) => ring.flatMap((p, k) => {
      const q = ring[(k + 1) % ring.length]!;
      return round ? [p] : Array.from({ length: step }, (_, j) => [p[0] + ((q[0] - p[0]) * j) / step, p[1] + ((q[1] - p[1]) * j) / step] as [number, number]);
    }));
    for (const ring of fine) g.add(skin(pick.length, ring.length, (i, k) => ({ p: place(pick[i]!, ring[k]![0], ring[k]![1]), c: signed(sigma(pick[i]!, ring[k]![1]) / sMax) }), round));
    // end faces
    for (const i of [0, n - 1]) {
      const shape = new THREE.Shape(fine[0]!.map(([a, b]) => new THREE.Vector2(a, b)));
      if (fine[1]) shape.holes.push(new THREE.Path(fine[1].map(([a, b]) => new THREE.Vector2(a, b))));
      const cap = new THREE.ShapeGeometry(shape);
      const p = cap.getAttribute('position');
      const col: number[] = [];
      for (let k = 0; k < p.count; k++) {
        const [z, up] = [p.getX(k), p.getY(k)];
        const c = signed(sigma(i, up) / sMax);
        col.push(c.r, c.g, c.b);
        const v = place(i, z, up);
        p.setXYZ(k, v.x, v.y, v.z);
      }
      cap.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      cap.computeVertexNormals();
      g.add(new THREE.Mesh(cap, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.65 })));
    }
    const H = (height / 1000) * thick;
    const B = Math.max(H * 0.6, 0.02 * model.L);
    // the straight beam as a thin line
    const line = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(model.L, 0, 0)]);
    g.add(new THREE.Line(line, new THREE.LineDashedMaterial({ color: '#8794a5' })));
    for (const s of model.supports) {
      const size = 0.035 * model.L;
      const base = -H / 2;
      const m = solidMat('#6d7c8f');
      if (s.type === 'fixed') {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(size * 0.6, H * 2.2, B * 2.6), m);
        wall.position.set(s.x + (s.x < model.L / 2 ? -1 : 1) * size * 0.3, 0, 0);
        g.add(wall);
      } else {
        const wedge = s.type === 'pinned' ? new THREE.Mesh(new THREE.CylinderGeometry(0, size, size * 1.6, 4, 1), m) : new THREE.Mesh(new THREE.CylinderGeometry(size * 0.7, size * 0.7, B * 1.8, 24), m);
        if (s.type === 'pinned') wedge.rotation.y = Math.PI / 4;
        else wedge.rotation.x = Math.PI / 2;
        wedge.position.set(s.x, base - (s.type === 'pinned' ? size * 0.8 : size * 0.7), 0);
        g.add(wedge);
      }
    }
    // loads stand on the bent beam
    const topAt = (x: number) => {
      const i = Math.min(n - 1, Math.max(0, r.x.findIndex((v) => v >= x - 1e-9)));
      return -factor * r.w[i]! + H / 2;
    };
    const rad = 0.004 * model.L;
    const F = Math.max(1e-9, ...model.points.map((p) => Math.abs(p.F)));
    for (const p of model.points) {
      const { Fx, Fz } = pointComponents(p);
      const d = new THREE.Vector3(Fx, -Fz, 0).multiplyScalar((0.16 * model.L) / F);
      const tip = new THREE.Vector3(p.x, topAt(p.x), 0);
      // an arrow that points up starts at the bottom side
      if (d.y > 0) tip.y -= H + d.y;
      g.add(d.y > 0 ? arrow(tip, tip.clone().add(d), rad, '#e11d48') : arrow(tip.clone().sub(d), tip, rad, '#e11d48'));
      const at = d.y > 0 ? tip : tip.clone().sub(d);
      labels.push({ p: [at.x, at.y + (d.y > 0 ? -0.02 : 0.02) * model.L, 0], text: `${nf(p.F, 2)} kN` });
    }
    const q = Math.max(1e-9, ...model.lines.flatMap((l) => [Math.abs(l.q1), Math.abs(l.q2)]));
    for (const l of model.lines) {
      const k = Math.max(2, Math.round((14 * Math.abs(l.x2 - l.x1)) / model.L));
      for (let i = 0; i <= k; i++) {
        const x = l.x1 + ((l.x2 - l.x1) * i) / k;
        const len = ((l.q1 + ((l.q2 - l.q1) * i) / k) / q) * 0.09 * model.L;
        const top = new THREE.Vector3(x, topAt(x), 0);
        if (Math.abs(len) < 1e-6) continue;
        if (len > 0) g.add(arrow(top.clone().setY(top.y + len), top, rad * 0.6, '#d97706'));
        else g.add(arrow(top.clone().setY(top.y - H + len), top.clone().setY(top.y - H), rad * 0.6, '#d97706'));
      }
      const x = (l.x1 + l.x2) / 2;
      labels.push({ p: [x, topAt(x) + 0.12 * model.L, 0], text: l.q1 === l.q2 ? `${nf(l.q1, 2)} kN/m` : `${nf(l.q1, 2)} … ${nf(l.q2, 2)} kN/m` });
    }
    for (const m of model.moments) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(H * 0.9, 0.04 * model.L), rad, 8, 40, Math.PI * 1.5), solidMat('#e11d48'));
      ring.position.set(m.x, topAt(m.x) - H / 2, 0);
      g.add(ring);
      labels.push({ p: [m.x, topAt(m.x) + H * 0.6 + 0.03 * model.L, 0], text: `${nf(Math.abs(m.M), 2)} kNm ${m.M > 0 ? '↺' : '↻'}` });
    }
    if (factor) labels.push({ p: [r.max.w.x, topAt(r.max.w.x) - H - 0.03 * model.L, 0], text: `w = ${nf(r.max.w.v * 1000, 2)} mm` });
    return { object: g, tags: labels };
    // sigma follows from r and section
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, r, section, factor, thick]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <div className="w-72">
          <Segmented value={mode} onChange={setMode} options={[{ value: 'auto', label: 'Enlarged' }, { value: 'true', label: 'True' }, { value: 'none', label: 'Straight' }]} />
        </div>
        <span className="text-[11px] font-semibold text-signal-heat">{factor === 0 ? t('Without deflection') : t('Deflection shown {n} times', { n: nf(factor, 0) })}</span>
        {thick > 1 && <span className="text-[11px] text-plant-400">{t('Thickness shown {n} times', { n: nf(thick, 0) })}</span>}
      </div>
      <Scene3D object={object} tags={tags} fit={`${model.L} ${thick}`} label={t('Bent beam in 3D')} />
      <Scale left={`−${nf(sMax, 1)} MPa, ${t('pressed')}`} right={`${t('pulled')}, +${nf(sMax, 1)} MPa`} />
    </div>
  );
}
