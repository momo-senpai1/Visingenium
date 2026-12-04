import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatedCanvas } from '@/components/bg/AnimatedCanvas';
import type { SceneId } from '@/components/bg/scenes';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';
import { navigate, type Route, type Section } from '@/lib/route';
import { NAV, type NavGroup, type NavItem } from '@/components/AppHeader';
import { ChevronDown } from 'lucide-react';
import { ModuleList } from '@/components/ModuleList';

interface Area {
  id: Section;
  title: string;
  scene: SceneId;
  lead: string;
  icon: JSX.Element;
  accent: string;
  /** the topics shown before the card is opened */
  featured: Route[];
}

const AREAS: Area[] = [
  {
    title: 'Thermal Separation',
    featured: ['flowsheet', 'mccabe-thiele', 'extraction', 'absorption'],
    id: 'thermal',
    scene: 'separation',
    lead: 'Distillation, extraction, absorption, evaporation, crystallization and drying with real phase equilibria, flowsheets and balance tasks.',
    accent: 'var(--sig-liquid)',
    icon: (
      <>
        <rect x="8" y="2" width="8" height="20" rx="4" />
        <path d="M8 8h5M16 12h-5M8 16h5" />
      </>
    ),
  },
  {
    title: 'Heat & Mass Transfer',
    featured: ['conduction', 'convection', 'radiation', 'exchanger'],
    id: 'heat',
    scene: 'heat',
    lead: 'Conduction through walls, pipes and fins, transient heating, convection, radiation, heat exchangers and diffusion, with temperature and concentration profiles.',
    accent: 'var(--sig-alarm)',
    icon: (
      <>
        <path d="M4 20V8M9 20V4M14 20V10M19 20V6" />
        <path d="M2 20h20" />
      </>
    ),
  },
  {
    title: 'Electrical Circuits',
    featured: ['circuits', 'ee-ohm', 'ee-phasor', 'ee-transistor'],
    id: 'circuits',
    scene: 'circuits',
    lead: 'Electrical engineering from the ground up: animated explainers from Ohm’s law to the induction motor, and a circuit simulator that computes every node voltage and branch current.',
    accent: 'var(--sig-vapor)',
    icon: <path d="M2 12h4l2-5 3 10 3-10 3 10 2-5h3" />,
  },
  {
    title: 'Technical Mechanics',
    featured: ['beam', 'truss', 'mech-stress', 'mech-vibration'],
    id: 'mechanics',
    scene: 'mechanics',
    lead: 'Statics, strength of materials and dynamics: every topic as an interactive simulation with diagrams and the full solution path.',
    accent: 'var(--sig-heat)',
    icon: (
      <>
        <path d="M2 9h20" />
        <path d="M4 9l-2 5h4zM20 9l-2 5h4z" />
        <path d="M12 3v5m-2-2 2 2 2-2" />
      </>
    ),
  },
  {
    title: 'Control Engineering',
    featured: ['control-sim', 'control', 'bode', 'fourier'],
    id: 'control',
    scene: 'control',
    lead: 'Controllers and plants as blocks: block diagram reduction step by step, step response, Bode and Nyquist, stability, filter design and Fourier analysis.',
    accent: 'var(--sig-liquid)',
    icon: (
      <>
        <rect x="8" y="5" width="8" height="6" rx="1" />
        <path d="M2 8h6M16 8h6M19 8v9H5V8" />
      </>
    ),
  },
  {
    title: 'Thermodynamics',
    featured: ['cycles', 'steam', 'realgas', 'humidair'],
    id: 'thermo',
    scene: 'thermo',
    lead: 'Thermodynamics I and II: cycles in T,s and p,v diagrams with draggable state points, water and steam, real gases, mixtures and humid air.',
    accent: 'var(--sig-alarm)',
    icon: (
      <>
        <path d="M4 20V4M4 20h16" />
        <path d="M7 16c3-9 7-9 10 0" />
        <path d="M9 9h6v7H9z" />
      </>
    ),
  },
  {
    title: 'Fluid Mechanics',
    featured: ['pipe'],
    id: 'fluid',
    scene: 'fluid',
    lead: 'Pipe flow and Bernoulli lab: diameter, roughness and flow rate adjustable, Reynolds number and the switch between laminar and turbulent profile live, pressure loss and cavitation at constrictions.',
    accent: 'var(--sig-liquid)',
    icon: (
      <>
        <path d="M2 8h7l3 3h10M2 16h7l3-3h10" />
        <path d="M4 12h3M15 12h5" />
      </>
    ),
  },
  {
    title: 'Tools',
    featured: ['pilot-plant', 'formulas', 'units'],
    id: 'tools',
    scene: 'smoke',
    lead: 'The formulas behind the simulators in one searchable collection, and a unit converter for the quantities of the engineering lectures.',
    accent: 'var(--plant-300)',
    icon: (
      <>
        <path d="M4 4h16v16H4z" />
        <path d="M8 9h8M8 13h5M8 17h3" />
      </>
    ),
  },
];

/** fades and slides its children up from below the first time they scroll into view */
function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([en]) => {
        if (en?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        'transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100',
        className,
      )}
    >
      {children}
    </div>
  );
}

export default function HomePage() {
  const [hero, setHero] = useState<SceneId>('smoke');
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-2 pb-8 pt-2">
      {/* hero */}
      <section className="relative overflow-hidden rounded-[28px] border border-white/[0.06] bg-plant-950">
        <div className="absolute inset-0">
          <AnimatedCanvas key={hero} scene={hero} pointer="self" />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_center,rgb(var(--plant-950)/0.82)_0%,rgb(var(--plant-950)/0.6)_45%,transparent_100%)]" />
        <div className="pointer-events-none relative flex min-h-[460px] flex-col items-center justify-center gap-5 px-4 py-14 text-center md:min-h-[560px]">
          <p className="font-mono text-[11px] tracking-[0.35em] text-plant-300">{t('SIMULATE · SOLVE · UNDERSTAND')}</p>
          <h1 className="max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-plant-100 drop-shadow-[0_2px_20px_rgb(var(--plant-950))] sm:text-6xl md:text-7xl">
            {t('See engineering move.')}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-plant-200 drop-shadow-[0_1px_8px_rgb(var(--plant-950))] md:text-lg">
            {t('Interactive simulators for the core engineering lectures. Build the system, enter your values, and watch every result appear with the way it was calculated.')}
          </p>
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            <a href="#areas" className="rounded-full bg-plant-100 px-6 py-3 text-sm font-semibold text-plant-950 transition-transform hover:scale-[1.03]">
              {t('Explore the subjects')}
            </a>
            <button
              type="button"
              onClick={() => navigate('cycles')}
              className="rounded-full border border-white/[0.15] bg-plant-950/40 px-5 py-3 text-sm text-plant-100 backdrop-blur hover:border-white/[0.3]"
            >
              {t('Thermodynamics')}
            </button>
            <button
              type="button"
              onClick={() => navigate('circuits')}
              className="rounded-full border border-white/[0.15] bg-plant-950/40 px-5 py-3 text-sm text-plant-100 backdrop-blur hover:border-white/[0.3]"
            >
              {t('Circuit simulator')}
            </button>
          </div>
        </div>
        {/* subject chips: preview each subject's animation in the hero */}
        <div className="relative flex flex-wrap justify-center gap-1.5 px-4 pb-6">
          {AREAS.map((a) => (
            <button
              key={a.title}
              type="button"
              aria-pressed={hero === a.scene}
              onMouseEnter={() => setHero(a.scene)}
              onFocus={() => setHero(a.scene)}
              onClick={() => setHero(a.scene)}
              className={cn(
                'rounded-full border px-3 py-1 text-[11px] backdrop-blur transition-colors',
                hero === a.scene ? 'border-white/[0.35] bg-plant-100/15 text-plant-100' : 'border-white/[0.1] bg-plant-950/40 text-plant-300 hover:text-plant-100',
              )}
            >
              {t(a.title)}
            </button>
          ))}
        </div>
      </section>

      <div id="areas" className="grid scroll-mt-4 gap-3">
        {AREAS.map((a) => (
          <Reveal key={a.title} className="flex">
            <AreaCard a={a} />
          </Reveal>
        ))}
      </div>
      <Reveal>
        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 text-[11px] text-plant-500">
          <span>© 2026 Visingenium</span>
          <a
            href="https://www.apache.org/licenses/LICENSE-2.0"
            target="_blank"
            rel="noreferrer"
            className="text-plant-400 underline-offset-2 hover:text-signal-liquid hover:underline"
          >
            {t('Apache License 2.0')}
          </a>
          <a href={`${import.meta.env.BASE_URL}third-party-licenses.txt`} target="_blank" rel="noreferrer" className="text-plant-400 underline-offset-2 hover:text-signal-liquid hover:underline">
            {t('Third-party licenses')}
          </a>
          <span>{t('No tracking · your work stays in your browser')}</span>
          <button type="button" onClick={() => navigate('about')} className="text-plant-400 underline-offset-2 hover:text-signal-liquid hover:underline">
            {t('About')}
          </button>
          <button type="button" onClick={() => navigate('privacy')} className="text-plant-400 underline-offset-2 hover:text-signal-liquid hover:underline">
            {t('Privacy')}
          </button>
        </footer>
      </Reveal>
    </div>
  );
}

/** Subject card: animation on the left, text and main topics on the right; a click opens every topic. */
function AreaCard({ a }: { a: Area }) {
  const [open, setOpen] = useState(false);
  const all = NAV[a.id].flatMap((n) => ('items' in n ? n.items : [n]));
  // a featured topic inside a group (McCabe–Thiele in Distillation) brings its whole group
  const featured = [
    ...new Set(a.featured.map((r) => NAV[a.id].find((n) => ('items' in n ? n.items.some((i) => i.route === r) : n.route === r))).filter((n): n is NavItem | NavGroup => !!n)),
  ];
  const more = featured.length < NAV[a.id].length;
  return (
    <section
      onClick={(e) => more && !(e.target as HTMLElement).closest('button, a') && setOpen((o) => !o)}
      className={cn('glass flex w-full flex-col overflow-hidden md:flex-row', more && 'cursor-pointer')}
    >
      <div className="relative shrink-0 border-b border-white/[0.06] bg-plant-950 md:w-[38%] md:border-b-0 md:border-r">
        <div className="relative h-40 md:sticky md:top-0 md:h-72">
          <AnimatedCanvas scene={a.scene} fps={24} resolution={0.85} pointer="self" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-plant-900/60 via-transparent to-transparent md:bg-gradient-to-l" />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5 pt-4">
        <div className="mb-2 flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[0.1] bg-plant-950/70 backdrop-blur">
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-[1.5]" style={{ stroke: `rgb(${a.accent})` }} aria-hidden>
              {a.icon}
            </svg>
          </span>
          <h2 className="text-lg font-semibold text-plant-100">{t(a.title)}</h2>
        </div>
        <p className="mb-4 text-[12px] leading-relaxed text-plant-400">{t(a.lead)}</p>
        <ModuleList items={open ? NAV[a.id] : featured} />
        {more && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="mt-3 flex items-center gap-1.5 self-start rounded px-1 py-1 text-[12px] text-signal-liquid hover:underline"
          >
            {open ? t('Show fewer topics') : t('Show all {n} topics', { n: all.length })}
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
          </button>
        )}
      </div>
    </section>
  );
}
