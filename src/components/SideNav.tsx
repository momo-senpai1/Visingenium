import { NAV, type NavItem } from '@/components/AppHeader';
import { navigate, type Route, type Section } from '@/lib/route';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';

/** Large screens: every topic of the current subject, always visible. */
export function SideNav({ section, route }: { section: Section; route: Route }) {
  const item = (i: NavItem) => (
    <li key={i.route}>
      <button
        type="button"
        onClick={() => navigate(i.route)}
        aria-current={route === i.route ? 'page' : undefined}
        className={cn('block w-full rounded px-2 py-1.5 text-left text-[12px]', route === i.route ? 'bg-signal-liquid/15 text-signal-liquid' : 'text-plant-200 hover:bg-white/[0.05]')}
      >
        {t(i.label)}
      </button>
    </li>
  );
  return (
    <nav aria-label={t('Topics')} className="glass overflow-y-auto p-2">
      <ul className="space-y-0.5">
        {NAV[section].map((n) =>
          'items' in n ? (
            <li key={n.label}>
              <h2 className="px-2 pb-1 pt-3 text-[11px] font-medium text-plant-400">{t(n.label)}</h2>
              <ul className="space-y-0.5">{n.items.map(item)}</ul>
            </li>
          ) : (
            item(n)
          ),
        )}
      </ul>
    </nav>
  );
}
