import { Link } from '@/components/Link';
import { ContactForm } from '@/components/ContactForm';
import { t } from '@/i18n';

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-10">
      <h1 className="text-2xl font-semibold text-plant-100">{t('Contact')}</h1>
      <section className="glass space-y-3 p-5">
        <p className="text-sm leading-relaxed text-plant-300">{t('Questions, ideas or found a mistake? Write me a message.')}</p>
        <ContactForm />
      </section>
      <Link route="home" className="text-sm text-signal-liquid hover:underline">
        ← {t('Back to the start page')}
      </Link>
    </div>
  );
}
