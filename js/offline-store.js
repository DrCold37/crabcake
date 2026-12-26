/* Games saved for playing without internet. Used by the Play Offline page and by sw.js. See docs/offline.md.
   A saved game lives in two caches: STORE holds its files, LIST holds one entry per saved game with its file list.
   The entry is written last, so a game counts as saved only when all of it is there.
   The files each game needs are listed in /data/offline/, made by docs/offline-source/build.js. */
const CrabcakeOffline = (() => {
  'use strict';
  const STORE = 'crabcake-saved-files-v1', LIST = 'crabcake-saved-list-v1', NEW = 'crabcake-saved-new-v1';
  const DATA = '/data/offline/', AT_ONCE = 6, QUIET_LIMIT = 3e6;
  const works = typeof caches !== 'undefined' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator || typeof importScripts === 'function';
  const entry = id => '/saved-games/' + id;

  /* /games/x.html, /games/x and /games/x?band=band_1 are the same page */
  const clean = path => path.replace(/[?#].*$/, '').replace(/(index)?\.html$/, '');
  const gameAt = path => (clean(path).match(/^\/games\/([\w-]+)$/) || [])[1] || '';

  async function ask(url, options, ms) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
    try {
      const r = await fetch(url, { ...options, signal: stop.signal });
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return await r.blob();
    } finally { clearTimeout(timer); }
  }
  /* '?save=' tells sw.js to leave the request alone */
  const askJson = async (url, ms) => JSON.parse(await (await ask(url, { cache: 'no-store' }, ms)).text());
  const index = (ms = 6000) => askJson(DATA + 'index.json?save=' + Date.now(), ms);

  /* { id: { version, name, ages, cover, size, own, files } } of the saved games, 'shell' (the offline page) included */
  async function all() {
    const list = await caches.open(LIST), out = {};
    for (const r of await list.keys()) {
      const hit = await list.match(r);
      if (hit) out[new URL(r.url).pathname.split('/').pop()] = await hit.json();
    }
    return out;
  }
  async function saved() { const games = await all(); delete games.shell; return games; }
  const has = async id => !!await (await caches.open(LIST)).match(entry(id));
  const file = async path => (await caches.open(STORE)).match(clean(path));

  /* One change at a time, also between the page and the service worker */
  const alone = work => navigator.locks ? navigator.locks.request('crabcake-offline', work) : work();

  const sha = async blob => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await blob.arrayBuffer()))].slice(0, 4).map(b => b.toString(16).padStart(2, '0')).join('');
  async function download([path, , hash], cache) {
    for (let go = 1; ; go++) {
      try {
        const got = await ask(path + '?save=' + hash, {}, 60000);
        // Right after a release the host can still send the old file. (It adds a script of its own to pages, so those can't be compared.)
        if (!got.size || (/\.\w+$/.test(path) && await sha(got) !== hash)) throw new Error(path + ' is not the file on the list');
        await cache.put(path, new Response(got, { headers: { 'Content-Type': got.type, 'Content-Length': got.size, 'X-Saved': hash } }));
        return;
      } catch (e) {
        if (go === 3 || (e && e.name === 'QuotaExceededError')) throw e;
        await new Promise(r => setTimeout(r, 600 * go));
      }
    }
  }

  async function install(id, about, tell) {
    const store = await caches.open(STORE), fresh = await caches.open(NEW);
    const { version, files } = await askJson(DATA + id + '.json?save=' + about.version, 20000);
    // Files that are already here (shared with another game, or from a download that was cut off) are not fetched again
    const missing = [], changed = [];
    let next = 0, total = 0, done = 0, failed = null;
    const each = async work => { await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (next < files.length && !failed) await work(files[next++]).catch(e => { failed = failed || e; }); })); if (failed) throw failed; next = 0; };
    await each(async f => {
      const old = await store.match(f[0]);
      if (old && old.headers.get('X-Saved') === f[2]) return;
      total += f[1];
      (old ? changed : missing).push(f);
    });
    const queue = [...missing.map(f => [f, store]), ...changed.map(f => [f, fresh])];
    if (tell) tell(0, total);
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      while (queue.length && !failed) {
        const [f, cache] = queue.shift();
        try { await download(f, cache); done += f[1]; if (tell && !failed) tell(done, total); } catch (e) { failed = failed || e; }
      }
    }));
    if (failed) { await caches.delete(NEW); throw failed; }
    // New versions of files go in together, so a game never runs on half an update
    for (const [path] of changed) { await store.put(path, await fresh.match(path)); }
    await caches.delete(NEW);
    await (await caches.open(LIST)).put(entry(id), new Response(JSON.stringify({ ...about, version, files }), { headers: { 'Content-Type': 'application/json' } }));
  }

  /* Throw out files that no saved game uses */
  async function tidy() {
    const keep = new Set(Object.values(await all()).flatMap(g => g.files.map(f => f[0]))), store = await caches.open(STORE);
    await Promise.all((await store.keys()).filter(r => !keep.has(new URL(r.url).pathname)).map(r => store.delete(r)));
  }

  const save = (id, tell) => alone(async () => {
    const list = await index(15000);
    if (!list[id]) throw new Error('No such game: ' + id);
    await install(id, list[id], tell);
  });
  const remove = id => alone(async () => { await (await caches.open(LIST)).delete(entry(id)); await tidy(); });

  /* Bring saved games up to date. Big updates wait until a grown-up asks for them on the Play Offline page. */
  const update = (limit = QUIET_LIMIT) => alone(async () => {
    const list = await index(), here = await all();
    let changed = false;
    for (const id of new Set(['shell', ...Object.keys(here)])) {
      const mine = here[id], now = list[id];
      if (!now || (mine && mine.version === now.version)) continue;
      if (mine && limit < Infinity) {
        const have = new Set(mine.files.map(f => f[0] + f[2])), { files } = await askJson(DATA + id + '.json?save=' + now.version, 20000);
        if (files.reduce((n, f) => have.has(f[0] + f[2]) ? n : n + f[1], 0) > limit) continue;
      }
      await install(id, now);
      changed = true;
    }
    if (changed) await tidy();
    return changed;
  });

  return { works, STORE, LIST, NEW, index, saved, has, file, save, remove, update, clean, gameAt };
})();
if (typeof window !== 'undefined') window.CrabcakeOffline = CrabcakeOffline;
