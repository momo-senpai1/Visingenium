import { useState, type FormEvent } from 'react';
import { Turnstile, TURNSTILE_KEY } from '@/components/Turnstile';
import { t } from '@/i18n';

type State = 'idle' | 'sending' | 'sent' | 'invalid' | 'unverified' | 'failed';

const field = 'mt-1 w-full rounded-md border border-white/[0.1] bg-plant-950/60 px-3 py-2 text-sm text-plant-100 outline-none placeholder:text-plant-500 focus:border-signal-liquid/60';

export function ContactForm() {
  const [state, setState] = useState<State>('idle');
  // a token works only once: a new key gives a fresh check after every attempt
  const [attempt, setAttempt] = useState(0);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setState('sending');
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (r.ok) {
        form.reset();
        setState('sent');
      } else setState(r.status === 400 ? 'invalid' : r.status === 403 ? 'unverified' : 'failed');
    } catch {
      setState('failed');
    }
    setAttempt((n) => n + 1);
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-[12px] text-plant-300">
        {t('Your email')}
        <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder="name@example.com" className={field} />
      </label>
      <label className="block text-[12px] text-plant-300">
        {t('Subject')}
        <input name="subject" required maxLength={150} className={field} />
      </label>
      <label className="block text-[12px] text-plant-300">
        {t('Message')}
        <textarea name="message" required minLength={5} maxLength={5000} rows={6} className={field} />
      </label>
      {/* spam trap: hidden from people and screen readers, bots fill it in */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" />
      {TURNSTILE_KEY && <Turnstile key={attempt} />}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={state === 'sending'} className="rounded-full bg-plant-100 px-5 py-2 text-sm font-semibold text-plant-950 transition-opacity disabled:opacity-60">
          {state === 'sending' ? t('Sending…') : t('Send message')}
        </button>
        <p role="status" className="text-[12px]">
          {state === 'sent' && <span className="text-signal-ok">{t('Thank you! Your message has been sent.')}</span>}
          {state === 'invalid' && <span className="text-signal-alarm">{t('Please check your email address and write a subject and a few words.')}</span>}
          {state === 'unverified' && <span className="text-signal-alarm">{t('Please complete the human check and send again.')}</span>}
          {state === 'failed' && <span className="text-signal-alarm">{t('The message could not be sent. Please try again later.')}</span>}
        </p>
      </div>
    </form>
  );
}
