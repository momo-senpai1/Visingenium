/**
 * Results back to the myPen app: a sheet opened from there (…?sheet=…&mypen=<ticket>) can send its curves
 * and values home as mypen://result?ticket=…&data=…. The ticket is a random word that tells myPen which
 * drawing the answer belongs to. The data goes straight to the app on the same device, not to a server.
 */

import { create } from 'zustand';
import { encodeSheet } from '@/store/sheetsStore';

export interface MyPenChart {
  x: string;
  y: string;
  /** logarithmic x axis */
  log?: boolean;
  curves: { name: string; x: number[]; y: number[] }[];
}
export interface MyPenResult {
  v: 1;
  title: string;
  charts: MyPenChart[];
  /** first row: headings */
  table: string[][];
  notes: string[];
}

const KEY = 'ts-mypen-ticket';
const isTicket = (s: string | null | undefined): s is string => !!s && /^[a-z0-9]{8,32}$/.test(s);

/** Page and ticket of the last sheet from myPen; kept for this tab, so that a reload does not lose it. */
const useOrigin = create<{ page?: string; ticket?: string }>()(() => {
  try {
    const [page, ticket] = (sessionStorage.getItem(KEY) ?? '').split(' ');
    return isTicket(ticket) ? { page, ticket } : {};
  } catch {
    return {};
  }
});

/** Takes the ticket out of the address; a sheet opened without one belongs to nobody. */
export function takeTicket(q: URLSearchParams, page: string) {
  const ticket = q.get('mypen');
  q.delete('mypen');
  useOrigin.setState(isTicket(ticket) ? { page, ticket } : {}, true);
  try {
    if (isTicket(ticket)) sessionStorage.setItem(KEY, `${page} ${ticket}`);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}

/** The ticket of the sheet on this page, null when it did not come from myPen. */
export const useMyPenTicket = (page: string) => useOrigin((s) => (s.page === page && s.ticket ? s.ticket : null));

const POINTS = 240;
const short = (v: number) => (Number.isFinite(v) ? Number(v.toPrecision(5)) : 0);

/** At most about POINTS points; keeps the smallest and largest value of every section, so short peaks stay visible. */
export function thinned(name: string, x: number[], y: number[]) {
  const n = Math.min(x.length, y.length);
  let keep = Array.from({ length: n }, (_, i) => i);
  if (n > POINTS) {
    const size = Math.ceil((2 * n) / POINTS);
    const some = new Set([0, n - 1]);
    for (let a = 0; a < n; a += size) {
      let lo = a;
      let hi = a;
      for (let i = a; i < Math.min(a + size, n); i++) {
        if (y[i]! < y[lo]!) lo = i;
        if (y[i]! > y[hi]!) hi = i;
      }
      some.add(lo).add(hi);
    }
    keep = [...some].sort((a, b) => a - b);
  }
  return { name, x: keep.map((i) => short(x[i]!)), y: keep.map((i) => short(y[i]!)) };
}

export async function myPenLink(ticket: string, result: MyPenResult): Promise<string> {
  return `mypen://result?ticket=${ticket}&data=${await encodeSheet(result)}`;
}
