import { ExportMenu } from '@/components/ExportMenu';
import { flowsheetReport } from '@/components/report/FlowsheetReport';
import { flowsheetForMyPen } from '@/lib/flowsheetForMyPen';
import { Background, BackgroundVariant, Controls, MiniMap, ReactFlow, useReactFlow } from '@xyflow/react';
import { useCallback, type DragEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { t } from '@/i18n';
import { showPane } from '@/lib/pane';
import { edgeTypes } from '@/edges/StreamEdge';
import { nodeTypes } from '@/nodes';
import { useFlowsheet } from '@/store/flowsheetStore';
import type { UnitType } from '@/types/process';
import { DND_MIME } from './Palette';

const UNIT_TYPES: readonly string[] = [
  'feed',
  'mixer',
  'splitter',
  'heater',
  'cooler',
  'pump',
  'valve',
  'distillation',
  'batch',
  'flash',
  'evaporator',
  'absorber',
  'extractor',
  'evaptrain',
  'crystallizer',
  'dryer',
];

const MINIMAP_COLOR: Record<string, string> = {
  feed: 'rgb(var(--sig-liquid))',
  mixer: 'rgb(var(--plant-400))',
  heater: 'rgb(var(--sig-heat))',
  distillation: 'rgb(var(--sig-liquid))',
  batch: 'rgb(var(--sig-vapor))',
  flash: 'rgb(var(--sig-vapor))',
};

const RESULTS = '[data-export="flowsheet-results"]';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * The results picture shows the McCabe–Thiele analysis of a column, which only exists while a column is
 * selected: open it (the selected column, else the first one) and wait until it has been drawn.
 */
async function openColumnAnalysis() {
  if (document.querySelector(RESULTS)) return;
  const { nodes, selectNode } = useFlowsheet.getState();
  const column = nodes.find((n) => n.selected && n.type === 'distillation') ?? nodes.find((n) => n.type === 'distillation');
  if (!column) return;
  showPane('sim-bottom');
  // a panel closed with its ✕ re-opens only after the selection has moved away
  useFlowsheet.setState({ nodes: nodes.map((n) => (n.selected ? { ...n, selected: false } : n)) });
  await sleep(80);
  selectNode(column.id);
  for (let i = 0; i < 40 && !document.querySelector(RESULTS); i++) await sleep(100);
  await sleep(700); // charts animate in
}

export function FlowCanvas() {
  const hasColumn = useFlowsheet((s) => s.nodes.some((n) => n.type === 'distillation'));
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, isValidConnection, addUnit } = useFlowsheet(
    useShallow((s) => ({
      nodes: s.nodes,
      edges: s.edges,
      onNodesChange: s.onNodesChange,
      onEdgesChange: s.onEdgesChange,
      onConnect: s.onConnect,
      isValidConnection: s.isValidConnection,
      addUnit: s.addUnit,
    })),
  );
  const { screenToFlowPosition } = useReactFlow();

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      const type = e.dataTransfer.getData(DND_MIME);
      if (!UNIT_TYPES.includes(type)) return;
      addUnit(type as UnitType, screenToFlowPosition({ x: e.clientX - 80, y: e.clientY - 40 }));
    },
    [addUnit, screenToFlowPosition],
  );

  return (
    <div className="glass relative min-h-[240px] flex-1 overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onDrop={onDrop}
        onDragOver={onDragOver}
        defaultEdgeOptions={{ type: 'stream' }}
        connectionLineStyle={{ stroke: 'rgb(var(--sig-liquid))', strokeWidth: 1.5, strokeDasharray: '4 4' }}
        deleteKeyCode={['Backspace', 'Delete']}
        snapToGrid
        snapGrid={[10, 10]}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.3}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
      >
        <Background id="minor" variant={BackgroundVariant.Lines} gap={20} color="rgba(148,163,184,0.035)" />
        <Background id="major" variant={BackgroundVariant.Lines} gap={100} color="rgba(148,163,184,0.07)" />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap
          position="bottom-right"
          pannable
          zoomable
          bgColor="rgb(var(--plant-950)/0.85)"
          maskColor="rgb(var(--plant-950)/0.6)"
          nodeColor={(n) => MINIMAP_COLOR[n.type ?? ''] ?? 'rgb(var(--plant-400))'}
          nodeBorderRadius={2}
          style={{ width: 160, height: 100 }}
        />
      </ReactFlow>
      {/* corner registration marks */}
      <ExportMenu title={t('Flowsheet')} resultsSelector={RESULTS} prepare={openColumnAnalysis} resultsAvailable={hasColumn} report={flowsheetReport} forMyPen={flowsheetForMyPen} />
    </div>
  );
}
