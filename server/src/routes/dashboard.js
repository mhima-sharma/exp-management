import { Router } from 'express';
import { q } from '../db.js';
import { WALLET_BALANCE_SQL } from '../balance.js';

const r = Router();
r.get('/', async (req, res) => {
  const now = new Date();
  const from = req.query.from || new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-CA');
  const to = req.query.to || now.toLocaleDateString('en-CA');
  const base = "t.user_id=? AND t.deleted_at IS NULL AND t.txn_date BETWEEN ? AND ?";
  const args = [req.userId, from, to];

  // Transfers are excluded from income/expense totals (FR-02).
  const [tot] = await q(`SELECT
    COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) income,
    COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) expense
    FROM transactions t WHERE ${base}`, args);
  const wallets = await q(WALLET_BALANCE_SQL, [req.userId]);
  const sum = (f) => wallets.filter(f).reduce((a, w) => a + Math.round(Number(w.balance) * 100), 0) / 100;
  const byCategory = await q(`SELECT c.name,c.icon,SUM(t.amount) total FROM transactions t JOIN categories c ON c.id=t.category_id
    WHERE ${base} AND t.type='expense' GROUP BY c.id,c.name,c.icon ORDER BY total DESC`, args);
  const monthly = await q(`SELECT DATE_FORMAT(txn_date,'%Y-%m') month,
    SUM(CASE WHEN type='income' THEN amount ELSE 0 END) income, SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) expense
    FROM transactions t WHERE t.user_id=? AND t.deleted_at IS NULL AND t.type<>'transfer' AND t.txn_date>=DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
    GROUP BY month ORDER BY month`, [req.userId]);
  const recent = await q(`SELECT t.id,t.type,t.title,t.amount,t.txn_date,c.name category_name,c.icon category_icon FROM transactions t
    LEFT JOIN categories c ON c.id=t.category_id WHERE t.user_id=? AND t.deleted_at IS NULL ORDER BY t.txn_date DESC,t.created_at DESC LIMIT 5`, [req.userId]);
  res.json({
    range: { from, to }, income: tot.income, expense: tot.expense,
    balance: sum(() => true).toFixed(2),   // opening + income - expenses (all wallets)
    savings: sum((w) => w.is_savings).toFixed(2),
    wallets, byCategory, monthly, recent,
  });
});
export default r;
