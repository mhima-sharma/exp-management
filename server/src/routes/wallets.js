import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { q } from '../db.js';
import { WALLET_BALANCE_SQL } from '../balance.js';

const r = Router();
const body = z.object({
  name: z.string().min(1).max(80),
  type: z.enum(['cash', 'bank', 'upi', 'credit_card', 'savings', 'other']),
  opening_balance: z.string().regex(/^-?\d+(\.\d{1,2})?$/).default('0'),
});

r.get('/', async (req, res) => res.json(await q(WALLET_BALANCE_SQL, [req.userId])));

r.post('/', async (req, res) => {
  const d = body.parse(req.body);
  const id = randomUUID();
  await q('INSERT INTO wallets (id,user_id,name,type,opening_balance,is_savings) VALUES (?,?,?,?,?,?)',
    [id, req.userId, d.name, d.type, d.opening_balance, d.type === 'savings' ? 1 : 0]);
  res.status(201).json({ id });
});

r.put('/:id', async (req, res) => {
  const d = body.parse(req.body);
  const out = await q('UPDATE wallets SET name=?,type=?,opening_balance=?,is_savings=? WHERE id=? AND user_id=?',
    [d.name, d.type, d.opening_balance, d.type === 'savings' ? 1 : 0, req.params.id, req.userId]);
  res.status(out.affectedRows ? 200 : 404).json({ ok: !!out.affectedRows });
});

r.delete('/:id', async (req, res) => {
  const [{ n }] = await q('SELECT COUNT(*) n FROM transactions WHERE (wallet_id=? OR to_wallet_id=?) AND user_id=? AND deleted_at IS NULL',
    [req.params.id, req.params.id, req.userId]);
  if (n) return res.status(409).json({ error: 'Wallet has transactions' });
  await q('UPDATE wallets SET deleted_at=NOW() WHERE id=? AND user_id=?', [req.params.id, req.userId]);
  res.json({ ok: true });
});

export default r;
