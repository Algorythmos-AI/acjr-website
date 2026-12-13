// Contact form relay: the site's own form posts here, and the message is sent through ACJR's
// Zoho Mail account (EU data centre) to the association's inbox. No third-party form service.
//
// Environment (Vercel → Settings → Environment Variables):
//   ZOHO_SMTP_USER  the Zoho mailbox that owns the contact@acjr.org alias (it signs in to SMTP)
//   ZOHO_SMTP_PASS  an app-specific password for that mailbox (never the account password)
//   CONTACT_TO      optional, defaults to contact@acjr.org
// Without the two ZOHO_ variables the endpoint answers 503 and sends nothing.
//
// Privacy: message contents are never logged. Only an outcome and an error code are.
import nodemailer from 'nodemailer';

const FROM = 'contact@acjr.org';
const LANGS = new Set(['fr', 'en', 'ar']);
const LIMITS = { name: 120, email: 254, subject: 120, message: 10000 };
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

// Best-effort flood guard per warm instance; the honeypot and origin check do most of the work.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();

/** Removes line breaks and control characters, so no value can add an email header. */
const oneLine = (value) => value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim();
const field = (data, name) => (typeof data.get(name) === 'string' ? data.get(name) : '');

function tooMany(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

/**
 * JavaScript submissions ask for JSON; a plain HTML post (no JS) gets a 303 back to the
 * contact page, where an anchor shows the result.
 */
function reply(request, lang, ok, status) {
  if ((request.headers.get('accept') ?? '').includes('application/json')) {
    return Response.json({ ok }, { status, headers: { 'Cache-Control': 'no-store' } });
  }
  const page = `/${LANGS.has(lang) ? lang : 'fr'}/contact/#${ok ? 'form-sent' : 'form-failed'}`;
  return new Response(null, { status: 303, headers: { Location: page, 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  // Accept posts from this site only. The contact page sends no referrer, so a same-site
  // form post may carry "Origin: null"; any other site's origin is refused.
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (origin && origin !== 'null' && new URL(origin).host !== host) {
    return Response.json({ ok: false }, { status: 403 });
  }

  let data;
  try {
    data = await request.formData();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  const lang = field(data, 'language');

  // Honeypot: bots fill the hidden field. Pretend success so they learn nothing.
  if (field(data, '_gotcha')) return reply(request, lang, true, 200);

  const name = oneLine(field(data, 'name'));
  const email = oneLine(field(data, 'email'));
  const subject = oneLine(field(data, 'subject'));
  const message = field(data, 'message').trim();
  const consent = field(data, 'consent') === 'yes';
  const valid =
    name && name.length <= LIMITS.name &&
    EMAIL.test(email) && email.length <= LIMITS.email &&
    subject.length <= LIMITS.subject &&
    message && message.length <= LIMITS.message &&
    consent && LANGS.has(lang);
  if (!valid) return reply(request, lang, false, 400);

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) return reply(request, lang, false, 429);

  const user = process.env.ZOHO_SMTP_USER;
  const pass = process.env.ZOHO_SMTP_PASS;
  if (!user || !pass) {
    console.error('contact: ZOHO_SMTP_USER or ZOHO_SMTP_PASS is not set');
    return reply(request, lang, false, 503);
  }

  const to = process.env.CONTACT_TO || FROM;
  const transport = nodemailer.createTransport({
    host: 'smtp.zoho.eu',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  try {
    await transport.sendMail({
      from: { name: 'ACJR – formulaire du site', address: FROM },
      to,
      // Replying in the inbox answers the visitor directly. The visitor is never the sender,
      // so SPF and DKIM stay aligned with acjr.org.
      replyTo: { name, address: email },
      subject: `[acjr.org] ${subject || 'Message'} – ${name}`,
      text: [
        `Nom / Name: ${name}`,
        `E-mail: ${email}`,
        `Objet / Subject: ${subject || '-'}`,
        `Langue / Language: ${lang}`,
        '',
        message,
        '',
        '--',
        'Envoyé depuis le formulaire de contact de www.acjr.org. Répondre à ce message écrit à l’expéditeur.',
      ].join('\n'),
    });
  } catch (error) {
    console.error('contact: send failed', error?.code ?? 'unknown', error?.responseCode ?? '');
    return reply(request, lang, false, 502);
  }

  return reply(request, lang, true, 200);
}
