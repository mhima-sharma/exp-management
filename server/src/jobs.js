import { q } from './db.js';
import { getPrefs, notifyIf } from './notify.js';
import { generateAllDue } from './recurring.js';

// Reminders and summaries are sent from this hour (server local time) so nobody is pinged at 12:05 am.
// Each one is deduplicated in the notifications table, so running hourly never sends twice.
const SEND_FROM_HOUR = Number(process.env.REMINDER_HOUR ?? 9);

// One nudge per day, at 7 pm by default (server TZ), caught up until 10 pm if the server was asleep at 7.
const DAILY_HOUR = Number(process.env.DAILY_REMINDER_HOUR ?? 19);
const DAILY_UNTIL_HOUR = 22;

const cents = (v) => Math.round(Number(v) * 100);
export const inr = (c) => '₹' + (c / 100).toLocaleString('en-IN', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function monthBounds(d) {
  const start = new Date(d.getFullYear(), d.getMonth(), 1), end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return { month: ymd(start).slice(0, 7), start: ymd(start), end: ymd(end) };
}

export function reminderMessage({ title, amount, type }) {
  const a = inr(cents(amount));
  return type === 'income'
    ? { title: `${title} expected tomorrow`, body: `${a} is scheduled to be added as income tomorrow.` }
    : { title: `${title} due tomorrow`, body: `${a} will be added to your expenses tomorrow.` };
}

export function summaryMessage({ label, income, expense, top, budgetsTotal = 0, budgetsOver = 0 }) {
  const net = income - expense;
  const parts = [`Income ${inr(income)}, spent ${inr(expense)}.`];
  parts.push(net >= 0 ? `You saved ${inr(net)}.` : `You overspent by ${inr(-net)}.`);
  if (top) parts.push(`Top spend: ${top.name} (${inr(top.total)}).`);
  if (budgetsTotal) parts.push(budgetsOver ? `${budgetsOver} of ${budgetsTotal} budgets exceeded.` : `All ${budgetsTotal} budgets on track.`);
  return { title: `Your ${label} summary`, body: parts.join(' ').slice(0, 480) };
}

export const dailyMessage = () => ({
  title: "Time to log today's expenses",
  body: 'Add what you spent today so your budget stays accurate. It only takes a minute.',
});

// Every user gets at most one reminder a day, and none if they have already logged something today.
export async function sendDailyExpenseReminders(now = new Date()) {
  if (now.getHours() < DAILY_HOUR || now.getHours() >= DAILY_UNTIL_HOUR) return 0;
  const today = ymd(now);
  const key = `daily:${today}`;
  const users = await q(`SELECT u.id FROM users u
    WHERE NOT EXISTS (SELECT 1 FROM transactions t WHERE t.user_id=u.id AND t.deleted_at IS NULL AND t.type<>'transfer' AND t.txn_date=?)
      AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id=u.id AND n.dedupe_key=?)`, [today, key]);
  let sent = 0;
  for (const { id } of users) {
    if (await notifyIf(id, 'daily_reminder', { type: 'daily', ...dailyMessage(), dedupeKey: key })) sent++;
  }
  return sent;
}

// One day before a recurring item posts.
export async function sendRecurringReminders(now = new Date()) {
  if (now.getHours() < SEND_FROM_HOUR) return 0;
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const rows = await q('SELECT id,user_id,title,amount,type,next_run_date FROM recurring_transactions WHERE active=1 AND next_run_date=?', [ymd(tomorrow)]);
  let sent = 0;
  for (const r of rows) {
    const m = reminderMessage(r);
    if (await notifyIf(r.user_id, 'recurring_reminders', { type: 'recurring', ...m, dedupeKey: `rec-remind:${r.id}:${r.next_run_date}` })) sent++;
  }
  return sent;
}

// Once per month: a recap of the previous month for every user who had activity.
export async function sendMonthlySummaries(now = new Date()) {
  if (now.getHours() < SEND_FROM_HOUR) return 0;
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const { month, start, end } = monthBounds(prev);
  const label = prev.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const users = await q(`SELECT DISTINCT t.user_id FROM transactions t
    WHERE t.deleted_at IS NULL AND t.type<>'transfer' AND t.txn_date>=? AND t.txn_date<?
      AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id=t.user_id AND n.dedupe_key=?)`, [start, end, `summary:${month}`]);
  let sent = 0;
  for (const { user_id: uid } of users) {
    if (!(await getPrefs(uid)).monthly_summary) continue;
    const [tot] = await q(`SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) income, COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) expense
      FROM transactions WHERE user_id=? AND deleted_at IS NULL AND type<>'transfer' AND txn_date>=? AND txn_date<?`, [uid, start, end]);
    const [top] = await q(`SELECT c.name, SUM(t.amount) total FROM transactions t JOIN categories c ON c.id=t.category_id
      WHERE t.user_id=? AND t.deleted_at IS NULL AND t.type='expense' AND t.txn_date>=? AND t.txn_date<? GROUP BY c.id,c.name ORDER BY total DESC LIMIT 1`, [uid, start, end]);
    const budgets = await q(`SELECT b.amount, COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id=b.user_id AND t.type='expense' AND t.deleted_at IS NULL
        AND t.txn_date>=? AND t.txn_date<? AND (b.category_id IS NULL OR t.category_id=b.category_id)),0) spent
      FROM budgets b WHERE b.user_id=? AND b.month=?`, [start, end, uid, month]);
    const msg = summaryMessage({
      label, income: cents(tot.income), expense: cents(tot.expense), top: top && { name: top.name, total: cents(top.total) },
      budgetsTotal: budgets.length, budgetsOver: budgets.filter((b) => cents(b.spent) > cents(b.amount)).length,
    });
    if (await notifyIf(uid, 'monthly_summary', { type: 'summary', ...msg, dedupeKey: `summary:${month}` })) sent++;
  }
  return sent;
}

// Runs at start-up and then hourly. One failing job never blocks the others.
export async function runScheduledJobs() {
  for (const [name, fn] of [['recurring', generateAllDue], ['reminders', sendRecurringReminders], ['summaries', sendMonthlySummaries], ['daily', sendDailyExpenseReminders]]) {
    try { await fn(); } catch (e) { console.error(`${name} job failed:`, e.message); }
  }
}
