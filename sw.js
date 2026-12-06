const CACHE_NAME = 'teskona-map-v1';
const CORE_FILES = [
  './',
  './index.html',
  './lang.js',
  './ui.js',
  './app.js',
  './splash.jpg',
  './creator.jpg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(CORE_FILES)));
  self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const url = e.request.url;
  // Always try network first for roads/houses so updates appear when online, fallback to offline cache
  if (url.includes('.geojson')) {
    e.respondWith(
      fetch(e.request).then(res => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // Cache-first for app files, Leaflet, and viewed map tiles
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).then(res => {
      if (res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
      }
      return res;
    }))
  );
});
