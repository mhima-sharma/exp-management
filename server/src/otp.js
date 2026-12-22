import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { q } from './db.js';

const TTL_MIN = 10, MAX_ATTEMPTS = 5, RESEND_COOLDOWN_SEC = 60;
const hash = (email, purpose, code) =>
  createHmac('sha256', process.env.JWT_SECRET).update(`${email}|${purpose}|${code}`).digest('hex');

const transporter = process.env.SMTP_HOST ? nodemailer.createTransport({
  host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_PORT === '465',
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
}) : null;

// "Name <a@b.com>" or "a@b.com" -> { name, email }
function parseFrom(v) {
  const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(v || '');
  return m ? { name: m[1].trim() || 'ExpenseHub', email: m[2].trim() } : { name: 'ExpenseHub', email: String(v || '').trim() };
}

// Hosts like Render's free plan block SMTP ports; these two send over HTTPS (port 443) instead.
async function sendViaBrevo(to, subject, text) {
  const from = parseFrom(process.env.MAIL_FROM);
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: from, to: [{ email: to }], subject, textContent: text }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error('Brevo API ' + r.status + ': ' + (await r.text()).slice(0, 200));
}

async function sendViaRelay(to, subject, text) {
  const r = await fetch(process.env.MAIL_RELAY_URL, {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=utf-8' }, // text/plain avoids a CORS-style preflight on Apps Script
    body: JSON.stringify({ secret: process.env.MAIL_RELAY_SECRET, to, subject, text }),
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  const out = (await r.text()).trim();
  if (!r.ok || out !== 'ok') throw new Error('Mail relay failed: ' + r.status + ' ' + out.slice(0, 120));
}

async function sendMail(to, code, purpose) {
  const what = purpose === 'register' ? 'verify your email' : 'log in';
  const subject = `Your ExpenseHub code: ${code}`;
  const text = `Use ${code} to ${what}. It expires in ${TTL_MIN} minutes. If you did not request this, ignore this email.`;
  if (process.env.BREVO_API_KEY) return sendViaBrevo(to, subject, text);
  if (process.env.MAIL_RELAY_URL) return sendViaRelay(to, subject, text);
  if (!transporter) { console.log(`[DEV] OTP for ${to}: ${code}`); return; } // nothing configured
  await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
}

export async function issueOtp(email, purpose) {
  const [recent] = await q('SELECT COUNT(*) n FROM email_otps WHERE email=? AND purpose=? AND created_at > DATE_SUB(NOW(), INTERVAL ? SECOND)', [email, purpose, RESEND_COOLDOWN_SEC]);
  if (recent.n) throw Object.assign(new Error(`Wait ${RESEND_COOLDOWN_SEC}s before requesting another code`), { status: 429 });
  const [hourly] = await q('SELECT COUNT(*) n FROM email_otps WHERE email=? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)', [email]);
  if (hourly.n >= 5) throw Object.assign(new Error('Too many codes requested. Try again later'), { status: 429 });
  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  await q('INSERT INTO email_otps (id,email,purpose,code_hash,expires_at) VALUES (?,?,?,?,DATE_ADD(NOW(), INTERVAL ? MINUTE))',
    [randomUUID(), email, purpose, hash(email, purpose, code), TTL_MIN]);
  await sendMail(email, code, purpose);
}

// Verifies the latest unused code; single-use, max 5 wrong attempts.
export async function verifyOtp(email, purpose, code) {
  const bad = () => Object.assign(new Error('Invalid or expired code'), { status: 400 });
  const [o] = await q('SELECT * FROM email_otps WHERE email=? AND purpose=? AND used_at IS NULL AND expires_at>NOW() ORDER BY created_at DESC LIMIT 1', [email, purpose]);
  if (!o || o.attempts >= MAX_ATTEMPTS) throw bad();
  const ok = timingSafeEqual(Buffer.from(o.code_hash), Buffer.from(hash(email, purpose, String(code || ''))));
  if (!ok) { await q('UPDATE email_otps SET attempts=attempts+1 WHERE id=?', [o.id]); throw bad(); }
  const r = await q('UPDATE email_otps SET used_at=NOW() WHERE id=? AND used_at IS NULL', [o.id]);
  if (!r.affectedRows) throw bad();
}
