/**
 * Page layout of the PDF report: framed sections whose blocks flow over A4 pages.
 * Pure geometry (all lengths in mm), so it can be tested without a browser.
 */

export interface LayoutBlock {
  h: number;
  /** heights at which a block taller than a page may be cut (e.g. below each table row), ascending */
  breaks?: number[];
}

export interface LayoutSection {
  /** height of the heading at the top of the frame */
  heading: number;
  blocks: LayoutBlock[];
}

export interface PageGeometry {
  /** top of the first section on page 1 (below the logo) */
  first: number;
  /** usable range of every page */
  top: number;
  bottom: number;
  /** inner distance between frame and content */
  pad: number;
  /** distance between blocks */
  gap: number;
  /** distance between two frames */
  sectionGap: number;
}

export interface PlacedBlock {
  page: number;
  y: number;
  section: number;
  /** index of the block, −1 for the heading */
  block: number;
  /** part of the block shown here */
  from: number;
  h: number;
}

export interface PlacedFrame {
  page: number;
  y: number;
  h: number;
}

const EPS = 1e-6;

export function layoutReport(sections: LayoutSection[], g: PageGeometry): { items: PlacedBlock[]; frames: PlacedFrame[]; pages: number } {
  const items: PlacedBlock[] = [];
  const frames: PlacedFrame[] = [];
  let page = 0;
  let y = g.first;
  sections.forEach((sec, section) => {
    if (!sec.blocks.length) return;
    // a frame opens only where its heading and the first block (or a useful part of a very tall one) fit
    const need = sec.heading + 2 * g.pad + Math.min(sec.blocks[0]!.h, (g.bottom - g.top) / 3);
    const fitsWhole = sec.heading + 2 * g.pad + sec.blocks[0]!.h;
    const onePage = g.bottom - g.top;
    if (y > g.top + EPS && y + (fitsWhole <= onePage ? fitsWhole : need) > g.bottom + EPS) {
      page++;
      y = g.top;
    }
    let frameY = y;
    /** nothing placed on this page yet except the heading, and the frame starts at its top */
    let fresh = y <= g.top + EPS;
    y += g.pad;
    items.push({ page, y, section, block: -1, from: 0, h: sec.heading });
    y += sec.heading;
    const turn = () => {
      frames.push({ page, y: frameY, h: g.bottom - frameY });
      page++;
      frameY = g.top;
      y = g.top + g.pad;
      fresh = true;
    };
    const limit = g.bottom - g.pad;
    const full = limit - g.top - g.pad;
    sec.blocks.forEach((b, block) => {
      let from = 0;
      while (b.h - from > EPS) {
        const avail = limit - y;
        const rest = b.h - from;
        if (rest <= avail + EPS) {
          items.push({ page, y, section, block, from, h: rest });
          y += rest + g.gap;
          fresh = false;
          break;
        }
        // only blocks that cannot fit on a page of their own are cut
        const cut = rest > full + EPS || from > 0 ? b.breaks?.filter((v) => v > from + EPS && v <= from + avail + EPS).at(-1) : undefined;
        // at the start of a frame a too tall block is cut anywhere, else the frame would stay empty
        const start = fresh || (block === 0 && from === 0 && rest > full + EPS);
        const to = cut ?? (start && avail > EPS ? from + avail : undefined);
        if (to !== undefined) {
          items.push({ page, y, section, block, from, h: to - from });
          from = to;
        }
        turn();
      }
    });
    y += g.pad - g.gap;
    frames.push({ page, y: frameY, h: y - frameY });
    y += g.sectionGap;
  });
  return { items, frames, pages: page + 1 };
}
