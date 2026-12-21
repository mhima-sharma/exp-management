'use client';
import { PageHeader } from '@/components/ui';
import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { api, inr, getToken, isDemo } from '@/lib/api';
import { FieldError, ErrorState, useToast } from '@/components/feedback';
import { demoCsv } from '@/lib/demo';

const iso = (d) => d.toLocaleDateString('en-CA');
function defaultRange(period) {
  const to = new Date(), from = new Date();
  if (period === 'daily') from.setDate(1);
  else if (period === 'weekly') from.setDate(from.getDate() - 7 * 8);
  else if (period === 'monthly') { from.setMonth(from.getMonth() - 11); from.setDate(1); }
  else { from.setFullYear(from.getFullYear() - 4); from.setMonth(0, 1); }
  return { from: iso(from), to: iso(to) };
}

export default function Reports() {
  const toast = useToast();
  const [period, setPeriod] = useState('monthly'); const [range, setRange] = useState(defaultRange('monthly'));
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  const [tick, setTick] = useState(0);
  const rangeErr = !range.from || !range.to ? 'Choose both dates' : range.from > range.to ? '“From” must be on or before “To”' : '';
  useEffect(() => { setErr(''); if (rangeErr) return; api(`/reports?period=${period}&from=${range.from}&to=${range.to}`).then(setD).catch((e) => setErr(e.message)); }, [period, range, tick]);
  const pick = (p) => { setPeriod(p); setRange(defaultRange(p)); };

  async function csv() {
    if (isDemo()) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([demoCsv(range.from, range.to)], { type: 'text/csv' })); a.download = `transactions_${range.from}_${range.to}.csv`; a.click(); URL.revokeObjectURL(a.href); return; }
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/reports/export.csv?from=${range.from}&to=${range.to}`, { headers: { Authorization: `Bearer ${getToken()}` } }).catch(() => null);
    if (!res?.ok) return toast('Export failed. Please try again.', 'error');
    const a = document.createElement('a'); a.href = URL.createObjectURL(await res.blob()); a.download = `transactions_${range.from}_${range.to}.csv`; a.click(); URL.revokeObjectURL(a.href);
  }
  async function pdf() {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const doc = new jsPDF(); const money = (n) => 'Rs. ' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    doc.setFontSize(16); doc.text(`Expense report (${period})`, 14, 16);
    doc.setFontSize(10); doc.text(`${range.from} to ${range.to}`, 14, 23);
    doc.text(`Income: ${money(d.totals.income)}   Expenses: ${money(d.totals.expense)}   Net: ${money(Number(d.totals.income) - Number(d.totals.expense))}`, 14, 30);
    autoTable(doc, { startY: 36, head: [['Period', 'Income', 'Expense']], body: d.series.map((s) => [s.label, money(s.income), money(s.expense)]) });
    autoTable(doc, { head: [['Category', 'Type', 'Total']], body: d.byCategory.map((c) => [c.name, c.type, money(c.total)]) });
    if (d.budgets.length) autoTable(doc, { head: [['Month', 'Budget', 'Limit', 'Spent', 'Used']], body: d.budgets.map((b) => [b.month, b.category_name || 'Overall', money(b.amount), money(b.spent), Math.round((b.spent / b.amount) * 100) + '%']) });
    doc.save(`report_${range.from}_${range.to}.pdf`);
  }

  return (
    <div className="space-y-3">
      <PageHeader title="Reports" />
      <div className="grid grid-cols-4 gap-1 bg-gray-200 rounded-xl p-1 text-xs">
        {['daily', 'weekly', 'monthly', 'yearly'].map((p) => <button key={p} onClick={() => pick(p)} className={`py-2 rounded-lg capitalize ${period === p ? 'bg-white font-semibold shadow' : ''}`}>{p}</button>)}
      </div>
      <div className="flex gap-2">
        <input type="date" aria-label="From date" aria-invalid={rangeErr ? 'true' : undefined} max={range.to || undefined} className="input" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <input type="date" aria-label="To date" aria-invalid={rangeErr ? 'true' : undefined} min={range.from || undefined} className="input" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
      </div>
      <FieldError>{rangeErr}</FieldError>
      {err && <ErrorState message={err} onRetry={() => { setErr(''); setTick((t) => t + 1); }} />}
      {!d ? <p className="text-gray-400">Loading…</p> : (<>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="card"><p className="text-xs text-gray-500">Income</p><p className="text-green-600 font-semibold text-sm">{inr(d.totals.income)}</p></div>
          <div className="card"><p className="text-xs text-gray-500">Expenses</p><p className="text-red-600 font-semibold text-sm">{inr(d.totals.expense)}</p></div>
          <div className="card"><p className="text-xs text-gray-500">Net</p><p className="font-semibold text-sm">{inr(Number(d.totals.income) - Number(d.totals.expense))}</p></div>
        </div>
        <div className="card"><h2 className="font-semibold mb-2">Income vs expense</h2>
          {d.series.length ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={d.series.map((s) => ({ ...s, income: Number(s.income), expense: Number(s.expense) }))}>
                <XAxis dataKey="label" fontSize={10} /><Tooltip /><Bar dataKey="income" fill="#10b981" /><Bar dataKey="expense" fill="#ef4444" /></BarChart>
            </ResponsiveContainer>) : <p className="text-sm text-gray-400">No data in this range</p>}</div>
        <div className="card"><h2 className="font-semibold mb-2">By category</h2>
          {d.byCategory.map((c, i) => <div key={i} className="flex justify-between text-sm py-1"><span>{c.icon} {c.name} <em className="text-xs text-gray-400">{c.type}</em></span><span>{inr(c.total)}</span></div>)}
          {!d.byCategory.length && <p className="text-sm text-gray-400">Nothing here</p>}</div>
        <div className="card"><h2 className="font-semibold mb-2">Budget utilization</h2>
          {d.budgets.map((b, i) => { const pct = Math.round((Number(b.spent) / Number(b.amount)) * 100);
            return <div key={i} className="text-sm py-1"><div className="flex justify-between"><span>{b.month} · {b.category_name || 'Overall'}</span><span className={pct > 100 ? 'text-red-600' : ''}>{pct}%</span></div>
              <div className="h-1.5 bg-gray-200 rounded"><div className={`h-1.5 rounded ${pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-indigo-500'}`} style={{ width: Math.min(100, pct) + '%' }} /></div></div>; })}
          {!d.budgets.length && <p className="text-sm text-gray-400">No budgets set for these months</p>}</div>
        <div className="grid grid-cols-2 gap-2"><button className="btn" disabled={!!rangeErr} onClick={csv}>Export CSV</button><button className="btn !bg-gray-700" disabled={!!rangeErr} onClick={pdf}>Export PDF</button></div>
      </>)}
    </div>
  );
}
