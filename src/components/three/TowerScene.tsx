/** A tray column in space that can be cut open. Tap a tray to read its values. */

import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { nf } from '@/components/mechanics/common';
import { Toggle } from '@/components/workbench/controls';
import { t } from '@/i18n';
import { Scene3D, solidMat, type Tag } from './Scene3D';

export interface TowerStage {
  n: number;
  x: number;
  y: number;
  /** °C */
  T?: number;
  isFeed: boolean;
}
const [HEAVY, LIGHT] = [new THREE.Color('#2f6fde'), new THREE.Color('#f59e0b')];
/** colour of a liquid with the share x of the lighter substance */
const shade = (x: number) => HEAVY.clone().lerp(LIGHT, Math.min(1, Math.max(0, x)));

export default function TowerScene({ stages, xD, xB }: { stages: TowerStage[]; xD: number; xB: number }) {
  const [open, setOpen] = useState(true);
  const [pick, setPick] = useState<number | null>(null);
  const feed = stages.find((s) => s.isFeed);
  const chosen = stages.find((s) => s.n === pick) ?? feed ?? stages[0];
  // the last stage is the reboiler, all others are trays
  const trays = stages.slice(0, -1);
  const { object, tags } = useMemo(() => {
    const g = new THREE.Group();
    const labels: Tag[] = [];
    const R = 1;
    const gap = Math.max(0.42, Math.min(0.9, 9 / Math.max(trays.length, 1)));
    const H = (trays.length + 1) * gap + 1;
    const y = (i: number) => H - 0.5 - (i + 1) * gap;
    const [start, sweep] = open ? [Math.PI * 0.62, Math.PI * 1.22] : [0, Math.PI * 2];
    const steel = () => solidMat('#8c99a8', open ? 0.9 : 1);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true, start, sweep), steel());
    shell.position.y = H / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), solidMat('#8c99a8', open ? 0.35 : 1));
    head.scale.y = 0.45;
    head.position.y = H;
    const bottom = head.clone();
    bottom.geometry = head.geometry.clone();
    bottom.material = steel();
    bottom.rotation.x = Math.PI;
    bottom.position.y = 0;
    g.add(shell, head, bottom);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.96, 0.3, 48), new THREE.MeshStandardMaterial({ color: shade(xB), transparent: true, opacity: 0.85 }));
    pool.position.y = 0.15;
    g.add(pool);
    trays.forEach((s, i) => {
      const here = s.n === chosen?.n;
      const side = i % 2 ? 1 : -1;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.035, 48), solidMat(here ? '#f8fafc' : '#5b6878'));
      plate.position.y = y(i);
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.95, R * 0.95, Math.min(0.13, gap * 0.28), 48), new THREE.MeshStandardMaterial({ color: shade(s.x), transparent: true, opacity: 0.9, emissive: here ? shade(s.x) : new THREE.Color(0), emissiveIntensity: 0.5 }));
      liquid.position.y = y(i) + Math.min(0.13, gap * 0.28) / 2 + 0.02;
      // the liquid runs over the edge down to the next tray, left and right in turn
      const drain = new THREE.Mesh(new THREE.BoxGeometry(0.03, gap * 0.75, R * 1.1), solidMat('#a6b2bf'));
      drain.position.set(side * R * 0.78, y(i) - gap * 0.28, 0);
      for (const m of [plate, liquid]) m.userData.pick = s.n;
      g.add(plate, liquid, drain);
      if (here) labels.push({ p: [R * 1.15, y(i), R * 0.5], text: `${s.n}: x = ${nf(s.x, 3)}, y = ${nf(s.y, 3)}${s.T === undefined ? '' : `, ${nf(s.T, 1)} °C`}` });
      else if (i === 0 || i === trays.length - 1) labels.push({ p: [R * 1.15, y(i), R * 0.5], text: String(s.n) });
    });
    const pipe = (from: THREE.Vector3, to: THREE.Vector3, r: number, color: string) => {
      const d = to.clone().sub(from);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 20), solidMat(color));
      p.position.copy(from).add(to).multiplyScalar(0.5);
      p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      g.add(p);
    };
    const v = (a: number, b: number, c = 0) => new THREE.Vector3(a, b, c);
    const f = feed ? trays.indexOf(feed) : -1;
    if (f >= 0) {
      pipe(v(-R * 1.7, y(f) + gap * 0.35), v(-R * 0.97, y(f) + gap * 0.35), 0.09, '#0d9488');
      labels.push({ p: [-R * 2, y(f) + gap * 0.35, 0], text: `${t('Feed')} (${feed!.n})` });
    }
    // vapour to the condenser, reflux back, vapour from the reboiler
    pipe(v(0, H + R * 0.4), v(0, H + 0.95), 0.12, '#d97706');
    pipe(v(0, H + 0.95), v(R * 1.6, H + 0.95), 0.12, '#d97706');
    const drum = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 8, 24), solidMat('#8c99a8'));
    drum.rotation.z = Math.PI / 2;
    drum.position.set(R * 2.1, H + 0.95, 0);
    pipe(v(R * 2.1, H + 0.7), v(R * 2.1, H - 0.2), 0.06, `#${shade(xD).getHexString()}`);
    pipe(v(R * 2.1, H - 0.2), v(R * 0.97, H - 0.2), 0.06, `#${shade(xD).getHexString()}`);
    const boiler = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.8, 8, 24), solidMat('#c2410c'));
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(R * 2.1, 0.1, 0);
    pipe(v(R * 0.97, 0.05), v(R * 1.4, 0.05), 0.08, `#${shade(xB).getHexString()}`);
    pipe(v(R * 2.1, 0.4), v(R * 2.1, 0.75), 0.09, '#d97706');
    pipe(v(R * 2.1, 0.75), v(R * 0.97, 0.75), 0.09, '#d97706');
    g.add(drum, boiler);
    labels.push({ p: [R * 2.1, H + 1.45, 0], text: `${t('Condenser')}, x_D = ${nf(xD, 3)}` }, { p: [R * 2.1, -0.45, 0], text: `${t('Reboiler')} (${stages.at(-1)?.n ?? ''}), x_B = ${nf(xB, 3)}` });
    return { object: g, tags: labels };
  }, [trays, stages, chosen, feed, open, xD, xB]);

  if (!stages.length) return <p className="text-[11px] text-plant-500">{t('No column for these settings.')}</p>;
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-4">
        <Toggle checked={open} onChange={setOpen} label="Cut open" />
        <label className="flex min-w-[200px] flex-1 items-center gap-2 text-[11px] text-plant-300">
          {t('Stage')} {chosen?.n}
          <input type="range" min={stages[0]!.n} max={trays.at(-1)?.n ?? stages[0]!.n} step={1} value={chosen?.n ?? 1} onChange={(e) => setPick(Number(e.target.value))} className="flex-1 accent-[rgb(var(--sig-brand))]" />
        </label>
      </div>
      <Scene3D object={object} tags={tags} fit={`${trays.length}`} from={[0.35, 0.22, 1]} height={520} label={t('Column in 3D')} onPick={(n) => {
        setPick(n);
        setOpen(true);
      }} />
      <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] text-plant-300">
        <span>x = 0</span>
        <span className="h-2 flex-1 rounded-full" style={{ background: 'linear-gradient(90deg,#2f6fde,#f59e0b)' }} />
        <span>x = 1</span>
      </div>
      <p className="mt-1 text-[10px] text-plant-400">{t('Every ideal stage is drawn as one tray. The size of the column is not calculated. Colour: share of the lighter substance in the liquid.')}</p>
    </div>
  );
}
