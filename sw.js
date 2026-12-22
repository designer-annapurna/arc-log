// Offline support: keep the app shell and the Firebase SDK cached, use the network first so updates arrive.
// Firebase API calls (googleapis.com) are never cached here.
const CACHE = 'arclog-v149';
const SHELL = ['./', 'index.html', 'imgs.js?v=149', 'howto.js?v=149', 'howto_en.js?v=149', 'i18n.js?v=149', 'pdf.js?v=149', 'ui.css?v=149', 'fx.js?v=149', 'app.js?v=149', 'cloud.js?v=149', 'manifest.webmanifest', 'manifest-light.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.searchParams.has('x') || !(u.origin === location.origin || u.hostname === 'www.gstatic.com')) return;
  const req = e.request.mode === 'navigate' ? new Request(e.request, { cache: 'no-cache' }) : e.request;
  e.respondWith(fetch(req).then(r => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match('index.html'))));
});
