// Service worker gry Atomer – zapisuje wszystkie pliki w pamięci telefonu, gra działa offline.
// Po każdej zmianie plików gry podbij numer wersji, żeby telefony pobrały nową wersję.
const CACHE = 'atomer-v10';

const FILES = [
  './',
  './index.html',
  './style.css',
  './elements.js',
  './game.js',
  './install.js',
  './manifest.webmanifest',
  './assets/logo.svg',
  './assets/send.svg',
  './assets/lifebuoy.svg',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './fonts/montserrat-latin.woff2',
  './fonts/montserrat-latin-ext.woff2',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' – pomija pamięć HTTP przeglądarki, żeby nowa wersja nie pobrała starych plików
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// najpierw sieć (świeża wersja, gdy jest internet), bez internetu – pamięć podręczna
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
