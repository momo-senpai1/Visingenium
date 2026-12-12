import { Link } from '@/components/Link';
import { NAV, type NavItem } from '@/content/nav';
import { TopicInfo } from '@/components/InfoPopup';
import { type Route, type Section } from '@/lib/route';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';

/** Large screens: every topic of the current subject, always visible. */
export function SideNav({ section, route }: { section: Section; route: Route }) {
  const item = (i: NavItem, className?: string) => (
    <li key={i.route} className={cn('flex items-center', className)}>
      <Link
        route={i.route}
        aria-current={route === i.route ? 'page' : undefined}
        className={cn('block min-w-0 flex-1 rounded px-2 py-1.5 text-left text-[12px]', route === i.route ? 'bg-signal-liquid/15 text-signal-liquid' : 'text-plant-200 hover:bg-white/[0.05]')}
      >
        {t(i.label)}
      </Link>
      <TopicInfo route={i.route} label={i.label} />
    </li>
  );
  return (
    <nav aria-label={t('Topics')} className="glass overflow-y-auto p-2">
      <ul className="divide-y divide-white/[0.07]">
        {NAV[section].map((n) =>
          'items' in n ? (
            <li key={n.label} className="py-1">
              <h2 className="px-2 py-1.5 text-[12px] font-semibold text-plant-100">{t(n.label)}</h2>
              <ul className="ml-3 space-y-0.5 border-l border-white/[0.14] pl-1">{n.items.map((i) => item(i))}</ul>
            </li>
          ) : (
            item(n, 'py-1')
          ),
        )}
      </ul>
    </nav>
  );
}
