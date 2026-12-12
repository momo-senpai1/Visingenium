/**
 * Title, heading and description of every page. Used by the app and, at build time, by
 * prerender.ts (so only pure modules may be imported here).
 */
import type { Route } from '@/lib/route';
import { MODULE_TEXT } from './modules';
import { SECTIONS, topicsOf } from './nav';

export interface PageMeta {
  title: string;
  /** main heading */
  heading: string;
  description: string;
}

const FIXED: Partial<Record<Route, PageMeta>> = {
  home: {
    title: 'Visingenium – Engineering Simulators in Your Browser',
    heading: 'See engineering move.',
    description: 'Visingenium: interactive browser simulators for thermal separation, heat and mass transfer, circuits, mechanics and control engineering. No installation needed.',
  },
  about: { title: 'About – Visingenium', heading: 'About', description: 'Visingenium is a free collection of interactive simulators for engineering students who have the formula but cannot picture what it does.' },
  contact: { title: 'Contact – Visingenium', heading: 'Contact', description: 'Questions, ideas or found a mistake in a Visingenium simulator? Write a message.' },
  privacy: { title: 'Privacy – Visingenium', heading: 'Privacy', description: 'How Visingenium handles data: no cookies, no accounts, no advertising. Everything you build stays in your browser.' },
};

/** subject and menu entry of a topic page */
export function topicOf(route: Route) {
  for (const section of SECTIONS) {
    const item = topicsOf(section.id).find((i) => i.route === route);
    if (item) return { section, item };
  }
  return undefined;
}

export function pageMeta(route: Route): PageMeta {
  const fixed = FIXED[route];
  if (fixed) return fixed;
  const topic = topicOf(route);
  const info = MODULE_TEXT[route]?.info;
  if (!topic || !info) throw new Error(`No menu entry or text for the page "${route}"`);
  return { title: `${topic.item.label} – ${topic.section.label} | Visingenium`, heading: topic.item.label, description: info };
}
