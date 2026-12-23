// Offline support: keep the app shell, the pictures and the Firebase SDK on the phone.
// v151: a weak connection must not keep the app waiting. Pages: network first, but after 3.5 s without an answer the saved copy opens.
// Files and pictures: the saved copy at once, and a fresh one is fetched behind it for next time (new versions have a new ?v=, so they are never stale).
// Firebase API calls (googleapis.com) are never cached here.
const CACHE = 'arclog-v160', PICS = 'arclog-pics';
const SHELL = ['./', 'index.html', 'imgs.js?v=160', 'howto.js?v=160', 'howto_en.js?v=160', 'i18n.js?v=160', 'pdf.js?v=160', 'ui.css?v=160', 'fx.js?v=160', 'story.js?v=160', 'app.js?v=160', 'cloud.js?v=160', 'manifest.webmanifest', 'manifest-light.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== PICS).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const keep = (name, req, r) => { if (r && r.ok && r.status === 200) { const c = r.clone(); caches.open(name).then(x => x.put(req, c)).catch(() => { }); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.searchParams.has('x') || !(u.origin === location.origin || u.hostname === 'www.gstatic.com')) return;
  if (e.request.mode === 'navigate') {
    const saved = () => caches.match(e.request).then(m => m || caches.match('index.html'));
    if (navigator.onLine === false) return e.respondWith(saved().then(m => m || fetch(e.request)));   // surely no internet: do not wait at all
    const net = fetch(new Request(e.request, { cache: 'no-cache' })).then(r => keep(CACHE, e.request, r));
    const slow = new Promise(res => setTimeout(res, 3500)).then(saved).then(m => m || net);
    e.respondWith(Promise.race([net.catch(saved), slow]).then(r => r || Response.error()));
    e.waitUntil(net.catch(() => { })); return;
  }
  const name = /\.(webp|png|jpe?g|svg|gif)$/i.test(u.pathname) ? PICS : CACHE;
  e.respondWith(caches.match(e.request).then(m => {
    const net = fetch(e.request).then(r => keep(name, e.request, r));
    if (!m) return net;
    e.waitUntil(net.catch(() => { })); return m;
  }));
});
