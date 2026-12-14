/** Flowsheet status in the header (simulation mode only; loaded with the flowsheet). */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { showPane } from '@/lib/pane';
import { COMPONENTS } from '@/engine/components';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';
import { useBalance } from '@/store/balanceStore';
import { useFlowsheet } from '@/store/flowsheetStore';

export default function FlowsheetStatusGate() {
  const mode = useBalance((s) => s.mode);
  return mode === 'sim' ? <FlowsheetStatus /> : null;
}

function FlowsheetStatus() {
  const nodes = useFlowsheet((s) => s.nodes.length);
  const streams = useFlowsheet((s) => s.edges.length);
  const resolved = useFlowsheet((s) => s.edges.filter((e) => e.data?.resolved).length);
  const system = useFlowsheet((s) => s.system);
  return (
    <>
      <span className="hidden gap-3 font-mono text-[10px] text-plant-400 2xl:inline-flex">
        <Stat label="UNITS" value={nodes} />
        <Stat label="STREAMS" value={`${resolved}/${streams}`} />
        <Stat label="SYSTEM" value={`${COMPONENTS[system.A].name} / ${COMPONENTS[system.B].name}`} />
      </span>
      <span className="flex items-center gap-1.5 font-mono text-[10px]">
        <Issues status="error" label="ERR" tone="text-signal-alarm" />
        <Issues status="warning" label="WARN" tone="text-signal-vapor" />
      </span>
    </>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <span>
      <span className="text-plant-500">{label} </span>
      <span className="text-plant-200">{value}</span>
    </span>
  );
}

/**
 * "2 WARN" in the header: one unit with the problem opens straight in the inspector, several units
 * open a small list to pick from.
 */
function Issues({ status, label, tone }: { status: 'error' | 'warning'; label: string; tone: string }) {
  const nodes = useFlowsheet((s) => s.nodes);
  const selectNode = useFlowsheet((s) => s.selectNode);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const hits = nodes.filter((n) => n.data.diag?.status === status);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as globalThis.Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  useEffect(() => {
    if (!hits.length) setOpen(false);
  }, [hits.length]);

  if (!hits.length) return null;
  const pick = (id: string) => {
    selectNode(id);
    showPane('sim-right');
    setOpen(false);
  };
  return (
    <span ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup={hits.length > 1 ? 'menu' : undefined}
        aria-expanded={hits.length > 1 ? open : undefined}
        title={hits.length > 1 ? t('Show the units with this problem') : t('Show the unit with this problem')}
        onClick={() => (hits.length === 1 ? pick(hits[0]!.id) : setOpen((o) => !o))}
        className={cn('rounded px-1 py-0.5 underline-offset-2 hover:bg-white/[0.06] hover:underline', tone)}
      >
        {hits.length} {label}
      </button>
      {open && (
        <div role="menu" className="glass absolute right-0 top-full z-50 mt-2 w-72 !bg-plant-900/95 p-1 text-left shadow-lg">
          {hits.map((n) => (
            <button key={n.id} type="button" role="menuitem" onClick={() => pick(n.id)} className="block w-full rounded px-2.5 py-1.5 text-left font-sans hover:bg-white/[0.05]">
              <span className={cn('block text-[11px]', tone)}>
                {n.data.tag} {t(n.data.label)}
              </span>
              <span className="block truncate text-[10px] text-plant-400">{n.data.diag?.messages[0] ? t(n.data.diag.messages[0]) : ''}</span>
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
