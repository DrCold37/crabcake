// Crabcake Kids Service Worker v6
const CACHE_NAME = 'crabcake-v6';

const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

// ── Install: the home page and the app icons, so the app opens without internet ──
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: clean up old caches ──
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(async keys => {
      const old = keys.filter(key => key !== CACHE_NAME);
      await Promise.all(old.map(key => caches.delete(key)));
      await self.clients.claim();
      // Before v6 a page could come from the old cache. Load the open ones again, once, so nobody is left on an old copy.
      if (!old.length) return;
      const open = await self.clients.matchAll({ type: 'window' });
      open.forEach(page => page.navigate(page.url).catch(() => {})); // not awaited: the reload itself waits for this worker
    })
  );
});

// ── Fetch strategy ──
// HTML pages: network-first (always get fresh updates)
// Other assets: cache-first (fast loads)
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  // Safari asks for sound in pieces and won't play a whole file from the cache instead
  if (event.request.headers.has('range')) return;

  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  // The host serves /about.html as /about, so the address alone doesn't tell what is a page
  const isHTML = event.request.mode === 'navigate' || url.pathname.endsWith('.html') || !/\.\w+$/.test(url.pathname);

  if (isHTML) {
    // Network-first for HTML: always try fresh, fall back to cache
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => offlinePage(event.request))
    );
  } else {
    // Cache-first for assets (icons, manifest, etc.)
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(response => {
          if (!response || response.status !== 200 || response.type !== 'basic') return response;
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        });
      })
    );
  }
});

// ── No internet: a page the child opened before, whichever way it was linked ──
// (/games/x.html and /games/x?band=band_1 are both kept as /games/x). Otherwise the home page.
async function offlinePage(request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/(index)?\.html$/, '') || '/';
  const page = await caches.match(request) || await caches.match(path, { ignoreSearch: true });
  if (page) return page;
  return path !== '/' && await caches.match('/') ? Response.redirect('/') : Response.error();
}
