import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { q } from '../db.js';

const r = Router();

// Budget consumption from non-deleted expense transactions only (BR-7).
r.get('/', async (req, res) => {
  const month = String(req.query.month || new Date().toISOString().slice(0, 7));
  const rows = await q(`
    SELECT b.id,b.category_id,b.month,b.amount,c.name category_name,c.icon category_icon,
      COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id=b.user_id AND t.type='expense' AND t.deleted_at IS NULL
        AND DATE_FORMAT(t.txn_date,'%Y-%m')=b.month AND (b.category_id IS NULL OR t.category_id=b.category_id)),0) AS spent
    FROM budgets b LEFT JOIN categories c ON c.id=b.category_id WHERE b.user_id=? AND b.month=?`, [req.userId, month]);
  res.json(rows.map((b) => ({ ...b, remaining: (Number(b.amount) - Number(b.spent)).toFixed(2) })));
});

r.put('/', async (req, res) => {
  const d = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/), category_id: z.string().uuid().nullish(), amount: z.string().regex(/^\d+(\.\d{1,2})?$/) }).parse(req.body);
  const [ex] = await q('SELECT id FROM budgets WHERE user_id=? AND month=? AND category_id <=> ?', [req.userId, d.month, d.category_id || null]);
  if (ex) await q('UPDATE budgets SET amount=? WHERE id=?', [d.amount, ex.id]);
  else await q('INSERT INTO budgets (id,user_id,category_id,month,amount) VALUES (?,?,?,?,?)', [randomUUID(), req.userId, d.category_id || null, d.month, d.amount]);
  res.json({ ok: true });
});

r.delete('/:id', async (req, res) => {
  await q('DELETE FROM budgets WHERE id=? AND user_id=?', [req.params.id, req.userId]);
  res.json({ ok: true });
});
export default r;
