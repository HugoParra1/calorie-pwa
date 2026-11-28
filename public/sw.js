/** Service Worker para Calorie Tracker PWA
 *
 * Estrategia:
 * - Shell (HTML, CSS, JS, iconos, manifiesto): cache-first, precaché en install.
 * - Navegación (SPA): network-first con fallback a index.html (offline).
 * - API (/api/*): siempre red. El escaneo de comida requiere conexión; sin ella
 *   se muestra un error claro. Todo lo demás funciona offline.
 */

const CACHE_NAME = 'calorie-tracker-v1';
const SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-72.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

// Precaché del shell
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Estrategia de fetch
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // API: siempre red (el escaneo y cualquier backend necesitan conexión).
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        // Offline: devolver respuesta clara para el escaneo
        if (url.pathname.endsWith('/analyze')) {
          return new Response(
            JSON.stringify({ error: 'Sin conexión. El escaneo por foto requiere internet.' }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ error: 'Sin conexión' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    return;
  }

  // Navegación del SPA: network-first, fallback a index.html (offline).
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Assets estáticos: cache-first.
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Guardar en caché los assets de same-origin para futuros usos offline
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => {
        // Último recurso: intenta el shell cacheado
        return caches.match('/index.html');
      });
    })
  );
});
