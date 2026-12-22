/** PDF report of the process simulation: stream table, balances and column equations with numbers, column diagrams. */

import { buildMcCabeThiele, buildStageTable, buildTxy } from '@/components/analysis/chartData';
import { McCabeThieleChart, McCabeThieleLegend } from '@/components/analysis/McCabeThieleChart';
import { TxyChart, TxyLegend, type TxyMarker } from '@/components/analysis/TxyChart';
import { Tex } from '@/components/balance/Tex';
import { Notice } from '@/components/workbench/controls';
import { COMPONENTS } from '@/engine/components';
import { t } from '@/i18n';
import { fmt, kToC } from '@/lib/utils';
import { useFlowsheet, type UnitNode } from '@/store/flowsheetStore';
import type { StreamConditions } from '@/types/process';
import type { ReportParts } from './exportReport';

export function flowsheetReport(): ReportParts {
  const hasColumn = useFlowsheet.getState().nodes.some((n) => n.data.column);
  return { equations: <Equations />, diagrams: hasColumn ? <Diagrams /> : null };
}

const n = (v: number, d = 4) => (Number.isFinite(v) ? fmt(v, d) : '\\infty');
/** signed summand: 0.4 → "+ 0.4", −0.4 → "- 0.4" */
const plus = (v: number, d = 4) => `${v < 0 ? '-' : '+'} ${n(Math.abs(v), d)}`;
const kmolh = '\\ \\mathrm{kmol/h}';

function Equations() {
  const { nodes, edges, system } = useFlowsheet();
  const tag = new Map(nodes.map((u) => [u.id, u.data.tag]));
  const th = 'px-2 py-1 text-right font-normal';
  const td = 'px-2 py-1 text-right font-mono text-plant-100';
  return (
    <div data-report-flow>
      {edges.length > 0 && (
        <table className="w-full text-[12px]">
          <thead>
            <tr className="border-b border-white/[0.2] text-plant-400">
              <th className="px-2 py-1 text-left font-normal">{t('Stream')}</th>
              <th className="px-2 py-1 text-left font-normal">{t('from → to')}</th>
              <th className={th}>ṅ [kmol/h]</th>
              <th className={th}>T [°C]</th>
              <th className={th}>p [kPa]</th>
              <th className={th}>q</th>
              <th className={th}>x ({t(COMPONENTS[system.A].name)})</th>
            </tr>
          </thead>
          <tbody>
            {edges.map((e) => (
              <tr key={e.id} className="border-b border-white/[0.08]">
                <td className="px-2 py-1 font-mono text-plant-100">{e.data?.tag}</td>
                <td className="px-2 py-1 text-plant-300">
                  {tag.get(e.source)} → {tag.get(e.target)}
                </td>
                {e.data?.resolved ? (
                  <>
                    <td className={td}>{fmt(e.data.flowRate, 2)}</td>
                    <td className={td}>{fmt(kToC(e.data.temperature), 1)}</td>
                    <td className={td}>{fmt(e.data.pressure, 1)}</td>
                    <td className={td}>{fmt(e.data.vaporFraction, 3)}</td>
                    <td className={td}>{fmt(e.data.molarFractions.compA, 4)}</td>
                  </>
                ) : (
                  <td colSpan={5} className="px-2 py-1 text-right text-plant-400">
                    {t('not solved')}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {nodes.filter((u) => u.type !== 'feed').map((u) => (
        <Unit key={u.id} u={u} />
      ))}
    </div>
  );
}

function Unit({ u }: { u: UnitNode }) {
  const edges = useFlowsheet((s) => s.edges);
  const { column, batch, block, extra, diag, state } = u.data;
  const inlets = edges.filter((e) => e.target === u.id && e.data?.resolved).map((e) => e.data as StreamConditions);
  const outlets = [state.topProduct, state.bottomProduct].filter((s): s is StreamConditions => !!s);
  const sum = (list: StreamConditions[], f: (s: StreamConditions) => string) => list.map(f).join(' + ');
  const rows = [
    ...(block?.rows ?? []),
    ...(extra ?? []),
    ...(batch
      ? ([
          ['x_W', fmt(batch.xW, 4), ''],
          ['x_D,m', fmt(batch.xDavg, 4), ''],
          ['Recovery', fmt(batch.recovery * 100, 1), '%'],
        ] as [string, string, string][])
      : []),
  ];
  return (
    <div data-report-flow>
      <p className="pt-1 text-[13px] font-semibold text-plant-100">
        {u.data.tag} {t(u.data.label)}
      </p>
      {diag && diag.status !== 'ok' && diag.messages.map((m) => <Notice key={m} tone={diag.status === 'error' ? 'error' : 'warning'}>{t(m)}</Notice>)}
      {inlets.length > 0 && outlets.length > 0 && (
        <div className="text-[13px] text-plant-100">
          <Tex block math={`\\sum \\dot n_{in} = \\sum \\dot n_{out}:\\quad ${sum(inlets, (s) => n(s.flowRate, 2))} = ${sum(outlets, (s) => n(s.flowRate, 2))}${kmolh}`} />
          <Tex
            block
            math={`\\sum (\\dot n x)_{in} = \\sum (\\dot n x)_{out}:\\quad ${sum(inlets, (s) => `${n(s.flowRate, 2)}\\cdot ${n(s.molarFractions.compA)}`)} = ${sum(outlets, (s) => `${n(s.flowRate, 2)}\\cdot ${n(s.molarFractions.compA)}`)}`}
          />
        </div>
      )}
      {column && <ColumnEquations u={u} />}
      {rows.length > 0 && (
        <table className="w-full text-[12px]">
          <tbody>
            {rows.map(([k, v, unit]) => (
              <tr key={k} className="border-b border-white/[0.08]">
                <td className="px-2 py-1 text-plant-300">{t(k)}</td>
                <td className="px-2 py-1 text-right font-mono text-plant-100">
                  {v} {unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** The equations behind the McCabe–Thiele solution, each with its numbers. */
function ColumnEquations({ u }: { u: UnitNode }) {
  const c = u.data.column!;
  const R = u.data.params.refluxRatio;
  const F = c.D + c.B;
  const L = R * c.D;
  const V = L + c.D;
  const Ls = L + c.q * F;
  const Vs = V - (1 - c.q) * F;
  return (
    <div data-report-flow className="text-[13px] text-plant-100">
      <div>
        <Tex block math={`L = R\\,D = ${n(R, 3)}\\cdot ${n(c.D, 2)} = ${n(L, 2)}${kmolh} \\qquad V = (R+1)\\,D = ${n(V, 2)}${kmolh}`} />
        <Tex block math={`L' = L + qF = ${n(Ls, 2)}${kmolh} \\qquad V' = V - (1-q)F = ${n(Vs, 2)}${kmolh}`} />
      </div>
      <div>
        <Tex block math={`\\text{${t('Rectifying line')}}:\\quad y = \\frac{R}{R+1}\\,x + \\frac{x_D}{R+1} = ${n(c.rectifying.slope)}\\,x ${plus(c.rectifying.intercept)}`} />
        <Tex block math={`\\text{${t('Stripping line')}}:\\quad y = \\frac{L'}{V'}\\,x - \\frac{B}{V'}\\,x_B = ${n(c.stripping.slope)}\\,x ${plus(c.stripping.intercept)}`} />
        <Tex block math={`\\text{${t('q-line')}}:\\quad q\\,x + (1-q)\\,y = z_F \\ \\Rightarrow\\ ${n(c.q, 3)}\\,x ${plus(1 - c.q, 3)}\\,y = ${n(c.zF)}`} />
      </div>
      <div>
        {/* with a real equilibrium curve both limits come from the construction, not from a closed formula */}
        {c.curve ? (
          <Tex block math={`R_{min} = ${n(c.Rmin, 3)} \\qquad N_{min} = ${n(c.Nmin, 2)} \\qquad R/R_{min} = ${n(R / c.Rmin, 2)}`} />
        ) : (
          <>
            <Tex block math={`R_{min} = \\frac{x_D - y_P}{y_P - x_P} = \\frac{${n(c.xD)} - ${n(c.pinch.y)}}{${n(c.pinch.y)} - ${n(c.pinch.x)}} = ${n(c.Rmin, 3)} \\qquad \\frac{R}{R_{min}} = ${n(R / c.Rmin, 2)}`} />
            <Tex block math={`N_{min} = \\frac{\\ln\\left(\\frac{x_D}{1-x_D}\\cdot\\frac{1-x_B}{x_B}\\right)}{\\ln\\alpha} = ${n(c.Nmin, 2)} \\qquad \\alpha = ${n(c.alpha, 3)}`} />
          </>
        )}
      </div>
      <div>
        <Tex block math={`\\dot Q_C = L\\,h_L + D\\,h_D - V\\,h_V = ${n(c.Qc, 0)}\\ \\mathrm{kW} \\qquad \\dot Q_R = D\\,h_D + B\\,h_B - F\\,h_F - \\dot Q_C = ${n(c.Qr, 0)}\\ \\mathrm{kW}`} />
      </div>
      <div className="font-semibold">
        <Tex block math={`x_D = ${n(c.xD)} \\qquad x_B = ${n(c.xB)} \\qquad N = ${u.data.params.theoreticalStages} \\qquad N_F = ${c.feedStage}`} />
      </div>
    </div>
  );
}

function Diagrams() {
  const { nodes, edges, system } = useFlowsheet();
  return (
    <div data-report-flow>
      {nodes.map((u) => {
        const c = u.data.column;
        const { topProduct: D, bottomProduct: B } = u.data.state;
        if (!c || !D || !B) return null;
        const feed = edges.find((e) => e.target === u.id)?.data;
        const markers: TxyMarker[] = [
          { label: 'D', x: c.xD, T: kToC(D.temperature) },
          { label: 'B', x: c.xB, T: kToC(B.temperature) },
          ...(feed?.resolved ? [{ label: 'F', x: feed.molarFractions.compA, T: kToC(feed.temperature) }] : []),
        ];
        const title = 'mb-2 text-[13px] font-semibold text-plant-100';
        return (
          <div key={u.id} data-report-flow>
            <div>
              <p className={title}>{u.data.tag}: McCabe–Thiele</p>
              <McCabeThieleLegend real={!!c.curve} />
              <div className="mx-auto mt-2 w-[540px]">
                <McCabeThieleChart s={buildMcCabeThiele(c)} />
              </div>
            </div>
            <div>
              <p className={title}>{u.data.tag}: T–x–y</p>
              <TxyLegend />
              <div className="mx-auto mt-2 w-[540px]">
                <TxyChart rows={buildTxy(system, D.pressure)} markers={markers} />
              </div>
            </div>
            <div>
              <p className={title}>
                {u.data.tag}: {t('Stage table')}
              </p>
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="border-b border-white/[0.2] text-left text-plant-400">
                    {['Stage', 'Section', 'x', 'y', 'T [°C]'].map((h) => (
                      <th key={h} className="px-2 py-1 font-normal">
                        {t(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {buildStageTable(c, system, D.pressure).map((r) => (
                    <tr key={r.stage} className="border-b border-white/[0.08] font-mono text-plant-100">
                      <td className="px-2 py-1">{r.stage}</td>
                      <td className="px-2 py-1 font-sans">{t(r.section)}</td>
                      <td className="px-2 py-1">{fmt(r.x, 4)}</td>
                      <td className="px-2 py-1">{fmt(r.y, 4)}</td>
                      <td className="px-2 py-1">{fmt(r.T, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
