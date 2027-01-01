/** Galvanic cell from two metals in solutions of their ions, with the Nernst equation. */

import { Tex } from '@/components/balance/Tex';
import { DataTable, sig, sigTex, pretty } from '@/components/chemistry/common';
import { EeLayout, Idea, useAnimTime } from '@/components/ee/common';
import { LineChartBox } from '@/components/heat/charts';
import { Card, nf } from '@/components/mechanics/common';
import { Caption, Label, paramStore, TM } from '@/components/mechanics/tm';
import { ParamSlider } from '@/components/ParamSlider';
import { SendToMyPen } from '@/components/SendToMyPen';
import { Kpi, Notice, Select } from '@/components/workbench/controls';
import { prettyEquation, texEquation } from '@/engine/chemistry/balance';
import { COUPLES } from '@/engine/chemistry/couples';
import { FARADAY, galvanic, nernst } from '@/engine/chemistry/electro';
import { parseSpecies, texSpecies } from '@/engine/chemistry/formula';
import { combine, halfReaction } from '@/engine/chemistry/redox';
import { t } from '@/i18n';
import { myPenResult } from '@/lib/toMyPen';

const useCell = paramStore('chem-cell', { a: 'Zn^2+/Zn', b: 'Cu^2+/Cu', la: 0, lb: 0, T: 25 });
const METALS = COUPLES.filter((c) => c.metal);
const P = (f: string) => parseSpecies(f)!;
const OPTIONS = METALS.map((c) => ({ id: c.id, label: `${pretty(P(c.red))} | ${pretty(P(c.ox))}  (${c.E0 > 0 ? '+' : '−'}${Math.abs(c.E0).toFixed(2)} V)` }));

export default function CellPage() {
  const s = useCell();
  const T = s.T + 273.15;
  const [ca, cb] = [10 ** s.la, 10 ** s.lb];
  const r = galvanic({ id: s.a, c: ca }, { id: s.b, c: cb }, T);
  const { cathode, anode } = r;
  const same = cathode.couple === anode.couple;
  const h = (c: typeof cathode) => halfReaction(P(c.couple.ox), P(c.couple.red), 'acid')!;
  const sum = same ? null : combine(h(cathode), h(anode));
  const z = sum?.electrons ?? cathode.z;
  const lnK = (z * FARADAY * r.U0) / (8.314462618 * T);
  const ta = useAnimTime();
  const line = Array.from({ length: 41 }, (_, i) => {
    const c = 10 ** (-4 + i / 10);
    return { x: c, y: nernst(cathode.couple.E0, cathode.z, c, T) - anode.E };
  });
  const E = (c: typeof cathode) => `E = E^\\circ + \\frac{RT}{zF}\\ln c = ${sigTex(c.couple.E0, 4)} + \\frac{8{,}314\\cdot ${sigTex(T, 5)}}{${c.z}\\cdot 96485}\\ln ${sigTex(c.c)} = ${sigTex(c.E, 4)}\\,\\mathrm V`;
  const sideX = { a: 150, b: 450 };
  const dir = r.aIsCathode ? -1 : 1;
  const running = r.U > 1e-6;

  const Beaker = ({ x, id, isCathode, c }: { x: number; id: string; isCathode: boolean; c: number }) => {
    const couple = METALS.find((m) => m.id === id)!;
    return (
      <g>
        <path d={`M${x - 85},140 V285 Q${x - 85},295 ${x - 75},295 H${x + 75} Q${x + 85},295 ${x + 85},285 V140`} fill="none" stroke={TM.body} strokeWidth={2} />
        <rect x={x - 83} y={175} width={166} height={118} fill={couple.red === 'Cu' ? '#3b82f6' : TM.v} fillOpacity={0.1 + 0.12 * Math.min(1, Math.max(0, (Math.log10(c) + 4) / 4))} />
        <rect x={x - 13} y={95} width={26} height={165} fill={couple.red === 'Cu' ? '#b8693c' : '#9aa5b1'} stroke={TM.body} />
        <Label x={x} y={122} size={14}>{couple.red}</Label>
        <Label x={x - 48} y={280} size={12}>{pretty(P(couple.ox))}</Label>
        <Label x={x} y={318} color={running ? (isCathode ? TM.v : TM.load) : TM.muted}>{running ? `${isCathode ? '+' : '−'} ${t(isCathode ? 'Cathode, reduction' : 'Anode, oxidation')}` : t('no voltage')}</Label>
        {/* ions join the cathode and leave the anode */}
        {running && [0, 1, 2].map((i) => {
          const u = (ta * 0.3 + i / 3) % 1;
          const d = isCathode ? 60 * (1 - u) : 60 * u;
          return <circle key={i} cx={x + 14 + d} cy={205 + i * 24} r={5} fill={isCathode ? TM.v : TM.load} fillOpacity={0.8} />;
        })}
      </g>
    );
  };

  return (
    <EeLayout
      aside={
        <>
          <Card title="Galvanic cell">
            <Idea>{t('Each metal has its own urge to give away electrons. Two different metals, each in a solution of its ions and joined by a salt bridge, make a voltage. The less noble one dissolves and its electrons flow through the wire to the nobler one.')}</Idea>
          </Card>
          <Card title="Left half cell">
            <div className="space-y-3">
              <Select ariaLabel={t('Left half cell')} value={s.a} options={OPTIONS} onChange={(a) => s.set({ a })} />
              <ParamSlider label="Concentration as a power of ten" symbol="lg c" value={s.la} min={-4} max={0} step={0.1} digits={1} onChange={(la) => s.set({ la })} />
              <p className="text-[11px] text-plant-400">c = {sig(ca)} mol/L</p>
            </div>
          </Card>
          <Card title="Right half cell">
            <div className="space-y-3">
              <Select ariaLabel={t('Right half cell')} value={s.b} options={OPTIONS} onChange={(b) => s.set({ b })} />
              <ParamSlider label="Concentration as a power of ten" symbol="lg c" value={s.lb} min={-4} max={0} step={0.1} digits={1} onChange={(lb) => s.set({ lb })} />
              <p className="text-[11px] text-plant-400">c = {sig(cb)} mol/L</p>
              <ParamSlider label="Temperature" symbol="T" unit="°C" value={s.T} min={5} max={60} step={1} digits={0} onChange={(v) => s.set({ T: v })} />
            </div>
          </Card>
        </>
      }
    >
      <SendToMyPen
        result={() =>
          myPenResult(`${t('Galvanic cell')} ${anode.couple.red} | ${cathode.couple.red}`, [{ x: 'c [mol/L]', y: 'U [V]', log: true, series: [{ name: 'U', data: line }] }], [['', 'E° [V]', 'c [mol/L]', 'E [V]'], ...([['Cathode, reduction', cathode], ['Anode, oxidation', anode]] as const).map(([n, c]) => [t(n), nf(c.couple.E0, 4), sig(c.c), nf(c.E, 4)])], [`U = ${nf(r.U, 4)} V`, ...(sum ? [prettyEquation(sum.total)] : []), t('Calculated with concentrations at 25 °C.').replace('25', nf(s.T, 0))])
        }
      />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Kpi label="Voltage U" value={nf(r.U, 4)} unit="V" sub={`U° = ${nf(r.U0, 4)} V`} />
        <Kpi label="Cathode (+)" value={running ? cathode.couple.red : '—'} sub={`E = ${nf(cathode.E, 4)} V`} />
        <Kpi label="Anode (−)" value={running ? anode.couple.red : '—'} sub={`E = ${nf(anode.E, 4)} V`} />
        <Kpi label="Energy per mole" value={nf((-z * FARADAY * r.U) / 1000, 1)} unit="kJ/mol" sub={`ΔG = −z·F·U, z = ${z}`} />
      </div>
      {!running && <Notice tone="info">{t('Both half cells are the same, so there is no voltage. Change a metal or a concentration.')}</Notice>}
      {running && same && <Notice tone="info">{t('A concentration cell: the same metal twice. The voltage comes only from the different concentrations.')}</Notice>}
      <Card title="Cell">
        <svg viewBox="0 0 600 330" className="mx-auto h-auto w-full max-w-[760px]" role="img" aria-label={t('Two half cells with wire and salt bridge')}>
          <path d="M150,95 V45 H450 V95" fill="none" stroke={TM.body} strokeWidth={2.5} />
          <circle cx={300} cy={45} r={30} fill="rgb(var(--plant-900))" stroke={TM.body} strokeWidth={2} />
          <Label x={300} y={50} size={13}>{`${nf(r.U, 3)} V`}</Label>
          {running && [0, 1, 2, 3, 4, 5].map((i) => {
            const u = (ta * 0.12 + i / 6) % 1;
            const d = (dir > 0 ? u : 1 - u) * 400;
            const [x, y] = d < 50 ? [150, 95 - d] : d < 350 ? [100 + d, 45] : [450, d - 305];
            return Math.abs(x - 300) < 36 ? null : <circle key={i} cx={x} cy={y} r={5} fill={TM.aux} />;
          })}
          <path d="M205,215 V150 Q205,130 225,130 H375 Q395,130 395,150 V215" fill="none" stroke={TM.ground} strokeWidth={14} strokeOpacity={0.45} />
          <Label x={300} y={122}>{t('Salt bridge')}</Label>
          <Beaker x={sideX.a} id={s.a} isCathode={r.aIsCathode} c={ca} />
          <Beaker x={sideX.b} id={s.b} isCathode={!r.aIsCathode} c={cb} />
          {running && <Label x={dir > 0 ? 215 : 385} y={36} color={TM.aux}>{dir > 0 ? 'e⁻ →' : '← e⁻'}</Label>}
        </svg>
      </Card>
      <div className="grid gap-2 lg:grid-cols-2">
        <Card title="Voltage over the concentration at the cathode">
          <LineChartBox height={240} series={[{ name: 'U [V]', data: line, color: TM.v }]} xLabel={`c(${pretty(P(cathode.couple.ox))}) [mol/L]`} yLabel="U [V]" logX refX={[{ x: cathode.c, label: 'c' }]} digits={3} />
        </Card>
        <Card title="Solution path">
          <div className="text-[13px] text-plant-100">
            <Tex block math={`${texSpecies(P(cathode.couple.ox))}:\\; ${E(cathode)}`} />
            <Tex block math={`${texSpecies(P(anode.couple.ox))}:\\; ${E(anode)}`} />
            <Tex block math={`U = E_{+} - E_{-} = ${sigTex(cathode.E, 4)} - (${sigTex(anode.E, 4)}) = ${sigTex(r.U, 4)}\\,\\mathrm V`} />
            {sum && <Tex block math={texEquation(sum.total)} />}
            {sum && <Tex block math={`\\ln K = \\frac{zFU^\\circ}{RT} = ${sigTex(lnK)}`} />}
          </div>
          <DataTable head={['', 'E° [V]', 'c [mol/L]', 'E [V]']} rows={[[cathode.couple.red, nf(cathode.couple.E0, 4), sig(cathode.c), nf(cathode.E, 4)], [anode.couple.red, nf(anode.couple.E0, 4), sig(anode.c), nf(anode.E, 4)]]} />
          <Caption>{t('Without current and with concentrations instead of activities. E° is the value for 25 °C at every temperature.')}</Caption>
        </Card>
      </div>
    </EeLayout>
  );
}
