// Crabcake Kids Service Worker v7. How offline play works: docs/offline.md
importScripts('/js/offline-store.js');

// Keep this name: a new one makes open pages load again in the middle of a game
const CACHE_NAME = 'crabcake-v6';
const KEEP = [CACHE_NAME, CrabcakeOffline.STORE, CrabcakeOffline.LIST, CrabcakeOffline.NEW];
const WAIT = 6000; // a weak signal gets this long before the offline page opens
const NO_WAIT_LIMIT = /^\/(thanks|packs|unlock|codes|support)/; // paying and codes: never cut these short

const PRECACHE_URLS = [
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

// ── Install: the page that opens without internet, and the app icons ──
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => CrabcakeOffline.update().catch(() => {})) // tried again on the next visit
      .then(() => self.skipWaiting())
  );
});

// ── Activate: clean up old caches ──
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(async keys => {
      const old = keys.filter(key => !KEEP.includes(key));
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
// A saved game: always from the saved copy, with or without internet. It is brought up to date in the background.
// Other pages: from the internet. Without it, the offline page.
// Other files: from the cache first, for speed.
let nothingSaved = false; // known for sure, so sound can go straight to the browser
const countSaved = () => CrabcakeOffline.saved().then(games => { nothingSaved = !Object.keys(games).length; }).catch(() => {});
countSaved();
self.addEventListener('message', event => { if (event.data === 'saved-changed') { nothingSaved = false; event.waitUntil(countSaved()); } });

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (/^\/(api|cdn-cgi)\//.test(url.pathname) || url.searchParams.has('save')) return;

  if (request.mode === 'navigate') event.respondWith(openPage(event, url));
  else if (request.headers.has('range')) { if (!nothingSaved) event.respondWith(sound(event, url)); }
  else if (/\.\w+$/.test(url.pathname)) event.respondWith(asset(event, url));
});

const offlinePages = new Set(); // pages opened without internet: don't make their pictures wait for it

async function openPage(event, url) {
  const id = CrabcakeOffline.gameAt(url.pathname);
  if (id && await CrabcakeOffline.has(id).catch(() => false)) {
    const page = await CrabcakeOffline.file(url.pathname);
    if (page) { event.waitUntil(keepFresh()); return page; }
  }
  try {
    const page = await fetchPage(event.request, NO_WAIT_LIMIT.test(url.pathname) ? 0 : WAIT);
    event.waitUntil(keepFresh());
    return page;
  } catch (e) {
    const page = await CrabcakeOffline.file('/offline').catch(() => null);
    if (!page) return Response.error();
    if (event.resultingClientId) offlinePages.add(event.resultingClientId);
    return page;
  }
}
function fetchPage(request, limit) {
  return new Promise((done, fail) => {
    if (limit) setTimeout(() => fail(new Error('slow')), limit);
    fetch(request).then(done, fail);
  });
}

// At most every ten minutes, and never in the way of the page
let checked = 0;
function keepFresh() {
  if (Date.now() - checked < 600000) return Promise.resolve();
  checked = Date.now();
  return CrabcakeOffline.update().catch(() => { checked = 0; });
}

// Is this for a page that runs on its saved copy?
async function fromSaved(event) {
  if (!event.clientId) return false;
  if (offlinePages.has(event.clientId)) return true;
  const page = await self.clients.get(event.clientId), id = page && CrabcakeOffline.gameAt(new URL(page.url).pathname);
  return !!id && CrabcakeOffline.has(id);
}
const savedFile = path => CrabcakeOffline.file(path).catch(() => null);

async function asset(event, url) {
  const own = !nothingSaved || offlinePages.has(event.clientId) ? await fromSaved(event).catch(() => false) && await savedFile(url.pathname) : null;
  if (own) return own;
  const cached = await caches.match(event.request, { cacheName: CACHE_NAME });
  if (cached) return cached;
  try {
    const response = await fetch(event.request);
    if (response.status === 200 && response.type === 'basic') {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {}));
    }
    return response;
  } catch (e) {
    const spare = await savedFile(url.pathname);
    if (spare) return spare;
    throw e;
  }
}

// Safari asks for sound in pieces and won't play a whole file instead, so cut the piece it wants
async function sound(event, url) {
  const own = await fromSaved(event).catch(() => false) && await savedFile(url.pathname);
  if (!own) return fetch(event.request);
  const all = await own.blob(), size = all.size;
  const [, from, to] = /bytes=(\d*)-(\d*)/.exec(event.request.headers.get('range')) || [, '0', ''];
  const start = from ? +from : Math.max(0, size - to), end = from && to ? Math.min(+to, size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(all.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': own.headers.get('Content-Type'), 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes'
  } });
}
