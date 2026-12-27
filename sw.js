/* WALKAROUND service worker - basic offline cache */
const CACHE_NAME = 'walkaround-v20';
const ASSETS = [
  './',
  './index.html',
  './app.css',
  './js/db.js',
  './js/sample-cars.js',
  './three-bundle.js',
  './stage3d.css',
  './js/street3d.js',
  './js/stage3d.js',
  './js/router.js',
  './js/capture.js',
  './js/spin.js',
  './js/details.js',
  './js/listing.js',
  './js/guides.js',
  './js/video.js',
  './js/find.js',
  './js/swipe.js',
  './js/app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './preview.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(ASSETS.map(async (url) => {
        try { await cache.add(url); } catch (err) { /* skip missing asset */ }
      }));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Only handle same-origin
  if (url.origin !== self.location.origin) return;
  // newest files first, the saved copy only when offline
  event.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
