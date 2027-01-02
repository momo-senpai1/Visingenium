/** Acid and base: what is left after mixing, the pH and the whole titration curve. */

import { useMemo } from 'react';
import { Tex } from '@/components/balance/Tex';
import { DataTable, sig, sigTex, pretty } from '@/components/chemistry/common';
import { EeLayout, Idea } from '@/components/ee/common';
import { LineChartBox, SERIES } from '@/components/heat/charts';
import { Card, nf } from '@/components/mechanics/common';
import { Caption, Label, paramStore, TM } from '@/components/mechanics/tm';
import { ParamSlider } from '@/components/ParamSlider';
import { SendToMyPen } from '@/components/SendToMyPen';
import { Kpi, Notice, Select } from '@/components/workbench/controls';
import { H_NEUTRAL, INDICATORS, indicatorFor, pHOf, shares, soluteById, SOLUTES, titration } from '@/engine/chemistry/acid';
import { parseSpecies } from '@/engine/chemistry/formula';
import { t } from '@/i18n';
import { myPenResult } from '@/lib/toMyPen';

const useAcid = paramStore('chem-acid', { sample: 'acetic', titrant: 'naoh', c0: 0.1, V0: 100, c1: 0.1, V1: 50, ind: 'auto' });
const name = (id: string) => pretty(parseSpecies(soluteById(id).formula)!);
const options = (kind?: 'acid' | 'base') => SOLUTES.filter((x) => !kind || x.kind === kind).map((x) => ({ id: x.id, label: pretty(parseSpecies(x.formula)!) }));

export default function AcidPage() {
  const s = useAcid();
  const sample = soluteById(s.sample);
  const other = sample.kind === 'acid' ? 'base' : 'acid';
  const titrant = soluteById(s.titrant).kind === other ? soluteById(s.titrant) : soluteById(other === 'acid' ? 'hcl' : 'naoh');
  const n0 = (s.c0 * s.V0) / 1000;
  const n1 = (s.c1 * s.V1) / 1000;
  const full = (s.c0 * s.V0 * sample.protons) / (s.c1 * titrant.protons);
  const Vmax = Math.max(1.6 * full, s.V1 * 1.05, 1);
  const r = useMemo(() => titration(sample, s.c0, s.V0, titrant, s.c1, Vmax), [sample, titrant, s.c0, s.V0, s.c1, Vmax]);
  const V = s.V0 + s.V1;
  const pH = pHOf([{ s: sample, c: (s.c0 * s.V0) / V }, { s: titrant, c: (s.c1 * s.V1) / V }]);
  // how many protons change hands
  const [eq0, eq1] = [n0 * sample.protons, n1 * titrant.protons];
  const moved = Math.min(eq0, eq1);
  const left = eq0 - eq1;
  const strong = !sample.pKa.length && !titrant.pKa.length;
  const q = strong ? -H_NEUTRAL * moved * 1000 : null;
  const last = r.equivalence.at(-1);
  const auto = last ? indicatorFor(last.pH) : null;
  const ind = s.ind === 'auto' ? auto : INDICATORS.find((i) => i.name === s.ind);
  const mixed = ind && Math.min(1, Math.max(0, (pH - ind.from) / (ind.to - ind.from)));
  const curve = { name: 'pH', data: r.curve.map((p) => ({ x: p.V, y: p.pH })), color: TM.v };
  const weak = sample.pKa.length ? sample : titrant.pKa.length ? titrant : null;
  const forms = weak
    ? Array.from({ length: weak.pKa.length + 1 }, (_, k) => ({ name: k ? t('{n} H⁺ given away', { n: k }) : t('all H⁺ bound'), color: SERIES[k], data: Array.from({ length: 141 }, (_, i) => ({ x: i / 10, y: 100 * shares(weak.pKa, i / 10)[k]! })) }))
    : [];
  const tooMuch = [[sample, s.c0], [titrant, s.c1]].find(([x, c]) => (x as typeof sample).limit && (c as number) > (x as typeof sample).limit!)?.[0] as typeof sample | undefined;
  const level = 150 - 75 * Math.min(1, V / Math.max(s.V0 + Vmax, 1));

  return (
    <EeLayout
      aside={
        <>
          <Card title="Acids and bases">
            <Idea>{t('An acid gives H⁺, a base takes it. As long as both are there, they form water or a weaker acid. What is left over decides the pH. The pH comes from the rule that all charges in the solution add up to zero.')}</Idea>
          </Card>
          <Card title="In the flask">
            <div className="space-y-3">
              <Select ariaLabel={t('Substance in the flask')} value={s.sample} options={options()} onChange={(id) => s.set({ sample: id })} />
              <ParamSlider label="Concentration" symbol="c₀" unit="mol/L" value={s.c0} min={0.001} max={2} step={0.001} digits={3} onChange={(c0) => s.set({ c0: Math.max(0.0001, c0) })} />
              <ParamSlider label="Volume" symbol="V₀" unit="mL" value={s.V0} min={1} max={500} step={1} digits={0} onChange={(V0) => s.set({ V0: Math.max(1, V0) })} />
            </div>
          </Card>
          <Card title="Added from the burette">
            <div className="space-y-3">
              <Select ariaLabel={t('Substance in the burette')} value={titrant.id} options={options(other)} onChange={(id) => s.set({ titrant: id })} />
              <ParamSlider label="Concentration" symbol="c₁" unit="mol/L" value={s.c1} min={0.001} max={2} step={0.001} digits={3} onChange={(c1) => s.set({ c1: Math.max(0.0001, c1) })} />
              <ParamSlider label="Volume added" symbol="V₁" unit="mL" value={s.V1} min={0} max={Math.max(10, Math.ceil(1.6 * full))} step={0.1} digits={1} onChange={(V1) => s.set({ V1: Math.max(0, V1) })} />
              <Select ariaLabel={t('Indicator')} value={s.ind} options={[{ id: 'auto', label: 'Fitting indicator' }, ...INDICATORS.map((i) => ({ id: i.name as string, label: i.name }))]} onChange={(i) => s.set({ ind: i })} />
            </div>
          </Card>
        </>
      }
    >
      <SendToMyPen
        result={() =>
          myPenResult(`${name(sample.id)} + ${name(titrant.id)}`, [{ x: 'V [mL]', y: 'pH', series: [curve] }], [[t('Quantity'), t('Value')], [`c₀, V₀ (${name(sample.id)})`, `${sig(s.c0)} mol/L, ${sig(s.V0)} mL`], [`c₁, V₁ (${name(titrant.id)})`, `${sig(s.c1)} mol/L, ${sig(s.V1)} mL`], ['pH', nf(pH, 2)], ...r.equivalence.map((e) => [`${t('Equivalence point')} ${e.n}`, `${nf(e.V, 2)} mL, pH ${nf(e.pH, 2)}`])], [t('Calculated with concentrations at 25 °C.'), ...(auto ? [`${t('Fitting indicator')}: ${t(auto.name)}`] : [])])
        }
      />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <Kpi label="pH of the mixture" value={nf(pH, 2)} sub={`${t('before')} ${nf(r.curve[0]!.pH, 2)}`} />
        <Kpi label="Reacted" value={sig(moved * 1000)} unit="mmol H⁺" />
        <Kpi label={Math.abs(left) < 1e-12 ? 'Left over' : left > 0 === (sample.kind === 'acid') ? 'Acid left over' : 'Base left over'} value={sig(Math.abs(left) * 1000)} unit="mmol" sub={left === 0 ? undefined : left > 0 ? name(sample.id) : name(titrant.id)} />
        <Kpi label="Equivalence point" value={last ? nf(last.V, 2) : '—'} unit="mL" sub={last ? `pH ${nf(last.pH, 2)}` : undefined} />
        <Kpi label="Heat released" value={q === null ? '—' : sig(q)} unit={q === null ? undefined : 'J'} sub={q === null ? t('only for strong ones') : `ΔT ≈ ${nf(q / (4.18 * V), 2)} K`} />
      </div>
      {tooMuch && <Notice tone="warning">{t('{name} does not dissolve that well. At most about {c} mol/L are possible at 25 °C.', { name: name(tooMuch.id), c: nf(tooMuch.limit!, 2) })}</Notice>}
      {Math.max(s.c0, s.c1) > 0.5 && <Notice tone="info">{t('Above about 0.5 mol/L the measured pH differs from this, because ions hinder each other (activity).')}</Notice>}
      <div className="grid gap-2 lg:grid-cols-[220px_minmax(0,1fr)]">
        <Card title="Flask">
          <svg viewBox="0 0 160 200" className="mx-auto h-auto w-full max-w-[200px]" role="img" aria-label={t('Flask with the colour of the indicator')}>
            <path d="M62,20 V70 L22,165 Q18,180 32,180 H128 Q142,180 138,165 L98,70 V20" fill="none" stroke={TM.body} strokeWidth={2} />
            <clipPath id="flask"><path d="M62,20 V70 L22,165 Q18,180 32,180 H128 Q142,180 138,165 L98,70 V20 Z" /></clipPath>
            <g clipPath="url(#flask)">
              <rect x={0} y={level} width={160} height={120} fill={TM.v} fillOpacity={0.12} />
              {ind && <rect x={0} y={level} width={160} height={120} fill={ind.colors[0]} fillOpacity={0.55 * (1 - mixed!)} />}
              {ind && <rect x={0} y={level} width={160} height={120} fill={ind.colors[1]} fillOpacity={0.55 * mixed!} />}
            </g>
            <Label x={80} y={150} size={16}>{`pH ${nf(pH, 2)}`}</Label>
          </svg>
          <p className="text-center text-[11px] text-plant-300">{ind ? t(ind.name) : t('No common indicator fits here.')}</p>
        </Card>
        <Card title="Titration curve">
          <LineChartBox height={300} series={[curve]} xLabel="V [mL]" yLabel="pH" xDomain={[0, Vmax]} yDomain={[0, 14]} refX={[{ x: s.V1, label: 'V₁' }, ...r.equivalence.map((e) => ({ x: e.V, label: `${t('E')}${r.equivalence.length > 1 ? e.n : ''}` }))]} digits={1} />
          <Caption>{t('E marks an equivalence point: acid and base are there in the right ratio. Half way to it, the pH of a weak acid is equal to its pKa.')}</Caption>
        </Card>
      </div>
      <div className="grid gap-2 lg:grid-cols-2">
        <Card title="Solution path">
          <div className="text-[13px] text-plant-100">
            <Tex block math={`n_0 = c_0 V_0 = ${sigTex(n0 * 1000)}\\,\\mathrm{mmol},\\quad n_1 = c_1 V_1 = ${sigTex(n1 * 1000)}\\,\\mathrm{mmol}`} />
            <Tex block math={`V_{\\text{E}} = \\frac{${sample.protons}\\cdot c_0 V_0}{${titrant.protons}\\cdot c_1} = ${sigTex(full, 4)}\\,\\mathrm{mL}`} />
            {strong ? (
              <>
                <Tex block math={`\\left|${sample.protons}\\,n_0 - ${titrant.protons}\\,n_1\\right| = ${sigTex(Math.abs(left) * 1000)}\\,\\mathrm{mmol},\\quad V = ${sigTex(V, 4)}\\,\\mathrm{mL}`} />
                <Tex block math={left === 0 ? '\\mathrm{pH} = 7' : `[\\mathrm{${left > 0 === (sample.kind === 'acid') ? 'H^+' : 'OH^-'}}] \\approx \\frac{${sigTex(Math.abs(left) * 1000)}}{${sigTex(V, 4)}} = ${sigTex((Math.abs(left) * 1000) / V)}\\,\\mathrm{\\tfrac{mol}{L}}\\;\\Rightarrow\\;\\mathrm{pH} = ${nf(pH, 2).replace(',', '{,}')}`} />
              </>
            ) : (
              <>
                <Tex block math={`K_a = \\frac{[\\mathrm{H^+}][\\mathrm{A^-}]}{[\\mathrm{HA}]},\\quad \\mathrm pK_a = ${weak!.pKa.map((p) => nf(p, 2).replace(',', '{,}')).join(';\\ ')}`} />
                <Tex block math={`[\\mathrm{H^+}] - [\\mathrm{OH^-}] + \\textstyle\\sum z_i c_i = 0\\;\\Rightarrow\\;\\mathrm{pH} = ${nf(pH, 2).replace(',', '{,}')}`} />
              </>
            )}
          </div>
          {r.equivalence.length > 0 && <DataTable head={[t('Equivalence point'), 'V [mL]', 'pH', t('Half way: pH')]} rows={r.equivalence.map((e, i) => [e.n, nf(e.V, 2), nf(e.pH, 2), nf(r.half[i]!.pH, 2)])} />}
        </Card>
        {weak && (
          <Card title="Which form is there">
            <LineChartBox height={230} series={forms} xLabel="pH" yLabel="%" xDomain={[0, 14]} yDomain={[0, 100]} refX={[{ x: pH, label: 'pH' }]} digits={0} />
            <Caption>{t('Share of each form of {name}. Two forms are equal where the pH is equal to a pKa.', { name: name(weak.id) })}</Caption>
          </Card>
        )}
      </div>
    </EeLayout>
  );
}
