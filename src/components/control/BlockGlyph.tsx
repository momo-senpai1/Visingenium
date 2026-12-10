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
