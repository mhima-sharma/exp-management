'use client';
import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import Link from 'next/link';
import { api, inr } from '@/lib/api';
import { BellIcon, ArrowUp, ArrowDown } from '@/components/Icons';
import { Avatar, Money, Empty } from '@/components/ui';
import { ErrorState } from '@/components/feedback';

const COLORS = ['#4f46e5', '#06b6d4', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6', '#ec4899', '#64748b', '#84cc16'];

export default function Home() {
  const [d, setD] = useState(null); const [unread, setUnread] = useState(0); const [name, setName] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api('/auth/me').then((u) => setName(u.name.split(' ')[0])).catch(() => {}); }, []);
  useEffect(() => { api('/notifications').then((n) => setUnread(n.unread)).catch(() => {}); }, []);
  const [range, setRange] = useState({ from: '', to: '' }); const [tick, setTick] = useState(0);
  useEffect(() => {
    const qs = range.from && range.to ? `?from=${range.from}&to=${range.to}` : '';
    api('/dashboard' + qs).then((x) => { setD(x); setErr(''); }).catch((e) => setErr(e.message));
  }, [range, tick]);
  if (err) return <ErrorState message={err} onRetry={() => { setErr(''); setD(null); setTick((t) => t + 1); }} />;
  if (!d) return <div className="space-y-3"><div className="h-32 rounded-3xl bg-white/70 animate-pulse" /><div className="h-16 rounded-2xl bg-white/70 animate-pulse" /><div className="h-40 rounded-2xl bg-white/70 animate-pulse" /></div>;
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div><p className="text-sm text-[var(--muted)]">{new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}</p><h1 className="text-xl font-extrabold tracking-tight">{name || 'Welcome'} 👋</h1></div>
        <Link href="/notifications" className="relative w-11 h-11 grid place-items-center rounded-2xl bg-white border border-[var(--line)] shadow-sm" aria-label="Notifications"><BellIcon size={20} />{unread > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-5 h-5 px-1 grid place-items-center">{unread}</span>}</Link>
      </div>
      <div className="relative overflow-hidden rounded-3xl p-5 text-white bg-gradient-to-br from-[#4a3ce0] via-[#6a4df0] to-[#9b6cf7] shadow-[0_18px_36px_-14px_rgba(91,76,240,.7)]">
        <span className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" /><span className="absolute -right-2 bottom-[-3rem] w-32 h-32 rounded-full bg-white/10" />
        <p className="text-sm text-white/75">Available balance</p>
        <p className="text-[2rem] font-extrabold tracking-tight mt-0.5">{inr(d.balance)}</p>
        <p className="text-xs text-white/75 mt-1">Savings {inr(d.savings)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="card flex items-center gap-3"><span className="w-10 h-10 rounded-xl grid place-items-center bg-emerald-50 text-emerald-600"><ArrowDown size={18} /></span><div><p className="text-xs text-[var(--muted)]">Income</p><p className="font-bold text-emerald-600 text-sm">{inr(d.income)}</p></div></div>
        <div className="card flex items-center gap-3"><span className="w-10 h-10 rounded-xl grid place-items-center bg-rose-50 text-rose-600"><ArrowUp size={18} /></span><div><p className="text-xs text-[var(--muted)]">Expenses</p><p className="font-bold text-rose-600 text-sm">{inr(d.expense)}</p></div></div>
      </div>
      <div className="flex gap-2 text-sm">
        <input type="date" aria-label="From date" max={range.to || undefined} className="input" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <input type="date" aria-label="To date" min={range.from || undefined} className="input" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
      </div>
      <div className="card">
        <h2 className="font-bold mb-3">Spending by category</h2>
        {d.byCategory.length ? (
          <ResponsiveContainer width="100%" height={180}>
            <PieChart><Pie data={d.byCategory.map((c) => ({ name: c.name, value: Number(c.total) }))} dataKey="value" innerRadius={45} outerRadius={75}>
              {d.byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart>
          </ResponsiveContainer>
        ) : <p className="text-sm text-gray-400">No expenses in this range</p>}
      </div>
      <div className="card">
        <h2 className="font-bold mb-3">Income vs expense</h2>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={d.monthly.map((m) => ({ ...m, income: Number(m.income), expense: Number(m.expense) }))}>
            <XAxis dataKey="month" fontSize={11} /><Tooltip /><Bar dataKey="income" fill="#10b981" /><Bar dataKey="expense" fill="#ef4444" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="card">
        <div className="flex justify-between items-center mb-3"><h2 className="font-bold">Recent</h2><Link href="/history" className="link">See all</Link></div>
        {!d.recent.length && <Empty icon="🧾" title="Nothing yet" text="Tap + to add your first transaction." />}
        <div className="space-y-3">{d.recent.map((t) => (
          <div key={t.id} className="flex items-center gap-3">
            <Avatar icon={t.category_icon} type={t.type} size={42} />
            <div className="flex-1 min-w-0"><p className="font-semibold truncate">{t.title || t.category_name || 'Transfer'}</p><p className="text-xs text-[var(--muted)]">{t.category_name || t.type} · {t.txn_date}</p></div>
            <Money type={t.type} value={t.amount} className="text-sm" />
          </div>))}</div>
      </div>
    </div>
  );
}
