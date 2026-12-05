import { useEffect, useRef } from 'react';

/** Public site key of the Cloudflare Turnstile human check; empty: the check is off. */
export const TURNSTILE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '';

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface Api {
  render(el: HTMLElement, options: { sitekey: string; theme: 'auto' }): string;
  remove(id: string): void;
}
const api = () => (window as unknown as { turnstile?: Api }).turnstile;

/** Loaded only where the check is shown. It adds the token to the surrounding form as "cf-turnstile-response". */
export function Turnstile() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined;
    const render = () => {
      const turnstile = api();
      if (turnstile && ref.current && id === undefined) id = turnstile.render(ref.current, { sitekey: TURNSTILE_KEY, theme: 'auto' });
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', render);
    render();
    return () => {
      script.removeEventListener('load', render);
      if (id !== undefined) api()?.remove(id);
    };
  }, []);
  return <div ref={ref} />;
}
