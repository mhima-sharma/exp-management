import { createHash } from 'node:crypto';
import { q } from './db.js';
import { saveTxn } from './routes/transactions.js';
import { notifyIf } from './notify.js';

const fmt = (d) => d.toISOString().slice(0, 10);
export function nextDate(iso, freq) {
  const [y, m, day] = iso.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1, day));
  if (freq === 'daily') d.setUTCDate(d.getUTCDate() + 1);
  else if (freq === 'weekly') d.setUTCDate(d.getUTCDate() + 7);
  else {
    const months = freq === 'monthly' ? 1 : 12;
    const t = new Date(Date.UTC(y, m - 1 + months, 1));
    const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
    t.setUTCDate(Math.min(day, last)); // Jan 31 -> Feb 28
    return fmt(t);
  }
  return fmt(d);
}

// Deterministic client_txn_id per (rule, date): the unique key makes re-runs harmless (no duplicates).
const occurrenceId = (rid, date) => {
  const h = createHash('sha256').update(rid + date).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
};

async function runRule(r) {
  const today = new Date().toLocaleDateString('en-CA');
  let next = r.next_run_date, n = 0;
  while (next <= today && n++ < 366) {
    const saved = await saveTxn(r.user_id, {
      client_txn_id: occurrenceId(r.id, next), type: r.type, wallet_id: r.wallet_id, category_id: r.category_id,
      title: r.title, amount: r.amount, txn_date: next, payment_method: null, recurring_id: r.id,
    });
    // Tell the user only for today's posting (never for old catch-up entries) and only the first time.
    if (!saved.duplicate && next === today) {
      const amt = '₹' + Number(r.amount).toLocaleString('en-IN');
      notifyIf(r.user_id, 'recurring_reminders', { type: 'recurring', title: `${r.title} added`, body: `${amt} ${r.type === 'income' ? 'received' : 'paid'} — added to your transactions today.`, dedupeKey: `rec-posted:${r.id}:${next}` })
        .catch((e) => console.error('recurring notify failed', e.message));
    }
    next = nextDate(next, r.frequency);
    await q('UPDATE recurring_transactions SET next_run_date=? WHERE id=?', [next, r.id]);
  }
}

export async function generateDueFor(userId) {
  const rules = await q('SELECT * FROM recurring_transactions WHERE active=1 AND next_run_date<=CURDATE() AND user_id=?', [userId]);
  for (const r of rules) await runRule(r).catch((e) => console.error('recurring failed', r.id, e.message));
}

export async function generateAllDue() {
  const rules = await q('SELECT * FROM recurring_transactions WHERE active=1 AND next_run_date<=CURDATE()');
  for (const r of rules) await runRule(r).catch((e) => console.error('recurring failed', r.id, e.message));
}
