import express, { Router } from 'express';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { q } from '../db.js';
import { putReceipt, getReceipt, deleteReceipt } from '../storage.js';

const r = Router();

// Detect type from file signature, not from the client's Content-Type.
function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ['png', 'image/png'];
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return ['webp', 'image/webp'];
  return null;
}
const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

r.post('/:id/receipt', express.raw({ type: '*/*', limit: '5mb' }), async (req, res) => {
  const [t] = await q('SELECT id,receipt_url FROM transactions WHERE id=? AND user_id=? AND deleted_at IS NULL', [req.params.id, req.userId]);
  if (!t) return res.status(404).json({ error: 'Not found' });
  const type = Buffer.isBuffer(req.body) && req.body.length ? sniff(req.body) : null;
  if (!type) return res.status(400).json({ error: 'Upload a JPG, PNG or WebP image (max 5 MB)' });
  const name = `${randomUUID()}.${type[0]}`;
  await putReceipt(req.userId, name, req.body, type[1]);
  await q('UPDATE transactions SET receipt_url=? WHERE id=?', [name, t.id]);
  // Remove the previous file only after the new one is safely stored and recorded.
  if (t.receipt_url) await deleteReceipt(req.userId, t.receipt_url).catch((e) => console.error('old receipt cleanup failed', e.message));
  res.status(201).json({ ok: true });
});

// Files are only reachable through this ownership-checked route (the bucket itself stays private).
r.get('/:id/receipt', async (req, res) => {
  const [t] = await q('SELECT receipt_url FROM transactions WHERE id=? AND user_id=? AND deleted_at IS NULL', [req.params.id, req.userId]);
  if (!t?.receipt_url) return res.status(404).json({ error: 'No receipt' });
  const name = path.basename(t.receipt_url);
  const file = await getReceipt(req.userId, name);
  if (!file) return res.status(404).json({ error: 'No receipt' });
  res.type(mime[name.split('.').pop()] || 'application/octet-stream');
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=3600' });
  file.stream.on('error', () => res.destroy());
  file.stream.pipe(res);
});

r.delete('/:id/receipt', async (req, res) => {
  const [t] = await q('SELECT receipt_url FROM transactions WHERE id=? AND user_id=?', [req.params.id, req.userId]);
  if (t?.receipt_url) {
    await q('UPDATE transactions SET receipt_url=NULL WHERE id=? AND user_id=?', [req.params.id, req.userId]);
    await deleteReceipt(req.userId, t.receipt_url).catch((e) => console.error('receipt delete failed', e.message));
  }
  res.json({ ok: true });
});
export default r;
