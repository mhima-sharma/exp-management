// Frontend-only demo backend: mimics the REST API using localStorage. No server or DB needed.
const KEY = 'demo_db';
const today = () => new Date().toLocaleDateString('en-CA');
const uid = () => crypto.randomUUID();
const c = (s) => Math.round(Number(s) * 100);
const f = (n) => (n / 100).toFixed(2);
const fail = (m, status = 400) => Object.assign(new Error(m), { status });
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };

function nextDate(iso, freq) {
  const [y, m, day] = iso.split('-').map(Number);
  if (freq === 'daily') return addDays(iso, 1);
  if (freq === 'weekly') return addDays(iso, 7);
  const t = new Date(y, m - 1 + (freq === 'monthly' ? 1 : 12), 1);
  t.setDate(Math.min(day, new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
  return t.toLocaleDateString('en-CA');
}

function seed() {
  const E = [['Food', '🍔'], ['Travel', '🚌'], ['Shopping', '🛍️'], ['Rent', '🏠'], ['Healthcare', '💊'], ['Education', '🎓'], ['Entertainment', '🎬'], ['Bills', '🧾'], ['Others', '📦']];
  const I = [['Salary', '💼'], ['Business', '🏢'], ['Freelance', '💻'], ['Investment returns', '📈'], ['Bonus', '🎁'], ['Others', '📦']];
  const categories = [...E.map(([n, i]) => ({ id: 'e-' + n, name: n, type: 'expense', icon: i, is_default: 1 })), ...I.map(([n, i]) => ({ id: 'i-' + n, name: n, type: 'income', icon: i, is_default: 1 }))];
  const wallets = [
    { id: 'w-cash', name: 'Cash', type: 'cash', opening_balance: '15000.00', is_savings: 0 },
    { id: 'w-bank', name: 'HDFC Bank', type: 'bank', opening_balance: '25000.00', is_savings: 0 },
    { id: 'w-upi', name: 'UPI', type: 'upi', opening_balance: '3000.00', is_savings: 0 },
    { id: 'w-sav', name: 'Savings', type: 'savings', opening_balance: '40000.00', is_savings: 1 },
  ];
  const txns = []; let n = 0; let seedN = 7;
  const rnd = () => { seedN = (seedN * 9301 + 49297) % 233280; return seedN / 233280; };
  const add = (type, wallet_id, category_id, title, amount, date, pm = null) =>
    txns.push({ id: 'seed-' + ++n, client_txn_id: 'seed-' + n, type, wallet_id, to_wallet_id: null, category_id, title, amount: f(Math.round(amount * 100)), txn_date: date, payment_method: pm, notes: null, created_at: date + 'T' + String(10 + (n % 10)).padStart(2, '0') + ':00' });
  const now = new Date();
  for (let m = 5; m >= 0; m--) {
    const base = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const d = (day) => { const x = new Date(base.getFullYear(), base.getMonth(), day); return x <= now ? x.toLocaleDateString('en-CA') : null; };
    const put = (day, ...a) => { const dt = d(day); if (dt) add(...a.slice(0, 4), a[4], dt, a[5]); };
    put(1, 'income', 'w-bank', 'i-Salary', 'Monthly salary', 52000);
    const d10 = d(10); // monthly move to savings (a transfer: not income or expense)
    if (d10) { n++; txns.push({ id: 'seed-' + n, client_txn_id: 'seed-' + n, type: 'transfer', wallet_id: 'w-bank', to_wallet_id: 'w-sav', category_id: null, title: 'Move to savings', amount: '25000.00', txn_date: d10, payment_method: null, notes: null, created_at: d10 + 'T09:00' }); }
    put(3, 'expense', 'w-bank', 'e-Rent', 'House rent', 15000, 'bank');
    put(5, 'expense', 'w-bank', 'e-Bills', 'Electricity bill', 1200 + Math.round(rnd() * 600), 'bank');
    put(7, 'expense', 'w-upi', 'e-Bills', 'Internet', 799, 'upi');
    if (m % 2 === 0) put(12, 'income', 'w-upi', 'i-Freelance', 'Freelance project', 6000 + Math.round(rnd() * 5000));
    const foods = ['Groceries', 'Lunch', 'Dinner out', 'Swiggy', 'Coffee'];
    for (let k = 0; k < 7; k++) put(2 + k * 4, 'expense', rnd() > .5 ? 'w-upi' : 'w-cash', 'e-Food', foods[k % 5], 150 + Math.round(rnd() * 650), rnd() > .5 ? 'upi' : 'cash');
    put(9, 'expense', 'w-upi', 'e-Travel', 'Cab rides', 400 + Math.round(rnd() * 500), 'upi');
    put(15, 'expense', 'w-bank', 'e-Shopping', 'Clothes', 1500 + Math.round(rnd() * 2500), 'card');
    put(20, 'expense', 'w-upi', 'e-Entertainment', 'Movie night', 600, 'upi');
    put(22, 'expense', 'w-cash', 'e-Healthcare', 'Pharmacy', 300 + Math.round(rnd() * 400), 'cash');
  }
  const month = today().slice(0, 7);
  const pk = new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString('en-CA').slice(0, 7);
  const pt = txns.filter((t) => t.txn_date.slice(0, 7) === pk && t.type !== 'transfer');
  const tot = (ty) => pt.filter((t) => t.type === ty).reduce((a, t) => a + c(t.amount), 0);
  const rs = (n) => '₹' + (n / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 });
  const stamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const net = tot('income') - tot('expense');
  const extraNotifs = [
    { id: uid(), type: 'summary', title: `Your ${new Date(pk + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} summary`, body: `Income ${rs(tot('income'))}, spent ${rs(tot('expense'))}. ${net >= 0 ? 'You saved ' + rs(net) : 'You overspent by ' + rs(-net)}.`, read_at: null, created_at: stamp, dedupe_key: 'sample-summary' },
    { id: uid(), type: 'recurring', title: 'House rent due tomorrow', body: '₹15,000 will be added to your expenses tomorrow.', read_at: null, created_at: stamp, dedupe_key: 'sample-reminder' },
  ];
  return {
    user: { name: 'Demo User', email: 'demo@local.test' }, wallets, categories, txns,
    budgets: [{ id: uid(), category_id: null, month, amount: '35000.00' }, { id: uid(), category_id: 'e-Food', month, amount: '6000.00' }, { id: uid(), category_id: 'e-Shopping', month, amount: '3000.00' }],
    recurring: [{ id: uid(), type: 'expense', wallet_id: 'w-bank', category_id: 'e-Rent', title: 'House rent', amount: '15000.00', frequency: 'monthly', next_run_date: nextDate(today().slice(0, 8) + '03', 'monthly') > today() ? nextDate(today().slice(0, 8) + '03', 'monthly') : today(), active: 1 }],
    notifs: [{ id: uid(), type: 'budget', title: 'Welcome to demo mode', body: 'This is sample data stored only in your browser. Add expenses to trigger budget alerts.', read_at: null, created_at: new Date().toISOString().slice(0, 19).replace('T', ' '), dedupe_key: 'welcome' }, ...extraNotifs],
    prefs: { budget_alerts: 1, push_enabled: 1, recurring_reminders: 1, monthly_summary: 1, sync_status: 1, daily_reminder: 1 },
  };
}

const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return s; } catch {} const s = seed(); save(s); return s; };
const save = (s) => localStorage.setItem(KEY, JSON.stringify(s));
export const resetDemo = () => localStorage.removeItem(KEY);

const catOf = (db, id) => db.categories.find((x) => x.id === id);
const balance = (db, w) => {
  let b = c(w.opening_balance);
  for (const t of db.txns) {
    if (t.wallet_id === w.id) b += t.type === 'income' ? c(t.amount) : -c(t.amount); // expense & transfer-out decrease
    if (t.type === 'transfer' && t.to_wallet_id === w.id) b += c(t.amount);
  }
  return b;
};
const walletsOut = (db) => db.wallets.map((w) => ({ ...w, balance: f(balance(db, w)) }));
const enrich = (db, t) => { const k = catOf(db, t.category_id); return { ...t, category_name: k?.name, category_icon: k?.icon, wallet_name: db.wallets.find((w) => w.id === t.wallet_id)?.name }; };
const spent = (db, b) => db.txns.filter((t) => t.type === 'expense' && t.txn_date.slice(0, 7) === b.month && (!b.category_id || t.category_id === b.category_id)).reduce((a, t) => a + c(t.amount), 0);

function notify(db, n) {
  if (db.notifs.some((x) => x.dedupe_key === n.dedupeKey)) return;
  db.notifs.unshift({ id: uid(), type: n.type, title: n.title, body: n.body, read_at: null, created_at: new Date().toISOString().slice(0, 19).replace('T', ' '), dedupe_key: n.dedupeKey });
}
function checkBudgets(db, t) {
  if (!db.prefs.budget_alerts || t.type !== 'expense') return;
  const month = t.txn_date.slice(0, 7);
  for (const b of db.budgets.filter((b) => b.month === month && (!b.category_id || b.category_id === t.category_id))) {
    const pct = (spent(db, b) / c(b.amount)) * 100; const label = b.category_id ? catOf(db, b.category_id)?.name + ' budget' : 'Monthly budget';
    for (const th of [100, 80]) if (pct >= th) { notify(db, { type: 'budget', dedupeKey: `b:${b.id}:${month}:${th}`, title: th === 100 ? `${label} exceeded` : `${label} at 80%`, body: `You've spent ₹${f(spent(db, b))} of ₹${b.amount} (${Math.round(pct)}%) for ${month}.` }); break; }
  }
}

function createTxn(db, d) {
  const ex = db.txns.find((t) => t.client_txn_id === d.client_txn_id);
  if (ex) return { id: ex.id, duplicate: true };
  if (!/^\d+(\.\d{1,2})?$/.test(String(d.amount)) || Number(d.amount) <= 0) throw fail('Amount must be > 0');
  if (!db.wallets.some((w) => w.id === d.wallet_id)) throw fail('Invalid wallet');
  if (d.type === 'transfer' && (!d.to_wallet_id || d.to_wallet_id === d.wallet_id || !db.wallets.some((w) => w.id === d.to_wallet_id))) throw fail('Transfer needs a different destination wallet');
  if (d.type !== 'transfer' && !catOf(db, d.category_id)) throw fail('Category is required');
  const t = { id: uid(), client_txn_id: d.client_txn_id, type: d.type, wallet_id: d.wallet_id, to_wallet_id: d.to_wallet_id || null, category_id: d.category_id || null, title: d.title || null, amount: f(c(d.amount)), txn_date: d.txn_date, payment_method: d.payment_method || null, notes: d.notes || null, recurring_id: d.recurring_id || null, created_at: new Date().toISOString() };
  db.txns.push(t); checkBudgets(db, t);
  return { id: t.id, duplicate: false };
}

function runRecurring(db) {
  for (const r of db.recurring.filter((r) => r.active)) {
    let n = 0;
    while (r.next_run_date <= today() && n++ < 366) {
      createTxn(db, { client_txn_id: `rec-${r.id}-${r.next_run_date}`, type: r.type, wallet_id: r.wallet_id, category_id: r.category_id, title: r.title, amount: r.amount, txn_date: r.next_run_date, recurring_id: r.id });
      r.next_run_date = nextDate(r.next_run_date, r.frequency);
    }
  }
}

const groupKey = (period, date) => {
  if (period === 'daily') return date;
  if (period === 'weekly') { const d = new Date(date + 'T00:00:00'); return addDays(date, -((d.getDay() + 6) % 7)); }
  if (period === 'monthly') return date.slice(0, 7);
  return date.slice(0, 4);
};

function report(db, q) {
  const period = ['daily', 'weekly', 'monthly', 'yearly'].includes(q.period) ? q.period : 'monthly';
  const to = q.to || today(), from = q.from || to.slice(0, 8) + '01';
  const rows = db.txns.filter((t) => t.type !== 'transfer' && t.txn_date >= from && t.txn_date <= to);
  const map = {};
  for (const t of rows) { const k = groupKey(period, t.txn_date); map[k] ||= { label: k, income: 0, expense: 0 }; map[k][t.type] += c(t.amount); }
  const series = Object.values(map).sort((a, b) => a.label.localeCompare(b.label)).map((s) => ({ label: s.label, income: f(s.income), expense: f(s.expense) }));
  const cat = {};
  for (const t of rows) { const k = catOf(db, t.category_id); if (!k) continue; const key = k.id + t.type; cat[key] ||= { name: k.name, icon: k.icon, type: t.type, total: 0 }; cat[key].total += c(t.amount); }
  const byCategory = Object.values(cat).sort((a, b) => a.type.localeCompare(b.type) || b.total - a.total).map((x) => ({ ...x, total: f(x.total) }));
  const budgets = db.budgets.filter((b) => b.month >= from.slice(0, 7) && b.month <= to.slice(0, 7)).map((b) => ({ month: b.month, amount: b.amount, category_name: catOf(db, b.category_id)?.name || null, category_icon: catOf(db, b.category_id)?.icon || null, spent: f(spent(db, b)) }));
  const sum = (k) => series.reduce((a, s) => a + c(s[k]), 0);
  return { period, from, to, totals: { income: f(sum('income')), expense: f(sum('expense')) }, series, byCategory, budgets };
}

export function demoCsv(from, to) {
  const db = load();
  const esc = (v) => { let s = v == null ? '' : String(v); if (/^[=+\-@]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = db.txns.filter((t) => t.txn_date >= from && t.txn_date <= to).sort((a, b) => a.txn_date.localeCompare(b.txn_date));
  return '\ufeff' + [['Date', 'Type', 'Title', 'Category', 'Wallet', 'To wallet', 'Amount', 'Payment method', 'Notes'].join(','),
    ...rows.map((t) => [t.txn_date, t.type, t.title, catOf(db, t.category_id)?.name, db.wallets.find((w) => w.id === t.wallet_id)?.name, db.wallets.find((w) => w.id === t.to_wallet_id)?.name, t.amount, t.payment_method, t.notes].map(esc).join(','))].join('\r\n');
}

export async function demoApi(method, rawPath, body = {}) {
  const url = new URL(rawPath, 'http://demo'); const path = url.pathname; const q = Object.fromEntries(url.searchParams);
  const db = load(); let out;
  const m = (re) => path.match(re);
  let mm;

  if (path === '/auth/me') { if (method === 'PUT') db.user.name = body.name; out = method === 'PUT' ? { ok: true } : { id: 'demo', ...db.user }; }
  else if (path === '/auth/change-password') out = { ok: true };
  else if (path === '/dashboard') {
    const now = new Date(); const from = q.from || new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-CA'); const to = q.to || today();
    const inR = db.txns.filter((t) => t.txn_date >= from && t.txn_date <= to && t.type !== 'transfer');
    const w = walletsOut(db); const tot = (fn) => w.filter(fn).reduce((a, x) => a + c(x.balance), 0);
    const cat = {}; for (const t of inR.filter((t) => t.type === 'expense')) { const k = catOf(db, t.category_id); cat[k.id] ||= { name: k.name, icon: k.icon, total: 0 }; cat[k.id].total += c(t.amount); }
    const mo = {}; for (const t of db.txns.filter((t) => t.type !== 'transfer')) { const k = t.txn_date.slice(0, 7); mo[k] ||= { month: k, income: 0, expense: 0 }; mo[k][t.type] += c(t.amount); }
    out = {
      range: { from, to }, income: f(inR.filter((t) => t.type === 'income').reduce((a, t) => a + c(t.amount), 0)), expense: f(inR.filter((t) => t.type === 'expense').reduce((a, t) => a + c(t.amount), 0)),
      balance: f(tot(() => true)), savings: f(tot((x) => x.is_savings)), wallets: w,
      byCategory: Object.values(cat).sort((a, b) => b.total - a.total).map((x) => ({ ...x, total: f(x.total) })),
      monthly: Object.values(mo).sort((a, b) => a.month.localeCompare(b.month)).slice(-6).map((x) => ({ month: x.month, income: f(x.income), expense: f(x.expense) })),
      recent: [...db.txns].sort((a, b) => b.txn_date.localeCompare(a.txn_date) || b.created_at.localeCompare(a.created_at)).slice(0, 5).map((t) => enrich(db, t)),
    };
  }
  else if (path === '/notifications' && method === 'GET') out = { unread: db.notifs.filter((n) => !n.read_at).length, items: db.notifs.slice(0, 50) };
  else if (path === '/notifications/read-all') { db.notifs.forEach((n) => (n.read_at ||= 'now')); out = { ok: true }; }
  else if (path === '/notifications/prefs') { if (method === 'PUT') { db.prefs = { budget_alerts: +!!body.budget_alerts, push_enabled: +!!body.push_enabled, recurring_reminders: +!!body.recurring_reminders, monthly_summary: +!!body.monthly_summary, sync_status: +!!body.sync_status, daily_reminder: body.daily_reminder === undefined ? 1 : +!!body.daily_reminder }; out = { ok: true }; } else out = { recurring_reminders: 1, monthly_summary: 1, sync_status: 1, daily_reminder: 1, ...db.prefs, push_available: false, vapid_public_key: null }; }
  else if (path === '/notifications/subscribe') throw fail('Push is not available in demo mode');
  else if (path === '/categories') {
    if (method === 'POST') {
      if (db.categories.filter((x) => !x.is_default).length >= 4) throw fail('You can add at most 4 custom categories. Delete one to add another.');
      const id = uid(); db.categories.push({ id, name: body.name, type: body.type, icon: body.icon || '🏷️', is_default: 0 }); out = { id };
    } else out = db.categories;
  }
  else if ((mm = m(/^\/categories\/(.+)$/)) && method === 'DELETE') { db.categories = db.categories.filter((x) => x.id !== mm[1] || x.is_default); out = { ok: true }; }
  else if (path === '/wallets') {
    if (method === 'POST') { const id = uid(); db.wallets.push({ id, name: body.name, type: body.type, opening_balance: f(c(body.opening_balance || 0)), is_savings: +(body.type === 'savings') }); out = { id }; } else out = walletsOut(db);
  }
  else if ((mm = m(/^\/wallets\/(.+)$/))) {
    const w = db.wallets.find((x) => x.id === mm[1]); if (!w) throw fail('Not found', 404);
    if (method === 'PUT') { Object.assign(w, { name: body.name, type: body.type, opening_balance: f(c(body.opening_balance || 0)), is_savings: +(body.type === 'savings') }); out = { ok: true }; }
    else { if (db.txns.some((t) => t.wallet_id === w.id || t.to_wallet_id === w.id)) throw fail('Wallet has transactions', 409); db.wallets = db.wallets.filter((x) => x.id !== w.id); out = { ok: true }; }
  }
  else if (path === '/transactions/sync') {
    const delayed = new Set(body.delayed_ids || []);
    const results = (body.items || []).map((it) => { try { const r = createTxn(db, it); return { client_txn_id: it.client_txn_id, status: 'synced', id: r.id, duplicate: r.duplicate }; } catch (e) { return { client_txn_id: it.client_txn_id, status: 'rejected', error: e.message }; } });
    const ok = results.filter((r) => r.status === 'synced' && !r.duplicate && delayed.has(r.client_txn_id));
    const bad = results.filter((r) => r.status === 'rejected' && delayed.has(r.client_txn_id));
    if (db.prefs.sync_status !== 0) {
      if (ok.length) notify(db, { type: 'sync', title: `${ok.length} offline transaction${ok.length > 1 ? 's' : ''} synced`, body: 'Saved on this device while offline and now in your account.', dedupeKey: 'sync:' + ok.map((r) => r.client_txn_id).join() });
      if (bad.length) notify(db, { type: 'sync', title: `${bad.length} transaction${bad.length > 1 ? 's' : ''} could not be synced`, body: 'Open History to review.', dedupeKey: 'sync-fail:' + bad.map((r) => r.client_txn_id).join() });
    }
    out = { results };
  }
  else if (path === '/transactions' && method === 'POST') out = createTxn(db, body);
  else if (path === '/transactions') {
    const page = Math.max(1, +q.page || 1), limit = Math.min(100, +q.limit || 20);
    let rows = db.txns.filter((t) => (!q.type || t.type === q.type) && (!q.wallet_id || t.wallet_id === q.wallet_id) && (!q.category_id || t.category_id === q.category_id) && (!q.from || t.txn_date >= q.from) && (!q.to || t.txn_date <= q.to) && (!q.search || `${t.title} ${t.notes}`.toLowerCase().includes(q.search.toLowerCase())));
    const by = { date_desc: (a, b) => b.txn_date.localeCompare(a.txn_date) || b.created_at.localeCompare(a.created_at), date_asc: (a, b) => a.txn_date.localeCompare(b.txn_date), amount_desc: (a, b) => c(b.amount) - c(a.amount), amount_asc: (a, b) => c(a.amount) - c(b.amount) };
    rows = rows.sort(by[q.sort] || by.date_desc).slice((page - 1) * limit, page * limit);
    out = { page, limit, items: rows.map((t) => enrich(db, t)) };
  }
  else if ((mm = m(/^\/transactions\/([^/]+)$/)) && method === 'DELETE') { db.txns = db.txns.filter((t) => t.id !== mm[1]); out = { ok: true }; }
  else if (path === '/budgets') {
    if (method === 'PUT') {
      const ex = db.budgets.find((b) => b.month === body.month && (b.category_id || null) === (body.category_id || null));
      if (ex) ex.amount = f(c(body.amount)); else db.budgets.push({ id: uid(), category_id: body.category_id || null, month: body.month, amount: f(c(body.amount)) });
      out = { ok: true };
    } else {
      const month = q.month || today().slice(0, 7);
      out = db.budgets.filter((b) => b.month === month).map((b) => ({ ...b, category_name: catOf(db, b.category_id)?.name, category_icon: catOf(db, b.category_id)?.icon, spent: f(spent(db, b)), remaining: f(c(b.amount) - spent(db, b)) }));
    }
  }
  else if ((mm = m(/^\/budgets\/(.+)$/)) && method === 'DELETE') { db.budgets = db.budgets.filter((b) => b.id !== mm[1]); out = { ok: true }; }
  else if (path === '/recurring') {
    if (method === 'POST') { const id = uid(); db.recurring.push({ id, ...body, amount: f(c(body.amount)), active: 1 }); runRecurring(db); out = { id }; }
    else { runRecurring(db); out = db.recurring.map((r) => ({ ...r, wallet_name: db.wallets.find((w) => w.id === r.wallet_id)?.name, category_name: catOf(db, r.category_id)?.name, category_icon: catOf(db, r.category_id)?.icon })).sort((a, b) => a.next_run_date.localeCompare(b.next_run_date)); }
  }
  else if ((mm = m(/^\/recurring\/(.+)$/))) {
    if (method === 'PATCH') { const r = db.recurring.find((x) => x.id === mm[1]); if (r) r.active = +!!body.active; } else db.recurring = db.recurring.filter((x) => x.id !== mm[1]);
    out = { ok: true };
  }
  else if (path === '/reports') out = report(db, q);
  else throw fail('Not available in demo mode', 404);

  save(db);
  return out;
}
