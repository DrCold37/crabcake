/* Sprout Garden: plant a seed, find out what it needs each day and watch it grow.
   Plants, jobs and words come from plants.js, picture sizes from art.js. How it works: docs/sprout-garden.md */
(function () {
'use strict';
const P = SproutPlants, { NEEDS, TOOLS, TOOLBOX, PARTS, TEXT, DEPTH, PLANTS, FRIENDS, tall, shuffle } = P, SIZES = SproutArt;
const ART = '/assets/clay/sprout/', V = '?v=1';
const pic = name => ART + name + '.webp' + V;
const GRADES = [
  { id: 'grade_1', label: 'Grade 1', band: 'band_2' },
  { id: 'grade_2', label: 'Grade 2', band: 'band_2' },
  { id: 'grade_3', label: 'Grade 3', band: 'band_3' }
];
const BADGES = {
  sg_first:   { em: '🌱', name: 'First Sprout', desc: 'Grow your first plant in Sprout Garden' },
  sg_perfect: { em: '👍', name: 'Green Thumb', desc: 'Grow a plant with no mistakes' },
  sg_water:   { em: '💧', name: 'Water Wizard', desc: 'Pour just the right amount of water 10 times' },
  sg_bee:     { em: '🐝', name: 'Busy Bee', desc: 'Help 5 plants get their pollen' },
  sg_friends: { em: '🐞', name: 'Garden Friends', desc: 'Bring 6 animal friends to your garden' },
  sg_band_2:  { em: '🥈', name: 'Ages 6–8 Gardener', desc: 'Grow every plant in Grade 1 and Grade 2' },
  sg_band_3:  { em: '🥇', name: 'Ages 8–9 Gardener', desc: 'Grow every plant in Grade 3' },
  cg_fan: { em: '🦀', name: 'Crabcake Fan', desc: 'Play 5 different games' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_returning: { em: '🔁', name: 'Coming Back', desc: 'Play on 3 different days' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
/* What the game itself says; the rest is in plants.js */
const SAY = {
  choose: 'Pick a plant to grow.', yes: 'Yes!', nope: 'Not quite.',
  done: 'Your plant is all grown up! Great gardening!', friend: 'Look! A new friend moved into your garden!', all: 'Wow! Every plant in this garden is all grown up!'
};
const CAPTAIN = {
  hello: 'Welcome to Sprout Garden! Let’s grow something!',
  silly: ['I planted a cookie once. Nothing came up!', 'Do you like my gardening hat?', 'Careful, that worm is my dance teacher!']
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
const PROGRESS = 'crabcake_sg_progress_v1';
const state = Object.assign({ stars: {}, water: 0, bee: 0 }, store.get(PROGRESS, {}));
const save = () => store.set(PROGRESS, state);
const starsOf = k => state.stars[k] || 0;
const grownCount = () => Object.keys(PLANTS).filter(starsOf).length;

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
let soundOn = store.get('crabcake_sg_sound_v1', true) !== false;
const OWN = ['music-soft', 'pour-soft', 'rain-soft', 'grow', 'dig'];
const clips = {};
const clip = n => clips[n] || (clips[n] = new Audio(OWN.includes(n) ? ART + 'audio/' + n + '.mp3' + V : '/assets/clay/habitat/audio/' + n + '.mp3'));
function sfx(n) {
  if (!soundOn) return;
  const a = clip(n).cloneNode();
  a.volume = .5;
  a.play().catch(() => {});
}
/* a sound that goes on until it is stopped: pouring, rain */
function loop(n, on, loud) {
  const a = clip(n);
  a.loop = true; a.volume = loud || 1;
  if (on && soundOn && !document.hidden) a.play().catch(() => {}); else a.pause();
}
/* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
const LOUD = 1;
function music() {
  const m = clip('music-soft');
  m.loop = true; m.volume = LOUD;
  if (soundOn && !document.hidden) m.play().catch(() => {}); else m.pause();
}
document.addEventListener('voicetalk', e => { clip('music-soft').volume = e.detail ? LOUD * .4 : LOUD; });
document.addEventListener('visibilitychange', () => { music(); loop('pour-soft', false); loop('rain-soft', raining()); });
addEventListener('pointerup', () => { if (clip('music-soft').paused) music(); });
function showSound() {
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', soundOn);
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  store.set('crabcake_sg_sound_v1', soundOn);
  showSound(); music(); loop('rain-soft', raining());
  if (!soundOn) Crab.hush();
});
Crab.setup({ game: 'sprout', muted: () => !soundOn, seat: () => document.querySelector('.sg-say img'), lines: CAPTAIN, voice: 'sprout' });

/* ---------- helpers ---------- */
const SPEAKER = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  if (tag === 'button') n.type = 'button';
  return n;
}
function img(name, alt, cls) {
  const i = el('img', cls);
  i.src = pic(name); i.alt = alt || ''; i.draggable = false;
  return i;
}
function replay(n, cls) { n.classList.remove(cls); void n.getBoundingClientRect(); n.classList.add(cls); }
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 250) : ms));
const starRow = (n, cls) => [0, 1, 2].map(i => '<i class="sg-star ' + (cls || '') + (i < n ? ' on' : '') + '" style="--d:' + (.25 + i * .3) + 's"></i>').join('');
const inView = n => requestAnimationFrame(() => n.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));

/* The child's own avatar is the gardener */
let kid = null;
function showKid(box, move, seconds) {
  if (kid) { kid.destroy(); kid = null; }
  if (typeof CrabcakeAvatar === 'undefined' || !CrabcakeAvatar.mount) return;
  kid = CrabcakeAvatar.mount(box, { pet: false, gear: { hat: 'safari' } });
  if (move) kid.play(move, seconds);
}
const act = (move, seconds, next) => { if (kid) kid.play(move, seconds, next); };

/* ---------- the plant: a picture cut into slices, so its stem really bends, droops and sways ---------- */
const TINTS = { dry: 'rgba(196,160,84,.42)', hungry: 'rgba(250,226,60,.5)', shade: 'rgba(238,240,170,.42)', cold: 'rgba(190,226,255,.5)' };
const MOODS = { // bend, squash and sway for a tall plant and for a bushy one
  fine: { tall: [0, 1, .035], bush: [0, 1, .022] }, dry: { tall: [1.15, .92, .015], bush: [.35, .72, .01] },
  hungry: { tall: [.3, .97, .02], bush: [.08, .92, .015] }, shade: { tall: [-.6, .97, .02], bush: [-.4, .95, .015] },
  cold: { tall: [.25, .95, .05], bush: [.1, .9, .035] }, wind: { tall: [.75, .97, .2], bush: [.4, .95, .13] }
};
function plantView(canvas, key) {
  const plant = PLANTS[key], ctx = canvas.getContext('2d'), pics = {}, tinted = {};
  let now = { bend: 0, squash: 1, sway: .03 }, goal = now, mood = 'fine', look = 0, size = 0, stage = 0, old = 0, mix = 1, alive = true, last = 0, queued = false;
  const load = n => pics[n] || (pics[n] = new Promise(ok => { const i = new Image(); i.onload = () => { i.ready = true; pics['i' + n] = i; ok(i); }; i.onerror = () => ok(null); i.src = pic(key + '-' + n); }));
  // small plants are drawn a little bigger than life, so they can be seen
  const height = l => { const s = SIZES[key], n = Math.floor(l), tall = i => Math.pow(s[i][1], .75), a = tall(n - 1); return n < 4 ? a + (tall(n) - a) * (l - n) * .7 : a; };
  function painted(n) {
    const i = pics['i' + n], tint = TINTS[mood];
    if (!i || !tint) return i;
    const id = n + mood;
    if (tinted[id]) return tinted[id];
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = i.naturalWidth; c.height = i.naturalHeight;
    g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height);
    return tinted[id] = c;
  }
  function draw(time) {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!stage || !size) return;
    if (mix < 1 && old) paint(old, 1 - mix, time, dpr, W, H);
    paint(stage, mix < 1 && old ? mix : 1, time, dpr, W, H);
  }
  function paint(n, alpha, time, dpr, W, H) {
    const source = painted(n), s = SIZES[key][n - 1];
    if (!source) return;
    const iw = source.naturalWidth || source.width, ih = source.naturalHeight || source.height;
    // the tallest picture fills most of the height, unless it would be too wide
    const k = Math.min(H * (plant.shape === 'tall' ? .94 : .74), W * .9 / Math.max(...SIZES[key].map(x => x[0])));
    const tallNow = Math.min(k * size, H * .97), wide = tallNow * iw / ih, slices = 36, step = tallNow * now.squash / slices;
    const swing = Math.sin(time / 900) * now.sway + Math.sin(time / 370) * now.sway * .3;
    let x = W / 2, y = H;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < slices; i++) {
      const up = (i + .5) / slices, turn = (now.bend + swing) * Math.pow(up, 1.6), sn = Math.sin(turn), cs = Math.max(.12, Math.cos(turn));
      const top = ih * (1 - (i + 1) / slices), over = i ? step * .06 : 0;
      ctx.setTransform(dpr, 0, -sn * dpr, cs * dpr, x * dpr, y * dpr);
      ctx.drawImage(source, 0, top, iw, ih / slices, -wide * s[2], -step, wide, step + over);
      x += sn * step; y -= cs * step;
    }
    ctx.globalAlpha = 1;
  }
  function frame(t) {
    if (!alive || !canvas.isConnected) { alive = false; return; }
    const dt = Math.min(.05, (t - last) / 1000 || .016);
    last = t;
    const ease = 1 - Math.pow(.02, dt);
    ['bend', 'squash', 'sway'].forEach(p => { now[p] += (goal[p] - now[p]) * ease; });
    const want = look ? height(look) : 0;
    size += (want - size) * (1 - Math.pow(.06, dt));
    if (mix < 1) mix = Math.min(1, mix + dt * 1.6);
    draw(t);
    requestAnimationFrame(frame);
  }
  function still() { // for children who ask for less motion
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; now = { ...goal }; size = look ? height(look) : 0; mix = 1; draw(0); });
  }
  addEventListener('resize', () => { if (alive && calm.matches) still(); });
  if (!calm.matches) requestAnimationFrame(frame);
  return {
    async grow(l) {
      const n = Math.floor(l);
      if (l === look) return;
      if (n) await load(n);
      if (n < 4) load(n + 1);
      if (n !== stage) { old = stage; stage = n; mix = old ? 0 : 1; }
      look = l;
      if (calm.matches) still();
    },
    feel(m) {
      mood = TINTS[m] ? m : 'fine';
      const [bend, squash, sway] = (MOODS[m] || MOODS.fine)[plant.shape];
      goal = { bend, squash, sway };
      if (calm.matches) still();
    }
  };
}

/* ---------- start screen: the garden, the plants and the friends ---------- */
function showHome(first) {
  screen++;
  run = null;
  Crab.hush(); loop('rain-soft', false); loop('pour-soft', false);
  dots.hidden = true;
  backBtn.textContent = 'Home';
  const page = el('div', 'sg-home');
  const yard = el('section', 'sg-yard');
  yard.setAttribute('aria-label', 'Your garden');
  yard.innerHTML = '<div class="sg-sky"></div><h1>Sprout Garden</h1><div class="sg-kid" data-crab-clear aria-hidden="true"></div><div class="sg-beds"></div><div class="sg-soil"></div><div class="sg-friends"></div>';
  const beds = yard.querySelector('.sg-beds'), friends = yard.querySelector('.sg-friends');
  const wrap = el('div', 'cc-wrap');
  const choose = el('fieldset', 'sg-grades');
  choose.append(el('legend', '', 'What grade are you in?'));
  GRADES.forEach(g => {
    const b = el('button', 'cc-btn cc-pop is-plain', g.label);
    b.setAttribute('aria-pressed', g.id === grade);
    b.addEventListener('click', () => {
      grade = g.id;
      store.set('crabcake_sg_grade_v1', grade);
      sfx('pop');
      choose.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      fill();
    });
    choose.append(b);
  });
  const packets = el('div', 'sg-packets');
  function fill() {
    beds.replaceChildren(); friends.replaceChildren(); packets.replaceChildren();
    const keys = P.list(grade), next = keys.find(k => !starsOf(k));
    keys.forEach((k, i) => {
      const s = starsOf(k), plot = el('div', 'sg-plot' + (s ? '' : ' is-empty'));
      const size = SIZES[k][3];
      plot.append(s ? img(k + '-4', PLANTS[k].title) : img('sign', 'Nothing planted yet'));
      if (s) plot.style.setProperty('--tall', PLANTS[k].shape === 'tall' ? 1 : .62);
      plot.style.setProperty('--sway', (-i * 1.3) + 's');
      if (s) plot.style.setProperty('--shift', (50 - size[2] * 100) + '%');
      beds.append(plot);
      const b = el('button', 'cc-card cc-pop sg-packet' + (k === next ? ' is-next' : ''));
      b.append(img(k + '-4'), el('b', '', PLANTS[k].name), el('span', 'sg-row', starRow(s, 'mini')));
      b.lastChild.setAttribute('role', 'img');
      b.lastChild.setAttribute('aria-label', s + ' of 3 stars');
      b.addEventListener('click', () => { sfx('pop'); start(k); });
      packets.append(b);
      if (s) friends.append(friendPic(PLANTS[k].friend, i));
    });
  }
  function friendPic(f, i) {
    const x = img('friend-' + f, FRIENDS[f][0], 'sg-friend');
    x.style.setProperty('--at', [31, 55, 79][i] + '%');
    x.style.setProperty('--d', i * -.7 + 's');
    return x;
  }
  fill();

  const book = el('section', 'sg-book');
  book.append(el('h2', 'cc-heading', 'Garden friends'), el('p', '', 'Grow a plant and a new friend moves in. Tap a friend to hear about it.'));
  const shelf = el('div', 'sg-shelf'), says = el('p', 'sg-fact');
  says.hidden = true;
  Object.keys(PLANTS).forEach(k => {
    const f = PLANTS[k].friend, met = starsOf(k), b = el('button', 'sg-pal' + (met ? '' : ' is-new'));
    b.append(img('friend-' + f), el('span', '', met ? FRIENDS[f][0] : 'Grow: ' + PLANTS[k].name));
    b.addEventListener('click', () => {
      if (!met) { grade = PLANTS[k].grade; store.set('crabcake_sg_grade_v1', grade); start(k); return; }
      sfx('pop');
      replay(b, 'cc-squish');
      finleySays(says, FRIENDS[f][1]);
      says.hidden = false;
      inView(says);
      Crab.say({ fact: FRIENDS[f][1] });
    });
    shelf.append(b);
  });
  book.append(shelf, says);
  wrap.append(el('p', 'sg-lead', 'You are the gardener! Plant a seed, give it what it needs and watch it grow.'), choose, packets, book);
  page.append(yard, wrap);
  app.replaceChildren(page);
  scrollTo(0, 0);
  showKid(yard.querySelector('.sg-kid'), 'wave', 4);
  if (first) Crab.hello(); else Crab.say(SAY.choose);
}
function finleySays(box, text) {
  box.innerHTML = '<img src="/assets/clay/sidekick/still.webp" alt="Finley the fish says" onerror="this.remove()"><span>' + text + '</span>';
}

/* ---------- growing one plant ---------- */
const raining = () => !!run && run.weather === 'rain';
function start(key) {
  const me = ++screen, plant = PLANTS[key];
  run = { key, plant, step: -1, slips: 0, weather: 'sun' };
  backBtn.textContent = 'Garden';
  dots.hidden = false;
  dots.setAttribute('role', 'img');
  const play = el('div', 'sg-play');
  play.innerHTML = '<section class="sg-stage" aria-label="Your garden bed"><div class="sg-sky"></div><i class="sg-sun"></i><div class="sg-clouds"></div><div class="sg-night"></div>' +
    '<div class="sg-kid" data-crab-clear aria-hidden="true"></div><canvas class="sg-plant" role="img"></canvas><div class="sg-soil"><i class="sg-dry"></i><i class="sg-wet"></i></div><img class="sg-roots" alt="" hidden><div class="sg-props"></div><div class="sg-rain" aria-hidden="true"></div><b class="sg-day" hidden></b></section>';
  run.stage = play.firstChild;
  run.props = run.stage.querySelector('.sg-props');
  run.task = el('section', 'sg-task');
  play.append(run.task);
  app.replaceChildren(play);
  document.querySelectorAll('.crab-pal').forEach(c => c.classList.remove('is-in', 'has-words')); // his hello belongs to the garden page
  scrollTo(0, 0);
  run.sun = run.stage.querySelector('.sg-sun');
  run.sun.append(img('sun'));
  run.stage.querySelector('.sg-clouds').append(img('cloud'), img('cloud'));
  run.view = plantView(run.stage.querySelector('.sg-plant'), key);
  run.stage.querySelector('.sg-plant').setAttribute('aria-label', plant.title);
  showKid(run.stage.querySelector('.sg-kid'), 'wave', 2);
  weather('happy');
  next();
  return me;
}
function next() {
  run.step++;
  const { jobs, look } = run.plant, all = jobs.length, j = jobs[run.step];
  dots.innerHTML = jobs.map((x, i) => '<i class="sg-dot' + (i < run.step ? ' done' : i === run.step ? ' now' : '') + '"></i>').join('');
  dots.setAttribute('aria-label', 'Job ' + Math.min(run.step + 1, all) + ' of ' + all);
  run.props.replaceChildren();
  grow(look[run.step]);
  if (!j) return finish();
  act('think');
  if (j.day) newDay(j.day);
  weather(j.need || 'happy');
  JOBS[j.type](j);
}
function grow(l) {
  const before = run.look || 0;
  run.look = l;
  run.view.grow(l);
  if (l > before && before) sfx('grow');
  const r = run.stage.querySelector('.sg-roots'), own = run.key === 'carrot';
  r.hidden = !l;
  if (!l) return;
  const n = own ? (l < 2 ? 1 : l < 4 ? 2 : 3) : l < 2 ? 1 : l < 3 ? 2 : 3;
  const src = pic((own ? 'carrot-root-' : 'roots-') + n);
  if (r.getAttribute('src') !== src) r.src = src;
  r.style.setProperty('--r', [.5, .5, .74, 1][n] + (l % 1) * .2);
  r.classList.toggle('is-carrot', own);
}
/* a new day: the sun comes up and the label changes */
function newDay(label) {
  const d = run.stage.querySelector('.sg-day');
  d.hidden = false;
  d.textContent = label;
  replay(d, 'cc-squish');
  replay(run.stage.querySelector('.sg-night'), 'is-passing');
  replay(run.sun, 'is-rising');
}
/* everything a child can see of today's need */
function weather(need) {
  const s = run.stage;
  run.weather = need === 'rain' ? 'rain' : need === 'cold' ? 'cold' : need === 'wind' ? 'wind' : 'sun';
  s.dataset.weather = run.weather;
  s.style.setProperty('--dry', need === 'dry' ? 1 : 0);
  s.style.setProperty('--wet', need === 'rain' ? 1 : need === 'dry' ? 0 : .35);
  run.view.feel(need);
  loop('rain-soft', raining(), .6);
  const prop = (name, cls, alt) => { const i = img(name, alt, cls); run.props.append(i); return i; };
  if (need === 'shade') prop('umbrella', 'sg-umbrella', 'A beach umbrella over the plant');
  if (need === 'weeds') [16, 34, 66, 84].forEach((x, i) => { const w = prop('weed', 'sg-weed', 'A weed'); w.style.left = x + '%'; w.style.setProperty('--d', i * -.4 + 's'); });
  if (need === 'bugs') for (let i = 0; i < 7; i++) { const b = el('i', 'sg-bug'); b.style.cssText = 'left:' + (50 + (i % 2 ? 1.6 : -1.6)) + '%;bottom:' + (4 + i * 4.2) + 'cqh'; run.props.append(b); }
  if (need === 'guest') prop('friend-caterpillar', 'sg-guest', 'A monarch caterpillar');
  if (need === 'cold') { const t = el('b', 'sg-cold', '0°C'); run.props.append(t); }
}

/* The Captain asks, the child answers, the note says how it went */
function ask(say, hint) {
  const me = screen, step = run.step;
  let now = [].concat(say), misses = 0;
  const head = el('div', 'sg-say', '<img src="' + Crab.art('still') + '" alt="">');
  const h = el('h2', '', now.join(' '));
  h.tabIndex = -1;
  const read = el('button', 'cc-btn is-second is-round', SPEAKER);
  read.setAttribute('aria-label', 'Read it to me');
  read.addEventListener('click', () => Crab.say(now));
  head.append(h, read);
  const body = el('div', 'sg-body'), note = el('div', 'sg-note');
  run.task.replaceChildren(head, body, note);
  run.task.scrollTop = 0;
  h.focus({ preventScroll: true });
  Crab.say(now);
  function tell(kind, word, parts) {
    note.className = 'sg-note ' + kind;
    note.innerHTML = '<b>' + word + '</b><span>' + parts.join(' ') + '</span>';
    live.textContent = note.textContent;
    if (kind === 'good') { Crab.right(); Crab.say(parts); } else Crab.say([word, ...parts]);
    inView(note);
  }
  return {
    body,
    get misses() { return misses; },
    here: () => me === screen && run && run.step === step,
    ask(s) { now = [].concat(s); h.textContent = now.join(' '); note.className = 'sg-note'; note.textContent = ''; Crab.say(now); },
    good(text) { sfx('right'); act('cheer', 1.8); tell('good', SAY.yes, [].concat(text)); },
    oops(text) { misses++; run.slips++; sfx('wrong'); act('oops', 1.6, 'think'); tell('oops', Crab.line('no') || SAY.nope, [text || hint]); },
    /* the job is finished */
    done(text) {
      this.good(text);
      const last = step === run.plant.jobs.length - 1, after = run.plant.jobs[step + 1];
      const b = el('button', 'cc-btn cc-pop sg-next', last ? 'All done!' : after.type === 'care' ? 'Next day' : 'Next');
      b.addEventListener('click', () => { if (this.here()) { Crab.hush(); next(); } }, { once: true });
      body.append(b);
      inView(b);
    }
  };
}

/* ---------- the kinds of jobs ---------- */
const JOBS = {
  /* what does the plant need today? */
  care(j) {
    const n = NEEDS[j.need], easy = run.plant.grade === 'grade_1';
    const t = ask(easy ? [n.clue, TEXT.need] : [TEXT.need, TEXT.look], n.clue);
    const box = el('div', 'sg-tools');
    TOOLBOX[run.plant.grade].forEach(id => {
      const b = el('button', 'cc-btn cc-pop is-plain sg-tool');
      b.dataset.tool = id;
      b.append(img('tool-' + id), el('span', '', TOOLS[id]));
      b.addEventListener('click', () => {
        if (id !== n.tool) {
          b.disabled = true;
          replay(b, 'cc-shake');
          t.oops();
          if (t.misses >= 2) box.querySelector('[data-tool=' + n.tool + ']').classList.add('glow');
          return;
        }
        box.remove();
        HELP[id](t, () => { if (t.here()) { better(j.need); t.done(n.why); } }, j.need);
      });
      box.append(b);
    });
    t.body.append(box);
  },

  /* pull the seed down to the depth on the packet */
  sow(j) {
    const t = ask([DEPTH[j.depth], TEXT.sow]);
    const MAX = 8, board = el('div', 'sg-depth');
    let cm = 5;
    board.innerHTML = '<div class="sg-packet-note">' + '<b>' + run.plant.name + '</b><span>' + (j.depth ? j.depth + ' cm deep' : 'On top') + '</span></div><div class="sg-ground"><div class="sg-ruler" aria-hidden="true">' +
      Array.from({ length: MAX + 1 }, (x, i) => '<i style="--n:' + i + '">' + i + '</i>').join('') + '</div></div>';
    board.firstChild.prepend(img(run.key + '-4'));
    const ground = board.lastChild, hole = el('div', 'sg-hole'), seed = el('div', 'sg-seed');
    seed.append(img('seed-' + run.key, 'The seed'));
    seed.tabIndex = 0;
    seed.setAttribute('role', 'slider');
    seed.setAttribute('aria-label', 'Depth of the seed in centimetres');
    seed.setAttribute('aria-valuemin', 0); seed.setAttribute('aria-valuemax', MAX);
    ground.append(hole, seed);
    const set = n => { n = Math.max(0, Math.min(MAX, n)); if (n !== cm) sfx('pop'); cm = n; ground.style.setProperty('--cm', cm); seed.setAttribute('aria-valuenow', cm); };
    set(cm);
    const at = e => { const r = ground.getBoundingClientRect(), top = r.height * .16, unit = r.height * .78 / MAX; set(Math.round((e.clientY - r.top - top) / unit)); };
    let held = false, closed = false;
    ground.addEventListener('pointerdown', e => { if (closed) return; held = true; ground.setPointerCapture(e.pointerId); at(e); });
    ground.addEventListener('pointermove', e => { if (held) at(e); });
    ['pointerup', 'pointercancel'].forEach(x => ground.addEventListener(x, () => { held = false; }));
    seed.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && !closed) { e.preventDefault(); set(cm + d); } });
    const ok = el('button', 'cc-btn cc-pop', 'Plant it');
    ok.addEventListener('click', async () => {
      if (cm !== j.depth) { replay(ground, 'cc-shake'); t.oops(cm < j.depth ? TEXT.deeper : TEXT.higher); return; }
      closed = true;
      ok.remove();
      sfx('dig');
      board.classList.add('is-planted');
      act('stir', 2);
      t.good(TEXT.tucked);
      await wait(2600);
      if (!t.here()) return;
      board.remove();
      sprout(t);
    });
    t.body.append(board, ok);
  },

  /* tap the part that does the job */
  parts(j) {
    const lab = j.lab, asks = j.ask.map(p => PARTS[p]);
    let i = 0;
    const t = ask(asks[0].ask);
    const key = lab ? 'lab' : run.key, spots = SproutArt.spots[key], board = el('div', 'sg-parts' + (lab ? ' is-lab' : ''));
    board.setAttribute('data-crab-clear', '');
    const box = el('div', 'sg-whole');
    box.style.setProperty('--ratio', spots.ratio);
    box.append(img(lab ? 'flower-lab' : run.key + '-whole', lab ? 'The inside of a flower' : run.plant.title));
    shuffle(Object.keys(spots.at)).forEach(id => {
      const [x, y] = spots.at[id], b = el('button', 'sg-spot');
      b.dataset.part = id;
      b.style.left = x + '%'; b.style.top = y + '%';
      b.setAttribute('aria-label', PARTS[id].name);
      b.addEventListener('click', async () => {
        if (i >= asks.length || b.classList.contains('is-known')) return;
        const want = j.ask[i];
        if (id !== want) { replay(b, 'cc-shake'); t.oops(PARTS[id].is); return; }
        b.classList.add('is-known');
        b.innerHTML = '<span>' + PARTS[id].name + '</span>';
        i++;
        if (i === asks.length) { t.done(PARTS[id].is); return; }
        const me = i;
        t.good(PARTS[id].is);
        await wait(3000);
        if (t.here() && me === i) t.ask(asks[i].ask);
      });
      box.append(b);
    });
    board.append(box);
    t.body.append(board);
  },

  /* read the plant's height from the ruler */
  ruler(j) {
    const t = ask(TEXT.ruler, TEXT.rulerHint), MAX = 18, board = el('div', 'sg-measure');
    let marks = '';
    for (let c = 0; c <= MAX; c++) marks += '<i style="--n:' + c + '"' + (c % 2 ? ' class="is-odd"' : '') + '>' + (c % 2 || c === MAX ? '' : c) + '</i>';
    board.style.setProperty('--max', MAX);
    board.style.setProperty('--cm', j.cm);
    board.innerHTML = '<div class="sg-stick" role="img" aria-label="A ruler in centimetres. The plant reaches ' + j.cm + '.">' + marks + '<em>cm</em></div>';
    board.append(img(run.key + '-' + Math.max(1, Math.floor(run.look)), run.plant.title));
    const line = el('u', 'sg-line');
    board.append(line);
    t.body.append(board);
    choices(t, shuffle(P.rulerOptions(j.cm)).map(v => ({ v, text: v + ' cm' })), j.cm, null, () => { board.classList.add('is-read'); t.done(tall(j.cm)); }, () => { if (t.misses >= 2) board.classList.add('is-read'); });
  },

  /* a question with picture answers */
  pick(j) {
    const t = ask(j.q, j.hint);
    const list = shuffle(j.options.map(([p, label], v) => ({ v, text: label, art: p })));
    choices(t, list, 0, null, () => {
      if (!j.sows && !j.grows) { t.done(j.yes); return; }
      act('stir', 2);
      if (j.sows && run.plant.jobs[run.step + 1].type !== 'sow') { t.good(j.yes); const me = t; wait(4200).then(() => { if (me.here()) { t.body.replaceChildren(); sprout(t); } }); return; }
      sfx('dig');
      grow(run.plant.look[run.step + 1]);
      t.done(j.yes);
    });
  },

  /* carry pollen: the bee, or the wind, follows the finger from flower to flower */
  bee(j) {
    const art = j.wind ? 'gust' : 'bee', t = ask(j.wind ? TEXT.gust : TEXT.bee), board = el('div', 'sg-board sg-meadow');
    board.setAttribute('data-crab-clear', '');
    const flyer = img(art, j.wind ? 'The wind' : 'A bee', 'sg-flyer'), spots = shuffle([[15, 30], [39, 18], [64, 27], [86, 20], [22, 73], [48, 62], [75, 70]]).slice(0, 6);
    let left = spots.length, to = [50, 88], at = [50, 88], going = null, closed = false;
    const flowers = spots.map(([x, y], i) => {
      const b = el('button', 'sg-bloom');
      b.style.cssText = 'left:' + x + '%;top:' + y + '%;--d:' + i * -.5 + 's';
      b.setAttribute('aria-label', j.wind ? 'Cone ' + (i + 1) : 'Flower ' + (i + 1));
      b.append(img('bloom-' + j.art));
      b.addEventListener('click', () => { to = [x, y]; going = b; if (calm.matches) { at = to; place(); visit(b); } });
      board.append(b);
      return { b, x, y };
    });
    function visit(b) {
      if (closed || b.classList.contains('is-done')) return;
      b.classList.add('is-done');
      sfx('pop');
      const puff = el('i', 'sg-puff');
      b.append(puff);
      flyer.classList.add('has-pollen');
      left--;
      if (left) return;
      closed = true;
      flowers.forEach(f => f.b.classList.add('is-happy'));
      state.bee++; save();
      sfx('grow');
      if (!j.wind) grow(run.plant.look[run.step + 1]);
      t.done(j.wind ? TEXT.gustDone : TEXT.beeDone);
    }
    const place = () => { flyer.style.left = at[0] + '%'; flyer.style.top = at[1] + '%'; };
    const point = e => { const r = board.getBoundingClientRect(); to = [Math.max(3, Math.min(97, (e.clientX - r.left) / r.width * 100)), Math.max(3, Math.min(97, (e.clientY - r.top) / r.height * 100))]; };
    let down = false;
    board.addEventListener('pointerdown', e => { down = true; point(e); });
    board.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') point(e); });
    ['pointerup', 'pointercancel'].forEach(x => board.addEventListener(x, () => { down = false; }));
    board.append(flyer);
    place();
    t.body.append(board);
    let last = 0;
    (function fly(now) {
      if (!t.here() || !board.isConnected) return;
      const dt = Math.min(.05, (now - last) / 1000 || .016), r = board.getBoundingClientRect(), k = 1 - Math.pow(.012, dt);
      last = now;
      if (Math.abs(to[0] - at[0]) > .6) flyer.style.scale = to[0] < at[0] ? '-1 1' : '1 1';
      at = [at[0] + (to[0] - at[0]) * k, at[1] + (to[1] - at[1]) * k];
      place();
      flowers.forEach(f => { if (Math.hypot((f.x - at[0]) * r.width / 100, (f.y - at[1]) * r.height / 100) < 34) visit(f.b); });
      requestAnimationFrame(fly);
    })(0);
  },

  /* pick what is ripe */
  harvest(j) {
    const t = ask(j.say, TEXT.unripe), many = Array.isArray(j.ripe), board = el('div', 'sg-board sg-leaves'), basket = el('div', 'sg-basket');
    board.setAttribute('data-crab-clear', '');
    basket.append(img('basket', 'Your basket'), el('b', '', '0'));
    const ripe = many ? [...j.ripe, ...j.ripe] : Array(5).fill(j.ripe), all = shuffle([...ripe, ...(j.raw ? Array(3).fill(j.raw) : [])]);
    let got = 0;
    const places = [[13, 27], [38, 22], [63, 28], [87, 23], [13, 72], [38, 67], [63, 72], [87, 68]];
    all.forEach((k, i) => {
      const [x, y] = places[i], b = el('button', 'sg-fruit' + (k === j.raw ? ' is-raw' : ''));
      b.style.cssText = 'left:' + x + '%;top:' + y + '%;--d:' + i * -.6 + 's';
      b.dataset.ripe = k !== j.raw;
      b.append(img('fruit-' + k, k.replace('-green', ', not ripe')));
      b.addEventListener('click', () => {
        if (b.classList.contains('is-picked')) return;
        if (k === j.raw) { replay(b, 'cc-shake'); t.oops(); return; }
        b.classList.add('is-picked');
        sfx('pop');
        basket.lastChild.textContent = ++got;
        replay(basket, 'cc-squish');
        if (got === ripe.length) { act('dance', 3); t.done(TEXT.picked); }
      });
      board.append(b);
    });
    t.body.append(board, basket);
  },

  /* pull up the carrots: drag up, or tap a few times */
  pull() {
    const t = ask(TEXT.tug), board = el('div', 'sg-board sg-row-bed');
    board.setAttribute('data-crab-clear', '');
    let left = 3;
    [20, 50, 80].forEach((x, i) => {
      const b = el('button', 'sg-carrot');
      b.style.left = x + '%';
      b.setAttribute('aria-label', 'Carrot ' + (i + 1));
      b.append(img('carrot-whole'));
      let up = 0, from = null;
      const show = () => b.style.setProperty('--up', up);
      const pop = () => {
        if (b.classList.contains('is-out')) return;
        b.classList.add('is-out');
        sfx('dig');
        if (!--left) { act('dance', 3); t.done(TEXT.tugged); }
      };
      b.addEventListener('pointerdown', e => { from = e.clientY + up * 60; b.setPointerCapture(e.pointerId); });
      b.addEventListener('pointermove', e => { if (from == null) return; up = Math.max(0, Math.min(1, (from - e.clientY) / 60)); show(); if (up >= 1) { from = null; pop(); } });
      ['pointerup', 'pointercancel'].forEach(z => b.addEventListener(z, () => { from = null; }));
      b.addEventListener('click', () => { up = Math.min(1, up + .34); show(); if (up >= 1) pop(); });
      board.append(b);
    });
    board.append(el('div', 'sg-front'));
    t.body.append(board);
  },

  /* the life cycle, from seed to new seeds */
  order(j) {
    const t = ask(TEXT.order, TEXT.orderHint), ring = el('div', 'sg-ring'), cards = el('div', 'sg-cards');
    const names = { seed: 'Seed', 1: 'Sprout', 2: 'Young plant', 3: run.key === 'sunflower' ? 'Bud' : 'Flowers', 4: { bean: 'Pods with seeds', sunflower: 'Flower with seeds', carrot: 'Big carrot root' }[run.key] };
    const art = s => s === 'seed' ? 'seed-' + run.key : s === 4 && run.key === 'carrot' ? 'carrot-whole' : run.key + '-' + s;
    ring.style.setProperty('--n', j.steps.length);
    j.steps.forEach((s, i) => ring.append(el('div', 'sg-slot', '<b>' + (i + 1) + '</b>')));
    let at = 0, mixed = shuffle(j.steps);
    while (mixed[0] === 'seed') mixed = shuffle(j.steps);
    mixed.forEach(s => {
      const b = el('button', 'cc-btn cc-pop is-plain sg-step');
      b.dataset.step = s;
      b.append(img(art(s)), el('span', '', names[s]));
      b.addEventListener('click', () => {
        if (s !== j.steps[at]) { replay(b, 'cc-shake'); t.oops(); return; }
        const slot = ring.children[at++];
        slot.replaceChildren(...b.childNodes);
        slot.classList.add('is-full', 'cc-squish');
        b.remove();
        sfx('pop');
        if (at === j.steps.length) { cards.remove(); ring.classList.add('is-done'); t.done(TEXT[j.done || 'orderDone']); }
      });
      cards.append(b);
    });
    t.body.append(ring, cards);
  }
};

/* Pick one of a few answers */
function choices(t, list, right, wrongText, done, slip) {
  const row = el('div', 'sg-choices' + (list[0].art ? ' has-art' : ''));
  row.style.setProperty('--n', list.length);
  let closed = false;
  list.forEach(o => {
    const b = el('button', 'cc-btn cc-pop is-second');
    b.dataset.v = o.v;
    if (o.art) {
      const i = img('pick-' + o.art);
      b.append(i, el('span', '', o.text));
    } else b.textContent = o.text;
    b.addEventListener('click', () => {
      if (closed) return;
      if (o.v !== right) { b.disabled = true; replay(b, 'cc-shake'); t.oops(wrongText); if (slip) slip(); return; }
      closed = true;
      row.querySelectorAll('button').forEach(x => { x.classList.toggle('is-no', x !== b); if (x !== b) x.disabled = true; });
      b.classList.add('is-yes', 'cc-squish');
      done();
    });
    row.append(b);
  });
  t.body.append(row);
}

/* Nights pass under the soil until the sprout comes up */
async function sprout(t) {
  t.ask(TEXT.sprout);
  t.body.append(el('div', 'sg-hero'));
  const r = run.stage.querySelector('.sg-roots');
  run.stage.style.setProperty('--wet', .5);
  replay(run.stage.querySelector('.sg-night'), 'is-passing');
  await wait(1200);
  if (!t.here()) return;
  r.src = pic((run.key === 'carrot' ? 'carrot-root-' : 'roots-') + 1);
  r.style.setProperty('--r', .5);
  r.classList.toggle('is-carrot', run.key === 'carrot');
  r.hidden = false;
  replay(r, 'is-growing');
  await wait(1700);
  if (!t.here()) return;
  grow(1);
  sfx('grow');
  act('cheer', 2);
  t.body.replaceChildren();
  const b = el('button', 'cc-btn cc-pop sg-next', 'Next day');
  b.addEventListener('click', () => { if (t.here()) { Crab.hush(); next(); } }, { once: true });
  t.body.append(b);
  inView(b);
}

/* the need is met: the plant perks up */
function better(need) {
  run.stage.style.setProperty('--dry', 0);
  if (need !== 'rain') run.stage.style.setProperty('--wet', .5);
  run.view.feel('fine');
  if (need !== 'rain' && need !== 'happy') sfx('grow');
}

/* What each tool does. done() is called when the plant has what it needs. */
const HELP = {
  wait(t, done) { act('idle', 1); done(); },
  light(t, done) {
    run.props.querySelector('.sg-umbrella').classList.add('is-away');
    act('jump', 1);
    done();
  },
  compost(t, done) { fly('tool-compost', 'is-tipping', done, 1500); },
  blanket(t, done) { const b = img('blanket', 'A blanket over the plant', 'sg-blanket'); run.props.append(b); act('stir', 1.4); wait(900).then(done); },
  ladybug(t, done) {
    const l = img('friend-ladybug', 'A ladybug', 'sg-lady');
    run.props.append(l);
    const bugs = [...run.props.querySelectorAll('.sg-bug')];
    bugs.forEach((b, i) => setTimeout(() => { b.classList.add('is-gone'); if (i % 2 === 0) sfx('pop'); }, calm.matches ? 0 : 500 + i * 260));
    wait(2500).then(done);
  },
  stake(t, done) { run.stage.querySelector('.sg-plant').before(img('stake', 'A stake', 'sg-stake')); /* behind the plant, and it stays */ sfx('dig'); act('stir', 1.2); wait(900).then(done); },
  weed(t, done) {
    t.ask(TEXT.pull);
    let left = 0;
    run.props.querySelectorAll('.sg-weed').forEach(w => {
      left++;
      const b = el('button', 'sg-weed-btn');
      b.style.left = w.style.left;
      b.setAttribute('aria-label', 'Pull this weed');
      w.classList.remove('sg-weed'); w.style.left = '';
      b.append(w);
      run.props.append(b);
      b.addEventListener('click', () => {
        if (b.classList.contains('is-out')) return;
        b.classList.add('is-out');
        b.disabled = true;
        sfx('dig');
        act('toss', .8, 'think');
        if (!--left) wait(500).then(done);
      });
    });
    inView(run.stage);
  },
  /* hold to pour; let go in the green part */
  water(t, done) {
    t.ask(TEXT.pour);
    const LOW = 55, HIGH = 82, box = el('div', 'sg-pour'), gauge = el('div', 'sg-gauge', '<i></i><u></u>'), b = el('button', 'cc-btn cc-pop sg-hold');
    b.append(img('tool-water'), el('span', '', 'Hold to pour'));
    gauge.style.setProperty('--low', LOW + '%'); gauge.style.setProperty('--high', HIGH + '%');
    gauge.setAttribute('role', 'meter'); gauge.setAttribute('aria-label', 'Water in the soil'); gauge.setAttribute('aria-valuemin', 0); gauge.setAttribute('aria-valuemax', 100);
    box.append(b, gauge);
    t.body.append(box);
    const can = img('tool-water', '', 'sg-can'), drops = el('i', 'sg-drops');
    run.props.append(can, drops);
    let level = 14, pouring = false, closed = false, last = 0, tapped = 0;
    const show = () => {
      gauge.style.setProperty('--level', level + '%');
      gauge.setAttribute('aria-valuenow', Math.round(level));
      run.stage.style.setProperty('--wet', level / 100);
      run.stage.style.setProperty('--dry', Math.max(0, 1 - level / LOW));
    };
    show();
    const flood = () => { stop(true); replay(gauge, 'cc-shake'); t.oops(TEXT.flood); closed = true; const me = setInterval(() => { level -= 1.2; show(); if (level <= HIGH - 30 || !t.here()) { clearInterval(me); closed = false; } }, 40); };
    function tick(now) {
      if (!pouring || !t.here()) return;
      level += Math.min(50, now - last) / 1000 * 30;
      last = now;
      show();
      if (level >= 97) { flood(); return; }
      requestAnimationFrame(tick);
    }
    const go = () => { if (closed || pouring) return; pouring = true; last = performance.now(); tapped = last; can.classList.add('is-on'); drops.classList.add('is-on'); loop('pour-soft', true); requestAnimationFrame(tick); };
    function stop(quiet) {
      if (!pouring) return;
      pouring = false;
      can.classList.remove('is-on'); drops.classList.remove('is-on'); loop('pour-soft', false);
      if (quiet || closed) return;
      if (performance.now() - tapped < 200) { level += 7; show(); } // a tap pours a splash
      if (level > HIGH) flood();
      else if (level >= LOW) { closed = true; b.disabled = true; can.classList.add('is-gone'); state.water++; save(); done(); box.remove(); }
      else if (performance.now() - tapped > 700) t.ask(TEXT.more);
    }
    b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); go(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(x => b.addEventListener(x, () => stop()));
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); go(); } });
    b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } });
    b.addEventListener('blur', () => stop());
  }
};
function fly(name, cls, done, ms) {
  const i = img(name, '', 'sg-fly ' + cls);
  run.props.append(i);
  act('stir', 1.4);
  wait(ms).then(() => { i.remove(); done(); });
}

/* ---------- fully grown ---------- */
function finish() {
  screen++;
  const { key, plant, slips } = run, stars = slips <= 1 ? 3 : slips <= 4 ? 2 : 1, before = starsOf(key);
  weather('happy');
  state.stars[key] = Math.max(stars, before);
  save();

  // the same rules for shared badges as the other games
  const plays = store.get('crabcake_plays_v1', {}), fresh = [];
  plays.sproutgarden = (plays.sproutgarden || 0) + 1;
  plays._total = (plays._total || 0) + 1;
  store.set('crabcake_plays_v1', plays);
  const full = g => P.list(g).every(starsOf);
  award('sg_first', fresh);
  if (!slips) award('sg_perfect', fresh);
  if (state.water >= 10) award('sg_water', fresh);
  if (state.bee >= 5) award('sg_bee', fresh);
  if (grownCount() >= 6) award('sg_friends', fresh);
  if (full('grade_1') && full('grade_2')) award('sg_band_2', fresh);
  if (full('grade_3')) award('sg_band_3', fresh);
  if (Object.keys(plays).filter(k => k !== '_total' && plays[k] > 0).length >= 5) award('cg_fan', fresh);
  if (plays._total >= 10) award('cg_dedicated', fresh);
  if (new Date().getHours() < 8) award('cg_earlybird', fresh);
  const days = store.get('crabcake_days_v1', []), today = new Date().toDateString();
  if (!days.includes(today)) { days.push(today); store.set('crabcake_days_v1', days); }
  if (days.length >= 3) award('cg_returning', fresh);
  if (Object.keys(store.get('crabcake_badges_v1', {})).length >= 10) award('cg_collector', fresh);

  sfx('win');
  const pal = FRIENDS[plant.friend][0], later = P.list(grade).find(k => !starsOf(k));
  const title = !later && !before ? SAY.all : SAY.done;
  const f = img('friend-' + plant.friend, pal, 'sg-newpal');
  run.props.append(f);
  const box = el('div', 'sg-body sg-done', '<h2 tabindex="-1">' + title + '</h2><div class="sg-stars" role="img" aria-label="' + stars + ' of 3 stars">' + starRow(stars) + '</div>');
  if (!before) { const n = el('p', 'sg-met'); n.append(img('friend-' + plant.friend), el('span', '', 'New garden friend: <b>' + pal + '</b>')); box.append(n); }
  const fact = el('p', 'sg-fact');
  finleySays(fact, plant.fact);
  box.append(fact);
  const btns = el('div', 'sg-btns');
  const add = (label, cls, fn) => { const b = el('button', 'cc-btn cc-pop ' + cls, label); b.addEventListener('click', () => { Crab.hush(); fn(); }); btns.append(b); };
  if (later) add('Grow a ' + PLANTS[later].title.toLowerCase().replace(/three sisters/, 'Three Sisters'), '', () => start(later));
  add('See my garden', later ? 'is-second' : '', () => showHome());
  add('Grow it again', 'is-plain', () => start(key));
  box.append(btns);
  run.task.replaceChildren(box);
  run.task.scrollTop = 0;
  act('dance');
  box.querySelector('h2').focus({ preventScroll: true });
  Crab.visit('cheer', before ? title : [title, SAY.friend]).then(ok => { if (ok !== false && run && box.isConnected) Crab.say({ fact: plant.fact }); });
  if (fresh.length) setTimeout(() => toast(fresh), 1400);
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => { if (run) showHome(); else location.href = '/'; });
function firstGrade() {
  const asked = params.get('grade');
  if (GRADES.some(g => g.id === asked)) return asked;
  const band = params.get('band') || (() => { try { return localStorage.getItem('ck_band'); } catch (e) { return null; } })();
  const saved = GRADES.find(g => g.id === store.get('crabcake_sg_grade_v1', null));
  if (saved && (!band || band === saved.band)) return saved.id;
  return band === 'band_3' ? 'grade_3' : 'grade_1';
}
grade = firstGrade();
showSound();
showHome(true);
if (typeof CrabcakeAvatar !== 'undefined') CrabcakeAvatar.injectHUD(document.getElementById('sg-avatar-hud'), { size: 48, showPet: false });
window.SproutGame = { SAY, CAPTAIN, start, jump(key, step) { start(key); run.step = step - 1; next(); }, get run() { return run; } }; // for the checks in docs/sprout-source
})();
