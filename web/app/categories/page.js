'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/ui';
import { FieldError, FormError, ErrorState, useToast } from '@/components/feedback';
import { rules } from '@/lib/validate';
import { useFormErrors } from '@/lib/useForm';

const MAX = 4;

export default function Categories() {
  const toast = useToast();
  const [list, setList] = useState(null); const [loadErr, setLoadErr] = useState('');
  const [f, setF] = useState({ name: '', type: 'expense', icon: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => { setLoadErr(''); return api('/categories').then(setList).catch((e) => setLoadErr(e.message)); };
  useEffect(() => { load(); }, []);

  const customCount = (list || []).filter((c) => !c.is_default).length;
  const full = customCount >= MAX;
  const v = useFormErrors(f, {
    name: (x) => {
      const s = String(x).trim();
      if (!s) return 'Category name is required';
      if (s.length > 60) return 'Name must be 60 characters or fewer';
      return (list || []).some((c) => c.type === f.type && c.name.trim().toLowerCase() === s.toLowerCase()) ? `You already have an ${f.type} category called "${s}"` : '';
    },
    icon: (x) => (x && [...x].length > 2 ? 'Use a single emoji' : ''),
  });

  async function add(e) {
    e.preventDefault(); setErr('');
    if (full) return setErr(`You can add at most ${MAX} custom categories. Delete one first.`);
    if (!v.check()) return;
    setBusy(true);
    try { await api('/categories', { method: 'POST', body: { name: f.name.trim(), type: f.type, icon: f.icon || undefined } }); toast('Category added'); setF({ ...f, name: '', icon: '' }); v.reset(); load(); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  async function del(c) {
    if (!confirm(`Delete "${c.name}"? Past transactions keep their category name.`)) return;
    try { await api('/categories/' + c.id, { method: 'DELETE' }); toast('Category deleted'); load(); } catch (x) { toast(x.message, 'error'); }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Categories" sub="Default ones are fixed. Add up to 4 of your own." />
      {loadErr && <ErrorState message={loadErr} onRetry={load} />}
      {!list && !loadErr && <div className="h-32 rounded-2xl bg-white/70 animate-pulse" />}
      {list && ['expense', 'income'].map((t) => (
        <div key={t} className="card"><h2 className="font-bold capitalize mb-2">{t}</h2>
          <div className="flex flex-wrap gap-2">
            {list.filter((c) => c.type === t).map((c) => (
              <span key={c.id} className="chip">{c.icon} {c.name}
                {!c.is_default && <button className="ml-1 text-[#9aa0bd] hover:text-red-600 text-base leading-none" onClick={() => del(c)} aria-label={`Delete ${c.name}`}>×</button>}</span>))}
          </div></div>))}
      <form onSubmit={add} noValidate className="card space-y-3">
        <h2 className="font-bold">Custom category <span className="text-xs text-[var(--muted)] font-normal">({customCount}/{MAX} used)</span></h2>
        <div className="flex gap-2">
          <div className="w-20"><input className="input text-center" placeholder="🏷️" value={f.icon} onChange={(e) => setF({ ...f, icon: e.target.value })} onBlur={v.blur('icon')} aria-label="Emoji" aria-invalid={v.shown('icon') ? 'true' : undefined} /></div>
          <div className="flex-1"><input className="input" placeholder="Name" maxLength={70} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} onBlur={v.blur('name')} aria-invalid={v.shown('name') ? 'true' : undefined} /></div>
        </div>
        <FieldError>{v.shown('icon') || v.shown('name')}</FieldError>
        <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="expense">Expense</option><option value="income">Income</option></select>
        <FormError>{err}</FormError>
        <button className="btn" disabled={full || busy}>{busy ? 'Adding…' : 'Add category'}</button>
        {full && <p className="text-xs text-[var(--muted)]">Limit reached. Delete a custom category to add a new one.</p>}
      </form>
    </div>
  );
}
