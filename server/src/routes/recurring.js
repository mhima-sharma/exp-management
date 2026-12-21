import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { q } from '../db.js';
import { generateDueFor } from '../recurring.js';

const r = Router();
const body = z.object({
  type: z.enum(['expense', 'income']), wallet_id: z.string().uuid(), category_id: z.string().uuid(),
  title: z.string().min(1).max(150), amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']), next_run_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

r.get('/', async (req, res) => {
  await generateDueFor(req.userId); // catch up before listing
  res.json(await q(`SELECT r.*, w.name wallet_name, c.name category_name, c.icon category_icon FROM recurring_transactions r
    JOIN wallets w ON w.id=r.wallet_id LEFT JOIN categories c ON c.id=r.category_id WHERE r.user_id=? ORDER BY r.next_run_date`, [req.userId]));
});

r.post('/', async (req, res) => {
  const d = body.parse(req.body);
  const [w] = await q('SELECT id FROM wallets WHERE id=? AND user_id=? AND deleted_at IS NULL', [d.wallet_id, req.userId]);
  if (!w) return res.status(400).json({ error: 'Invalid wallet' });
  const id = randomUUID();
  await q('INSERT INTO recurring_transactions (id,user_id,type,wallet_id,category_id,title,amount,frequency,next_run_date) VALUES (?,?,?,?,?,?,?,?,?)',
    [id, req.userId, d.type, d.wallet_id, d.category_id, d.title, d.amount, d.frequency, d.next_run_date]);
  await generateDueFor(req.userId);
  res.status(201).json({ id });
});

r.patch('/:id', async (req, res) => {
  await q('UPDATE recurring_transactions SET active=? WHERE id=? AND user_id=?', [req.body.active ? 1 : 0, req.params.id, req.userId]);
  res.json({ ok: true });
});

r.delete('/:id', async (req, res) => {
  await q('DELETE FROM recurring_transactions WHERE id=? AND user_id=?', [req.params.id, req.userId]);
  res.json({ ok: true });
});
export default r;
