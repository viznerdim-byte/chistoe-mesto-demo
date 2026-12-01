const scope = new URL(self.registration.scope).pathname;
const cacheName = 'chistoe-mesto-demo-v1:' + scope;
const initialAssets = ['offline.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable.png', 'posters/sofa-3.webp'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(initialAssets.map(path => scope + path))));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== cacheName && key.startsWith('chistoe-mesto-demo-') && key.endsWith(':' + scope)).map(key => caches.delete(key)))),
    self.clients.claim(),
  ]));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(scope)) return;
  const path = url.pathname.slice(scope.length);

  if (request.mode === 'navigate' && path === '') {
    event.respondWith(fetch(request).catch(() => caches.match(scope + 'offline.html')));
    return;
  }

  const isPublic = initialAssets.includes(path) || ['icons/', 'posters/', 'models/', '_next/static/'].some(prefix => path.startsWith(prefix));
  if (!isPublic) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const saved = await cache.match(request);
    if (saved) return saved;
    const response = await fetch(request);
    if (response.ok && response.status === 200) await cache.put(request, response.clone());
    return response;
  })());
});
