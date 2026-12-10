import { useEffect, useMemo, useState } from 'react';
import { Tex } from '@/components/balance/Tex';
import { fieldCls, nf, Num } from '@/components/mechanics/common';
import { BLOCK_INFO, type BlockKind, type BlockSpec } from '@/engine/control/loop';
import { constValue, exprParams, exprTex, exprTF, paramTex, TfExprError } from '@/engine/control/tfexpr';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';
import { BlockGlyph } from './BlockGlyph';
import { ControllerHelp } from './ControllerHelp';
import { sanitizeSpec } from '@/lib/guard';

const PARAM_LABEL: Record<string, string> = { K: 'K', T: 'T [s]', Ti: 'T_i [s]', Td: 'T_d [s]', zeta: 'D (ζ)', n: 'n', alpha: 'α', Tt: 'T_t [s]' };

/**
 * `extras` (control-loop page only): 'ideal' offers the ideal PD/PID without derivative filter,
 * 'all' additionally a dead time on a custom block (b(s)/a(s)·e^{−sT_t}, a pure dead time with b = a = 1).
 */
export function SpecEditor({ spec, onChange: rawChange, kinds, extras }: { spec: BlockSpec; onChange: (s: BlockSpec) => void; kinds: BlockKind[]; extras?: 'ideal' | 'all' }) {
  // keep parameters in the range the solvers handle (e.g. integer order n ≤ 20)
  const onChange = (s: BlockSpec) => rawChange(sanitizeSpec(s));
  const info = BLOCK_INFO[spec.kind];
  const [numText, setNumText] = useState((spec.num ?? [1]).slice().reverse().join(' '));
  const [denText, setDenText] = useState((spec.den ?? [1, 1]).slice().reverse().join(' '));
  const parse = (s: string) =>
    s
      .trim()
      .split(/[\s;]+/)
      .map((x) => Number(x.replace(',', '.')))
      .filter((x) => Number.isFinite(x))
      .reverse();
  // a loaded example replaces num/den from outside: show it (but leave text the user is typing alone)
  const numKey = JSON.stringify(spec.num ?? [1]);
  const denKey = JSON.stringify(spec.den ?? [1, 1]);
  useEffect(() => {
    if (JSON.stringify(parse(numText)) !== numKey) setNumText((spec.num ?? [1]).slice().reverse().join(' '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numKey]);
  useEffect(() => {
    if (JSON.stringify(parse(denText)) !== denKey) setDenText((spec.den ?? [1, 1]).slice().reverse().join(' '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [denKey]);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <div className="rounded border border-white/[0.08] bg-plant-950/70 px-0.5" title={t('Step response of this block')}>
          <BlockGlyph spec={spec} width={40} height={28} />
        </div>
        <select aria-label={t('Block type')} className={fieldCls} value={spec.kind} onChange={(e) => onChange({ ...defaultsFor(e.target.value as BlockKind) })}>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {t(BLOCK_INFO[k].label)}
            </option>
          ))}
        </select>
      </div>
      {spec.kind !== 'expr' && (
        <div className="text-[12px] text-plant-200">
          <Tex math={info.tex} />
        </div>
      )}
      {spec.kind === 'expr' ? (
        <ExprEditor spec={spec} onChange={onChange} />
      ) : spec.kind === 'custom' ? (
        <div className="space-y-1 text-[10px] text-plant-400">
          <label className="block">
            {t('Numerator (highest power first)')}
            <input className={fieldCls} value={numText} onChange={(e) => (setNumText(e.target.value), onChange({ ...spec, num: parse(e.target.value) }))} />
          </label>
          <label className="block">
            {t('Denominator (highest power first)')}
            <input className={fieldCls} value={denText} onChange={(e) => (setDenText(e.target.value), onChange({ ...spec, den: parse(e.target.value) }))} />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1">
          {info.params.map((p) => (
            <label key={p} className="text-[9px] uppercase tracking-wider text-plant-500">
              {PARAM_LABEL[p] ?? p}
              <Num ariaLabel={p} value={(spec[p] as number) ?? 0} onChange={(v) => onChange({ ...spec, [p]: v })} />
            </label>
          ))}
        </div>
      )}
      {extras && (spec.kind === 'PD' || spec.kind === 'PID') && (
        <label className="flex items-center gap-1.5 text-[10px] text-plant-400">
          <input type="checkbox" checked={!!(spec as BlockSpec & { ideal?: boolean }).ideal} onChange={(e) => onChange({ ...spec, ideal: e.target.checked } as BlockSpec)} />
          {t('ideal (no derivative filter), as in textbooks')}
        </label>
      )}
      {extras === 'all' && spec.kind === 'custom' && (
        <label className="block text-[9px] uppercase tracking-wider text-plant-500">
          {t('Dead time T_t [s] (e^(−sT_t); numerator = denominator = 1 gives a pure dead time)')}
          <Num ariaLabel="Tt" value={spec.Tt ?? 0} onChange={(v) => onChange({ ...spec, Tt: Math.max(0, v) })} />
        </label>
      )}
      <ControllerHelp kind={spec.kind} />
    </div>
  );
}

/** Number field that also takes a constant formula: 2/3, 0,25, 1/(2*pi), 2e-3 */
function ConstInput({ value, onChange, ariaLabel }: { value: number; onChange: (v: number) => void; ariaLabel: string }) {
  const [text, setText] = useState(nf(value, 6));
  useEffect(() => {
    setText((cur) => (constValue(cur) === value ? cur : nf(value, 6)));
  }, [value]);
  const bad = constValue(text) === null;
  return (
    <input
      aria-label={ariaLabel}
      aria-invalid={bad}
      className={cn(fieldCls, bad && 'border-signal-alarm/60')}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        const v = constValue(e.target.value);
        if (v !== null) onChange(v);
      }}
    />
  );
}

/** A transfer function typed as a formula in s or jω, its LaTeX, and one field per parameter. */
function ExprEditor({ spec, onChange }: { spec: BlockSpec; onChange: (s: BlockSpec) => void }) {
  const [text, setText] = useState(spec.expr ?? '');
  // a loaded example replaces the formula from outside
  useEffect(() => {
    setText((cur) => (cur === spec.expr ? cur : (spec.expr ?? '')));
  }, [spec.expr]);
  const vars = useMemo(() => spec.vars ?? {}, [spec.vars]);
  const view = useMemo(() => {
    try {
      const { tex, usesJw } = exprTex(text);
      const params = exprParams(text);
      exprTF(text, vars);
      return { tex, usesJw, params, error: null as string | null };
    } catch (e) {
      if (e instanceof TfExprError) {
        let params: string[] = [];
        try {
          params = exprParams(text);
        } catch {
          /* the formula does not parse */
        }
        return { tex: null, usesJw: false, params, error: t(e.key, e.vars) };
      }
      throw e;
    }
  }, [text, vars]);
  const setExpr = (expr: string) => {
    setText(expr);
    let params: string[] = [];
    try {
      params = exprParams(expr);
    } catch {
      /* keep the values until the formula parses again */
    }
    const nv = { ...vars };
    for (const p of params) if (nv[p] === undefined) nv[p] = 1;
    onChange({ ...spec, expr, vars: nv });
  };
  return (
    <div className="space-y-1.5">
      <label className="block text-[10px] text-plant-400">
        {t('Transfer function (in s or jω)')}
        <textarea
          rows={2}
          spellCheck={false}
          className={cn(fieldCls, 'resize-y', view.error && 'border-signal-alarm/60')}
          value={text}
          placeholder="K_S*w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2)"
          onChange={(e) => setExpr(e.target.value)}
        />
      </label>
      {view.tex ? (
        <div className="overflow-x-auto rounded border border-white/[0.06] bg-plant-950/40 px-2 py-1 text-[13px] text-plant-100">
          <Tex math={`G(${view.usesJw ? 'j\\omega' : 's'}) = ${view.tex}`} />
        </div>
      ) : (
        <p role="alert" className="text-[10px] text-signal-alarm">
          {view.error}
        </p>
      )}
      {view.params.length > 0 && (
        <div className="grid grid-cols-3 gap-1">
          {view.params.map((p) => (
            <label key={p} className="text-[11px] text-plant-300">
              <Tex math={paramTex(p)} />
              <ConstInput ariaLabel={p} value={vars[p] ?? 1} onChange={(v) => onChange({ ...spec, vars: { ...vars, [p]: v } })} />
            </label>
          ))}
        </div>
      )}
      <details className="text-[10px] leading-relaxed text-plant-500">
        <summary className="cursor-pointer text-plant-400">{t('How to write formulas')}</summary>
        <p>{t('Variable: s or jω (type jw, jω or j*w). Every other name is a parameter and gets its own field: K_S, T_A, w0 or w_0 (= ω₀), D, zeta (ζ), T_{v1}.')}</p>
        <p>
          {t('Operators: + − * / ^ and brackets; 2Ds or T s multiply without *, and 1/Ts means 1/(T·s). Decimal comma or point. Dead time: e^(-T_t*s). Parameter values may be fractions such as 2/3.')}
        </p>
        <p className="font-mono text-plant-400">K_R*(1 + T_v*jw) · 4/(s(1+2s)) · (1 - T_A jw)/(1 + T_A jw)</p>
      </details>
    </div>
  );
}

export const ALL: BlockKind[] = ['P', 'I', 'PI', 'PD', 'PID', 'lead', 'PT1', 'PT2', 'PTn', 'IT1', 'PTt', 'D', 'custom', 'expr'];
export function defaultsFor(kind: BlockKind): BlockSpec {
  const d: Record<BlockKind, BlockSpec> = {
    P: { kind, K: 1 },
    I: { kind, K: 1 },
    PI: { kind, K: 1, Ti: 1 },
    PD: { kind, K: 1, Td: 0.2 },
    PID: { kind, K: 1, Ti: 1, Td: 0.2 },
    lead: { kind, K: 1, T: 1, alpha: 0.1 },
    PT1: { kind, K: 1, T: 1 },
    PT2: { kind, K: 1, T: 1, zeta: 0.5 },
    PTn: { kind, K: 1, T: 1, n: 3 },
    IT1: { kind, K: 1, T: 1 },
    PTt: { kind, K: 1, T: 1, Tt: 0.5 },
    D: { kind, K: 1, T: 0.1 },
    custom: { kind, num: [1], den: [1, 1] },
    expr: { kind, expr: 'K/(T*s + 1)', vars: { K: 1, T: 1 } },
  };
  return d[kind];
}
