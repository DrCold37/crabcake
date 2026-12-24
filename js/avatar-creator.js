// The avatar creator page. Drawing and saving live in /crabcake-avatar.js.
(function () {
  'use strict';
  const A = CrabcakeAvatar, C = A.catalog, $ = function (id) { return document.getElementById(id); };
  const none = function (label) { return [['none', label]]; };
  const items = function (list, first) { return (first || []).concat(Object.keys(C[list]).map(function (id) { return [id, C[list][id].label]; })); };
  const names = {
    skin: ['Light', 'Medium light', 'Medium', 'Medium tan', 'Tan', 'Dark', 'Deep', 'Golden brown'],
    title: function (id) { return id.charAt(0).toUpperCase() + id.slice(1); }
  };
  const cloth = Object.keys(A.colours.cloth).map(function (id) { return [id, names.title(id), A.colours.cloth[id]]; });
  const legacyShoe = {}; Object.keys(A.colours.legacyShoes).forEach(function (hex) { if (!legacyShoe[A.colours.legacyShoes[hex]]) legacyShoe[A.colours.legacyShoes[hex]] = hex; });
  const bubbles = [['#87CEEB', 'Sky blue'], ['#C4A9E8', 'Lavender'], ['#A8E6CF', 'Mint'], ['#FFCBA4', 'Peach'], ['#FFE566', 'Sunshine'], ['#FFB3C6', 'Bubblegum'], ['#FF8C69', 'Coral'], ['#00C9B1', 'Teal'], ['#B8D4FF', 'Periwinkle'], ['#F0F4FF', 'White']]
    .map(function (b) { return [b[0], b[1], b[0]]; });

  // key: which saved choice it changes. view: how the little picture is framed. badge: what the change counts as.
  const TABS = [
    { name: 'Costumes', groups: [{ title: 'Costumes', key: 'costume', view: 'body', list: items('costumes', none('My clothes')), with: { back: 'none', held: 'none' }, badge: 'outfit' }] },
    { name: 'Hair', groups: [
      { title: 'Hair', key: 'hairStyle', view: 'head', list: items('hair', none('No hair')), with: { hat: 'none', back: 'none', held: 'none' } },
      { title: 'Hair colour', key: 'hairColour', dots: Object.keys(A.colours.hair).map(function (id) { return [id, id === 'darkbrown' ? 'Dark brown' : names.title(id), id === 'rainbow' ? 'linear-gradient(120deg,#ff8fa3,#ffe066,#86dba0,#74c0f5,#b794f6)' : A.colours.hair[id]]; }) }] },
    { name: 'Face', groups: [
      { title: 'Skin', key: 'skin', dots: A.colours.skin.map(function (c, i) { return [i, names.skin[i], c]; }) },
      { title: 'Eyes', key: 'eyes', view: 'face', list: [['round', 'Round'], ['sparkle', 'Sparkly'], ['happy', 'Happy'], ['sleepy', 'Sleepy'], ['wink', 'Wink']], with: { glasses: 'none' } },
      { title: 'Eye colour', key: 'eyeColour', dots: Object.keys(A.colours.eyes).map(function (id) { return [id, names.title(id), A.colours.eyes[id]]; }) },
      { title: 'Mouth', key: 'mouth', view: 'face', list: [['smile', 'Smile'], ['grin', 'Grin'], ['laugh', 'Laugh'], ['cheeky', 'Cheeky'], ['smirk', 'Smirk'], ['gap', 'Gap teeth'], ['braces', 'Braces']] },
      { title: 'Freckles', key: 'freckles', view: 'face', list: [[false, 'No freckles'], [true, 'Freckles']] },
      { title: 'Hearing aids', key: 'aids', view: 'head', list: [[false, 'None'], [true, 'Hearing aids']], with: { hat: 'none' } },
      { title: 'Eyelashes', key: 'lashes', view: 'face', list: [[false, 'Short'], [true, 'Long']] }] },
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
  ];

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
    kid.setState(state).then(function () { if (move) kid.play(move, 1.8); });
    refresh();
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
  function change(from, group, value) {
    const next = group.key === 'costume' ? wear(from, value) : group.off ? wear(from, 'none') : Object.assign({}, from);
    next[group.key] = value; return next;
  }
  function choose(group, value) {
    if (state[group.key] === value && !(group.off && state.costume !== 'none')) return;
    apply(change(state, group, value), group.badge, { costume: 'cheer', petId: 'wave', back: 'jump' }[group.key]);
  }
  function surprise() {
    const any = function (list) { return list[Math.floor(Math.random() * list.length)]; }, ids = function (l) { return Object.keys(C[l]); };
    const maybe = function (list, odds) { return Math.random() < odds ? any(ids(list)) : 'none'; };
    const next = Object.assign({}, state, { // skin stays: it is who they are
      hairStyle: any(ids('hair')), hairColour: any(Object.keys(A.colours.hair)), costume: maybe('costumes', .45), hat: maybe('hats', .5),
      topStyle: any(ids('tops')), top: any(cloth)[0], bottomStyle: any(ids('bottoms')), bottom: any(cloth)[0], shoeStyle: any(ids('shoes')), shoeColour: any(cloth)[0],
      eyes: any(['round', 'round', 'sparkle', 'happy']), mouth: any(['smile', 'grin', 'laugh', 'cheeky']), glasses: maybe('glasses', .25), back: maybe('backs', .3), held: maybe('held', .3), petId: maybe('pets', .9)
    });
    apply(wear(next, next.costume), 'outfit', 'cheer');
  }

  // ── The choices ──
  function button(cls, label, on, click) {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-pressed', on);
    b.addEventListener('click', click); if (label) b.setAttribute('aria-label', label); return b;
  }
  function isOn(group, value) {
    if (group.off && state.costume !== 'none') return false;
    return state[group.key] === value;
  }
  let shown = [];
  function openTab(i, focus) {
    tab = i; shown = [];
    Array.prototype.forEach.call($('tabs').children, function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; if (k === i) { t.scrollIntoView({ block: 'nearest', inline: 'center' }); if (focus) t.focus(); $('panel').setAttribute('aria-labelledby', t.id); } });
    const panel = $('panel'); panel.replaceChildren();
    TABS[i].groups.forEach(function (g) {
      const box = document.createElement('div'); box.className = 'av-group';
      const h = document.createElement('h2'); h.textContent = g.title; box.appendChild(h);
      const row = document.createElement('div'); row.className = g.dots ? 'av-dots' : 'av-tiles'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', g.title);
      (g.dots || g.list).forEach(function (o) {
        const b = button(g.dots ? 'av-dot' : 'av-tile', g.dots ? o[1] : '', isOn(g, o[0]), function () { choose(g, o[0]); });
        if (g.dots) { b.style.setProperty('--dot', o[2]); b.title = o[1]; }
        else { const pic = document.createElement('span'); pic.className = 'av-pic'; b.append(pic, o[1]); }
        row.appendChild(b); shown.push({ group: g, value: o[0], button: b });
      });
      box.appendChild(row); panel.appendChild(box);
    });
    refresh();
  }
  // Each tile shows this child wearing that thing. Tiles are redrawn one at a time so taps stay quick.
  async function refresh() {
    const mine = ++drawing;
    shown.forEach(function (s) { s.button.setAttribute('aria-pressed', isOn(s.group, s.value)); });
    for (const s of shown) {
      const pic = s.button.querySelector('.av-pic'); if (!pic) continue;
      const g = s.group;
      if (g.pets) { if (!pic.firstChild && s.value !== 'none') { const im = new Image(); im.alt = ''; im.src = A.petImage(s.value); pic.appendChild(im); } continue; }
      const look = Object.assign(change(state, g, s.value), g.with || {});
      const key = JSON.stringify(look); if (s.key === key) continue;
      const c = await A.still({ state: look, view: g.view, height: 240 });
      if (mine !== drawing) return;
      c.setAttribute('aria-hidden', 'true'); pic.replaceChildren(c); s.key = key;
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
