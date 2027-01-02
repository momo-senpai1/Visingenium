/** The buckling column in space: straight below the critical load, bent about its weak axis above it. */

import { useMemo } from 'react';
import * as THREE from 'three';
import { nf } from '@/components/mechanics/common';
import { Notice } from '@/components/workbench/controls';
import { bucklingMode, type EulerCase } from '@/engine/mechanics/elasto';
import { t } from '@/i18n';
import { arrow, roundDown, Scene3D, signed, skin, solidMat, type Tag } from './Scene3D';

export default function ColumnScene({ c, l, shape, d, bw, bh, load, F, Fk }: { c: EulerCase; l: number; shape: 'circle' | 'rect'; d: number; bw: number; bh: number; load: number; F: number; Fk: number }) {
  const thin = shape === 'circle' ? d : Math.min(bw, bh);
  const wide = shape === 'circle' ? d : Math.max(bw, bh);
  const thick = Math.max(1, roundDown(l / 16 / (thin / 1000)));
  const bent = load >= 100;
  const { object, tags } = useMemo(() => {
    const g = new THREE.Group();
    const n = 61;
    const size = Math.max(...Array.from({ length: n }, (_, i) => Math.abs(bucklingMode(c, i / (n - 1)))), 1e-9);
    const A = bent ? (l * 0.12) / size : 0;
    const w = (xi: number) => A * bucklingMode(c, Math.min(1, Math.max(0, xi)));
    const e = 1 / (n - 1);
    // how strongly it is bent, for the colours; one-sided at the ends
    const kappa = Array.from({ length: n }, (_, i) => {
      const x = Math.min(1 - e, Math.max(e, i * e));
      return w(x + e) - 2 * w(x) + w(x - e);
    });
    const kMax = Math.max(...kappa.map(Math.abs), 1e-30);
    const [a, b] = [(thin / 2000) * thick, (wide / 2000) * thick];
    const ring: [number, number][] = shape === 'circle' ? Array.from({ length: 36 }, (_, i) => [a * Math.cos((i * Math.PI) / 18), a * Math.sin((i * Math.PI) / 18)]) : [[-a, -b], [0, -b], [a, -b], [a, b], [0, b], [-a, b]];
    const at = (i: number, x: number, z: number) => {
      const xi = i * e;
      const q = Math.atan((w(xi + e / 2) - w(xi - e / 2)) / (e * l));
      return new THREE.Vector3(w(xi) + Math.cos(q) * x, xi * l - Math.sin(q) * x, z);
    };
    // the outer side of the bow is pulled
    g.add(skin(n, ring.length, (i, k) => ({ p: at(i, ring[k]![0], ring[k]![1]), c: signed(bent ? (-kappa[i]! / kMax) * (ring[k]![0] / a) : -0.35) }), shape === 'circle'));
    if (bent) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, l, 0)]), new THREE.LineBasicMaterial({ color: '#8794a5' })));
    const s = Math.max(b * 1.8, 0.05 * l);
    const m = solidMat('#6d7c8f');
    const plate = (y: number, up: boolean) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(s * 2, s * 0.35, s * 2), m);
      p.position.y = y + (up ? 1 : -1) * s * 0.175;
      g.add(p);
    };
    const pin = (y: number, up: boolean) => {
      const p = new THREE.Mesh(new THREE.ConeGeometry(s * 0.7, s, 20), m);
      p.position.y = y + (up ? 1 : -1) * s * 0.5;
      if (up) p.rotation.x = Math.PI;
      g.add(p);
    };
    if (c === 2) pin(0, false);
    else plate(0, false);
    if (c === 4) plate(l, true);
    else if (c !== 1) pin(l, true);
    const top = new THREE.Vector3(w(1), l + (c === 1 ? 0 : c === 4 ? s * 0.35 : s), 0);
    const len = l * 0.16 * Math.max(0.25, Math.min(1.3, load / 100));
    if (load > 0) g.add(arrow(top.clone().setY(top.y + len), top, 0.006 * l, '#e11d48'));
    const labels: Tag[] = load > 0 ? [{ p: [top.x, top.y + len + 0.03 * l, 0], text: `F = ${nf(F / 1000, 1)} kN` }] : [];
    return { object: g, tags: labels };
  }, [c, l, shape, thin, wide, thick, bent, load, F]);

  return (
    <div>
      <div className="mb-2 space-y-1">
        <Notice tone={bent ? 'warning' : 'info'}>
          {bent ? t('Buckled: the load is above F_K = {F} kN. Euler gives the shape of the bow but not its size, so the size is only drawn.', { F: nf(Fk / 1000, 1) }) : t('Straight: the load is below F_K = {F} kN. Raise it above 100 % to see the column buckle.', { F: nf(Fk / 1000, 1) })}
        </Notice>
        {thick > 1 && <p className="text-[11px] text-plant-400">{t('Thickness shown {n} times', { n: nf(thick, 0) })}</p>}
      </div>
      <Scene3D object={object} tags={tags} fit={`${l} ${c} ${bent} ${thick}`} from={[0.5, 0.18, 1]} height={400} label={t('Buckling column in 3D')} />
      {bent && <p className="mt-1 text-[10px] text-plant-400">{t('From the bending alone: red is the pulled side, blue the pressed side.')}{shape === 'rect' && ` ${t('It bends over the thin side.')}`}</p>}
    </div>
  );
}
