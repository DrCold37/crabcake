/* The pages of the scrapbook, kept in this browser only (IndexedDB). Nothing is ever sent anywhere.
   `pages` holds what the shelf shows: { id, base, w, h, thumb, made, seen, done }. `art` holds the layers of each page as PNG files. */
const ScrapStore = (() => {
  'use strict';
  let opening = null;
  const db = () => opening = opening || new Promise((ok, no) => {
    const r = indexedDB.open('crabcake_scrapbook', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('pages', { keyPath: 'id' }); r.result.createObjectStore('art', { keyPath: 'id' }); };
    r.onsuccess = () => { r.result.onclose = () => { opening = null; }; ok(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
  }).catch(e => { opening = null; throw e; });
  const run = async (mode, work) => {
    const d = await db();
    return new Promise((ok, no) => { const t = d.transaction(['pages', 'art'], mode), r = work(t.objectStore('pages'), t.objectStore('art')); t.oncomplete = () => ok(r && r.result); t.onabort = t.onerror = () => no(t.error || new Error('not saved')); });
  };
  return {
    list: () => run('readonly', p => p.getAll()).then(a => a.sort((x, y) => y.seen - x.seen)),
    art: id => run('readonly', (p, a) => a.get(id)),
    put: (page, art) => run('readwrite', (p, a) => { p.put(page); if (art) a.put({ id: page.id, ...art }); }),
    remove: id => run('readwrite', (p, a) => { p.delete(id); a.delete(id); })
  };
})();
