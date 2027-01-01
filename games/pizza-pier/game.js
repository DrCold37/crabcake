/* Pizza Pier: be the chef at a pizza stand by the sea. Cut, serve, top and share pizzas to learn fractions.
   The orders come from tasks.js, the pizzas are drawn by pizza.js. How it works: docs/pizza-pier.md */
(function () {
'use strict';
const T = PizzaTasks, { TEXT, frac, even } = T;
const ART = '/assets/clay/pizza/', V = '?v=1';
const GRADES = [
  { id: 'grade_1', label: 'Grade 1', band: 'band_2' },
  { id: 'grade_2', label: 'Grade 2', band: 'band_2' },
  { id: 'grade_3', label: 'Grade 3', band: 'band_3' }
];
const PEOPLE = ['otter', 'seal', 'turtle', 'octopus', 'pelican', 'beaver', 'moose', 'walrus'];
const BADGES = {
  pp_first:   { em: '🍕', name: 'Pizza Chef', desc: 'Finish your first shift at Pizza Pier' },
  pp_perfect: { em: '🌟', name: 'Perfect Shift', desc: 'Finish a pizza shift with no mistakes' },
  pp_cut:     { em: '📐', name: 'Equal Pieces', desc: 'Cut 10 pizzas into equal pieces' },
  pp_share:   { em: '🤝', name: 'Fair Share', desc: 'Share pizzas fairly 10 times' },
  pp_maker:   { em: '👩‍🍳', name: 'Pizza Artist', desc: 'Bake 3 pizzas of your own' },
  pp_band_2:  { em: '🥈', name: 'Ages 6–8 Pizza Star', desc: 'Finish every pizza shift in Grade 1 and Grade 2' },
  pp_band_3:  { em: '🥇', name: 'Ages 8–9 Pizza Star', desc: 'Finish every pizza shift in Grade 3' },
  cg_fan: { em: '🦀', name: 'Crabcake Fan', desc: 'Play 5 different games' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_returning: { em: '🔁', name: 'Coming Back', desc: 'Play on 3 different days' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
const SPEAKER = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
/* What the game itself says; the rest is in tasks.js */
const SAY = {
  choose: 'Pick a shift and let’s make some pizza.', yes: 'Yes!', nope: 'Not quite.',
  done: 'All the orders are done. Great work, chef!', all: 'You finished every shift. You are the best chef on the pier!',
  prize: 'You unlocked something new for your own pizzas!',
  maker: 'Make any pizza you like! Pick a topping, then tap the slices.', bake: 'Into the oven it goes!',
  yum1: 'Yum! That is the best pizza on the pier!', yum2: 'Wow, what a beautiful pizza! Can I have a slice?', yum3: 'Mmm! You are a real pizza artist!',
  plain: 'Put something on your pizza first.'
};
const CAPTAIN = {
  hello: 'Ovens on! Let’s make some pizza!',
  silly: ['I can cut pizza with my claws. Snip snap!', 'Is that cheese on my hat?', 'I like my pizza with extra seaweed.']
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
const PROGRESS = 'crabcake_pp_progress_v1';
const state = Object.assign({ stars: {}, cuts: 0, shares: 0, baked: 0, fact: 0, mine: null }, store.get(PROGRESS, {}));
const save = () => store.set(PROGRESS, state);
const shifts = g => T.PLAN[g];
const starsOf = (g, n) => (state.stars[g] || [])[n] || 0;
const full = g => shifts(g).every((d, i) => starsOf(g, i));
/* every shift finished for the first time unlocks the next prize */
const won = () => GRADES.reduce((sum, g) => sum + shifts(g.id).filter((d, i) => starsOf(g.id, i)).length, 0);
const prizes = () => T.PRIZES.slice(0, won());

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
let soundOn = store.get('crabcake_pp_sound_v1', true) !== false;
const SOUNDS = { cut: ART + 'audio/cut.mp3', oven: ART + 'audio/oven.mp3', music: ART + 'audio/music-quiet.mp3' };
const clips = {};
const clip = n => clips[n] || (clips[n] = new Audio(SOUNDS[n] || '/assets/clay/habitat/audio/' + n + '.mp3'));
function sfx(n) {
  if (!soundOn) return;
  const a = clip(n).cloneNode();
  a.volume = .55;
  a.play().catch(() => {});
}
// iPhones ignore volume, so the music file itself is quiet (-34 LUFS, the voices are at -18)
function music() {
  const m = clip('music');
  m.loop = true;
  if (soundOn && !document.hidden) m.play().catch(() => {}); else m.pause();
}
document.addEventListener('voicetalk', e => { clip('music').volume = e.detail ? .5 : 1; });
document.addEventListener('visibilitychange', music);
addEventListener('pointerup', () => { if (clip('music').paused) music(); });
function showSound() {
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', soundOn);
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  store.set('crabcake_pp_sound_v1', soundOn);
  showSound(); music();
  if (!soundOn) Crab.hush();
});
Crab.setup({ game: 'pizza', muted: () => !soundOn, seat: () => document.querySelector('.pp-say img'), lines: CAPTAIN, voice: 'pizza' });

/* ---------- helpers ---------- */
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  if (tag === 'button') n.type = 'button';
  return n;
}
const button = (label, cls, fn) => { const b = el('button', 'cc-btn cc-pop ' + (cls || ''), label); b.addEventListener('click', fn); return b; };
function replay(n, cls) { n.classList.remove(cls); void n.getBoundingClientRect(); n.classList.add(cls); }
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 250) : ms));
const starRow = (n, cls) => [0, 1, 2].map(i => '<i class="pp-star ' + (cls || '') + (i < n ? ' on' : '') + '" style="--d:' + (.25 + i * .3) + 's"></i>').join('');
const topPic = t => '<img src="' + ART + 'top-' + t + '.webp' + V + '" alt="">';
const without = (n, keep) => Array.from({ length: n }, (_, i) => i).filter(i => i >= keep);
/* a pizza that shows a fraction: 3 of its 4 slices are there */
const shows = ([a, b], size) => Pizza({ cuts: even(b), gone: without(b, a), size });
/* Grade 3 gets a first look at the way fractions are written */
const written = ([a, b]) => grade === 'grade_3' ? '<span class="pp-frac" aria-hidden="true"><i>' + a + '</i><i>' + b + '</i></span>' : '';

/* The child's own avatar is the chef */
let kid = null;
function showKid(box, move, seconds) {
  if (kid) { kid.destroy(); kid = null; }
  if (typeof CrabcakeAvatar === 'undefined' || !CrabcakeAvatar.mount) return;
  kid = CrabcakeAvatar.mount(box, { pet: false, gear: { hat: 'chefhat' } });
  if (move) kid.play(move, seconds);
}
const act = (move, seconds, next) => { if (kid) kid.play(move, seconds, next); };

/* ---------- start screen: the pier, the shifts and the child's own pizzas ---------- */
function showHome(first) {
  screen++;
  run = null;
  Crab.hush();
  dots.hidden = true;
  backBtn.textContent = 'Home';
  const page = el('div', 'pp-home');
  const pier = el('section', 'pp-pier', '<div class="pp-view"><div class="pp-kid" data-crab-clear aria-hidden="true"></div></div><h1>Pizza Pier</h1>');
  pier.setAttribute('aria-label', 'Your pizza stand');
  const wrap = el('div', 'cc-wrap'), pick = el('fieldset', 'pp-grades'), week = el('div', 'pp-week');
  pick.append(el('legend', '', 'What grade are you in?'));
  GRADES.forEach(g => {
    const b = button(g.label, 'is-plain', () => {
      grade = g.id;
      store.set('crabcake_pp_grade_v1', grade);
      sfx('pop');
      pick.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      fillWeek();
    });
    b.setAttribute('aria-pressed', g.id === grade);
    pick.append(b);
  });
  function fillWeek() {
    week.replaceChildren();
    const next = shifts(grade).findIndex((d, n) => !starsOf(grade, n));
    shifts(grade).forEach((d, n) => {
      const s = starsOf(grade, n);
      const b = el('button', 'cc-card cc-pop pp-shift' + (n === next ? ' is-next' : ''), '<span>Shift ' + (n + 1) + '</span><b>' + d[0] + '</b><span class="pp-row" role="img" aria-label="' + s + ' of 3 stars">' + starRow(s, 'mini') + '</span>');
      b.addEventListener('click', () => { sfx('pop'); startShift(n); });
      week.append(b);
    });
  }
  fillWeek();

  const mine = el('section', 'pp-mine'), have = prizes();
  const pic = el('div', 'pp-minepic');
  const last = state.mine;
  pic.append(Pizza(last ? { cuts: last.n > 1 ? even(last.n) : [], tops: last.tops, base: last.base } : { cuts: even(4), tops: { 0: ['mushroom'], 1: ['pepper'], 2: ['pepperoni'], 3: ['olive'] } }).svg);
  const words = el('div', '', '<h2 class="cc-heading">Make your own pizza</h2><p>Every new shift you finish unlocks something for your pizzas. You have ' + (T.FIRST.length + have.length) + ' of ' + (T.FIRST.length + T.PRIZES.length) + '.</p>');
  const shelf = el('div', 'pp-unlocks', T.PRIZES.map(p => '<span class="' + (have.includes(p) ? '' : 'is-far') + '">' + prizePic(p) + '</span>').join(''));
  shelf.setAttribute('aria-hidden', 'true');
  words.append(shelf, button('Make a pizza', 'is-second', () => { sfx('pop'); showMaker(); }));
  mine.append(pic, words);

  wrap.append(el('p', 'pp-lead', 'You are the chef! Cut the pizzas, fill the orders and share them fairly.'), pick, week, mine);
  page.append(pier, wrap);
  app.replaceChildren(page);
  scrollTo(0, 0);
  showKid(pier.querySelector('.pp-kid'), 'wave', 4);
  if (first) Crab.hello(); else Crab.say(SAY.choose);
}
const prizePic = p => p.startsWith('base-') ? '<img src="' + ART + p + '.webp' + V + '" alt="">' : topPic(p);

/* ---------- a shift at the stand ---------- */
function stageHtml() {
  return '<section class="pp-stage" aria-label="Your pizza stand"><div class="pp-back"></div><div class="pp-kid" data-crab-clear aria-hidden="true"></div><div class="pp-visitor"></div><div class="pp-front"></div><div class="pp-counter"></div></section>';
}
function startShift(n) {
  screen++;
  run = { n, jobs: T.shift(grade, n), step: -1, slips: 0, line: T.shuffle(PEOPLE) };
  backBtn.textContent = 'Pier';
  dots.hidden = false;
  dots.setAttribute('role', 'img');
  const play = el('div', 'pp-play', stageHtml());
  run.stage = play.firstChild;
  run.task = el('section', 'pp-task');
  play.append(run.task);
  app.replaceChildren(play);
  scrollTo(0, 0);
  showKid(run.stage.querySelector('.pp-kid'), 'wave', 2);
  next();
}
function next() {
  run.step++;
  const all = run.jobs.length;
  dots.innerHTML = run.jobs.map((j, i) => '<i class="pp-dot' + (i < run.step ? ' done' : i === run.step ? ' now' : '') + '"></i>').join('');
  dots.setAttribute('aria-label', 'Order ' + Math.min(run.step + 1, all) + ' of ' + all);
  const j = run.jobs[run.step];
  if (!j) return finish();
  act('think');
  visitor(run.line[run.step % PEOPLE.length]);
  JOBS[j.type](j);
}

/* who is at the counter */
function visitor(who) {
  const box = run.stage.querySelector('.pp-visitor');
  box.replaceChildren();
  run.stage.querySelector('.pp-counter').replaceChildren();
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
/* The customer is happy, and the pizza stands on the counter */
function happy(pizza) {
  act('cheer', 2.2);
  const i = run.stage.querySelector('.pp-visitor img');
  if (i && run.cheer) { i.replaceWith(run.cheer); run.cheer = null; } else if (i) replay(i, 'happy');
  if (pizza) run.stage.querySelector('.pp-counter').replaceChildren(Pizza(Object.assign({ size: 'small' }, pizza)).svg);
}

/* The Captain asks, the child answers, the note says how it went */
function ask(say, hint) {
  const me = screen;
  let now = say, misses = 0;
  const head = el('div', 'pp-say', '<img src="' + Crab.art('still') + '" alt="">');
  const h = el('h2', '', say.join(' '));
  h.tabIndex = -1;
  const read = el('button', 'cc-btn is-second is-round', SPEAKER);
  read.setAttribute('aria-label', 'Read it to me');
  read.addEventListener('click', () => Crab.say(now));
  head.append(h, read);
  const body = el('div', 'pp-body'), note = el('div', 'pp-note');
  run.task.replaceChildren(head, body, note);
  run.task.scrollTop = 0;
  h.focus({ preventScroll: true });
  Crab.say(say);
  function tell(kind, word, parts, extra) {
    note.className = 'pp-note ' + kind;
    note.innerHTML = '<b>' + word + '</b><span>' + parts.join(' ') + (extra || '') + '</span>';
    live.textContent = word + ' ' + parts.join(' ');
    if (kind === 'good') { Crab.right(); Crab.say(parts); } else Crab.say([word, ...parts]);
    requestAnimationFrame(() => note.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
  }
  return {
    body, note,
    get misses() { return misses; },
    ask(s) { now = s; h.innerHTML = s.join(' '); note.className = 'pp-note'; note.textContent = ''; Crab.say(s); },
    good(parts, extra) { sfx('right'); tell('good', SAY.yes, parts, extra); },
    oops(...text) { misses++; run.slips++; sfx('wrong'); act('oops', 1.6, 'think'); tell('oops', Crab.line('no') || SAY.nope, text.length ? text : [hint]); },
    /* a tip that does not count as a slip */
    tip(text) { note.className = 'pp-note tip'; note.innerHTML = '<span>' + text + '</span>'; live.textContent = text; Crab.say(text); },
    quiet() { if (note.className !== 'pp-note') { note.className = 'pp-note'; note.textContent = ''; } },
    /* the job is finished */
    done(parts, pizza, extra) {
      this.good(parts, extra);
      happy(pizza);
      const last = run.step === run.jobs.length - 1;
      const b = el('button', 'cc-btn cc-pop pp-next', last ? 'Finish the shift' : 'Next');
      b.addEventListener('click', () => { if (me === screen) { Crab.hush(); next(); } }, { once: true });
      body.append(b);
      requestAnimationFrame(() => b.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
    }
  };
}

/* Pick one of a few answers */
function choices(t, list, right, done, cls) {
  const row = el('div', 'pp-choices ' + (cls || ''));
  row.style.setProperty('--n', list.length);
  let closed = false;
  list.forEach(o => {
    const b = el('button', 'cc-btn cc-pop ' + (o.pic ? 'is-pic' : 'is-second'));
    if (o.pic) { b.append(o.pic); b.setAttribute('aria-label', o.label); if (o.text) b.append(el('span', '', o.text)); } else b.innerHTML = o.text;
    b.addEventListener('click', () => {
      if (closed) return;
      if (o.v !== right) { b.disabled = true; replay(b, 'cc-shake'); t.oops(); return; }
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
const slicePic = n => Pizza({ cuts: even(n), gone: without(n, 1) }).svg;
/* "Two fourths is the same as one half!", or just "Three fourths!" */
const equal = f => T.simple(f)[1] === f[1] ? TEXT.is(f) : TEXT.sameAs(f);

/* ---------- the kinds of jobs ---------- */
const JOBS = {
  fair(j) {
    const t = ask(j.say, TEXT.fairHint);
    choices(t, j.options.map((o, i) => ({ v: i, pic: Pizza({ cuts: o.cuts }).svg, label: 'Pizza ' + (i + 1) + ', cut into ' + (o.ok ? 'equal pieces' : 'pieces of different sizes') })), j.value,
      () => t.done([TEXT.cutDone(j.n)], { cuts: even(j.n) }));
  },

  /* Tap the crust, or swipe across the pizza, to make a cut from the crust to the middle */
  cut(j) {
    const t = ask(j.say), step = 360 / j.ticks, cuts = new Set();
    const board = el('div', 'pp-board is-cutting'), pie = el('div', 'pp-pie'), ring = el('div', 'pp-ring'), wheel = el('img', 'pp-wheel'), count = el('output', 'pp-count');
    board.dataset.crabClear = '';
    wheel.src = ART + 'cutter.webp' + V; wheel.alt = ''; wheel.draggable = false;
    const marks = Array.from({ length: j.ticks }, (_, i) => {
      const b = el('button', 'pp-tick'), a = i * step * Math.PI / 180;
      b.style.left = 50 + 47.6 * Math.sin(a) + '%';
      b.style.top = 50 - 47.6 * Math.cos(a) + '%';
      b.addEventListener('click', () => use([i], true));
      ring.append(b);
      return b;
    });
    let closed = false;
    function draw() {
      const list = [...cuts].map(i => i * step).sort((a, b) => a - b), p = Pizza({ cuts: list });
      if (list.length === 1) p.svg.insertAdjacentHTML('beforeend', '<path class="pz-onecut" d="M0 0V-99" transform="rotate(' + list[0] + ')"/>');
      pie.replaceChildren(p.svg);
      marks.forEach((b, i) => { b.classList.toggle('on', cuts.has(i)); b.setAttribute('aria-label', (cuts.has(i) ? 'Take away the cut at mark ' : 'Cut at mark ') + (i + 1) + ' of ' + j.ticks); });
      count.textContent = 'Pieces: ' + Math.max(1, cuts.size);
      check.disabled = cuts.size < 2;
    }
    function use(list, toggle) {
      if (closed || !list.length) return;
      list.forEach(i => { if (toggle && cuts.has(i)) cuts.delete(i); else if (cuts.size < 12) cuts.add(i); });
      sfx('cut');
      t.quiet();
      draw();
    }
    const spot = e => { const r = board.getBoundingClientRect(), k = 200 / r.width / .92, x = (e.clientX - r.left - r.width / 2) * k, y = (e.clientY - r.top - r.height / 2) * k; return { x, y, r: Math.hypot(x, y), i: Math.round((Math.atan2(x, -y) * 180 / Math.PI + 360) / step) % j.ticks }; };
    let from = null;
    const roll = e => { const r = board.getBoundingClientRect(); wheel.style.left = e.clientX - r.left + 'px'; wheel.style.top = e.clientY - r.top + 'px'; };
    board.addEventListener('pointerdown', e => { if (closed || e.button) return; from = spot(e); board.setPointerCapture(e.pointerId); wheel.classList.add('is-on'); roll(e); });
    board.addEventListener('pointermove', e => { if (from) roll(e); });
    board.addEventListener('pointercancel', () => { from = null; wheel.classList.remove('is-on'); });
    board.addEventListener('pointerup', e => {
      if (!from) return;
      const to = spot(e), a = from, far = Math.hypot(to.x - a.x, to.y - a.y) > 40;
      from = null;
      wheel.classList.remove('is-on');
      if (far) use([...new Set([a, to].filter(p => p.r > 38).map(p => p.i))], false);
      else if (to.r > 16) use([to.i], true);
    });
    const check = button('Check', 'pp-give', () => {
      if (closed) return;
      const list = [...cuts].sort((a, b) => a - b), n = list.length, gaps = list.map((c, i) => (i + 1 < n ? list[i + 1] : list[0] + j.ticks) - c);
      if (n === j.n && gaps.every(g => g === gaps[0])) {
        closed = true;
        board.classList.add('is-locked');
        foot.remove();
        state.cuts++; save();
        const angles = list.map(i => i * step);
        t.done([TEXT.cutDone(j.n)], { cuts: angles });
        return;
      }
      replay(board, 'cc-shake');
      t.oops(n < j.n ? TEXT.cutMore : n > j.n ? TEXT.cutLess : TEXT.cutUneven);
      // help grows: after two slips the marks for fair cuts light up
      if (t.misses >= 2) { const first = list[0] % (j.ticks / j.n); marks.forEach((b, i) => b.classList.toggle('glow', i % (j.ticks / j.n) === first)); }
    });
    const foot = el('div', 'pp-foot');
    foot.append(count, check);
    board.append(pie, ring, wheel);
    t.body.append(el('p', 'pp-how', 'Tap the edge or swipe across the pizza to cut it.'), board, foot);
    draw();
  },

  serve(j) {
    const t = ask(j.say), picked = new Set(), board = el('div', 'pp-board');
    let closed = false;
    const p = Pizza({ cuts: even(j.n), tap(i) {
      if (closed) return;
      if (picked.has(i)) picked.delete(i); else picked.add(i);
      p.pull(i, picked.has(i));
      sfx('pop'); t.quiet();
      give.disabled = !picked.size;
    } });
    p.slices.forEach((s, i) => p.pull(i, false));
    const give = button('Serve', 'pp-give', () => {
      if (closed) return;
      if (picked.size !== j.need) {
        replay(board, 'cc-shake');
        t.oops(t.misses >= 1 ? TEXT.need(j.n, j.need) : picked.size < j.need ? TEXT.more : TEXT.less);
        return;
      }
      closed = true;
      board.classList.add('is-locked');
      foot.remove();
      t.done([equal([j.need, j.n])], { cuts: even(j.n), gone: without(j.n, j.need) }, written([j.need, j.n]));
      setTimeout(() => picked.forEach(i => p.lose(i, true)), 350);
    });
    give.disabled = true;
    const foot = el('div', 'pp-foot');
    foot.append(give);
    board.append(p.svg);
    t.body.append(board, foot);
  },

  top(j) {
    const t = ask(j.say), tops = {}, board = el('div', 'pp-board');
    let closed = false, now = j.order[0].t;
    const p = Pizza({ cuts: even(j.n), tap(i) {
      if (closed) return;
      if (tops[i] === now) delete tops[i]; else tops[i] = now;
      p.dress(i, tops[i] ? [tops[i]] : []);
      p.slices[i].setAttribute('aria-label', 'Slice ' + (i + 1) + ' of ' + j.n + (tops[i] ? ', ' + T.TOPPINGS[tops[i]] : ''));
      sfx('pop'); t.quiet();
      check.disabled = !Object.keys(tops).length;
    } });
    const ticket = el('div', 'pp-ticket');
    const rows = j.order.map(o => {
      const b = el('button', 'pp-topping', topPic(o.t) + '<span><b>' + T.cap(T.TOPPINGS[o.t]) + '</b>' + frac(o.f) + '</span>');
      b.addEventListener('click', () => { if (closed) return; now = o.t; rows.forEach(r => r.setAttribute('aria-pressed', r === b)); sfx('pop'); Crab.say(TEXT.top(o.t, o.f)); });
      b.setAttribute('aria-pressed', o.t === now);
      ticket.append(b);
      return b;
    });
    const check = button('Bake it', 'pp-give', () => {
      if (closed) return;
      const have = o => Object.values(tops).filter(x => x === o.t).length;
      const bad = j.order.findIndex(o => have(o) !== o.need);
      if (bad >= 0) {
        const o = j.order[bad];
        rows[bad].click();
        replay(rows[bad], 'cc-shake');
        t.oops(...(j.order.length > 1 ? [TEXT.top(o.t, o.f)] : []), t.misses >= 1 ? TEXT.need(j.n, o.need) : have(o) < o.need ? TEXT.topMore : TEXT.topLess);
        return;
      }
      closed = true;
      board.classList.add('is-locked');
      foot.remove();
      sfx('oven');
      const all = {}; Object.keys(tops).forEach(i => { all[i] = [tops[i]]; });
      const one = j.order.length === 1 && [j.order[0].need, j.n];
      t.done(one ? [equal(one)] : j.order.map(o => TEXT.is(o.f)), { cuts: even(j.n), tops: all }, one ? written(one) : '');
    });
    check.disabled = true;
    const foot = el('div', 'pp-foot');
    foot.append(check);
    board.append(p.svg);
    t.body.append(ticket, board, foot);
  },
  mix(j) { JOBS.top(j); },

  name(j) {
    const t = ask(j.say, TEXT.nameHint), board = el('div', 'pp-board');
    board.append(shows(j.f).svg);
    t.body.append(board);
    choices(t, j.options.map(v => ({ v, text: v })), j.value, () => t.done([TEXT.is(j.f)], { cuts: even(j.f[1]), gone: without(j.f[1], j.f[0]) }, written(j.f)), 'is-words');
  },
  bigger(j) {
    const t = ask(j.say, TEXT.sizeHint);
    choices(t, j.options.map(n => ({ v: n, pic: slicePic(n), label: frac([1, n]), text: frac([1, n]) })), j.value, () => t.done([TEXT.is([1, j.value])], { cuts: even(j.value), gone: without(j.value, 1) }), 'is-two');
  },
  /* only words at first; the slices come out with the answer */
  rather(j) {
    const t = ask(j.say, TEXT.sizeHint), f = v => +Object.keys(T.PART).find(n => frac([1, n]) === v);
    choices(t, j.options.map(v => ({ v, text: v })), j.value, row => {
      row.classList.add('is-two');
      [...row.children].forEach((b, i) => { b.classList.add('is-pic'); b.prepend(slicePic(f(j.options[i]))); });
      t.done([TEXT.is([1, f(j.value)]), TEXT.sizeHint], { cuts: even(f(j.value)), gone: without(f(j.value), 1) });
    }, 'is-words');
  },
  line(j) {
    const t = ask(j.say, TEXT.sizeHint), row = el('div', 'pp-choices is-line'), order = j.options.slice().sort((a, b) => a - b);
    row.style.setProperty('--n', order.length);
    let k = 0;
    j.options.forEach(n => {
      const b = el('button', 'cc-btn cc-pop is-pic');
      b.append(slicePic(n), el('span', '', frac([1, n])));
      b.setAttribute('aria-label', frac([1, n]));
      b.addEventListener('click', () => {
        if (b.dataset.at) return;
        if (n !== order[k]) { replay(b, 'cc-shake'); t.oops(); return; }
        b.dataset.at = ++k;
        b.classList.add('is-yes');
        t.quiet();
        sfx('pop');
        if (k === order.length) t.done([TEXT.lineDone], { cuts: even(order[0]), gone: without(order[0], 1) });
      });
      row.append(b);
    });
    t.body.append(row);
  },
  match(j) {
    const t = ask(j.say, TEXT.matchHint), top = el('div', 'pp-target');
    top.append(shows(j.f).svg, el('b', '', frac(j.f)));
    t.body.append(top);
    choices(t, j.options.map((f, i) => ({ v: i, pic: shows(f).svg, label: frac(f) })), j.value, () => t.done([TEXT.sameAs(j.twin)], { cuts: even(j.twin[1]), gone: without(j.twin[1], j.twin[0]) }, written(j.twin) + (grade === 'grade_3' ? ' = ' : '') + written(j.f)));
  },

  /* Deal out whole pizzas, then cut what is left so that everyone gets the same */
  share(j) {
    const t = ask(j.say), f = j.friends;
    let wholes = j.pizzas, knife = 0, pieces = 0, each = { w: 0, k: 0 }, busy = false, closed = false;
    const shelf = el('div', 'pp-shelf'), plates = el('div', 'pp-plates'), foot = el('div', 'pp-foot'), knives = el('div', 'pp-knives', '<span>Cut each pizza into</span>');
    plates.style.setProperty('--cols', f <= 4 ? f : f <= 6 ? 3 : f === 8 ? 4 : 5);
    plates.classList.toggle('is-many', f > 4);
    plates.dataset.crabClear = shelf.dataset.crabClear = '';
    const faces = T.shuffle([...PEOPLE.map(p => ART + 'who-' + p + '.webp' + V), Crab.art('still'), '/assets/clay/sidekick/still.webp']).slice(0, f);
    const plate = faces.map((src, i) => {
      const p = el('div', 'pp-plate', '<img src="' + src + '" alt=""><div></div>');
      p.setAttribute('role', 'img');
      plates.append(p);
      return p;
    });
    function food() { // what is on one plate
      const out = [];
      if (each.w) {
        const w = el('span', 'pp-whole');
        w.append(Pizza({ size: 'small' }).svg);
        if (each.w > 1) w.append(el('b', '', each.w));
        out.push(w);
      }
      if (each.k) out.push(Pizza({ cuts: even(knife), gone: without(knife, each.k), size: 'small' }).svg);
      return out;
    }
    function draw(land) {
      const list = [];
      if (knife) {
        let left = pieces;
        while (left > 0) { list.push(Pizza({ cuts: even(knife), gone: without(knife, Math.min(left, knife)), size: 'small' }).svg); left -= knife; }
      } else for (let i = 0; i < wholes; i++) list.push(Pizza({ size: 'small' }).svg);
      shelf.replaceChildren(...list);
      shelf.classList.toggle('is-many', list.length > 6);
      shelf.classList.toggle('is-crowd', list.length > 12);
      plate.forEach((p, i) => {
        p.lastChild.replaceChildren(...food());
        p.setAttribute('aria-label', 'Friend ' + (i + 1) + ' has ' + each.w + ' whole pizzas' + (each.k ? ' and ' + each.k + ' slices' : ''));
        if (land) { p.style.setProperty('--i', i); replay(p, 'land'); }
      });
      knives.hidden = knife > 0 || wholes === 0;
    }
    function deal() {
      if (busy || closed) return;
      t.quiet();
      if (!knife && wholes >= f) { wholes -= f; each.w++; } else if (!knife) { t.oops(TEXT.notEnough); replay(shelf, 'cc-shake'); if (t.misses >= 2) glow(); return; } else if (pieces >= f) { pieces -= f; each.k++; }
      sfx('pop');
      draw(true);
      if (knife ? !pieces : !wholes) return over();
      if (knife && pieces < f) leftover();
    }
    const glow = () => knives.querySelectorAll('button').forEach(b => b.classList.toggle('glow', +b.dataset.n === f));
    async function leftover() {
      const me = screen;
      busy = true;
      t.oops(TEXT.leftover);
      replay(shelf, 'cc-shake');
      await wait(2400);
      if (me !== screen || !shelf.isConnected) return;
      busy = false;
      knife = pieces = each.k = 0;
      wholes = j.pizzas - each.w * f;
      draw();
      if (t.misses >= 2) glow();
    }
    T.KNIVES[grade].forEach(n => {
      const b = button(n, 'is-second', () => {
        if (busy || closed || knife) return;
        if (wholes >= f) { t.tip(TEXT.wholeFirst); return; }
        knife = n; pieces = wholes * n; wholes = 0;
        sfx('cut');
        t.quiet();
        draw();
        if (pieces < f) leftover();
      });
      b.dataset.n = n;
      b.setAttribute('aria-label', 'Cut each pizza into ' + n + ' pieces');
      knives.append(b);
    });
    foot.append(button('One for everyone', 'pp-give', deal));
    t.body.append(shelf, plates, knives, foot);
    draw();
    async function over() {
      closed = true;
      knives.remove(); foot.remove(); shelf.remove();
      state.shares++; save();
      const pic = knife ? { cuts: even(knife), gone: without(knife, each.k) } : {};
      const words = [j.value], fr = knife ? [each.k, knife] : null, extra = fr && T.simple(fr)[1] !== knife ? TEXT.sameAs(fr) : '';
      if (extra) words.push(extra);
      if (grade === 'grade_1') { t.done(words, pic); return; }
      const me = screen;
      act('cheer', 1.4, 'think');
      sfx('right');
      t.ask([TEXT.each]);
      await wait(700);
      if (me !== screen || !plates.isConnected) return;
      const q = { body: t.body, oops: () => t.oops(TEXT.eachHint) };
      choices(q, j.options.map(v => ({ v, text: v.replace('Each friend gets ', '').replace('!', '') })), j.value, () => t.done(words, pic, fr ? ' ' + (each.w || '') + written(fr) : ''), 'is-words');
    }
  }
};

/* ---------- the end of a shift ---------- */
function shared(fresh) { // the same rules for shared badges as the other games
  const plays = store.get('crabcake_plays_v1', {});
  plays.pizzapier = (plays.pizzapier || 0) + 1;
  plays._total = (plays._total || 0) + 1;
  store.set('crabcake_plays_v1', plays);
  if (Object.keys(plays).filter(k => k !== '_total' && plays[k] > 0).length >= 5) award('cg_fan', fresh);
  if (plays._total >= 10) award('cg_dedicated', fresh);
  if (new Date().getHours() < 8) award('cg_earlybird', fresh);
  const days = store.get('crabcake_days_v1', []), today = new Date().toDateString();
  if (!days.includes(today)) { days.push(today); store.set('crabcake_days_v1', days); }
  if (days.length >= 3) award('cg_returning', fresh);
}
function finish() {
  screen++;
  const { n, slips } = run, stars = slips <= 1 ? 3 : slips <= 4 ? 2 : 1;
  const before = starsOf(grade, n), mine = state.stars[grade] || (state.stars[grade] = []);
  mine[n] = Math.max(stars, before);
  const prize = before ? null : T.PRIZES[won() - 1];
  const fact = T.FACTS[state.fact % T.FACTS.length];
  state.fact++;
  save();
  const fresh = [];
  award('pp_first', fresh);
  if (!slips) award('pp_perfect', fresh);
  if (state.cuts >= 10) award('pp_cut', fresh);
  if (state.shares >= 10) award('pp_share', fresh);
  if (full('grade_1') && full('grade_2')) award('pp_band_2', fresh);
  if (full('grade_3')) award('pp_band_3', fresh);
  shared(fresh);
  if (Object.keys(store.get('crabcake_badges_v1', {})).length >= 10) award('cg_collector', fresh);

  sfx('win');
  visitor(null);
  const later = shifts(grade).findIndex((d, i) => !starsOf(grade, i)), all = later < 0;
  const title = all && !before ? SAY.all : SAY.done;
  const box = el('div', 'pp-body pp-done', '<h2 tabindex="-1">' + title + '</h2><div class="pp-stars" role="img" aria-label="' + stars + ' of 3 stars">' + starRow(stars) + '</div>' +
    (prize ? '<p class="pp-prize">' + prizePic(prize) + '<span>New for your own pizzas: <b>' + (prize.startsWith('base-') ? { red: 'tomato base', green: 'green base', blue: 'ocean blue base' }[prize.slice(5)] : T.TOPPINGS[prize]) + '</b></span></p>' : '') +
    '<p class="pp-fact"><img src="/assets/clay/sidekick/still.webp" alt="Finley the fish says"><span>' + fact + '</span></p>');
  const btns = el('div', 'pp-btns');
  const add = (label, cls, fn) => btns.append(button(label, cls, () => { Crab.hush(); fn(); }));
  if (!all) add('Next shift', '', () => startShift(later));
  add('Make a pizza', all ? '' : 'is-second', () => showMaker());
  add('Play again', 'is-plain', () => startShift(n));
  box.append(btns);
  run.task.replaceChildren(box);
  run.task.scrollTop = 0;
  act('dance');
  box.querySelector('h2').focus({ preventScroll: true });
  Crab.visit('cheer', prize ? [title, SAY.prize] : [title]).then(ok => { if (ok !== false && run && box.isConnected) Crab.say({ fact }); });
  if (fresh.length) setTimeout(() => toast(fresh), 1400);
}

/* ---------- the child's own pizza: any cut, any toppings ---------- */
function showMaker() {
  const me = ++screen;
  run = { stage: null, task: null };
  dots.hidden = true;
  backBtn.textContent = 'Pier';
  const play = el('div', 'pp-play is-maker', stageHtml());
  run.stage = play.firstChild;
  run.task = el('section', 'pp-task');
  play.append(run.task);
  app.replaceChildren(play);
  scrollTo(0, 0);
  showKid(run.stage.querySelector('.pp-kid'), 'wave', 2);
  visitor(T.pick(PEOPLE));

  const have = prizes(), bases = ['cheese', ...have.filter(p => p.startsWith('base-')).map(p => p.slice(5))], tops = [...T.FIRST, ...have.filter(p => !p.startsWith('base-'))];
  let n = 4, base = 'cheese', now = tops[0], on = {}, baking = false;
  const head = el('div', 'pp-say', '<img src="' + Crab.art('still') + '" alt=""><h2>' + SAY.maker + '</h2>');
  const read = el('button', 'cc-btn is-second is-round', SPEAKER);
  read.setAttribute('aria-label', 'Read my pizza to me');
  head.append(read);
  const body = el('div', 'pp-body'), board = el('div', 'pp-board'), label = el('p', 'pp-label'), foot = el('div', 'pp-foot');
  let p = null;
  /* how much of the pizza each topping covers */
  const parts = () => tops.map(t => [t, Object.values(on).filter(list => list.includes(t)).length]).filter(x => x[1]);
  function tell() {
    label.innerHTML = parts().map(([t, k]) => '<span>' + topPic(t) + (k === n ? 'the whole pizza' : frac([k, n])) + '</span>').join('');
  }
  read.addEventListener('click', () => { const list = parts(); Crab.say(list.length ? list.flatMap(([t, k]) => [TEXT.topping(t), k === n ? TEXT.all : TEXT.is([k, n])]) : SAY.maker); });
  function draw() {
    p = Pizza({ cuts: even(n), base, tops: on, tap(i) {
      if (baking) return;
      const list = on[i] || [];
      on[i] = list.includes(now) ? list.filter(x => x !== now) : [...list, now].slice(-2);
      p.dress(i, on[i]);
      sfx('pop');
      tell();
    } });
    board.replaceChildren(p.svg);
    tell();
  }
  const row = (cls, title, list, html, isOn, use) => {
    const r = el('div', 'pp-pick ' + cls);
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', title);
    list.forEach(v => {
      const b = el('button', '', html(v));
      b.setAttribute('aria-pressed', isOn(v));
      b.addEventListener('click', () => { if (baking) return; use(v); sfx('pop'); r.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
      r.append(b);
    });
    return r;
  };
  const cuts = row('is-cuts', 'How many slices', [2, 3, 4, 5, 6, 8, 10], v => v, v => v === n, v => { n = v; on = {}; draw(); });
  cuts.prepend(el('span', '', 'Slices'));
  const sauce = row('is-bases', 'Pizza base', bases, v => '<img src="' + ART + 'base-' + v + '.webp' + V + '" alt="' + v + ' base">', v => v === base, v => { base = v; draw(); });
  const toppings = row('is-tops', 'Toppings', tops, v => topPic(v).replace('alt=""', 'alt="' + T.TOPPINGS[v] + '"'), v => v === now, v => { now = v; Crab.say(TEXT.topping(v)); });
  const bake = button('Bake it', 'pp-give', async () => {
    if (baking) return;
    if (!parts().length) { Crab.say(SAY.plain); replay(board, 'cc-shake'); return; }
    baking = true;
    sfx('oven');
    Crab.say(SAY.bake);
    act('stir', 2);
    board.classList.add('is-baking');
    await wait(2200);
    if (me !== screen) return;
    board.classList.remove('is-baking');
    state.baked++;
    state.mine = { n, base, tops: on };
    save();
    sfx('win');
    happy({ cuts: even(n), base, tops: on });
    Crab.visit('cheer', SAY['yum' + (1 + state.baked % 3)]);
    const fresh = [];
    if (state.baked >= 3) award('pp_maker', fresh);
    if (fresh.length) setTimeout(() => toast(fresh), 1200);
    baking = false;
    again.hidden = false;
  });
  const again = button('New pizza', 'is-plain', () => { if (baking) return; on = {}; again.hidden = true; visitor(T.pick(PEOPLE)); draw(); act('idle'); });
  again.hidden = true;
  foot.append(bake, again);
  body.append(toppings, board, foot, label, cuts);
  if (bases.length > 1) body.append(sauce);
  run.task.append(head, body);
  draw();
  Crab.say(SAY.maker);
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => { if (run) showHome(); else location.href = '/'; });
function firstGrade() {
  const asked = params.get('grade');
  if (GRADES.some(g => g.id === asked)) return asked;
  const band = params.get('band') || (() => { try { return localStorage.getItem('ck_band'); } catch (e) { return null; } })();
  const saved = GRADES.find(g => g.id === store.get('crabcake_pp_grade_v1', null));
  if (saved && (!band || band === saved.band)) return saved.id;
  return band === 'band_3' ? 'grade_3' : 'grade_1';
}
grade = firstGrade();
showSound();
showHome(true);
if (typeof CrabcakeAvatar !== 'undefined') CrabcakeAvatar.injectHUD(document.getElementById('pp-avatar-hud'), { size: 48, showPet: false });
window.PizzaGame = { startShift, get run() { return run; } }; // for docs/pizza-pier-source checks
})();
