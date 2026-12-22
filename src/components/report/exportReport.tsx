/**
 * PDF report on A4: logo, then three frames with the system, the equations with their solution, and the diagrams.
 *
 * The report is drawn as a normal page in the light theme (hidden behind a cover), so it uses the same
 * components as the screen. It is photographed, and its blocks are cut out and flow over the pages.
 */

import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { t, useLang } from '@/i18n';
import { fileName, type Shot } from '@/lib/captureFlow';
import { captureOptions } from '@/lib/captureStyles';
import { layoutReport } from '@/lib/reportLayout';

export interface ReportParts {
  equations: ReactNode;
  /** null: this problem has no diagram, the frame is left out */
  diagrams: ReactNode;
}

export interface ReportSpec extends ReportParts {
  title: string;
  /** a drawing, or a function that takes a picture of the sheet on screen */
  system: ReactNode | (() => Promise<Shot | null>);
}

/** width of the report page in CSS pixels; it fills the frame width on paper */
const SHEET = 760;
const PAGE = { w: 210, margin: 12, first: 40, top: 12, bottom: 283, pad: 4, gap: 2.5, sectionGap: 6 };
const LOGO_H = 22;
const SITE = 'https://www.visingenium.de/';
/** part of the header width for the title; the logo and the name of the site stand left of it */
const TITLE_PART = 0.6;
const MM = (PAGE.w - 2 * PAGE.margin - 2 * PAGE.pad) / SHEET;
const PIXELS = 2.5;
/** longest picture in CSS pixels (phones refuse canvases above about 16 megapixels) */
const STRIP = 3400;

/** timers, not animation frames: those stand still while the tab is in the background */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section data-report-section>
      <p data-report-heading className="pb-1 text-[15px] font-semibold text-plant-100">
        {t(title)}
      </p>
      <div data-report-flow>{children}</div>
    </section>
  );
}

/** Blocks of a section: containers marked data-report-flow are opened, everything else stays in one piece. */
function blocksOf(el: Element): HTMLElement[] {
  return [...el.children].flatMap((c) => {
    if (!(c instanceof HTMLElement)) return [];
    if (c.dataset.reportFlow !== undefined) return blocksOf(c);
    const r = c.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? [c] : [];
  });
}

/** Formulas wider than the page are set smaller instead of being cut off. */
function fitFormulas(host: HTMLElement) {
  host.querySelectorAll<HTMLElement>('.tex-block').forEach((el) => {
    if (el.scrollWidth > el.clientWidth + 1) el.style.fontSize = `${Math.floor((97 * el.clientWidth) / el.scrollWidth)}%`;
  });
}

/** html-to-image waits for an animation frame per canvas, which never comes while the tab is in the background. */
async function canvasesToImages(host: HTMLElement) {
  for (const c of host.querySelectorAll('canvas')) {
    const r = c.getBoundingClientRect();
    const im = await loadImage(c.toDataURL());
    im.className = c.className;
    im.style.cssText = `${c.style.cssText};width:${r.width}px;height:${r.height}px`;
    c.replaceWith(im);
  }
}

async function loadImage(url: string) {
  const im = new Image();
  im.src = url;
  await im.decode();
  return im;
}

/** a white canvas */
function paper(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  return { c, g };
}

export async function exportReport(spec: ReportSpec) {
  const root = document.documentElement;
  const dark = !root.classList.contains('light');
  // the cover keeps the current look while the page behind it turns light
  const cover = document.createElement('div');
  cover.setAttribute('role', 'status');
  cover.textContent = t('Creating the PDF…');
  const body = getComputedStyle(document.body);
  cover.style.cssText = `position:fixed;inset:0;z-index:9999;display:grid;place-items:center;font-size:14px;background:${body.backgroundColor};color:${body.color}`;
  const host = document.createElement('div');
  host.className = 'report-sheet';
  host.style.cssText = `position:absolute;left:0;top:0;width:${SHEET}px;z-index:9998`;
  // a clipped box of its own: the long sheet must not give the page scrollbars
  const clip = document.createElement('div');
  clip.style.cssText = 'position:fixed;inset:0;overflow:hidden;z-index:9998';
  clip.setAttribute('aria-hidden', 'true');
  clip.append(host);
  document.body.append(clip, cover);
  const react = createRoot(host);
  try {
    root.classList.add('report-busy');
    if (dark) root.classList.replace('dark', 'light');
    await sleep(50);
    let system: ReactNode;
    if (typeof spec.system === 'function') {
      const shot = await spec.system();
      system = shot ? <img src={shot.url} alt="" style={{ width: Math.min(SHEET, shot.width * 1.1), maxHeight: 430, objectFit: 'contain', margin: '0 auto' }} /> : null;
    } else system = spec.system;
    react.render(
      <>
        <div data-report-title className="text-right" style={{ paddingLeft: `${100 * (1 - TITLE_PART)}%` }}>
          <p className="text-[20px] font-semibold text-plant-100">{spec.title}</p>
          <p className="text-[12px] text-plant-400">{new Date().toLocaleDateString(useLang.getState().lang === 'en' ? undefined : 'de')}</p>
        </div>
        {system && <Section title="System">{system}</Section>}
        {spec.equations && <Section title="Equations and solution">{spec.equations}</Section>}
        {spec.diagrams && <Section title="Diagrams">{spec.diagrams}</Section>}
      </>,
    );
    // charts measure their container first; then the formula fonts have to be there
    await sleep(500);
    await document.fonts.ready;
    // the list of checks is long: one line is enough unless a balance does not close
    host.querySelectorAll('details').forEach((d) => (d.open = !!d.querySelector('.text-signal-alarm')));
    fitFormulas(host);
    await canvasesToImages(host);
    await sleep(50);

    // one picture of the whole sheet, painted onto canvases of a size every browser accepts
    const { toSvg } = await import('html-to-image');
    const sheet = host.getBoundingClientRect();
    const length = Math.ceil(sheet.height);
    const picture = await loadImage(await toSvg(host, { ...(await captureOptions()), backgroundColor: '#ffffff', width: SHEET, height: length, style: { position: 'static' } }));
    // the fonts inside the picture load while it is being used: draw until nothing changes any more
    for (let k = 0, before = ''; k < 12; k++) {
      const { c, g } = paper(SHEET, Math.min(length, STRIP));
      g.drawImage(picture, 0, 0);
      const now = c.toDataURL('image/jpeg', 0.5);
      if (k > 2 && now === before) break;
      before = now;
      await sleep(100);
    }
    const strips: { top: number; canvas: HTMLCanvasElement }[] = [];
    for (let top = 0; top < length; top += STRIP) {
      const { c, g } = paper(SHEET * PIXELS, Math.min(STRIP, length - top) * PIXELS);
      g.drawImage(picture, 0, -top * PIXELS, SHEET * PIXELS, length * PIXELS);
      strips.push({ top, canvas: c });
    }
    /** place of an element on the sheet in CSS pixels, its height in mm */
    const place = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      const rows = [...el.querySelectorAll('tr, li')].map((x) => (x.getBoundingClientRect().bottom - r.top) * MM);
      return { x: r.left - sheet.left, y: r.top - sheet.top, w: r.width, h: r.height * MM, breaks: rows.sort((a, b) => a - b) };
    };
    const title = place(host.querySelector<HTMLElement>('[data-report-title]')!);
    const sections = [...host.querySelectorAll('[data-report-section]')].map((s) => ({
      heading: place(s.querySelector<HTMLElement>('[data-report-heading]')!),
      blocks: blocksOf(s.querySelector('[data-report-flow]')!).map(place),
    }));

    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const plan = layoutReport(
      sections.map((s) => ({ heading: s.heading.h, blocks: s.blocks })),
      PAGE,
    );
    for (let p = 1; p < plan.pages; p++) pdf.addPage();
    /** cut a rectangle (CSS pixels) out of the strips and put it at (x, y) mm; JPEG, as PNG would take several MB per page */
    const put = (r: { x: number; y: number; w: number; h: number }, x: number, y: number) => {
      const { c, g } = paper(r.w * PIXELS, r.h * PIXELS);
      for (const s of strips) {
        const dy = (s.top - r.y) * PIXELS;
        if (dy < c.height && dy + s.canvas.height > 0) g.drawImage(s.canvas, Math.round(-r.x * PIXELS), Math.round(dy));
      }
      pdf.addImage(c.toDataURL('image/jpeg', 0.93), 'JPEG', x, y, r.w * MM, r.h * MM);
    };
    pdf.setPage(1);
    const logo = await loadImage(`${import.meta.env.BASE_URL}logo.png`);
    const { c: lc, g: lg } = paper(logo.naturalWidth, logo.naturalHeight);
    lg.drawImage(logo, 0, 0);
    const logoW = (LOGO_H * lc.width) / lc.height;
    pdf.addImage(lc.toDataURL('image/jpeg', 0.93), 'JPEG', PAGE.margin, 10, logoW, LOGO_H);
    const nameX = PAGE.margin + logoW + 4;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.setTextColor(20);
    pdf.text('Visingenium', nameX, 20.5);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(29, 78, 216);
    pdf.textWithLink('visingenium.de', nameX, 26, { url: SITE });
    pdf.link(PAGE.margin, 10, logoW, LOGO_H, { url: SITE });
    // the title stands right of the logo; its left part is empty paper
    const tw = title.w * TITLE_PART;
    put({ x: title.x + title.w - tw, y: title.y, w: tw, h: title.h / MM }, PAGE.w - PAGE.margin - tw * MM, 15);
    for (const i of plan.items) {
      const s = sections[i.section]!;
      const b = i.block < 0 ? s.heading : s.blocks[i.block]!;
      pdf.setPage(i.page + 1);
      put({ x: b.x, y: b.y + i.from / MM, w: b.w, h: i.h / MM }, PAGE.margin + PAGE.pad + b.x * MM, i.y);
    }
    pdf.setDrawColor(40);
    pdf.setLineWidth(0.3);
    for (const f of plan.frames) {
      pdf.setPage(f.page + 1);
      pdf.rect(PAGE.margin, f.y, PAGE.w - 2 * PAGE.margin, f.h);
    }
    pdf.setFontSize(8);
    pdf.setTextColor(110);
    for (let p = 1; p <= plan.pages; p++) {
      pdf.setPage(p);
      pdf.textWithLink('visingenium.de', PAGE.margin, 291, { url: SITE });
      pdf.text(`${p} / ${plan.pages}`, PAGE.w - PAGE.margin, 291, { align: 'right' });
    }
    pdf.save(`${fileName(spec.title)}.pdf`);
  } finally {
    react.unmount();
    clip.remove();
    root.classList.remove('report-busy');
    if (dark) root.classList.replace('light', 'dark');
    cover.remove();
  }
}
