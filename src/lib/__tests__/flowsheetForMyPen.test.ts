import { describe, expect, it } from 'vitest';
import { decodeSheet } from '@/store/sheetsStore';
import { useFlowsheet } from '@/store/flowsheetStore';
import { flowsheetForMyPen } from '../flowsheetForMyPen';

/** made by myPen's FlowsheetPlanTest (Android): feed, heat exchanger or pump, and a column with its products */
const SHEET = 'pVNNb9swDP0rA89uYcdONvi2tit6HJbchh44m0kEyJIn0WuNIP99pNx8IFkxDLv5USTf4yO9gzhGpg7qHXyGGoi36LyFDO4EvSBTgH0GzrcUof6-A9NKfCgkgcee5HtN1ArqfTRsvNNGr1DPqjyDEepysZDyFhn1gXEjFY9abfEHWQVTeWShSim-_xp8OzSsaG39y7f0UuTSUIT2FJCHQNq6vC3mwhwoxhRJOb-w9-ExYDOpKTLovMVjJGrbxne9TJvfVlKv4E7BfL7fi9geA3YpjbfkA7Fp0C5FujogBIHWdngVVcYnvCXkh4HHBNSNZU-NTPYTtN3BsdnJMS0QW688m39cTJ5Vn648-3Lu2dOhwcG1_1Jd5vm50PIktDWRjbWYNF7JLfKqenfHq3O9D2d9Ptx7O3TuH8QX1YX68sLzo0xa-XROuljdq2vJRQqraRr2jHrYxol5Dm3UWMAx6p6eM6B283bj0Q-hocOdT-gJXWs15gdWhzBsiI-LTeiYYnS85GbM4dKZ5U1eQPL7RDP7O015TfP2501ExZ-IZkL0vP8N';

describe('a flowsheet drawn in myPen', () => {
  it('is read, solved and answered', async () => {
    const p = await decodeSheet(SHEET);
    expect(useFlowsheet.getState().loadSheet(p)).toBe(true);
    const { nodes, edges } = useFlowsheet.getState();
    expect(nodes.some((n) => n.type === 'distillation')).toBe(true);
    expect(edges.length).toBeGreaterThan(0);
    const r = flowsheetForMyPen()!;
    expect(r.charts).toHaveLength(1);
    expect(r.charts[0]!.curves).toHaveLength(5);
    expect(r.table.length).toBeGreaterThan(3);
    // the app takes at most 6 columns with 24 characters and 8 notes with 160
    for (const row of r.table) {
      expect(row).toHaveLength(6);
      for (const c of row) expect(c.length).toBeLessThanOrEqual(24);
    }
    // substance balance over the whole sheet: what goes in comes out
    const flow = (row: string[]) => Number(row[1]) * Number(row[5]);
    const column = nodes.find((n) => n.type === 'distillation')!.data.tag;
    const into = r.table.slice(1).filter((x) => x[0]!.endsWith(`→ ${column}`));
    const out = r.table.slice(1).filter((x) => x[0]!.startsWith(`${column} →`));
    expect(out).toHaveLength(2);
    expect(out.reduce((a, x) => a + flow(x), 0)).toBeCloseTo(into.reduce((a, x) => a + flow(x), 0), 0);
    expect(r.notes[0]).toContain('R_min');
  });
});
