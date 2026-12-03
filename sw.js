const CACHE = 'shoghlna-v7';
const FILES = ['./', './index.html', './app.js', './style.css', './data.json', './muses.json', './manifest.webmanifest', './icon.svg', './maskable.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const jk = u => u.pathname.endsWith('data.json') ? './data.json' : u.pathname.endsWith('muses.json') ? './muses.json' : null;
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(jk(url) || e.request, copy)); return r; }).catch(() => caches.match(jk(url) || e.request).then(r => r || caches.match('./index.html'))));
});
