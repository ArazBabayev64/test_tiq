const CACHE_NAME = "test-tiq-v2026-12-21";
const BASE_PATH = "/test_tiq";
const ASSETS = [
  `${BASE_PATH}/`,
  `${BASE_PATH}/index.html`,
  `${BASE_PATH}/viktorina.html`,
  `${BASE_PATH}/movzular.html`,
  `${BASE_PATH}/metro-xerite.html`,
  `${BASE_PATH}/shared.css`,
  `${BASE_PATH}/shared.js`,
  `${BASE_PATH}/data-topics.js`,
  `${BASE_PATH}/data-questions.js`,
  `${BASE_PATH}/manifest.json`
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
