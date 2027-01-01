import { useRef, useState } from 'react';
import type { SceneId } from '@/components/bg/scenes';
import { TopicInfo } from '@/components/InfoPopup';
import { Link } from '@/components/Link';
import { LaptopHero } from '@/components/home/LaptopHero';
import { topicsOf } from '@/content/nav';
import { MODULE_TEXT } from '@/content/modules';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';
import { type Section } from '@/lib/route';

interface Area {
  id: Section;
  title: string;
  scene: SceneId;
  lead: string;
}

const AREAS: Area[] = [
  {
    title: 'Thermal Separation',
    id: 'thermal',
    scene: 'separation',
    lead: 'Separating mixtures into their materials. Build a process on the flowsheet, then explore each step, from distillation to drying, where it is explained.',
  },
  {
    title: 'Heat & Mass Transfer',
    id: 'heat',
    scene: 'heat',
    lead: 'Conduction through walls, pipes and fins, transient heating, convection, radiation, heat exchangers and diffusion, with temperature and concentration profiles.',
  },
  {
    title: 'Electrical Circuits',
    id: 'circuits',
    scene: 'circuits',
    lead: 'Electrical engineering from the ground up: animated explainers from Ohm’s law to the induction motor, and a circuit simulator that computes every node voltage and branch current.',
  },
  {
    title: 'Technical Mechanics',
    id: 'mechanics',
    scene: 'mechanics',
    lead: 'Statics, strength of materials and dynamics: every topic as an interactive simulation with diagrams and the full solution path.',
  },
  {
    title: 'Control Engineering',
    id: 'control',
    scene: 'control',
    lead: 'Controllers and plants as blocks: block diagram reduction step by step, step response, Bode and Nyquist, stability, filter design and Fourier analysis.',
  },
  {
    title: 'Thermodynamics',
    id: 'thermo',
    scene: 'thermo',
    lead: 'Thermodynamics I and II: cycles in T,s and p,v diagrams with draggable state points, water and steam, real gases, mixtures and humid air.',
  },
  {
    title: 'Fluid Mechanics',
    id: 'fluid',
    scene: 'fluid',
    lead: 'Pipe flow and Bernoulli lab: diameter, roughness and flow rate adjustable, Reynolds number and the switch between laminar and turbulent profile live, pressure loss and cavitation at constrictions.',
  },
  {
    title: 'Chemistry',
    id: 'chemistry',
    scene: 'chemistry',
    lead: 'Balanced equations with amounts, redox reactions with their electrons, acids and bases with titration curves, galvanic cells and electrolysis, each with the way it was calculated.',
  },
  {
    title: 'Tools',
    id: 'tools',
    scene: 'smoke',
    lead: 'The formulas behind the simulators in one searchable collection, and a unit converter for the quantities of the engineering lectures.',
  },
];

export default function HomePage() {
  const [active, setActive] = useState<Section>('thermal');
  const area = AREAS.find((a) => a.id === active)!;
  const topics = topicsOf(active);
  // the laptop shows the subject pointed at, else the clicked one, else the logo
  const [preview, setPreview] = useState<SceneId | null>(null);
  const [pinned, setPinned] = useState<SceneId | null>(null);
  const subjects = useRef<HTMLDivElement>(null);
  const explore = () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    subjects.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <div className="home mx-auto max-w-6xl px-4 pb-8 sm:px-8">
      {/* hero: words on the left, the laptop on the right */}
      <section className="grid items-center gap-10 py-14 md:min-h-[520px] md:grid-cols-2 md:py-16">
        <div className="text-center md:text-left">
          <h1 className="text-4xl sm:text-5xl font-semibold leading-[1.05] tracking-tight text-plant-100 lg:text-6xl">{t('See engineering move.')}</h1>
          <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-plant-400 md:mx-0 md:text-lg">
            {t('Interactive simulators for the core engineering lectures. Build the system, enter your values, and watch every result appear with the way it was calculated.')}
          </p>
          <button type="button" onClick={explore} className="mt-8 rounded-full bg-plant-100 px-6 py-3 text-sm font-medium text-plant-900 transition-opacity hover:opacity-85">
            {t('Explore the subjects')}
          </button>
        </div>
        <LaptopHero scene={preview ?? pinned} />
      </section>

      <div ref={subjects} onMouseLeave={() => setPreview(null)} role="group" aria-label={t('Section')} className="scroll-mt-6 flex flex-wrap justify-center gap-2">
        {AREAS.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={active === a.id}
            onClick={() => {
              setActive(a.id);
              setPinned(a.scene);
            }}
            onMouseEnter={() => setPreview(a.scene)}
            onFocus={() => setPreview(a.scene)}
            onBlur={() => setPreview(null)}
            className={cn(
              'rounded-full border px-4 py-2 text-[13px] transition-colors',
              active === a.id ? 'border-plant-100 bg-plant-100 text-plant-900' : 'border-white/[0.14] text-plant-300 hover:border-white/[0.4] hover:text-plant-100',
            )}
          >
            {t(a.title)}
          </button>
        ))}
      </div>

      {/* chosen subject: description and topics */}
      <section className="mx-auto max-w-3xl py-14 text-center md:min-h-[360px]">
        <div aria-live="polite">
          <h2 className="text-3xl font-semibold tracking-tight text-plant-100 lg:text-5xl">{t(area.title)}</h2>
          <p className="mt-4 text-base leading-relaxed text-plant-400 md:text-lg">{t(area.lead)}</p>
          <ul className="mt-8 flex flex-wrap justify-center gap-2">
            {topics.map((m) => {
              const short = MODULE_TEXT[m.route]?.short;
              return (
                <li key={m.route} className="flex items-center rounded-full border border-white/[0.14] transition-colors hover:border-white/[0.4]">
                  <Link
                    route={m.route}
                    title={short && t(short)}
                    className="flex items-center rounded-full py-2 pl-4 pr-2 text-[13px] text-plant-100"
                  >
                    {t(m.label)}
                  </Link>
                  <TopicInfo route={m.route} label={m.label} className="mr-2 text-plant-400" />
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* a scroll-reveal wrapper never fired here: the footer is at the very end of the page */}
      <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 text-[11px] text-plant-500">
        <span>© 2026 Visingenium</span>
        <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noreferrer" className="text-plant-400 underline-offset-2 hover:text-signal-brand hover:underline">
          {t('Apache License 2.0')}
        </a>
        <a href={`${import.meta.env.BASE_URL}third-party-licenses.txt`} target="_blank" rel="noreferrer" className="text-plant-400 underline-offset-2 hover:text-signal-brand hover:underline">
          {t('Third-party licenses')}
        </a>
        <span>{t('No cookies. Your work stays in your browser.')}</span>
        <Link route="about" className="text-plant-400 underline-offset-2 hover:text-signal-brand hover:underline">
          {t('About')}
        </Link>
        <Link route="privacy" className="text-plant-400 underline-offset-2 hover:text-signal-brand hover:underline">
          {t('Privacy')}
        </Link>
      </footer>
    </div>
  );
}
