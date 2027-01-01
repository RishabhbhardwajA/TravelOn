const cacheName = 'travelon-shell-v1';
const shell = ['/offline.html', '/images/travel.svg', '/images/honey-resort.jpg'];
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(cacheName).then((c) => c.addAll(shell))),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('travelon-shell-') && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener('fetch', (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') event.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
  else if (shell.includes(url.pathname))
    event.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
