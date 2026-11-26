/* Manguito sin internet: guarda la app y las letras para abrirla aunque no haya señal. */
var VERSION = 'manguito-2026-11-26a';
var BASICO = ['./', 'index.html', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(BASICO); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // La página: primero internet (para recibir la versión nueva), si no hay, la guardada.
  if (req.mode === 'navigate') {
    ev.respondWith(fetch(req).then(function (r) {
      var copia = r.clone();
      caches.open(VERSION).then(function (c) { c.put('index.html', copia); });
      return r;
    }).catch(function () { return caches.match('index.html'); }));
    return;
  }
  // Letras de Google: la guardada al toque y se actualiza por detrás.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    ev.respondWith(caches.open(VERSION).then(function (c) {
      return c.match(req).then(function (guardada) {
        var red = fetch(req).then(function (r) { c.put(req, r.clone()); return r; }).catch(function () { return guardada; });
        return guardada || red;
      });
    }));
    return;
  }
  // Lo demás de la app: lo guardado primero.
  if (url.origin === self.location.origin) {
    ev.respondWith(caches.match(req).then(function (g) { return g || fetch(req); }));
  }
});
