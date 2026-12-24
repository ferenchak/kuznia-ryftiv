// Simple service worker for PWA/TWA: network first, the cached shell as fallback.
// Only the shell and the hashed build files are kept: pictures and sounds have the browser's own cache (server.mjs).
const C = 'kuznia-v2';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['/', '/icon.svg', '/manifest.webmanifest']))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kuznia-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const shell = u.pathname === '/' || u.pathname === '/icon.svg' || u.pathname === '/manifest.webmanifest' || u.pathname.startsWith('/assets/');
  if (!shell) return;
  e.respondWith(fetch(e.request).then(r => { if (r.status === 200) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request)));
});
