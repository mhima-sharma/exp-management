// Minimal service worker: precache shell, network-first for pages, never cache API calls.
const CACHE = 'expensehub-v2';
const SHELL = ['/', '/login', '/add', '/history', '/budget', '/stats', '/profile', '/wallets', '/categories', '/recurring', '/reports', '/notifications', '/icon.svg', '/offline.html'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.startsWith('/api') || url.origin !== location.origin) return;
  // Built JS/CSS never changes for a given URL: serve from cache instantly, fill it on first use.
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(caches.match(req).then((m) => m || fetch(req).then((res) => { const c = res.clone(); caches.open(CACHE).then((x) => x.put(req, c)); return res; })));
    return;
  }
  // Pages: wait up to 3s for the network (server may be waking up), then use the saved copy, then the offline page.
  const fallback = () => caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('/').then((r) => r || caches.match('/offline.html')) : Response.error()));
  e.respondWith(new Promise((resolve) => {
    let done = false; const finish = (r) => { if (!done) { done = true; resolve(r); } };
    const t = setTimeout(() => fallback().then(finish), 3000);
    fetch(req).then((res) => { clearTimeout(t); if (res.ok) { const c = res.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } finish(res); })
      .catch(() => { clearTimeout(t); fallback().then(finish); });
  }));
});
// Background Sync trigger (where supported); page also syncs on 'online'.
self.addEventListener('sync', (e) => { if (e.tag === 'sync-txns') e.waitUntil(self.clients.matchAll().then((cs) => cs.forEach((c) => c.postMessage('sync')))); });
self.addEventListener('push', (e) => {
  const d = e.data ? e.data.json() : { title: 'Expense Manager', body: '' };
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: '/icon.svg' }));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(clients.openWindow('/notifications')); });
