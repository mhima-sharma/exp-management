'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, setToken, isDemo } from '@/lib/api';
import { resetDemo } from '@/lib/demo';
import { PageHeader } from '@/components/ui';
import InstallButton from '@/components/InstallButton';
import { FieldError, FormError, ErrorState, useToast } from '@/components/feedback';
import { rules } from '@/lib/validate';
import { useFormErrors } from '@/lib/useForm';

const MENU = [
  ['/wallets', '👛', 'Wallets', 'Cash, bank, UPI and more', 'bg-sky-50'],
  ['/categories', '🏷️', 'Categories', 'Default and custom', 'bg-amber-50'],
  ['/recurring', '🔁', 'Recurring', 'Rent, bills, salary', 'bg-violet-50'],
  ['/reports', '📑', 'Reports & export', 'CSV and PDF', 'bg-emerald-50'],
  ['/notifications', '🔔', 'Notifications', 'Alerts and preferences', 'bg-rose-50'],
];

const INFO = [['/about', 'About us'], ['/resources', 'Resources & guides'], ['/contact', 'Contact us'], ['/privacy-policy', 'Privacy policy'], ['/terms', 'Terms of service'], ['/disclaimer', 'Disclaimer']];

export default function Profile() {
  const router = useRouter(); const toast = useToast();
  const [u, setU] = useState(null); const [loadErr, setLoadErr] = useState(''); const [name, setName] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const v = useFormErrors({ name }, { name: rules.name });
  const load = () => { setLoadErr(''); api('/auth/me').then((x) => { setU(x); setName(x.name); }).catch((e) => setLoadErr(e.message)); };
  useEffect(load, []);

  async function save(e) {
    e.preventDefault(); setErr('');
    if (!v.check()) return;
    setBusy(true);
    try { await api('/auth/me', { method: 'PUT', body: { name: name.trim() } }); setU({ ...u, name: name.trim() }); toast('Profile saved'); v.reset(); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  if (loadErr) return <ErrorState message={loadErr} onRetry={load} />;
  if (!u) return <div className="h-40 rounded-3xl bg-white/70 animate-pulse" />;
  return (
    <div className="space-y-4">
      <PageHeader title="Profile" />
      <div className="card flex items-center gap-4">
        <span className="w-16 h-16 rounded-full grid place-items-center text-2xl font-extrabold text-white bg-gradient-to-br from-[#5b4cf0] to-[#8b5cf6]">{(u.name || '?')[0].toUpperCase()}</span>
        <div className="flex-1 min-w-0"><p className="font-bold text-lg truncate">{u.name}</p><p className="text-sm text-[var(--muted)] truncate">{u.email}</p></div>
      </div>
      <form onSubmit={save} noValidate className="card space-y-2.5">
        <label className="text-sm font-semibold" htmlFor="pname">Display name</label>
        <input id="pname" className="input" maxLength={110} value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} onBlur={v.blur('name')} aria-invalid={v.shown('name') ? 'true' : undefined} />
        <FieldError>{v.shown('name')}</FieldError>
        <FormError>{err}</FormError>
        <button className="btn" disabled={busy || name.trim() === u.name}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
      <div className="card !p-0 divide-y divide-[var(--line)] overflow-hidden">
        {MENU.map(([h, i, l, s, bg]) => (
          <Link key={h} href={h} className="flex items-center gap-3 p-3.5 active:bg-gray-50">
            <span className={`w-11 h-11 grid place-items-center rounded-2xl text-xl ${bg}`}>{i}</span>
            <span className="flex-1"><span className="block font-semibold">{l}</span><span className="block text-xs text-[var(--muted)]">{s}</span></span>
            <span className="text-[#b7bbd3] text-xl">›</span></Link>))}
      </div>
      <details className="group card !p-0 overflow-hidden">
        <summary className="flex items-center gap-3 p-3.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <span className="w-11 h-11 grid place-items-center rounded-2xl text-xl bg-indigo-50">📄</span>
          <span className="flex-1"><span className="block font-semibold">About & legal</span><span className="block text-xs text-[var(--muted)]">About, contact, policies, guides</span></span>
          <span className="text-[#b7bbd3] text-xl transition-transform group-open:rotate-90">›</span>
        </summary>
        <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
          {INFO.map(([h, l]) => <Link key={h} href={h} className="flex items-center justify-between px-5 py-3 text-sm font-medium active:bg-gray-50">{l}<span className="text-[#b7bbd3]">›</span></Link>)}
        </div>
      </details>
      <InstallButton variant="card" />
      {isDemo() && <button className="w-full rounded-2xl border border-[var(--line)] bg-white py-3 text-sm font-semibold" onClick={() => { if (confirm('Reset all demo data?')) { resetDemo(); location.reload(); } }}>Reset demo data</button>}
      <button className="w-full rounded-2xl bg-white border border-rose-200 text-rose-600 py-3 font-semibold" onClick={() => { setToken(null); router.replace('/login'); }}>Log out</button>
      <p className="text-center text-xs text-[#a3a8c4] pt-2">ExpenseHub · © {new Date().getFullYear()} All rights reserved</p>
    </div>
  );
}
