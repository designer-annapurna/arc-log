// Offline support: keep the app shell and the Firebase SDK cached, use the network first so updates arrive.
// Firebase API calls (googleapis.com) are never cached here.
const CACHE = 'arclog-v125';
const SHELL = ['./', 'index.html', 'imgs.js?v=125', 'howto.js?v=125', 'howto_en.js?v=125', 'i18n.js?v=125', 'pdf.js?v=125', 'app.js?v=125', 'cloud.js?v=125', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.searchParams.has('x') || !(u.origin === location.origin || u.hostname === 'www.gstatic.com')) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match('index.html'))));
});
