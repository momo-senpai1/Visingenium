/** Electrolysis: what forms at each electrode and how much of it (Faraday). */

import { Tex } from '@/components/balance/Tex';
import { DataTable, sig, sigTex, pretty, chem } from '@/components/chemistry/common';
import { EeLayout, Idea, useAnimTime } from '@/components/ee/common';
import { LineChartBox } from '@/components/heat/charts';
import { Card, nf } from '@/components/mechanics/common';
import { Caption, Label, paramStore, TM } from '@/components/mechanics/tm';
import { ParamSlider } from '@/components/ParamSlider';
import { SendToMyPen } from '@/components/SendToMyPen';
import { Kpi, Notice, Select } from '@/components/workbench/controls';
import { ELECTROLYTES, FARADAY, faraday } from '@/engine/chemistry/electro';
import { molarMass, parseSpecies } from '@/engine/chemistry/formula';
import { MOLAR_VOLUME } from '@/engine/chemistry/react';
import { t } from '@/i18n';
import { myPenResult } from '@/lib/toMyPen';

const useElectrolysis = paramStore('chem-electrolysis', { id: 'cuso4', I: 2, min: 30, eta: 100 });

export default function ElectrolysisPage() {
  const s = useElectrolysis();
  const e = ELECTROLYTES.find((x) => x.id === s.id) ?? ELECTROLYTES[0]!;
  const time = s.min * 60;
  const Q = s.I * time;
  const side = (x: typeof e.cathode | typeof e.anode) => {
    const p = parseSpecies(x.product)!;
    const n = faraday(s.I, time, x.z, s.eta / 100);
    return { ...x, name: pretty(p), M: molarMass(p), n, m: n * molarMass(p), V: x.gas ? n * MOLAR_VOLUME : null, leaves: 'dissolves' in x && !!x.dissolves };
  };
  const [c, a] = [side(e.cathode), side(e.anode)];
  const ta = useAnimTime();
  const speed = Math.min(1.2, 0.25 + s.I / 12);
  const series = [c, a].map((x, i) => ({ name: `${x.name} (${t(i ? 'Anode' : 'Cathode')})`, color: i ? TM.load : TM.v, dashed: !!i, data: [{ x: 0, y: 0 }, { x: s.min, y: (x.leaves ? -1 : 1) * x.m }] }));
  const rows = [c, a].map((x, i) => [t(i ? 'Anode (+)' : 'Cathode (−)'), x.leaves ? `${x.name} (${t('dissolves')})` : x.name, String(x.z), sig(x.n), sig(x.m), x.V === null ? '—' : sig(x.V)]);
  const head = [t('Electrode'), t('Product'), 'z', 'n [mol]', 'm [g]', 'V [L]'];

  const electrode = (x: number, y: typeof c, color: string, sign: string) => (
    <g>
      <rect x={x - 12} y={80} width={24} height={170} fill="rgb(var(--plant-600))" stroke={TM.body} />
      {/* metal grows on the cathode */}
      {!y.gas && !y.leaves && <rect x={x - 12 - Math.min(10, 2 + y.m / 3)} y={150} width={24 + 2 * Math.min(10, 2 + y.m / 3)} height={100} fill={y.product === 'Cu' ? '#b8693c' : '#c8d0d8'} fillOpacity={0.9} />}
      {y.gas && s.I > 0 && Array.from({ length: 12 }, (_, i) => {
        const u = (ta * speed * 0.5 + i * 0.37) % 1;
        return <circle key={i} cx={x + (i % 2 ? 1 : -1) * (18 + ((i * 7) % 16))} cy={245 - u * 105} r={2.5 + (i % 3)} fill="none" stroke={color} strokeWidth={1.4} opacity={1 - u * 0.4} />;
      })}
      <Label x={x} y={72} size={16} color={color}>{sign}</Label>
      <Label x={x} y={305} color={color}>{`${t(sign === '+' ? 'Anode' : 'Cathode')}: ${y.name}${y.leaves ? ` ${t('dissolves')}` : ''}`}</Label>
    </g>
  );

  return (
    <EeLayout
      aside={
        <>
          <Card title="Electrolysis">
            <Idea>{t('A current forces a reaction that does not run by itself. At the cathode (−) particles take up electrons, at the anode (+) they give them away. Every mole of electrons carries 96485 C, so current and time give the amount.')}</Idea>
          </Card>
          <Card title="Settings">
            <div className="space-y-3">
              <Select ariaLabel={t('Electrolyte')} value={e.id} options={ELECTROLYTES} onChange={(id) => s.set({ id })} />
              <ParamSlider label="Current" symbol="I" unit="A" value={s.I} min={0} max={20} step={0.1} digits={1} onChange={(I) => s.set({ I: Math.max(0, I) })} />
              <ParamSlider label="Time" symbol="t" unit="min" value={s.min} min={1} max={240} step={1} digits={0} onChange={(min) => s.set({ min: Math.max(0.1, min) })} />
              <ParamSlider label="Current efficiency" symbol="η" unit="%" value={s.eta} min={10} max={100} step={1} digits={0} onChange={(eta) => s.set({ eta: Math.min(100, Math.max(0, eta)) })} />
            </div>
          </Card>
        </>
      }
    >
      <SendToMyPen result={() => myPenResult(`${t('Electrolysis')}: ${t(e.label)}`, [{ x: 't [min]', y: 'm [g]', series }], [head, ...rows], [`I = ${sig(s.I)} A, t = ${sig(s.min)} min, Q = ${sig(Q)} C`, `${t('Cathode')}: ${c.eq.join(' → ')}`, `${t('Anode')}: ${a.eq.join(' → ')}`, ...(e.note ? [t(e.note)] : [])])} />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Kpi label="Charge Q" value={sig(Q)} unit="C" sub={`${sig(Q / FARADAY)} mol e⁻`} />
        <Kpi label={t('Cathode')} value={sig(c.m)} unit={`g ${c.name}`} sub={c.V === null ? `${sig(c.n)} mol` : `${sig(c.V)} L`} />
        <Kpi label={t('Anode')} value={(a.leaves ? '−' : '') + sig(a.m)} unit={`g ${a.name}`} sub={a.V === null ? `${sig(a.n)} mol` : `${sig(a.V)} L`} />
        <Kpi label="Least voltage" value={e.U0 === null ? '—' : nf(e.U0, 2)} unit={e.U0 === null ? undefined : 'V'} sub={t(e.U0 === null ? 'no table value for melts' : 'from E°, in practice more')} />
      </div>
      {e.note && <Notice tone="info">{chem(t(e.note))}</Notice>}
      <div className="grid gap-2 lg:grid-cols-2">
        <Card title="Cell">
          <svg viewBox="0 0 460 320" className="mx-auto h-auto w-full max-w-[560px]" role="img" aria-label={t('Two electrodes in the electrolyte')}>
            <path d="M130,80 V25 H195 M330,80 V25 H265" fill="none" stroke={TM.body} strokeWidth={2.5} />
            <rect x={195} y={8} width={70} height={34} rx={5} fill="rgb(var(--plant-800))" stroke={TM.body} />
            <Label x={230} y={30}>{`${nf(s.I, 1)} A`}</Label>
            <path d="M60,115 V270 Q60,282 72,282 H388 Q400,282 400,270 V115" fill="none" stroke={TM.body} strokeWidth={2} />
            <rect x={62} y={140} width={336} height={140} fill={e.id.startsWith('cu') ? '#3b82f6' : TM.v} fillOpacity={0.14} />
            {electrode(130, c, TM.v, '−')}
            {electrode(330, a, TM.load, '+')}
            {s.I > 0 && [0, 1, 2].map((i) => {
              const u = (ta * speed * 0.4 + i / 3) % 1;
              return <circle key={i} cx={130} cy={25 + 55 * u} r={4.5} fill={TM.aux} />;
            })}
            <Label x={108} y={52} color={TM.aux}>e⁻ ↓</Label>
          </svg>
        </Card>
        <Card title="Mass over time">
          <LineChartBox height={270} series={series} xLabel="t [min]" yLabel="m [g]" xDomain={[0, s.min]} digits={2} />
          {a.leaves && <Caption>{t('Below zero: the anode loses mass.')}</Caption>}
        </Card>
      </div>
      <Card title="Solution path">
        <div className="grid gap-x-6 text-[13px] text-plant-100 md:grid-cols-2">
          <div>
            <p className="text-plant-200">{t('Cathode')}: {chem(c.eq.join(' → '))}</p>
            <p className="mt-1 text-plant-200">{t('Anode')}: {chem(a.eq.join(' → '))}</p>
            <Tex block math={`Q = I\\,t = ${sigTex(s.I)}\\,\\mathrm A\\cdot ${sigTex(time, 4)}\\,\\mathrm s = ${sigTex(Q)}\\,\\mathrm C`} />
          </div>
          <div>
            {[c, a].map((x, i) => <Tex key={i} block math={`m = \\frac{\\eta\\,Q}{zF}\\,M = \\frac{${sigTex(s.eta / 100)}\\cdot ${sigTex(Q)}}{${x.z}\\cdot 96485}\\cdot ${sigTex(x.M, 4)} = ${sigTex(x.m)}\\,\\mathrm g`} />)}
          </div>
        </div>
        <DataTable head={head} rows={rows} />
        <Caption>{t('Gas volumes for 25 °C and 1.013 bar. The products are those known from practice. Which ion reacts first also depends on the electrode, so it cannot be read from E° alone.')}</Caption>
      </Card>
    </EeLayout>
  );
}
