import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGES, renderPage } from '../prerender';
import { pageMeta } from '../pages';
import { ROUTES, SECTION_OF, SITE } from '@/lib/route';
import { SECTIONS, topicsOf } from '../nav';

const template = fs.readFileSync('index.html', 'utf8');

describe('prerendered pages', () => {
  it('covers every route once', () => {
    expect([...PAGES].sort()).toEqual([...ROUTES].sort());
  });
  it('puts every topic under the section the app shows it in', () => {
    for (const s of SECTIONS) for (const i of topicsOf(s.id)) expect(SECTION_OF(i.route)).toBe(s.id);
  });
  it('gives every page its own title and description', () => {
    expect(new Set(PAGES.map((r) => pageMeta(r).title)).size).toBe(PAGES.length);
    expect(new Set(PAGES.map((r) => pageMeta(r).description)).size).toBe(PAGES.length);
  });
  it('writes heading, canonical address and links', () => {
    const html = renderPage(template, 'beam', '/', SITE);
    expect(html).toContain(`<link rel="canonical" href="${SITE}/beam" />`);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('href="/truss"');
  });
  it('links every topic from the home page, also below a base path', () => {
    const html = renderPage(template, 'home', '/Visingenium/', SITE);
    for (const r of PAGES) if (r !== 'home') expect(html).toContain(`href="/Visingenium/${r}"`);
  });
  it('fails if the template changed', () => {
    expect(() => renderPage('<html></html>', 'beam', '/', SITE)).toThrow();
  });
});
