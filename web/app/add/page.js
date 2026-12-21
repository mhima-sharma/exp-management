'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { queueTxn, syncPending, listPending } from '@/lib/offline';
import { PageHeader, Segmented, Chip } from '@/components/ui';
import { FieldError, FormError, useToast } from '@/components/feedback';
import { rules, sanitizeAmount, today } from '@/lib/validate';
import { useFormErrors } from '@/lib/useForm';

const ago = (n) => new Date(Date.now() - n * 864e5).toLocaleDateString('en-CA');
const TYPES = [
  { value: 'expense', label: 'Expense', active: 'bg-rose-500 text-white shadow' },
  { value: 'income', label: 'Income', active: 'bg-emerald-500 text-white shadow' },
  { value: 'transfer', label: 'Transfer', active: 'bg-indigo-500 text-white shadow' },
];
const BTN = { expense: 'from-rose-500 to-rose-600', income: 'from-emerald-500 to-emerald-600', transfer: 'from-indigo-500 to-violet-600' };
const AMT = { expense: 'text-rose-600', income: 'text-emerald-600', transfer: 'text-indigo-600' };

export default function Add() {
  const router = useRouter(); const toast = useToast();
  const [type, setType] = useState('expense');
  const [cats, setCats] = useState([]); const [wallets, setWallets] = useState([]); const [refErr, setRefErr] = useState('');
  const [f, setF] = useState({ amount: '', category_id: '', wallet_id: '', to_wallet_id: '', title: '', notes: '', payment_method: 'cash', txn_date: today() });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const put = (k, v) => setF((x) => ({ ...x, [k]: v }));

  const v = useFormErrors(f, {
    amount: (x) => rules.amount(x),
    ...(type !== 'transfer' && { category_id: (x) => rules.required(x, 'Category').replace('is required', 'is required — pick one') }),
    wallet_id: (x) => (x ? '' : 'Pick a wallet'),
    ...(type === 'transfer' && { to_wallet_id: (x, all) => (!x ? 'Pick the destination wallet' : x === all.wallet_id ? 'Choose a different wallet' : '') }),
    txn_date: (x) => rules.date(x, { noFuture: true }),
    title: (x) => rules.maxLen(x, 150, 'Title'),
    notes: (x) => rules.maxLen(x, 2000, 'Notes'),
  });

  useEffect(() => {
    const apply = (c, w) => { setCats(c); setWallets(w); setF((x) => ({ ...x, wallet_id: x.wallet_id || w[0]?.id || '' })); };
    Promise.all([api('/categories'), api('/wallets')]).then(([c, w]) => { localStorage.setItem('ref', JSON.stringify({ c, w })); apply(c, w); })
      .catch(() => {
        const r = JSON.parse(localStorage.getItem('ref') || 'null');
        if (r) apply(r.c, r.w); else setRefErr('Could not load your wallets and categories. Connect to the internet once, then try again.');
      });
  }, []);

  async function submit(e) {
    e.preventDefault(); setErr('');
    if (!v.check()) return;
    setBusy(true);
    try {
      const txn = { client_txn_id: crypto.randomUUID(), type, ...f, title: f.title.trim(), notes: f.notes.trim(), category_id: type === 'transfer' ? null : f.category_id, to_wallet_id: type === 'transfer' ? f.to_wallet_id : null };
      await queueTxn(txn);               // always persist locally first, then sync
      dispatchEvent(new Event('txn-queued'));
      if (!navigator.onLine) { toast('Saved on this device — it will sync when you are back online', 'info'); return router.push('/history'); }
      await syncPending();
      dispatchEvent(new Event('txn-queued'));
      const failed = (await listPending()).find((t) => t._status === 'failed');
      if (failed) toast(`Could not sync: ${failed._error}`, 'error'); else toast('Transaction saved');
      router.push('/history');
    } catch (x) {
      setErr(x.message || 'Could not save this transaction. Please try again.'); setBusy(false);
    }
  }

  const noRef = !refErr && wallets.length === 0;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <PageHeader title="Add transaction" />
      <FormError>{refErr}</FormError>
      <Segmented options={TYPES} value={type} onChange={(t) => { setType(t); put('category_id', ''); setErr(''); }} />

      <div>
        <div className={`card text-center !py-6 ${v.shown('amount') ? '!border-red-300' : ''}`}>
          <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Amount</p>
          <div className="flex items-center justify-center gap-1 mt-1">
            <span className={`text-4xl font-extrabold ${AMT[type]}`}>₹</span>
            <input inputMode="decimal" placeholder="0" value={f.amount} onChange={(e) => put('amount', sanitizeAmount(e.target.value))} onBlur={v.blur('amount')} aria-label="Amount" aria-invalid={v.shown('amount') ? 'true' : undefined}
              className={`w-48 bg-transparent text-5xl font-extrabold tracking-tight text-center outline-none placeholder:text-[#d0d3e6] ${AMT[type]}`} />
          </div>
        </div>
        <div className="text-center"><FieldError>{v.shown('amount')}</FieldError></div>
      </div>

      {type !== 'transfer' && (
        <section>
          <p className="text-sm font-semibold mb-2">Category</p>
          <div className="grid grid-cols-3 gap-2">
            {cats.filter((c) => c.type === type).map((c) => (
              <button type="button" key={c.id} onClick={() => put('category_id', c.id)} aria-pressed={f.category_id === c.id}
                className={`rounded-2xl p-3 text-center border-2 transition-all ${f.category_id === c.id ? 'border-[var(--brand)] bg-indigo-50' : v.shown('category_id') ? 'border-red-300 bg-white' : 'border-transparent bg-white shadow-sm'}`}>
                <div className="text-2xl">{c.icon}</div><div className="text-xs font-medium mt-1 truncate">{c.name}</div></button>))}
          </div>
          <FieldError>{v.shown('category_id')}</FieldError>
        </section>)}

      <section>
        <p className="text-sm font-semibold mb-2">{type === 'transfer' ? 'From wallet' : 'Wallet'}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">{wallets.map((w) => <Chip key={w.id} active={f.wallet_id === w.id} onClick={() => put('wallet_id', w.id)}>{w.name}</Chip>)}</div>
        {noRef && <p className="text-sm text-[var(--muted)]">No wallets yet. Create one from Profile → Wallets.</p>}
        <FieldError>{v.shown('wallet_id')}</FieldError>
      </section>
      {type === 'transfer' && (
        <section>
          <p className="text-sm font-semibold mb-2">To wallet</p>
          <div className="flex gap-2 overflow-x-auto pb-1">{wallets.filter((w) => w.id !== f.wallet_id).map((w) => <Chip key={w.id} active={f.to_wallet_id === w.id} onClick={() => put('to_wallet_id', w.id)}>{w.name}</Chip>)}</div>
          {wallets.length < 2 && <p className="text-sm text-[var(--muted)]">You need at least two wallets to transfer money.</p>}
          <FieldError>{v.shown('to_wallet_id')}</FieldError>
        </section>)}

      {type === 'expense' && (
        <section>
          <p className="text-sm font-semibold mb-2">Paid with</p>
          <div className="flex gap-2">{['cash', 'upi', 'card', 'bank'].map((m) => <Chip key={m} active={f.payment_method === m} onClick={() => put('payment_method', m)}><span className="capitalize">{m}</span></Chip>)}</div>
        </section>)}

      <section>
        <p className="text-sm font-semibold mb-2">Date</p>
        <div className="flex gap-2 items-center">
          <Chip active={f.txn_date === today()} onClick={() => put('txn_date', today())}>Today</Chip>
          <Chip active={f.txn_date === ago(1)} onClick={() => put('txn_date', ago(1))}>Yesterday</Chip>
          <input className="input !py-2" type="date" max={today()} value={f.txn_date} onChange={set('txn_date')} onBlur={v.blur('txn_date')} aria-label="Date" aria-invalid={v.shown('txn_date') ? 'true' : undefined} />
        </div>
        <FieldError>{v.shown('txn_date')}</FieldError>
      </section>

      <div>
        <input className="input" placeholder="Title (optional)" maxLength={160} value={f.title} onChange={set('title')} onBlur={v.blur('title')} aria-invalid={v.shown('title') ? 'true' : undefined} />
        <FieldError>{v.shown('title')}</FieldError>
      </div>
      <div>
        <textarea className="input" rows={2} placeholder="Notes (optional)" value={f.notes} onChange={set('notes')} onBlur={v.blur('notes')} aria-invalid={v.shown('notes') ? 'true' : undefined} />
        <FieldError>{v.shown('notes')}</FieldError>
      </div>
      <FormError>{err}</FormError>
      <button disabled={busy || noRef} className={`w-full text-white rounded-2xl py-4 font-bold text-base bg-gradient-to-r ${BTN[type]} shadow-lg disabled:opacity-50 active:scale-[.985] transition`}>
        {busy ? 'Saving…' : `Save ${type}`}
      </button>
    </form>
  );
}
