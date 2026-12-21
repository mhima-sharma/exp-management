import { Router } from 'express';
import { randomUUID, createHash } from 'node:crypto';
import { z } from 'zod';
import { q } from '../db.js';
import { checkBudgets, notifyIf } from '../notify.js';

const r = Router();
const money = z.string().regex(/^\d+(\.\d{1,2})?$/).refine((v) => Number(v) > 0, 'Amount must be > 0');
export const txnSchema = z.object({
  client_txn_id: z.string().uuid(),
  type: z.enum(['expense', 'income', 'transfer']),
  wallet_id: z.string().uuid(),
  to_wallet_id: z.string().uuid().nullish(),
  category_id: z.string().uuid().nullish(),
  title: z.string().max(150).nullish(),
  amount: money,
  txn_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  payment_method: z.string().max(30).nullish(),
  source: z.string().max(100).nullish(),
  notes: z.string().max(2000).nullish(),
}).superRefine((d, c) => {
  if (d.type === 'transfer' && (!d.to_wallet_id || d.to_wallet_id === d.wallet_id))
    c.addIssue({ code: 'custom', message: 'Transfer needs a different destination wallet' });
  if (d.type !== 'transfer' && !d.category_id)
    c.addIssue({ code: 'custom', message: 'Category is required' });
});

// Insert with idempotency: same (user, client_txn_id) never creates a duplicate (BR-8).
export async function saveTxn(userId, d) {
  const [existing] = await q('SELECT id FROM transactions WHERE user_id=? AND client_txn_id=?', [userId, d.client_txn_id]);
  if (existing) return { id: existing.id, duplicate: true };
  const ids = [d.wallet_id, d.to_wallet_id].filter(Boolean);
  const owned = await q(`SELECT id FROM wallets WHERE user_id=? AND deleted_at IS NULL AND id IN (?)`, [userId, ids]);
  if (owned.length !== ids.length) throw Object.assign(new Error('Invalid wallet'), { status: 400 });
  if (d.category_id) {
    const c = await q('SELECT id FROM categories WHERE id=? AND (user_id IS NULL OR user_id=?)', [d.category_id, userId]);
    if (!c.length) throw Object.assign(new Error('Invalid category'), { status: 400 });
  }
  const id = randomUUID();
  try {
    await q(`INSERT INTO transactions (id,user_id,client_txn_id,type,wallet_id,to_wallet_id,category_id,title,amount,txn_date,payment_method,source,notes,recurring_id)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, userId, d.client_txn_id, d.type, d.wallet_id, d.to_wallet_id || null, d.category_id || null, d.title || null,
       d.amount, d.txn_date, d.payment_method || null, d.source || null, d.notes || null, d.recurring_id || null]);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') { // race between two sync attempts
      const [x] = await q('SELECT id FROM transactions WHERE user_id=? AND client_txn_id=?', [userId, d.client_txn_id]);
      return { id: x.id, duplicate: true };
    }
    throw e;
  }
  if (d.type === 'expense') checkBudgets(userId, d.category_id, d.txn_date).catch((e) => console.error('budget check', e.message));
  return { id, duplicate: false };
}

r.get('/', async (req, res) => {
  const { type, wallet_id, category_id, from, to, search, sort = 'date_desc' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const where = ['t.user_id=?', 't.deleted_at IS NULL'];
  const p = [req.userId];
  if (type) { where.push('t.type=?'); p.push(type); }
  if (wallet_id) { where.push('t.wallet_id=?'); p.push(wallet_id); }
  if (category_id) { where.push('t.category_id=?'); p.push(category_id); }
  if (from) { where.push('t.txn_date>=?'); p.push(from); }
  if (to) { where.push('t.txn_date<=?'); p.push(to); }
  if (search) { where.push('(t.title LIKE ? OR t.notes LIKE ?)'); p.push(`%${search}%`, `%${search}%`); }
  const order = { date_desc: 't.txn_date DESC,t.created_at DESC', date_asc: 't.txn_date ASC', amount_desc: 't.amount DESC', amount_asc: 't.amount ASC' }[sort] || 't.txn_date DESC';
  const rows = await q(`SELECT t.*, c.name category_name, c.icon category_icon, w.name wallet_name
    FROM transactions t LEFT JOIN categories c ON c.id=t.category_id JOIN wallets w ON w.id=t.wallet_id
    WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`, [...p, limit, (page - 1) * limit]);
  res.json({ page, limit, items: rows });
});

r.get('/:id', async (req, res) => {
  const [t] = await q('SELECT * FROM transactions WHERE id=? AND user_id=? AND deleted_at IS NULL', [req.params.id, req.userId]);
  t ? res.json(t) : res.status(404).json({ error: 'Not found' });
});

r.post('/', async (req, res) => {
  const out = await saveTxn(req.userId, txnSchema.parse(req.body));
  res.status(out.duplicate ? 200 : 201).json(out);
});

r.put('/:id', async (req, res) => {
  const d = txnSchema.parse(req.body);
  const out = await q(`UPDATE transactions SET type=?,wallet_id=?,to_wallet_id=?,category_id=?,title=?,amount=?,txn_date=?,payment_method=?,source=?,notes=?
    WHERE id=? AND user_id=? AND deleted_at IS NULL`,
    [d.type, d.wallet_id, d.to_wallet_id || null, d.category_id || null, d.title || null, d.amount, d.txn_date, d.payment_method || null, d.source || null, d.notes || null, req.params.id, req.userId]);
  res.status(out.affectedRows ? 200 : 404).json({ ok: !!out.affectedRows });
});

r.delete('/:id', async (req, res) => {
  await q('UPDATE transactions SET deleted_at=NOW() WHERE id=? AND user_id=?', [req.params.id, req.userId]);
  res.json({ ok: true });
});

// FR-12: batch sync. Each record gets its own result so failures can be retried individually.
r.post('/sync', async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items.slice(0, 200) : [];
  const results = [];
  for (const raw of items) {
    const p = txnSchema.safeParse(raw);
    if (!p.success) { results.push({ client_txn_id: raw?.client_txn_id, status: 'rejected', error: p.error.issues[0].message }); continue; }
    try {
      const o = await saveTxn(req.userId, p.data);
      results.push({ client_txn_id: p.data.client_txn_id, status: 'synced', id: o.id, duplicate: o.duplicate });
    } catch (e) {
      results.push({ client_txn_id: p.data.client_txn_id, status: e.status === 400 ? 'rejected' : 'retry', error: e.message });
    }
  }

  // FR-13: tell the user how a delayed (offline) batch ended. The client lists which items were queued
  // offline or waited a while; ordinary instant saves never trigger a notification.
  const delayed = new Set(Array.isArray(req.body.delayed_ids) ? req.body.delayed_ids.filter((x) => typeof x === 'string').slice(0, 200) : []);
  const ok = results.filter((x) => x.status === 'synced' && !x.duplicate && delayed.has(x.client_txn_id));
  const bad = results.filter((x) => x.status === 'rejected' && delayed.has(x.client_txn_id));
  const sig = (arr) => createHash('sha256').update(arr.join('|')).digest('hex').slice(0, 24);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (ok.length) {
    notifyIf(req.userId, 'sync_status', { type: 'sync', title: `${plural(ok.length, 'offline transaction')} synced`,
      body: `${ok.length === 1 ? 'It was' : 'They were'} saved on this device while offline and ${ok.length === 1 ? 'is' : 'are'} now in your account.`,
      dedupeKey: `sync:${sig(ok.map((x) => x.client_txn_id))}` }).catch((e) => console.error('sync notify failed', e.message));
  }
  if (bad.length) {
    notifyIf(req.userId, 'sync_status', { type: 'sync', title: `${plural(bad.length, 'transaction')} could not be synced`,
      body: `${bad[0].error || 'Rejected by the server'}. Open History to review ${bad.length === 1 ? 'it' : 'them'}.`,
      dedupeKey: `sync-fail:${sig(bad.map((x) => x.client_txn_id + x.error))}` }).catch((e) => console.error('sync notify failed', e.message));
  }
  res.json({ results });
});

export default r;
