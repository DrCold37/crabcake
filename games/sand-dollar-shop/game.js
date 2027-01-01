/* Sand Dollar Shop: run a beach shop for a week. Count Canadian money, give change and read the clock.
   The jobs of each day come from tasks.js. How it works: docs/sand-dollar-shop.md */
(function () {
'use strict';
const T = ShopTasks, { TEXT, MONEY, price, amount, digital } = T;
const ART = '/assets/clay/shop/', V = '?v=1';
const GRADES = [
  { id: 'grade_1', label: 'Grade 1', band: 'band_2' },
  { id: 'grade_2', label: 'Grade 2', band: 'band_2' },
  { id: 'grade_3', label: 'Grade 3', band: 'band_3' }
];
const PEOPLE = ['girl', 'grandpa', 'boy', 'woman', 'man', 'grandma', 'redhead', 'teen'];
/* id, name, price in shells, then its place on the beach: left %, bottom %, height % */
const DECOR = [
  ['castle', 'Sandcastle', 10, 27, 11, 19], ['flowers', 'Flowers', 10, 58.5, 17, 15], ['chair', 'Beach chair', 15, 83, 13, 19],
  ['umbrella', 'Umbrella', 15, 90, 18, 40], ['flamingo', 'Flamingo', 20, 72, 10, 25], ['surfboard', 'Surfboard', 20, 30.5, 26, 36],
  ['palm', 'Palm tree', 25, 14, 24, 52], ['parrot', 'Parrot', 25, 72, 28, 27], ['wheel', 'Ship’s wheel', 30, 41, 9, 19],
  ['boat', 'Rowing boat', 30, 11, 10, 18], ['chest', 'Treasure chest', 35, 57, 6, 15], ['lighthouse', 'Lighthouse', 40, 82, 32, 40]
];
const BADGES = {
  sd_first:   { em: '🐚', name: 'Shop Is Open', desc: 'Finish your first day at the Sand Dollar Shop' },
  sd_perfect: { em: '💎', name: 'Super Shopkeeper', desc: 'Finish a shop day with no mistakes' },
  sd_change:  { em: '🪙', name: 'Change Champion', desc: 'Give the right change 10 times' },
  sd_clock:   { em: '🕰️', name: 'Clock Captain', desc: 'Get 15 clocks right' },
  sd_decor:   { em: '🌴', name: 'Beach Decorator', desc: 'Put 6 decorations around your shop' },
  sd_band_2:  { em: '🥈', name: 'Ages 6–8 Shopkeeper', desc: 'Finish every shop day in Grade 1 and Grade 2' },
  sd_band_3:  { em: '🥇', name: 'Ages 8–9 Shopkeeper', desc: 'Finish every shop day in Grade 3' },
  cg_fan: { em: '⭐', name: 'Crabcake Fan', desc: 'Play 5 different games' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_returning: { em: '🔄', name: 'Comeback Kid', desc: 'Play on 3 different days' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
const SPEAKER = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
/* What the game itself says; the rest is in tasks.js */
const SAY = {
  welcome: 'Welcome to the Sand Dollar Shop! You are the shopkeeper.', choose: 'Pick a day to open the shop.',
  yes: 'Yes!', nope: 'Not quite.', done: 'The shop is closed. Great work today!', week: 'You ran the shop for the whole week!',
  shells: 'You earned some shells. Use them to decorate your shop!', bought: 'Ooh, that looks lovely!', poor: 'You need more shells for that one.'
};
const CAPTAIN = {
  hello: 'Sunscreen on! Let’s open the shop!',
  silly: ['Do you like my shopkeeper hat?', 'I pay with my claws. Snip snap, sold!', 'Somebody ate the popsicles. It was not me!']
};
/* The Captain is in js/crab.js. The game still works without him. */
const silent = () => Promise.resolve(true);
const Crab = window.Crab || { art: () => '/assets/clay/crab.webp', setup() {}, say: silent, line: (n, own) => own || '', right: silent, visit: silent, hush() {}, hello: silent };

const app = document.getElementById('app'), backBtn = document.getElementById('backBtn'), soundBtn = document.getElementById('soundBtn');
const dots = document.getElementById('stepDots'), live = document.getElementById('live');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);
let grade = 'grade_1', run = null, screen = 0; // screen goes up on every change, so late timers can tell they are stale

/* ---------- saving ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: play on without saving */ } }
};
const PROGRESS = 'crabcake_sd_progress_v1';
const state = Object.assign({ stars: {}, shells: 0, decor: [], change: 0, clocks: 0, fact: 0 }, store.get(PROGRESS, {}));
const save = () => store.set(PROGRESS, state);
const starsOf = (g, n) => (state.stars[g] || [])[n] || 0;

function award(id, list) {
  const all = store.get('crabcake_badges_v1', {});
  if (all[id]) return;
  all[id] = { earned: true, date: new Date().toLocaleDateString() };
  store.set('crabcake_badges_v1', all);
  list.push(id);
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
let soundOn = store.get('crabcake_sd_sound_v1', true) !== false;
const SOUNDS = { coin: ART + 'audio/coin.mp3', till: ART + 'audio/till.mp3', music: ART + 'audio/music-soft.mp3' };
const clips = {};
const clip = n => clips[n] || (clips[n] = new Audio(SOUNDS[n] || '/assets/clay/habitat/audio/' + n + '.mp3'));
function sfx(n) {
  if (!soundOn) return;
  const a = clip(n).cloneNode();
  a.volume = .55;
  a.play().catch(() => {});
}
/* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
const LOUD = 1;
function music() {
  const m = clip('music');
  m.loop = true; m.volume = LOUD;
  if (soundOn && !document.hidden) m.play().catch(() => {}); else m.pause();
}
document.addEventListener('voicetalk', e => { clip('music').volume = e.detail ? LOUD * .4 : LOUD; });
document.addEventListener('visibilitychange', music);
addEventListener('pointerup', () => { if (clip('music').paused) music(); });
function showSound() {
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', soundOn);
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  store.set('crabcake_sd_sound_v1', soundOn);
  showSound(); music();
  if (!soundOn) Crab.hush();
});
Crab.setup({ game: 'shop', muted: () => !soundOn, seat: () => document.querySelector('.sd-say img'), lines: CAPTAIN, voice: 'shop' });

/* ---------- helpers ---------- */
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  if (tag === 'button') n.type = 'button';
  return n;
}
function replay(n, cls) { n.classList.remove(cls); void n.getBoundingClientRect(); n.classList.add(cls); }
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 250) : ms));
const shown = say => say.map(s => s.show ? '<b class="sd-time">' + s.show + '</b>' : s).join(' ');
const spoken = say => say.map(s => s.say || s);
const starRow = (n, cls) => [0, 1, 2].map(i => '<i class="sd-star ' + (cls || '') + (i < n ? ' on' : '') + '" style="--d:' + (.25 + i * .3) + 's"></i>').join('');
const shellPic = '<img class="sd-shell" src="' + ART + 'item-seashell.webp' + V + '" alt="shells">';
/* a coin or bill. Coins keep their real sizes next to each other. */
function moneyPic(v) {
  const m = MONEY[v], i = el('img', m.bill ? 'sd-bill' : 'sd-coin');
  i.src = ART + 'money-' + v + '.webp' + V;
  i.alt = m.name + ', ' + price(v);
  i.draggable = false;
  if (!m.bill) i.style.setProperty('--mm', m.mm);
  return i;
}

/* The child's own avatar is the shopkeeper */
let kid = null;
function showKid(box, move, seconds) {
  if (kid) { kid.destroy(); kid = null; }
  if (typeof CrabcakeAvatar === 'undefined' || !CrabcakeAvatar.mount) return;
  kid = CrabcakeAvatar.mount(box, { pet: false });
  if (move) kid.play(move, seconds);
}
const act = (move, seconds, next) => { if (kid) kid.play(move, seconds, next); };

/* ---------- the clock: hands are worked out from the time, so it can't be wrong ---------- */
function clock(time, opts) {
  const o = opts || {}, NS = 'http://www.w3.org/2000/svg';
  let mins = (time[0] % 12) * 60 + time[1];
  const box = el('div', 'sd-clock' + (o.set ? ' is-live' : ''));
  const at = (deg, r) => [100 + r * Math.sin(deg * Math.PI / 180), 100 - r * Math.cos(deg * Math.PI / 180)];
  let s = '<circle cx="100" cy="103" r="96" fill="#c9554b"/><circle cx="100" cy="100" r="96" fill="#ff7f73"/><circle cx="100" cy="100" r="82" fill="#fffdf8"/>';
  for (let i = 0; i < 60; i++) {
    const [x1, y1] = at(i * 6, i % 5 ? 78 : 75), [x2, y2] = at(i * 6, 80);
    s += '<path d="M' + x1.toFixed(2) + ' ' + y1.toFixed(2) + 'L' + x2.toFixed(2) + ' ' + y2.toFixed(2) + '" stroke="#40264f" stroke-width="' + (i % 5 ? 1 : 2.6) + '" stroke-linecap="round"/>';
  }
  for (let n = 1; n <= 12; n++) { const [x, y] = at(n * 30, 62); s += '<text x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '">' + n + '</text>'; }
  s += '<g class="hand-h"><path d="M100 108V62" stroke="#2f6fb3" stroke-width="10"/></g><g class="hand-m"><path d="M100 112V30" stroke="#d9483b" stroke-width="6"/></g><circle cx="100" cy="100" r="7" fill="#40264f"/>';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 206');
  svg.setAttribute('role', 'img');
  svg.innerHTML = s;
  box.append(svg);
  const hh = svg.querySelector('.hand-h'), mh = svg.querySelector('.hand-m');
  const api = {
    box,
    get time() { const m = ((mins % 720) + 720) % 720; return [Math.floor(m / 60) || 12, m % 60]; },
    move(by) { mins += by; draw(); if (o.change) o.change(); }
  };
  function draw() { // mins may pass 720 or go below 0, so the hands always turn the short way
    hh.style.transform = 'rotate(' + mins / 2 + 'deg)';
    mh.style.transform = 'rotate(' + mins * 6 + 'deg)';
    svg.setAttribute('aria-label', o.set ? 'Clock showing ' + digital(api.time) : 'A clock. The short hand is ' + spot(mins / 60 % 12) + ' and the long hand is ' + spot(mins % 60 / 5) + '.');
  }
  const spot = x => { const n = Math.floor((x + 12) % 12), whole = Math.abs(x - Math.round(x)) < .01; return whole ? 'on ' + (Math.round(x + 12) % 12 || 12) : 'between ' + (n || 12) + ' and ' + (n + 1); };
  if (o.set) {
    let hand = null, last = 0;
    const angle = e => { const r = svg.getBoundingClientRect(), k = 200 / r.width; const x = (e.clientX - r.left) * k - 100, y = (e.clientY - r.top) * k - 100; return { a: (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, d: Math.hypot(x, y) }; };
    const gap = (a, b) => { const g = Math.abs(a - b) % 360; return Math.min(g, 360 - g); };
    svg.addEventListener('pointerdown', e => {
      const p = angle(e), hd = gap(p.a, mins / 2 + 3600), md = gap(p.a, mins * 6 + 36000);
      hand = o.set === 60 ? 'h' : p.d < 52 && hd <= md + 8 || hd < md - 25 ? 'h' : 'm';
      last = p.a;
      svg.setPointerCapture(e.pointerId);
      box.classList.add('is-held');
    });
    svg.addEventListener('pointermove', e => {
      if (!hand) return;
      const p = angle(e);
      if (hand === 'm') {
        const now = ((mins % 60) + 60) % 60, want = Math.round(p.a / 6 / o.set) * o.set % 60;
        let by = want - now;
        if (by > 30) by -= 60; if (by <= -30) by += 60;
        if (by) { api.move(by); sfx('pop'); }
      } else {
        const m = ((mins % 60) + 60) % 60, want = Math.round((p.a - m / 2) / 30) * 60 + m;
        let by = ((want - mins) % 720 + 720) % 720;
        if (by > 360) by -= 720;
        if (by) { api.move(by); sfx('pop'); }
      }
    });
    ['pointerup', 'pointercancel'].forEach(t => svg.addEventListener(t, () => { hand = null; box.classList.remove('is-held'); }));
  }
  draw();
  return api;
}

/* ---------- start screen: the beach, the week and the decorations ---------- */
function showHome(first) {
  screen++;
  run = null;
  Crab.hush();
  dots.hidden = true;
  backBtn.textContent = 'Home';
  const page = el('div', 'sd-home');
  const beach = el('section', 'sd-beach');
  beach.setAttribute('aria-label', 'Your beach shop');
  beach.innerHTML = '<div class="sd-view"><div class="sd-kid" aria-hidden="true"></div></div><h1>Sand Dollar Shop</h1>';
  const view = beach.firstChild;
  const place = (d, fresh) => {
    const i = el('img', 'sd-decor' + (fresh ? ' is-new' : ''));
    i.src = ART + 'decor-' + d[0] + '.webp' + V;
    i.alt = d[1];
    i.style.cssText = 'left:' + d[3] + '%;bottom:' + d[4] + '%;height:' + d[5] + '%;z-index:' + Math.round(100 - d[4]);
    view.append(i);
  };
  DECOR.filter(d => state.decor.includes(d[0])).forEach(d => place(d));

  const wrap = el('div', 'cc-wrap');
  const pick = el('fieldset', 'sd-grades');
  pick.append(el('legend', '', 'What grade are you in?'));
  GRADES.forEach(g => {
    const b = el('button', 'cc-btn cc-pop is-plain', g.label);
    b.setAttribute('aria-pressed', g.id === grade);
    b.addEventListener('click', () => {
      grade = g.id;
      store.set('crabcake_sd_grade_v1', grade);
      sfx('pop');
      pick.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      fillWeek();
    });
    pick.append(b);
  });
  const week = el('div', 'sd-week');
  function fillWeek() {
    week.replaceChildren();
    const next = T.DAYS.findIndex((d, n) => !starsOf(grade, n));
    T.DAYS.forEach((name, n) => {
      const s = starsOf(grade, n);
      const b = el('button', 'cc-card cc-pop sd-day' + (n === next ? ' is-next' : ''), '<b>' + name + '</b><span>' + T.PLAN[grade][n][0] + '</span><span class="sd-row" role="img" aria-label="' + s + ' of 3 stars">' + starRow(s, 'mini') + '</span>');
      b.addEventListener('click', () => { sfx('pop'); startDay(n); });
      week.append(b);
    });
  }
  fillWeek();

  const shelf = el('section', 'sd-shelf');
  const purse = el('p', 'sd-purse');
  const showPurse = () => { purse.innerHTML = shellPic + '<b>' + state.shells + '</b> shells'; };
  shelf.append(el('h2', 'cc-heading', 'Decorate your shop'), purse);
  const list = el('div', 'sd-goods');
  DECOR.forEach(d => {
    const b = el('button', 'sd-good');
    const label = () => {
      const own = state.decor.includes(d[0]);
      b.innerHTML = '<img src="' + ART + 'decor-' + d[0] + '.webp' + V + '" alt=""><span>' + d[1] + '</span><em>' + (own ? 'On your beach' : shellPic + d[2]) + '</em>';
      b.classList.toggle('is-own', own);
      b.classList.toggle('is-far', !own && state.shells < d[2]);
      b.disabled = own;
    };
    label();
    b.addEventListener('click', () => {
      if (state.shells < d[2]) { replay(b, 'cc-shake'); sfx('wrong'); Crab.say(SAY.poor); return; }
      state.shells -= d[2];
      state.decor.push(d[0]);
      save();
      showPurse();
      list.querySelectorAll('.sd-good').forEach(x => x.dispatchEvent(new Event('refresh')));
      sfx('till');
      place(d, true);
      beach.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
      act('cheer', 2);
      Crab.say(SAY.bought);
      if (state.decor.length >= 6) { const won = []; award('sd_decor', won); if (won.length) setTimeout(() => toast(won), 900); }
    });
    b.addEventListener('refresh', label);
    list.append(b);
  });
  showPurse();
  shelf.append(list);
  wrap.append(el('p', 'sd-lead', 'You are the shopkeeper! Count the money, give the change and watch the clock.'), pick, week, shelf);
  page.append(beach, wrap);
  app.replaceChildren(page);
  scrollTo(0, 0);
  showKid(beach.querySelector('.sd-kid'), 'wave', 4);
  if (first) Crab.hello(); else Crab.say(SAY.choose);
}

/* ---------- a day at the shop ---------- */
function startDay(n) {
  screen++;
  run = { n, jobs: T.day(grade, n), step: -1, slips: 0, line: T.shuffle(PEOPLE) };
  backBtn.textContent = 'Shop';
  dots.hidden = false;
  dots.setAttribute('role', 'img');
  const play = el('div', 'sd-play');
  play.innerHTML = '<section class="sd-stage" aria-label="Your shop"><div class="sd-back"></div><div class="sd-kid" aria-hidden="true"></div><div class="sd-visitor"></div><div class="sd-front"></div><div class="sd-goodsout"></div></section>';
  run.stage = play.firstChild;
  run.task = el('section', 'sd-task');
  play.append(run.task);
  app.replaceChildren(play);
  scrollTo(0, 0);
  showKid(run.stage.querySelector('.sd-kid'), 'wave', 2);
  next();
}
function next() {
  run.step++;
  const all = run.jobs.length;
  dots.innerHTML = run.jobs.map((j, i) => '<i class="sd-dot' + (i < run.step ? ' done' : i === run.step ? ' now' : '') + '"></i>').join('');
  dots.setAttribute('aria-label', 'Job ' + Math.min(run.step + 1, all) + ' of ' + all);
  const j = run.jobs[run.step];
  if (!j) return finish();
  act('think');
  visitor(['set', 'read', 'later', 'long'].includes(j.type) ? null : run.line[run.step % PEOPLE.length]);
  goods(j);
  JOBS[j.type](j);
}

/* who is at the counter, and what lies on it */
function visitor(who) {
  const box = run.stage.querySelector('.sd-visitor');
  box.replaceChildren();
  run.who = who;
  if (!who) return;
  const i = el('img', 'enter');
  i.src = ART + 'who-' + who + '.webp' + V;
  i.alt = 'A customer';
  box.append(i);
  // the cheering picture loads ahead, so it can take over at once
  run.cheer = null;
  if (calm.matches) return;
  const c = new Image();
  c.alt = i.alt; c.className = 'cheer';
  c.onload = () => { if (run && run.who === who && i.isConnected) run.cheer = c; };
  c.src = ART + 'who-' + who + '-cheer.webp' + V;
}
function goods(j) {
  const box = run.stage.querySelector('.sd-goodsout');
  box.replaceChildren();
  if (!j.item) return;
  const one = (id, c) => {
    const g = el('div', 'sd-ware', '<img src="' + ART + 'item-' + id + '.webp' + V + '" alt=""><b>' + price(c) + '</b>');
    box.append(g);
  };
  one(j.item, j.price);
  if (j.item2) one(j.item2, j.price2);
}
/* The customer is happy and takes the shopping */
function happy() {
  act('cheer', 2.2);
  const i = run.stage.querySelector('.sd-visitor img');
  if (i && run.cheer) { i.replaceWith(run.cheer); run.cheer = null; } else if (i) replay(i, 'happy');
  run.stage.querySelectorAll('.sd-ware').forEach(w => w.classList.add('sold'));
}

/* The Captain asks, the child answers, the note says how it went */
function ask(say, hint) {
  const me = screen;
  let now = say, misses = 0;
  const head = el('div', 'sd-say', '<img src="' + Crab.art('still') + '" alt="">');
  const h = el('h2', '', shown(say));
  h.tabIndex = -1;
  const read = el('button', 'cc-btn is-second is-round', SPEAKER);
  read.setAttribute('aria-label', 'Read it to me');
  read.addEventListener('click', () => Crab.say(spoken(now)));
  head.append(h, read);
  const body = el('div', 'sd-body'), note = el('div', 'sd-note');
  run.task.replaceChildren(head, body, note);
  run.task.scrollTop = 0;
  h.focus({ preventScroll: true });
  Crab.say(spoken(say));
  function tell(kind, word, parts) {
    note.className = 'sd-note ' + kind;
    note.innerHTML = '<b>' + word + '</b><span>' + shown(parts) + '</span>';
    live.textContent = note.textContent;
    if (kind === 'good') { Crab.right(); Crab.say(spoken(parts)); } else Crab.say([word, ...spoken(parts)]);
    requestAnimationFrame(() => note.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
  }
  return {
    body,
    get misses() { return misses; },
    ask(s) { now = s; h.innerHTML = shown(s); note.className = 'sd-note'; note.textContent = ''; Crab.say(spoken(s)); },
    good(parts) { sfx('right'); tell('good', SAY.yes, parts); },
    oops(text) { misses++; run.slips++; sfx('wrong'); act('oops', 1.6, 'think'); tell('oops', Crab.line('no') || SAY.nope, [text || hint]); },
    quiet() { note.className = 'sd-note'; note.textContent = ''; },
    /* the job is finished */
    done(parts) {
      this.good(parts);
      happy();
      const last = run.step === run.jobs.length - 1;
      const b = el('button', 'cc-btn cc-pop sd-next', last ? 'Finish the day' : 'Next');
      b.addEventListener('click', () => { if (me === screen) { Crab.hush(); next(); } }, { once: true });
      body.append(b);
      requestAnimationFrame(() => b.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
    }
  };
}

/* Pick one of a few answers. After two slips the wrong ones step back. */
function choices(t, list, right, wrongText, done, cls) {
  const row = el('div', 'sd-choices ' + (cls || ''));
  row.style.setProperty('--n', list.length);
  let closed = false;
  list.forEach(o => {
    const b = el('button', 'cc-btn cc-pop is-second');
    if (o.pic) { b.classList.add('is-pic'); b.append(o.pic); } else b.innerHTML = o.text;
    b.addEventListener('click', () => {
      if (closed) return;
      if (o.v !== right) {
        b.disabled = true;
        replay(b, 'cc-shake');
        t.oops(typeof wrongText === 'function' ? wrongText(o) : wrongText);
        return;
      }
      closed = true;
      row.querySelectorAll('button').forEach(x => { x.classList.toggle('is-no', x !== b); if (x !== b) x.disabled = true; });
      b.classList.add('is-yes', 'cc-squish');
      done(row);
    });
    row.append(b);
  });
  t.body.append(row);
  return row;
}

/* Build an amount from a wallet (each coin once) or the till (as many as you like).
   Tap or drag to move money; tap money in the tray to put it back. */
function counter(t, o) {
  const from = el('div', 'sd-from' + (o.till ? ' is-till' : '')), tray = el('div', 'sd-tray'), sum = el('output', 'sd-sum'), give = el('button', 'cc-btn cc-pop sd-give', o.button);
  from.setAttribute('aria-label', o.till ? 'The till' : 'Their wallet');
  tray.setAttribute('aria-label', 'Your tray');
  let inTray = [], closed = false, showSum = o.showSum;
  const value = () => T.sum(inTray.map(x => x.v));
  function update() {
    tray.classList.toggle('is-empty', !inTray.length);
    tray.dataset.hint = o.trayHint;
    give.disabled = !inTray.length;
    sum.hidden = !showSum;
    sum.textContent = o.start ? price(o.start) + ' + ' + price(value()) + ' = ' + price(o.start + value()) : price(value());
    if (o.changed) o.changed();
  }
  function put(v, home) {
    if (closed || inTray.length >= 16) return;
    const b = el('button', 'sd-money'), entry = { v, home, b };
    b.append(moneyPic(v));
    b.setAttribute('aria-label', 'Take back the ' + MONEY[v].name);
    b.addEventListener('click', () => {
      if (closed) return;
      inTray = inTray.filter(x => x !== entry);
      b.remove();
      if (home) home.classList.remove('is-out');
      sfx('coin');
      update();
    });
    if (home) home.classList.add('is-out');
    tray.append(b);
    b.classList.add('drop');
    inTray.push(entry);
    sfx('coin');
    t.quiet();
    update();
  }
  o.money.forEach(v => {
    const b = el('button', 'sd-money');
    b.append(moneyPic(v));
    b.setAttribute('aria-label', 'Use the ' + MONEY[v].name + ', ' + price(v));
    draggable(b, tray, () => { if (!b.classList.contains('is-out')) put(v, o.till ? null : b); });
    b.dataset.v = v;
    from.append(b);
  });
  give.addEventListener('click', () => {
    if (closed) return;
    const v = value();
    if (v !== o.target) {
      replay(tray, 'cc-shake');
      o.wrong(v > o.target);
      // help grows: first the sum, then the next coin to add
      if (t.misses >= 2) { showSum = true; update(); }
      if (t.misses >= 3) glow();
      return;
    }
    if (o.check && !o.check(inTray.map(x => x.v))) { replay(tray, 'cc-shake'); return; }
    closed = true;
    o.done(inTray.map(x => x.v));
  });
  function glow() {
    from.querySelectorAll('.glow').forEach(x => x.classList.remove('glow'));
    const left = o.target - value();
    const b = left > 0 && [...from.children].filter(x => !x.classList.contains('is-out') && +x.dataset.v <= left).sort((a, c) => c.dataset.v - a.dataset.v)[0];
    if (b) b.classList.add('glow');
  }
  const foot = el('div', 'sd-foot');
  foot.append(sum, give);
  const box = el('div', 'sd-counter');
  box.append(from, tray, foot);
  t.body.append(box);
  update();
  return {
    box,
    lock() { from.remove(); foot.remove(); tray.classList.add('is-locked'); tray.querySelectorAll('button').forEach(b => { b.disabled = true; }); },
    reset() { inTray = []; closed = false; tray.replaceChildren(); update(); }
  };
}
function draggable(b, target, use) {
  let start = null, ghost = null, moved = false;
  const over = e => { const r = target.getBoundingClientRect(); return e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20; };
  b.addEventListener('pointerdown', e => { if (e.button || b.classList.contains('is-out')) return; start = { x: e.clientX, y: e.clientY }; moved = false; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!ghost && Math.hypot(dx, dy) > 9) {
      moved = true;
      const r = b.firstChild.getBoundingClientRect();
      ghost = b.firstChild.cloneNode();
      ghost.className = 'sd-ghost';
      ghost.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
      document.body.append(ghost);
    }
    if (ghost) { ghost.style.translate = dx + 'px ' + dy + 'px'; target.classList.toggle('over', over(e)); }
  });
  const end = e => {
    if (!start) return;
    start = null;
    if (!ghost) return;
    ghost.remove(); ghost = null;
    target.classList.remove('over');
    if (e.type === 'pointerup' && over(e)) use();
  };
  b.addEventListener('pointerup', end);
  b.addEventListener('pointercancel', end);
  b.addEventListener('click', () => { if (moved) { moved = false; return; } use(); });
}

/* ---------- the kinds of jobs ---------- */
const pics = list => list.map(v => ({ v, pic: moneyPic(v) }));
const timeText = (time, numbers) => T.clockLine(time, numbers);
const countClock = () => { state.clocks++; save(); };
const JOBS = {
  find(j) {
    const t = ask(j.say, TEXT.look);
    choices(t, pics(j.options), j.value, o => TEXT.is(o.v), () => { sfx('coin'); t.done([TEXT.is(j.value), amount(j.value)]); }, 'is-money');
  },
  more(j) {
    const t = ask(j.say, TEXT.size);
    choices(t, pics(j.options), j.value, TEXT.size, () => { sfx('coin'); t.done([amount(j.value)]); }, 'is-money');
  },
  count(j) {
    const t = ask(j.say, j.hint);
    const pile = el('div', 'sd-pile');
    j.coins.forEach((v, i) => { const p = moneyPic(v); p.style.setProperty('--i', i); pile.append(p); });
    t.body.append(pile);
    choices(t, j.options.map(v => ({ v, text: price(v) })), j.value, j.hint, () => { sfx('till'); t.done([amount(j.value)]); });
  },
  pay(j) {
    const t = ask(j.say);
    const c = counter(t, { money: j.wallet, target: j.price, button: 'Pay', trayHint: 'Put the money here', showSum: grade === 'grade_1',
      wrong: over => t.oops(over ? TEXT.tooMuch : TEXT.tooLittle),
      done() { c.lock(); sfx('till'); t.done([amount(j.price)]); } });
  },
  ways(j) {
    const t = ask(j.say);
    let first = null, c = null;
    const kept = el('div', 'sd-kept');
    kept.hidden = true;
    t.body.append(kept);
    c = counter(t, { money: j.till, till: true, target: j.price, button: 'Check', trayHint: 'Put the money here', showSum: true,
      wrong: over => t.oops(over ? TEXT.tooMuch : TEXT.tooLittle),
      check(list) {
        if (!first || T.key(first) !== T.key(list)) return true;
        t.oops(TEXT.same);
        return false;
      },
      done(list) {
        if (first) { c.lock(); sfx('till'); t.done([amount(j.price)]); return; }
        first = list;
        kept.hidden = false;
        kept.append(el('b', '', '1'), ...list.map(moneyPic));
        sfx('right');
        act('cheer', 1.5, 'think');
        t.ask([TEXT.again]);
        c.reset();
      } });
  },
  change(j, t) {
    t = t || ask(j.say);
    const spent = j.price + (j.price2 || 0);
    const bar = el('div', 'sd-bill-row');
    bar.innerHTML = '<span>Price <b>' + price(spent) + '</b></span><span>They paid <i></i></span>';
    bar.querySelector('i').append(moneyPic(j.paid));
    t.body.append(bar);
    const c = counter(t, { money: j.till, till: true, target: j.paid - spent, start: spent, button: 'Give change', trayHint: 'Put their change here', showSum: false,
      wrong: over => t.oops(over ? TEXT.changeLess : TEXT.changeMore),
      done() { c.lock(); state.change++; save(); sfx('till'); t.done([amount(j.paid - spent)]); } });
  },
  total(j) {
    const t = ask(j.say), sum = j.price + j.price2;
    choices(t, j.options.map(v => ({ v, text: price(v) })), sum, TEXT.totalHint, async row => {
      const me = screen;
      t.good([amount(sum)]);
      await wait(2200);
      if (me !== screen) return;
      row.remove();
      t.ask(j.then);
      act('think');
      JOBS.change(j, t);
    });
  },
  set(j) {
    const t = ask(j.say);
    const start = [j.time[0] % 12 + 1 === 12 ? 1 : (j.time[0] + 4) % 12 + 1, 0];
    const show = el('output', 'sd-digital');
    const c = clock(start, { set: j.step, change: () => { show.textContent = digital(c.time); t.quiet(); } });
    show.textContent = digital(start);
    show.hidden = j.numbers;
    const box = el('div', 'sd-set');
    const knob = (label, by, name) => { const b = el('button', 'cc-btn cc-pop is-plain', label); b.setAttribute('aria-label', name); b.addEventListener('click', () => { c.move(by); sfx('pop'); }); return b; };
    const side = (title, by, cls, what) => { const g = el('div', 'sd-knobs ' + cls, '<b>' + title + '</b>'); g.append(knob('+', by, what + ' forward'), knob('−', -by, what + ' back')); return g; };
    box.append(side('Hour', 60, 'is-hour', 'Hour hand'), c.box);
    if (j.step < 60) box.append(side('Minutes', j.step, 'is-minute', 'Minute hand')); else box.append(el('div', 'sd-knobs'));
    const ok = el('button', 'cc-btn cc-pop sd-give', 'Done');
    ok.addEventListener('click', () => {
      const [h, m] = c.time;
      if (h === j.time[0] && m === j.time[1]) {
        box.classList.add('is-locked');
        ok.remove(); show.hidden = false;
        countClock();
        t.done([j.line]);
        return;
      }
      replay(c.box, 'cc-shake');
      t.oops(m === j.time[1] ? TEXT.hour : TEXT.minute);
      if (t.misses >= 2) show.hidden = false;
    });
    t.body.append(box, show, ok);
  },
  read(j) {
    const t = ask(j.say), c = clock(j.time);
    t.body.append(c.box);
    choices(t, j.options.map(o => ({ v: digital(o), o, text: timeText(o, j.numbers).show })), digital(j.time), o => o.o[1] === j.time[1] ? TEXT.hour : TEXT.minute,
      () => { countClock(); t.done([timeText(j.time, j.numbers)]); }, 'is-times');
  },
  later(j) {
    const t = ask(j.say), c = clock(j.from);
    t.body.append(c.box, el('p', 'sd-nowtime', 'Now it is <b>' + digital(j.from) + '</b>'));
    choices(t, j.options.map(o => ({ v: digital(o), text: digital(o) })), digital(j.time), TEXT.laterHint,
      () => { c.box.classList.add('is-slow'); c.move(j.add); t.body.querySelector('.sd-nowtime').innerHTML = '+ ' + (j.add === 60 ? '1 hour' : j.add + ' minutes'); countClock(); t.done([timeText(j.time, true)]); }, 'is-times');
  },
  long(j) {
    const t = ask(j.say);
    choices(t, j.options.map(v => ({ v, text: v })), j.value, TEXT.longHint, () => t.done(['About ' + j.value + '.']), 'is-times');
  }
};

/* ---------- closing time ---------- */
function finish() {
  screen++;
  const { n, slips } = run, stars = slips <= 1 ? 3 : slips <= 4 ? 2 : 1;
  const before = starsOf(grade, n), mine = state.stars[grade] || (state.stars[grade] = []);
  const shells = before ? 5 : 5 + stars * 5;
  mine[n] = Math.max(stars, before);
  state.shells += shells;
  const fact = T.FACTS[state.fact % T.FACTS.length];
  state.fact++;
  save();

  // the same rules for shared badges as the other games
  const plays = store.get('crabcake_plays_v1', {}), fresh = [];
  plays.sanddollarshop = (plays.sanddollarshop || 0) + 1;
  plays._total = (plays._total || 0) + 1;
  store.set('crabcake_plays_v1', plays);
  const full = g => T.DAYS.every((d, i) => starsOf(g, i));
  award('sd_first', fresh);
  if (!slips) award('sd_perfect', fresh);
  if (state.change >= 10) award('sd_change', fresh);
  if (state.clocks >= 15) award('sd_clock', fresh);
  if (full('grade_1') && full('grade_2')) award('sd_band_2', fresh);
  if (full('grade_3')) award('sd_band_3', fresh);
  if (Object.keys(plays).filter(k => k !== '_total' && plays[k] > 0).length >= 5) award('cg_fan', fresh);
  if (plays._total >= 10) award('cg_dedicated', fresh);
  if (new Date().getHours() < 8) award('cg_earlybird', fresh);
  const days = store.get('crabcake_days_v1', []), today = new Date().toDateString();
  if (!days.includes(today)) { days.push(today); store.set('crabcake_days_v1', days); }
  if (days.length >= 3) award('cg_returning', fresh);
  if (Object.keys(store.get('crabcake_badges_v1', {})).length >= 10) award('cg_collector', fresh);

  sfx('win');
  goods({});
  visitor(null);
  const later = T.DAYS.findIndex((d, i) => !starsOf(grade, i)), all = later < 0;
  const title = all && !before ? SAY.week : SAY.done;
  const box = el('div', 'sd-body sd-done', '<h2 tabindex="-1">' + title + '</h2><div class="sd-stars" role="img" aria-label="' + stars + ' of 3 stars">' + starRow(stars) + '</div>' +
    '<p class="sd-earned">' + shellPic + '<b>+' + shells + '</b></p><p class="sd-fact"><img src="/assets/clay/sidekick/still.webp" alt="Finley the fish says" onerror="this.remove()"><span>' + fact + '</span></p>');
  const btns = el('div', 'sd-btns');
  const add = (label, cls, fn) => { const b = el('button', 'cc-btn cc-pop ' + cls, label); b.addEventListener('click', () => { Crab.hush(); fn(); }); btns.append(b); };
  if (!all) add('Open on ' + T.DAYS[later], '', () => startDay(later));
  add('Decorate', all ? '' : 'is-second', () => showHome());
  add('Play again', 'is-plain', () => startDay(n));
  box.append(btns);
  run.task.replaceChildren(box);
  run.task.scrollTop = 0;
  act('dance');
  box.querySelector('h2').focus({ preventScroll: true });
  Crab.visit('cheer', [title, SAY.shells]).then(ok => { if (ok !== false && run && box.isConnected) Crab.say({ fact }); });
  if (fresh.length) setTimeout(() => toast(fresh), 1400);
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => { if (run) showHome(); else location.href = '/'; });
function firstGrade() {
  const asked = params.get('grade');
  if (GRADES.some(g => g.id === asked)) return asked;
  const band = params.get('band') || (() => { try { return localStorage.getItem('ck_band'); } catch (e) { return null; } })();
  const saved = GRADES.find(g => g.id === store.get('crabcake_sd_grade_v1', null));
  if (saved && (!band || band === saved.band)) return saved.id;
  return band === 'band_3' ? 'grade_3' : 'grade_1';
}
grade = firstGrade();
showSound();
showHome(true);
if (typeof CrabcakeAvatar !== 'undefined') CrabcakeAvatar.injectHUD(document.getElementById('sd-avatar-hud'), { size: 48, showPet: false });
window.ShopGame = { SAY, startDay, skip: next, get run() { return run; } }; // for docs/sand-dollar-source checks
})();
