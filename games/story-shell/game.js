/* Story Shell: make a story, put mixed-up stories in order, choose what comes next, and read it all again
   from the bookshelf. No timer, no lives. Texts are in words.js, pictures of made stories in scene.js. */
(() => {
  const W = ShellWords, P = ShellProgress, S = ShellSound, $ = id => document.getElementById(id), { el, pic, ART } = ShellScene;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const any = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const icon = n => `<svg class="ico"><use href="#i-${n}"/></svg>`;
  const button = (cls, label, ico, parent, fn) => { const b = el('button', 'cc-btn ' + cls, parent); b.type = 'button'; b.setAttribute('aria-label', label); b.innerHTML = icon(ico); b.addEventListener('click', fn); return b; };
  const pop = (n, cls) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); setTimeout(() => n.classList.remove(cls), 500); };
  const cap = t => t[0].toUpperCase() + t.slice(1);

  /* ---------- the captain, the avatar and the talk ---------- */
  const stage = $('stage');
  const seatOf = id => { const i = el('img', '', $(id)); i.alt = ''; i.src = Crab.art('still'); return i; };
  let trip = 0, busy = false, again = null; // trip: goes up whenever the child leaves something, so old talk stops
  Crab.setup({
    game: 'story', voice: 'story', v: 2, lines: W.CAPTAIN, muted: () => !P.state.sound,
    seat: () => !$('end').hidden ? $('endCrab').firstChild : !$('play').hidden ? $('crab').firstChild : null,
    playing: () => !$('home').hidden || (!$('play').hidden && $('end').hidden && !busy)
  });
  seatOf('crab'); seatOf('endCrab');
  Buddy.setup({ at: '#buddy', start: '#ages' });

  const tell = t => { $('say').textContent = t; };
  /* Show a line and read it. True when it was read to the end; without sound it stays a moment. */
  async function say(text, show = [].concat(text).join(' ')) {
    const me = trip;
    tell(show);
    if (!P.state.sound) { await wait(900); return me === trip; }
    return await Crab.say(text) && me === trip;
  }
  function pips(now, n) {
    const box = $('pips'); box.hidden = n < 2;
    box.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < now ? 'on' : i === now ? 'now' : ''}"></i>`).join('');
    box.setAttribute('aria-label', `${Math.min(now + 1, n)} of ${n}`);
  }
  let wipe = null;
  function clear(view, buddy = true) {
    if (wipe) wipe(); wipe = null;
    stage.innerHTML = ''; stage.className = 'stage v-' + view; $('play').dataset.view = view;
    Buddy.show(buddy); again = null;
  }
  function open() {
    trip++; busy = false; Crab.hush();
    $('home').hidden = true; $('end').hidden = true; $('play').hidden = false; Buddy.at();
    return trip;
  }

  /* ---------- Make a Story ---------- */
  const PAGE = { time: 'start', friend: 'start', place: 'place', visitor: 'meet', problem: 'problem', fix: 'fix', ending: 'end', title: 'cover' };
  const LABEL = { time: 'Beginning', friend: 'Characters', place: 'Setting', visitor: 'Characters', problem: 'Problem', fix: 'Solution', ending: 'Ending', title: 'Title' };
  const ICONS = { time: 'times/', friend: 'friends/', place: 'places/', visitor: 'visitors/', ending: 'endings/' };
  function choices(step, s) {
    if (step === 'title') return ['problem', 'place', 'friend'].map(k => ({ id: k, name: W.TITLES[k](s) }));
    const set = step === 'fix' ? W.PROBLEMS[s.problem].fixes : W.PIECES[step];
    return Object.keys(set).map(id => ({ id, name: cap(set[id].name), pic: step === 'fix' ? 'things/' + ({ puppets: 'flashlight' }[id] || id) : step === 'problem' ? 'problems/' + id : ICONS[step] + id }));
  }
  function make() {
    const me = open(), band = P.band, steps = band === 'band_1' ? ['friend', 'place', 'visitor', 'problem', 'fix', 'ending'] : ['time', 'friend', 'place', 'visitor', 'problem', 'fix', 'ending', 'title'];
    const s = { band, time: band === 'band_1' ? any(Object.keys(W.TIMES)) : undefined, title: 'problem' };
    let at = 0;
    function draw() {
      const step = steps[at], list = choices(step, s);
      clear('make', false); pips(at, steps.length);
      const book = el('div', 'book', stage), art = el('div', 'art', book), side = el('div', 'side', stage);
      const tag = el('span', 'cc-tag', side), grid = el('div', 'grid n' + list.length + (step === 'title' ? ' is-titles' : ''), side), go = el('div', 'go', side);
      tag.textContent = LABEL[step];
      const look = () => {
        if (wipe) wipe();
        // a piece that isn't chosen yet is left out, so the picture shows the last finished page until then
        const page = s[step] || step === 'title' || !at ? PAGE[step] : PAGE[steps[at - 1]];
        wipe = ShellScene.show(art, s, page);
        const old = book.querySelector('.name'); if (old) old.remove();
        if (step === 'title' && s.title) el('b', 'name', book).textContent = W.TITLES[s.title](s);
      };
      const next = () => { if (!s[step]) return; S.play('page'); if (++at < steps.length) draw(); else { Crab.hush(); read({ ...s }, true); } };
      const back = button('is-plain is-round', 'Back', 'back', go, () => { at--; S.play('page'); draw(); });
      back.hidden = !at;
      button('is-second is-round', 'Surprise me', 'dice', go, () => { say(W.LINES.dice); choose(any(list.filter(c => c.id !== s[step])).id, true); });
      const on = button('is-main', 'Next page', 'next', go, next); on.disabled = !s[step];
      function choose(id, quiet) {
        if (step === 'problem' && s.problem !== id) s.fix = undefined; // a new problem needs a new solution
        s[step] = id; S.play('pop'); look(); on.disabled = false;
        cards.forEach((b, i) => b.setAttribute('aria-pressed', list[i].id === id));
        const n = list.find(c => c.id === id).name + '!';
        if (quiet) tell(n); else say(n);
        on.classList.add('glow');
      }
      const cards = list.map(c => {
        const b = el('button', 'piece', grid); b.type = 'button'; b.setAttribute('aria-pressed', s[step] === c.id);
        if (c.pic) pic(c.pic, b); el('b', '', b).textContent = c.name;
        b.addEventListener('click', () => choose(c.id)); return b;
      });
      look(); again = () => say(W.LINES[step]); again();
    }
    draw();
    return me;
  }

  /* ---------- reading a book ---------- */
  const titleOf = s => s.tale ? W.TALES.find(t => t.id === s.tale).title : W.TITLES[s.title || 'problem'](s);
  const tale = id => W.TALES.find(t => t.id === id);
  /* s: a made story, or { tale: id }. fresh: it was just made or fixed, so there is something to celebrate at the end */
  async function read(s, fresh, done) {
    const me = open(), own = !s.tale, all = [{ id: 'cover', lines: [titleOf(s)] }, ...(own ? W.pages(s) : tale(s.tale).pages.map((t, i) => ({ id: i, lines: [t] })))];
    clear('read', !own); busy = true; pips(0, 0); S.startMusic();
    const book = el('div', 'book', stage), art = el('div', 'art', book), text = el('div', 'text', book), nav = el('div', 'nav', stage);
    text.setAttribute('aria-live', 'polite');
    let at = 0, turn = 0, auto = true;
    const prev = button('is-plain is-round', 'Page before', 'back', nav, () => show(at - 1));
    const hold = button('is-second is-round', 'Stop reading', 'pause', nav, () => { auto = !auto; if (auto) show(at); else { turn++; Crab.hush(); face(); } });
    const next = button('is-main', 'Next page', 'next', nav, () => at < all.length - 1 ? show(at + 1) : finish());
    const face = () => { hold.innerHTML = icon(auto ? 'pause' : 'play'); hold.setAttribute('aria-label', auto ? 'Stop reading' : 'Read to me'); };
    function finish() {
      if (me !== trip) return;
      S.stopMusic(); turn++;
      if (done) return done();
      if (!fresh) return shelf();
      const book = { ...s, at: Date.now() };
      end(P.finish(s.band, { book }), 0, Crab.line('bravo', W.LINES.bravo), { again: make, next: shelf, book, extra: W.LINES.kept });
    }
    async function show(n) {
      if (n < 0 || me !== trip) return;
      const mine = ++turn; at = n; Crab.hush(); if (n) S.play('page');
      if (wipe) wipe(); wipe = null;
      const page = all[n], cover = page.id === 'cover'; book.classList.toggle('cov', cover);
      if (own) wipe = ShellScene.show(art, s, page.id); else { art.innerHTML = ''; pic(`tales/${s.tale}-${cover ? tale(s.tale).pages.length - 1 : page.id}`, art, 'whole'); }
      if (!calm) book.animate([{ transform: 'perspective(1400px) rotateY(-32deg)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
      text.innerHTML = ''; const spans = page.lines.map(l => { const p = el('span', '', text); p.textContent = l; return p; });
      prev.disabled = !n; next.classList.remove('glow'); face();
      if (page.id === 'end') S.play('cheer');
      if (!auto || !P.state.sound) return next.classList.add('glow');
      await wait(n ? 450 : 250);
      for (const [i, l] of page.lines.entries()) {
        if (mine !== turn || me !== trip) return;
        spans.forEach((p, k) => p.classList.toggle('now', k === i));
        const t = Date.now(), ok = await Crab.say(cover ? l + '!' : l);
        if (mine !== turn || me !== trip) return;
        // cut off, or nothing was heard: the child turns the page
        if (!ok || Date.now() - t < 300) return next.classList.add('glow');
        await wait(200);
      }
      spans.forEach(p => p.classList.remove('now'));
      if (mine !== turn || me !== trip) return;
      await wait(800);
      if (mine !== turn || me !== trip) return;
      if (n < all.length - 1) show(n + 1); else next.classList.add('glow');
    }
    again = () => { auto = true; show(at); };
    face();
    show(0);
  }

  /* ---------- Mixed-Up Stories ---------- */
  function pick() {
    open(); clear('pick'); pips(0, 0);
    const grid = el('div', 'shelf', stage);
    W.TALES.filter(t => t.band === P.band).forEach(t => cover(grid, t.title, `tales/${t.id}-0`, P.state.tales[t.id] || 0, () => order(t)));
    again = () => say(W.LINES.pick); again();
  }
  function cover(grid, title, art, stars, fn) {
    const b = el('button', 'cc-card cc-pop cover', grid), a = el('div', 'art', b); b.type = 'button';
    if (typeof art === 'string') pic(art, a, 'whole'); else ShellScene.show(a, art, 'cover', { still: true });
    el('b', '', b).textContent = title;
    if (stars !== null) { const d = el('span', 'dots', b); d.innerHTML = [1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}"></i>`).join(''); d.setAttribute('role', 'img'); d.setAttribute('aria-label', stars + ' of 3 stars'); }
    b.addEventListener('click', () => { S.play('page'); fn(); });
    return b;
  }
  function order(t) {
    const me = open(), n = t.pages.length;
    clear('order'); pips(0, 0);
    const board = el('div', `board n${n}`, stage), slots = [], cards = [], homes = [];
    const top = el('div', 'row', board), low = el('div', 'row is-low', board), go = el('div', 'go', board);
    for (let i = 0; i < n; i++) { const c = el('button', 'cell slot', top); c.type = 'button'; c.dataset.i = i; el('b', 'num', c).textContent = i + 1; c.setAttribute('aria-label', 'Page ' + (i + 1)); slots.push(c); }
    let mix; do mix = shuffle([...Array(n).keys()]); while (mix.some((p, i) => p === i) && (n < 4 ? mix.every((p, i) => p === i) : true));
    mix.forEach((p, i) => {
      const h = el('div', 'cell', low); homes.push(h);
      const c = el('button', 'page', h); c.type = 'button'; c.page = p; c.home = h; pic(`tales/${t.id}-${p}`, c, 'whole'); c.setAttribute('aria-label', t.pages[p]); cards.push(c); grab(c);
    });
    const check = button('is-main', 'Is it right?', 'check', go, test); check.disabled = true;
    let held = null, tries = 0, open_ = true;
    const inSlot = s => s.querySelector('.page'), full = () => slots.every(inSlot);
    function hold(c, quiet) {
      held = c; cards.forEach(x => x.classList.toggle('held', x === c)); board.classList.toggle('is-choosing', !!c);
      if (c && !quiet) { S.play('pop'); say(t.pages[c.page]); }
    }
    function put(c, cell) {
      const from = c.parentNode, there = cell.querySelector('.page');
      if (there === c || (there && there.classList.contains('sure'))) return;
      if (there) (from.classList.contains('slot') ? from : there.home).append(there);
      cell.append(c); S.play('page'); if (!calm) c.animate([{ scale: 1.15 }, { scale: 1 }], { duration: 220 });
      hold(null); cards.forEach(x => x.classList.remove('hint'));
      check.disabled = !full(); check.classList.toggle('glow', full());
    }
    // Tap a page to hear it, then tap a place. Or drag it there.
    slots.forEach(s => s.addEventListener('click', e => { if (open_ && held && !e.target.closest('.page')) put(held, s); }));
    low.addEventListener('click', e => { if (open_ && held && !e.target.closest('.page') && held.parentNode !== held.home) put(held, held.home); });
    function tap(c) {
      if (!open_) return;
      const s = c.parentNode;
      if (held && held !== c && s.classList.contains('slot') && !c.classList.contains('sure')) return put(held, s);
      if (held === c && s === c.home) { const free = slots.find(x => !inSlot(x)); if (free) return put(c, free); }
      if (c.classList.contains('sure')) { S.play('pop'); say(t.pages[c.page]); return; }
      hold(c);
    }
    function grab(c) {
      let x, y, drag = null, moved = false;
      c.addEventListener('click', () => { if (moved) { moved = false; return; } tap(c); });
      c.addEventListener('pointerdown', e => { if (e.button) return; x = e.clientX; y = e.clientY; drag = e.pointerId; moved = false; });
      c.addEventListener('pointermove', e => {
        if (drag !== e.pointerId || !open_ || c.classList.contains('sure')) return;
        if (!moved && Math.hypot(e.clientX - x, e.clientY - y) < 9) return;
        if (!moved) { moved = true; c.setPointerCapture(drag); hold(c, true); c.classList.add('drag'); }
        c.style.translate = `${e.clientX - x}px ${e.clientY - y}px`;
      });
      const drop = e => {
        if (drag !== e.pointerId) return;
        drag = null;
        if (!moved) return;
        c.classList.remove('drag'); c.style.translate = ''; c.style.pointerEvents = 'none';
        const under = document.elementFromPoint(e.clientX, e.clientY), s = under && under.closest('.slot, .is-low'); c.style.pointerEvents = '';
        if (e.type === 'pointerup' && s && open_) put(c, s.classList.contains('slot') ? s : c.home); else hold(null);
        setTimeout(() => { moved = false; }, 0);
      };
      c.addEventListener('pointerup', drop); c.addEventListener('pointercancel', drop);
    }
    async function test() {
      if (!full() || !open_) return;
      open_ = false; tries++; check.classList.remove('glow'); check.disabled = true; hold(null);
      const good = slots.map((s, i) => inSlot(s).page === i), won = good.every(Boolean);
      await Promise.race([say(W.LINES.check), wait(2500)]); if (me !== trip) return;
      for (const [i, s] of slots.entries()) { const c = inSlot(s); if (good[i]) { c.classList.add('sure'); pop(c, 'cc-squish'); } else pop(c, 'cc-shake'); await wait(160); if (me !== trip) return; }
      if (won) {
        S.play('sparkle'); Buddy.right(); await say(W.LINES.fixed); if (me !== trip) return;
        const stars = tries === 1 ? 3 : tries === 2 ? 2 : 1;
        return read({ tale: t.id }, true, () => end(P.finish(P.band, { tale: t.id, stars }), stars, Crab.line('show', W.LINES.show), { again: () => order(t), next: () => { const l = W.TALES.filter(x => x.band === P.band); order(l[(l.indexOf(t) + 1) % l.length]); } }));
      }
      S.play('no'); Buddy.wrong(); await wait(450); if (me !== trip) return;
      slots.forEach((s, i) => { if (!good[i]) { const c = inSlot(s); c.home.append(c); } });
      open_ = true;
      await say(tries === 2 ? W.LINES.clues : good.some(Boolean) ? W.LINES.stay : W.LINES.none); if (me !== trip) return;
      if (tries > 1) { const want = slots.findIndex(s => !inSlot(s)); if (want >= 0) { cards.find(c => c.page === want).classList.add('hint'); } }
    }
    again = () => say(W.LINES.mixed); again();
  }

  /* ---------- What Comes Next? ---------- */
  async function next() {
    const me = open(), list = shuffle(W.NEXT.filter(q => q.band === P.band)).slice(0, 4);
    let misses = 0;
    for (const [n, q] of list.entries()) {
      clear('next'); pips(n, list.length);
      const first = el('div', 'art', stage), row = el('div', 'three', stage); pic(`next/${q.id}-0`, first, 'whole');
      let turn = 0, solved; const done = new Promise(r => { solved = r; });
      const cards = shuffle([0, 1, 2]).map(k => {
        const b = el('button', 'choice', row); b.type = 'button'; b.k = k; pic(`next/${q.id}-${k + 1}`, b, 'whole'); el('b', '', b).textContent = q.next[k];
        b.addEventListener('click', () => answer(b)); return b;
      });
      const ask = async () => {
        const mine = ++turn, ok = () => mine === turn && me === trip;
        cards.forEach(c => c.classList.remove('now'));
        if (!await say(q.start) || !ok()) return;
        if (!await say(W.LINES.next, q.start + ' ' + W.LINES.next) || !ok()) return;
        for (const c of cards) { if (c.disabled) continue; c.classList.add('now'); if (P.state.sound) await Crab.say(q.next[c.k]); c.classList.remove('now'); if (!ok()) return; }
      };
      let wrongs = 0;
      const answer = async b => {
        const mine = ++turn; cards.forEach(c => c.classList.remove('now', 'hint'));
        if (b.k) {
          misses++; wrongs++; b.disabled = true; pop(b, 'cc-shake'); S.play('no'); Buddy.wrong();
          if (wrongs > 1) cards.find(c => !c.k).classList.add('hint');
          await say([Crab.line('no', [W.LINES.nope, W.LINES.silly]), q.clue]);
          return;
        }
        busy = true; cards.forEach(c => { c.style.pointerEvents = 'none'; }); b.classList.add('got'); pop(b, 'cc-squish'); S.play('sparkle'); Buddy.right();
        await say([q.next[0], q.why], q.why); if (mine !== turn || me !== trip) return;
        await wait(P.state.sound ? 500 : 1800); solved();
      };
      again = ask; busy = false; ask();
      await done; if (me !== trip) return;
    }
    const stars = misses < 1 ? 3 : misses < 4 ? 2 : 1;
    end(P.finish(P.band, { next: true, stars }), stars, Crab.line('show', W.LINES.show), { again: next, next: make });
  }

  /* ---------- My Bookshelf ---------- */
  function shelf() {
    open(); clear('pick'); pips(0, 0);
    if (!P.state.books.length) {
      const g = button('is-main big', 'Make a story', 'next', stage, make); g.classList.add('glow');
      again = () => say(W.LINES.empty);
    } else {
      const grid = el('div', 'shelf is-books', stage);
      P.state.books.forEach(b => cover(grid, titleOf(b), b, null, () => read(b, false)));
      again = () => say(W.LINES.shelf);
    }
    again();
  }

  /* ---------- the end of something ---------- */
  let goAgain = null, goNext = null;
  async function end(won, stars, title, o) {
    const me = ++trip; busy = true; Crab.hush();
    if (wipe) wipe(); wipe = null; stage.innerHTML = '';
    goAgain = o.again; goNext = o.next;
    $('endTitle').textContent = o.book ? titleOf(o.book) : title;
    const row = $('stars'); row.innerHTML = '';
    if (o.book) { const b = el('div', 'art mini', row); ShellScene.show(b, o.book, 'cover', { still: true }); row.setAttribute('aria-label', 'Your new book'); }
    else {
      row.setAttribute('aria-label', stars + ' of 3 stars');
      for (let i = 0; i < 3; i++) {
        const d = el('div', '', row); d.append(ClayShapes.piece({ shape: 'star', w: innerHeight < 480 ? 54 : 78, color: i < stars ? 'yellow' : 'sand', dent: i >= stars }));
        if (i < stars && !calm) d.animate([{ scale: 0, rotate: '-60deg' }, { scale: 1.25, offset: .7 }, { scale: 1, rotate: '0deg' }], { duration: 420, delay: 300 + i * 260, fill: 'backwards' });
      }
    }
    $('won').innerHTML = '';
    won.forEach(b => { const s = el('span', '', $('won')); el('i', 'cc-coin', s).textContent = b.em; s.append(b.name); });
    $('end').hidden = false; Buddy.show(true); Buddy.at('#endKid'); Buddy.win();
    $('endNext').focus({ preventScroll: true }); S.play('cheer');
    const fact = W.FACTS[P.state.facts++ % W.FACTS.length]; P.save();
    await wait(900); if (me !== trip) return;
    Crab.say([title, o.extra, won.length ? W.LINES.badge : stars === 3 && W.LINES.threestars, { fact }]);
  }

  /* ---------- start screen ---------- */
  const TILES = [['make', make], ['order', pick], ['next', next], ['shelf', shelf]];
  function home() {
    trip++; busy = false; Crab.hush(); S.stopMusic();
    if (wipe) wipe(); wipe = null; stage.innerHTML = '';
    $('play').hidden = true; $('end').hidden = true; $('home').hidden = false;
    document.querySelectorAll('[data-band]').forEach(b => b.setAttribute('aria-pressed', b.dataset.band === P.band));
    const box = $('tiles'); box.innerHTML = '';
    TILES.forEach(([id, fn]) => {
      const b = el('button', 'tile cc-card cc-pop', box); b.type = 'button';
      pic('tiles/' + id, el('div', 'art', b), 'whole'); el('b', '', b).textContent = W.LINES['a_' + id].replace('!', '');
      b.addEventListener('click', () => { S.unlock(); S.play('page'); fn(); });
    });
  }
  function sounds() {
    S.muted = !P.state.sound;
    document.querySelectorAll('[data-sound]').forEach(b => { b.querySelector('use').setAttribute('href', P.state.sound ? '#i-sound' : '#i-mute'); b.setAttribute('aria-label', P.state.sound ? 'Sound on' : 'Sound off'); });
  }
  document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => { P.state.sound = !P.state.sound; P.save(); S.unlock(); sounds(); if (!P.state.sound) Crab.hush(); else if (again && !$('play').hidden) again(); }));
  document.querySelectorAll('[data-band]').forEach(b => b.addEventListener('click', () => { P.band = b.dataset.band; S.unlock(); S.play('pop'); home(); }));
  ['pointerup', 'keydown'].forEach(t => document.addEventListener(t, () => S.unlock(), true)); // again after a phone call or a locked screen
  $('leave').addEventListener('click', home); $('endHome').addEventListener('click', home);
  $('endAgain').addEventListener('click', () => goAgain()); $('endNext').addEventListener('click', () => goNext());
  $('say').addEventListener('click', () => { if (again && !busy) again(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && again && !$('play').hidden && $('end').hidden) again(); }); // the voice stopped while the page was away
  sounds(); home(); Crab.hello();
  window.StoryShell = { home, make, read, order: id => order(tale(id)), next, shelf, pick };
})();
