import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { q } from '../db.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { issueOtp, verifyOtp } from '../otp.js';

const r = Router();
const reg = z.object({ name: z.string().min(1).max(100), email: z.string().email(), password: z.string().min(8), otp: z.string().length(6) });

// Step 1: send a code. 'login' answers ok even for unknown emails (no account enumeration).
r.post('/otp/request', async (req, res) => {
  const { email: e, purpose } = z.object({ email: z.string().email(), purpose: z.enum(['register', 'login']) }).parse(req.body);
  const email = e.toLowerCase();
  const [u] = await q('SELECT id FROM users WHERE email=?', [email]);
  if (purpose === 'register' && u) return res.status(409).json({ error: 'Email already registered. Please log in.' });
  if (purpose === 'login' && !u) return res.json({ ok: true });
  await issueOtp(email, purpose);
  res.json({ ok: true });
});

// Passwordless login (also replaces "forgot password").
r.post('/login-otp', async (req, res) => {
  const email = String(req.body.email || '').toLowerCase();
  await verifyOtp(email, 'login', req.body.otp);
  const [u] = await q('SELECT id,name,email FROM users WHERE email=?', [email]);
  if (!u) return res.status(400).json({ error: 'Invalid or expired code' });
  res.json({ token: signToken(u), user: u });
});

r.post('/register', async (req, res) => {
  const p = reg.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0].message });
  const email = p.data.email.toLowerCase();
  await verifyOtp(email, 'register', p.data.otp);
  if ((await q('SELECT id FROM users WHERE email=?', [email])).length)
    return res.status(409).json({ error: 'Email already registered' });
  const id = randomUUID();
  await q('INSERT INTO users (id,name,email,password_hash) VALUES (?,?,?,?)',
    [id, p.data.name, email, await bcrypt.hash(p.data.password, 10)]);
  await q("INSERT INTO wallets (id,user_id,name,type) VALUES (?,?,'Cash','cash')", [randomUUID(), id]);
  res.status(201).json({ token: signToken({ id }), user: { id, name: p.data.name, email } });
});

r.post('/login', async (req, res) => {
  const email = String(req.body.email || '').toLowerCase();
  const [u] = await q('SELECT * FROM users WHERE email=?', [email]);
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.password_hash)))
    return res.status(401).json({ error: 'Invalid email or password' });
  res.json({ token: signToken(u), user: { id: u.id, name: u.name, email: u.email } });
});

// LOCAL DEV ONLY: skip OTP/password. Needs DEV_BYPASS=true, never in production, and only from this machine.
r.post('/dev-login', async (req, res) => {
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  if (process.env.DEV_BYPASS !== 'true' || process.env.NODE_ENV === 'production' || !local)
    return res.status(404).json({ error: 'Not found' });
  const email = 'demo@local.test';
  let [u] = await q('SELECT id,name,email FROM users WHERE email=?', [email]);
  if (!u) {
    const id = randomUUID();
    await q('INSERT INTO users (id,name,email,password_hash) VALUES (?,?,?,?)', [id, 'Demo User', email, await bcrypt.hash(randomUUID(), 10)]);
    await q("INSERT INTO wallets (id,user_id,name,type) VALUES (?,?,'Cash','cash')", [randomUUID(), id]);
    u = { id, name: 'Demo User', email };
  }
  res.json({ token: signToken(u), user: u });
});

r.get('/me', requireAuth, async (req, res) => {
  const [u] = await q('SELECT id,name,email FROM users WHERE id=?', [req.userId]);
  res.json(u);
});

r.put('/me', requireAuth, async (req, res) => {
  const name = z.string().min(1).max(100).parse(req.body.name);
  await q('UPDATE users SET name=? WHERE id=?', [name, req.userId]);
  res.json({ ok: true });
});

r.post('/change-password', requireAuth, async (req, res) => {
  const { current, next } = req.body;
  const [u] = await q('SELECT password_hash FROM users WHERE id=?', [req.userId]);
  if (!(await bcrypt.compare(String(current || ''), u.password_hash)) || String(next || '').length < 8)
    return res.status(400).json({ error: 'Invalid current password or new password too short' });
  await q('UPDATE users SET password_hash=? WHERE id=?', [await bcrypt.hash(next, 10), req.userId]);
  res.json({ ok: true });
});

export default r;
