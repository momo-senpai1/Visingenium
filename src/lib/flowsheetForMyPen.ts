import { buildMcCabeThiele } from '@/components/analysis/chartData';
import { nf } from '@/components/mechanics/common';
import { COMPONENTS } from '@/engine/components';
import { t } from '@/i18n';
import { useFlowsheet } from '@/store/flowsheetStore';
import type { StreamConditions } from '@/types/process';
import { thinned, type MyPenResult } from './toMyPen';

const four = (v: number) => nf(Number(v.toPrecision(4)), 4);

/** the McCabe–Thiele diagram of every column and all streams, also those that leave the flowsheet; null when nothing is solved */
export function flowsheetForMyPen(): MyPenResult | null {
  const { nodes, edges, system } = useFlowsheet.getState();
  const tag = new Map(nodes.map((n) => [n.id, n.data.tag]));
  const rows: string[][] = [];
  const row = (name: string, s: StreamConditions) => rows.push([name.slice(0, 24), four(s.flowRate), nf(s.temperature - 273.15, 1), nf(s.pressure / 100, 3), nf(s.vaporFraction, 3), nf(s.molarFractions.compA, 4)]);
  for (const e of edges) if (e.data?.resolved) row(`${tag.get(e.source)} → ${tag.get(e.target)}`, e.data);
  for (const n of nodes) {
    const open = (handles: string[]) => !edges.some((e) => e.source === n.id && handles.includes(e.sourceHandle ?? ''));
    if (n.type === 'feed') continue;
    if (n.data.state.topProduct && open(['out', 'out-1', 'distillate', 'vapor'])) row(`${n.data.tag} → ${n.data.state.bottomProduct ? t('top') : t('product')}`, n.data.state.topProduct);
    if (n.data.state.bottomProduct && open(['out-2', 'bottoms', 'residue', 'liquid'])) row(`${n.data.tag} → ${t('bottom')}`, n.data.state.bottomProduct);
  }
  if (!rows.length) return null;
  const A = t(COMPONENTS[system.A].name);
  const out: MyPenResult = { v: 1, title: `${t('Flowsheet')}: ${A} / ${t(COMPONENTS[system.B].name)}`, charts: [], table: [[t('Stream'), 'ṅ [kmol/h]', 'T [°C]', 'p [bar]', 'q', `x (${A})`.slice(0, 24)], ...rows.slice(0, 40)], notes: [] };
  for (const n of nodes) {
    const c = n.data.column;
    if (c && out.charts.length < 4) {
      const s = buildMcCabeThiele(c);
      const curve = (name: string, p: { x: number; y: number }[]) => thinned(name, p.map((q) => q.x), p.map((q) => q.y));
      out.charts.push({ x: `x (${n.data.tag})`, y: 'y', curves: [curve(t('Equilibrium'), s.equilibrium), curve('y = x', s.diagonal), curve(t('Rectifying'), s.rectifying), curve(t('Stripping'), s.stripping), curve(t('Stages'), s.staircase)] });
      out.notes.push(`${n.data.tag}: x_D = ${nf(c.xD, 4)}, x_B = ${nf(c.xB, 4)}, ${t('feed stage')} ${c.feedStage}, R_min = ${nf(c.Rmin, 2)}, Q_C = ${nf(c.Qc, 0)} kW, Q_R = ${nf(c.Qr, 0)} kW`);
    }
    const { diag } = n.data;
    if (diag && diag.status !== 'ok') for (const m of diag.messages) out.notes.push(`${n.data.tag}: ${t(m)}`);
  }
  out.notes = out.notes.slice(0, 8).map((x) => x.slice(0, 160));
  return out;
}
