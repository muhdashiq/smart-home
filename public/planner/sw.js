// Only Companion documents get a fallback. API traffic stays entirely with the network.
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !['/planner/', '/planner/index.html'].includes(url.pathname)) return;

  event.respondWith(fetch(request).catch(() => new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#e6eae3"><title>Companion is offline</title>
<style>
  :root { font: 100%/1.5 system-ui, sans-serif; color: #1b1f1d; background: #e6eae3; }
  main { max-width: 28rem; margin: 15vh auto; padding: 1.5rem; }
  h1 { line-height: 1.15; } p { color: #505952; }
  button { min-height: 44px; padding: .65rem 1.2rem; border: 0; border-radius: .75rem; background: #1b1f1d; color: white; font: inherit; cursor: pointer; }
</style></head><body><main>
<h1>Companion is offline</h1><p>Reconnect to pair a display or manage your household boards.</p>
<button type="button" onclick="location.reload()">Try again</button></main></body></html>`, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })));
});
