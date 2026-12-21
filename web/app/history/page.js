'use client';
import { useEffect, useState } from 'react';
import { api, getToken, isDemo } from '@/lib/api';
import { listPending } from '@/lib/offline';
import { PageHeader, Avatar, Money, Empty, Chip, dayLabel } from '@/components/ui';
import { ErrorState, useToast } from '@/components/feedback';
import { SearchIcon } from '@/components/Icons';

const SORTS = [['date_desc', 'Newest'], ['date_asc', 'Oldest'], ['amount_desc', 'Highest'], ['amount_asc', 'Lowest']];

export default function History() {
  const [items, setItems] = useState([]); const [pending, setPending] = useState([]);
  const [page, setPage] = useState(1); const [more, setMore] = useState(true); const [loaded, setLoaded] = useState(false);
  const [flt, setFlt] = useState({ search: '', type: '', sort: 'date_desc' }); const [err, setErr] = useState('');
  const toast = useToast(); const [loadErr, setLoadErr] = useState('');

  const load = async (p, reset) => {
    const qs = new URLSearchParams({ page: p, limit: 20, ...Object.fromEntries(Object.entries(flt).filter(([, v]) => v)) });
    try { setLoadErr(''); const r = await api('/transactions?' + qs); setItems((x) => (reset ? r.items : [...x, ...r.items])); setMore(r.items.length === 20); } catch (e) { setLoadErr(e.message); } finally { setLoaded(true); }
  };
  useEffect(() => { setPage(1); load(1, true); listPending().then(setPending); }, [flt]);

  async function attach(id, file) {
    if (!file) return; setErr('');
    if (isDemo()) return setErr('Receipt upload is disabled in demo mode');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setErr('Use a JPG, PNG or WebP image');
    if (file.size > 5 * 1024 * 1024) return setErr('Receipt must be 5 MB or smaller');
    const res = await fetch(process.env.NEXT_PUBLIC_API_URL + '/transactions/' + id + '/receipt', { method: 'POST', headers: { Authorization: 'Bearer ' + getToken(), 'Content-Type': file.type }, body: file }).catch(() => null);
    if (!res) return setErr('Could not reach the server. Try again.');
    if (!res.ok) return setErr((await res.json().catch(() => ({}))).error || 'Upload failed');
    setItems((x) => x.map((t) => (t.id === id ? { ...t, receipt_url: 'set' } : t)));
  }
  async function viewReceipt(id) {
    if (isDemo()) return;
    const res = await fetch(process.env.NEXT_PUBLIC_API_URL + '/transactions/' + id + '/receipt', { headers: { Authorization: 'Bearer ' + getToken() } });
    if (res.ok) window.open(URL.createObjectURL(await res.blob()), '_blank');
  }
  const del = async (id) => { if (!confirm('Delete this transaction?')) return; try { await api('/transactions/' + id, { method: 'DELETE' }); setItems((x) => x.filter((t) => t.id !== id)); toast('Transaction deleted', 'info'); } catch (e) { toast(e.message, 'error'); } };

  const groups = items.reduce((g, t) => { (g[t.txn_date] ||= []).push(t); return g; }, {});
  return (
    <div className="space-y-3">
      <PageHeader title="History" sub="All your transactions" />
      <div className="relative">
        <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a3a8c4]" />
        <input className="input !pl-11" placeholder="Search transactions" value={flt.search} onChange={(e) => setFlt({ ...flt, search: e.target.value })} />
      </div>
      <div className="grid grid-cols-4 gap-2" role="group" aria-label="Filter by type">
        {[['', 'All'], ['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer']].map(([v, l]) => (
          <button key={v} type="button" aria-pressed={flt.type === v} onClick={() => setFlt({ ...flt, type: v })}
            className={`rounded-2xl border-2 py-2 text-[13px] font-semibold transition-all ${flt.type === v ? 'border-[var(--brand)] bg-indigo-50 text-[var(--brand)]' : 'border-transparent bg-white shadow-sm'}`}>{l}</button>))}
      </div>
      <div className="flex items-center gap-1.5 text-xs" role="group" aria-label="Sort by">
        <span className="text-[var(--muted)] font-medium mr-1">Sort</span>
        {SORTS.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={flt.sort === v} onClick={() => setFlt({ ...flt, sort: v })}
            className={`rounded-full px-3 py-1.5 font-semibold transition-colors ${flt.sort === v ? 'bg-[var(--ink)] text-white' : 'bg-white text-[var(--muted)] shadow-sm'}`}>{l}</button>))}
      </div>

      {pending.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Waiting to sync</p>
          {pending.map((t) => (
            <div key={t.client_txn_id} className="card !p-3 flex items-center gap-3 border-amber-300 bg-amber-50">
              <Avatar icon="⏳" type={t.type} /><div className="flex-1 min-w-0"><p className="font-semibold truncate">{t.title || t.type}</p>
                <p className="text-xs text-amber-800">{t._status === 'failed' ? `Failed: ${t._error}` : 'Will sync when online'}</p></div><Money type={t.type} value={t.amount} className="text-sm" /></div>))}
        </div>)}

      {loadErr && <ErrorState message={loadErr} onRetry={() => { setLoaded(false); load(1, true); }} />}
      {!loaded && !loadErr && [0, 1, 2, 3].map((i) => <div key={i} className="h-16 rounded-2xl bg-white/70 animate-pulse" />)}
      {loaded && !loadErr && !items.length && <Empty icon="🧾" title="No transactions found" text="Add your first one with the + button." />}

      {Object.entries(groups).map(([date, list]) => (
        <section key={date} className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] pt-2">{dayLabel(date)}</p>
          <div className="card !p-0 divide-y divide-[var(--line)] overflow-hidden">
            {list.map((t) => (
              <div key={t.id} className="p-3">
                <div className="flex items-center gap-3">
                  <Avatar icon={t.category_icon} type={t.type} />
                  <div className="flex-1 min-w-0"><p className="font-semibold truncate">{t.title || t.category_name || 'Transfer'}</p>
                    <p className="text-xs text-[var(--muted)] truncate">{t.category_name ? t.category_name + ' · ' : ''}{t.wallet_name}</p></div>
                  <Money type={t.type} value={t.amount} className="text-[0.95rem]" />
                </div>
                <div className="flex justify-end gap-4 mt-1.5 text-xs">
                  {t.type !== 'transfer' && (t.receipt_url
                    ? <button onClick={() => viewReceipt(t.id)} className="text-[var(--brand)] font-semibold">📎 View receipt</button>
                    : <label className="text-[var(--brand)] font-semibold cursor-pointer">＋ Receipt<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => attach(t.id, e.target.files[0])} /></label>)}
                  <button onClick={() => del(t.id)} className="text-[#9aa0bd] hover:text-red-600">Delete</button>
                </div>
              </div>))}
          </div>
        </section>))}
      {err && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-xl px-3 py-2">{err}</p>}
      {more && items.length > 0 && <button className="btn" onClick={() => { setPage(page + 1); load(page + 1); }}>Load more</button>}
    </div>
  );
}
