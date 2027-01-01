/** A ball that falls or is thrown and bounces, with forces, speed and energy. */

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
import { Kpi, Notice, Toggle } from '@/components/workbench/controls';
import { dragForce, fall, PLACES, type FallPoint, type Place } from '@/engine/mechanics/fall';
import { t } from '@/i18n';
import { myPenResult } from '@/lib/toMyPen';

const useFall = paramStore('tm-fall', { h: 2, m: 0.6, d: 24, e: 0.78, v0: 0, angle: 0, place: 'earth' as Place, air: true });
const BALLS = [
  { name: 'Basketball', m: 0.6, d: 24, e: 0.78 },
  { name: 'Tennis ball', m: 0.058, d: 6.7, e: 0.73 },
  { name: 'Table tennis ball', m: 0.0027, d: 4, e: 0.88 },
  { name: 'Steel ball', m: 4.11, d: 10, e: 0.6 },
];

/** state between two calculated points */
function at(pts: FallPoint[], time: number): FallPoint {
  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const k = (lo + hi) >> 1;
    if (pts[k]!.t <= time) lo = k;
    else hi = k;
  }
  return pts[time >= pts[hi]!.t ? hi : lo]!;
}

export default function FallPage() {
  const s = useFall();
  const place = PLACES[s.place];
  const hasAir = place.rho > 0;
  const input = useMemo(() => ({ h: Math.max(0.01, s.h), m: Math.max(1e-4, s.m), d: Math.max(0.1, s.d) / 100, e: Math.min(1, Math.max(0, s.e)), v0: s.v0, angle: (s.angle * Math.PI) / 180, g: place.g, rho: s.air ? place.rho : 0, mu: place.mu }), [s.h, s.m, s.d, s.e, s.v0, s.angle, s.air, place]);
  const r = useMemo(() => fall(input, 30, 12), [input]);
  const small = useMemo(() => {
    const k = Math.ceil(r.pts.length / 500);
    return r.pts.filter((p, i, all) => i % k === 0 || i === all.length - 1 || p.t === all[i - 1]?.t || p.t === all[i + 1]?.t);
  }, [r]);
  const energy = (p: FallPoint) => ({ pot: input.m * input.g * p.y, kin: 0.5 * input.m * (p.vx ** 2 + p.vy ** 2) });
  const v = (p: FallPoint) => Math.hypot(p.vx, p.vy);
  const end = r.pts.at(-1)!;
  const ta = useAnimTime();
  const now = at(r.pts, Math.min(ta % (end.t + 1.2), end.t));
  const vMax = Math.max(...small.map(v), 1e-9);
  const first = r.bounces[0];
  const Re = (input.rho * vMax * input.d) / input.mu;

  // picture: the same scale in both directions
  const top = Math.max(...small.map((p) => p.y)) + input.d;
  const wide = end.x > 0.02 * top;
  const [W, H] = [600, 340];
  const k = Math.min(270 / top, wide ? 500 / Math.max(end.x + input.d, 1e-9) : Infinity);
  const x0 = wide ? 50 : 300;
  const px = (x: number) => x0 + x * k;
  const py = (y: number) => 310 - (y + input.d / 2) * k;
  const radius = Math.max(5, (input.d / 2) * k);
  const G = input.m * input.g;
  const D = dragForce(input, v(now));
  const fScale = 55 / Math.max(G, D);
  const speed = v(now);

  const charts = [
    { x: 't [s]', y: 'h [m]', series: [{ name: t('Height'), color: TM.v, data: small.map((p) => ({ x: p.t, y: p.y })) }] },
    { x: 't [s]', y: 'v [m/s]', series: [{ name: t('Speed'), color: TM.a, data: small.map((p) => ({ x: p.t, y: v(p) })) }] },
    {
      x: 't [s]',
      y: 'E [J]',
      series: [
        { name: t('Potential energy'), color: TM.v, data: small.map((p) => ({ x: p.t, y: energy(p).pot })) },
        { name: t('Kinetic energy'), color: TM.a, data: small.map((p) => ({ x: p.t, y: energy(p).kin })) },
        { name: t('Sum'), color: TM.text, dashed: true, data: small.map((p) => ({ x: p.t, y: energy(p).pot + energy(p).kin })) },
      ],
    },
  ];
  const head = [t('Bounce'), 't [s]', 'x [m]', `v ${t('before')} [m/s]`, `v ${t('after')} [m/s]`, `${t('rises to')} [m]`];
  const rows = r.bounces.slice(0, 8).map((b, i) => [String(i + 1), nf(b.t, 3), nf(b.x, 2), nf(b.vIn, 2), nf(b.vOut, 2), i === r.bounces.length - 1 && !r.rests ? '—' : nf(b.top, 3)]);
  const vy0 = s.v0 * Math.sin(input.angle);

  return (
    <EeLayout
      aside={
        <>
          <Card title="Falling ball">
            <Idea>{t('Gravity pulls the ball down with the same force all the time. Air pushes back, and the more so the faster the ball is. When both forces are equal, the speed stays the same. At each bounce a part of the speed is lost.')}</Idea>
            <div className="flex flex-wrap gap-1.5">
              {BALLS.map((b) => (
                <button key={b.name} type="button" onClick={() => s.set({ m: b.m, d: b.d, e: b.e })} className="rounded border border-white/[0.08] px-2 py-1 text-[11px] text-plant-300 hover:text-plant-100">
                  {t(b.name)}
                </button>
              ))}
            </div>
          </Card>
          <Card title="Ball and throw">
            <div className="space-y-3">
              <ParamSlider label="Height" symbol="h" unit="m" value={s.h} min={0.1} max={100} step={0.1} onChange={(h) => s.set({ h })} />
              <ParamSlider label="Mass" symbol="m" unit="kg" value={s.m} min={0.001} max={10} step={0.001} digits={4} onChange={(m) => s.set({ m })} />
              <ParamSlider label="Diameter" symbol="d" unit="cm" value={s.d} min={1} max={50} step={0.1} onChange={(d) => s.set({ d })} />
              <ParamSlider label="Bounce (coefficient of restitution)" symbol="e" value={s.e} min={0} max={1} step={0.01} digits={2} onChange={(e) => s.set({ e })} />
              <ParamSlider label="Speed at the start" symbol="v₀" unit="m/s" value={s.v0} min={0} max={40} step={0.5} onChange={(v0) => s.set({ v0 })} />
              <ParamSlider label="Angle above the horizontal" symbol="α" unit="°" value={s.angle} min={-90} max={90} step={1} digits={0} disabled={s.v0 === 0} onChange={(angle) => s.set({ angle })} />
              <Segmented value={s.place} onChange={(p) => s.set({ place: p })} options={[{ value: 'earth', label: 'Earth' }, { value: 'moon', label: 'Moon' }, { value: 'mars', label: 'Mars' }]} />
              {hasAir ? <Toggle checked={s.air} onChange={(air) => s.set({ air })} label="With air" /> : <p className="text-[11px] text-plant-400">{t('The moon has no air.')}</p>}
            </div>
          </Card>
        </>
      }
    >
      <SendToMyPen result={() => myPenResult(t('Falling ball'), charts, [head, ...rows], [`h = ${nf(s.h, 2)} m, m = ${nf(s.m, 4)} kg, d = ${nf(s.d, 1)} cm, e = ${nf(s.e, 2)}, g = ${nf(place.g, 2)} m/s²`, ...(s.v0 ? [`v₀ = ${nf(s.v0, 1)} m/s, α = ${nf(s.angle, 0)}°`] : []), t(input.rho ? 'With air' : 'Without air')])} />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Kpi label="Hits the ground after" value={first ? nf(first.t, 3) : '—'} unit="s" sub={first && wide ? `x = ${nf(first.x, 2)} m` : undefined} />
        <Kpi label="Speed at the ground" value={first ? nf(v(at(r.pts, first.t - 1e-9)), 2) : '—'} unit="m/s" sub={first ? `${nf(v(at(r.pts, first.t - 1e-9)) * 3.6, 1)} km/h` : undefined} />
        <Kpi label="Height after the first bounce" value={first && (r.rests || r.bounces.length > 1) ? nf(first.top, 2) : '—'} unit="m" />
        <Kpi label="Final speed in air" value={r.vEnd === null ? '—' : nf(r.vEnd, 1)} unit={r.vEnd === null ? undefined : 'm/s'} sub={r.vEnd === null ? t('Without air') : t('reached {p} % of it', { p: nf((100 * vMax) / r.vEnd, 0) })} />
      </div>
      {Re > 2e5 && <Notice tone="info">{t('The ball is so fast (Re > 200000) that its real air drag can drop suddenly. This is not part of the model.')}</Notice>}
      <Card title="Fall">
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[820px]" role="img" aria-label={t('Ball with its path and forces')}>
          <Ground a={[0, 310]} b={[W, 310]} />
          <polyline points={small.map((p) => `${px(p.x)},${py(p.y)}`).join(' ')} fill="none" stroke={TM.muted} strokeDasharray="4 4" />
          <line x1={24} x2={24} y1={310} y2={310 - s.h * k} stroke={TM.ground} />
          <Label x={30} y={310 - (s.h * k) / 2} anchor="start">{`${nf(s.h, 1)} m`}</Label>
          <circle cx={px(now.x)} cy={py(now.y)} r={radius} fill={TM.a} fillOpacity={0.6} stroke={TM.a} strokeWidth={1.5} />
          <Arrow a={[px(now.x), py(now.y)]} b={[px(now.x), py(now.y) + G * fScale]} color={TM.load} label="G" />
          {D * fScale > 2 && <Arrow a={[px(now.x), py(now.y)]} b={[px(now.x) - (now.vx / speed) * D * fScale, py(now.y) + (now.vy / speed) * D * fScale]} color={TM.v} label={t('Air')} />}
          {speed > 0.02 * vMax && <Arrow a={[px(now.x) + radius + 8, py(now.y)]} b={[px(now.x) + radius + 8 + (now.vx / vMax) * 60, py(now.y) - (now.vy / vMax) * 60]} color={TM.reaction} label="v" />}
          <Label x={W - 10} y={24} anchor="end">{`t = ${nf(now.t, 2)} s`}</Label>
          <Label x={W - 10} y={42} anchor="end">{`v = ${nf(speed, 2)} m/s`}</Label>
          <Label x={W - 10} y={60} anchor="end">{`G = ${sig(G)} N${input.rho ? `, ${t('Air')} ${sig(D)} N` : ''}`}</Label>
        </svg>
        <Caption>{t('Real time. Red: weight, turquoise: air drag, both to the same scale. Green: velocity. A small ball is drawn larger than it is.')}</Caption>
      </Card>
      <div className="grid gap-2 lg:grid-cols-3">
        {charts.map((c, i) => (
          <Card key={c.y} title={['Height over time', 'Speed over time', 'Energy over time'][i]!}>
            <LineChartBox height={220} series={c.series} xLabel={c.x} yLabel={c.y} xDomain={[0, end.t]} digits={2} />
          </Card>
        ))}
      </div>
      <div className="grid gap-2 lg:grid-cols-2">
        <Card title="Bounces">
          <DataTable head={head} rows={rows} />
          <p className="mt-1 text-[10px] text-plant-500">{t('v before and after is the part at right angles to the ground.')}</p>
        </Card>
        <Card title="Solution path">
          <div className="text-[13px] text-plant-100">
            <Tex block math={input.rho ? `m\\,\\dot{\\vec v} = m\\,\\vec g - \\tfrac12 \\varrho\\, c_W A\\, v\\,\\vec v,\\quad c_W(\\mathrm{Re})` : `y(t) = h + v_0\\sin\\alpha\\, t - \\tfrac12 g t^2`} />
            <Tex block math={`t_{\\text{${t('without air')}}} = \\frac{v_y + \\sqrt{v_y^2 + 2gh}}{g} = ${sigTex((vy0 + Math.sqrt(vy0 ** 2 + 2 * place.g * input.h)) / place.g)}\\,\\mathrm s`} />
            <Tex block math={`v_{\\text{${t('without air')}}} = \\sqrt{v_0^2 + 2gh} = ${sigTex(Math.sqrt(s.v0 ** 2 + 2 * place.g * input.h))}\\,\\mathrm{\\tfrac ms}`} />
            <Tex block math={`v_y' = -e\\,v_y,\\quad h' = e^2 h\\ (\\text{${t('without air')}})`} />
          </div>
          <Caption>{t('With air the equation is solved in small time steps. The drag coefficient follows Schiller and Naumann. Spin and wind are left out.')}</Caption>
        </Card>
      </div>
    </EeLayout>
  );
}
