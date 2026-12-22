import { describe, expect, it } from 'vitest';
import { layoutReport, type LayoutSection, type PageGeometry } from '@/lib/reportLayout';

const g: PageGeometry = { first: 40, top: 12, bottom: 285, pad: 4, gap: 3, sectionGap: 6 };
const sec = (...h: number[]): LayoutSection => ({ heading: 6, blocks: h.map((v) => ({ h: v })) });

function check(sections: LayoutSection[]) {
  const r = layoutReport(sections, g);
  for (const i of r.items) {
    expect(i.y).toBeGreaterThanOrEqual(g.top);
    expect(i.y + i.h).toBeLessThanOrEqual(g.bottom - g.pad + 1e-6);
    // every item lies in a frame of its page
    expect(r.frames.some((f) => f.page === i.page && f.y <= i.y && f.y + f.h >= i.y + i.h)).toBe(true);
  }
  // nothing gets lost: the parts of a block add up to its height
  sections.forEach((s, si) =>
    s.blocks.forEach((b, bi) => {
      const sum = r.items.filter((i) => i.section === si && i.block === bi).reduce((a, i) => a + i.h, 0);
      expect(sum).toBeCloseTo(b.h, 6);
    }),
  );
  return r;
}

describe('report layout', () => {
  it('keeps three short sections on one page, in order', () => {
    const r = check([sec(60), sec(30), sec(70)]);
    expect(r.pages).toBe(1);
    expect(r.frames.map((f) => f.page)).toEqual([0, 0, 0]);
    expect(r.frames[1]!.y).toBeGreaterThan(r.frames[0]!.y + r.frames[0]!.h);
  });
  it('moves a section to the next page when its first block does not fit', () => {
    const r = check([sec(200), sec(100)]);
    expect(r.items.filter((i) => i.section === 1).every((i) => i.page === 1)).toBe(true);
  });
  it('continues a long section over several pages without cutting its blocks', () => {
    const r = check([sec(60), sec(...Array.from({ length: 20 }, () => 40))]);
    expect(r.pages).toBeGreaterThan(3);
    expect(r.items.filter((i) => i.section === 1 && i.block >= 0)).toHaveLength(20);
  });
  it('cuts a block taller than a page at its rows', () => {
    const breaks = Array.from({ length: 100 }, (_, i) => (i + 1) * 7);
    const r = check([sec(60), { heading: 6, blocks: [{ h: 700, breaks }] }]);
    const parts = r.items.filter((i) => i.section === 1 && i.block === 0);
    expect(parts.length).toBeGreaterThan(2);
    for (const p of parts) expect(p.from % 7).toBeCloseTo(0, 6);
  });
  it('cuts a tall block without rows at the page end', () => {
    expect(check([{ heading: 6, blocks: [{ h: 900 }] }]).pages).toBe(4);
  });
  it('handles a block that fills a page exactly after its heading', () => {
    check([sec(g.bottom - g.top - 2 * g.pad)]);
  });
  it('skips empty sections', () => {
    expect(check([sec(30), sec(), sec(30)]).frames).toHaveLength(2);
  });
});
