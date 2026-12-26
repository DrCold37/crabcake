// The avatar creator page. Drawing and saving live in /crabcake-avatar.js.
(async function () {
  'use strict';
  const A = CrabcakeAvatar, C = A.catalog, $ = function (id) { return document.getElementById(id); };
  const none = function (label) { return [['none', label]]; };
  // Locked items stay out in Quebec, offline, and when the answer is slow (functions/api/locks.js)
  const locks = await Promise.race([
    fetch('/api/locks').then(function (r) { return r.json(); }).then(function (r) { return r.show === true; }).catch(function () { return false; }),
    new Promise(function (done) { setTimeout(done, 2000, false); })
  ]);
  // This child can wear the free items, the opened packs, and whatever they were wearing already. The rest is shown last, locked.
  const opened = AvatarPacks.open(), before = A.load();
  const WORN = { hair: 'hairStyle', hats: 'hat', tops: 'topStyle', bottoms: 'bottomStyle', shoes: 'shoeStyle', costumes: 'costume', glasses: 'glasses', backs: 'back', held: 'held', pets: 'petId' };
  const mine = function (list) { return Object.keys(C[list]).filter(function (id) { return AvatarPacks.has(list, id, opened) || before[WORN[list]] === id; }); };
  const items = function (list, first) {
    const wear = mine(list), rest = Object.keys(C[list]).filter(function (id) { return locks && wear.indexOf(id) < 0; });
    return (first || []).concat(wear.map(function (id) { return [id, C[list][id].label]; }), rest.map(function (id) { return [id, C[list][id].label, AvatarPacks.pack(list, id)]; }));
  };
  const names = {
    skin: ['Light', 'Medium light', 'Medium', 'Medium tan', 'Tan', 'Dark', 'Deep', 'Golden brown'],
    skinOrder: [0, 1, 2, 3, 7, 4, 5, 6], // light to dark; the numbers are what gets saved, so they never change
    title: function (id) { return id.charAt(0).toUpperCase() + id.slice(1); }
  };
  const cloth = Object.keys(A.colours.cloth).map(function (id) { return [id, names.title(id), A.colours.cloth[id]]; });
  const legacyShoe = {}; Object.keys(A.colours.legacyShoes).forEach(function (hex) { if (!legacyShoe[A.colours.legacyShoes[hex]]) legacyShoe[A.colours.legacyShoes[hex]] = hex; });
  const bubbles = [['#87CEEB', 'Sky blue'], ['#C4A9E8', 'Lavender'], ['#A8E6CF', 'Mint'], ['#FFCBA4', 'Peach'], ['#FFE566', 'Sunshine'], ['#FFB3C6', 'Bubblegum'], ['#FF8C69', 'Coral'], ['#00C9B1', 'Teal'], ['#B8D4FF', 'Periwinkle'], ['#F0F4FF', 'White']]
    .map(function (b) { return [b[0], b[1], b[0]]; });

  // key: which saved choice it changes. view: how the little picture is framed. badge: what the change counts as.
  const SKIN = { title: 'Skin', key: 'skin', dots: names.skinOrder.map(function (i) { return [i, names.skin[i], A.colours.skinSeen[i]]; }) };
  const TABS = [
    { name: 'Boy or girl', groups: [
      { title: 'Boy or girl?', key: 'look', view: 'body', list: [['boy', 'Boy'], ['girl', 'Girl']], big: true },
      SKIN,
      { title: 'Ready-made looks', key: 'ready', view: 'body', looks: true, badge: 'outfit' }] },
    { name: 'Costumes', groups: [{ title: 'Costumes', key: 'costume', view: 'body', list: items('costumes', none('My clothes')), with: { back: 'none', held: 'none' }, badge: 'outfit' }] },
    { name: 'Hair', groups: [
      { title: 'Hair', key: 'hairStyle', view: 'head', list: items('hair', none('No hair')), with: { hat: 'none', back: 'none', held: 'none' } },
      { title: 'Hair colour', key: 'hairColour', dots: Object.keys(A.colours.hair).map(function (id) { return [id, id === 'darkbrown' ? 'Dark brown' : names.title(id), id === 'rainbow' ? 'linear-gradient(120deg,#ff8fa3,#ffe066,#86dba0,#74c0f5,#b794f6)' : A.colours.hair[id]]; }) }] },
    { name: 'Face', groups: [
      SKIN,
      { title: 'Eyes', key: 'eyes', view: 'face', list: [['round', 'Round'], ['sparkle', 'Sparkly'], ['happy', 'Happy'], ['sleepy', 'Sleepy'], ['wink', 'Wink']], with: { glasses: 'none' } },
      { title: 'Eyelashes', key: 'lashes', view: 'face', list: [[false, 'Short'], [true, 'Long']], with: { glasses: 'none', eyes: 'round' } },
      { title: 'Eye colour', key: 'eyeColour', dots: Object.keys(A.colours.eyes).map(function (id) { return [id, names.title(id), A.colours.eyes[id]]; }) },
      { title: 'Mouth', key: 'mouth', view: 'face', list: [['smile', 'Smile'], ['grin', 'Grin'], ['laugh', 'Laugh'], ['cheeky', 'Cheeky'], ['smirk', 'Smirk'], ['gap', 'Gap teeth'], ['braces', 'Braces']] },
      { title: 'Freckles', key: 'freckles', view: 'face', list: [[false, 'No freckles'], [true, 'Freckles']] },
      { title: 'Hearing aids', key: 'aids', view: 'head', list: [[false, 'None'], [true, 'Hearing aids']], with: { hat: 'none' } }] },
    { name: 'Clothes', groups: [
      { title: 'Tops', key: 'topStyle', view: 'top', list: items('tops'), off: true, badge: 'outfit' },
      { title: 'Top colour', key: 'top', dots: cloth, off: true, badge: 'outfit' },
      { title: 'Bottoms', key: 'bottomStyle', view: 'bottom', list: items('bottoms'), off: true, badge: 'outfit' },
      { title: 'Bottoms colour', key: 'bottom', dots: cloth, off: true, badge: 'outfit' },
      { title: 'Shoes', key: 'shoeStyle', view: 'bottom', list: items('shoes'), off: true, badge: 'outfit' },
      { title: 'Shoe colour', key: 'shoeColour', dots: cloth.map(function (c) { return [legacyShoe[c[0]] || c[0], c[1], c[2]]; }), off: true, badge: 'outfit' }] },
    { name: 'Hats', groups: [{ title: 'Hats', key: 'hat', view: 'head', list: items('hats', none('No hat')), with: { back: 'none', held: 'none' }, badge: 'outfit' }] },
    { name: 'Extras', groups: [
      { title: 'Glasses and masks', key: 'glasses', view: 'head', list: items('glasses', none('None')) },
      { title: 'On your back', key: 'back', view: 'back', list: items('backs', none('Nothing')) },
      { title: 'In your hand', key: 'held', view: 'hand', list: items('held', none('Nothing')) }] },
    { name: 'Pets', groups: [
      { title: 'Pets', key: 'petId', pets: true, list: items('pets', none('No pet')), badge: 'pet' },
      { title: 'My picture colour', key: 'avatarBg', dots: bubbles },
      { title: "Pet's picture colour", key: 'petBg', dots: bubbles }] }
  ].filter(function (t) { // nothing to choose from: leave it out
    t.groups = t.groups.filter(function (g) { return !g.list || g.list.length > 1; });
    return t.groups.length;
  });

  let state = A.load(), tab = 0, drawing = 0;
  const past = [], kid = A.mount($('kid'), { state: state, action: 'idle' });

  // ── Badges: same ids and counters as before ──
  const BADGES = {
    av_stylestar: ['🎨', 'Style Star', 'You changed your avatar for the first time!'], av_bestfriend: ['🐾', 'Best Friends', 'You chose a pet!'],
    av_fashion: ['👗', 'Fashion Designer', 'You picked a new outfit!'], av_makeover: ['✨', 'Makeover!', 'You changed your avatar 3 times!']
  };
  const queue = [];
  function read(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } }
  function toast() {
    if (!queue.length || document.querySelector('.cc-toast')) return;
    const b = BADGES[queue[0]], t = document.createElement('div');
    t.className = 'cc-toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<span class="cc-coin">' + b[0] + '</span><span><b>Badge unlocked: ' + b[1] + '</b>' + b[2] + '</span>';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); queue.shift(); toast(); }, 3500);
  }
  function award(id) {
    const all = read('crabcake_badges_v1'); if (all[id]) return;
    all[id] = { earned: true, date: new Date().toLocaleDateString() }; write('crabcake_badges_v1', all);
    queue.push(id); toast();
  }
  function count(kind) {
    const stats = read('crabcake_av_stats_v1'); stats.changes = (stats.changes || 0) + 1; write('crabcake_av_stats_v1', stats);
    award('av_stylestar');
    if (kind === 'pet' && state.petId !== 'none') award('av_bestfriend');
    if (kind === 'outfit') award('av_fashion');
    if (stats.changes >= 3) award('av_makeover');
  }

  // ── Changing things ──
  function apply(next, kind, move) {
    past.push(state); if (past.length > 40) past.shift();
    show(next, move); count(kind);
  }
  function show(next, move) {
    state = next; A.save(state); $('undo').disabled = !past.length;
    const ready = kid.setState(state).then(function () { if (move) kid.play(move, 1.8); });
    if (TABS[tab].groups.some(function (g) { return g.looks; }) && lookOf(state) !== listed) openTab(tab, false, ready); // the looks follow the boy or girl choice
    else refresh(ready);
  }
  // Costumes come with their own hat or mask, which leaves again with the costume.
  function wear(from, costume) {
    const next = Object.assign({}, from, { costume: costume }), was = C.costumes[from.costume] || {}, now = C.costumes[costume] || {};
    ['hat', 'glasses'].forEach(function (k) {
      if (was[k] && from[k] === was[k]) next[k] = 'none';
      if (now[k]) next[k] = now[k];
    });
    return next;
  }

  // Boy or girl changes the eyelashes, and the hair, bottoms and shoes when they are typical of the other one.
  // It only sets a start: everything in the other tabs stays open to everyone.
  const SWAP = {
    boy: { hairStyle: { g1: 'b1', g2: 'short', g3: 'b2', buns: 'b3', bob: 'short', long: 'b1', curls: 'curlytop', hijab: 'short' }, bottomStyle: { skirt: 'shorts', tutu: 'denim', longskirt: 'trousers' }, shoeStyle: { maryjanes: 'hightops' } },
    girl: { hairStyle: { b1: 'long', b2: 'g3', b3: 'g1', short: 'bob', buzz: 'buns', curlytop: 'curls' } }
  };
  const sides = {}; // what each side looked like, so tapping back and forth loses nothing
  function lookOf(s) { return s.look || (s.gender === 'boy' ? 'boy' : s.lashes ? 'girl' : ''); }
  function become(from, who) {
    const next = Object.assign({}, from, { look: who, gender: who, lashes: who === 'girl' }), back = sides[who];
    Object.keys(SWAP.boy).forEach(function (k) { const to = (SWAP[who][k] || {})[from[k]]; if (to) next[k] = back && !(SWAP[who][k] || {})[back[k]] ? back[k] : to; });
    return next;
  }
  // name, hair, top and its colour, bottoms and their colour, shoes and their colour, then anything extra
  const READY = {
    boy: [['Sunny', 'curlytop', 'star', 'yellow', 'denim', 'denim', 'hightops', 'red'], ['Sporty', 'short', 'raglan', 'red', 'joggers', 'navy', 'hightops', 'white', { hat: 'cap' }], ['Cosy', 'b3', 'hoodie', 'green', 'jeans', 'denim', 'hightops', 'black'],
      ['Beach', 'b1', 'stripe', 'blue', 'shorts', 'orange', 'plain', 'teal'], ['Smart', 'buzz', 'polo', 'white', 'trousers', 'navy', 'plain', 'brown', { glasses: 'round' }], ['Adventure', 'b2', 'tee', 'orange', 'shorts', 'olive', 'boots', 'brown']],
    girl: [['Sunny', 'long', 'star', 'yellow', 'skirt', 'denim', 'hightops', 'pink'], ['Sporty', 'g1', 'raglan', 'purple', 'joggers', 'navy', 'hightops', 'white'], ['Cosy', 'g2', 'hoodie', 'pink', 'jeans', 'denim', 'boots', 'brown'],
      ['Bright', 'buns', 'plain', 'teal', 'skirt', 'pink', 'plain', 'white'], ['Smart', 'bob', 'sweater', 'red', 'longskirt', 'navy', 'plain', 'black', { glasses: 'round' }], ['Adventure', 'curls', 'tee', 'green', 'shorts', 'olive', 'boots', 'brown']]
  };
  function readyList(s) {
    const who = lookOf(s), some = who ? READY[who].map(function (r, i) { return [who + i, r[0]]; }) : [];
    return who ? some : [0, 1, 2].reduce(function (all, i) { return all.concat([['boy' + i, READY.boy[i][0]], ['girl' + i, READY.girl[i][0]]]); }, []);
  }
  function dress(from, id) {
    const who = id.replace(/\d/, ''), r = READY[who][+id.slice(-1)];
    return Object.assign({}, from, { look: who, gender: who, lashes: who === 'girl', costume: 'none', hat: 'none', glasses: 'none', back: 'none', held: 'none',
      hairStyle: r[1], topStyle: r[2], top: r[3], bottomStyle: r[4], bottom: r[5], shoeStyle: r[6], shoeColour: legacyShoe[r[7]] || r[7] }, r[8]);
  }
  function same(a, b) { return Object.keys(b).every(function (k) { return a[k] === b[k]; }); }

  function change(from, group, value) {
    if (group.key === 'look') return become(from, value);
    if (group.key === 'ready') return dress(from, value);
    const next = group.key === 'costume' ? wear(from, value) : group.off ? wear(from, 'none') : Object.assign({}, from);
    next[group.key] = value; return next;
  }
  function choose(group, value) {
    if (isOn(group, value)) return;
    if (group.key === 'look') { const was = lookOf(state); if (was) sides[was] = state; }
    if (state[group.key] === value && !(group.off && state.costume !== 'none')) return;
    apply(change(state, group, value), group.badge, { look: 'wave', ready: 'cheer', costume: 'cheer', petId: 'wave', back: 'jump' }[group.key]);
  }
  function surprise() {
    const any = function (list) { return list[Math.floor(Math.random() * list.length)]; }, ids = mine;
    const maybe = function (list, odds) { return Math.random() < odds && ids(list).length ? any(ids(list)) : 'none'; };
    const who = lookOf(state), not = who ? SWAP[who] : {}; // what is typical of the other one is left to the child to pick
    const fits = function (list, key) { return any(ids(list).filter(function (id) { return !(not[key] || {})[id]; })); };
    const next = Object.assign({}, state, { // skin, boy or girl and eyelashes stay: they are who they are
      hairStyle: fits('hair', 'hairStyle'), hairColour: any(Object.keys(A.colours.hair)), costume: maybe('costumes', .45), hat: maybe('hats', .5),
      topStyle: any(ids('tops')), top: any(cloth)[0], bottomStyle: fits('bottoms', 'bottomStyle'), bottom: any(cloth)[0], shoeStyle: fits('shoes', 'shoeStyle'), shoeColour: any(cloth)[0],
      eyes: any(['round', 'round', 'sparkle', 'happy']), mouth: any(['smile', 'grin', 'laugh', 'cheeky']), glasses: maybe('glasses', .25), back: maybe('backs', .3), held: maybe('held', .3), petId: maybe('pets', .9)
    });
    apply(wear(next, next.costume), 'outfit', 'cheer');
  }

  // ── The choices ──
  // The colour circles are painted, not styled: dark mode tools on phones change page colours but leave pictures alone,
  // and a changed circle no longer matches the avatar.
  function paintDot(colour) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), n = c.width = c.height = 168, many = colour.match(/#\w+/g) || [];
    let fill = colour;
    if (many.length > 1) { fill = x.createLinearGradient(n * .25, 0, n * .75, n); many.forEach(function (m, i) { fill.addColorStop(i / (many.length - 1), m); }); }
    x.beginPath(); x.arc(n / 2, n / 2, n / 2, 0, 7); x.clip(); x.fillStyle = fill; x.fillRect(0, 0, n, n);
    const lit = function (from, to, white) { // the soft clay edge: light on top, shade below
      const g = x.createLinearGradient(0, from * n, 0, to * n), rgb = white ? '255,255,255,' : '64,38,79,';
      g.addColorStop(0, 'rgba(' + rgb + (white ? .4 : .2) + ')'); g.addColorStop(1, 'rgba(' + rgb + '0)'); x.fillStyle = g; x.fillRect(0, 0, n, n);
    };
    lit(0, .24, true); lit(1, .76, false);
    c.setAttribute('aria-hidden', 'true'); return c;
  }
  // A locked item never changes the avatar. It says which pack it is in, and a grown-up can go on from there.
  const LOCK = '<span class="av-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 10V8a6 6 0 0 1 12 0v2h1a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a1 1 0 0 1 1-1zm3 0h6V8a3 3 0 0 0-6 0z"/></svg></span>';
  function ask(label, pack, pic) {
    const art = pic.querySelector('canvas,img'), big = art && art.cloneNode(); // a copied canvas is empty until it is drawn again
    if (big && big.getContext) big.getContext('2d').drawImage(art, 0, 0);
    $('ask-pic').replaceChildren.apply($('ask-pic'), big ? [big] : []);
    $('ask-name').textContent = label + ' is in the ' + AvatarPacks.PACKS[pack].name + ' pack'; $('ask-pack').href = '/packs#' + pack; $('ask').showModal();
  }
  $('ask-close').addEventListener('click', function () { $('ask').close(); });
  $('ask').addEventListener('click', function (e) { if (e.target === $('ask')) $('ask').close(); }); // a tap outside
  $('packs').hidden = !locks || opened.length === Object.keys(AvatarPacks.PACKS).length;
  addEventListener('pageshow', function (e) { if (e.persisted && AvatarPacks.open().length !== opened.length) location.reload(); }); // back from opening a pack

  function button(cls, label, on, click) {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-pressed', on);
    b.addEventListener('click', click); if (label) b.setAttribute('aria-label', label); return b;
  }
  function isOn(group, value) {
    if (group.key === 'look') return lookOf(state) === value;
    if (group.key === 'ready') return same(state, dress(state, value)) && lookOf(state) === value.replace(/\d/, '');
    if (group.off && state.costume !== 'none') return false;
    return state[group.key] === value;
  }
  let shown = [], listed = '';
  function openTab(i, focus, ready) {
    const here = document.activeElement && $('panel').contains(document.activeElement) ? shown.findIndex(function (s) { return s.button === document.activeElement; }) : -1;
    tab = i; shown = []; listed = lookOf(state);
    Array.prototype.forEach.call($('tabs').children, function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; if (k === i) { t.scrollIntoView({ block: 'nearest', inline: 'center' }); if (focus) t.focus(); $('panel').setAttribute('aria-labelledby', t.id); } });
    const panel = $('panel'); panel.replaceChildren();
    TABS[i].groups.forEach(function (g) {
      const box = document.createElement('div'); box.className = 'av-group';
      const h = document.createElement('h2'); h.textContent = g.title; box.appendChild(h);
      const row = document.createElement('div'); row.className = g.dots ? 'av-dots' : g.big ? 'av-tiles is-big' : 'av-tiles'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', g.title);
      (g.dots || (g.looks ? readyList(state) : g.list)).forEach(function (o) {
        const pack = !g.dots && o[2], b = button(g.dots ? 'av-dot' : pack ? 'av-tile is-locked' : 'av-tile', g.dots ? o[1] : pack ? o[1] + ', in a pack' : '', isOn(g, o[0]), function () { if (pack) ask(o[1], pack, b.firstChild); else choose(g, o[0]); });
        if (g.dots) { b.appendChild(paintDot(o[2])); b.title = o[1]; }
        else { const pic = document.createElement('span'); pic.className = 'av-pic'; b.append(pic, o[1]); if (pack) { b.removeAttribute('aria-pressed'); pic.innerHTML = LOCK; } }
        row.appendChild(b); shown.push({ group: g, value: o[0], button: b, locked: !!pack });
      });
      box.appendChild(row); panel.appendChild(box);
    });
    if (ready && shown[here]) shown[here].button.focus({ preventScroll: true });
    refresh(ready);
  }
  // Each tile shows this child wearing that thing. The big kid always changes first. Then the tiles are
  // redrawn one per frame, so on a slow phone the next tap never has to wait for them.
  function breathe() { return new Promise(function (done) { requestAnimationFrame(function () { setTimeout(done, 0); }); }); }
  async function refresh(ready) {
    const mine = ++drawing;
    shown.forEach(function (s) { if (!s.locked) s.button.setAttribute('aria-pressed', isOn(s.group, s.value)); });
    await ready; await breathe();
    for (const s of shown) {
      if (mine !== drawing) return;
      const pic = s.button.querySelector('.av-pic'); if (!pic) continue;
      const g = s.group;
      if (g.pets) { if (!pic.querySelector('img') && s.value !== 'none') { const im = new Image(); im.alt = ''; im.src = A.petImage(s.value); pic.prepend(im); } continue; }
      const look = Object.assign(change(state, g, s.value), g.with || {});
      const key = JSON.stringify(look); if (s.key === key) continue;
      const c = await A.still({ state: look, view: g.view, height: 240 });
      if (mine !== drawing) return;
      c.setAttribute('aria-hidden', 'true'); const old = pic.querySelector('canvas'); if (old) old.replaceWith(c); else pic.prepend(c); s.key = key;
      await breathe();
    }
  }

  TABS.forEach(function (t, i) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'av-tab'; b.id = 'tab-' + i; b.textContent = t.name;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'panel');
    b.addEventListener('click', function () { openTab(i); }); $('tabs').appendChild(b);
  });
  $('tabs').addEventListener('keydown', function (e) {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); openTab((tab + d + TABS.length) % TABS.length, true); }
  });
  let move = 0;
  $('kid').addEventListener('click', function () { kid.play(['wave', 'jump', 'cheer', 'dance'][move++ % 4], 2); });
  $('dance').addEventListener('click', function () { kid.play('dance', 4.8); });
  $('surprise').addEventListener('click', surprise);
  $('undo').addEventListener('click', function () { if (past.length) show(past.pop()); });
  // Came here from a game's start screen: the button leads back to that game
  const from = new URLSearchParams(location.search).get('from') || '';
  if (/^\/games\/[a-z-]+(\.html)?$/.test(from)) { $('play').href = from; $('play').textContent = 'Back to the game'; }
  openTab(0);
  A.refreshHUD();
  kid.play('wave', 2.4);
})();
