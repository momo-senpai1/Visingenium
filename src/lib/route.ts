import { useEffect, useState } from 'react';

export type Route =
  | 'home'
  | 'privacy'
  | 'about'
  | 'contact'
  | 'formulas'
  | 'pilot-plant'
  | 'cycles'
  | 'steam'
  | 'realgas'
  | 'mixtures'
  | 'humidair'
  | 'pipe'
  | 'units'
  | 'flowsheet'
  | 'mccabe-thiele'
  | 'batch'
  | 'distillation-lines'
  | 'extraction'
  | 'absorption'
  | 'evaporation'
  | 'crystallization'
  | 'drying'
  | 'circuits'
  | 'ee-ohm'
  | 'ee-divider'
  | 'ee-rc'
  | 'ee-phasor'
  | 'ee-rlc'
  | 'ee-power'
  | 'ee-3phase'
  | 'ee-transformer'
  | 'ee-diode'
  | 'ee-transistor'
  | 'ee-motor'
  | 'beam'
  | 'truss'
  | 'torsion'
  | 'mech-forces'
  | 'mech-friction'
  | 'mech-centroid'
  | 'mech-virtual-work'
  | 'mech-stress'
  | 'mech-bar'
  | 'mech-thinwalled'
  | 'mech-energy'
  | 'mech-buckling'
  | 'mech-kinematics'
  | 'mech-rigid'
  | 'mech-kinetics'
  | 'mech-impact'
  | 'mech-vibration'
  | 'mech-fall'
  | 'bubbles'
  | 'chem-reaction'
  | 'chem-redox'
  | 'chem-acid'
  | 'chem-cell'
  | 'chem-electrolysis'
  | 'conduction'
  | 'fin'
  | 'transient'
  | 'convection'
  | 'radiation'
  | 'exchanger'
  | 'diffusion'
  | 'control-sim'
  | 'control'
  | 'bode'
  | 'filters'
  | 'kalman'
  | 'fourier';
export const ROUTES: readonly Route[] = ['home', 'privacy', 'about', 'contact', 'formulas', 'pilot-plant', 'units', 'cycles', 'steam', 'realgas', 'mixtures', 'humidair', 'pipe', 'flowsheet', 'mccabe-thiele', 'batch', 'distillation-lines', 'extraction', 'absorption', 'evaporation', 'crystallization', 'drying', 'circuits', 'ee-ohm', 'ee-divider', 'ee-rc', 'ee-phasor', 'ee-rlc', 'ee-power', 'ee-3phase', 'ee-transformer', 'ee-diode', 'ee-transistor', 'ee-motor', 'beam', 'truss', 'torsion', 'mech-forces', 'mech-friction', 'mech-centroid', 'mech-virtual-work', 'mech-stress', 'mech-bar', 'mech-thinwalled', 'mech-energy', 'mech-buckling', 'mech-kinematics', 'mech-rigid', 'mech-kinetics', 'mech-impact', 'mech-vibration', 'mech-fall', 'bubbles', 'chem-reaction', 'chem-redox', 'chem-acid', 'chem-cell', 'chem-electrolysis', 'conduction', 'fin', 'transient', 'convection', 'radiation', 'exchanger', 'diffusion', 'control-sim', 'control', 'bode', 'filters', 'kalman', 'fourier'];

/** electrical-engineering explainer pages (section 'circuits') */
export const EE_ROUTES: readonly Route[] = ['ee-ohm', 'ee-divider', 'ee-rc', 'ee-phasor', 'ee-rlc', 'ee-power', 'ee-3phase', 'ee-transformer', 'ee-diode', 'ee-transistor', 'ee-motor'];

/** Engineering Mechanics 1–3 explainer pages (section 'mechanics') */
export const MECH_ROUTES: readonly Route[] = ['mech-forces', 'mech-friction', 'mech-centroid', 'mech-virtual-work', 'mech-stress', 'mech-bar', 'mech-thinwalled', 'mech-energy', 'mech-buckling', 'mech-kinematics', 'mech-rigid', 'mech-kinetics', 'mech-impact', 'mech-vibration', 'mech-fall'];

/** chemistry pages (section 'chemistry') */
export const CHEM_ROUTES: readonly Route[] = ['chem-reaction', 'chem-redox', 'chem-acid', 'chem-cell', 'chem-electrolysis'];

export type Section = 'thermal' | 'heat' | 'circuits' | 'mechanics' | 'control' | 'tools' | 'thermo' | 'fluid' | 'chemistry';
const THERMO: readonly Route[] = ['cycles', 'steam', 'realgas', 'mixtures', 'humidair'];
const CONTROL: readonly Route[] = ['control-sim', 'control', 'bode', 'filters', 'kalman', 'fourier'];
const HEAT: readonly Route[] = ['conduction', 'fin', 'transient', 'convection', 'radiation', 'exchanger', 'diffusion'];
export const SECTION_OF = (r: Route): Section | null =>
  r === 'home' || r === 'privacy' || r === 'about' || r === 'contact' ? null : r === 'formulas' || r === 'units' || r === 'pilot-plant' ? 'tools' : THERMO.includes(r) ? 'thermo' : r === 'pipe' || r === 'bubbles' ? 'fluid' : CHEM_ROUTES.includes(r) ? 'chemistry' : CONTROL.includes(r) ? 'control' : HEAT.includes(r) ? 'heat' : r === 'circuits' || EE_ROUTES.includes(r) ? 'circuits' : r === 'beam' || r === 'truss' || r === 'torsion' || MECH_ROUTES.includes(r) ? 'mechanics' : 'thermal';

/** Public address of the site (canonical URLs, sitemap). */
export const SITE = 'https://www.visingenium.de';

/** GitHub Pages serves the site from /<repo>/; everywhere else the base is empty. */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Fired after every in-app navigation (history.pushState does not fire an event itself). */
export const ROUTE_EVENT = 'ts-routechange';

/** Route and query of a URL path such as "/flowsheet" (unknown paths show the home page). */
export function parsePath(pathname: string, search: string, base = ''): { route: Route; params: URLSearchParams } {
  const path = (pathname.startsWith(base) ? pathname.slice(base.length) : pathname).replace(/^\/+|\/+$/g, '');
  const route = (ROUTES as readonly string[]).includes(path) ? (path as Route) : 'home';
  return { route, params: new URLSearchParams(search) };
}

/** URL path of a route, e.g. "/extraction?tool=cross" (the home page is "/"). */
export function routePath(route: Route, params?: Record<string, string | number>, base = ''): string {
  const q = params ? new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString() : '';
  return `${base}/${route === 'home' ? '' : route}${q ? `?${q}` : ''}`;
}

/** Old links looked like /#/flowsheet?x=1: rewrite them to /flowsheet?x=1 (call once before the first render). */
export function upgradeLegacyHash() {
  const m = /^#\/([^?#]*)(?:\?(.*))?$/.exec(window.location.hash);
  if (!m) return;
  const [, path = '', query = ''] = m;
  const route = (ROUTES as readonly string[]).includes(path) ? (path as Route) : 'home';
  const own = window.location.search.replace(/^\?/, '');
  const q = [own, query].filter(Boolean).join('&');
  history.replaceState(null, '', `${BASE}/${route === 'home' ? '' : route}${q ? `?${q}` : ''}`);
}

const parse = () => parsePath(window.location.pathname, window.location.search, BASE);

/** History-API routing (clean URLs such as /flowsheet). The host must answer every route with index.html. */
export function useRoute() {
  const [state, setState] = useState(parse);
  useEffect(() => {
    const on = () => setState((prev) => {
      const next = parse();
      return prev.route === next.route && prev.params.toString() === next.params.toString() ? prev : next;
    });
    window.addEventListener('popstate', on);
    window.addEventListener(ROUTE_EVENT, on);
    return () => {
      window.removeEventListener('popstate', on);
      window.removeEventListener(ROUTE_EVENT, on);
    };
  }, []);
  return state;
}

/** Address of a page on the current host, for `<a href>`. */
export const hrefOf = (route: Route, params?: Record<string, string | number>) => routePath(route, params, BASE);

export function navigate(route: Route, params?: Record<string, string | number>) {
  const url = hrefOf(route, params);
  if (url === window.location.pathname + window.location.search) return;
  history.pushState(null, '', url);
  window.dispatchEvent(new Event(ROUTE_EVENT));
}

/** Read a numeric query parameter with a fallback. */
export const num = (p: URLSearchParams, key: string, fallback: number) => {
  const v = Number(p.get(key));
  return p.has(key) && Number.isFinite(v) ? v : fallback;
};
