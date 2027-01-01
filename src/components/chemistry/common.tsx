/** Shared pieces of the chemistry pages. */

import { nf } from '@/components/mechanics/common';
import { pretty as written, type Species } from '@/engine/chemistry/formula';
import { cn } from '@/lib/utils';

/**
 * The site sets “O₂” in texts as the symbol O with an index. An invisible joiner keeps elements upright;
 * results for myPen leave it out again (toMyPen.ts).
 */
export const chem = (s: string) => s.replace(/([A-Z])(?=[₀-₉])/g, '$1\u2060');
export const pretty = (s: Species) => chem(written(s));

/** a number with `n` significant digits, small and large ones as a power of ten */
export function sig(v: number, n = 3): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const k = Math.floor(Math.log10(Math.abs(v)));
  if (k < -4 || k > 6) return `${nf(v / 10 ** k, n - 1)}·10${[...String(k)].map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('')}`;
  return nf(Number(v.toPrecision(n)), Math.max(0, n - 1 - k));
}
/** the same for LaTeX */
export function sigTex(v: number, n = 3): string {
  const s = sig(v, n).replace(',', '{,}');
  const m = /^(.*)·10(.+)$/.exec(s);
  return m ? `${m[1]}\\cdot 10^{${[...m[2]!].map((c) => '-0123456789'['⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)]).join('')}}` : s;
}

export function FormulaInput({ value, onChange, label, bad, list }: { value: string; onChange: (v: string) => void; label: string; bad?: boolean; list?: string }) {
  return (
    <input
      aria-label={label}
      aria-invalid={bad || undefined}
      value={value}
      list={list}
      autoCapitalize="off"
      autoCorrect="off"
      autoComplete="off"
      spellCheck={false}
      onChange={(e) => onChange(e.target.value)}
      className={cn('w-full min-w-0 rounded border bg-plant-950/70 px-2 py-1.5 font-mono text-sm text-plant-100 outline-none', bad ? 'border-signal-alarm/60' : 'border-white/[0.08] focus:border-signal-heat/50')}
    />
  );
}

export function DataTable({ head, rows, mark }: { head: string[]; rows: (string | number)[][]; mark?: number[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[12px]">
        <thead>
          <tr className="text-left text-[10px] text-plant-500">
            {head.map((h, i) => (
              <th key={h} className={cn('whitespace-nowrap py-1 pr-3 font-medium', i && 'text-right')}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, k) => (
            <tr key={k} className={cn('border-t border-white/[0.05]', mark?.includes(k) && 'bg-signal-liquid/[0.08]')}>
              {r.map((c, i) => (
                <td key={i} className={cn('whitespace-nowrap py-1 pr-3 font-mono text-plant-100', i && 'text-right')}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
