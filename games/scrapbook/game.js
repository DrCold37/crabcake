/* My Scrapbook: blank pages and colouring pages, with crayons, paint, stickers and typed words. Pages are kept on the device by themselves. No wrong, no score. */
(() => {
  'use strict';
  const W = ScrapWords, P = ScrapProgress, Snd = ScrapSound, C = ScrapPaper.COLOURS, $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.append(e); return e; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
  const art = src => src + '?v=1';

  /* ---------- the captain ---------- */
  let quiet = false; // a tool's name is said without him popping up every time
  Crab.setup({
    game: 'scrap', voice: 'scrap', v: 2, lines: W.CAPTAIN, muted: () => !P.state.sound,
    seat: () => quiet || (!$('end').hidden ? $('endCrab') : null),
    playing: () => !paper.drawing && !paper.item && $('stickers').hidden && $('words').hidden && $('toss').hidden && $('end').hidden
  });
  $('endCrab').src = Crab.art('still');
  const say = (key, more) => { quiet = false; return Crab.say([W.LINES[key], more]); };
  const name = key => { if (Crab.talking && !quiet) return; quiet = true; Crab.say(W.LINES[key]).then(() => { quiet = false; }); };

  /* ---------- the page being made ---------- */
  let page = null, dirty = false, timer = 0, saving = Promise.resolve(), wordsAt = null, font = 'fat', trip = 0;
  const paper = ScrapPaper($('table'), {
    steps(back, on) { $('undo').disabled = !back; $('redo').disabled = !on; },
    zoom(on) { $('zoom').querySelector('use').setAttribute('href', on ? '#i-out' : '#i-in'); $('zoom').setAttribute('aria-label', on ? 'See the whole page' : 'Look closer'); },
    change() { dirty = true; page.empty = false; clearTimeout(timer); timer = setTimeout(keep, 1500); },
    drew(tool) { P.used(tool); hint(); }, moving(px) { Snd.scrape(Math.min(1, .25 + px / 40)); }, lift() { Snd.scrape(0); },
    filled(ok) { Snd.play(ok ? 'splat' : 'pop', ok ? .9 + Math.random() * .25 : .7); },
    tap(tool, at) { wordsAt = at; if (tool === 'sticker') openStickers(); else type(); },
    took() { Snd.play('pop', .7); hint(); }, stuck() { Snd.play('pop', 1.2); hint(); }, touched(item) { if (item.text) type(item); }
  });

  /* Save the page. Only the newest version matters, so saves wait for each other. */
  function keep() {
    clearTimeout(timer);
    if (!page || !dirty || page.empty || paper.drawing) { if (paper.drawing) timer = setTimeout(keep, 800); return saving; }
    dirty = false; const p = page, small = paper.picture(420), files = Promise.all(['paint', 'top', 'flat'].map(paper.layer));
    p.thumb = small.toDataURL('image/jpeg', .82); p.seen = Date.now(); small.width = 0;
    const { empty, ...row } = p;
    return saving = saving.then(async () => {
      const [paint, top, flat] = await Promise.all((await files).map(b => b && b.arrayBuffer()));
      if (p.gone) return;
      await ScrapStore.put(row, { paint, top, flat }); p.kept = true;
      if (!asked && navigator.storage && navigator.storage.persist && matchMedia('(display-mode: standalone)').matches) { asked = true; navigator.storage.persist().catch(() => {}); }
    }).catch(e => { console.warn('The page was not saved', e); if (p === page) dirty = true; if (!warned) { warned = true; const why = e && e.name === 'QuotaExceededError' ? 'full' : 'unkept'; hint(W.LINES[why]); say(why); } });
  }
  let asked = false, warned = false;
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  addEventListener('pagehide', keep);

  async function open(base, old) {
    const me = ++trip, sheet = ScrapPages.find(p => p.id === base);
    let lines = null, saved = {};
    try {
      await saving;
      if (sheet) lines = await load(art(sheet.src));
      if (old) {
        const a = await ScrapStore.art(old.id) || {};
        for (const l of ['paint', 'top', 'flat']) if (a[l]) { const u = URL.createObjectURL(new Blob([a[l]], { type: 'image/png' })); saved[l] = await load(u); URL.revokeObjectURL(u); }
      }
    } catch (e) { console.warn(e); return; } // without internet a picture may not come: stay on the shelf
    if (me !== trip) return;
    const wide = base === 'blank' && innerWidth > innerHeight;
    const size = old ? { w: old.w, h: old.h } : sheet ? { w: sheet.w, h: sheet.h } : wide ? { w: 1600, h: 1200 } : { w: 1200, h: 1600 };
    page = old ? { ...old, kept: true } : { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), base, ...size, made: Date.now(), empty: true };
    dirty = false; Crab.hush(); $('home').hidden = true; $('draw').hidden = false; $('idea').hidden = !!sheet;
    $('draw').classList.toggle('is-colouring', !!sheet); $('draw').classList.toggle('is-tall', size.h > size.w);
    paper.open({ ...size, base: sheet ? 'art' : base, art: lines, saved });
    Buddy.at('#kid'); Snd.play('page'); setTool(sheet && !old ? 'fill' : 'crayon', true); hint();
    quiet = false; Crab.say(old ? W.LINES.again : sheet ? W.PAGES[base] : W.LINES[base]);
  }

  /* ---------- tools ---------- */
  function setTool(tool, still) {
    if (paper.item) paper.stick();
    paper.tool = tool; $('table').dataset.tool = tool;
    document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === tool));
    drawSize(); if (still) return;
    Snd.play('pop'); name(tool); hint();
    if (tool === 'sticker') { wordsAt = null; openStickers(); } else if (tool === 'letters') { wordsAt = null; type(); }
  }
  function drawSize() {
    const c = $('size').firstElementChild, x = c.getContext('2d'), s = ScrapPaper.SIZES[paper.tool], r = [9, 18, 30][paper.size];
    $('size').disabled = !s; x.clearRect(0, 0, 96, 96); x.fillStyle = paper.tool === 'rub' ? '#ffa8bd' : ink(x, 96);
    x.beginPath(); x.arc(48, 48, r, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(64,38,79,.35)'; x.stroke();
    $('size').setAttribute('aria-label', 'Line size: ' + ['thin', 'medium', 'thick'][paper.size]);
  }
  const ink = (x, n) => C[paper.colour].hex || paper.rainbow(x, 0, 0, n, n);
  document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
  $('size').addEventListener('click', () => { paper.size = (paper.size + 1) % 3; Snd.play('pop', [1.3, 1, .75][paper.size]); drawSize(); });

  C.forEach((c, i) => {
    const b = el('button', 'colour', $('colours')), k = el('canvas', '', b), x = k.getContext('2d'); b.type = 'button'; b.setAttribute('aria-label', c.name); k.width = k.height = 88;
    x.fillStyle = c.hex || paper.rainbow(x, 0, 0, 88, 88); x.beginPath(); x.arc(44, 42, 36, 0, 7); x.fill();
    const g = x.createRadialGradient(32, 26, 4, 44, 42, 38); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(64,38,79,.28)'); x.fillStyle = g; x.fill();
    b.addEventListener('click', () => {
      paper.colour = i; Snd.play('pop', .85 + i * .03);
      if (paper.item) { if (paper.item.text) { const t = paper.item; paper.change(letters(t.text, t.font)); } } else if (!['crayon', 'brush', 'fill', 'letters'].includes(paper.tool)) setTool('crayon', true);
      showColour();
    });
  });
  function showColour() { [...$('colours').children].forEach((b, i) => b.setAttribute('aria-pressed', i === paper.colour)); drawSize(); }

  function undo() { paper.undo(); Snd.play('pop', .7); hint(); }
  $('undo').addEventListener('click', undo);
  $('redo').addEventListener('click', () => { paper.redo(); Snd.play('pop', 1.1); });
  $('zoom').addEventListener('click', () => { paper.zoomTo(paper.zoomed ? 1 : 2.2); Snd.play('pop'); });
  let ideas = [];
  $('idea').addEventListener('click', () => { if (!ideas.length) ideas = W.IDEAS.slice().sort(() => Math.random() - .5); const t = ideas.pop(); Snd.play('pop'); hint(t); quiet = false; Crab.say(t); });
  let hinting = 0;
  function hint(text) { clearTimeout(hinting); $('hint').hidden = !text; if (text) { $('hint').textContent = text; hinting = setTimeout(() => { $('hint').hidden = true; }, 6000); } }

  /* ---------- stickers ---------- */
  const mine = []; // the child's own avatar and pet
  async function openStickers() {
    const box = $('stickerList');
    if (!box.children.length) ScrapStickers.forEach(([label, src]) => sticker(box, label, art(src), label));
    if (!mine.length) {
      mine.push(1);
      try {
        const me = await CrabcakeAvatar.still({ view: 'body', height: 640, action: 'wave' }), pet = CrabcakeAvatar.load().petId;
        if (pet && pet !== 'none') box.prepend(sticker(null, 'My pet', CrabcakeAvatar.petImage(pet), 'pet'));
        box.prepend(sticker(null, 'Me', me.toDataURL('image/png'), 'me'));
      } catch (e) { mine.length = 0; }
    }
    show('stickers'); box.scrollTop = 0;
  }
  function sticker(box, label, src, id) {
    const b = el('button', 'stick', box), i = el('img', '', b); b.type = 'button'; b.setAttribute('aria-label', label); i.src = src; i.alt = ''; i.loading = 'lazy'; i.draggable = false;
    b.addEventListener('click', async () => {
      hide('stickers'); const pic = await load(src).catch(() => null); if (!pic || $('draw').hidden) return;
      const small = Math.max(paper.w, paper.h) * .26, k = small / Math.max(pic.naturalWidth, pic.naturalHeight);
      paper.add(cut(pic), { at: wordsAt, wide: pic.naturalWidth * k * 1.06 }); P.used('sticker', id); Snd.play('pop', 1.1); if (!placed) { placed = true; hint(W.LINES.place); say('place'); }
    });
    return b;
  }
  let placed = false;
  /* The picture with a white paper edge, like a real sticker */
  function cut(pic) {
    const k = Math.min(1.6, 460 / Math.max(pic.naturalWidth, pic.naturalHeight)), w = pic.naturalWidth * k, h = pic.naturalHeight * k, m = 11;
    const c = ScrapPaper.canvas(w + 2 * m, h + 2 * m), x = c.getContext('2d'), s = ScrapPaper.canvas(w, h), y = s.getContext('2d');
    y.drawImage(pic, 0, 0, w, h); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, w, h);
    for (let a = 0; a < 24; a++) x.drawImage(s, m + Math.cos(a / 24 * 6.283) * (m - 2), m + Math.sin(a / 24 * 6.283) * (m - 2));
    x.drawImage(pic, m, m, w, h); s.width = 0; return c;
  }

  /* ---------- typed words: they are drawn on the page and stay on this device ---------- */
  let editing = null;
  function type(item) {
    editing = item || null; if (item) font = item.font; $('text').value = item ? item.text : '';
    fonts(); show('words'); $('text').focus();
  }
  const FONT = { fat: "400 110px 'Titan One'", thin: "600 116px 'Fredoka'" };
  function fonts() { document.querySelectorAll('[data-font]').forEach(b => b.setAttribute('aria-pressed', b.dataset.font === font)); $('text').className = 'is-' + font; }
  document.querySelectorAll('[data-font]').forEach(b => b.addEventListener('click', () => { font = b.dataset.font; fonts(); $('text').focus(); }));
  function letters(text, f) {
    const m = ScrapPaper.canvas(1, 1).getContext('2d'); m.font = FONT[f];
    const rows = []; // long lines are folded, so that the words stay on the page
    text.split('\n').forEach(line => { let row = ''; line.split(/\s+/).forEach(w => { const t = row ? row + ' ' + w : w; if (row && m.measureText(t).width > 1150) { rows.push(row); row = w; } else row = t; }); rows.push(row); });
    const w = Math.max(...rows.map(r => m.measureText(r).width), 40) + 40, h = rows.length * 132 + 30, c = ScrapPaper.canvas(Math.min(w, 2400), h), x = c.getContext('2d');
    x.font = FONT[f]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = C[paper.colour].hex || paper.rainbow(x, 0, 0, w, h * 2);
    rows.forEach((r, i) => x.fillText(r, c.width / 2, 15 + 132 * (i + .5), c.width - 20)); return c;
  }
  $('words').firstElementChild.addEventListener('submit', async e => {
    e.preventDefault(); const text = $('text').value.replace(/\s+$/, ''), was = editing; hide('words'); $('text').blur();
    if (!text.trim()) { if (was && paper.item === was) paper.take(); return; }
    try { await document.fonts.load(FONT[font], text); } catch (x) { /* the next best font then */ }
    if (was && paper.item === was) paper.change(letters(text, font), { text, font });
    else { const pic = letters(text, font); paper.add(pic, { at: wordsAt, wide: Math.min(paper.w * .86, pic.width), more: { text, font } }); P.used('letters'); if (!placed) { placed = true; hint(W.LINES.place); say('place'); } }
    Snd.play('pop', 1.1);
  });

  /* ---------- windows over the page ---------- */
  let from = null;
  function show(id) { from = document.activeElement; $(id).hidden = false; const f = $(id).querySelector('button,textarea'); if (f && id !== 'words') f.focus({ preventScroll: true }); }
  function hide(id) { $(id).hidden = true; if (from && from.isConnected) from.focus({ preventScroll: true }); }
  document.querySelectorAll('.over').forEach(o => {
    o.addEventListener('click', e => { if ((e.target === o && o.id !== 'end') || e.target.closest('[data-close]')) hide(o.id); });
  });
  document.addEventListener('keydown', e => {
    const over = document.querySelector('.over:not([hidden])');
    if (over) {
      if (e.key === 'Escape') { if (over.id === 'end') hideEnd(); else hide(over.id); }
      if (e.key === 'Tab') { // stay inside the window
        const f = [...over.querySelectorAll('button,textarea')].filter(b => b.offsetWidth && !b.disabled), at = f.indexOf(document.activeElement), to = e.shiftKey ? (at <= 0 ? f.length - 1 : at - 1) : (at + 1) % f.length;
        e.preventDefault(); if (f[to]) f[to].focus();
      }
      return;
    }
    if ($('draw').hidden) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) paper.redo(); else undo(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); paper.redo(); }
    if (paper.item && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); paper.take(); }
    if (paper.item && e.key === 'Escape') paper.stick();
  });

  /* ---------- finished ---------- */
  $('done').addEventListener('click', async () => {
    paper.stick(); if (page.empty) return leave();
    paper.zoomTo(1); clearTimeout(timer); hint();
    const first = !page.done; page.done = page.done || Date.now(); dirty = true; keep();
    const won = first ? P.finished(page.base) : P.tried(), pic = paper.picture(760), line = Crab.line('done', [W.LINES.done1, W.LINES.done2, W.LINES.done3]);
    $('frame').innerHTML = ''; $('frame').append(pic); $('frame').classList.toggle('is-wide', pic.width > pic.height); pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', 'Your finished page');
    $('endTitle').textContent = line; $('won').innerHTML = '';
    won.forEach(b => { const s = el('span', '', $('won')); el('i', 'cc-coin', s).textContent = b.em; s.append(b.name); });
    $('endCrab').src = Crab.art('still'); $('end').hidden = false; $('shelfGo').focus({ preventScroll: true }); Buddy.at('#endKid'); Buddy.play('dance', 4); Snd.play('win'); confetti($('frame'));
    quiet = false; Crab.say([line, won.length && W.LINES.badge, first && P.state.finished % 2 === 1 && { fact: nextFact() }]);
  });
  const nextFact = () => W.FACTS[Math.floor(P.state.finished / 2) % W.FACTS.length];
  function hideEnd() { Crab.hush(); $('end').hidden = true; Buddy.at('#kid'); $('done').focus({ preventScroll: true }); }
  $('more').addEventListener('click', () => { Snd.play('pop'); hideEnd(); });
  $('shelfGo').addEventListener('click', () => { Snd.play('page'); $('end').hidden = true; leave(); });
  async function leave() { if (page && !$('draw').hidden) { paper.stick(); keep(); } Crab.hush(); Snd.scrape(0); trip++; await saving; const kept = page && page.kept; page = null; paper.close(); home(kept ? 'mine' : 'new', true); }
  $('leave').addEventListener('click', () => { Snd.play('page'); leave(); });

  const file = () => new Promise(r => { const c = paper.picture(); c.toBlob(b => { c.width = 0; r(b); }, 'image/png'); });
  let link = null;
  async function out() { if (link) URL.revokeObjectURL(link); return link = URL.createObjectURL(await file()); }
  $('print').addEventListener('click', async () => {
    Snd.play('pop'); say('print'); const i = $('printPage'); i.src = await out(); i.hidden = false; try { await i.decode(); } catch (e) { /* print what there is */ }
    let s = $('printStyle'); if (!s) { s = el('style', '', document.head); s.id = 'printStyle'; } s.textContent = `@page{margin:10mm;size:${paper.w > paper.h ? 'landscape' : 'portrait'}}`;
    print();
  });
  $('save').addEventListener('click', async () => { Snd.play('pop'); const a = el('a', '', document.body); a.href = await out(); a.download = 'my-crabcake-picture.png'; a.click(); a.remove(); });

  function confetti(node) {
    if (calm) return;
    const b = node.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    ['blue', 'yellow', 'pink', 'purple', 'orange', 'mint', 'yellow', 'pink', 'blue', 'mint'].forEach((c, i) => {
      const a = i / 10 * 6.28, d = 150 + Math.random() * 110, p = el('div', 'bit', document.body);
      p.append(ClayShapes.piece({ shape: ['star', 'circle', 'heart'][i % 3], w: 24, color: c }));
      p.animate([{ transform: `translate(${x - 12}px,${y - 12}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) rotate(200deg)`, opacity: 1, offset: .6 },
        { transform: `translate(${x + Math.cos(a) * d * 1.1}px,${y + Math.sin(a) * d + 80}px) rotate(330deg)`, opacity: 0 }], { duration: 1200, easing: 'ease-out' }).finished.catch(() => {}).then(() => p.remove());
    });
  }

  /* ---------- the shelf ---------- */
  let tab = 'new', drawing = 0;
  async function home(which, still) {
    const me = ++drawing; tab = which || tab; $('draw').hidden = $('end').hidden = true; $('home').hidden = false; Buddy.at('#homeKid');
    let pages = []; try { pages = await ScrapStore.list(); } catch (e) { console.warn('No scrapbook here', e); }
    if (me !== drawing) return;
    $('howMany').textContent = pages.length || ''; document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    const box = $('shelf'); box.innerHTML = ''; $('home').scrollTop = 0; const mineTab = tab === 'mine';
    const card = (label, cls, go) => { const c = el('div', 'leaf ' + cls, box), b = el('button', 'leaf-go', c); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', () => { Snd.unlock(); go(); }); return [c, b]; };
    if (!mineTab) {
      [['blank', 'Blank page'], ['lines', 'Story page']].forEach(([id, label]) => { const [, b] = card(label, 'is-' + id, () => open(id)); el('i', 'plus', b).textContent = '+'; el('span', '', b).textContent = label; });
      ScrapPages.forEach(s => { const [, b] = card('Colour: ' + s.name, 'is-art' + (P.state.coloured[s.id] ? ' is-made' : ''), () => open(s.id)), i = el('img', '', b); i.src = art(s.src); i.alt = ''; i.draggable = false; el('span', '', b).textContent = s.name; });
    } else {
      pages.forEach(p => {
        const s = ScrapPages.find(x => x.id === p.base), label = s ? s.name : p.base === 'lines' ? 'Story page' : 'My drawing';
        const [c, b] = card('Open: ' + label, 'is-mine' + (p.w > p.h ? ' is-wide' : ''), () => open(p.base, p)), i = el('img', '', b); i.src = p.thumb; i.alt = '';
        const x = el('button', 'bin', c); x.type = 'button'; x.setAttribute('aria-label', 'Throw away: ' + label); x.innerHTML = '<svg class="ico"><use href="#i-bin"/></svg>'; x.addEventListener('click', () => toss(p));
      });
      if (!pages.length) el('p', 'none', box).textContent = W.LINES.none;
    }
    if (!still && P.state.sound) { quiet = false; Crab.say(W.LINES[mineTab ? pages.length ? 'mine' : 'none' : 'pick']); }
  }
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { Snd.unlock(); Snd.play('page'); home(b.dataset.tab); }));
  let bin = null;
  function toss(p) { bin = p; const i = el('img'); i.src = p.thumb; i.alt = ''; $('tossPic').innerHTML = ''; $('tossPic').append(i); show('toss'); say('toss'); }
  $('tossYes').addEventListener('click', async () => { hide('toss'); try { await ScrapStore.remove(bin.id); warned = false; say('tossed'); } catch (e) { console.warn(e); } Snd.play('page', .8); home('mine', true); });

  /* ---------- sound, and the start ---------- */
  function toggles() {
    const on = P.state.sound; Snd.muted = !on; Snd.music(on);
    document.querySelectorAll('[data-toggle]').forEach(b => { b.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute'); b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); });
  }
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => { P.state.sound = !P.state.sound; P.save(); Snd.unlock(); toggles(); if (!P.state.sound) Crab.hush(); }));
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(t => document.addEventListener(t, () => Snd.unlock(), true));
  Snd.unlock(); // the tune starts by itself where the browser lets it (after a tap on the page before); everywhere else at the first tap
  Buddy.setup({ at: '#homeKid', gear: { held: 'paintbrush' } });
  toggles(); showColour(); Buddy.card('#tabs');
  // /games/scrapbook?page=three-kittens opens that colouring page (the printable pages link here)
  const wish = new URLSearchParams(location.search).get('page');
  if (ScrapPages.some(p => p.id === wish)) { home('new', true); history.replaceState(null, '', location.pathname); open(wish); } else home('new', true);
  let met = false; document.addEventListener('pointerup', () => { if (!met && !$('home').hidden) setTimeout(() => { if (!$('home').hidden && !Crab.talking) Crab.hello(); }, 60); met = true; }, true);
  window.Scrapbook = { paper, open, home, keep, get page() { return page; } };
})();
