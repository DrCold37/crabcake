/* The Play Offline page. With internet: every game, with a button to save it.
   Without: only the saved games. sw.js then shows this page in place of any page that can't load. */
(() => {
  'use strict';
  const Store = CrabcakeOffline, $ = id => document.getElementById(id), root = document.documentElement;
  const here = /^\/offline(\.html)?$/.test(location.pathname);
  const phone = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let games = {}, saved = {}, waiting = [], busy = '', part = [0, 0], failed = {}, awake = null, updating = false;

  const size = n => n < 1e6 ? 'under 1 MB' : Math.round(n / 1e6) + ' MB';
  const many = n => n === 1 ? '1 game' : n + ' games';
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function button(text, cls, act, label) { const b = el('button', 'cc-btn cc-pop ' + cls, text); b.type = 'button'; b.onclick = act; if (label) b.setAttribute('aria-label', label); return b; }
  function play(id, name) { const a = el('a', 'cc-btn cc-pop', 'Play'); a.href = '/games/' + id; a.setAttribute('aria-label', 'Play ' + name); return a; }
  function card(id, g) {
    const box = el('article', 'cc-card of-game'), pic = el('img', 'cover');
    box.dataset.id = id;
    pic.src = g.cover; pic.alt = ''; pic.width = 800; pic.height = 600;
    box.append(pic, el('h2', '', g.name), el('p'), el('div', 'of-do'));
    return box;
  }

  /* ---------- without internet ---------- */
  async function offline() {
    root.classList.add('no-net');
    document.title = 'Crabcake – Playing Offline';
    saved = Store.works ? await Store.saved().catch(() => ({})) : {};
    const ids = Object.keys(saved).sort((a, b) => saved[a].name.localeCompare(saved[b].name));
    $('title').textContent = 'You’re Offline!';
    $('lead').textContent = ids.length ? 'No internet? No problem! These games are ready to play.' : 'There’s no internet right now.';
    $('grid').replaceChildren(...ids.map(id => {
      const box = card(id, saved[id]);
      box.querySelector('p').textContent = saved[id].ages;
      box.querySelector('.of-do').append(play(id, saved[id].name));
      return box;
    }));
    if (!ids.length) {
      const box = el('div', 'cc-card of-empty');
      box.append(el('h2', '', 'No saved games yet'), el('p', '', 'Next time you’re online, open Play Offline and save some games. Then they’ll be here for you, even without internet!'), button('Try again', 'is-second', () => location.reload()));
      $('grid').replaceWith(box);
    }
    $('status').textContent = '';
    listen();
  }
  /* A button, not a jump: nobody is pulled away from what they are doing */
  function listen() {
    let wait = 5000, timer = 0;
    const look = async () => {
      clearTimeout(timer);
      if (!document.hidden && await Store.index().then(() => true, () => false)) { $('back').hidden = false; return; }
      timer = setTimeout(look, wait = Math.min(wait * 1.5, 60000));
    };
    addEventListener('online', look);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && $('back').hidden) look(); });
    $('back').onclick = () => { if (here) location.href = '/'; else location.reload(); };
    look();
  }

  /* ---------- with internet ---------- */
  function draw(id) {
    const g = games[id], box = document.querySelector(`[data-id="${id}"]`), info = box.querySelector('p'), act = box.querySelector('.of-do');
    const mine = saved[id], first = !Object.keys(saved).length;
    info.className = mine ? 'is-in' : '';
    if (busy === id) {
      info.textContent = 'Saving…';
      let bar = act.querySelector('.of-bar');
      if (!bar) { bar = el('div', 'of-bar'); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Saving ' + g.name); bar.append(el('i'), el('b')); act.replaceChildren(bar); }
      const done = part[1] ? part[0] / part[1] : 0, percent = Math.floor(done * 100) + '%';
      bar.style.setProperty('--done', done);
      bar.setAttribute('aria-valuenow', Math.floor(done * 100));
      bar.lastChild.textContent = percent;
    } else if (waiting.includes(id)) {
      info.textContent = 'Next in line';
      act.replaceChildren(button('Cancel', 'is-plain', () => { waiting = waiting.filter(x => x !== id); draw(id); }, 'Don’t save ' + g.name));
    } else if (mine) {
      const old = mine.version !== g.version;
      info.textContent = '✓ Saved';
      act.replaceChildren(play(id, g.name), ...(old && !updating ? [button('Update', 'is-second is-small', () => add(id), 'Update ' + g.name)] : []),
        button('Remove', 'is-plain is-small', () => remove(id), 'Remove ' + g.name + ' from this device'));
    } else {
      info.textContent = failed[id] || g.ages + ' · ' + size(first ? g.size : g.own);
      act.replaceChildren(button(failed[id] ? 'Try again' : 'Save', 'is-second', () => add(id), 'Save ' + g.name));
    }
  }
  function drawAll() {
    Object.keys(games).forEach(draw);
    const mine = Object.values(saved), files = new Map(mine.flatMap(g => g.files.map(f => [f[0], f[1]])));
    $('status').textContent = busy ? 'Saving ' + games[busy].name + '. Keep this page open!'
      : mine.length ? many(mine.length) + ' saved on this device (' + size([...files.values()].reduce((a, b) => a + b, 0)) + ')' : 'Pick your favourites!';
  }
  function add(id) { delete failed[id]; if (busy !== id && !waiting.includes(id)) waiting.push(id); draw(id); next(); }
  async function next() {
    if (busy || !waiting.length) return;
    const id = busy = waiting.shift();
    part = [0, 0];
    drawAll();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // ask the browser not to clear them by itself
    if (navigator.wakeLock && !awake) awake = await navigator.wakeLock.request('screen').catch(() => null);
    try {
      await ready();
      await Store.save(id, (done, all) => { part = [done, all]; if (busy === id) draw(id); });
    } catch (e) {
      const room = e && e.name === 'QuotaExceededError';
      failed[id] = room ? 'Not enough space on this device.' : 'That didn’t work. Is the internet on?';
    }
    busy = '';
    await changed();
    if (waiting.length) next(); else if (awake) { awake.release().catch(() => {}); awake = null; }
  }
  async function remove(id) {
    if (busy) { $('status').textContent = 'One moment! Another game is still being saved.'; return; }
    await Store.remove(id);
    await changed();
  }
  async function changed() {
    saved = await Store.saved();
    if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage('saved-changed');
    drawAll();
  }
  /* The worker that answers without internet has to be there first */
  const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('no worker')), 20000))]);

  function notes() {
    const list = [];
    if (!Store.works) list.push('This browser window can’t save games. It may be a private window. Open crabcake.kids in Safari or Chrome instead.');
    else {
      if (phone && !app) list.push('<strong>On an iPhone or iPad?</strong> Put Crabcake on your home screen first: tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Open it from there and save your games inside it. Games saved here in the browser may not show up there.');
      list.push('Grown-ups: saving works best on Wi-Fi. ' + (Object.keys(saved).length ? '' : 'The first game is about 3 MB bigger, because it brings the avatar and the voices along. ') + 'Badges and progress are kept on this device, online or not.');
    }
    $('notes').hidden = false;
    $('notes').replaceChildren(...list.map(t => { const p = el('p', 'cc-note'); p.innerHTML = t; return p; }));
  }

  async function online() {
    root.classList.remove('no-net');
    if (Store.works) saved = await Store.saved().catch(() => ({}));
    delete games.shell;
    notes();
    if (!Store.works) return;
    $('grid').replaceChildren(...Object.keys(games).map(id => card(id, games[id])));
    updating = true;
    drawAll();
    // Small updates to saved games come in by themselves
    ready().then(() => Store.update()).catch(() => {}).then(() => { updating = false; return changed(); }).catch(() => {});
  }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  (async () => {
    if (root.classList.contains('no-net')) return offline();
    $('status').textContent = 'One moment…';
    try { games = await Store.index(); } catch (e) { return offline(); }
    online();
  })();
})();
