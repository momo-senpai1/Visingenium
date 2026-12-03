import { ArrowRight, ChevronDown, Info } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { NavGroup, NavItem } from '@/components/AppHeader';
import { MODULE_TEXT } from '@/content/modules';
import { navigate } from '@/lib/route';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';

/** All modules of a subject: name, short line and an ⓘ that explains on click or tap. */
export function ModuleList({ items }: { items: (NavItem | NavGroup)[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [groups, setGroups] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  const row = (m: NavItem) => {
    const text = MODULE_TEXT[m.route];
    const shown = open === m.route;
    return (
      <li key={m.route} className="rounded-md border border-white/[0.05] transition-colors hover:border-white/[0.12]">
        <div className="flex items-stretch">
          <button type="button" onClick={() => navigate(m.route)} className="group flex min-w-0 flex-1 items-center gap-3 rounded-l-md px-3 py-2 text-left hover:bg-white/[0.03]">
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-medium text-plant-100">{t(m.label)}</span>
              {text && <span className="block text-[11px] text-plant-400">{t(text.short)}</span>}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-plant-500 transition-colors group-hover:text-signal-liquid" />
          </button>
          {text && (
            <button
              type="button"
              onClick={() => setOpen(shown ? null : m.route)}
              aria-expanded={shown}
              aria-label={t('What does {name} do?', { name: t(m.label) })}
              className={cn('grid w-11 shrink-0 place-items-center rounded-r-md hover:text-signal-liquid', shown ? 'text-signal-liquid' : 'text-plant-400')}
            >
              <Info className="h-4 w-4" />
            </button>
          )}
        </div>
        {text && shown && <p className="border-t border-white/[0.06] px-3 py-2 text-[12px] leading-relaxed text-plant-200">{t(text.info)}</p>}
      </li>
    );
  };

  return (
    <div ref={ref}>
      <ul className="space-y-2">
        {items.map((n) =>
          'items' in n ? (
            <li key={n.label}>
              <button
                type="button"
                aria-expanded={groups.includes(n.label)}
                onClick={() => setGroups((g) => (g.includes(n.label) ? g.filter((x) => x !== n.label) : [...g, n.label]))}
                className="flex w-full items-center gap-3 rounded-md border border-white/[0.05] px-3 py-2 text-left transition-colors hover:border-white/[0.12] hover:bg-white/[0.03]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold text-plant-100">{t(n.label)}</span>
                  <span className="block text-[11px] text-plant-400">{n.items.map((i) => t(i.label)).join(', ')}</span>
                </span>
                <ChevronDown className={cn('h-4 w-4 shrink-0 text-plant-400 transition-transform', groups.includes(n.label) && 'rotate-180 text-signal-liquid')} />
              </button>
              {groups.includes(n.label) && <ul className="ml-2 mt-1 space-y-1 border-l border-white/[0.14] pl-2">{n.items.map(row)}</ul>}
            </li>
          ) : (
            row(n)
          ),
        )}
      </ul>
    </div>
  );
}
