import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { q } from '../db.js';
import { getPrefs, pushEnabled } from '../notify.js';

const r = Router();
r.get('/', async (req, res) => {
  const items = await q('SELECT id,type,title,body,read_at,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50', [req.userId]);
  const [{ n }] = await q('SELECT COUNT(*) n FROM notifications WHERE user_id=? AND read_at IS NULL', [req.userId]);
  res.json({ unread: n, items });
});
r.post('/read-all', async (req, res) => { await q('UPDATE notifications SET read_at=NOW() WHERE user_id=? AND read_at IS NULL', [req.userId]); res.json({ ok: true }); });

r.get('/prefs', async (req, res) => res.json({ ...(await getPrefs(req.userId)), push_available: pushEnabled(), vapid_public_key: process.env.VAPID_PUBLIC_KEY || null }));
r.put('/prefs', async (req, res) => {
  const d = z.object({ budget_alerts: z.boolean(), push_enabled: z.boolean(), recurring_reminders: z.boolean(), monthly_summary: z.boolean(), sync_status: z.boolean(), daily_reminder: z.boolean().optional() }).parse(req.body);
  // Older cached app versions don't send daily_reminder: keep whatever the user had.
  const daily = d.daily_reminder ?? !!(await getPrefs(req.userId)).daily_reminder;
  await q(`INSERT INTO notification_prefs (user_id,budget_alerts,push_enabled,recurring_reminders,monthly_summary,sync_status,daily_reminder) VALUES (?,?,?,?,?,?,?)
           ON DUPLICATE KEY UPDATE budget_alerts=VALUES(budget_alerts), push_enabled=VALUES(push_enabled),
           recurring_reminders=VALUES(recurring_reminders), monthly_summary=VALUES(monthly_summary), sync_status=VALUES(sync_status), daily_reminder=VALUES(daily_reminder)`,
    [req.userId, +d.budget_alerts, +d.push_enabled, +d.recurring_reminders, +d.monthly_summary, +d.sync_status, +daily]);
  res.json({ ok: true });
});

r.post('/subscribe', async (req, res) => {
  const sub = z.object({ endpoint: z.string().url().max(500), keys: z.object({ p256dh: z.string(), auth: z.string() }) }).passthrough().parse(req.body);
  await q('DELETE FROM push_subscriptions WHERE endpoint=?', [sub.endpoint]);
  await q('INSERT INTO push_subscriptions (id,user_id,endpoint,payload) VALUES (?,?,?,?)', [randomUUID(), req.userId, sub.endpoint, JSON.stringify(sub)]);
  res.status(201).json({ ok: true });
});
export default r;
