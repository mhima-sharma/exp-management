import { demoApi } from './demo';

const BASE = process.env.NEXT_PUBLIC_API_URL;

// Turn raw network failures into messages a person can act on.
async function rawFetch(url, opts, timeoutMs) {
  try {
    if (!timeoutMs) return await fetch(url, opts);
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), timeoutMs);
    try { return await fetch(url, { ...opts, signal: ac.signal }); } finally { clearTimeout(t); }
  }
  catch { throw Object.assign(new Error(navigator.onLine ? 'Cannot reach the server. Please try again in a moment.' : "You're offline. Check your connection and try again."), { status: 0 }); }
}
export const isDemo = () => typeof window !== 'undefined' && localStorage.getItem('demo') === '1';
export const startDemo = () => { localStorage.setItem('demo', '1'); localStorage.setItem('token', 'demo-token'); };
export const getToken = () => (typeof window === 'undefined' ? null : localStorage.getItem('token'));
export const setToken = (t) => { if (t) localStorage.setItem('token', t); else { localStorage.removeItem('token'); localStorage.removeItem('demo'); clearCache(); } };

// Last successful GET responses, so screens still show data when the network is missing or slow.
const CK = 'apicache:';
const readCache = (path) => { try { return JSON.parse(localStorage.getItem(CK + path)); } catch { return null; } };
const writeCache = (path, data) => { try { localStorage.setItem(CK + path, JSON.stringify(data)); } catch {} };
function clearCache() { Object.keys(localStorage).filter((k) => k.startsWith(CK)).forEach((k) => localStorage.removeItem(k)); }

export async function api(path, { method = 'GET', body } = {}) {
  if (isDemo()) return demoApi(method, path, body);
  const cached = method === 'GET' ? readCache(path) : null;
  const init = {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
    body: body ? JSON.stringify(body) : undefined,
  };
  let res;
  if (cached) { // saved copy exists: don't make the user wait on a slow/sleeping server
    try { res = await rawFetch(BASE + path, init, 6000); } catch { return cached; }
    if (res.status >= 502) return cached;
  } else {
    // A sleeping free-tier server drops the first requests while it wakes up: retry reads instead of failing.
    const tries = method === 'GET' ? 4 : 1;
    for (let i = 0; ; i++) {
      try { res = await rawFetch(BASE + path, init, method === 'GET' ? 15000 : 0); if (res.status < 502 || res.status > 504 || i >= tries - 1) break; }
      catch (e) { if (i >= tries - 1 || !navigator.onLine) throw e; }
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && getToken()) { setToken(null); location.href = '/login'; }
  if (!res.ok) throw Object.assign(new Error(res.status >= 500 ? 'Something went wrong on our side. Please try again.' : data.error || 'Request failed'), { status: res.status });
  if (method === 'GET') writeCache(path, data);
  return data;
}
export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
