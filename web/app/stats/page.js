'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { api, inr } from '@/lib/api';
import { PageHeader, Avatar, Empty } from '@/components/ui';
import { ErrorState } from '@/components/feedback';

const COLORS = ['#5b4cf0', '#06b6d4', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6', '#ec4899', '#64748b', '#84cc16'];
const WI = { cash: '💵', bank: '🏦', upi: '📱', credit_card: '💳', savings: '🐖', other: '👛' };

export default function Stats() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const load = () => { setErr(''); api('/dashboard').then(setD).catch((e) => setErr(e.message)); };
  useEffect(load, []);
  if (err) return <ErrorState message={err} onRetry={load} />;
  if (!d) return <div className="space-y-3"><div className="h-56 rounded-3xl bg-white/70 animate-pulse" /><div className="h-40 rounded-2xl bg-white/70 animate-pulse" /></div>;
  const total = d.byCategory.reduce((a, c) => a + Number(c.total), 0);
  return (
    <div className="space-y-4">
      <PageHeader title="Statistics" sub="This month" action={<Link href="/reports" className="link">Full reports ›</Link>} />
      <div className="card">
        <h2 className="font-bold mb-2">Where your money went</h2>
        {total > 0 ? (<>
          <div className="relative">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart><Pie data={d.byCategory.map((c) => ({ name: c.name, value: Number(c.total) }))} dataKey="value" innerRadius={62} outerRadius={88} paddingAngle={2} stroke="none">
                {d.byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie></PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 grid place-items-center pointer-events-none"><div className="text-center"><p className="text-xs text-[var(--muted)]">Total spent</p><p className="text-xl font-extrabold">{inr(total)}</p></div></div>
          </div>
          <div className="space-y-2.5 mt-2">
            {d.byCategory.map((c, i) => (
              <div key={c.name}><div className="flex items-center gap-2 text-sm"><span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} /><span className="flex-1">{c.icon} {c.name}</span>
                <span className="font-semibold">{inr(c.total)}</span><span className="text-xs text-[var(--muted)] w-9 text-right">{Math.round((Number(c.total) / total) * 100)}%</span></div></div>))}
          </div></>) : <Empty icon="📊" title="No spending yet" text="Add an expense to see your breakdown." />}
      </div>
      <div className="card">
        <h2 className="font-bold mb-3">Wallets</h2>
        <div className="space-y-3">
          {d.wallets.map((w) => <div key={w.id} className="flex items-center gap-3"><Avatar icon={WI[w.type] || '👛'} type="transfer" size={40} /><span className="flex-1 font-medium">{w.name}</span><span className="font-bold tabular-nums">{inr(w.balance)}</span></div>)}
        </div>
      </div>
    </div>
  );
}
