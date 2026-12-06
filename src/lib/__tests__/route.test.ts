import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parsePath, routePath, ROUTES } from '../route';

describe('clean-URL routing', () => {
  it('reads the route from the path', () => {
    expect(parsePath('/flowsheet', '').route).toBe('flowsheet');
    expect(parsePath('/flowsheet/', '').route).toBe('flowsheet');
    expect(parsePath('/', '').route).toBe('home');
    expect(parsePath('/nope', '').route).toBe('home');
  });
  it('reads the query', () => {
    expect(parsePath('/extraction', '?tool=cross').params.get('tool')).toBe('cross');
  });
  it('works below a base path (GitHub Pages)', () => {
    expect(parsePath('/Visingenium/beam', '', '/Visingenium').route).toBe('beam');
    expect(parsePath('/Visingenium/', '', '/Visingenium').route).toBe('home');
  });
  it('builds paths without a hash', () => {
    expect(routePath('home')).toBe('/');
    expect(routePath('flowsheet')).toBe('/flowsheet');
    expect(routePath('extraction', { tool: 'cross' })).toBe('/extraction?tool=cross');
    expect(routePath('beam', undefined, '/Visingenium')).toBe('/Visingenium/beam');
  });
  it('round-trips every route', () => {
    for (const r of ROUTES) expect(parsePath(routePath(r), '').route).toBe(r);
  });
  it('lists every route in public/sitemap.xml', () => {
    const xml = fs.readFileSync('public/sitemap.xml', 'utf8');
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    const expected = ROUTES.map((r) => `https://www.visingenium.de${routePath(r)}`);
    expect(locs.sort()).toEqual(expected.sort());
  });
});
