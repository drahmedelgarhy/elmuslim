/* ==========================================================================
   elmuslim.app — Production Offline-First Service Worker (v2.0.2)
   • Versioned cache invalidation on activate
   • Build-injected precache manifest of actual Vite JS/CSS shell bundles
   • Network-first for HTML navigations with offline fallback
   • Cache-first for verified immutable Quran/Tajweed/Tafsir/Hadith/Hisn/Audio datasets
   • Never intercepts Firebase Auth, Firestore, or non-GET requests
   ========================================================================== */

const SHELL_CACHE = 'elmuslim-shell-v2.4.0';
const CONTENT_CACHE = 'elmuslim-content-v2.4.0';
const ACTIVE_CACHES = new Set([SHELL_CACHE, CONTENT_CACHE]);

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/wordmark-elmuslim-dark.png',
  './icons/wordmark-elmuslim-light.png',
  './icons/brand-mark-3d.png',
  './assets/elmuslim-platform-v3.js',
  './assets/elmuslim-experience-v4.js',
  './assets/elmuslim-native-ios.css',
  './assets/elmuslim-bento-v8.css',
  './assets/elmuslim-bento-v8.js',
  './assets/elmuslim-widget-bridge.js',
  './data/knowledge/islamic-gems-v1.json',
  './data/integrity-manifest-v1.json',
  './data/content-catalog-v1.json',
  './data/content-licenses-v1.json',
  './assets/app-ElmuslimProd.css',
  './assets/main-ElmuslimProd.js',
  './assets/superapp-hubs-4eeV_2GO.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => !ACTIVE_CACHES.has(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. Immutable verified religious datasets & Adhan audio -> Cache-first (checks SHELL_CACHE + CONTENT_CACHE)
  if (url.pathname.includes('/data/') || url.pathname.includes('/audio/')) {
    event.respondWith(
      (async () => {
        const anyCached = await caches.match(req, { ignoreVary: true });
        if (anyCached) return anyCached;
        try {
          const netRes = await fetch(req);
          if (netRes.ok) {
            try {
              const contentCache = await caches.open(CONTENT_CACHE);
              await contentCache.put(req, netRes.clone());
            } catch { /* ignore abort/quota */ }
          }
          return netRes;
        } catch {
          return new Response(JSON.stringify({ error: 'offline_uncached' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json; charset=utf-8' }
          });
        }
      })()
    );
    return;
  }

  // 2. HTML Document Navigations -> Network-first with cached index.html fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      (async () => {
        try {
          const netRes = await fetch(req);
          if (netRes.ok) {
            try {
              const cache = await caches.open(SHELL_CACHE);
              await cache.put(req, netRes.clone());
            } catch { /* ignore cache write abort */ }
          }
          return netRes;
        } catch {
          const cachedPage = await caches.match(req, { ignoreVary: true });
          if (cachedPage) return cachedPage;
          const fallbackShell = await caches.match('./index.html', { ignoreVary: true }) || await caches.match('/index.html', { ignoreVary: true });
          return fallbackShell || new Response('Offline', { status: 503 });
        }
      })()
    );
    return;
  }

  // 3. Static JS/CSS/Icons -> Strictly Cache-First against versioned SHELL_CACHE
  event.respondWith(
    (async () => {
      const cached = await caches.match(req, { ignoreVary: true });
      if (cached) return cached;
      try {
        const netRes = await fetch(req);
        if (netRes.ok) {
          try {
            const cache = await caches.open(SHELL_CACHE);
            await cache.put(req, netRes.clone());
          } catch { /* ignore cache write abort */ }
        }
        return netRes;
      } catch {
        return new Response('', { status: 503 });
      }
    })()
  );
});
