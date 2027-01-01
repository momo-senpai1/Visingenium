/** The twisted shaft in space, coloured by shear stress; lines along the surface show the twist. */

import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { nf } from '@/components/mechanics/common';
import { Segmented } from '@/components/ui/segmented';
import type { ShaftResult, ShaftSegment } from '@/engine/mechanics/torsion';
import { t } from '@/i18n';
import { roundDown, Scale, Scene3D, signed, skin, solidMat, type Tag } from './Scene3D';

const N = 48;
export default function ShaftScene({ segments, torques, r, rightFixed }: { segments: ShaftSegment[]; torques: number[]; r: ShaftResult; rightFixed: boolean }) {
  const [mode, setMode] = useState<'auto' | 'true'>('auto');
  const L = r.x.at(-1)!;
  const D = Math.max(...segments.map((s) => s.D)) / 1000;
  const most = Math.max(...r.rot.map(Math.abs));
  const factor = mode === 'true' ? 1 : Math.max(1, roundDown(1.4 / Math.max(most, 1e-12)));
  const thick = Math.max(1, roundDown(L / 9 / D));
  const tau = Math.max(1e-9, ...r.segs.map((s) => Math.abs(s.tau)));

  const { object, tags } = useMemo(() => {
    const g = new THREE.Group();
    const labels: Tag[] = [];
    const around = (x: number, rad: number, a: number) => new THREE.Vector3(x, rad * Math.cos(a), rad * Math.sin(a));
    const lines: THREE.Vector3[] = [];
    segments.forEach((s, i) => {
      const [x0, x1] = [r.x[i]!, r.x[i + 1]!];
      const rot = (u: number) => factor * (r.rot[i]! + (r.rot[i + 1]! - r.rot[i]!) * u);
      const R = (s.D / 2000) * thick;
      const Ri = (s.d / 2000) * thick;
      const share = Math.abs(r.segs[i]!.tau) / tau;
      const outer = signed(share);
      const inner = signed((share * s.d) / s.D);
      g.add(skin(2, N, (k, j) => ({ p: around(k ? x1 : x0, R, (2 * Math.PI * j) / N), c: outer }), true));
      if (Ri > 0) g.add(skin(2, N, (k, j) => ({ p: around(k ? x1 : x0, Ri, (2 * Math.PI * j) / N), c: inner }), true));
      // the stress grows from the middle outwards
      for (const x of [x0, x1]) g.add(skin(2, N, (k, j) => ({ p: around(x, k ? R : Math.max(Ri, 1e-6), (2 * Math.PI * j) / N), c: k ? outer : inner }), false));
      for (let j = 0; j < 12; j++) for (let k = 0; k < 24; k++) for (const u of [k / 24, (k + 1) / 24]) lines.push(around(x0 + (x1 - x0) * u, R * 1.004, (2 * Math.PI * j) / 12 + rot(u)));
      labels.push({ p: [(x0 + x1) / 2, -R - 0.03 * L, 0], text: `τ = ${nf(r.segs[i]!.tau, 1)} MPa` });
    });
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({ color: '#1f2937' })));
    const R = (D / 2) * thick;
    for (const x of rightFixed ? [0, L] : [0]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.03 * L, R * 3.2, R * 3.2), solidMat('#6d7c8f'));
      wall.position.x = x + (x ? 1 : -1) * 0.015 * L;
      g.add(wall);
    }
    const M = Math.max(1e-9, ...torques.map(Math.abs));
    torques.forEach((T, i) => {
      if (!T || (i === 0) || (rightFixed && i === torques.length - 1)) return;
      const x = r.x[i]!;
      const q = Math.abs(T) / M;
      const rr = R * 1.45;
      const tube = 0.0035 * L * (0.7 + q);
      const m = solidMat('#e11d48');
      const arc = new THREE.Mesh(new THREE.TorusGeometry(rr, tube, 8, 48, Math.PI * 1.4), m);
      // ring around the shaft axis
      arc.rotation.y = Math.PI / 2;
      const holder = new THREE.Group();
      holder.add(arc);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(tube * 3, tube * 9, 14), m);
      // after the turn about y, the angle a of the ring lies at (0, r·sin a, −r·cos a)
      const a = T > 0 ? 0 : Math.PI * 1.4;
      tip.position.set(0, rr * Math.sin(a), -rr * Math.cos(a));
      const forward = new THREE.Vector3(0, Math.cos(a), Math.sin(a)).multiplyScalar(T > 0 ? -1 : 1);
      tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), forward);
      holder.add(tip);
      holder.position.x = x;
      g.add(holder);
      labels.push({ p: [x, rr + 0.03 * L, 0], text: `${nf(T, 0)} Nm`, color: '#fb7185' });
    });
    return { object: g, tags: labels };
  }, [segments, torques, r, rightFixed, factor, thick, tau, L, D]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <div className="w-52">
          <Segmented value={mode} onChange={setMode} options={[{ value: 'auto', label: 'Enlarged' }, { value: 'true', label: 'True' }]} />
        </div>
        <span className="text-[11px] font-semibold text-signal-heat">{t('Twist shown {n} times', { n: nf(factor, 0) })}</span>
        {thick > 1 && <span className="text-[11px] text-plant-400">{t('Thickness shown {n} times', { n: nf(thick, 0) })}</span>}
      </div>
      <Scene3D object={object} tags={tags} fit={`${L} ${thick}`} from={[0.7, 0.4, 1]} label={t('Twisted shaft in 3D')} />
      <Scale both={false} left="0" right={`|τ| = ${nf(tau, 1)} MPa`} />
    </div>
  );
}
