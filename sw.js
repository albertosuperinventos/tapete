// Con conexión carga siempre la última versión; sin conexión usa la copia guardada.
const CACHE = 'tapete-2';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'party.js', 'manifest.webmanifest', 'alfa.woff2', 'figtree.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('tapete-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return net;
    net.catch(() => {});
    // Si la red tarda más de 2 segundos, no se espera por ella.
    return Promise.race([net.catch(() => saved), new Promise((r) => setTimeout(() => r(saved), 2000))]);
  })());
});
