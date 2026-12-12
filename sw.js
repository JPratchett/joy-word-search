/* Offline support: keeps a copy of the app's files so it opens without
   internet once installed. Shows the saved copy straight away and quietly
   fetches any newer version for next time. Bump VERSION when files change. */
const VERSION = 'joy-word-search-v6';
const FILES = ['./', './index.html', './app.js', './style.css', './manifest.webmanifest',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './vendor/typo.js', './vendor/dictionaries/en_GB/en_GB.aff', './vendor/dictionaries/en_GB/en_GB.dic'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then((cache) =>
    cache.match(req, { ignoreSearch: true }).then((cached) => {
      const fresh = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => cached);
      return cached || fresh;
    })));
});
