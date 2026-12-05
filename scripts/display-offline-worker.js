// build and staticFiles are embedded by the Vite plugin for this exact shell.
const cacheName = 'home-display-shell-' + build;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(staticFiles.map(url =>
    new Request(url, { credentials:'omit', cache:'reload' })
  ))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names
    .filter(name => name.startsWith('home-display-shell-') && name !== cacheName)
    .map(name => caches.delete(name)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(fetch(request).catch(() => caches.open(cacheName).then(cache => cache.match('/'))));
  } else if (url.pathname !== '/' && staticFiles.includes(url.pathname)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(url.pathname)).then(response => response || fetch(request)));
  }
});
