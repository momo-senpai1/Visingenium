/** Two substances and what they become, or a whole equation: balanced, with amounts and what is left over. */

import { useMemo } from 'react';
import { Tex } from '@/components/balance/Tex';
import { DataTable, FormulaInput, sig, sigTex, pretty, chem } from '@/components/chemistry/common';
import { EeLayout, Idea } from '@/components/ee/common';
import { LineChartBox, SERIES } from '@/components/heat/charts';
import { Card, fieldCls, Num } from '@/components/mechanics/common';
import { Caption, paramStore } from '@/components/mechanics/tm';
import { SendToMyPen } from '@/components/SendToMyPen';
import { Segmented } from '@/components/ui/segmented';
import { Kpi, Notice } from '@/components/workbench/controls';
import { atomsOfSide, balanceText, chargeOf, prettyEquation, texEquation, type BalanceResult, type Equation } from '@/engine/chemistry/balance';
import { molarMass, parseSpecies, speciesKey, texSpecies } from '@/engine/chemistry/formula';
import { MOLAR_VOLUME, react, runReaction } from '@/engine/chemistry/react';
import { t } from '@/i18n';
import { myPenResult } from '@/lib/toMyPen';

type Unit = 'g' | 'mol' | 'L' | 'mL';
interface Amount {
  v: number;
  unit: Unit;
  /** mol/L, for solutions */
  c: number;
}
const START: Amount = { v: 10, unit: 'g', c: 0.1 };
const useReaction = paramStore('chem-reaction', { mode: 'two' as 'two' | 'equation', a: 'Zn', b: 'HCl', text: 'C3H8 + O2 -> CO2 + H2O', amounts: {} as Record<string, Amount> });

const PAIRS = [['HCl', 'NaOH'], ['Zn', 'CuSO4'], ['AgNO3', 'NaCl'], ['CaCO3', 'HCl'], ['CH4', 'O2'], ['Na', 'H2O']] as const;
const OFFER = ['HCl', 'H2SO4', 'HNO3', 'H3PO4', 'CH3COOH', 'NaOH', 'KOH', 'Ca(OH)2', 'NH3', 'NaCl', 'AgNO3', 'CuSO4', 'FeCl3', 'BaCl2', 'Pb(NO3)2', 'KI', 'Na2CO3', 'NaHCO3', 'CaCO3', 'CaO', 'CuO', 'Fe2O3', 'Zn', 'Fe', 'Mg', 'Al', 'Cu', 'Na', 'O2', 'H2', 'Cl2', 'CO2', 'H2O', 'CH4', 'C2H5OH'];
const WHY: Record<Extract<BalanceResult, { ok: false }>['reason'], string> = {
  formula: 'This formula cannot be read: {what}',
  form: 'Write both sides with an arrow, such as H2 + O2 -> H2O.',
  impossible: 'These substances cannot be balanced. An element or the charge is missing on one side.',
  several: 'There is more than one way to balance this. Two reactions are mixed here, so enter them one by one.',
  side: 'A substance stands on the wrong side.',
};

export default function ReactionPage() {
  const s = useReaction();
  const { eq, type, notes, solid, gas, message, tone } = useMemo(() => {
    const none = { eq: null as Equation | null, type: '', notes: [] as string[], solid: [] as string[], gas: [] as string[], message: '', tone: 'info' as 'info' | 'error' | 'warning' };
    if (s.mode === 'equation') {
      const r = balanceText(s.text);
      return r.ok ? { ...none, eq: r.eq, type: 'Balanced' } : { ...none, message: t(WHY[r.reason], { what: r.what ?? '' }), tone: 'error' as const };
    }
    const [a, b] = [parseSpecies(s.a), parseSpecies(s.b)];
    if (!a || !b) return { ...none, message: t(WHY.formula, { what: !a ? s.a : s.b }), tone: 'error' as const };
    const r = react(a, b);
    if (r.kind === 'reaction') return { ...none, ...r };
    return { ...none, type: r.kind === 'none' ? 'No reaction' : 'Not known', message: t(r.reason), tone: r.kind === 'none' ? ('info' as const) : ('warning' as const) };
  }, [s.mode, s.a, s.b, s.text]);

  const amount = (key: string) => s.amounts[key] ?? START;
  const setAmount = (key: string, p: Partial<Amount>) => s.set({ amounts: { ...s.amounts, [key]: { ...amount(key), ...p } } });
  const moles = (eq?.left ?? []).map(({ s: x }) => {
    const { v, unit, c } = amount(speciesKey(x));
    const M = molarMass(x);
    const n = unit === 'mol' ? v : unit === 'g' ? (M ? v / M : 0) : unit === 'L' ? v / MOLAR_VOLUME : (v / 1000) * c;
    return Math.max(0, n);
  });
  const run = eq && runReaction(eq, moles);
  const isGas = (f: string) => gas.some((g) => speciesKey(parseSpecies(g)!) === f) || ['H2', 'O2', 'N2', 'Cl2', 'CO2', 'CH4', 'NH3', 'CO', 'SO2', 'H2S', 'NO', 'NO2'].some((g) => speciesKey(parseSpecies(g)!) === f);
  const isSolid = (f: string) => solid.some((g) => speciesKey(parseSpecies(g)!) === f);
  const head = [t('Substance'), 'M [g/mol]', `n ${t('before')} [mol]`, `n ${t('after')} [mol]`, `m ${t('after')} [g]`, 'V [L]'];
  const rows = (run?.rows ?? []).map((r) => {
    const k = speciesKey(r.s);
    const M = molarMass(r.s);
    return [pretty(r.s) + (isSolid(k) ? ' ↓' : r.side === 'right' && isGas(k) ? ' ↑' : ''), M ? sig(M, 5) : '—', sig(r.before), sig(r.after), M ? sig(r.after * M) : '—', isGas(k) ? sig(r.after * MOLAR_VOLUME) : '—'];
  });
  const series = (run?.rows ?? []).map((r, i) => ({ name: pretty(r.s), color: SERIES[i % SERIES.length], dashed: r.side === 'left', data: [{ x: 0, y: r.before }, { x: 100, y: r.after }] }));
  const mass = (after: boolean) => (run?.rows ?? []).reduce((m, r) => m + molarMass(r.s) * (after ? r.after : r.before), 0);
  const limiting = eq && run ? run.limiting.map((i) => pretty(eq.left[i]!.s)).join(', ') : '';

  return (
    <EeLayout
      aside={
        <>
          <Card title="Reaction">
            <Idea>{t('In a reaction no atom is lost and no charge appears. This fixes the numbers in front of the formulas. The products of two substances come from fixed rules for acids, salts, metals and combustion. When no rule fits, the page says so.')}</Idea>
            <div className="space-y-3">
              <Segmented value={s.mode} onChange={(mode) => s.set({ mode })} options={[{ value: 'two', label: 'Two substances' }, { value: 'equation', label: 'Whole equation' }]} />
              {s.mode === 'two' ? (
                <>
                  <datalist id="substances">{OFFER.map((f) => <option key={f} value={f} />)}</datalist>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-plant-400">
                    <FormulaInput label={t('First substance')} value={s.a} onChange={(a) => s.set({ a })} bad={!parseSpecies(s.a)} list="substances" />
                    +
                    <FormulaInput label={t('Second substance')} value={s.b} onChange={(b) => s.set({ b })} bad={!parseSpecies(s.b)} list="substances" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PAIRS.map(([a, b]) => (
                      <button key={a + b} type="button" onClick={() => s.set({ a, b })} className="rounded border border-white/[0.08] px-2 py-1 text-[11px] text-plant-300 hover:text-plant-100">
                        {pretty(parseSpecies(a)!)} + {pretty(parseSpecies(b)!)}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <FormulaInput label={t('Equation')} value={s.text} onChange={(text) => s.set({ text })} bad={!eq} />
              )}
              <p className="text-[10px] text-plant-500">{t('Capital letters matter: Co is cobalt, CO is carbon monoxide. Charges: Fe^3+, SO4^2-.')}</p>
            </div>
          </Card>
          {eq && (
            <Card title="Amounts">
              <div className="space-y-2">
                {eq.left.map(({ s: x }) => {
                  const k = speciesKey(x);
                  const a = amount(k);
                  return (
                    <div key={k} className="space-y-1">
                      <div className="grid grid-cols-[minmax(0,1fr)_80px_96px] items-center gap-2 text-xs text-plant-200">
                        <span>{pretty(x)}</span>
                        <Num ariaLabel={`${t('Amount')} ${pretty(x)}`} value={a.v} onChange={(v) => setAmount(k, { v: Math.max(0, v) })} />
                        <select aria-label={t('Unit of the amount')} className={fieldCls} value={a.unit} onChange={(e) => setAmount(k, { unit: e.target.value as Unit })}>
                          <option value="g">g</option>
                          <option value="mol">mol</option>
                          <option value="L">{t('L of gas')}</option>
                          <option value="mL">{t('mL solution')}</option>
                        </select>
                      </div>
                      {a.unit === 'mL' && (
                        <div className="grid grid-cols-[minmax(0,1fr)_80px_96px] items-center gap-2 text-[11px] text-plant-400">
                          <span>{t('Concentration')}</span>
                          <Num ariaLabel={`c ${pretty(x)}`} value={a.c} onChange={(c) => setAmount(k, { c: Math.max(0, c) })} />
                          <span>mol/L</span>
                        </div>
                      )}
                    </div>
                  );
                })}
                <p className="text-[10px] text-plant-500">{t('Gas volumes for 25 °C and 1.013 bar, {V} L/mol.', { V: sig(MOLAR_VOLUME, 4) })}</p>
              </div>
            </Card>
          )}
        </>
      }
    >
      <SendToMyPen result={() => eq && myPenResult(prettyEquation(eq), [{ x: `${t('Progress')} [%]`, y: 'n [mol]', series }], [head, ...rows], [`${t('Used up first')}: ${limiting}`, ...notes.map((n) => t(n))])} />
      {message && <Notice tone={tone}>{type && <b>{t(type)}. </b>}{chem(message)}</Notice>}
      {eq && run && (
        <>
          <Card title={type}>
            <div className="py-2 text-lg text-plant-100">
              <Tex block math={texEquation(eq)} />
            </div>
            {notes.map((n) => <p key={n} className="mt-1 text-[11px] text-plant-300">{chem(t(n))}</p>)}
          </Card>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Kpi label="Used up first" value={run.extent ? limiting : '—'} />
            {run.rows.filter((r) => r.side === 'right').slice(0, 3).map((r) => (
              <Kpi key={pretty(r.s)} label="Formed" value={`${sig(r.after * molarMass(r.s))} g`} unit={pretty(r.s)} sub={`${sig(r.after)} mol${isGas(speciesKey(r.s)) ? `, ${sig(r.after * MOLAR_VOLUME)} L` : ''}`} />
            ))}
          </div>
          <div className="grid gap-2 lg:grid-cols-2">
            <Card title="Amounts before and after">
              <DataTable head={head} rows={rows} mark={run.limiting} />
              <p className="mt-2 text-[10px] text-plant-500">
                {t('Total mass before and after')}: {sig(mass(false), 5)} g, {sig(mass(true), 5)} g. ↓ {t('solid')}, ↑ {t('gas')}
              </p>
            </Card>
            <Card title="Amounts during the reaction">
              <LineChartBox height={230} series={series} xLabel={`${t('Progress')} [%]`} yLabel="n [mol]" xDomain={[0, 100]} digits={3} />
              <Caption>{t('The reaction stops when the first substance is used up. Dashed: starting substances. This shows amounts, not how fast it goes.')}</Caption>
            </Card>
          </div>
          <Card title="Solution path">
            <div className="grid gap-x-6 text-[13px] text-plant-100 md:grid-cols-2">
              <div>
                <p className="text-[11px] text-plant-400">{t('1. Amounts of substance')}</p>
                {eq.left.map(({ s: x }, i) => {
                  const a = amount(speciesKey(x));
                  const M = molarMass(x);
                  const n = `= ${sigTex(moles[i]!)}\\,\\mathrm{mol}`;
                  const f = a.unit === 'g' ? `\\frac{m}{M} = \\frac{${sigTex(a.v, 4)}\\,\\mathrm g}{${sigTex(M, 5)}\\,\\mathrm{g/mol}} ${n}` : a.unit === 'mL' ? `c\\,V = ${sigTex(a.c, 4)}\\,\\mathrm{\\tfrac{mol}{L}}\\cdot ${sigTex(a.v / 1000, 4)}\\,\\mathrm L ${n}` : a.unit === 'L' ? `\\frac{V}{V_m} = \\frac{${sigTex(a.v, 4)}\\,\\mathrm L}{${sigTex(MOLAR_VOLUME, 4)}\\,\\mathrm{L/mol}} ${n}` : n.slice(2);
                  return <Tex key={i} block math={`n(${texSpecies(x)}) = ${f}`} />;
                })}
              </div>
              <div>
                <p className="text-[11px] text-plant-400">{t('2. Which one runs out: the smallest n/ν')}</p>
                {eq.left.map((x, i) => <Tex key={i} block math={`\\frac{n(${texSpecies(x.s)})}{${x.n}} = ${sigTex(moles[i]! / x.n)}\\,\\mathrm{mol}${run.limiting.includes(i) ? `\\;\\leftarrow\\;\\xi` : ''}`} />)}
              </div>
              <div>
                <p className="text-[11px] text-plant-400">{t('3. What is formed: n = ν · ξ')}</p>
                {eq.right.map((x, i) => <Tex key={i} block math={`n(${texSpecies(x.s)}) = ${x.n}\\cdot ${sigTex(run.extent)}\\,\\mathrm{mol} = ${sigTex(run.extent * x.n)}\\,\\mathrm{mol}`} />)}
              </div>
              <div>
                <p className="text-[11px] text-plant-400">{t('Check: atoms and charge on both sides')}</p>
                <DataTable head={[t('Element'), t('left'), t('right')]} rows={[...Object.entries(atomsOfSide(eq.left)).map(([el, n]) => [el, n, atomsOfSide(eq.right)[el] ?? 0]), [t('Electric charge'), chargeOf(eq.left), chargeOf(eq.right)]]} />
              </div>
            </div>
          </Card>
        </>
      )}
    </EeLayout>
  );
}
