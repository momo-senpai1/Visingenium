/** Redox equations from two half reactions, with oxidation numbers and electrons, in acid or base. */

import { Tex } from '@/components/balance/Tex';
import { DataTable, FormulaInput, pretty, chem } from '@/components/chemistry/common';
import { EeLayout, Idea, useAnimTime } from '@/components/ee/common';
import { Card, fieldCls, nf } from '@/components/mechanics/common';
import { Caption, Label, paramStore, TM } from '@/components/mechanics/tm';
import { SendToMyPen } from '@/components/SendToMyPen';
import { Segmented } from '@/components/ui/segmented';
import { Kpi, Notice } from '@/components/workbench/controls';
import { chargeOf, prettyEquation, texEquation } from '@/engine/chemistry/balance';
import { COUPLES, coupleById, type Couple } from '@/engine/chemistry/couples';
import { parseSpecies, type Species } from '@/engine/chemistry/formula';
import { combine, halfReaction, oxidationNumbers, reversed, type Medium } from '@/engine/chemistry/redox';
import { t } from '@/i18n';
import { myPenResult } from '@/lib/toMyPen';

const OWN = 'own';
const useRedox = paramStore('chem-redox', { medium: 'acid' as Medium, up: 'MnO4^-/Mn^2+', down: 'Fe^3+/Fe^2+', upOx: 'ClO3-', upRed: 'Cl-', downOx: 'VO2+', downRed: 'VO^2+' });
/** in base the ions of most metals fall out as hydroxides */
const offered = (m: Medium) => COUPLES.filter((c) => (m === 'acid' ? c.medium !== 'base' : c.medium === 'base' || (c.medium === 'any' && (!/\+$/.test(c.ox) || ['Li', 'Na', 'K', 'Ca'].includes(c.red)))));
const show = (f: string) => pretty(parseSpecies(f)!);

const roman = (v: number | undefined) => (v === undefined ? '?' : v === 0 ? '0' : `${v > 0 ? '+' : '−'}${Number.isInteger(v) ? ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][Math.abs(v)] ?? Math.abs(v) : nf(Math.abs(v), 2)}`);
const numbers = (s: Species) => {
  const o = oxidationNumbers(s);
  return o ? Object.entries(o).map(([e, v]) => `${e} ${roman(v)}`).join(', ') : t('not clear from the simple rules');
};

export default function RedoxPage() {
  const s = useRedox();
  const list = offered(s.medium);
  const pick = (id: string, fallback: number) => (id === OWN || list.some((c) => c.id === id) ? id : list[fallback]!.id);
  const upId = pick(s.up, 0);
  const downId = pick(s.down, list.length - 1);
  const half = (id: string, ox: string, red: string) => {
    const c: Pick<Couple, 'ox' | 'red'> = id === OWN ? { ox, red } : coupleById(id)!;
    const [o, r] = [parseSpecies(c.ox), parseSpecies(c.red)];
    return { o, r, h: o && r ? halfReaction(o, r, s.medium) : null, E0: id === OWN ? null : coupleById(id)!.E0 };
  };
  const up = half(upId, s.upOx, s.upRed);
  const down = half(downId, s.downOx, s.downRed);
  const sum = up.h && down.h ? combine(up.h, down.h) : null;
  const E = up.E0 !== null && down.E0 !== null ? up.E0 - down.E0 : null;
  const ta = useAnimTime();

  const Chooser = ({ id, set, which }: { id: string; set: (id: string) => void; which: 'up' | 'down' }) => (
    <select aria-label={t(which === 'up' ? 'Takes up electrons (oxidizing agent)' : 'Gives electrons (reducing agent)')} className={`${fieldCls} py-1.5 text-xs`} value={id} onChange={(e) => set(e.target.value)}>
      {list.map((c) => (
        <option key={c.id} value={c.id}>
          {which === 'up' ? `${show(c.ox)} → ${show(c.red)}` : `${show(c.red)} → ${show(c.ox)}`} ({nf(c.E0, 2)} V)
        </option>
      ))}
      <option value={OWN}>{t('Own half reaction')}</option>
    </select>
  );
  const own = (ox: string, red: string, setOx: (v: string) => void, setRed: (v: string) => void, forwards: boolean) => {
    const a = <FormulaInput key="ox" label={t('Oxidized form')} value={ox} onChange={setOx} bad={!parseSpecies(ox)} />;
    const b = <FormulaInput key="red" label={t('Reduced form')} value={red} onChange={setRed} bad={!parseSpecies(red)} />;
    return (
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-plant-400">
        {forwards ? a : b}→{forwards ? b : a}
      </div>
    );
  };
  const problem = [up, down].find((x) => !x.h);

  return (
    <EeLayout
      aside={
        <>
          <Card title="Redox equations">
            <Idea>{t('One substance gives electrons, the other takes them up. Each side is written as its own half reaction. Then both are multiplied until the electrons cancel. Water and H⁺ or OH⁻ make up for missing oxygen and hydrogen.')}</Idea>
            <div className="space-y-3">
              <Segmented value={s.medium} onChange={(medium) => s.set({ medium })} options={[{ value: 'acid', label: 'in acid' }, { value: 'base', label: 'in base' }]} />
              <div className="space-y-1.5">
                <p className="text-[11px] text-plant-300">{t('Takes up electrons (oxidizing agent)')}</p>
                {Chooser({ id: upId, set: (id) => s.set({ up: id }), which: 'up' })}
                {upId === OWN && own(s.upOx, s.upRed, (upOx) => s.set({ upOx }), (upRed) => s.set({ upRed }), true)}
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] text-plant-300">{t('Gives electrons (reducing agent)')}</p>
                {Chooser({ id: downId, set: (id) => s.set({ down: id }), which: 'down' })}
                {downId === OWN && own(s.downOx, s.downRed, (downOx) => s.set({ downOx }), (downRed) => s.set({ downRed }), false)}
              </div>
            </div>
          </Card>
          <Card title="Where the model stops">
            <p className="text-[11px] leading-relaxed text-plant-400">{t('E° holds for 25 °C and 1 mol/L. It says whether a reaction can run, not how fast. Solids that fall out and complexes are not looked at.')}</p>
          </Card>
        </>
      }
    >
      <SendToMyPen
        result={() =>
          sum && up.o && up.r && down.o && down.r
            ? myPenResult(prettyEquation(sum.total), [], [[t('Substance'), t('Oxidation numbers')], ...[up.o, up.r, down.r, down.o].map((x) => [pretty(x), numbers(x)])], [`${t('Reduction')}: ${prettyEquation(sum.reduction)}`, `${t('Oxidation')}: ${prettyEquation(sum.oxidation)}`, `${t('Electrons')}: ${sum.electrons}`, ...(E === null ? [] : [`ΔE° = ${nf(E, 3)} V`])])
            : null
        }
      />
      {problem && <Notice tone="error">{t(problem.o && problem.r ? 'This half reaction cannot be balanced as a reduction. Check that both forms hold the same element and that the first form is the oxidized one.' : 'One of the formulas cannot be read.')}</Notice>}
      {!problem && !sum && <Notice tone="info">{t('Both half reactions are the same, so nothing is left over.')}</Notice>}
      {sum && up.h && down.h && (
        <>
          <Card title="Balanced equation">
            <div className="py-2 text-lg text-plant-100">
              <Tex block math={texEquation(sum.total)} />
            </div>
          </Card>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Kpi label="Electrons moved" value={String(sum.electrons)} sub={`${up.h.electrons} × ${sum.factors[0]} = ${down.h.electrons} × ${sum.factors[1]}`} />
            <Kpi label="Charge on each side" value={nf(chargeOf(sum.total.left), 0)} sub={`${t('right')} ${nf(chargeOf(sum.total.right), 0)}`} />
            <Kpi label="ΔE°" value={E === null ? '—' : nf(E, 3)} unit={E === null ? undefined : 'V'} sub={t(E === null ? 'no table value' : 'E° (takes up) − E° (gives)')} />
            <Kpi label="Runs by itself" value={E === null ? '—' : t(E > 0 ? 'yes' : 'no')} sub={t('at 1 mol/L')} />
          </div>
          {E !== null && E <= 0 && <Notice tone="warning">{t('Under standard conditions the reaction runs the other way round. The equation is balanced all the same.')}</Notice>}
          <Card title="Electrons move">
            <svg viewBox="0 0 600 130" className="mx-auto h-auto w-full max-w-[760px]" role="img" aria-label={t('Electrons move from the reducing to the oxidizing agent')}>
              {[[20, TM.load, down.r!, down.o!, 'Oxidation'], [410, TM.v, up.o!, up.r!, 'Reduction']].map(([x, color, from, to, name]) => (
                <g key={name as string}>
                  <rect x={x as number} y={30} width={170} height={70} rx={8} fill={color as string} fillOpacity={0.12} stroke={color as string} />
                  <Label x={(x as number) + 85} y={22} color={color as string}>{t(name as string)}</Label>
                  <Label x={(x as number) + 85} y={71} size={16}>{`${pretty(from as Species)} → ${pretty(to as Species)}`}</Label>
                </g>
              ))}
              <line x1={196} x2={404} y1={65} y2={65} stroke={TM.ground} strokeDasharray="3 4" />
              {Array.from({ length: Math.min(sum.electrons, 12) }, (_, i) => {
                const u = (ta * 0.25 + i / Math.min(sum.electrons, 12)) % 1;
                return (
                  <g key={i}>
                    <circle cx={200 + 200 * u} cy={65} r={8} fill={TM.aux} />
                    <path d={`M${196 + 200 * u},65 h8`} stroke="rgb(var(--plant-950))" strokeWidth={1.8} />
                  </g>
                );
              })}
              <Label x={300} y={98}>{`${sum.electrons} e⁻`}</Label>
            </svg>
          </Card>
          <Card title="Solution path">
            <div className="space-y-3 text-[13px] text-plant-100">
              <div>
                <p className="text-[11px] text-plant-400">{t('1. Oxidation numbers')}</p>
                <DataTable head={[t('Substance'), t('Oxidation numbers')]} rows={[down.r!, down.o!, up.o!, up.r!].map((x) => [pretty(x), numbers(x)])} />
              </div>
              <div>
                <p className="text-[11px] text-plant-400">{t('2. Half reactions')}</p>
                <Tex block math={`\\text{${t('Oxidation')}:}\\quad ${texEquation(reversed(down.h.eq))}`} />
                <Tex block math={`\\text{${t('Reduction')}:}\\quad ${texEquation(up.h.eq)}`} />
              </div>
              <div>
                <p className="text-[11px] text-plant-400">{t('3. Same number of electrons')}</p>
                <Tex block math={`${sum.factors[1]}\\times:\\quad ${texEquation(sum.oxidation)}`} />
                <Tex block math={`${sum.factors[0]}\\times:\\quad ${texEquation(sum.reduction)}`} />
              </div>
              <div>
                <p className="text-[11px] text-plant-400">{t('4. Add both and cancel what stands on both sides')}</p>
                <Tex block math={texEquation(sum.total)} />
                {E !== null && <Tex block math={`\\Delta E^\\circ = ${nf(up.E0!, 3).replace(',', '{,}')}\\,\\mathrm V - (${nf(down.E0!, 3).replace(',', '{,}')}\\,\\mathrm V) = ${nf(E, 3).replace(',', '{,}')}\\,\\mathrm V`} />}
              </div>
            </div>
            <Caption>{chem(t('A broken oxidation number, as in S₄O₆²⁻, is the mean of several atoms.'))}</Caption>
          </Card>
        </>
      )}
    </EeLayout>
  );
}
