import { Link } from '@/components/Link';
import { t } from '@/i18n';

/** First name shown under "Who I am" (empty: the greeting is left out). */
const NAME = '';

export default function AboutPage() {
  const P = ({ children }: { children: string }) => <p className="text-sm leading-relaxed text-plant-300">{t(children)}</p>;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-semibold text-plant-100">{t('About')}</h1>
      <section className="space-y-3 border-t border-white/[0.08] pt-6">
        <h2 className="text-base font-semibold text-plant-100">{t('Who I am')}</h2>
        {NAME && <p className="text-sm leading-relaxed text-plant-300">{t("Hi, I'm {name}.", { name: NAME })}</p>}
        <P>Visingenium is for engineering students who have the formula but cannot picture what it does.</P>
        <P>
          I built Visingenium to make the core engineering lectures easier to understand. Instead of static diagrams in a script, you change the values yourself and watch the result and the way it is
          calculated update at once.
        </P>
      </section>
      <section className="space-y-3 border-t border-white/[0.08] pt-6">
        <h2 className="text-base font-semibold text-plant-100">{t('The project')}</h2>
        <P>
          Visingenium is a collection of interactive simulators for thermal separation, heat and mass transfer, electrical circuits, technical mechanics, control engineering, thermodynamics and fluid
          mechanics.
        </P>
        <P>It is free and runs completely in your browser: no account, no installation, and everything you build stays on your device.</P>
      </section>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link route="contact" className="inline-block rounded-full bg-plant-100 px-5 py-2 text-sm font-semibold text-plant-950">
          {t('Contact')}
        </Link>
        <Link route="home" className="text-sm text-signal-liquid hover:underline">
          {t('Back to the start page')}
        </Link>
      </div>
    </div>
  );
}
