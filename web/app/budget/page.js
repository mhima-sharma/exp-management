'use client';
import { useEffect, useState } from 'react';
import { api, inr } from '@/lib/api';
import { PageHeader, Empty } from '@/components/ui';
import { FieldError, FormError, ErrorState, useToast } from '@/components/feedback';
import { rules, sanitizeAmount } from '@/lib/validate';
import { useFormErrors } from '@/lib/useForm';

const tone = (pct) => (pct >= 100 ? ['bg-rose-500', 'text-rose-600', 'Over budget'] : pct >= 80 ? ['bg-amber-500', 'text-amber-600', 'Almost there'] : ['bg-emerald-500', 'text-emerald-600', 'On track']);

function Bar({ b }) {
  const pct = Math.round((Number(b.spent) / Number(b.amount)) * 100); const [bg, tx, txt] = tone(pct);
  return (<>
    <div className="h-2.5 bg-[#eceefa] rounded-full overflow-hidden mt-3" role="progressbar" aria-valuenow={Math.min(100, pct)} aria-valuemin={0} aria-valuemax={100}><div className={`h-full rounded-full ${bg} transition-all`} style={{ width: Math.min(100, pct) + '%' }} /></div>
    <div className="flex justify-between text-xs mt-1.5"><span className={`font-semibold ${tx}`}>{txt} · {pct}%</span><span className="text-[var(--muted)]">{Number(b.remaining) >= 0 ? `${inr(b.remaining)} left` : `${inr(Math.abs(b.remaining))} over`}</span></div></>);
}

export default function Budget() {
  const toast = useToast();
  const month = new Date().toISOString().slice(0, 7);
  const label = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const [rows, setRows] = useState(null); const [loadErr, setLoadErr] = useState(''); const [cats, setCats] = useState([]);
  const [f, setF] = useState({ category_id: '', amount: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const v = useFormErrors(f, { amount: (x) => rules.amount(x) });
  const load = () => { setLoadErr(''); return api('/budgets?month=' + month).then(setRows).catch((e) => setLoadErr(e.message)); };
  useEffect(() => { load(); api('/categories').then((c) => setCats(c.filter((x) => x.type === 'expense'))).catch(() => {}); }, []);

  const save = async (e) => {
    e.preventDefault(); setErr('');
    if (!v.check()) return;
    setBusy(true);
    try {
      const exists = rows?.some((b) => (b.category_id || '') === f.category_id);
      await api('/budgets', { method: 'PUT', body: { month, category_id: f.category_id || null, amount: f.amount } });
      toast(exists ? 'Budget updated' : 'Budget saved'); setF({ category_id: '', amount: '' }); v.reset(); load();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const remove = async (id) => { if (!confirm('Remove this budget?')) return; try { await api('/budgets/' + id, { method: 'DELETE' }); toast('Budget removed', 'info'); load(); } catch (x) { toast(x.message, 'error'); } };
  const overall = rows?.find((b) => !b.category_id); const rest = rows?.filter((b) => b.category_id) || [];

  return (
    <div className="space-y-4">
      <PageHeader title="Budgets" sub={label} />
      {loadErr && <ErrorState message={loadErr} onRetry={load} />}
      {!rows && !loadErr && <div className="h-32 rounded-3xl bg-white/70 animate-pulse" />}
      {rows && !rows.length && <Empty icon="🎯" title="No budgets yet" text="Set one below to get alerts at 80% and 100%." />}
      {overall && (
        <div className="rounded-3xl p-5 bg-white border border-[var(--line)] shadow-sm">
          <div className="flex justify-between items-start"><div><p className="text-sm text-[var(--muted)]">Monthly budget</p><p className="text-3xl font-extrabold tracking-tight">{inr(overall.spent)}</p>
            <p className="text-xs text-[var(--muted)]">spent of {inr(overall.amount)}</p></div><button onClick={() => remove(overall.id)} className="text-xs text-[#9aa0bd] hover:text-red-600">Remove</button></div>
          <Bar b={overall} />
        </div>)}
      {rest.map((b) => (
        <div key={b.id} className="card">
          <div className="flex items-center gap-3"><span className="w-10 h-10 grid place-items-center rounded-xl bg-indigo-50 text-xl">{b.category_icon}</span>
            <div className="flex-1"><p className="font-semibold">{b.category_name}</p><p className="text-xs text-[var(--muted)]">{inr(b.spent)} of {inr(b.amount)}</p></div>
            <button onClick={() => remove(b.id)} className="text-xs text-[#9aa0bd] hover:text-red-600">Remove</button></div>
          <Bar b={b} />
        </div>))}
      <form onSubmit={save} noValidate className="card space-y-3">
        <h2 className="font-bold">Set a budget</h2>
        <select className="input" value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}>
          <option value="">Overall monthly budget</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select>
        <div><input className="input" inputMode="decimal" placeholder="Amount (₹)" value={f.amount} onChange={(e) => setF({ ...f, amount: sanitizeAmount(e.target.value) })} onBlur={v.blur('amount')} aria-invalid={v.shown('amount') ? 'true' : undefined} /><FieldError>{v.shown('amount')}</FieldError></div>
        <FormError>{err}</FormError>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save budget'}</button>
        <p className="text-xs text-[var(--muted)]">Setting a budget that already exists updates it.</p>
      </form>
    </div>
  );
}
