'use client';
import { useEffect, useState } from 'react';
import { api, inr } from '@/lib/api';
import { PageHeader, Avatar } from '@/components/ui';
import { FieldError, FormError, ErrorState, useToast } from '@/components/feedback';
import { rules, sanitizeAmount } from '@/lib/validate';
import { useFormErrors } from '@/lib/useForm';

const WI = { cash: '💵', bank: '🏦', upi: '📱', credit_card: '💳', savings: '🐖', other: '👛' };
const TYPES = ['cash', 'bank', 'upi', 'credit_card', 'savings', 'other'];
const blank = { name: '', type: 'cash', opening_balance: '0' };
const blankTr = { wallet_id: '', to_wallet_id: '', amount: '' };

export default function Wallets() {
  const toast = useToast();
  const [list, setList] = useState(null); const [loadErr, setLoadErr] = useState('');
  const [f, setF] = useState(blank); const [editId, setEditId] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [tr, setTr] = useState(blankTr); const [trErr, setTrErr] = useState('');
  const load = () => { setLoadErr(''); return api('/wallets').then(setList).catch((e) => setLoadErr(e.message)); };
  useEffect(() => { load(); }, []);

  const wf = useFormErrors(f, {
    name: (x) => {
      const s = String(x).trim();
      if (!s) return 'Wallet name is required';
      if (s.length > 80) return 'Wallet name must be 80 characters or fewer';
      return (list || []).some((w) => w.id !== editId && w.name.trim().toLowerCase() === s.toLowerCase()) ? 'You already have a wallet with this name' : '';
    },
    opening_balance: (x) => rules.amount(x, { allowNegative: true }),
  });
  const from = (list || []).find((w) => w.id === tr.wallet_id);
  const tf = useFormErrors(tr, {
    wallet_id: (x) => (x ? '' : 'Choose where the money comes from'),
    to_wallet_id: (x, a) => (!x ? 'Choose where the money goes' : x === a.wallet_id ? 'Pick a different wallet' : ''),
    amount: (x) => rules.amount(x) || (from && from.type !== 'credit_card' && Number(x) > Number(from.balance) ? `Only ${inr(from.balance)} available in ${from.name}` : ''),
  });

  async function save(e) {
    e.preventDefault(); setErr('');
    if (!wf.check()) return;
    setBusy(true);
    try {
      await api(editId ? '/wallets/' + editId : '/wallets', { method: editId ? 'PUT' : 'POST', body: { ...f, name: f.name.trim() } });
      toast(editId ? 'Wallet updated' : 'Wallet added'); setF(blank); setEditId(null); wf.reset(); load();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  async function remove(w) {
    if (!confirm(`Delete "${w.name}"?`)) return;
    try { await api('/wallets/' + w.id, { method: 'DELETE' }); toast('Wallet deleted'); load(); }
    catch (x) { toast(x.status === 409 ? `"${w.name}" has transactions, so it can't be deleted.` : x.message, 'error'); }
  }
  async function transfer(e) {
    e.preventDefault(); setTrErr('');
    if (!tf.check()) return;
    setBusy(true);
    try {
      await api('/transactions', { method: 'POST', body: { client_txn_id: crypto.randomUUID(), type: 'transfer', ...tr, txn_date: new Date().toLocaleDateString('en-CA'), title: 'Wallet transfer' } });
      toast('Transfer complete'); setTr(blankTr); tf.reset(); load();
    } catch (x) { setTrErr(x.message); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Wallets" sub="Track where your money is. No real payments are made here." />
      {loadErr && <ErrorState message={loadErr} onRetry={load} />}
      {!list && !loadErr && <div className="h-20 rounded-2xl bg-white/70 animate-pulse" />}
      {list?.map((w) => (
        <div key={w.id} className="card flex justify-between items-center">
          <div className="flex items-center gap-3"><Avatar icon={WI[w.type]} type="transfer" size={42} /><div><p className="font-semibold">{w.name}</p><p className="text-xs text-[var(--muted)] capitalize">{w.type.replace('_', ' ')}</p></div></div>
          <div className="text-right"><p className="font-bold tabular-nums">{inr(w.balance)}</p>
            <button className="text-xs text-[var(--brand)] font-semibold mr-3" onClick={() => { setEditId(w.id); setF({ name: w.name, type: w.type, opening_balance: w.opening_balance }); wf.reset(); setErr(''); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }}>Edit</button>
            <button className="text-xs text-[#9aa0bd] hover:text-red-600" onClick={() => remove(w)}>Delete</button></div>
        </div>))}

      <form onSubmit={save} noValidate className="card space-y-3">
        <h2 className="font-bold">{editId ? 'Edit wallet' : 'New wallet'}</h2>
        <div><input className="input" placeholder="Name (e.g. HDFC Bank)" maxLength={90} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} onBlur={wf.blur('name')} aria-invalid={wf.shown('name') ? 'true' : undefined} /><FieldError>{wf.shown('name')}</FieldError></div>
        <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select>
        <div><input className="input" inputMode="decimal" placeholder="Opening balance" value={f.opening_balance} onChange={(e) => setF({ ...f, opening_balance: sanitizeAmount(e.target.value, { allowNegative: true }) })} onBlur={wf.blur('opening_balance')} aria-invalid={wf.shown('opening_balance') ? 'true' : undefined} />
          <FieldError>{wf.shown('opening_balance')}</FieldError></div>
        <FormError>{err}</FormError>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : editId ? 'Update wallet' : 'Add wallet'}</button>
        {editId && <button type="button" className="text-sm text-[var(--muted)] w-full" onClick={() => { setEditId(null); setF(blank); wf.reset(); setErr(''); }}>Cancel</button>}
      </form>

      {list && list.length > 1 && (
        <form onSubmit={transfer} noValidate className="card space-y-3">
          <h2 className="font-bold">Transfer between wallets</h2>
          <div><select className="input" value={tr.wallet_id} onChange={(e) => setTr({ ...tr, wallet_id: e.target.value })} onBlur={tf.blur('wallet_id')} aria-invalid={tf.shown('wallet_id') ? 'true' : undefined}>
            <option value="">From…</option>{list.map((w) => <option key={w.id} value={w.id}>{w.name} ({inr(w.balance)})</option>)}</select><FieldError>{tf.shown('wallet_id')}</FieldError></div>
          <div><select className="input" value={tr.to_wallet_id} onChange={(e) => setTr({ ...tr, to_wallet_id: e.target.value })} onBlur={tf.blur('to_wallet_id')} aria-invalid={tf.shown('to_wallet_id') ? 'true' : undefined}>
            <option value="">To…</option>{list.filter((w) => w.id !== tr.wallet_id).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select><FieldError>{tf.shown('to_wallet_id')}</FieldError></div>
          <div><input className="input" inputMode="decimal" placeholder="Amount (₹)" value={tr.amount} onChange={(e) => setTr({ ...tr, amount: sanitizeAmount(e.target.value) })} onBlur={tf.blur('amount')} aria-invalid={tf.shown('amount') ? 'true' : undefined} /><FieldError>{tf.shown('amount')}</FieldError></div>
          <FormError>{trErr}</FormError>
          <button className="btn" disabled={busy}>Transfer</button>
          <p className="text-xs text-[var(--muted)]">Transfers don't count as income or expense.</p>
        </form>)}
    </div>
  );
}
