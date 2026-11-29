// Gemmer appen på enheden, så den åbner uden internet (fx på scenen).
// Med internet hentes nyeste version; uden (eller ved meget langsomt net) bruges den gemte.
var C = 'nodeviser-2026.11.28-2255';
var FILES = ['./', 'index.html', 'icon.png'];

self.addEventListener('install', function (e) {
  // cache: 'reload' = forbi browserens egen cache, så det altid er den nyeste version der gemmes
  e.waitUntil(caches.open(C).then(function (c) {
    return c.addAll(FILES.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.location.origin) !== 0) return;
  var url = new URL(e.request.url);
  // Versionsfilen og „hent nyeste" (…?v=…) går altid direkte til nettet
  if (/version\.txt$/.test(url.pathname) || url.searchParams.has('v')) {
    e.respondWith(fetch(url.href, { cache: 'no-store' })['catch'](function () { return caches.match('./'); }));
    return;
  }
  e.respondWith(caches.open(C).then(function (cache) {
    return cache.match(e.request, { ignoreSearch: true }).then(function (cached) {
      // 'no-cache' = spørg altid serveren (billigt hvis intet er ændret), brug aldrig en forældet browser-kopi
      var net = fetch(url.href, { cache: 'no-cache' }).then(function (r) {
        if (r && r.ok) cache.put(e.request, r.clone());
        return r;
      });
      if (!cached) return net['catch'](function () { return cache.match('./'); });
      // Vent højst 4 sek. på nettet – ellers vis den gemte version (den nye gemmes i baggrunden til næste gang)
      var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(cached); }, 4000); });
      return Promise.race([net['catch'](function () { return cached; }), timeout]);
    });
  }));
});
