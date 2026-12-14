import { Link } from '@/components/Link';
import { t } from '@/i18n';

export default function PrivacyPage() {
  const P = ({ children }: { children: string }) => <p className="text-sm leading-relaxed text-plant-300">{t(children)}</p>;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-semibold text-plant-100">{t('Privacy')}</h1>
      <section className="space-y-3 border-t border-white/[0.08] pt-6">
        <h2 className="text-base font-semibold text-plant-100">{t('In short')}</h2>
        <P>No cookies, no accounts, no advertising. Anonymous visitor statistics are collected with Vercel Web Analytics. Fonts and all program code are delivered by this site itself. The one third-party exception on the contact form is the human check.</P>
        <P>Everything you build (flowsheets, circuits, block diagrams, saved sheets, language and theme) is stored only in your browser (local storage). It never leaves your device unless you export a file yourself.</P>
      </section>
      <section className="space-y-3 border-t border-white/[0.08] pt-6">
        <h2 className="text-base font-semibold text-plant-100">{t('Hosting')}</h2>
        <P>The site is a static website. The hosting provider that delivers the files (e.g. GitHub Pages or Vercel) technically processes your IP address and may keep server logs for operation and security; see the provider's privacy policy.</P>
      </section>
      <section className="space-y-3 border-t border-white/[0.08] pt-6">
        <h2 className="text-base font-semibold text-plant-100">{t('Visitor statistics')}</h2>
        <P>This site uses Vercel Web Analytics to count visits. It records the page viewed, the referring site, the approximate country and the type of device and browser. It sets no cookies and does not follow you across other websites.</P>
      </section>
      <section className="space-y-3 border-t border-white/[0.08] pt-6">
        <h2 className="text-base font-semibold text-plant-100">{t('Contact form')}</h2>
        <P>If you send a message with the contact form on the About page, your email address, the subject and the message are sent to this site's server and delivered to the operator by email through Google's Gmail service. They are used only to answer you and are not stored on the website. To block spam, the form may show a human check by Cloudflare Turnstile, which then processes technical data such as your IP address and browser details.</P>
      </section>
      <section className="space-y-3 border-t border-white/[0.08] pt-6">
        <h2 className="text-base font-semibold text-plant-100">{t('Your data, your control')}</h2>
        <P>Clearing the browser data for this site deletes everything stored locally — export sheets you want to keep ("My sheets" → "Export file").</P>
      </section>
      <Link route="home" className="text-sm text-signal-liquid hover:underline">
        {t('Back to the start page')}
      </Link>
    </div>
  );
}
