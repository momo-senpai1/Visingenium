import { Pane } from '@/components/Pane';
import { ReactFlowProvider } from '@xyflow/react';
import { FlipHorizontal2, Pin, Trash2 } from 'lucide-react';
import { useMemo, type DragEvent } from 'react';
import { create } from 'zustand';
import { Tex } from '@/components/balance/Tex';
import { SimCanvas, simulationOf, useSimulation } from '@/components/control/SimCanvas';
import type { ReportParts } from '@/components/report/exportReport';
import { SharedExamples, SheetManager } from '@/components/SheetManager';
import { ALL, SpecEditor } from '@/components/control/SpecEditor';
import { BlockGlyph, SignalGlyph } from '@/components/control/BlockGlyph';
import { GlyphModeSwitch } from '@/components/control/GlyphModeSwitch';
import { useGlyphMode } from '@/lib/glyph';
import { LineChartBox } from '@/components/heat/charts';
import { fieldCls, nf, Num } from '@/components/mechanics/common';
import { Kpi, Notice } from '@/components/workbench/controls';
import { blockG, filterTF, hasOutput, isDyn, linearTF, openLoopTF, stepWindow, thinCurve, windowInfo, type SimBlock, type SimBlockData, type SrcWave } from '@/engine/control/blocksim';
import type { Approx, FType } from '@/engine/control/filters';
import { bode, cTex, margins, roots, stepResponse, tfTex, type TF } from '@/engine/control/poly';
import { t } from '@/i18n';
import { attempt } from '@/lib/guard';
import { sharedValue, useSharedState } from '@/lib/sharedState';
import { thinned, type MyPenResult } from '@/lib/toMyPen';
import { cn } from '@/lib/utils';
import { PRESETS, SIM_DND, SIM_EXAMPLES, useControlSim, type SNode } from '@/store/controlSimStore';

function Palette() {
  const load = useControlSim((s) => s.load);
  const clear = useControlSim((s) => s.clear);
  const snapshot = useControlSim((s) => s.snapshot);
  const simFormula = useGlyphMode((s) => s.simFormula);
  const setSimFormula = useGlyphMode((s) => s.setSimFormula);
  const loadSheet = useControlSim((s) => s.loadSheet);
  const onDragStart = (e: DragEvent, id: string) => {
    e.dataTransfer.setData(SIM_DND, id);
    e.dataTransfer.effectAllowed = 'move';
  };
  return (
    <aside className="glass flex w-56 shrink-0 flex-col overflow-y-auto">
      <div className="border-b border-white/[0.05] px-3 py-2.5">
        <p className="tag text-plant-400">{t('Blocks')}</p>
        <p className="mt-0.5 text-[10px] text-plant-500">{t('Drag in, then wire output → input')}</p>
        <div className="mt-2 space-y-1.5">
          <GlyphModeSwitch className="w-full" />
          <label className="flex items-center gap-1.5 text-[10px] text-plant-400">
            <input type="checkbox" checked={simFormula} onChange={(e) => setSimFormula(e.target.checked)} />
            {t('Show the formula instead of the symbol in the blocks')}
          </label>
        </div>
      </div>
      <div className="space-y-2 p-2">
        {PRESETS.map((g) => (
          <div key={g.title}>
            <p className="tag px-2 pb-1 pt-1 text-plant-500">{t(g.title)}</p>
            <ul className="space-y-0.5">
              {g.items.map((p) => (
                <li
                  key={p.id}
                  draggable
                  onDragStart={(e) => onDragStart(e, p.id)}
                  className="flex cursor-grab items-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-xs text-plant-200 transition-colors hover:border-white/[0.06] hover:bg-white/[0.03] hover:text-signal-vapor active:cursor-grabbing"
                >
                  {p.data.kind === 'tf' && p.data.spec ? (
                    <BlockGlyph spec={p.data.spec} width={26} height={18} />
                  ) : p.data.kind === 'sat' ? (
                    <BlockGlyph sat width={26} height={18} />
                  ) : p.data.kind === 'source' ? (
                    <SignalGlyph wave={p.data.wave} t0={p.data.t0} width={26} height={18} />
                  ) : p.data.kind === 'sum' ? (
                    <SignalGlyph signs={p.data.signs} width={26} height={18} />
                  ) : p.data.kind === 'filter' ? (
                    <SignalGlyph filter={p.data.ftype} width={26} height={18} />
                  ) : p.data.kind === 'scope' ? (
                    <SignalGlyph scope width={26} height={18} />
                  ) : p.data.kind === 'gain' ? (
                    <SignalGlyph gain width={26} height={18} />
                  ) : (
                    <span className="w-[26px] shrink-0" />
                  )}
                  {t(p.label)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-auto border-t border-white/[0.05] p-3">
        <SheetManager app="control-sim" current={snapshot} apply={loadSheet} />
        <div className="mt-3">
          <SharedExamples app="control-sim" apply={loadSheet} />
        </div>
      </div>
      <div className="space-y-1 border-t border-white/[0.05] p-3">
        <p className="tag mb-1 text-plant-400">{t('Examples')}</p>
        {Object.entries(SIM_EXAMPLES).map(([id, ex]) => (
          <button
            key={id}
            type="button"
            onClick={() => load(id)}
            className="block w-full rounded border border-white/[0.08] px-2 py-1 text-left text-[11px] text-plant-200 hover:border-signal-vapor/40 hover:text-signal-vapor"
          >
            {t(ex.label)}
          </button>
        ))}
        <button
          type="button"
          onClick={clear}
          className="block w-full rounded border border-white/[0.08] px-2 py-1 text-left text-[11px] text-plant-300 hover:border-signal-alarm/40 hover:text-signal-alarm"
        >
          {t('Empty sheet')}
        </button>
      </div>
    </aside>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid grid-cols-[minmax(0,1fr)_120px] items-center gap-2 text-[11px] text-plant-300">
      <span>{label}</span>
      {children}
    </label>
  );
}

const WAVES: { id: SrcWave; label: string }[] = [
  { id: 'step', label: 'Step' },
  { id: 'ramp', label: 'Ramp' },
  { id: 'sine', label: 'Sine' },
  { id: 'square', label: 'Square wave' },
  { id: 'pulse', label: 'Pulse' },
  { id: 'const', label: 'Constant' },
  { id: 'noise', label: 'Noise' },
];

function BlockPanel({ n }: { n: SNode }) {
  const update = useControlSim((s) => s.update);
  const remove = useControlSim((s) => s.remove);
  const d = n.data;
  const set = (p: Partial<SimBlockData>) => update(n.id, p);
  return (
    <div className="space-y-3 px-4 py-3">
      <input aria-label={t('Name')} className={cn(fieldCls, 'font-sans')} value={d.name} onChange={(e) => set({ name: e.target.value })} />
      <div className="flex gap-2">
        {d.kind !== 'scope' && d.kind !== 'source' && (
          <button
            type="button"
            onClick={() => set({ flip: !d.flip })}
            className="flex items-center gap-1 rounded border border-white/[0.08] px-2 py-1 text-[11px] text-plant-300 hover:text-signal-vapor"
          >
            <FlipHorizontal2 className="h-3 w-3" /> {t('Mirror')}
          </button>
        )}
        <button type="button" onClick={() => remove(n.id)} className="flex items-center gap-1 rounded border border-white/[0.08] px-2 py-1 text-[11px] text-plant-300 hover:text-signal-alarm">
          <Trash2 className="h-3 w-3" /> {t('Delete')}
        </button>
      </div>
      {d.kind === 'source' && (
        <div className="space-y-1.5">
          <Row label={t('Signal')}>
            <select className={fieldCls} value={d.wave ?? 'step'} onChange={(e) => set({ wave: e.target.value as SrcWave })}>
              {WAVES.map((w) => (
                <option key={w.id} value={w.id}>
                  {t(w.label)}
                </option>
              ))}
            </select>
          </Row>
          <Row label={d.wave === 'ramp' ? t('Slope') : t('Amplitude')}>
            <Num ariaLabel="amp" value={d.amp ?? 1} onChange={(v) => set({ amp: v })} />
          </Row>
          {d.wave !== 'const' && (
            <Row label={t('Start time t₀ [s]')}>
              <Num ariaLabel="t0" value={d.t0 ?? 0} onChange={(v) => set({ t0: v })} />
            </Row>
          )}
          {(d.wave === 'sine' || d.wave === 'square') && (
            <Row label={t('Frequency f [Hz]')}>
              <Num ariaLabel="f" value={d.f ?? 1} onChange={(v) => set({ f: v })} />
            </Row>
          )}
          {d.wave === 'pulse' && (
            <Row label={t('Pulse width [s]')}>
              <Num ariaLabel="width" value={d.width ?? 1} onChange={(v) => set({ width: v })} />
            </Row>
          )}
        </div>
      )}
      {d.kind === 'sum' && (
        <Row label={t('Signs of the inputs')}>
          <input
            aria-label={t('Signs of the inputs')}
            className={fieldCls}
            value={d.signs ?? '+-'}
            onChange={(e) => {
              const v = e.target.value.replace(/[^+-]/g, '').slice(0, 4);
              if (v.length) set({ signs: v });
            }}
          />
        </Row>
      )}
      {d.kind === 'sum' && <p className="text-[10px] text-plant-500">{t('1st input left, 2nd bottom, 3rd top, 4th lower left. Example: "+-" = w − y.')}</p>}
      {d.kind === 'gain' && (
        <Row label="K">
          <Num ariaLabel="K" value={d.K ?? 1} onChange={(v) => set({ K: v })} />
        </Row>
      )}
      {d.kind === 'sat' && (
        <div className="space-y-1.5">
          <Row label={t('Lower limit')}>
            <Num ariaLabel="lo" value={d.lo ?? -1} onChange={(v) => set({ lo: v })} />
          </Row>
          <Row label={t('Upper limit')}>
            <Num ariaLabel="hi" value={d.hi ?? 1} onChange={(v) => set({ hi: v })} />
          </Row>
        </div>
      )}
      {d.kind === 'scope' && (
        <Row label={t('Number of inputs')}>
          <Num ariaLabel="inputs" value={d.inputs ?? 1} onChange={(v) => set({ inputs: Math.min(4, Math.max(1, Math.round(v))) })} />
        </Row>
      )}
      {d.kind === 'filter' && (
        <div className="space-y-1.5">
          <Row label={t('Approximation')}>
            <select className={fieldCls} value={d.approx ?? 'butterworth'} onChange={(e) => set({ approx: e.target.value as Approx })}>
              <option value="butterworth">Butterworth</option>
              <option value="chebyshev">{t('Chebyshev I')}</option>
              <option value="bessel">Bessel</option>
            </select>
          </Row>
          <Row label={t('Type')}>
            <select className={fieldCls} value={d.ftype ?? 'lowpass'} onChange={(e) => set({ ftype: e.target.value as FType })}>
              <option value="lowpass">{t('Low-pass')}</option>
              <option value="highpass">{t('High-pass')}</option>
              <option value="bandpass">{t('Band-pass')}</option>
              <option value="bandstop">{t('Band-stop (notch)')}</option>
            </select>
          </Row>
          <Row label={t('Order n')}>
            <Num ariaLabel="order" value={d.order ?? 2} onChange={(v) => set({ order: Math.max(1, Math.min(d.approx === 'bessel' ? 6 : 10, Math.round(v))) })} />
          </Row>
          <Row label={d.ftype === 'bandpass' || d.ftype === 'bandstop' ? t('Centre frequency f₀ [Hz]') : t('Cut-off frequency f_c [Hz]')}>
            <Num ariaLabel="fc" value={d.fc ?? 1} onChange={(v) => set({ fc: Math.max(1e-6, v) })} />
          </Row>
          {(d.ftype === 'bandpass' || d.ftype === 'bandstop') && (
            <Row label={t('Bandwidth B [Hz]')}>
              <Num ariaLabel="bw" value={d.bw ?? 0.5} onChange={(v) => set({ bw: Math.max(1e-6, v) })} />
            </Row>
          )}
          {d.approx === 'chebyshev' && (
            <Row label={t('Pass-band ripple [dB]')}>
              <Num ariaLabel="ripple" value={d.ripple ?? 1} onChange={(v) => set({ ripple: Math.max(0.01, v) })} />
            </Row>
          )}
          <div className="text-[11px] text-plant-200">
            <Tex block math={`F(s) = ${tfTex(filterTF(d))}`} />
          </div>
          <p className="text-[10px] text-plant-500">{t('Choose the simulation step well below 1/f_c (Δt < 1/(20 f_c)).')}</p>
        </div>
      )}
      {d.kind === 'tf' && <SpecEditor key={n.id + (d.spec?.kind ?? '')} spec={d.spec ?? { kind: 'PT1', K: 1, T: 1 }} kinds={ALL} onChange={(spec) => set({ spec })} />}
    </div>
  );
}

function Inspector() {
  const node = useControlSim((s) => s.nodes.find((n) => n.selected));
  return (
    <aside className="glass flex w-72 shrink-0 flex-col overflow-y-auto">
      <div className="border-b border-white/[0.05] px-4 py-3">
        <p className="tag text-plant-400">{t('Inspector')}</p>
        <p className="mt-0.5 text-xs text-plant-200">{node ? node.data.name : t('Select a block')}</p>
      </div>
      {node ? (
        <BlockPanel key={node.id} n={node} />
      ) : (
        <p className="px-4 py-4 text-[11px] leading-relaxed text-plant-400">{t('Drag blocks onto the sheet, wire output to input, add a scope.')}</p>
      )}
    </aside>
  );
}

const COLORS = ['rgb(var(--sig-liquid))', 'rgb(var(--plant-400))', 'rgb(var(--sig-vapor))', 'rgb(var(--sig-heat))'];

/** Curves kept for comparison ("remember curve"), per scope; not saved with the sheet. */
interface Pinned {
  label: string;
  t: number[];
  traces: { name: string; data: number[] }[];
}
const usePinned = create<{ pins: Record<string, Pinned[]>; add: (id: string, p: Pinned) => void; clear: (id: string) => void }>()((set, get) => ({
  pins: {},
  add: (id, p) => set({ pins: { ...get().pins, [id]: [...(get().pins[id] ?? []), p].slice(-3) } }),
  clear: (id) => set({ pins: { ...get().pins, [id]: [] } }),
}));

function ScopeTab() {
  const { r, blocks, wires } = useSimulation();
  const pins = usePinned((s) => s.pins);
  const addPin = usePinned((s) => s.add);
  const clearPins = usePinned((s) => s.clear);
  if (!r.ok) return null;
  if (!r.scopes.length) return <Notice tone="info">{t('Place a scope and wire the signals you want to see into it.')}</Notice>;
  /** short description of the current parameters, used as the label of a remembered curve */
  const describe = () =>
    blocks
      .filter((b) => b.data.kind === 'tf' || b.data.kind === 'gain')
      .map((b) =>
        b.data.kind === 'gain'
          ? `${b.data.name}: K=${nf(b.data.K ?? 1, 3)}`
          : `${b.data.name}: ${Object.entries(b.data.spec ?? {})
              .filter(([k, v]) => k !== 'kind' && typeof v === 'number')
              .map(([k, v]) => `${k}=${nf(v as number, 3)}`)
              .join(' ')}`,
      )
      .join('; ');
  return (
    <div data-report-flow className={cn('grid gap-3', r.scopes.length > 1 && 'xl:grid-cols-2')}>
      {r.scopes.map((sc) => {
        const main = sc.traces[0];
        const fin = main?.data.at(-1) ?? 0;
        const win = main ? stepWindow(blocks, wires, main.from) : null;
        const info = main && win ? windowInfo(r.t, main.data, win) : null;
        const old = pins[sc.id] ?? [];
        return (
          <div key={sc.id} className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-semibold text-plant-200">{sc.name}</p>
              {sc.traces.length > 0 && (
                <button
                  type="button"
                  onClick={() => addPin(sc.id, { label: describe() || `#${old.length + 1}`, t: r.t, traces: sc.traces.slice(0, 1).map((tr) => ({ name: tr.name, data: tr.data })) })}
                  className="flex items-center gap-1 rounded border border-white/[0.08] px-1.5 py-0.5 text-[10px] text-plant-300 hover:text-signal-vapor"
                >
                  <Pin className="h-3 w-3" /> {t('Remember curve for comparison')}
                </button>
              )}
              {old.length > 0 && (
                <button type="button" onClick={() => clearPins(sc.id)} className="text-[10px] text-plant-500 hover:text-signal-alarm">
                  {t('Clear comparison')}
                </button>
              )}
            </div>
            {sc.traces.length ? (
              <>
                <LineChartBox
                  series={[
                    ...old.map((pc, j) => ({
                      name: `${pc.traces[0]!.name} (${t('remembered')} ${j + 1})`,
                      data: thinCurve(pc.t, pc.traces[0]!.data),
                      color: PIN_COLORS[j % 3],
                      dashed: true,
                    })),
                    ...sc.traces.map((tr, k) => ({
                      name: tr.name,
                      data: thinCurve(r.t, tr.data),
                      color: COLORS[k % 4],
                      dashed: k === 1,
                    })),
                  ]}
                  xLabel="t [s]"
                  yLabel=""
                  height={220}
                  digits={2}
                />
                {main && (
                  <p className="font-mono text-[10px] text-plant-400">
                    {main.name}: {t('end value')} {nf(fin, 4)}, max {nf(Math.max(...main.data), 4)}
                    {info && info.overshoot > 0.05 ? `, ${t('Overshoot')} ${nf(info.overshoot, 1)} %` : ''}
                    {info?.rise ? `, ${t('Rise time')} ${nf(info.rise, 3)} s` : ''}
                    {info ? `, ${t('Settling time')} (2 %) ${nf(info.settling, 3)} s` : ''}
                    {info && win && (win.t0 > 0 || win.t1 < r.t.at(-1)!) ? ` (${t('counted from the step at t = {t0} s', { t0: nf(win.t0, 3) })}${win.t1 < r.t.at(-1)! ? `, ${t('before the next step at t = {t1} s', { t1: nf(win.t1, 3) })}` : ''})` : ''}
                  </p>
                )}
                {old.map((pc, j) => (
                  <p key={j} className="font-mono text-[9px] text-plant-500">
                    {t('remembered')} {j + 1}: {pc.label}
                  </p>
                ))}
              </>
            ) : (
              <p className="text-[10px] text-plant-500">{t('No signal connected.')}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

const PIN_COLORS = ['rgb(var(--plant-400))', 'rgb(var(--sig-heat))', 'rgb(var(--sig-alarm))'];

const CURVE_COLORS = ['rgb(var(--sig-liquid))', 'rgb(var(--sig-vapor))', 'rgb(var(--sig-heat))', 'rgb(var(--sig-alarm))', 'rgb(var(--plant-300))'];

type Sim = ReturnType<typeof useSimulation>;

const pickedCurves = (options: ReturnType<typeof bodeOptions>, picked: string[] | null) =>
  (picked ?? [options.find((o) => o.open)?.id ?? options[0]?.id, options.find((o) => o.id === 'T')?.id].filter((x): x is string => !!x)).filter((id) => options.some((o) => o.id === id));

/** Every transfer function with a Bode diagram: open loops, the selected one, and single blocks. */
function bodeOptions(blocks: Sim['blocks'], wires: Sim['wires'], src?: SimBlock, out?: SimBlock) {
  const o: { id: string; label: string; open: boolean; tf: TF | null }[] = [];
  for (const b of blocks) {
    if (b.data.kind !== 'sum') continue;
    const L = attempt(
      () => openLoopTF(blocks, wires, b.id),
      (msg) => ({ ok: false, error: msg, T: null, eqs: [], linearised: [] }),
    );
    if (L.ok && L.T) o.push({ id: `L:${b.id}`, label: t('Open loop L (cut at {name})', { name: b.data.name }), open: true, tf: L.T });
  }
  if (src && out) {
    const T = attempt(
      () => linearTF(blocks, wires, src.id, out.id),
      (msg) => ({ ok: false, error: msg, T: null, eqs: [], linearised: [] }),
    );
    if (T.ok && T.T) o.push({ id: 'T', label: `${t('Transfer function')} ${src.data.name} → ${out.data.name}`, open: false, tf: T.T });
  }
  for (const b of blocks) if (isDyn(b.data) || b.data.kind === 'gain') o.push({ id: `G:${b.id}`, label: `${t('Block')} ${b.data.name}`, open: false, tf: blockG(b.data) });
  return o;
}

/** Bode curves of the picked transfer functions, over a range that shows all their corners. */
function bodeData(options: ReturnType<typeof bodeOptions>, sel: string[]) {
  const curves = options.filter((o) => sel.includes(o.id) && o.tf);
  const corners = curves
    .flatMap((c) => [...roots(c.tf!.den), ...roots(c.tf!.num)])
    .map((p) => Math.hypot(p.re, p.im))
    .filter((v) => v > 1e-9);
  const wMin = Math.max(1e-4, Math.min(1, ...corners) / 100);
  const wMax = Math.min(1e6, Math.max(1, ...corners) * 100);
  return curves.map((c) => ({ c, bd: bode(c.tf!, wMin, wMax, 400), mg: c.open ? margins(c.tf!, wMin, wMax) : null }));
}

/** Bode (and Nyquist) of the open loop at a summing point, the selected transfer function, or single blocks. */
function BodeTab() {
  const { blocks, wires } = useSimulation();
  const settings = useControlSim((s) => s.settings);
  const { src, out } = pickSrcOut(blocks, wires, settings);
  const options = useMemo(() => bodeOptions(blocks, wires, src, out), [blocks, wires, src, out]);
  const [picked, setPicked] = useSharedState<string[] | null>('sim-bode-picked', null);
  const sel = pickedCurves(options, picked);
  const [hz, setHz] = useSharedState('sim-bode-hz', false);
  const data = bodeData(options, sel);
  const curves = data.map((d) => d.c);
  const k = hz ? 1 / (2 * Math.PI) : 1;
  const xl = hz ? 'f [Hz]' : 'ω [1/s]';
  const n = (v: number | null | undefined, d = 3) => (v === null || v === undefined || !Number.isFinite(v) ? '–' : nf(v, d));
  const loop = data.find((d) => d.mg);
  return (
    <div data-report-flow className="space-y-3">
      <div data-no-report className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-plant-300">
        {options.map((o) => (
          <label key={o.id} className="flex items-center gap-1">
            <input type="checkbox" checked={sel.includes(o.id)} onChange={(e) => setPicked(e.target.checked ? [...sel, o.id] : sel.filter((x) => x !== o.id))} />
            {o.label}
          </label>
        ))}
        <label className="ml-auto flex items-center gap-1">
          <input type="checkbox" checked={hz} onChange={(e) => setHz(e.target.checked)} />
          {t('Frequency in Hz')}
        </label>
      </div>
      {!options.some((o) => o.open) && <Notice tone="info">{t('Close a loop through a summing point with a − input to see the open loop L(s) with phase and gain margin.')}</Notice>}
      {loop?.mg && (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Kpi label={t('Phase margin')} value={n(loop.mg.pm, 1)} unit="°" sub={loop.mg.wc ? `${hz ? 'f_c' : 'ω_c'} = ${n(loop.mg.wc * k)}` : ''} />
          <Kpi label={t('Gain margin')} value={n(loop.mg.gm, 1)} unit="dB" sub={loop.mg.w180 ? `${hz ? 'f₁₈₀' : 'ω₁₈₀'} = ${n(loop.mg.w180 * k)}` : ''} />
          <Kpi label={t('Gain crossover ω_c')} value={n(loop.mg.wc)} unit="1/s" />
          <Kpi
            label={t('Stability (Nyquist)')}
            value={loop.mg.pm !== null ? (loop.mg.pm > 0 && (loop.mg.gm === null || loop.mg.gm > 0) ? t('stable') : t('unstable')) : '–'}
            small
            sub={t('for a stable open loop')}
          />
        </div>
      )}
      {curves.length > 0 && (
        <div data-report-flow className="grid gap-3 xl:grid-cols-2">
          <div data-report-flow className="space-y-2">
            <LineChartBox
              series={data.map((d, i) => ({ name: d.c.label, data: d.bd.map((p) => ({ x: p.w * k, y: Math.max(p.db, -200) })), color: CURVE_COLORS[i % 5] }))}
              xLabel={xl}
              yLabel="|G| [dB]"
              logX
              height={190}
              refX={loop?.mg?.wc ? [{ x: loop.mg.wc * k, label: hz ? 'f_c' : 'ω_c' }] : undefined}
              digits={0}
            />
            <LineChartBox
              series={data.map((d, i) => ({ name: d.c.label, data: d.bd.map((p) => ({ x: p.w * k, y: p.deg })), color: CURVE_COLORS[i % 5] }))}
              xLabel={xl}
              yLabel="φ [°]"
              logX
              height={190}
              refX={loop?.mg?.w180 ? [{ x: loop.mg.w180 * k, label: '−180°' }] : undefined}
              digits={0}
            />
          </div>
          <div data-report-flow className="space-y-2">
            {loop && (
              <LineChartBox
                series={[
                  { name: `${t('Nyquist')}: ${loop.c.label}`, data: loop.bd.filter((p) => Math.hypot(p.re, p.im) < 20).map((p) => ({ x: p.re, y: p.im })) },
                  {
                    name: t('critical point −1'),
                    data: [
                      { x: -1, y: -0.08 },
                      { x: -1, y: 0.08 },
                    ],
                    color: 'rgb(var(--sig-alarm))',
                  },
                ]}
                xLabel="Re"
                yLabel="Im"
                height={250}
                digits={2}
              />
            )}
            <div data-no-report className="space-y-0.5 text-[12px] text-plant-100">
              {curves.map((c) => (
                <Tex key={c.id} block math={`${c.open ? 'L(s)' : 'G(s)'} = ${tfTex(c.tf!)}`} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Default source and output for the transfer-function views. */
function pickSrcOut(blocks: ReturnType<typeof useSimulation>['blocks'], wires: ReturnType<typeof useSimulation>['wires'], settings: { src?: string; out?: string }) {
  const sources = blocks.filter((b) => b.data.kind === 'source');
  const outs = blocks.filter((b) => hasOutput(b.data) && b.data.kind !== 'source');
  const src = sources.find((b) => b.id === settings.src) ?? sources[0];
  const out =
    outs.find((b) => b.id === settings.out) ??
    outs.find((b) => b.data.kind === 'tf' && !b.data.flip && wires.some((w) => w.source === b.id && blocks.find((x) => x.id === w.target)?.data.kind === 'sum')) ??
    outs.at(-1);
  return { sources, outs, src, out };
}

/** charts = false: only the equations and key figures (PDF report) */
function TFTab({ charts = true }: { charts?: boolean }) {
  const { blocks, wires } = useSimulation();
  const settings = useControlSim((s) => s.settings);
  const setSettings = useControlSim((s) => s.setSettings);
  const { sources, outs, src, out } = pickSrcOut(blocks, wires, settings);
  const lin = useMemo(
    () =>
      src && out
        ? attempt(
            () => linearTF(blocks, wires, src.id, out.id),
            (msg) => ({ ok: false, error: msg, T: null, eqs: [], linearised: [] }),
          )
        : null,
    [blocks, wires, src, out],
  );
  const T = lin?.T ?? null;
  const poles = useMemo(() => (T ? roots(T.den) : []), [T]);
  const stable = poles.every((p) => p.re < -1e-9);
  const allW = poles.map((p) => Math.hypot(p.re, p.im)).filter((v) => v > 1e-9);
  const bd = useMemo(() => (T && T.num.some((v) => v !== 0) ? bode(T, Math.max(1e-4, Math.min(1, ...allW) / 100), Math.min(1e5, Math.max(1, ...allW) * 100), 300) : []), [T]); // eslint-disable-line react-hooks/exhaustive-deps
  const sr = useMemo(() => (T ? stepResponse(T, Math.max(settings.tEnd, 1), 800) : null), [T, settings.tEnd]);
  if (!src || !out) return <Notice tone="info">{t('Add a source and at least one block.')}</Notice>;
  const sel = 'rounded border border-white/[0.08] bg-plant-950/70 px-2 py-1 text-[11px] text-plant-100';
  return (
    <div data-report-flow className="space-y-3">
      <div data-no-report className="flex flex-wrap items-center gap-2 text-[11px] text-plant-300">
        {t('from')}
        <select aria-label={t('Input signal')} className={sel} value={src.id} onChange={(e) => setSettings({ src: e.target.value })}>
          {sources.map((b) => (
            <option key={b.id} value={b.id}>
              {b.data.name}
            </option>
          ))}
        </select>
        {t('to')}
        <select aria-label={t('Output signal')} className={sel} value={out.id} onChange={(e) => setSettings({ out: e.target.value })}>
          {outs.map((b) => (
            <option key={b.id} value={b.id}>
              {b.data.name}
            </option>
          ))}
        </select>
        <span className="text-plant-500">{t('(all other sources set to zero)')}</span>
      </div>
      {lin?.linearised.length ? <Notice tone="info">{t('Linearised: {list} (saturation as gain 1, dead time as 3rd-order Padé approximation).', { list: lin.linearised.join(', ') })}</Notice> : null}
      {lin && !lin.ok && <Notice tone="error">{t('The diagram has no unique solution (check the wiring: every loop needs a block with dynamics).')}</Notice>}
      <div className="grid gap-3 xl:grid-cols-2">
        <div className="space-y-2">
          <p className="tag text-plant-500">{t('1. Signal equations (one per block)')}</p>
          <div className="space-y-0.5 text-[12px] text-plant-100">
            {lin?.eqs.map((e, i) => (
              <Tex key={i} block math={e} />
            ))}
          </div>
          <p className="tag pt-1 text-plant-500">{t('2. Solved for the output (other sources = 0)')}</p>
          {T && (
            <div className="text-[13px] text-plant-100">
              <Tex block math={`G_{${src.data.name.replace(/\W/g, '')}\\to ${out.data.name.replace(/\W/g, '')}}(s) = \\frac{Y_{${out.data.name.replace(/\W/g, '')}}(s)}{U(s)} = ${tfTex(T)}`} />
            </div>
          )}
          {!charts &&
            blocks
              .filter((b) => b.data.kind === 'sum')
              .map((b) => {
                const L = attempt(
                  () => openLoopTF(blocks, wires, b.id),
                  (msg) => ({ ok: false, error: msg, T: null, eqs: [], linearised: [] }),
                );
                return L.ok && L.T ? (
                  <div key={b.id} className="text-[13px] text-plant-100">
                    <p className="text-[11px]">{t('Open loop L (cut at {name})', { name: b.data.name })}</p>
                    <Tex block math={`L(s) = ${tfTex(L.T)}`} />
                  </div>
                ) : null;
              })}
          {T && (
            <p className="font-mono text-[10px] text-plant-400">
              {t('poles')}: {poles.length ? poles.map((p) => cTex(p).replace(/\\,/g, ' ')).join(', ') : '–'}
            </p>
          )}
        </div>
        {T && (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <Kpi label={t('Stability')} value={stable ? t('stable') : t('unstable')} small />
              <Kpi label={t('Gain at s = 0')} value={T.den[0] ? nf(T.num[0]! / T.den[0]!, 4) : '∞'} small />
              <Kpi label={t('Order')} value={String(T.den.length - 1)} small />
            </div>
            {charts && sr && sr.t.length > 0 && (
              <LineChartBox series={[{ name: t('step response of G(s)'), data: sr.t.map((tt, i) => ({ x: tt, y: sr.y[i]! })) }]} xLabel="t [s]" yLabel="" height={150} digits={2} />
            )}
            {charts && bd.length > 0 && (
              <>
                <LineChartBox series={[{ name: '|G| [dB]', data: bd.map((p) => ({ x: p.w, y: p.db })) }]} xLabel="ω [1/s]" yLabel="dB" logX height={130} digits={0} />
                <LineChartBox series={[{ name: 'φ [°]', data: bd.map((p) => ({ x: p.w, y: p.deg })), color: 'rgb(var(--sig-vapor))' }]} xLabel="ω [1/s]" yLabel="°" logX height={130} digits={0} />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Warnings() {
  const { r } = useSimulation();
  return r.warnings.map((w, i) => (
    <Notice key={i} tone={/unstable|improper/.test(w.key) ? 'error' : 'warning'}>
      {t(w.key, w.vars)}
    </Notice>
  ));
}

const simReport = (): ReportParts => ({
  equations: (
    <>
      <Warnings />
      <TFTab charts={false} />
    </>
  ),
  diagrams: (
    <>
      <ScopeTab />
      <BodeTab />
    </>
  ),
});

/** what the open tab shows, as curves and figures for the myPen app; null when nothing is simulated */
function simForMyPen(): MyPenResult | null {
  const state = useControlSim.getState();
  const { r, blocks, wires } = simulationOf(state);
  if (!r.ok) return null;
  const { src, out } = pickSrcOut(blocks, wires, state.settings);
  const options = bodeOptions(blocks, wires, src, out);
  const result: MyPenResult = { v: 1, title: t('Block diagram'), charts: [], table: [], notes: [] };
  const inBode = sharedValue<string>('sim-tab', 'scope') === 'bode';
  const data = bodeData(options, inBode ? pickedCurves(options, sharedValue<string[] | null>('sim-bode-picked', null)) : options.filter((o) => o.open).map((o) => o.id));
  if (inBode) {
    if (!data.length) return null;
    const hz = sharedValue('sim-bode-hz', false);
    const x = data[0]!.bd.map((p) => (hz ? p.w / (2 * Math.PI) : p.w));
    result.charts = [
      { x: hz ? 'f [Hz]' : 'ω [1/s]', y: '|G| [dB]', log: true, curves: data.map((d) => thinned(d.c.label, x, d.bd.map((p) => Math.max(p.db, -200)))) },
      { x: hz ? 'f [Hz]' : 'ω [1/s]', y: 'φ [°]', log: true, curves: data.map((d) => thinned(d.c.label, x, d.bd.map((p) => p.deg))) },
    ];
  } else {
    for (const sc of r.scopes) {
      const main = sc.traces[0];
      if (!main) continue;
      result.charts.push({ x: 't [s]', y: '', curves: sc.traces.map((tr) => thinned(tr.name, r.t, tr.data)) });
      const win = stepWindow(blocks, wires, main.from);
      const info = win && windowInfo(r.t, main.data, win);
      result.notes.push(
        [
          `${main.name}: ${t('end value')} ${nf(main.data.at(-1) ?? 0, 4)}`,
          info && info.overshoot > 0.05 ? `${t('Overshoot')} ${nf(info.overshoot, 1)} %` : '',
          info?.rise ? `${t('Rise time')} ${nf(info.rise, 3)} s` : '',
          info ? `${t('Settling time')} (2 %) ${nf(info.settling, 3)} s` : '',
        ]
          .filter(Boolean)
          .join(', '),
      );
    }
    if (!result.charts.length) return null;
  }
  for (const { mg } of data) {
    if (!mg || mg.pm === null) continue;
    result.notes.push([`${t('Phase margin')} ${nf(mg.pm, 1)}°`, mg.gm !== null ? `${t('Gain margin')} ${nf(mg.gm, 1)} dB` : ''].filter(Boolean).join(', '));
  }
  return result;
}

function Results() {
  const [tab, setTab] = useSharedState<'scope' | 'tf' | 'bode'>('sim-tab', 'scope');
  const { r } = useSimulation();
  const settings = useControlSim((s) => s.settings);
  const setSettings = useControlSim((s) => s.setSettings);
  return (
    <section className="glass flex h-[48%] min-h-[260px] shrink-0 flex-col overflow-hidden">
      <div role="tablist" className="flex flex-wrap items-center gap-1 border-b border-white/[0.05] px-2 py-1.5">
        {(
          [
            ['scope', 'Scope'],
            ['tf', 'Transfer function'],
            ['bode', 'Bode diagram'],
          ] as const
        ).map(([id, l]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn('rounded px-2.5 py-1 text-[11px] transition-colors', tab === id ? 'bg-signal-vapor/15 text-signal-vapor' : 'text-plant-300 hover:bg-white/[0.04]')}
          >
            {t(l)}
          </button>
        ))}
        <label className="ml-4 flex items-center gap-1 text-[11px] text-plant-300">
          {t('Simulation time')}
          <Num ariaLabel={t('Simulation time')} className="w-16" value={settings.tEnd} onChange={(v) => setSettings({ tEnd: Math.max(0.01, v) })} />s
        </label>
        <label className="flex items-center gap-1 text-[11px] text-plant-300">
          {t('steps')}
          <Num ariaLabel={t('steps')} className="w-16" value={settings.steps} onChange={(v) => setSettings({ steps: v })} />
        </label>
        <span className="ml-auto pr-2 font-mono text-[10px]">
          {r.ok ? (
            <span className="text-signal-ok">
              {t('simulated')}, Δt = {nf(settings.tEnd / Math.max(100, settings.steps), 3)} s
            </span>
          ) : (
            <span className="text-signal-alarm">{t('not simulated')}</span>
          )}
        </span>
      </div>
      <div data-export="sim-results" className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        <Warnings />
        {tab === 'scope' ? <ScopeTab /> : tab === 'bode' ? <BodeTab /> : <TFTab />}
      </div>
    </section>
  );
}

export default function SimulatorPage() {
  return (
    <ReactFlowProvider>
      <Simulator />
    </ReactFlowProvider>
  );
}

function Simulator() {
  return (
    <div className="flex h-full min-h-0 gap-2">
      <Pane id="ctl-left" side="left" label={t('Blocks')} size={224} min={170} max={480}>
        <Palette />
      </Pane>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
        <SimCanvas report={simReport} forMyPen={simForMyPen} />
        {/* drag the border up or down, or fold the results away */}
        <Pane id="ctl-bottom" side="bottom" label={t('Results')} size={380} min={140} max={900}>
          <Results />
        </Pane>
      </div>
      <Pane id="ctl-right" side="right" label={t('Inspector')} size={288} min={170} max={480}>
        <Inspector />
      </Pane>
    </div>
  );
}
