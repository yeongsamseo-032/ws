const CACHE_NAME = 'wakespeak-demo-v6';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/quizzes.js',
  './js/audio.js',
  './js/musicdb.js',
  './js/speech.js',
  './js/worldclock.js',
  './js/holidays.js',
  './js/security.js',
  './js/app.js',
  './assets/wakespeak-icon.jpg',
  './assets/alarm-aurora-bg.jpg',
  './assets/ui-alarms-screen.jpg',
  './assets/ui-ringing-screen.jpg',
  './assets/ui-stats-screen.jpg',
  './assets/ux-flow-board.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
