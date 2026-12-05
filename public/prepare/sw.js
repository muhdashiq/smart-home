// Only document navigations need an offline response. Household requests always go to the server.
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !['/prepare/', '/prepare/index.html'].includes(url.pathname)) return;

  event.respondWith(fetch(request).catch(() => new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0b1423"><title>Prepare is offline</title>
<style>
  :root { color-scheme: dark; font: 100%/1.5 system-ui, sans-serif; color: #f4f6fa; background: #0b1423; }
  main { max-width: 28rem; margin: 15vh auto; padding: 1.5rem; }
  h1 { line-height: 1.15; } p { color: #ced6df; }
  a { display: inline-block; padding: .7rem 1.1rem; border-radius: .5rem; background: #9de4c4; color: #0b1423; font-weight: 600; }
</style></head><body><main>
<h1>Prepare is offline</h1><p>Reconnect to open your lists and manage your items.</p>
<a href="/prepare/">Try again</a></main></body></html>`, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })));
});
