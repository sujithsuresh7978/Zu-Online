const SW_VERSION = 'zu-online-sw-v2.16';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k !== SW_VERSION).map((k) => caches.delete(k)));
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Force network freshness for HTML document navigations so new Vite hashed JS/CSS chunks always load
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-store', credentials: req.credentials })).catch(() =>
        fetch(req)
      )
    );
    return;
  }

  event.respondWith(fetch(req));
});
