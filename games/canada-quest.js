/* Canada Quest: a trip through the provinces, territories and land regions of Canada.
   Questions and facts: data/canada-quest.json. Map shapes: data/canada-map.json and
   assets/clay/canada/map/, both made from real boundary data by docs/canada-source/make-map.py. */
(function () {
'use strict';

const ART = '/assets/clay/canada/', MAP = ART + 'map/', SOUNDS = '/assets/clay/habitat/audio/';
const BADGES = {
  cq_first:   { em: '✈️', name: 'First Flight', desc: 'Get your first passport stamp' },
  cq_perfect: { em: '💎', name: 'Super Traveller', desc: 'Explore a place with no wrong answers' },
  cq_all:     { em: '🍁', name: 'Coast to Coast to Coast', desc: 'Get all 13 passport stamps' },
  cq_puzzle:  { em: '🧩', name: 'Map Maker', desc: 'Put the whole map of Canada together' },
  cq_regions: { em: '⛰️', name: 'Land Expert', desc: 'Find all seven land regions of Canada' },
  cq_where:   { em: '🧭', name: 'Clue Finder', desc: 'Get three stars in Where Am I?' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
const PUZZLES = [
  { id: 'west', name: 'The West', set: ['BC', 'AB', 'SK', 'MB'] },
  { id: 'north', name: 'The North', set: ['YT', 'NT', 'NU'] },
  { id: 'east', name: 'The East', set: ['ON', 'QC', 'NB', 'NS', 'PE', 'NL'] },
  { id: 'all', name: 'All of Canada', set: ['BC', 'AB', 'SK', 'MB', 'ON', 'QC', 'NB', 'NS', 'PE', 'NL', 'YT', 'NT', 'NU'] }
];
const SMALL = ['NB', 'NS', 'PE'];               // shown again, larger, in a corner of the map
const CLOSE_UP = [766, 629, 134, 103];
const COASTS = ['BC', 'NB', 'NS', 'PE', 'NL'], COLD = ['MB', 'YT', 'NT', 'NU'];
const SPEAKER = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5 1.3-7.1L1.8 9.2l7.1-.9z"/></svg>';

const app = document.getElementById('app');
const backBtn = document.getElementById('backBtn');
const gameName = document.getElementById('gameName');
const soundBtn = document.getElementById('soundBtn');
const dots = document.getElementById('dots');
const live = document.getElementById('live');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let D = null, M = null;    // the questions and the map
let screen = 0;            // goes up on every screen change, so late timers can tell they are stale
let onMap = true;

/* ---------- saving ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } }
};
const PROGRESS = 'crabcake_cq_progress_v1';     // { stamps: {ON: 3}, puzzle: {west: 3}, regions: 0, where: 0, at: 'ON' }
const progress = () => Object.assign({ stamps: {}, puzzle: {}, regions: 0, where: 0, at: 'ON' }, store.get(PROGRESS, {}));
function save(change) {
  const p = progress();
  change(p);
  store.set(PROGRESS, p);
  return p;
}
function award(id, fresh) {
  const all = store.get('crabcake_badges_v1', {});
  if (all[id]) return;
  all[id] = { earned: true, date: new Date().toLocaleDateString() };
  store.set('crabcake_badges_v1', all);
  fresh.push(id);
}
/* a finished visit or map game counts as one play */
function played(ids) {
  const fresh = [], plays = store.get('crabcake_plays_v1', {});
  plays.canadaquest = (plays.canadaquest || 0) + 1;
  plays._total = (plays._total || 0) + 1;
  store.set('crabcake_plays_v1', plays);
  ids.forEach(id => award(id, fresh));
  if (new Date().getHours() < 8) award('cg_earlybird', fresh);
  if (plays._total >= 10) award('cg_dedicated', fresh);
  if (Object.keys(store.get('crabcake_badges_v1', {})).length >= 10) award('cg_collector', fresh);
  if (fresh.length) setTimeout(() => toast(fresh), 1600);
}
function toast(ids) {
  const box = document.getElementById('toast');
  ids.forEach((id, i) => setTimeout(() => {
    box.innerHTML = '<i>' + BADGES[id].em + '</i><span>New badge!<b>' + BADGES[id].name + '</b>' + BADGES[id].desc + '</span>';
    box.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => box.classList.remove('show'), 3000);
  }, i * 3400));
}

/* ---------- sound ---------- */
let soundOn = store.get('crabcake_cq_sound_v1', true) !== false;
const clips = {};
let loop = null;
const clip = url => clips[url] || (clips[url] = new Audio(url));
function sfx(name) {
  if (!soundOn) return;
  const a = clip((['plane', 'stamp'].includes(name) ? ART + 'audio/' : SOUNDS) + name + '.mp3').cloneNode();
  a.volume = name === 'plane' ? 0.35 : 0.6;
  a.play().catch(() => {});
}
/* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
function playLoop(url, volume) {
  if (loop && loop.url === url) return;
  if (loop) loop.audio.pause();
  const audio = clip(url);
  audio.loop = true;
  audio.volume = volume;
  loop = { url, audio, volume };
  if (soundOn && !document.hidden) audio.play().catch(() => {});
}
const mapMusic = () => playLoop(ART + 'audio/music-soft.mp3', 1);
// browsers only allow sound after a tap
addEventListener('pointerup', () => { if (soundOn && loop && loop.audio.paused) loop.audio.play().catch(() => {}); });
document.addEventListener('voicetalk', e => { if (loop) loop.audio.volume = loop.volume * (e.detail ? 0.4 : 1); });
document.addEventListener('visibilitychange', () => {
  if (!loop) return;
  if (document.hidden) loop.audio.pause(); else if (soundOn) loop.audio.play().catch(() => {});
});
function showSound() {
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', soundOn);
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  store.set('crabcake_cq_sound_v1', soundOn);
  showSound();
  if (!soundOn) { Crab.hush(); if (loop) loop.audio.pause(); }
  else if (loop) loop.audio.play().catch(() => {});
});
Crab.setup({
  game: 'canada', voice: 'canada', v: 2, muted: () => !soundOn, seat: () => document.querySelector('.cq-say img'),
  lines: {
    hello: 'Goggles on! Let’s explore Canada!',
    silly: ['Do you like my pilot goggles?', 'Zoom! Look at me, I’m flying!', 'Are we there yet?']
  }
});

/* ---------- helpers ---------- */
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  if (tag === 'button') n.type = 'button';
  return n;
}
function button(label, cls, fn) {
  const b = el('button', 'cc-btn cc-pop ' + cls, label);
  b.addEventListener('click', fn);
  return b;
}
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function again(n, cls) {
  n.classList.remove(cls);
  void n.offsetWidth;
  n.classList.add(cls);
}
const place = id => D.places.find(p => p.id === id);
const piece = id => MAP + id.toLowerCase() + '.webp';
const starsFor = mistakes => mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
const starRow = (n, big) => '<span class="cq-stars' + (big ? ' big' : '') + '" role="img" aria-label="' + n + ' of 3 stars">' +
  [0, 1, 2].map(i => '<i class="' + (i < n ? 'on' : '') + '" style="--d:' + (0.3 + i * 0.3) + 's"></i>').join('') + '</span>';

/* The child's own avatar is the traveller. The game plays the same without it. */
let kid = null;
function showKid(box) {
  if (kid) kid.destroy();
  kid = null;
  if (!box || typeof CrabcakeAvatar === 'undefined') { if (box) box.remove(); return; }
  kid = CrabcakeAvatar.mount(box, { pet: false });
}
const act = (move, seconds) => { if (kid) kid.play(move, seconds); };

/* Every screen has two halves: a picture or map, and a panel where the Captain talks */
function open(cls, back) {
  screen++;
  Crab.hush();
  dots.hidden = true;
  onMap = back === 'Home';
  gameName.hidden = !onMap;
  backBtn.textContent = back;
  const view = el('section', 'cq-view'), panel = el('section', 'cq-panel');
  const both = el('div', 'cq-play ' + cls);
  both.append(view, panel);
  app.replaceChildren(both);
  scrollTo(0, 0);
  return { view, panel, me: screen };
}
function setDots(at, total) {
  dots.hidden = false;
  dots.innerHTML = Array.from({ length: total }, (_, i) => '<i class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"></i>').join('');
  dots.setAttribute('aria-label', 'Part ' + Math.min(at + 1, total) + ' of ' + total);
}

/* The Captain asks. Choices are read out one by one and light up as he reads them. */
function ask(panel, text, opts = {}) {
  const say = el('div', 'cq-say', '<img src="' + Crab.art('still') + '" alt="">');
  const h = el('h2', text.length > 70 ? 'is-long' : '', text);
  h.tabIndex = -1;
  const read = el('button', 'cc-btn is-second is-round', SPEAKER);
  read.setAttribute('aria-label', 'Read it to me');
  const body = el('div', 'cq-body'), note = el('div', 'cq-note');
  say.append(h, read);
  panel.replaceChildren(say, body, note);
  panel.scrollTop = 0;
  h.focus({ preventScroll: true });
  const me = screen;
  let asked = text, choices = [], round = 0;
  async function speak(first) {
    const mine = ++round;
    if (!await Crab.say(first || asked) || !soundOn) return;
    for (const c of choices) {
      if (mine !== round || me !== screen || !c.node.isConnected || c.node.disabled) continue;
      c.node.classList.add('is-read');
      const ok = await Crab.say(c.text);
      c.node.classList.remove('is-read');
      if (!ok) return;
    }
  }
  read.addEventListener('click', () => speak());
  // on a small screen the note may be below the fold
  const show = () => requestAnimationFrame(() => note.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
  const t = {
    body,
    speak,
    show,
    /* list: [{ node, text }] */
    choices(list) { choices = list; },
    tell(kind, word, msg) {
      round++;
      note.className = 'cq-note ' + kind;
      note.innerHTML = '<b>' + word + '</b>';
      note.append(el('span', '', msg));
      live.textContent = word + ' ' + msg;
      if (kind === 'oops' && !body.querySelector('.cq-tray')) show();
    },
    /* a right answer: a cheer, then Finley tells more */
    good(fact) {
      choices = [];
      asked = { fact };
      t.tell('good', 'Yes!', fact);
      sfx('right');
      act('cheer', 2.4);
      Crab.right();
      Crab.say({ fact });
    },
    oops(msg, more) {
      t.tell('oops', 'Oops!', msg);
      sfx('wrong');
      act('oops', 2);
      Crab.wrong();
      if (more) Crab.say(more);
    },
    change(words) { h.textContent = asked = words; },
    clear() { note.className = 'cq-note'; note.textContent = ''; },
    next(label, fn) {
      const b = button(label, 'cq-next', () => { Crab.hush(); fn(); });
      body.append(b);
      show();
      return b;
    }
  };
  if (!opts.quiet) queueMicrotask(() => speak(opts.first));
  return t;
}

/* ---------- the map ---------- */
/* Shows part of the map (view: x, y, width, height in map units) with clay pieces on it.
   layers: { id: [x, y, w, h, picture] } */
function makeMap(view, layers) {
  const [vx, vy, vw, vh] = view;
  const box = el('div', 'cq-map'), sheet = el('div', 'cq-sheet');
  box.style.setProperty('--ratio', vw / vh);
  sheet.style.cssText = 'width:' + 100000 / vw + '%;height:' + M.height * 100 / vh + '%;left:' + -vx * 100 / vw + '%;top:' + -vy * 100 / vh + '%';
  sheet.innerHTML = '<img class="cq-board" src="' + MAP + 'board.webp" alt="">';
  const pieces = {};
  for (const [id, [x, y, w, h, src]] of Object.entries(layers)) {
    const img = el('img', 'cq-piece');
    img.src = src;
    img.alt = '';
    img.draggable = false;
    img.style.cssText = 'left:' + x / 10 + '%;top:' + y / M.height * 100 + '%;width:' + w / 10 + '%;height:' + h / M.height * 100 + '%';
    pieces[id] = img;
    sheet.append(img);
  }
  box.append(sheet);
  const map = {
    box, sheet, pieces,
    /* where a tap landed, in map units, and how many units one pixel is */
    point(e) {
      const r = sheet.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * 1000, y: (e.clientY - r.top) / r.height * M.height, px: 1000 / r.width };
    },
    /* put something on the map with its centre at x, y */
    pin(node, x, y) {
      node.style.left = x / 10 + '%';
      node.style.top = y / M.height * 100 + '%';
      sheet.append(node);
      return node;
    }
  };
  return map;
}
const placeLayers = ids => Object.fromEntries(ids.map(id => [id, [...M.places[id].at, piece(id)]]));
const ALL = [0, 0, 1000, 860];

/* The outlines as points, to find which place a tap was meant for */
const outlines = {};
function outline(id) {
  return outlines[id] || (outlines[id] = M.places[id].path.split('M').slice(1).map(ring =>
    ring.replace('Z', '').split('L').map(p => p.split(' ').map(Number))));
}
function inside(ring, x, y) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}
function placeAt({ x, y, px }, ids) {
  const direct = ids.find(id => outline(id).some(r => inside(r, x, y)));
  if (direct) return direct;
  let best = null, least = 24 * px;       // a near miss counts too
  ids.forEach(id => outline(id).forEach(r => r.forEach(([a, b]) => {
    const d = Math.hypot(a - x, b - y);
    if (d < least) { least = d; best = id; }
  })));
  return best;
}

/* The whole country with a close-up of the smallest provinces. pick(id) is called for each tap. */
function countryMap(pick) {
  const ids = Object.keys(M.places);
  const main = makeMap(ALL, placeLayers(ids));
  const close = makeMap(CLOSE_UP, placeLayers(SMALL.concat('QC')));
  close.box.classList.add('cq-close-up');
  main.box.append(close.box);
  const maps = [main, close];
  main.sheet.addEventListener('click', e => { const id = placeAt(main.point(e), ids); if (id) pick(id); });
  close.sheet.addEventListener('click', e => { const id = placeAt(close.point(e), SMALL.concat('QC')); if (id) pick(id); });

  // for the keyboard and screen readers
  const keys = el('div', 'cq-keys');
  D.places.forEach(p => {
    const b = el('button', '', p.name);
    b.addEventListener('click', () => pick(p.id));
    keys.append(b);
  });
  main.box.prepend(keys);

  D.places.forEach(p => {
    if (SMALL.includes(p.id)) {
      const at = M.places[p.id].at, spot = { NB: [.5, .5], NS: [.5, .74], PE: [.55, .2] }[p.id];
      close.pin(el('span', 'cq-name', { PE: 'P.E.I.', NB: 'New<br>Brunswick', NS: 'Nova<br>Scotia' }[p.id]), at[0] + at[2] * spot[0], at[1] + at[3] * spot[1]);
    } else {
      const [x, y] = { NL: [762, 512], NU: [370, 372], ON: [505, 640], QC: [690, 590], NT: [243, 350], BC: [140, 540] }[p.id] || M.places[p.id].mid;
      main.pin(el('span', 'cq-name', { NL: 'Newfoundland<br>and Labrador', BC: 'British<br>Columbia', NT: 'Northwest<br>Territories' }[p.id] || p.name), x, y);
    }
  });

  let chosen = null;
  return {
    box: main.box, main,
    each(id, fn) { maps.forEach(m => { if (m.pieces[id]) fn(m.pieces[id]); }); },
    choose(id) {
      if (chosen) this.each(chosen, n => n.classList.remove('is-up'));
      chosen = id;
      if (id) this.each(id, n => { n.classList.add('is-up'); });
    },
    get chosen() { return chosen; }
  };
}

/* ---------- home: pick a place to fly to ---------- */
let greeted = false;
function showHome() {
  const { view, panel, me } = open('is-map', 'Home');
  const p = progress(), done = Object.keys(p.stamps).length;
  mapMusic();
  const map = countryMap(id => { if (!flying) choose(id); });
  let flying = false;
  D.places.forEach(x => map.each(x.id, n => n.classList.toggle('is-pale', !p.stamps[x.id])));
  D.places.forEach(x => {
    if (!p.stamps[x.id] || SMALL.includes(x.id)) return;
    const [a, b] = M.places[x.id].mid, off = { NL: [28, 42], ON: [-10, -48], QC: [0, -45], NU: [60, -20], BC: [10, -50] }[x.id] || [0, 48];
    const s = el('img', 'cq-sticker');
    s.src = ART + 'souvenir-' + x.souvenir.id + '.webp';
    s.alt = '';
    map.main.pin(s, a + off[0], b + off[1]);
  });
  view.append(map.box);

  const plane = el('div', 'cq-plane', '<div class="cq-pilot"></div><img src="' + ART + 'plane.webp" alt="">');
  const [px, py] = M.places[p.at].mid;
  map.main.pin(plane, px, py);
  if (typeof CrabcakeAvatar !== 'undefined') {
    CrabcakeAvatar.still({ view: 'head', height: 160 }).then(c => { if (me === screen) plane.querySelector('.cq-pilot').append(c); }).catch(() => {});
  }

  const line = !done ? D.talk.first : done === 13 ? D.talk.all : D.talk.pick;
  const t = ask(panel, line, { quiet: true });
  if (!greeted) { greeted = true; Crab.hello(); }
  t.speak();
  const card = el('div', 'cq-go');
  const top = el('div', 'cq-top', '<div class="cq-kid" aria-hidden="true"></div>');
  const stamps = el('button', 'cq-passport', '<b>My passport</b><span>' + done + ' of 13 stamps</span>');
  stamps.addEventListener('click', () => { sfx('pop'); showPassport(); });
  top.append(stamps);
  const games = el('div', 'cq-games');
  games.append(
    button('Map puzzle', 'is-second', () => { sfx('pop'); showPuzzles(); }),
    button('Where am I?', 'is-second', () => { sfx('pop'); whereAmI(); }),
    button('Land regions', 'is-second', () => { sfx('pop'); regions(); }));
  t.body.append(card, top, games);
  panel.querySelector('.cq-note').remove();
  showKid(top.querySelector('.cq-kid'));
  act('wave', 3);

  function choose(id) {
    sfx('pop');
    map.choose(id);
    const x = place(id);
    card.replaceChildren(el('strong', '', x.name));
    if (p.stamps[id]) card.insertAdjacentHTML('beforeend', starRow(p.stamps[id]));
    card.append(button('Fly here!', '', () => fly(id)));
    again(card, 'cc-squish');
    live.textContent = x.name;
    Crab.say(x.name + '!');
    requestAnimationFrame(() => card.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
  }
  async function fly(id) {
    if (flying) return;
    flying = true;
    Crab.hush();
    sfx('plane');
    view.scrollIntoView({ block: 'nearest' });
    const from = M.places[p.at].mid, to = M.places[id].mid;
    if (!calm.matches && p.at !== id) {
      const far = Math.hypot(to[0] - from[0], to[1] - from[1]), high = Math.min(110, 30 + far * .2), steps = [];
      plane.classList.toggle('to-left', to[0] < from[0]);
      for (let i = 0; i <= 20; i++) {
        const k = i / 20;
        steps.push({
          left: (from[0] + (to[0] - from[0]) * k) / 10 + '%',
          top: (from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * high) / M.height * 100 + '%',
          scale: 1 + Math.sin(k * Math.PI) * .5
        });
      }
      await plane.animate(steps, { duration: 1100 + far * 1.8, easing: 'ease-in-out', fill: 'forwards' }).finished;
    }
    if (me !== screen) return;
    save(s => { s.at = id; });
    visit(id);
  }
}

function showPassport() {
  const { view, panel } = open('is-book', 'Map');
  const p = progress(), done = Object.keys(p.stamps).length;
  const book = el('div', 'cq-book');
  D.places.forEach(x => {
    const n = p.stamps[x.id];
    book.append(el('div', 'cq-stamp' + (n ? '' : ' is-empty'),
      '<img src="' + (n ? ART + 'souvenir-' + x.souvenir.id + '.webp' : piece(x.id)) + '" alt=""><b>' + x.name + '</b>' + (n ? starRow(n) : '')));
  });
  view.append(book);
  const t = ask(panel, done === 13 ? D.talk.all : D.talk.passport);
  t.body.append(el('div', 'cq-kid', ''));
  t.next('Back to the map', showHome);
  showKid(t.body.querySelector('.cq-kid'));
  act(done === 13 ? 'dance' : 'idle');
}

/* ---------- visiting a place ---------- */
function visit(id) {
  const { view, panel, me } = open('is-visit', 'Map');
  const x = place(id), before = progress().stamps[id];
  let mistakes = 0;
  view.style.backgroundImage = 'url(' + ART + 'place-' + id.toLowerCase() + '.webp)';
  view.append(el('div', 'cq-sign', x.name), el('div', 'cq-kid', ''));
  showKid(view.querySelector('.cq-kid'));
  playLoop(SOUNDS + 'amb-' + (COLD.includes(id) ? 'arctic' : COASTS.includes(id) ? 'ocean' : 'forest') + '-soft.mp3', 0.9);
  const parts = [hello, capital, () => choice(x.symbol, true), () => choice(x.land), () => choice(x.known)];
  let at = -1;
  next();
  function next() {
    at++;
    setDots(at, parts.length);
    if (parts[at]) parts[at](); else stamp();
  }

  function hello() {
    act('wave', 3);
    const t = ask(panel, x.hello, { quiet: true });
    t.body.append(postcard(x));
    t.tell('fact', 'Finley says', x.story);
    Crab.say([x.hello, before ? D.talk.again : null, { fact: x.story }]);
    t.next('Let’s explore!', next);
  }

  function capital() {
    act('think');
    const m = M.places[id];
    const t = ask(panel, 'What is the capital city of ' + (x.the || x.name) + '?', { quiet: true });
    const map = el('div', 'cq-city-map', '<img src="' + MAP + id.toLowerCase() + '-big.webp" alt="">');
    map.style.setProperty('--ratio', m.big[0] / m.big[1]);
    const list = shuffle(m.cities.map(([name, left, top], i) => {
      const dot = el('i', 'cq-dot'), b = el('button', 'cq-city', STAR + '<span>' + name + '</span>');
      [dot, b].forEach(n => { n.style.left = left + '%'; n.style.top = top + '%'; });
      b.addEventListener('click', () => {
        if (map.classList.contains('is-done')) return;
        if (i) {
          mistakes++;
          b.disabled = true;
          again(b, 'cc-shake');
          t.oops('That’s ' + name + '. Try another star.');
          return;
        }
        map.classList.add('is-done');
        b.classList.add('is-right');
        t.good(x.capital);
        t.next('Next', next);
      });
      map.append(dot, b);
      return { node: b, text: name + '.' };
    }));
    t.body.append(map);
    spreadOut(map, list.map(c => c.node), panel);
    t.choices(list);
    t.speak();
  }

  function choice(q, pictures) {
    act('think');
    const t = ask(panel, q.q, { quiet: true });
    const row = el('div', 'cq-choices' + (pictures ? ' has-pictures' : ''));
    const list = shuffle(q.options.map((o, i) => ({ o, right: !i }))).map(({ o, right }) => {
      const words = pictures ? D.symbols[o] : o;
      const b = button((pictures ? '<img src="' + ART + 'symbol-' + o + '.webp" alt="">' : '') + '<span>' + words + '</span>', pictures ? 'is-plain' : 'is-second', () => {
        if (row.classList.contains('is-done')) return;
        if (!right) {
          mistakes++;
          b.disabled = true;
          again(b, 'cc-shake');
          t.oops('Try another one.');
          return;
        }
        row.classList.add('is-done');
        b.classList.add('is-right');
        again(b, 'cc-squish');
        t.good(q.why);
        t.next(at === parts.length - 1 ? 'Get my stamp!' : 'Next', next);
      });
      row.append(b);
      return { node: b, text: words + '.' };
    });
    t.body.append(row);
    t.choices(list);
    t.speak();
  }

  function stamp() {
    dots.hidden = true;
    const stars = starsFor(mistakes);
    const p = save(s => { s.stamps[id] = Math.max(stars, s.stamps[id] || 0); });
    const all = Object.keys(p.stamps).length === 13;
    played([...(mistakes ? [] : ['cq_perfect']), 'cq_first', ...(all ? ['cq_all'] : [])]);
    const gift = 'You got ' + x.souvenir.text + '!';
    const t = ask(panel, gift, { quiet: true });
    const page = el('div', 'cq-stamp is-new', '<img src="' + ART + 'souvenir-' + x.souvenir.id + '.webp" alt=""><b>' + x.name + '</b>' + starRow(stars, true));
    t.body.append(page);
    panel.querySelector('.cq-note').remove();
    sfx('stamp');
    setTimeout(() => { if (me === screen) sfx('win'); }, 500);
    act('dance');
    Crab.say([D.talk.stamp, gift]);
    t.body.append(button('Keep flying', 'cq-next', showHome));
  }
}
/* Put each city's name on the side of its dot where the names don't cover each other */
function spreadOut(map, names, panel) {
  const area = map.getBoundingClientRect(), edge = panel.getBoundingClientRect(), gap = 11;
  const spots = names.map(n => {
    const x = area.left + area.width * parseFloat(n.style.left) / 100, y = area.top + area.height * parseFloat(n.style.top) / 100;
    const w = n.offsetWidth, h = n.offsetHeight;
    return [['right', x + gap, y - h / 2], ['left', x - gap - w, y - h / 2], ['above', x - w / 2, y - gap - h], ['below', x - w / 2, y + gap]]
      .map(([side, l, t]) => ({ side, l, t, r: l + w, b: t + h, x, y }));
  });
  const overlap = (p, q) => Math.max(0, Math.min(p.r, q.r) - Math.max(p.l, q.l)) * Math.max(0, Math.min(p.b, q.b) - Math.max(p.t, q.t));
  let best = null;
  for (const a of spots[0]) for (const b of spots[1]) for (const c of spots[2]) {
    const all = [a, b, c];
    let cost = overlap(a, b) + overlap(a, c) + overlap(b, c);
    all.forEach((p, i) => {
      cost += (Math.max(0, edge.left + 6 - p.l) + Math.max(0, p.r - edge.right + 6)) * 200 + (p.side === 'right' ? 0 : p.side === 'left' ? 2 : 4);
      all.forEach((q, j) => { if (i !== j) cost += overlap(p, { l: q.x - 9, r: q.x + 9, t: q.y - 9, b: q.y + 9 }) * 3; });
    });
    if (!best || cost < best.cost) best = { cost, all };
  }
  names.forEach((n, i) => n.classList.add('at-' + best.all[i].side));
}
function postcard(x) {
  const m = M.places[x.id], c = el('div', 'cq-shape', '<img src="' + MAP + x.id.toLowerCase() + '-big.webp" alt="">');
  c.style.setProperty('--ratio', m.big[0] / m.big[1]);
  return c;
}

/* ---------- the end of a map game ---------- */
function finish(panel, words, stars, back) {
  dots.hidden = true;
  const t = ask(panel, words, { quiet: true });
  panel.querySelector('.cq-note').remove();
  t.body.append(el('div', 'cq-kid', ''), el('div', 'cq-big', starRow(stars, true)));
  const row = el('div', 'cq-games');
  row.append(button('Play again', '', back), button('Map', 'is-plain', showHome));
  t.body.append(row);
  showKid(t.body.querySelector('.cq-kid'));
  act('dance');
  sfx('win');
  Crab.say(words);
}

/* ---------- map puzzle ---------- */
function showPuzzles() {
  const { view, panel } = open('is-map', 'Map');
  mapMusic();
  const map = makeMap(ALL, placeLayers(Object.keys(M.places)));
  view.append(map.box);
  const t = ask(panel, D.talk.pickPuzzle), p = progress();
  const row = el('div', 'cq-choices');
  PUZZLES.forEach(z => row.append(button('<span>' + z.name + '</span>' + (p.puzzle[z.id] ? starRow(p.puzzle[z.id]) : '<small>' + z.set.length + ' pieces</small>'), 'is-second', () => { sfx('pop'); puzzle(z); })));
  t.body.append(row, el('div', 'cq-kid', ''));
  panel.querySelector('.cq-note').remove();
  showKid(t.body.querySelector('.cq-kid'));
}
function puzzle(z) {
  const { view, panel, me } = open('is-map is-puzzle', 'Map');
  const layers = placeLayers(z.set), boxes = Object.values(layers), pad = 22;
  let x0 = Math.min(...boxes.map(b => b[0])) - pad, y0 = Math.min(...boxes.map(b => b[1])) - pad;
  let x1 = Math.max(...boxes.map(b => b[0] + b[2])) + pad, y1 = Math.max(...boxes.map(b => b[1] + b[3])) + pad;
  const map = makeMap([x0, y0, x1 - x0, y1 - y0], layers);
  z.set.forEach(id => map.pieces[id].classList.add('is-hole'));
  view.append(map.box);
  const t = ask(panel, D.talk.puzzle);
  const tray = el('div', 'cq-tray');
  t.body.append(tray, el('div', 'cq-kid', ''));
  showKid(t.body.querySelector('.cq-kid'));
  let left = z.set.length, mistakes = 0, held = null;

  function drop(id, card, px, py) {
    if (!left) return;
    const r = map.pieces[id].getBoundingClientRect();
    const near = Math.max(30, Math.min(80, Math.max(r.width, r.height) * .32));
    const dx = Math.max(0, Math.abs(px - r.left - r.width / 2) - (r.width * .12)), dy = Math.max(0, Math.abs(py - r.top - r.height / 2) - (r.height * .12));
    if (Math.hypot(dx, dy) > near) {
      mistakes++;
      again(card, 'cc-shake');
      t.oops('That’s ' + place(id).name + '. Look for the same shape on the map.', place(id).name + '!');
      return;
    }
    left--;
    card.remove();
    hold(null);
    map.pieces[id].classList.remove('is-hole');
    again(map.pieces[id], 'is-placed');
    const [mx, my] = id === 'NL' ? [762, 512] : M.places[id].mid.map((n, i) => n + ({ NB: [-50, 10], NS: [42, 28], PE: [58, -16] }[id] || [0, 0])[i]);
    map.pin(el('span', 'cq-name is-shown', place(id).name), mx, my);
    sfx('right');
    act('cheer', 1.6);
    t.tell('good', 'Yes!', place(id).name);
    Crab.quick(place(id).name + '!');
    if (!left) setTimeout(() => {
      if (me !== screen) return;
      const stars = starsFor(mistakes);
      save(s => { s.puzzle[z.id] = Math.max(stars, s.puzzle[z.id] || 0); });
      played(z.id === 'all' ? ['cq_puzzle'] : []);
      finish(panel, D.talk.puzzleDone, stars, showPuzzles);
    }, 1700);
  }
  function hold(card) {
    if (held) held.classList.remove('is-held');
    held = card;
    if (card) card.classList.add('is-held');
  }
  // tap a piece, then tap its place
  map.box.addEventListener('click', e => { if (held) drop(held.dataset.id, held, e.clientX, e.clientY); });

  const biggest = Math.max(...boxes.map(b => Math.max(b[2], b[3])));
  shuffle(z.set).forEach(id => {
    const card = el('button', 'cq-chip', '<img src="' + piece(id) + '" alt="" draggable="false"><span>' + place(id).name + '</span>');
    card.dataset.id = id;
    const b = layers[id];
    card.firstChild.style.width = Math.max(34, 100 * Math.sqrt(Math.max(b[2], b[3]) / biggest)) + '%';
    drag(card, id);
    tray.append(card);
  });

  function drag(card, id) {
    let start = null, ghost = null, moved = false;
    card.addEventListener('pointerdown', e => {
      if (e.button) return;
      start = { x: e.clientX, y: e.clientY };
      moved = false;
      card.setPointerCapture(e.pointerId);
    });
    card.addEventListener('pointermove', e => {
      if (!start) return;
      if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) {
        moved = true;
        const r = map.pieces[id].getBoundingClientRect();      // the piece at its real size on the map
        ghost = el('img', 'cq-ghost');
        ghost.src = piece(id);
        ghost.style.width = r.width + 'px';
        document.body.append(ghost);
        card.classList.add('is-away');
        hold(null);
      }
      if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; }
    });
    const end = e => {
      if (!start) return;
      start = null;
      if (!ghost) return;
      ghost.remove();
      ghost = null;
      card.classList.remove('is-away');
      const v = view.getBoundingClientRect();
      if (e.type === 'pointerup' && e.clientY > v.top && e.clientY < v.bottom && e.clientX > v.left && e.clientX < v.right) drop(id, card, e.clientX, e.clientY);
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
    card.addEventListener('click', () => {
      if (moved) { moved = false; return; }
      sfx('pop');
      hold(held === card ? null : card);
      if (held) { Crab.say(place(id).name + '!'); live.textContent = 'Now tap the map where ' + place(id).name + ' goes.'; }
    });
    // with the keyboard: Enter on a held piece puts it in place
    card.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || held !== card) return;
      e.preventDefault();
      const r = map.pieces[id].getBoundingClientRect();
      drop(id, card, r.left + r.width / 2, r.top + r.height / 2);
    });
  }
}

/* ---------- where am I? ---------- */
function whereAmI() {
  const { view, panel } = open('is-map', 'Map');
  mapMusic();
  const rounds = shuffle(D.places).slice(0, 5);
  let at = 0, points = 0, t = null, clue = 0, over = false, go = null;
  const map = countryMap(id => {
    if (over) return;
    sfx('pop');
    map.choose(id);
    go.innerHTML = '';
    go.append(el('strong', '', place(id).name), button('This one!', '', () => guess(id)));
    Crab.say(place(id).name + '!');
    live.textContent = place(id).name;
  });
  view.append(map.box);
  turn();

  function turn() {
    const x = rounds[at];
    if (!x) {
      const stars = points >= 12 ? 3 : points >= 8 ? 2 : 1;
      map.choose(null);
      save(s => { s.where = Math.max(stars, s.where); });
      played(stars === 3 ? ['cq_where'] : []);
      return finish(panel, D.talk.whereDone, stars, whereAmI);
    }
    setDots(at, rounds.length);
    map.choose(null);
    clue = 0;
    over = false;
    t = ask(panel, x.clues[0], { first: [at ? D.talk.whereNext : D.talk.where, x.clues[0]] });
    const used = el('ol', 'cq-clues');
    go = el('div', 'cq-go', '<span>Tap the map!</span>');
    t.body.append(used, go, el('div', 'cq-kid', ''));
    showKid(t.body.querySelector('.cq-kid'));
    act('think');
  }
  function guess(id) {
    const x = rounds[at];
    if (id === x.id) return reveal(true);
    map.each(id, n => again(n, 'is-wrong'));
    clue++;
    if (clue > 2) return reveal(false);
    const used = t.body.querySelector('.cq-clues');
    used.append(el('li', '', x.clues[clue - 1]));
    t.change(x.clues[clue]);
    go.innerHTML = '<span>Tap the map!</span>';
    map.choose(null);
    t.oops(D.talk.more, [D.talk.more, x.clues[clue]]);
  }
  function reveal(right) {
    const x = rounds[at];
    over = true;
    map.choose(x.id);
    points += right ? 3 - clue : 0;
    go.innerHTML = '';
    go.append(el('strong', '', x.name));
    if (right) t.good(x.story);
    else {
      t.oops(D.talk.answer + ' ' + x.name + '!', [D.talk.answer, x.name + '!', { fact: x.story }]);
    }
    at++;
    t.body.querySelector('.cq-kid').before(button(rounds[at] ? 'Next' : 'Finish', 'cq-next', () => { Crab.hush(); turn(); }));
    t.show();
  }
}

/* ---------- land regions ---------- */
function regions() {
  const { view, panel, me } = open('is-map', 'Map');
  mapMusic();
  const map = makeMap(ALL, Object.fromEntries(D.regions.map(r => [r.id, [...M.regions[r.id].at, MAP + 'region-' + r.id + '.webp']])));
  view.append(map.box);
  const SPOTS = { cordillera: [130, 480], plains: [285, 560], shield: [470, 480], hudson: [560, 612], lowlands: [612, 795], appalachian: [862, 690], arctic: [500, 270] };
  const keys = el('div', 'cq-keys');
  D.regions.forEach(r => {
    const b = el('button', '', r.name);
    b.addEventListener('click', () => tap(r.id));
    keys.append(b);
    map.pin(el('span', 'cq-name is-hidden', r.name), ...SPOTS[r.id]).dataset.id = r.id;
  });
  map.box.prepend(keys);
  const order = [...D.regions.map(r => ({ r, find: true })), ...shuffle(D.regions).map(r => ({ r }))];
  const pale = () => D.regions.forEach(r => { map.pieces[r.id].classList.add('is-pale'); map.sheet.querySelector('.cq-name[data-id=' + r.id + ']').classList.add('is-hidden'); });
  let at = 0, mistakes = 0, t = null, over = false;
  pale();
  map.sheet.addEventListener('click', e => {
    const { x, y, px } = map.point(e), goal = order[at] && order[at].r.id;
    const near = (reach, want) => {           // the region under the finger, or the nearest one
      let best = null, least = reach;
      const c = Math.floor(x / 5), l = Math.floor(y / 5), n = Math.ceil(reach / 5);
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const g = (M.regionGrid[l + j] || '')[c + i], d = Math.hypot(i, j) * 5;
        if (g && g !== '.' && d <= least && (!want || M.regionOrder[g] === want)) { least = d; best = M.regionOrder[g]; }
      }
      return best;
    };
    const id = near(9 * px, goal) || near(16 * px);
    if (id) tap(id);
  });
  turn();

  function turn() {
    const now = order[at];
    if (!now) {
      const stars = starsFor(mistakes);
      save(s => { s.regions = Math.max(stars, s.regions); });
      played(['cq_regions']);
      return finish(panel, D.talk.regionsDone, stars, regions);
    }
    if (at === 7) pale();
    setDots(at % 7, 7);
    over = false;
    const words = now.find ? now.r.find : now.r.clue;
    t = ask(panel, words, { first: at === 0 ? [D.talk.regions, words] : at === 7 ? [D.talk.regions2, words] : words });
    t.body.append(el('img', 'cq-photo', null), el('div', 'cq-kid', ''));
    const photo = t.body.querySelector('.cq-photo');
    photo.src = ART + 'land-' + now.r.id + '.webp';
    photo.alt = '';
    showKid(t.body.querySelector('.cq-kid'));
    act('think');
  }
  function tap(id) {
    const now = order[at];
    if (over || !now || me !== screen) return;
    if (id !== now.r.id) {
      mistakes++;
      again(map.pieces[id], 'is-wrong');
      t.oops(D.talk.near, D.talk.near);
      return;
    }
    over = true;
    map.pieces[id].classList.remove('is-pale');
    again(map.pieces[id], 'is-placed');
    map.sheet.querySelector('.cq-name[data-id=' + id + ']').classList.remove('is-hidden');
    if (now.find) t.good(now.r.fact);
    else {
      t.tell('good', 'Yes!', now.r.name);
      sfx('right');
      act('cheer', 2);
      Crab.right();
      Crab.say(now.r.name + '!');
    }
    at++;
    t.body.querySelector('.cq-kid').before(button(order[at] ? 'Next' : 'Finish', 'cq-next', () => { Crab.hush(); turn(); }));
    t.show();
  }
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => { if (onMap) location.href = '/'; else { sfx('pop'); showHome(); } });
showSound();
const get = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
Promise.all([get('/data/canada-quest.json?v=1'), get('/data/canada-map.json?v=1')])
  .then(([questions, map]) => { D = questions; M = map; showHome(); })
  .catch(() => { document.getElementById('loading').textContent = 'The plane can’t take off. Check your internet, then reload the page.'; });
})();
