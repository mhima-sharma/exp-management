import { Router } from 'express';
import { q } from '../db.js';

const r = Router();
const GROUPS = {
  daily: "DATE_FORMAT(t.txn_date,'%Y-%m-%d')",
  weekly: "DATE_FORMAT(DATE_SUB(t.txn_date, INTERVAL WEEKDAY(t.txn_date) DAY),'%Y-%m-%d')", // week starts Monday
  monthly: "DATE_FORMAT(t.txn_date,'%Y-%m')",
  yearly: "DATE_FORMAT(t.txn_date,'%Y')",
};
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

function range(req) {
  const to = isDate(req.query.to) ? req.query.to : new Date().toLocaleDateString('en-CA');
  const from = isDate(req.query.from) ? req.query.from : to.slice(0, 8) + '01';
  return { from, to };
}

r.get('/', async (req, res) => {
  const period = GROUPS[req.query.period] ? req.query.period : 'monthly';
  const { from, to } = range(req);
  const args = [req.userId, from, to];
  const base = "t.user_id=? AND t.deleted_at IS NULL AND t.type<>'transfer' AND t.txn_date BETWEEN ? AND ?";

  const series = await q(`SELECT ${GROUPS[period]} label,
      COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount END),0) income,
      COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount END),0) expense
    FROM transactions t WHERE ${base} GROUP BY label ORDER BY label`, args);

  const byCategory = await q(`SELECT c.name,c.icon,t.type,SUM(t.amount) total FROM transactions t
    JOIN categories c ON c.id=t.category_id WHERE ${base} GROUP BY c.id,c.name,c.icon,t.type ORDER BY t.type,total DESC`, args);

  // Budget utilization for every month the range touches (expenses only, deleted excluded).
  const budgets = await q(`SELECT b.month,b.amount,c.name category_name,c.icon category_icon,
      COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id=b.user_id AND t.type='expense' AND t.deleted_at IS NULL
        AND DATE_FORMAT(t.txn_date,'%Y-%m')=b.month AND (b.category_id IS NULL OR t.category_id=b.category_id)),0) spent
    FROM budgets b LEFT JOIN categories c ON c.id=b.category_id
    WHERE b.user_id=? AND b.month BETWEEN ? AND ? ORDER BY b.month,c.name`, [req.userId, from.slice(0, 7), to.slice(0, 7)]);

  const cents = (k) => series.reduce((a, s) => a + Math.round(Number(s[k]) * 100), 0) / 100;
  res.json({ period, from, to, totals: { income: cents('income').toFixed(2), expense: cents('expense').toFixed(2) }, series, byCategory, budgets });
});

// CSV export of transactions in range. Cells starting with = + - @ are prefixed to block spreadsheet formula injection.
const cell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s;
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
r.get('/export.csv', async (req, res) => {
  const { from, to } = range(req);
  const rows = await q(`SELECT t.txn_date,t.type,t.title,c.name category,w.name wallet,tw.name to_wallet,t.amount,t.payment_method,t.notes
    FROM transactions t LEFT JOIN categories c ON c.id=t.category_id JOIN wallets w ON w.id=t.wallet_id LEFT JOIN wallets tw ON tw.id=t.to_wallet_id
    WHERE t.user_id=? AND t.deleted_at IS NULL AND t.txn_date BETWEEN ? AND ? ORDER BY t.txn_date,t.created_at`, [req.userId, from, to]);
  const head = ['Date', 'Type', 'Title', 'Category', 'Wallet', 'To wallet', 'Amount', 'Payment method', 'Notes'];
  const body = rows.map((x) => [x.txn_date, x.type, x.title, x.category, x.wallet, x.to_wallet, x.amount, x.payment_method, x.notes].map(cell).join(','));
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="transactions_${from}_${to}.csv"` });
  res.send('\ufeff' + [head.join(','), ...body].join('\r\n'));
});

export default r;
