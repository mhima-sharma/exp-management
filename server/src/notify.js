import { randomUUID } from 'node:crypto';
import * as webpush from 'web-push';
import { q } from './db.js';

const pushOn = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (pushOn) webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

export const pushEnabled = () => pushOn;

export async function getPrefs(userId) {
  const [p] = await q('SELECT budget_alerts,push_enabled,recurring_reminders,monthly_summary,sync_status,daily_reminder FROM notification_prefs WHERE user_id=?', [userId]);
  return p || { budget_alerts: 1, push_enabled: 1, recurring_reminders: 1, monthly_summary: 1, sync_status: 1, daily_reminder: 1 };
}

// dedupe_key makes each alert fire once (unique per user); returns false if it already existed.
export async function notify(userId, { type, title, body, dedupeKey }) {
  const r = await q('INSERT IGNORE INTO notifications (id,user_id,type,title,body,dedupe_key) VALUES (?,?,?,?,?,?)',
    [randomUUID(), userId, type, title, body, dedupeKey]);
  if (!r.affectedRows) return false;
  if (pushOn && (await getPrefs(userId)).push_enabled) {
    const subs = await q('SELECT id,payload FROM push_subscriptions WHERE user_id=?', [userId]);
    for (const s of subs) {
      webpush.sendNotification(JSON.parse(s.payload), JSON.stringify({ title, body })).catch(async (e) => {
        if (e.statusCode === 404 || e.statusCode === 410) await q('DELETE FROM push_subscriptions WHERE id=?', [s.id]); // expired
      });
    }
  }
  return true;
}

const inr = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

// Called after an expense is saved: warns at 80% and 100% of any budget that applies (overall or that category).
export async function checkBudgets(userId, categoryId, txnDate) {
  if (!(await getPrefs(userId)).budget_alerts) return;
  const month = txnDate.slice(0, 7);
  const budgets = await q(`SELECT b.id,b.amount,b.category_id,c.name cname,
      COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id=b.user_id AND t.type='expense' AND t.deleted_at IS NULL
        AND DATE_FORMAT(t.txn_date,'%Y-%m')=b.month AND (b.category_id IS NULL OR t.category_id=b.category_id)),0) spent
    FROM budgets b LEFT JOIN categories c ON c.id=b.category_id
    WHERE b.user_id=? AND b.month=? AND (b.category_id IS NULL OR b.category_id=?)`, [userId, month, categoryId]);
  for (const b of budgets) {
    const pct = (Number(b.spent) / Number(b.amount)) * 100;
    const label = b.cname ? `${b.cname} budget` : 'Monthly budget';
    for (const th of [100, 80]) {
      if (pct >= th) {
        await notify(userId, {
          type: 'budget', dedupeKey: `budget:${b.id}:${month}:${th}`,
          title: th === 100 ? `${label} exceeded` : `${label} at 80%`,
          body: `You've spent ${inr(b.spent)} of ${inr(b.amount)} (${Math.round(pct)}%) for ${month}.`,
        });
        break; // only the highest threshold crossed
      }
    }
  }
}

// Like notify(), but only when the user has that preference switched on.
export async function notifyIf(userId, prefKey, payload) {
  if (!(await getPrefs(userId))[prefKey]) return false;
  return notify(userId, payload);
}
