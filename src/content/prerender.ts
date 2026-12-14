/**
 * Static HTML of every page, written at build time. The server answers /beam with a page that
 * already has its own title, description, heading, text and links, so search engines and AI tools
 * that run no JavaScript can read it. The app replaces the content of #root when it starts.
 */
import type { Route } from '@/lib/route';
import { FORMULAS } from '../lib/formulas';
import { MODULE_TEXT } from './modules';
import { SECTIONS, topicsOf } from './nav';
import { pageMeta, topicOf } from './pages';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const path = (r: Route) => (r === 'home' ? '' : r);

const P = (s: string) => `<p class="mt-3 leading-relaxed text-plant-300">${esc(s)}</p>`;
const H2 = (s: string) => `<h2 class="mt-8 text-lg font-semibold text-plant-100">${esc(s)}</h2>`;
const UL = (items: string[]) => `<ul class="mt-3 space-y-1.5 text-plant-300">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

function body(route: Route, base: string): string {
  const { heading, description } = pageMeta(route);
  const a = (r: Route, label: string) => `<a class="text-signal-liquid hover:underline" href="${esc(base + path(r))}">${esc(label)}</a>`;
  const out: string[] = [];
  const topic = topicOf(route);
  if (topic) out.push(`<p class="text-plant-400">${a('home', 'Visingenium')} / ${esc(topic.section.label)}</p>`);
  out.push(`<h1 class="mt-2 text-3xl font-semibold text-plant-100">${esc(heading)}</h1>`);
  if (route === 'home') {
    out.push(P('Interactive simulators for the core engineering lectures. Build the system, enter your values, and watch every result appear with the way it was calculated.'));
    for (const s of SECTIONS) out.push(H2(s.label), UL(topicsOf(s.id).map((i) => `${a(i.route, i.label)}: ${esc(MODULE_TEXT[i.route]?.info ?? '')}`)));
  } else out.push(P(description));
  if (topic) {
    const formulas = FORMULAS.filter((f) => f.route === route);
    if (formulas.length) out.push(H2('Formulas used here'), UL(formulas.map((f) => esc(f.name))));
    const others = topicsOf(topic.section.id).filter((i) => i.route !== route);
    if (others.length) out.push(H2(`More in ${topic.section.label}`), UL(others.map((i) => a(i.route, i.label))));
  }
  out.push(`<p class="mt-8 flex flex-wrap gap-x-4 text-plant-400">${(['home', 'about', 'contact', 'privacy'] as const).filter((r) => r !== route).map((r) => a(r, r === 'home' ? 'Start page' : pageMeta(r).heading)).join('')}</p>`);
  return `<div class="h-full overflow-y-auto"><main class="mx-auto max-w-3xl px-6 py-10 text-sm">${out.join('')}</main></div>`;
}

/** Replace exactly one place of the built index.html; a changed template must fail the build, not go unnoticed. */
function put(html: string, re: RegExp, value: string) {
  if (!re.test(html)) throw new Error(`prerender: ${re} not found in index.html`);
  return html.replace(re, () => value);
}

/** `template`: the built index.html, `base`: path of the site ("/" or "/<repo>/"), `site`: public address */
export function renderPage(template: string, route: Route, base: string, site: string): string {
  const { title, description } = pageMeta(route);
  let html = put(template, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  html = put(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`);
  html = put(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${esc(`${site}/${path(route)}`)}" />`);
  return put(html, /<div id="root"><\/div>/, `<div id="root">${body(route, base)}</div>`);
}

/** every page of the site, from the menu and the fixed pages */
export const PAGES: readonly Route[] = ['home', 'about', 'contact', 'privacy', ...SECTIONS.flatMap((s) => topicsOf(s.id).map((i) => i.route))];
