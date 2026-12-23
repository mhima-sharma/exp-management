'use client';
import { useEffect, useState } from 'react';
import { api, inr } from '@/lib/api';
import { PageHeader, Empty } from '@/components/ui';
import { FieldError, FormError, ErrorState, useToast } from '@/components/feedback';
import { rules, sanitizeAmount, today } from '@/lib/validate';
import { useFormErrors } from '@/lib/useForm';

export default function Recurring() {
  const toast = useToast();
  const [list, setList] = useState(null); const [loadErr, setLoadErr] = useState('');
  const [cats, setCats] = useState([]); const [wallets, setWallets] = useState([]); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ type: 'expense', title: '', amount: '', category_id: '', wallet_id: '', frequency: 'monthly', next_run_date: today() });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const v = useFormErrors(f, {
    title: (x) => rules.required(x, 'Title') || rules.maxLen(x.trim(), 150, 'Title'),
    amount: (x) => rules.amount(x),
    category_id: (x) => (x ? '' : 'Pick a category'),
    wallet_id: (x) => (x ? '' : 'Pick a wallet'),
    next_run_date: (x) => rules.date(x),
  });
  const load = () => { setLoadErr(''); return api('/recurring').then(setList).catch((e) => setLoadErr(e.message)); };
  useEffect(() => { load(); api('/categories').then(setCats).catch(() => {}); api('/wallets').then((w) => { setWallets(w); setF((x) => ({ ...x, wallet_id: w[0]?.id || '' })); }).catch(() => {}); }, []);

  async function add(e) {
    e.preventDefault(); setErr('');
    if (!v.check()) return;
    setBusy(true);
    try { await api('/recurring', { method: 'POST', body: { ...f, title: f.title.trim() } }); toast('Schedule added'); setF({ ...f, title: '', amount: '' }); v.reset(); load(); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const toggle = async (r) => { try { await api('/recurring/' + r.id, { method: 'PATCH', body: { active: !r.active } }); toast(r.active ? 'Paused' : 'Resumed', 'info'); load(); } catch (x) { toast(x.message, 'error'); } };
  const del = async (r) => { if (!confirm(`Delete "${r.title}"? Past transactions stay.`)) return; try { await api('/recurring/' + r.id, { method: 'DELETE' }); toast('Schedule deleted'); load(); } catch (x) { toast(x.message, 'error'); } };

  return (
    <div className="space-y-4">
      <PageHeader title="Recurring" sub="Rent, bills and salary on autopilot" />
      {loadErr && <ErrorState message={loadErr} onRetry={load} />}
      {!list && !loadErr && <div className="h-20 rounded-2xl bg-white/70 animate-pulse" />}
      {list && !list.length && <Empty icon="🔁" title="No schedules yet" text="Add one below and it will post automatically." />}
      {list?.map((r) => (
        <div key={r.id} className={`card flex justify-between items-center text-sm ${r.active ? '' : 'opacity-50'}`}>
          <div><p className="font-semibold">{r.category_icon} {r.title}</p><p className="text-xs text-[var(--muted)] capitalize">{r.frequency} · next {r.next_run_date} · {r.wallet_name}</p></div>
          <div className="text-right"><p className={`font-bold ${r.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>{inr(r.amount)}</p>
            <button className="text-xs text-[var(--brand)] font-semibold mr-3" onClick={() => toggle(r)}>{r.active ? 'Pause' : 'Resume'}</button>
            <button className="text-xs text-[#9aa0bd] hover:text-red-600" onClick={() => del(r)}>Delete</button></div>
        </div>))}
      <form onSubmit={add} noValidate className="card space-y-3">
        <h2 className="font-bold">New schedule</h2>
        <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value, category_id: '' })}><option value="expense">Expense</option><option value="income">Income</option></select>
        <div><input className="input" placeholder="Title (e.g. Monthly rent)" maxLength={160} value={f.title} onChange={set('title')} onBlur={v.blur('title')} aria-invalid={v.shown('title') ? 'true' : undefined} /><FieldError>{v.shown('title')}</FieldError></div>
        <div><input className="input" inputMode="decimal" placeholder="Amount (₹)" value={f.amount} onChange={(e) => setF({ ...f, amount: sanitizeAmount(e.target.value) })} onBlur={v.blur('amount')} aria-invalid={v.shown('amount') ? 'true' : undefined} /><FieldError>{v.shown('amount')}</FieldError></div>
        <div><select className="input" value={f.category_id} onChange={set('category_id')} onBlur={v.blur('category_id')} aria-invalid={v.shown('category_id') ? 'true' : undefined}><option value="">Category</option>{cats.filter((c) => c.type === f.type).map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select><FieldError>{v.shown('category_id')}</FieldError></div>
        <div><select className="input" value={f.wallet_id} onChange={set('wallet_id')} onBlur={v.blur('wallet_id')} aria-invalid={v.shown('wallet_id') ? 'true' : undefined}><option value="">Wallet</option>{wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select><FieldError>{v.shown('wallet_id')}</FieldError></div>
        <select className="input" value={f.frequency} onChange={set('frequency')}>{['daily', 'weekly', 'monthly', 'yearly'].map((x) => <option key={x}>{x}</option>)}</select>
        <div><label className="text-xs text-[var(--muted)]">Starts on</label><input className="input" type="date" aria-label="Select date" value={f.next_run_date} onChange={set('next_run_date')} onBlur={v.blur('next_run_date')} aria-invalid={v.shown('next_run_date') ? 'true' : undefined} /><FieldError>{v.shown('next_run_date')}</FieldError>
          {f.next_run_date && f.next_run_date < today() && !v.errors.next_run_date && <p className="text-xs text-amber-700 mt-1.5 ml-1">This date is in the past — missed entries will be created right away.</p>}</div>
        <FormError>{err}</FormError>
        <button className="btn" disabled={busy}>{busy ? 'Adding…' : 'Add schedule'}</button>
        <p className="text-xs text-[var(--muted)]">Each due date creates exactly one transaction, never duplicates.</p>
      </form>
    </div>
  );
}
