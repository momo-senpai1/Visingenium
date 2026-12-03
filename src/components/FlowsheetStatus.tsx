/** Flowsheet status in the header (simulation mode only; loaded with the flowsheet). */

import type { ReactNode } from 'react';
import { COMPONENTS } from '@/engine/components';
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
  const errors = useFlowsheet((s) => s.nodes.filter((n) => n.data.diag?.status === 'error').length);
  const warnings = useFlowsheet((s) => s.nodes.filter((n) => n.data.diag?.status === 'warning').length);
  return (
    <>
      <span className="hidden font-mono text-[10px] text-plant-400 2xl:inline">
        <Stat label="UNITS" value={nodes} /> · <Stat label="STREAMS" value={`${resolved}/${streams}`} /> ·{' '}
        <Stat label="SYSTEM" value={`${COMPONENTS[system.A].name} / ${COMPONENTS[system.B].name}`} />
      </span>
      {(errors > 0 || warnings > 0) && (
        <span className="font-mono text-[10px]">
          {errors > 0 && <span className="text-signal-alarm">{errors} ERR </span>}
          {warnings > 0 && <span className="text-signal-vapor">{warnings} WARN</span>}
        </span>
      )}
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
