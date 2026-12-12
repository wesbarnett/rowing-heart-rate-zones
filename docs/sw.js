// Offline support. Bump VERSION when cached assets (fonts, icons) change.
const VERSION = 'hrz-v1';
const ASSETS = [
  './',
  'index.html',
  'favicon.svg',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/apple-touch-icon.png',
  'fonts/Barlow-Light-latin.woff2',
  'fonts/Barlow-Regular-latin.woff2',
  'fonts/Barlow-Medium-latin.woff2',
  'fonts/Barlow-SemiBold-latin.woff2',
  'fonts/BarlowCondensed-SemiBold-latin.woff2',
  'fonts/BarlowCondensed-Bold-latin.woff2',
  'fonts/BarlowCondensed-ExtraBold-latin.woff2',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  // Page: network first so updates show up; fall back to the cached copy offline.
  // ignoreSearch lets shared links like ?mhr=185&rhr=55 open offline too.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then(cache => cache.put('index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Fonts, icons, etc.: cache first
  event.respondWith(caches.match(request).then(cached => cached || fetch(request)));
});
