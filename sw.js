/**
 * Starry Fables — Offline-First Service Worker
 * Caches the full application, local constellation stories, and artwork
 * so stargazing works reliably even far away from Wi-Fi or cell service.
 */

const APP_VERSION = '28';
const CACHE_NAME = `starry-fables-v${APP_VERSION}`;

const APP_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  `./css/styles.css?v=${APP_VERSION}`,
  `./js/astronomy.js?v=${APP_VERSION}`,
  `./js/constellations.js?v=${APP_VERSION}`,
  `./js/constellations-part2.js?v=${APP_VERSION}`,
  `./js/constellations-part3.js?v=${APP_VERSION}`,
  `./js/solar-system.js?v=${APP_VERSION}`,
  `./js/audio.js?v=${APP_VERSION}`,
  `./js/sky-renderer.js?v=${APP_VERSION}`,
  `./js/app.js?v=${APP_VERSION}`,
  './StarryFables1.jpg',
  './StarryFables2.jpg',
  './assets/welcome-hero.jpg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-192.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          APP_ASSETS.map((url) =>
            fetch(new Request(url, { cache: 'reload' })).then((response) => {
              if (!response.ok) throw new Error(`Failed to cache ${url}: ${response.status}`);
              return cache.put(url, response);
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Network-first for HTML/CSS/JS so updates appear immediately when online,
  // with full offline cache fallback when stargazing away from signal.
  const isNavOrCode =
    event.request.mode === 'navigate' ||
    /\.(html|css|js|json)(\?|$)/i.test(event.request.url);

  if (isNavOrCode) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
