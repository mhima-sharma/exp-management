export const TONES = { expense: 'bg-rose-50 text-rose-600', income: 'bg-emerald-50 text-emerald-600', transfer: 'bg-indigo-50 text-indigo-600' };
export const TEXT = { expense: 'text-rose-600', income: 'text-emerald-600', transfer: 'text-indigo-600' };

export function PageHeader({ title, sub, action }) {
  return (
    <div className="flex items-end justify-between pb-1">
      <div><h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>{sub && <p className="text-sm text-[var(--muted)] mt-0.5">{sub}</p>}</div>
      {action}
    </div>
  );
}
export function Avatar({ icon, type = 'expense', size = 44 }) {
  return <span style={{ width: size, height: size }} className={`shrink-0 grid place-items-center rounded-2xl text-xl ${TONES[type] || TONES.expense}`}>{icon || (type === 'transfer' ? '⇄' : '•')}</span>;
}
export function Segmented({ options, value, onChange }) {
  return (
    <div className="grid gap-1 bg-white border border-[var(--line)] rounded-2xl p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }} role="tablist">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${value === o.value ? (o.active || 'bg-[var(--brand)] text-white shadow') : 'text-[var(--muted)]'}`}>{o.label}</button>))}
    </div>
  );
}
export function Chip({ active, children, ...p }) {
  return <button type="button" {...p} className={`shrink-0 rounded-2xl border-2 px-3 py-2 text-sm font-medium transition-all ${active ? 'border-[var(--brand)] bg-indigo-50 text-[var(--brand)]' : 'border-transparent bg-white text-[var(--ink)] shadow-sm'}`}>{children}</button>;
}
export function Empty({ icon = '🗂️', title, text }) {
  return <div className="text-center py-10"><div className="text-4xl mb-2">{icon}</div><p className="font-semibold">{title}</p>{text && <p className="text-sm text-[var(--muted)] mt-1">{text}</p>}</div>;
}
export function Money({ type, value, className = '' }) {
  const sign = type === 'expense' ? '−' : type === 'income' ? '+' : '';
  return <span className={`font-bold tabular-nums ${TEXT[type] || ''} ${className}`}>{sign}{'₹' + Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>;
}
export function dayLabel(iso) {
  const t = new Date().toLocaleDateString('en-CA'); const y = new Date(Date.now() - 864e5).toLocaleDateString('en-CA');
  if (iso === t) return 'Today'; if (iso === y) return 'Yesterday';
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}
