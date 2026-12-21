import { openDB } from 'idb';
import { api } from './api';

const db = () => openDB('sem', 1, { upgrade(d) { d.createObjectStore('pending', { keyPath: 'client_txn_id' }); } });

// FR-12: store locally with the client transaction ID (idempotency key), mark pending.
export async function queueTxn(txn) {
  await (await db()).put('pending', { ...txn, _status: 'pending', _queued_at: Date.now(), _offline: !navigator.onLine });
  const reg = await navigator.serviceWorker?.ready;
  reg?.sync?.register('sync-txns').catch(() => {});
}
export const listPending = async () => (await db()).getAll('pending');

let running = false;
export async function syncPending() {
  const NONE = { synced: 0, delayedSynced: 0, delayedFailed: 0 };
  if (running || !navigator.onLine) return NONE;
  running = true;
  try {
    const d = await db();
    const items = await d.getAll('pending');
    if (!items.length) return NONE;
    // "Delayed" = saved while offline, or waited over a minute. Only these deserve a sync notification.
    const delayed = new Set(items.filter((i) => i._offline || Date.now() - (i._queued_at || Date.now()) > 60000).map((i) => i.client_txn_id));
    const { results } = await api('/transactions/sync', { method: 'POST', body: { items: items.map(({ _status, _error, _queued_at, _offline, ...t }) => t), delayed_ids: [...delayed] } });
    let synced = 0, delayedSynced = 0, delayedFailed = 0;
    for (const r of results) {
      if (r.status === 'synced') { await d.delete('pending', r.client_txn_id); synced++; if (delayed.has(r.client_txn_id) && !r.duplicate) delayedSynced++; }
      else { if (r.status === 'rejected' && delayed.has(r.client_txn_id)) delayedFailed++; const it = await d.get('pending', r.client_txn_id); if (it) await d.put('pending', { ...it, _status: r.status === 'rejected' ? 'failed' : 'pending', _error: r.error }); }
    }
    return { synced, delayedSynced, delayedFailed };
  } catch { return NONE; }
  finally { running = false; }
}
