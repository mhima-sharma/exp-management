import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { q } from '../db.js';

const r = Router();
const MAX_CUSTOM = 4;
r.get('/', async (req, res) =>
  res.json(await q('SELECT id,name,type,icon,(user_id IS NULL) AS is_default FROM categories WHERE (user_id IS NULL OR user_id=?) AND deleted_at IS NULL ORDER BY type,name', [req.userId])));

r.post('/', async (req, res) => {
  const d = z.object({ name: z.string().min(1).max(60), type: z.enum(['expense', 'income']), icon: z.string().max(10).optional() }).parse(req.body);
  const [{ n }] = await q('SELECT COUNT(*) n FROM categories WHERE user_id=? AND deleted_at IS NULL', [req.userId]);
  if (n >= MAX_CUSTOM) return res.status(400).json({ error: `You can add at most ${MAX_CUSTOM} custom categories. Delete one to add another.` });
  const id = randomUUID();
  await q('INSERT INTO categories (id,user_id,name,type,icon) VALUES (?,?,?,?,?)', [id, req.userId, d.name, d.type, d.icon || '🏷️']);
  res.status(201).json({ id });
});

r.delete('/:id', async (req, res) => {
  await q('UPDATE categories SET deleted_at=NOW() WHERE id=? AND user_id=?', [req.params.id, req.userId]);
  res.json({ ok: true });
});
export default r;
