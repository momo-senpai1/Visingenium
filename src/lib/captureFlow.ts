/** The whole React Flow diagram (not just the visible part) as a PNG data URL, at 2× resolution. */

import { getViewportForBounds, type Node } from '@xyflow/react';
import { captureOptions } from './captureStyles';

export interface Shot {
  url: string;
  width: number;
  height: number;
}

export const pageBackground = () => `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--plant-950').trim().replace(/\s+/g, ',')})`;

/** what is really drawn, in sheet coordinates: labels stick out of their nodes, wires run around them */
function drawnBounds(viewport: HTMLElement) {
  const zoom = new DOMMatrix(getComputedStyle(viewport).transform).a || 1;
  const o = viewport.getBoundingClientRect();
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  viewport.querySelectorAll('.react-flow__node, .react-flow__node *, .react-flow__edge-path, .react-flow__edgelabel-renderer *').forEach((e) => {
    if (e.closest('.katex-mathml')) return;
    const r = e.getBoundingClientRect();
    if (!r.width && !r.height) return;
    box.x0 = Math.min(box.x0, r.left);
    box.y0 = Math.min(box.y0, r.top);
    box.x1 = Math.max(box.x1, r.right);
    box.y1 = Math.max(box.y1, r.bottom);
  });
  return { x: (box.x0 - o.left) / zoom, y: (box.y0 - o.top) / zoom, width: (box.x1 - box.x0) / zoom, height: (box.y1 - box.y0) / zoom };
}

export async function captureFlow(nodes: Node[]): Promise<Shot | null> {
  const { toPng } = await import('html-to-image');
  if (!nodes.length) return null;
  const el = document.querySelector<HTMLElement>('.react-flow__viewport');
  if (!el) return null;
  const b = drawnBounds(el);
  const pad = 40;
  const width = Math.min(4000, Math.max(400, Math.ceil(b.width + 2 * pad)));
  const height = Math.min(3000, Math.max(250, Math.ceil(b.height + 2 * pad)));
  const vp = getViewportForBounds(b, width, height, 0.2, 2, 0.04);
  const url = await toPng(el, {
    ...(await captureOptions()),
    backgroundColor: pageBackground(),
    width,
    height,
    pixelRatio: 2,
    style: { width: `${width}px`, height: `${height}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` },
  });
  return { url, width, height };
}

export function download(url: string, name: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
}

export const fileName = (s: string) => s.replace(/[^\p{L}\p{N}_\- ]+/gu, '_').trim() || 'sheet';
