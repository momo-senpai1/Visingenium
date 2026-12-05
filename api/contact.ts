/**
 * Contact form endpoint (Vercel function, POST /api/contact).
 * Sends the visitor's message through the site's Gmail account, so no address appears on the website.
 * Vercel environment variables: GMAIL_USER, GMAIL_APP_PASSWORD, optional CONTACT_TO (default info@visingenium.de),
 * optional TURNSTILE_SECRET_KEY (turns the human check on; the site then needs VITE_TURNSTILE_SITE_KEY at build time).
 */
import nodemailer from 'nodemailer';

interface Req {
  method?: string;
  body?: unknown;
}
interface Res {
  status(code: number): Res;
  json(body: unknown): void;
  setHeader(name: string, value: string): void;
}

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

function fields(body: unknown): Record<string, unknown> {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

/** Asks Cloudflare whether the token of the human check is genuine. */
async function isHuman(secret: string, token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
    });
    return ((await r.json()) as { success?: boolean }).success === true;
  } catch (err) {
    console.error('contact: human check unreachable', err);
    return false;
  }
}

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method' });
  }
  const b = fields(req.body);
  const str = (k: string) => (typeof b[k] === 'string' ? (b[k] as string).trim() : '');
  const email = str('email');
  const subject = str('subject').replace(/[\r\n]+/g, ' ');
  const message = str('message');

  // spam trap: the field is invisible to people, bots fill it in
  if (str('website')) return res.status(200).json({ ok: true });
  if (!EMAIL.test(email) || email.length > 200 || !subject || subject.length > 150 || message.length < 5 || message.length > 5000) {
    return res.status(400).json({ error: 'invalid' });
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (secret && !(await isHuman(secret, str('cf-turnstile-response')))) return res.status(403).json({ error: 'human check' });

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return res.status(500).json({ error: 'not configured' });

  try {
    await nodemailer.createTransport({ service: 'gmail', auth: { user, pass } }).sendMail({
      from: { name: 'Visingenium contact form', address: user },
      to: process.env.CONTACT_TO || 'info@visingenium.de',
      replyTo: email,
      subject: `[Visingenium] ${subject}`,
      text: `From: ${email}\n\n${message}`,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    // Gmail's reason (e.g. EAUTH 535 = wrong user or app password) goes to the Vercel logs; no secrets are logged
    const e = err as { code?: string; responseCode?: number; response?: string };
    console.error('contact: send failed', e.code, e.responseCode, e.response);
    return res.status(502).json({ error: 'send failed', code: e.code ?? 'unknown' });
  }
}
