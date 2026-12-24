/* Draws a page of a made story: a place, the child's own avatar, a friend, a visitor and whatever the page needs.
   ShellScene.show(box, story, page, { still })    page is 'cover' or an id from ShellWords.pages(). A story may be
   half finished: pieces that aren't chosen yet are left out. still: one quiet picture, for the bookshelf.
   Returns a function that clears it again. Everything is placed in per cent of a 4:3 picture. */
const ShellScene = (() => {
  const ART = '/assets/story-shell/', V = '?v=1';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, cls, parent, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) for (const k in css) k[0] === '-' ? e.style.setProperty(k, css[k]) : e.style[k] = css[k]; if (parent) parent.append(e); return e; };
  function pic(name, parent, cls = '') { const i = el('img', cls, parent); i.alt = ''; i.draggable = false; i.src = ART + name + '.webp' + V; return i; }
  /* What the visitor is thinking of, in a cloud above its head */
  const THINKS = { lost: 'house', teddy: 'teddy', hungry: 'sandwich', lonely: 'ball', sleepy: 'pillow' };
  const GEAR = { reef: { face: 'snorkel', feet: 'flippers' }, moon: { hat: 'helmet' }, ship: { hat: 'piratehat' }, mountain: { hat: 'beanie' }, castle: { hat: 'crown' } };
  const INTO = { flashlight: 'flashlight', puppets: 'flashlight' };
  const BIG = ['balloon', 'fireflies', 'blocks', 'kite', 'telescope'];

  function show(box, s, page, opts = {}) {
    box.innerHTML = '';
    const still = opts.still || calm.matches, sc = el('div', 'sc is-' + page + (still ? ' is-still' : ''), box), kids = [], timers = [];
    const later = (ms, fn) => still ? fn() : timers.push(setTimeout(fn, ms));
    const home = page === 'start' || (page === 'cover' && !s.place) || !s.place;
    const bg = el('img', 'sc-bg', sc); bg.alt = ''; bg.src = home ? '/assets/clay/bg-town.webp' : ART + 'places/' + s.place + '.webp' + V;
    if (home) bg.classList.add('is-home');
    const deep = !home && s.place === 'reef';
    if (page === 'start' && s.time) weather(sc, s.time, still);
    if (page === 'problem' && s.problem === 'dark') el('div', 'sc-dark', sc);
    if (deep) drift(sc, 'bubble', 9, still);

    const put = (node, x, h, extra = '') => { const w = el('div', 'sc-one ' + extra, sc, { left: x + '%', height: h + '%' }); w.append(node); return w; };
    const inner = cls => el('div', 'sc-in ' + (cls || ''));
    function me(x, h, act, cls) {
      if (opts.still) return;
      const w = put(inner('sc-kid'), x, h, cls), k = CrabcakeAvatar.mount(w.firstChild, { pet: false, gear: home ? undefined : GEAR[s.place], label: 'You' });
      k.play(deep && act === 'walk' ? 'swim' : act); kids.push(k); return k;
    }
    function friend(x, h, move, cls) { if (!s.friend) return; const i = inner(); pic('friends/' + s.friend + (move && !still ? '-move' : ''), i); return put(i, x, h, cls); }
    function visitor(x, h, mood, cls) { if (!s.visitor) return; const i = inner(); pic('visitors/' + s.visitor + (mood === 'sad' ? '-sad' : mood === 'move' && !still ? '-move' : ''), i); return put(i, x, h, cls); }
    function thing(name, x, h, cls = '', up = 0) { const i = inner(); pic('things/' + name, i); const w = put(i, x, h, cls); if (up) w.style.bottom = up + '%'; return w; }

    const pages = {
      cover() { me(24, 56, 'wave'); friend(s.visitor ? 50 : 62, 40, true); visitor(77, 48, 'move'); },
      start() { me(34, 58, 'idle'); friend(64, 42, true, 'from-right'); },
      place() { const k = me(36, 56, 'walk', 'from-left'); friend(62, 40, true, 'from-left is-late'); if (k) later(1700, () => k.play('cheer', 2)); },
      meet() { const k = me(20, 54, 'think'); friend(43, 38); visitor(76, 50, 'happy', 'peek'); if (k) later(1800, () => k.play('wave', 2)); },
      problem() {
        me(19, 52, 'think'); friend(40, 36);
        const v = visitor(72, 48, 'sad', s.problem === 'hiccups' ? 'is-hic' : s.problem === 'dark' ? 'is-shy' : '');
        if (s.problem === 'wagon') thing('wagon', 90, 21, 'is-front');
        if (s.problem === 'hiccups' && v) [0, 1, 2].forEach(i => { el('b', 'sc-hic', sc, { left: 60 + i * 13 + '%', top: 20 - (i % 2) * 9 + '%', '--d': i * .5 + 's' }).textContent = 'Hic!'; });
        if (s.problem === 'sleepy') [0, 1, 2].forEach(i => { el('b', 'sc-z', sc, { left: 82 + i * 4 + '%', top: 40 - i * 10 + '%', '--d': i * .4 + 's' }).textContent = 'Z'; });
        else if (THINKS[s.problem]) { const c = el('div', 'sc-cloud', sc); pic('things/' + THINKS[s.problem], c); }
      },
      try() { me(17, 50, 'think'); visitor(82, 44, 'sad'); friend(48, 52, true, 'is-trying is-front'); },
      fix() {
        const k = me(19, 54, 'cheer'); friend(40, 36, true); visitor(82, 46, 'move');
        if (!s.fix) return;
        const big = BIG.includes(s.fix), n = INTO[s.fix] || s.fix;
        thing(n, 60, big ? 62 : 34, 'is-front is-found', big ? 14 : 3);
        if (['flashlight', 'magnifier', 'poster'].includes(s.fix)) thing('teddy', 68, 22, 'is-front', 2);
        if (s.problem === 'wagon') thing('wagon', 90, 21, 'is-front');
        sparkle(sc, 60, 40, still);
        if (k && s.problem === 'sleepy') k.play('nod');
      },
      end() {
        const e = s.ending;
        if (e === 'hug') { me(39, 56, 'cheer'); friend(53, 40, true, 'is-front'); visitor(66, 48, 'move'); rise(sc, still); return; }
        me(24, 56, e === 'parade' ? 'walk' : e === 'treasure' ? 'cheer' : 'dance'); friend(48, 40, true, e === 'dance' ? 'is-dancing' : ''); visitor(75, 50, 'move', e === 'dance' ? 'is-dancing' : '');
        if (e === 'picnic') thing('picnic', 50, 25, 'is-front', 1);
        if (e === 'treasure') thing('treasure', 55, 30, 'is-front is-found', 1);
        if (e === 'parade') { thing('drum', 37, 20, 'is-front'); thing('flags', 50, 26, 'is-top', 72); }
        if (e === 'dance') { thing('disco', 50, 25, 'is-top', 73); el('div', 'sc-lights', sc); }
        if (e === 'fireworks') { el('div', 'sc-dark is-sky', sc); [[25, 20, 'red'], [52, 13, 'yellow'], [78, 22, 'blue'], [38, 34, 'pink'], [66, 36, 'green']].forEach(([x, y, c], i) => boom(sc, x, y, c, i, still)); }
        else rain(sc, still);
      }
    };
    pages[page]();
    return () => { timers.forEach(clearTimeout); kids.forEach(k => k.destroy()); box.innerHTML = ''; };
  }

  const R = (n, i) => (Math.sin(i * 91.7 + n * 13.1) * .5 + .5); // the same scatter every time
  function drift(sc, kind, n, still) { for (let i = 0; i < n; i++) el('i', 'sc-' + kind, sc, { left: R(1, i) * 100 + '%', top: still ? R(3, i) * 90 + '%' : '', '--s': .6 + R(2, i) * .8, '--d': -R(4, i) * 9 + 's' }); }
  function weather(sc, time, still) {
    if (time === 'snow') { el('div', 'sc-tint is-snow', sc); drift(sc, 'flake', 26, still); }
    if (time === 'rain') { el('div', 'sc-tint is-rain', sc); drift(sc, 'drop', 30, still); }
    if (time === 'night') { el('div', 'sc-dark is-sky', sc); drift(sc, 'twinkle', 16, true); el('div', 'sc-moon', sc); }
    if (time === 'sun') el('div', 'sc-sun', sc);
  }
  const clay = (shape, w, color, parent, css) => { const d = el('i', 'sc-bit', parent, css); d.append(ClayShapes.piece({ shape, w, color })); return d; };
  function sparkle(sc, x, y, still) { if (still) return; ['yellow', 'pink', 'blue', 'yellow', 'mint', 'orange'].forEach((c, i) => clay('star', 22, c, sc, { left: x + '%', bottom: y - 14 + '%', '--x': Math.cos(i * 1.05) * 18 + 'cqw', '--y': -6 - Math.abs(Math.sin(i * 1.05)) * 16 + 'cqw', '--d': i * .08 + 's' }).classList.add('is-spark')); }
  function rise(sc, still) { for (let i = 0; i < 8; i++) clay('heart', 26, ['red', 'pink'][i % 2], sc, { left: 22 + i * 8 + '%', bottom: still ? 60 + R(5, i) * 25 + '%' : '40%', '--d': i * .35 + 's' }).classList.add('is-heart'); }
  function rain(sc, still) { if (still) return; const C = ['red', 'yellow', 'blue', 'green', 'purple', 'orange', 'pink', 'mint']; for (let i = 0; i < 18; i++) clay(['circle', 'star', 'heart'][i % 3], 14, C[i % 8], sc, { left: R(6, i) * 100 + '%', '--d': R(7, i) * 2.4 + 's' }).classList.add('is-confetti'); }
  function boom(sc, x, y, color, n, still) { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; clay('circle', 14, color, sc, { left: x + '%', top: y + '%', '--x': Math.cos(a) * 9 + 'cqw', '--y': Math.sin(a) * 9 + 'cqw', '--d': n * .45 + 's' }).classList.add(still ? 'is-lit' : 'is-boom'); } }
  return { show, pic, el, ART };
})();
