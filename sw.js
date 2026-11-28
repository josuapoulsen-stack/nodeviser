// Gemmer appen på enheden, så den åbner uden internet (fx på scenen).
// Med internet hentes nyeste version; uden (eller ved langsomt net) bruges den gemte.
var C = 'nodeviser-2026.11.28-1954';
var FILES = ['./', 'index.html', 'icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.location.origin) !== 0) return;
  e.respondWith(caches.open(C).then(function (cache) {
    return cache.match(e.request, { ignoreSearch: true }).then(function (cached) {
      var net = fetch(e.request).then(function (r) {
        if (r && r.ok) cache.put(e.request, r.clone());
        return r;
      });
      if (!cached) return net.catch(function () { return cache.match('./'); });
      // Vent højst 2,5 sek. på nettet – ellers vis den gemte version med det samme
      var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(cached); }, 2500); });
      return Promise.race([net.catch(function () { return cached; }), timeout]);
    });
  }));
});
