const CACHE_NAME = "avtovagzal-test-v11";
const ASSETS = [
  "./",
  "./index.html",
  "./viktorina.html",
  "./movzular.html",
  "./suretler.html",
  "./metro-xerite.html",
  "./shared.css",
  "./shared.js",
  "./data-questions.js",
  "./data-topics.js",
  "./manifest.json",
  "./suallar.html",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
