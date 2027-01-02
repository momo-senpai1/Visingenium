/** Flowsheet: process simulation or balance task (loaded on demand). */

import { useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { AnalysisDock } from '@/components/analysis/AnalysisDock';
import { BalanceCanvas } from '@/components/balance/BalanceGraph';
import { BalanceInspector } from '@/components/balance/BalanceInspector';
import { BalancePalette } from '@/components/balance/BalancePalette';
import { balanceReport, BalanceResults } from '@/components/balance/BalanceResults';
import { FlowCanvas } from '@/components/FlowCanvas';
import { Inspector } from '@/components/Inspector';
import { Palette } from '@/components/Palette';
import { Pane } from '@/components/Pane';
import { t } from '@/i18n';
import { useBalance } from '@/store/balanceStore';

export default function FlowsheetPage() {
  // a shared sheet is a simulation, also when a balance task was open last
  useState(() => new URLSearchParams(window.location.search).has('sheet') && useBalance.getState().setMode('sim'));
  return (
    <ReactFlowProvider>
      <Flowsheet />
    </ReactFlowProvider>
  );
}

function Flowsheet() {
  const mode = useBalance((s) => s.mode);
  return mode === 'task' ? (
    <main className="relative flex min-h-0 flex-1 gap-2">
      <Pane id="task-left" side="left" label={t('Equipment')} size={240} min={180} max={420}>
        <BalancePalette />
      </Pane>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <BalanceCanvas report={balanceReport} />
        <Pane id="task-bottom" side="bottom" label={t('Results')} size={320} min={160} max={640}>
          <BalanceResults />
        </Pane>
      </div>
      <Pane id="task-right" side="right" label={t('Inspector')} size={288} min={220} max={480}>
        <BalanceInspector />
      </Pane>
    </main>
  ) : (
    <main className="relative flex min-h-0 flex-1 gap-2">
      <Pane id="sim-left" side="left" label={t('Equipment')} size={240} min={180} max={420}>
        <Palette />
      </Pane>
      {/* canvas on top, the column analysis docks underneath when a column is selected */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
        <FlowCanvas />
        <Pane id="sim-bottom" side="bottom" label={t('Analysis')} size={340} min={160} max={640}>
          <AnalysisDock />
        </Pane>
      </div>
      <Pane id="sim-right" side="right" label={t('Inspector')} size={288} min={220} max={480}>
        <Inspector />
      </Pane>
    </main>
  );
}
