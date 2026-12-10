import { useMemo, type ReactNode } from 'react';
import type { BlockSpec } from '@/engine/control/loop';
import { blockGlyph, useGlyphMode, type GlyphMode } from '@/lib/glyph';
import { cn } from '@/lib/utils';

const W = 40;
const H = 28;
const X0 = 4;
const X1 = 38;
const Y0 = 25; // v = 0
const Y1 = 4; // v = 1

/**
 * Step-response symbol of a block (DIN 19226 style). Works inside HTML and, with x/y, nested in
 * an SVG. `sat` draws the characteristic of a saturation instead.
 */
export function BlockGlyph({
  spec,
  sat,
  mode: modeProp,
  x,
  y,
  width = W,
  height = H,
  className,
}: {
  spec?: BlockSpec;
  sat?: boolean;
  mode?: GlyphMode;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  className?: string;
}) {
  const stored = useGlyphMode((s) => s.mode);
  const mode = modeProp ?? stored;
  const key = spec ? JSON.stringify(spec) : '';
  const g = useMemo(() => (spec ? blockGlyph(spec, mode) : null), [key, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const svg = (children: ReactNode) => (
    <svg x={x} y={y} width={width} height={height} viewBox={`0 0 ${W} ${H}`} className={cn('shrink-0 overflow-visible', className)} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
  const axis = { stroke: 'rgb(var(--plant-500))', strokeWidth: 0.8, fill: 'none', vectorEffect: 'non-scaling-stroke' as const };
  const curve = { stroke: 'rgb(var(--sig-heat))', strokeWidth: 1.4, fill: 'none', strokeLinejoin: 'round' as const, vectorEffect: 'non-scaling-stroke' as const };
  if (sat)
    return svg(
      <>
        <path d={`M2 ${H / 2}H${W - 2}M${W / 2} 2V${H - 2}`} {...axis} />
        <path d="M4 22H13L27 6H36" {...curve} />
      </>,
    );
  if (!g) return svg(<path d={`M${X0} 2V${Y0 + 1}H${X1}`} {...axis} />);
  const base = Y0 - (Y0 - Y1) * g.base;
  const d = g.pts.map(([px, v], i) => `${i ? 'L' : 'M'}${(X0 + (X1 - X0) * px).toFixed(2)} ${(Y0 - (Y0 - Y1) * v).toFixed(2)}`).join('');
  return svg(
    <>
      <path d={`M${X0} 2V${Y0 + 1}M${X0} ${base.toFixed(2)}H${X1}`} {...axis} />
      <path d={d} {...curve} />
    </>,
  );
}

/** Palette symbol of a source, summing point or gain: the signal it produces, or the block's shape. */
export function SignalGlyph({ wave, t0 = 0, signs, gain, filter, scope, width = W, height = H, className }: { wave?: string; t0?: number; signs?: string; gain?: boolean; filter?: string; scope?: boolean; width?: number; height?: number; className?: string }) {
  const axis = { stroke: 'rgb(var(--plant-500))', strokeWidth: 0.8, fill: 'none', vectorEffect: 'non-scaling-stroke' as const };
  const curve = { stroke: 'rgb(var(--sig-heat))', strokeWidth: 1.4, fill: 'none', strokeLinejoin: 'round' as const, vectorEffect: 'non-scaling-stroke' as const };
  const mid = (Y0 + Y1) / 2;
  const xs = (f: number) => (X0 + (X1 - X0) * f).toFixed(2);
  let body: ReactNode;
  if (signs) {
    body = (
      <>
        <circle cx={W / 2} cy={H / 2} r={10} {...axis} stroke="rgb(var(--plant-300))" />
        <path d={`M${W / 2 - 7} ${H / 2 - 7}L${W / 2 + 7} ${H / 2 + 7}M${W / 2 + 7} ${H / 2 - 7}L${W / 2 - 7} ${H / 2 + 7}`} {...axis} />
        <text x={W / 2 - 9} y={H / 2 + 3} fontSize={8} textAnchor="middle" fill="rgb(var(--sig-heat))">{signs[0]}</text>
        <text x={W / 2} y={H / 2 + 11} fontSize={8} textAnchor="middle" fill="rgb(var(--sig-heat))">{signs[1] === '-' ? '−' : signs[1]}</text>
      </>
    );
  } else if (scope) {
    body = (
      <>
        <rect x={X0} y={3} width={X1 - X0} height={H - 6} rx={2} {...axis} stroke="rgb(var(--plant-300))" />
        <path d={`M${X0 + 3} ${H - 7}C${X0 + 10} ${H - 7} ${X0 + 10} 7 ${X0 + 17} 7H${X1 - 3}`} {...curve} stroke="rgb(var(--sig-liquid))" />
      </>
    );
  } else if (filter) {
    // amplitude response |H(f)|: high = pass band
    const hi = Y1 + 2;
    const lo = Y0 - 1;
    const d =
      filter === 'highpass'
        ? `M${xs(0)} ${lo}C${xs(0.35)} ${lo} ${xs(0.4)} ${hi} ${xs(0.6)} ${hi}H${xs(1)}`
        : filter === 'bandpass'
          ? `M${xs(0)} ${lo}C${xs(0.3)} ${lo} ${xs(0.35)} ${hi} ${xs(0.5)} ${hi}S${xs(0.7)} ${lo} ${xs(1)} ${lo}`
          : filter === 'bandstop'
            ? `M${xs(0)} ${hi}C${xs(0.3)} ${hi} ${xs(0.35)} ${lo} ${xs(0.5)} ${lo}S${xs(0.7)} ${hi} ${xs(1)} ${hi}`
            : `M${xs(0)} ${hi}H${xs(0.4)}C${xs(0.6)} ${hi} ${xs(0.65)} ${lo} ${xs(1)} ${lo}`;
    body = (
      <>
        <path d={`M${X0} 2V${Y0 + 1}H${X1}`} {...axis} />
        <path d={d} {...curve} />
      </>
    );
  } else if (gain) {
    body = (
      <>
        <path d={`M${X0 + 4} 3L${X1 - 4} ${H / 2}L${X0 + 4} ${H - 3}Z`} {...axis} stroke="rgb(var(--plant-300))" />
        <text x={X0 + 13} y={H / 2 + 3} fontSize={9} textAnchor="middle" fill="rgb(var(--sig-heat))">K</text>
      </>
    );
  } else {
    const s = Math.min(0.6, t0 > 0 ? 0.45 : 0.12);
    const d =
      wave === 'ramp'
        ? `M${xs(0)} ${Y0}H${xs(s)}L${xs(1)} ${Y1}`
        : wave === 'sine'
          ? Array.from({ length: 33 }, (_, i) => `${i ? 'L' : 'M'}${xs(i / 32)} ${(mid - ((Y0 - Y1) / 2) * Math.sin((i / 32) * 4 * Math.PI)).toFixed(2)}`).join('')
          : wave === 'square'
            ? `M${xs(0)} ${Y1}H${xs(0.25)}V${Y0}H${xs(0.5)}V${Y1}H${xs(0.75)}V${Y0}H${xs(1)}`
            : wave === 'pulse'
              ? `M${xs(0)} ${Y0}H${xs(0.3)}V${Y1}H${xs(0.55)}V${Y0}H${xs(1)}`
              : wave === 'noise'
                ? Array.from({ length: 17 }, (_, i) => `${i ? 'L' : 'M'}${xs(i / 16)} ${(mid + [0, -6, 3, -2, 7, -5, 1, 6, -7, 2, -3, 5, -6, 4, -1, 6, -4][i]!).toFixed(2)}`).join('')
                : `M${xs(0)} ${Y0}H${xs(s)}V${Y1}H${xs(1)}`;
    body = (
      <>
        <path d={`M${X0} 2V${Y0 + 1}H${X1}`} {...axis} />
        <path d={d} {...curve} />
      </>
    );
  }
  return (
    <svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} className={cn('shrink-0 overflow-visible', className)} aria-hidden="true" focusable="false">
      {body}
    </svg>
  );
}
