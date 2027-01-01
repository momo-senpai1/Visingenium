/** Air bubbles that rise and grow, and spheres that sink or float up in a liquid. */

import { useMemo } from 'react';
import { Tex } from '@/components/balance/Tex';
import { DataTable, sig, sigTex } from '@/components/chemistry/common';
import { EeLayout, Idea, useAnimTime } from '@/components/ee/common';
import { LineChartBox } from '@/components/heat/charts';
import { Card, nf } from '@/components/mechanics/common';
import { Arrow, Caption, Ground, Label, paramStore, TM } from '@/components/mechanics/tm';
import { ParamSlider } from '@/components/ParamSlider';
import { SendToMyPen } from '@/components/SendToMyPen';
import { Segmented } from '@/components/ui/segmented';
import { Kpi, Notice, Select, Toggle } from '@/components/workbench/controls';
import { finalSpeed, G, LIQUIDS, P0, rise, SOLIDS, startUp } from '@/engine/fluid/particles';
import { t } from '@/i18n';
import { myPenResult } from '@/lib/toMyPen';

const useBubbles = paramStore('fluid-bubbles', { kind: 'bubble' as 'bubble' | 'sphere', d: 3, liquid: 'water', depth: 5, clean: false, solid: 'steel' as (typeof SOLIDS)[number]['id'] });
const AIR = 1.2;

export default function BubblePage() {
  const s = useBubbles();
  const l = LIQUIDS.find((x) => x.id === s.liquid) ?? LIQUIDS[0]!;
  const solid = SOLIDS.find((x) => x.id === s.solid) ?? SOLIDS[0];
  const bubble = s.kind === 'bubble';
  const d = Math.max(0.01, s.d) / 1000;
  const depth = Math.max(0.01, s.depth);
  const rhoP = bubble ? AIR : solid.rho;
  const path = useMemo(() => (bubble ? rise(d, depth, l, s.clean) : null), [bubble, d, depth, l, s.clean]);
  const f = finalSpeed(d, rhoP, l, bubble ? s.clean : null);
  const start = useMemo(() => (bubble ? null : startUp(d, solid.rho, l)), [bubble, d, solid, l]);
  const sizes = useMemo(
    () => Array.from({ length: 61 }, (_, i) => 10 ** (-1 + i / 25)).map((mm) => ({ x: mm, y: 100 * Math.abs(finalSpeed(mm / 1000, rhoP, l, bubble ? s.clean : null).v) })),
    [rhoP, l, bubble, s.clean],
  );
  const total = path ? path.at(-1)!.t : depth / Math.max(Math.abs(f.v), 1e-12);
  const ta = useAnimTime();
  // long ways are shown faster, the factor is written next to the picture
  const raw = Math.max(1, total / 6);
  const p10 = 10 ** Math.floor(Math.log10(raw));
  const faster = raw === 1 ? 1 : [1, 2, 5, 10].map((q) => q * p10).find((q) => q >= raw)!;
  const time = Math.min((ta * faster) % (total * 1.15), total);
  const now = path ? (path.find((p) => p.t >= time) ?? path.at(-1)!) : null;
  const up = f.v > 0;
  const z = now ? now.z : up ? depth * (1 - time / total) : depth * (time / total);
  const dNow = now ? now.d : d;
  const vNow = now ? now.v : f.v;
  const y = 40 + (z / depth) * 235;
  const R = Math.min(34, 9 * Math.cbrt(dNow / 1e-3)) * (bubble ? 1 : 1);
  const V = (Math.PI / 6) * dNow ** 3;
  const [FA, FG] = [l.rho * G * V, rhoP * G * V];
  const net = Math.abs(FA - FG);
  const fs = 52 / Math.max(FA, FG);
  const name = bubble ? t('Air bubble') : t(solid.label);

  const charts = path
    ? [
        { x: `${t('Depth')} [m]`, y: 'd [mm]', series: [{ name: t('Diameter'), color: TM.v, data: path.map((p) => ({ x: p.z, y: p.d * 1000 })) }] },
        { x: `${t('Depth')} [m]`, y: 'v [cm/s]', series: [{ name: t('Speed'), color: TM.a, data: path.map((p) => ({ x: p.z, y: p.v * 100 })) }] },
        { x: 'd [mm]', y: 'v [cm/s]', log: true, series: [{ name: t('Final speed'), color: TM.aux, data: sizes }] },
      ]
    : [
        { x: 't [s]', y: 'v [cm/s]', series: [{ name: t('Speed'), color: TM.a, data: start!.map((p) => ({ x: p.t, y: Math.abs(p.v) * 100 })) }, { name: t('Final speed'), dashed: true, color: TM.muted, data: [{ x: 0, y: Math.abs(f.v) * 100 }, { x: start!.at(-1)!.t, y: Math.abs(f.v) * 100 }] }] },
        { x: 'd [mm]', y: 'v [cm/s]', log: true, series: [{ name: t('Final speed'), color: TM.aux, data: sizes }] },
      ];
  const titles = path ? ['Size on the way up', 'Speed on the way up', 'Speed for other sizes'] : ['Speeding up from rest', 'Speed for other sizes'];
  const table = path
    ? [[`${t('Depth')} [m]`, 'p [bar]', 'd [mm]', 'v [cm/s]', 't [s]'], ...[0, 0.25, 0.5, 0.75, 1].map((u) => path[Math.round(u * (path.length - 1))]!).map((p) => [nf(p.z, 2), nf(p.p / 1e5, 3), sig(p.d * 1000), sig(p.v * 100), sig(p.t)])]
    : [[t('Quantity'), t('Value')], ['v [cm/s]', sig(Math.abs(f.v) * 100)], ['Re', sig(f.Re)], ['c_W', sig(f.cd)], [t('Density'), `${solid.rho} kg/m³`]];

  return (
    <EeLayout
      aside={
        <>
          <Card title="Bubbles and spheres">
            <Idea>{t('A body in a liquid is pushed up by the weight of the liquid it takes the place of. If it is lighter than the liquid it rises, otherwise it sinks. Soon the drag is as large as the rest of the force, and the speed stays the same. A bubble grows as it rises, because the pressure gets smaller.')}</Idea>
            <Segmented value={s.kind} onChange={(kind) => s.set({ kind })} options={[{ value: 'bubble', label: 'Air bubble' }, { value: 'sphere', label: 'Solid sphere' }]} />
          </Card>
          <Card title="Settings">
            <div className="space-y-3">
              <ParamSlider label={bubble ? 'Diameter at the start' : 'Diameter'} symbol="d" unit="mm" value={s.d} min={0.1} max={20} step={0.1} digits={2} onChange={(v) => s.set({ d: v })} />
              <Select ariaLabel={t('Liquid')} value={s.liquid} options={LIQUIDS} onChange={(liquid) => s.set({ liquid })} />
              {bubble ? <Toggle checked={s.clean} onChange={(clean) => s.set({ clean })} label="Very clean liquid" /> : <Select ariaLabel={t('Material')} value={s.solid} options={SOLIDS as unknown as { id: typeof s.solid; label: string }[]} onChange={(v) => s.set({ solid: v })} />}
              <ParamSlider label="Depth" symbol="H" unit="m" value={s.depth} min={0.1} max={50} step={0.1} onChange={(v) => s.set({ depth: v })} />
              <p className="text-[10px] text-plant-500">
                ρ = {nf(l.rho, 0)} kg/m³, μ = {sig(l.mu * 1000)} mPa·s, σ = {nf(l.sigma * 1000, 1)} mN/m
              </p>
            </div>
          </Card>
        </>
      }
    >
      <SendToMyPen result={() => myPenResult(`${name}, ${t(l.label)}`, charts, table, [`d = ${sig(s.d)} mm, H = ${sig(depth)} m`, `v = ${sig(Math.abs(f.v) * 100)} cm/s, Re = ${sig(f.Re)}`])} />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Kpi label={bubble ? 'Speed at the start' : up ? 'Rises with' : 'Sinks with'} value={sig(Math.abs(path ? path[0]!.v : f.v) * 100)} unit="cm/s" sub={`Re = ${sig(f.Re)}`} />
        <Kpi label={up ? 'Time to the surface' : 'Time to the ground'} value={sig(total)} unit="s" />
        {path ? <Kpi label="Diameter at the surface" value={sig(path.at(-1)!.d * 1000)} unit="mm" sub={t('volume {n} times', { n: nf((path.at(-1)!.d / d) ** 3, 2) })} /> : <Kpi label="Drag coefficient c_W" value={sig(f.cd)} />}
        {path ? <Kpi label="Speed at the surface" value={sig(path.at(-1)!.v * 100)} unit="cm/s" /> : <Kpi label="Lift minus weight" value={sig(net)} unit="N" sub={t(up ? 'upwards' : 'downwards')} />}
      </div>
      {bubble && f.Eo > 40 && <Notice tone="info">{t('A bubble this large is no sphere any more. It looks like a cap and may break up. The speed is only a rough value.')}</Notice>}
      {!bubble && f.Re > 2e5 && <Notice tone="warning">{t('Re is above 200000. There the drag drops suddenly, so the real speed is higher.')}</Notice>}
      <div className="grid gap-2 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card title={up ? 'Rising' : 'Sinking'}>
          <svg viewBox="0 0 260 320" className="mx-auto h-auto w-full max-w-[300px]" role="img" aria-label={t('Body in the liquid with its forces')}>
            <rect x={20} y={40} width={220} height={250} fill={TM.v} fillOpacity={0.12} />
            <path d="M20,20 V290 H240 V20" fill="none" stroke={TM.body} strokeWidth={2} />
            <line x1={20} x2={240} y1={40} y2={40} stroke={TM.v} />
            <Ground a={[20, 291]} b={[240, 291]} />
            {bubble ? (
              <ellipse cx={130} cy={y} rx={R * (1 + 0.35 * Math.min(1, f.Eo / 10))} ry={R / (1 + 0.35 * Math.min(1, f.Eo / 10))} fill="rgb(var(--plant-100))" fillOpacity={0.15} stroke={TM.body} strokeWidth={1.5} />
            ) : (
              <circle cx={130} cy={y} r={R} fill={TM.ground} fillOpacity={0.8} stroke={TM.body} />
            )}
            <Arrow a={[130, y]} b={[130, y - FA * fs]} color={TM.v} label={t('Lift')} />
            <Arrow a={[130, y]} b={[130, y + FG * fs]} color={TM.load} label="G" />
            <Arrow a={[142, y]} b={[142, y + (up ? 1 : -1) * net * fs]} color={TM.a} label={t('Drag')} labelOffset={[6, up ? 4 : -4]} />
            <Label x={30} y={306} anchor="start" size={10}>{`H = ${nf(depth, 1)} m`}</Label>
            <Label x={234} y={56} anchor="end" size={10}>{`${sig(Math.abs(vNow) * 100)} cm/s`}</Label>
            <Label x={234} y={70} anchor="end" size={10}>{`d = ${sig(dNow * 1000)} mm`}</Label>
          </svg>
          <p className="text-center text-[11px] text-plant-300">{faster === 1 ? t('Real time') : t('Shown {n} times faster', { n: nf(faster, 0) })}</p>
          <Caption>{t('The body is drawn larger than it is. All three forces have the same scale and add up to zero.')}</Caption>
        </Card>
        <div className="grid gap-2 md:grid-cols-2">
          {charts.map((c, i) => (
            <Card key={titles[i]} title={titles[i]!}>
              <LineChartBox height={210} series={c.series} xLabel={c.x} yLabel={c.y} logX={'log' in c && c.log} yDomain={i === 0 && path ? ['auto', 'auto'] : [0, 'auto']} refX={'log' in c && c.log ? [{ x: s.d, label: 'd' }] : undefined} digits={2} />
            </Card>
          ))}
        </div>
      </div>
      <div className="grid gap-2 lg:grid-cols-2">
        <Card title="Values">
          <DataTable head={table[0]!} rows={table.slice(1)} />
        </Card>
        <Card title="Solution path">
          <div className="text-[13px] text-plant-100">
            <Tex block math={`(\\varrho_L - \\varrho_K)\\,g\\,\\tfrac{\\pi}{6}d^3 = c_W\\,\\tfrac{\\varrho_L}{2} v^2\\,\\tfrac{\\pi}{4}d^2`} />
            <Tex block math={`v = \\sqrt{\\frac{4\\,g\\,d\\,|\\varrho_L-\\varrho_K|}{3\\,c_W\\,\\varrho_L}} = ${sigTex(Math.abs(f.v))}\\,\\mathrm{\\tfrac ms},\\quad c_W = ${sigTex(f.cd)}`} />
            <Tex block math={`\\mathrm{Re} = \\frac{\\varrho_L v d}{\\mu} = ${sigTex(f.Re)}${bubble ? `,\\quad \\mathrm{Eo} = \\frac{g\\,\\Delta\\varrho\\,d^2}{\\sigma} = ${sigTex(f.Eo)}` : ''}`} />
            {bubble && <Tex block math={`d(z) = d_0\\sqrt[3]{\\frac{p_0+\\varrho_L g H}{p_0+\\varrho_L g z}},\\quad p_0 = ${sigTex(P0 / 1e5, 4)}\\,\\mathrm{bar}`} />}
          </div>
          <Caption>{t(bubble ? 'Drag after Tomiyama. In normal water dirt makes the skin of a small bubble stiff, so it rises slower than in very clean water. The gas keeps its temperature and does not dissolve.' : 'Drag after Schiller and Naumann. At the start the sphere also has to push liquid along, which counts as half of its displaced mass.')}</Caption>
        </Card>
      </div>
    </EeLayout>
  );
}
