import { demoApi } from './demo';

const BASE = process.env.NEXT_PUBLIC_API_URL;

// Turn raw network failures into messages a person can act on.
async function rawFetch(url, opts) {
  try { return await fetch(url, opts); }
  catch { throw Object.assign(new Error(navigator.onLine ? 'Cannot reach the server. Please try again in a moment.' : "You're offline. Check your connection and try again."), { status: 0 }); }
}
export const isDemo = () => typeof window !== 'undefined' && localStorage.getItem('demo') === '1';
export const startDemo = () => { localStorage.setItem('demo', '1'); localStorage.setItem('token', 'demo-token'); };
export const getToken = () => (typeof window === 'undefined' ? null : localStorage.getItem('token'));
export const setToken = (t) => { if (t) localStorage.setItem('token', t); else { localStorage.removeItem('token'); localStorage.removeItem('demo'); } };

export async function api(path, { method = 'GET', body } = {}) {
  if (isDemo()) return demoApi(method, path, body);
  const res = await rawFetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && getToken()) { setToken(null); location.href = '/login'; }
  if (!res.ok) throw Object.assign(new Error(res.status >= 500 ? 'Something went wrong on our side. Please try again.' : data.error || 'Request failed'), { status: res.status });
  return data;
}
export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
