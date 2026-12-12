import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from '@/components/Link';
import { SECTIONS, topicsOf } from '@/content/nav';
import { MODULE_TEXT } from '@/content/modules';
import type { Formula } from '@/lib/formulas';
import { navigate, type Route } from '@/lib/route';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';

interface Hit {
  key: string;
  title: string;
  sub: string;
  route: Route;
  text: string;
}

/** One search box for all modules and formulas. "/" focuses it. */
export function SiteSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [formulas, setFormulas] = useState<Formula[]>([]);
  const input = useRef<HTMLInputElement>(null);

  // the formula collection is only loaded once the box is used
  useEffect(() => {
    if (open && !formulas.length) void import('@/lib/formulas').then((m) => setFormulas(m.FORMULAS));
  }, [open, formulas.length]);

  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== '/' || el.closest('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      input.current?.focus();
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);

  const hits = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const modules: Hit[] = SECTIONS.flatMap((s) =>
      topicsOf(s.id).map((m) => {
        const x = MODULE_TEXT[m.route];
        return { key: m.route, title: t(m.label), sub: t(s.label), route: m.route, text: `${t(m.label)} ${m.label} ${x ? `${t(x.short)} ${t(x.info)} ${x.short} ${x.info}` : ''}` };
      }),
    );
    const found: Hit[] = formulas.map((f) => ({ key: `f:${f.name}`, title: t(f.name), sub: `${t('Formula')} · ${t(f.topic)}`, route: (f.route ?? 'formulas') as Route, text: `${t(f.name)} ${f.name} ${t(f.topic)} ${f.topic} ${t(f.vars)} ${f.vars}` }));
    const match = (h: Hit) => words.every((w) => h.text.toLowerCase().includes(w));
    // titles that match come before matches in the description
    const rank = (h: Hit) => (words.every((w) => h.title.toLowerCase().includes(w)) ? 0 : 1);
    return [...modules.filter(match).sort((a, b) => rank(a) - rank(b)).slice(0, 8), ...found.filter(match).sort((a, b) => rank(a) - rank(b)).slice(0, 6)];
  }, [q, formulas]);

  const close = () => {
    setOpen(false);
    setQ('');
    input.current?.blur();
  };

  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      input.current?.blur();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) {
      e.preventDefault();
      setAt((a) => (a + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length);
    } else if (e.key === 'Enter' && hits[at]) {
      const { route } = hits[at];
      close();
      navigate(route);
    }
  };

  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <label className="flex h-7 items-center gap-1.5 rounded border border-white/[0.08] px-2 focus-within:border-signal-liquid/50">
        <Search className="h-3.5 w-3.5 text-plant-400" />
        <input
          ref={input}
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setAt(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={keys}
          aria-label={t('Search modules and formulas')}
          placeholder={t('Search')}
          className="w-24 bg-transparent text-[12px] text-plant-100 outline-none sm:w-36"
        />
      </label>
      {open && q.trim() && (
        <ul onMouseDown={(e) => e.preventDefault() /* keeps the focus in the box, so the list stays open for the click */} className="glass absolute right-0 top-full z-50 mt-1 max-h-[60vh] w-[min(20rem,80vw)] overflow-y-auto !bg-plant-900 p-1 shadow-lg">
          {!hits.length && <li className="px-2 py-2 text-[12px] text-plant-400">{t('No results.')}</li>}
          {hits.map((h, i) => (
            <li key={h.key}>
              <Link route={h.route} onClick={close} onMouseEnter={() => setAt(i)} className={cn('block w-full rounded px-2 py-1.5 text-left', i === at && 'bg-signal-liquid/15')}>
                <span className="block text-[12px] text-plant-100">{h.title}</span>
                <span className="block text-[10px] text-plant-400">{h.sub}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
