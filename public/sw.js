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
  e.respondWith(fetch(e.request).then(r => { if (r.status === 200) { const copy = r.clone(); e.waitUntil(keep(e.request, u, copy).catch(() => {})); } return r; }).catch(() => caches.match(u.pathname === '/' ? '/' : e.request)));
});
/** The page is kept once, whatever stands after the "?". When a new version of it comes, the build files it does not name go away:
 *  the names carry a hash, so without this every release would stay on the phone for good. What is still used comes back by itself. */
async function keep(req, u, res) {
  const c = await caches.open(C); if (u.pathname !== '/') return c.put(req, res);
  const old = await c.match('/'), was = old ? await old.text() : '', now = await res.clone().text(); await c.put('/', res);
  if (was === now) return;
  for (const k of await c.keys()) { const n = new URL(k.url), stale = n.pathname.startsWith('/assets/') ? !now.includes(n.pathname) : n.pathname === '/' && n.search; if (stale) await c.delete(k); }
}
