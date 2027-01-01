/** Export a React Flow sheet (and its result panel) as PNG or PDF. */

import { useReactFlow } from '@xyflow/react';
import { FileDown, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReportParts } from '@/components/report/exportReport';
import { t } from '@/i18n';
import { captureFlow, download, fileName, pageBackground } from '@/lib/captureFlow';
import { captureOptions } from '@/lib/captureStyles';
import { IN_MYPEN, myPenLink, useMyPenTicket, type MyPenResult } from '@/lib/toMyPen';
import { cn } from '@/lib/utils';

/**
 * resultsSelector: CSS selector of the element holding the results (captured at its full height).
 * prepare: runs before the capture (e.g. to open a results panel that is closed); resultsAvailable: the results
 * can be produced by prepare even though the panel is not on screen yet.
 * report: equations and diagrams of the PDF report (the sheet itself is its first part).
 * forMyPen: curves and values for the myPen app, offered when the sheet was opened from there; null when nothing is solved.
 */
export function ExportMenu({
  title,
  resultsSelector,
  prepare,
  resultsAvailable = false,
  report,
  forMyPen,
}: {
  title: string;
  resultsSelector: string;
  prepare?: () => Promise<void>;
  resultsAvailable?: boolean;
  report: () => ReportParts;
  forMyPen?: () => MyPenResult | null;
}) {
  const { getNodes } = useReactFlow();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // the results panel may be closed (e.g. no column selected): then only the diagram is offered
  const [hasResults, setHasResults] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const ticket = useMyPenTicket(window.location.pathname);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as globalThis.Node) && setOpen(false);
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [open]);

  const results = async () => {
    const { toPng } = await import('html-to-image');
    const el = document.querySelector<HTMLElement>(resultsSelector);
    if (!el) return null;
    const width = el.scrollWidth;
    const height = el.scrollHeight;
    const url = await toPng(el, {
      ...(await captureOptions()),
      backgroundColor: pageBackground(),
      width,
      height,
      pixelRatio: 2,
      style: { height: `${height}px`, maxHeight: 'none', overflow: 'visible' },
    });
    return { url, width, height };
  };

  const run = async (kind: 'png' | 'png-results' | 'pdf') => {
    setBusy(true);
    setErr(null);
    setOpen(false);
    try {
      if (kind === 'pdf') {
        const { exportReport } = await import('@/components/report/exportReport');
        await exportReport({ title, system: () => captureFlow(getNodes()), ...report() });
      } else if (kind === 'png') {
        const d = await captureFlow(getNodes());
        if (d) download(d.url, `${fileName(title)}.png`);
      } else {
        await prepare?.();
        const r = await results();
        if (r) download(r.url, `${fileName(title)} – ${t('results')}.png`);
      }
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    setErr(null);
    try {
      const result = forMyPen?.();
      if (!ticket || !result) setErr(t('There is no result to send yet.'));
      else window.location.href = await myPenLink(ticket, result);
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    }
  };

  const item = 'flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[11px] text-plant-200 hover:bg-white/[0.05]';
  return (
    <div ref={ref} className="absolute right-3 top-3 z-10 flex flex-col items-end">
      <div className="flex gap-1.5">
        {ticket && forMyPen && (
          <button
            type="button"
            onClick={() => void send()}
            className="flex items-center gap-1.5 rounded border border-signal-vapor/50 bg-plant-900 px-2 py-1 text-[11px] text-signal-vapor shadow hover:bg-signal-vapor/10"
          >
            <img src={`${import.meta.env.BASE_URL}mypen.png`} alt="" className="h-4 w-4 rounded-[4px]" /> {t('Send to myPen')}
          </button>
        )}
        {/* the app has no downloads: there the result goes onto the page */}
        {!IN_MYPEN && <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => {
            setHasResults(resultsAvailable || !!document.querySelector(resultsSelector));
            setOpen((o) => !o);
          }}
          className={cn('flex items-center gap-1.5 rounded border border-white/[0.1] bg-plant-900 px-2 py-1 text-[11px] text-plant-200 shadow hover:text-signal-vapor', busy && 'opacity-70')}
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <FileDown className="h-3 w-3" />} {t('Export')}
        </button>}
      </div>
      {open && (
        <div role="menu" className="glass absolute right-0 top-full mt-1 min-w-[220px] !bg-plant-900 p-1 shadow-lg">
          <button role="menuitem" type="button" className={item} onClick={() => run('png')}>
            <ImageIcon className="h-3 w-3" /> {t('Diagram as PNG')}
          </button>
          {hasResults && (
            <button role="menuitem" type="button" className={item} onClick={() => run('png-results')}>
              <ImageIcon className="h-3 w-3" /> {t('Results as PNG')}
            </button>
          )}
          <button role="menuitem" type="button" className={item} onClick={() => run('pdf')}>
            <FileDown className="h-3 w-3" /> {t('PDF report')}
          </button>
        </div>
      )}
      {err && (
        <p className="mt-1 max-w-[220px] rounded bg-plant-900 p-1 text-[10px] text-signal-alarm">
          {t('Export failed')}: {err}
        </p>
      )}
    </div>
  );
}
