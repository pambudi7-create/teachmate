// TeachMate service worker: aplikasi tetap bisa dibuka tanpa internet
const CACHE = 'teachmate-v1';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const CDN = ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(SHELL); }));
  self.skipWaiting();
});

self.addEventListener('activate', function(e) {
  e.waitUntil(caches.keys().then(function(keys) {
    return Promise.all(keys.filter(function(k) { return k.indexOf('teachmate-') === 0 && k !== CACHE; })
      .map(function(k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

function save(request, response) {
  if (response.ok || response.type === 'opaque') {
    const copy = response.clone();
    caches.open(CACHE).then(function(c) { c.put(request, copy); });
  }
  return response;
}

self.addEventListener('fetch', function(e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    // Utamakan internet agar pembaruan langsung terpakai; cache hanya saat offline
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(function(res) { return save(req, res); })
      .catch(function() { return caches.match(req, { ignoreSearch: true }); }));
  } else if (CDN.indexOf(url.hostname) !== -1) {
    e.respondWith(caches.match(req).then(function(hit) {
      const net = fetch(req).then(function(res) { return save(req, res); });
      if (hit) { net.catch(function() {}); return hit; }
      return net;
    }));
  }
  // Data Google Apps Script dan foto Drive tidak pernah di-cache
});
