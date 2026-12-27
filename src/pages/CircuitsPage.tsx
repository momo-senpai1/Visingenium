import { Pane } from '@/components/Pane';
import { t } from '@/i18n';
import { ReactFlowProvider } from '@xyflow/react';
import { CircuitCanvas } from '@/components/circuits/CircuitCanvas';
import { CircuitInspector, CircuitPalette, circuitForMyPen, circuitReport, CircuitResults } from '@/components/circuits/CircuitPanels';

export default function CircuitsPage() {
  return (
    <ReactFlowProvider>
      <div className="flex h-full min-h-0 gap-2">
        <Pane id="circ-left" side="left" label={t('Components')} size={224} min={170} max={400}>
          <CircuitPalette />
        </Pane>
        {/* canvas on top, results underneath: drag the border between them up or down */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
          <CircuitCanvas report={circuitReport} forMyPen={circuitForMyPen} />
          <Pane id="circ-bottom" side="bottom" label={t('Results')} size={360} min={140} max={900}>
            <CircuitResults />
          </Pane>
        </div>
        <Pane id="circ-right" side="right" label={t('Inspector')} size={288} min={220} max={480}>
          <CircuitInspector />
        </Pane>
      </div>
    </ReactFlowProvider>
  );
}
