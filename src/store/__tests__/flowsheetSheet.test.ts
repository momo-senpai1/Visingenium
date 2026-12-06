import { beforeEach, describe, expect, it } from 'vitest';
import { useFlowsheet } from '../flowsheetStore';

describe('flowsheet sheets (save / load)', () => {
  beforeEach(() => useFlowsheet.getState().resetDemo());

  it('round-trips the flowsheet', () => {
    const s = useFlowsheet.getState();
    const snap = JSON.parse(JSON.stringify(s.snapshot()));
    s.addUnit('flash', { x: 0, y: 0 });
    expect(useFlowsheet.getState().nodes.length).toBe(snap.nodes.length + 1);
    expect(useFlowsheet.getState().loadSheet(snap)).toBe(true);
    const after = useFlowsheet.getState();
    expect(after.nodes.length).toBe(snap.nodes.length);
    expect(after.edges.length).toBe(snap.edges.length);
    expect(after.edges.every((e) => e.data?.resolved)).toBe(true);
  });

  it('rejects a damaged sheet and changes nothing', () => {
    const n = useFlowsheet.getState().nodes.length;
    expect(useFlowsheet.getState().loadSheet({ nodes: 'x' })).toBe(false);
    expect(useFlowsheet.getState().loadSheet(null)).toBe(false);
    expect(useFlowsheet.getState().nodes.length).toBe(n);
  });

  it('selectNode selects exactly one unit', () => {
    const [a, b] = useFlowsheet.getState().nodes;
    useFlowsheet.getState().selectNode(b!.id);
    useFlowsheet.getState().selectNode(a!.id);
    expect(useFlowsheet.getState().nodes.filter((n) => n.selected).map((n) => n.id)).toEqual([a!.id]);
  });
});
