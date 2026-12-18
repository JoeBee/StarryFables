/**
 * Starry Fables — Offline-First Service Worker
 * Caches the full application, local constellation stories, and artwork
 * so stargazing works reliably even far away from Wi-Fi or cell service.
 */

const CACHE_NAME = 'starry-fables-v25';

const APP_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/astronomy.js',
  './js/constellations.js',
  './js/constellations-part2.js',
  './js/constellations-part3.js',
  './js/solar-system.js',
  './js/audio.js',
  './js/sky-renderer.js',
  './js/app.js',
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
      .then((cache) => cache.addAll(APP_ASSETS))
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
      fetch(event.request)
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
