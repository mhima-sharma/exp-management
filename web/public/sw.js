// Minimal service worker: precache shell, network-first for pages, never cache API calls.
const CACHE = 'expensehub-v1';
const SHELL = ['/', '/login', '/add', '/history', '/budget', '/stats', '/profile', '/wallets', '/categories', '/recurring', '/reports', '/notifications', '/icon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).pathname.startsWith('/api')) return;
  if (new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then((m) => m || caches.match('/')))
  );
});
// Background Sync trigger (where supported); page also syncs on 'online'.
self.addEventListener('sync', (e) => { if (e.tag === 'sync-txns') e.waitUntil(self.clients.matchAll().then((cs) => cs.forEach((c) => c.postMessage('sync')))); });
self.addEventListener('push', (e) => {
  const d = e.data ? e.data.json() : { title: 'Expense Manager', body: '' };
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: '/icon.svg' }));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(clients.openWindow('/notifications')); });
