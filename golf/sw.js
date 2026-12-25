/* Lets the app open with no signal: newest files when online, the saved copy when not. */
var C = 'golf-1', FILES = ['./', 'index.html', 'style.css', 'config.js', 'courses.js', 'engine.js', 'app.js', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('golf-') === 0 && x !== C; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(new Promise(function (ok, bad) {
    var saved = function () { return caches.match(e.request, { ignoreSearch: true }); };
    var t = setTimeout(function () { saved().then(function (r) { if (r) ok(r); }); }, 3000);
    fetch(e.request, { cache: 'no-cache' }).then(function (r) { clearTimeout(t); if (r.ok) { var k = r.clone(); caches.open(C).then(function (c) { c.put(e.request, k); }); } ok(r); },
      function (err) { clearTimeout(t); saved().then(function (r) { if (r) ok(r); else bad(err); }); });
  }));
});
