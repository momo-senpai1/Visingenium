import { Moon, Sun } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';

const FlowsheetStatus = lazy(() => import('@/components/FlowsheetStatus'));
import { cn } from '@/lib/utils';
import { inInfoPopup, TopicInfo } from '@/components/InfoPopup';
import { SiteMenu } from '@/components/SiteMenu';
import { SiteSearch } from '@/components/SiteSearch';
import { Link } from '@/components/Link';
import { NAV, SECTIONS, topicsOf, type NavGroup } from '@/content/nav';
import { SECTION_OF, type Route, type Section } from '@/lib/route';
import { useTheme } from '@/lib/theme';
import { LANGS, t, useLang } from '@/i18n';

const tab = (active: boolean) =>
  cn(
    'inline-block whitespace-nowrap rounded px-2.5 py-1 text-[11px] transition-colors',
    active
      ? 'bg-signal-liquid/15 text-signal-liquid shadow-[inset_0_0_0_1px_rgb(var(--sig-liquid)/0.35)]'
      : 'text-plant-300 hover:bg-white/[0.04] hover:text-plant-100',
  );

/** Dropdown state: closes on a click outside or Escape (not on mouse-leave, which fired in the gap below the button). */
function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as globalThis.Node) && !inInfoPopup(e.target) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return { open, setOpen, ref };
}

function Group({ g, route }: { g: NavGroup; route: Route }) {
  const { open, setOpen, ref } = useDropdown();
  const active = g.items.find((i) => i.route === route);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={tab(!!active)}>
        {active ? `${t(g.label)} · ${t(active.label)}` : t(g.label)} ▾
      </button>
      {open && (
        <div role="menu" className="glass absolute left-0 top-full z-50 mt-1 shadow-lg min-w-[190px] max-h-[70vh] overflow-y-auto !bg-plant-900/95 p-1">
          {g.items.map((i) => (
            <div key={i.route} role="none" className="flex items-center">
              <Link
                route={i.route}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={cn('block min-w-0 flex-1 rounded px-2.5 py-1.5 text-left text-[11px]', i.route === route ? 'text-signal-liquid' : 'text-plant-200 hover:bg-white/[0.05]')}
              >
                {t(i.label)}
              </Link>
              <TopicInfo route={i.route} label={i.label} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppHeader({ route, workbench = false }: { route: Route; workbench?: boolean }) {
  const section = SECTION_OF(route);
  const current = section && topicsOf(section).find((i) => i.route === route);
  return (
    <header className="glass relative z-30 flex min-h-11 shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1">
      <Link route="home" className="flex shrink-0 items-center gap-2.5" aria-label={t('Visingenium — home')}>
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="h-7 w-auto dark:brightness-[1.9] dark:saturate-[1.15]" draggable={false} />
        <span className="whitespace-nowrap text-sm font-semibold tracking-tight text-plant-100">Visingenium</span>
      </Link>
      {section && <SectionMenu section={section} />}
      <nav aria-label={t('Modules')} className="hidden min-w-0 flex-wrap items-center gap-0.5 md:flex xl:hidden">
        {section &&
          NAV[section].map((n) =>
            'items' in n ? (
              <Group key={n.label} g={n} route={route} />
            ) : (
              <Link key={n.route} route={n.route} aria-current={route === n.route ? 'page' : undefined} className={tab(route === n.route)}>
                {t(n.label)}
              </Link>
            ),
          )}
      </nav>

      {section && (
        <div className="md:hidden">
          <Group g={{ label: 'Topics', items: topicsOf(section) }} route={route} />
        </div>
      )}
      {/* the topic list beside the page has its own symbols; it is missing on smaller screens and folded on the workbench pages */}
      {current && <TopicInfo route={route} label={current.label} className={cn('-ml-3', !workbench && 'xl:hidden')} />}

      <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
        <SiteSearch />
        {route === 'flowsheet' && (
          <Suspense fallback={null}>
            <FlowsheetStatus />
          </Suspense>
        )}
        <LangSwitch />
        <ThemeToggle />
        <SiteMenu />
      </div>
    </header>
  );
}

/** Section chooser: Thermal Separation / Electrical Circuits / Mechanics. */
function SectionMenu({ section }: { section: Section }) {
  const { open, setOpen, ref } = useDropdown();
  const cur = SECTIONS.find((s) => s.id === section)!;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('Section')}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 whitespace-nowrap rounded border border-white/[0.08] px-2 py-1 text-[11px] text-plant-200 hover:border-signal-liquid/40"
      >
        <span className="text-plant-500">/</span> {t(cur.label)} ▾
      </button>
      {open && (
        <div role="menu" className="glass absolute left-0 top-full z-50 mt-1 shadow-lg min-w-[200px] !bg-plant-900/95 p-1">
          {SECTIONS.map((s) => (
            <Link
              key={s.id}
              route={s.home}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={cn('block w-full rounded px-2.5 py-1.5 text-left text-[11px]', s.id === section ? 'text-signal-liquid' : 'text-plant-200 hover:bg-white/[0.05]')}
            >
              {t(s.label)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function LangSwitch() {
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  return (
    <div role="group" aria-label={t('Language')} className="flex rounded border border-white/[0.08] p-0.5">
      {LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          title={l.name}
          aria-pressed={lang === l.id}
          onClick={() => setLang(l.id)}
          className={cn(
            'rounded-sm px-1.5 py-0.5 font-mono text-[10px] transition-colors',
            lang === l.id ? 'bg-signal-liquid/15 text-signal-liquid' : 'text-plant-400 hover:text-plant-100',
          )}
        >
          {l.label}
          {l.beta && <sup className="ml-px text-[7px] text-signal-heat">β</sup>}
        </button>
      ))}
    </div>
  );
}

function ThemeToggle() {
  const [theme, toggle] = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t(theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')}
      title={t(theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')}
      className="grid h-7 w-7 place-items-center rounded border border-white/[0.08] text-plant-300 transition-colors hover:border-signal-liquid/40 hover:text-signal-liquid"
    >
      {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
    </button>
  );
}

