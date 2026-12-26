/* Space Crab: fly a rocket around the solar system and try something out at every stop.
   Words and facts: data/space-crab.json. The activities at each stop: games/space-crab-play.js.
   How to change things: docs/space-crab.md */
(function () {
'use strict';

const ART = '/assets/clay/space/', SOUNDS = '/assets/clay/habitat/audio/';
const BADGES = {
  sx_first:   { em: '🚀', name: 'Blast Off', desc: 'Get your first space sticker' },
  sx_moon:    { em: '🌙', name: 'Moon Jumper', desc: 'Jump for stars on the Moon' },
  sx_all:     { em: '🪐', name: 'Solar System Star', desc: 'Get all 10 space stickers' },
  sx_order:   { em: '☀️', name: 'Planet Parade', desc: 'Put all 8 planets in order with no wrong answers' },
  sx_mystery: { em: '🔭', name: 'Planet Detective', desc: 'Get three stars in Mystery Planet' },
  sx_dust:    { em: '🌟', name: 'Star Catcher', desc: 'Catch 200 stars with your rocket' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
/* Where each stop is on the map, in % of the view, and how big: [x, y, size]. Not to scale. */
const WIDE = { sun: [4, 50, 44], mercury: [20, 30, 8], venus: [27, 66, 12], earth: [38, 34, 13], moon: [46.5, 15, 6.5], mars: [46, 70, 10], jupiter: [59, 42, 25], saturn: [73, 74, 19], uranus: [83, 30, 14], neptune: [93.5, 60, 13.5] };
const TALL = { sun: [10, 11, 44], mercury: [45, 11, 10], venus: [71, 12, 15], earth: [77, 45, 16], moon: [83, 30, 8.5], mars: [52, 35, 12], jupiter: [23, 51.5, 29], saturn: [62, 65, 24], uranus: [20, 84, 17], neptune: [80, 85, 17] };
const TRAILS = [
  { id: 'fire', name: 'Fire', need: 0 }, { id: 'bubbles', name: 'Bubbles', need: 40 },
  { id: 'hearts', name: 'Hearts', need: 100 }, { id: 'rainbow', name: 'Rainbow', need: 200 }
];
const SPEAKER = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

const app = document.getElementById('app');
const backBtn = document.getElementById('backBtn');
const gameName = document.getElementById('gameName');
const soundBtn = document.getElementById('soundBtn');
const dots = document.getElementById('dots');
const live = document.getElementById('live');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let D = null;
let screen = 0;            // goes up on every screen change, so late timers can tell they are stale
let onMap = true;

/* ---------- saving ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } }
};
const PROGRESS = 'crabcake_sx_progress_v1';     // { stickers: {mars: 3}, order: 0, mystery: 0, dust: 0, trail: 'fire', at: 'earth' }
const progress = () => Object.assign({ stickers: {}, order: 0, mystery: 0, dust: 0, trail: 'fire', at: 'earth' }, store.get(PROGRESS, {}));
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
/* a finished visit or planet game counts as one play */
function played(ids) {
  const fresh = [], plays = store.get('crabcake_plays_v1', {});
  plays.spacecrab = (plays.spacecrab || 0) + 1;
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
let soundOn = store.get('crabcake_sx_sound_v1', true) !== false;
const clips = {};
let loop = null;
const clip = url => clips[url] || (clips[url] = new Audio(url));
const OWN = { blast: .4, star: .4, bump: .5, beep: .35, wind: .5, boing: .45 };
function sfx(name) {
  if (!soundOn) return;
  const a = clip((OWN[name] ? ART + 'audio/' : SOUNDS) + name + '.mp3').cloneNode();
  a.volume = OWN[name] || .6;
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
// browsers only allow sound after a tap
addEventListener('pointerup', () => { if (soundOn && loop && loop.audio.paused) loop.audio.play().catch(() => {}); });
document.addEventListener('voicetalk', e => { if (loop) loop.audio.volume = loop.volume * (e.detail ? .4 : 1); });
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
  store.set('crabcake_sx_sound_v1', soundOn);
  showSound();
  if (!soundOn) { Crab.hush(); if (loop) loop.audio.pause(); }
  else if (loop) loop.audio.play().catch(() => {});
});
Crab.setup({
  game: 'space', voice: 'space', v: 1, muted: () => !soundOn, seat: () => document.querySelector('.sx-say img'),
  lines: {
    hello: 'Helmet on! Let’s explore space!',
    silly: ['Do you like my space suit?', 'I’m floating! Wheee!', 'Is the Moon made of cheese? I’ll go check!']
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
const stop = id => D.stops.find(s => s.id === id);
const pic = id => ART + id + '.webp';
const starsFor = mistakes => mistakes < 1 ? 3 : mistakes <= 2 ? 2 : 1;
const starRow = (n, big) => '<span class="sx-stars' + (big ? ' big' : '') + '" role="img" aria-label="' + n + ' of 3 stars">' +
  [0, 1, 2].map(i => '<i class="' + (i < n ? 'on' : '') + '" style="--d:' + (.3 + i * .3) + 's"></i>').join('') + '</span>';

/* The child's own avatar is the pilot, lent a space suit for the trip. The game plays the same without it. */
const hasAvatar = typeof CrabcakeAvatar !== 'undefined';
const suit = () => Object.assign({}, CrabcakeAvatar.load(), { costume: 'astronaut', hat: 'helmet' });
let kid = null;
function showKid(box, own) {
  if (kid) kid.destroy();
  kid = null;
  if (!box) return;
  if (!hasAvatar) { box.remove(); return; }
  kid = CrabcakeAvatar.mount(box, { pet: false, state: own ? undefined : suit() });
}
const act = (move, seconds) => { if (kid) kid.play(move, seconds); };

/* Every screen has two halves: a picture to play in, and a panel where the Captain talks */
function open(cls, back) {
  screen++;
  Crab.hush();
  dots.hidden = true;
  onMap = back === 'Home';
  gameName.hidden = !onMap;
  backBtn.textContent = back;
  const view = el('section', 'sx-view'), panel = el('section', 'sx-panel');
  const both = el('div', 'sx-play ' + cls);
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
  const say = el('div', 'sx-say', '<img src="' + Crab.art('still') + '" alt="">');
  const h = el('h2', text.length > 70 ? 'is-long' : '', text);
  h.tabIndex = -1;
  const read = el('button', 'cc-btn is-second is-round', SPEAKER);
  read.setAttribute('aria-label', 'Read it to me');
  const body = el('div', 'sx-body'), note = el('div', 'sx-note');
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
    body, speak, show,
    /* list: [{ node, text }] */
    choices(list) { choices = list; },
    tell(kind, word, msg) {
      round++;
      note.className = 'sx-note ' + kind;
      note.dataset.crabClear = '';   // the Captain and Finley don't stand on it
      note.innerHTML = '<b>' + word + '</b>';
      note.append(el('span', '', msg));
      live.textContent = word + ' ' + msg;
    },
    /* a right answer: a cheer, then Finley tells more */
    good(fact, word) {
      choices = [];
      asked = { fact };
      t.tell('good', word || 'Yes!', fact);
      sfx('right');
      act('cheer', 2.4);
      Crab.right();
      Crab.say({ fact });
    },
    oops(msg, more) {
      t.tell('oops', 'Oops!', msg);
      show();
      sfx('wrong');
      act('oops', 2);
      Crab.wrong();
      if (more) Crab.say(more);
    },
    change(words) { h.textContent = asked = words; h.className = words.length > 70 ? 'is-long' : ''; live.textContent = words; },
    clear() { note.className = 'sx-note'; note.textContent = ''; delete note.dataset.crabClear; },
    next(label, fn) {
      const b = button(label, 'sx-next', () => { Crab.hush(); fn(); });
      body.append(b);
      show();
      return b;
    }
  };
  if (!opts.quiet) queueMicrotask(() => speak(opts.first));
  return t;
}
/* One right answer among a few. done() gets the number of wrong tries. */
function choose(t, options, { pictures, right, done }) {
  let wrong = 0;
  const row = el('div', 'sx-choices' + (pictures ? ' has-pictures' : ''));
  const list = shuffle(options.map((o, i) => ({ o, ok: !i }))).map(({ o, ok }) => {
    const b = button((pictures ? '<img src="' + pic(o.toLowerCase()) + '" alt="">' : '') + '<span>' + o + '</span>', pictures ? 'is-plain' : 'is-second', () => {
      if (row.classList.contains('is-done')) return;
      if (!ok) {
        wrong++;
        b.disabled = true;
        again(b, 'cc-shake');
        t.oops(D.talk.try);
        return;
      }
      row.classList.add('is-done');
      b.classList.add('is-right');
      again(b, 'cc-squish');
      t.good(right);
      done(wrong);
    });
    row.append(b);
    return { node: b, text: /^\d+$/.test(o) ? NUMBERS[o] : o + (pictures ? '!' : '.') };
  });
  t.body.append(row);
  t.choices(list);
}
const NUMBERS = ['', 'One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!', 'Seven!', 'Eight!', 'Nine!', 'Ten!', 'Eleven!'];

/* ---------- home: the solar system ---------- */
let greeted = false;
function showHome() {
  const { view, panel } = open('is-map', 'Home');
  const p = progress(), done = Object.keys(p.stickers).length;
  playLoop(ART + 'audio/music-soft.mp3', 1);
  const next = D.stops.find(s => !p.stickers[s.id]);
  let chosen = null, away = false;
  const map = el('div', 'sx-map'), nodes = {};
  D.stops.forEach(s => {
    const b = el('button', 'sx-stop is-' + s.id + (p.stickers[s.id] ? ' is-done' : '') + (s === next && done ? ' is-next' : ''),
      '<img src="' + pic(s.id) + '" alt=""><span>' + s.name + '</span>');
    b.setAttribute('aria-label', s.name + (p.stickers[s.id] ? ', visited' : ''));
    b.addEventListener('click', () => pickStop(s));
    nodes[s.id] = b;
    map.append(b);
  });
  const ship = el('div', 'sx-ship', '<img src="' + pic('rocket') + '" alt=""><i></i>');
  if (hasAvatar) CrabcakeAvatar.still({ view: 'head', height: 128 }).then(c => ship.querySelector('i').append(c)).catch(() => {});
  map.append(ship);
  view.append(map);
  const layout = () => {
    const spots = map.clientHeight > map.clientWidth * .95 ? TALL : WIDE;
    map.classList.toggle('is-tall', spots === TALL);
    D.stops.forEach(s => {
      const [x, y, size] = spots[s.id];
      nodes[s.id].style.cssText = 'left:' + x + '%;top:' + y + '%;--size:' + size + (spots === TALL ? 'cqw' : 'cqmin');
    });
    // the rocket hovers above its planet, or beside the Moon, whose name is on top
    const [x, y] = spots[p.at], tall = spots === TALL, moon = p.at === 'moon';
    ship.style.left = moon ? (tall ? 64 : 56) + '%' : Math.min(88, Math.max(12, x)) + '%';
    ship.style.top = moon ? y + (tall ? -1 : -3) + '%' : 'calc(' + y + '% - ' + (tall ? 9 : 10) + 'cqmin)';
  };
  new ResizeObserver(layout).observe(map);
  layout();

  const t = ask(panel, !done ? D.talk.first : done === D.stops.length ? D.talk.all : D.talk.pick, { quiet: true });
  if (!greeted) { greeted = true; Crab.hello(); }
  t.speak();
  const card = el('div', 'sx-go');
  const top = el('div', 'sx-top', '<div class="sx-kid" aria-hidden="true"></div>');
  const log = el('button', 'sx-logbook', '<b>My space log</b><span>' + done + ' of ' + D.stops.length + ' stickers</span><span>' + p.dust + ' stars caught</span>');
  log.addEventListener('click', () => { sfx('pop'); showLog(); });
  top.append(log);
  const games = el('div', 'sx-games');
  games.append(
    button('Planet order', 'is-second', () => { sfx('pop'); planetOrder(); }),
    button('Mystery planet', 'is-second', () => { sfx('pop'); mysteryPlanet(); }));
  if (hasAvatar && !CrabcakeAvatar.isCustomised()) games.append(el('a', 'cc-btn cc-pop is-plain', 'Make your avatar'));
  const link = games.querySelector('a');
  if (link) link.href = '/avatar.html?from=' + encodeURIComponent(location.pathname);
  t.body.append(card, top, games);
  panel.querySelector('.sx-note').remove();
  showKid(top.querySelector('.sx-kid'));
  act('wave', 3);

  function pickStop(s) {
    if (away) return;
    if (chosen === s) return blast(s);
    sfx('pop');
    if (chosen) nodes[chosen.id].classList.remove('is-up');
    chosen = s;
    nodes[s.id].classList.add('is-up');
    card.replaceChildren(el('strong', '', s.name), el('em', '', s.kind));
    if (p.stickers[s.id]) card.insertAdjacentHTML('beforeend', starRow(p.stickers[s.id]));
    card.append(button('Blast off!', '', () => blast(s)));
    again(card, 'cc-squish');
    live.textContent = s.name + '. ' + s.kind;
    Crab.say([s.name + '!', s.kind + '!']);
    requestAnimationFrame(() => card.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
  }
  function blast(s) {
    if (away) return;
    away = true;
    Crab.hush();
    sfx('blast');
    if (calm.matches) visit(s.id); else fly(s.id);
  }
}

/* ---------- the flight ---------- */
function fly(id) {
  const { view, panel, me } = open('is-flight', 'Map');
  panel.remove();
  const before = progress().stickers[id], seen = Object.keys(progress().stickers).length;
  const count = el('div', 'sx-count', '<img src="' + pic('star') + '" alt=""><b>0</b>');
  const land = button('Land now', 'is-plain sx-land', () => { Crab.hush(); arrive(); });
  let over = false;
  const flight = SpacePlay.flight(view, {
    pic, sfx, to: id, trail: progress().trail, rocks: Math.min(1, .35 + seen * .08), seconds: before ? 16 : 22,
    caught(n) { count.lastChild.textContent = n; again(count, 'cc-squish'); sfx('star'); },
    nearly() { Crab.say(D.talk.land); },
    done: arrive
  });
  view.append(count, land);
  if (!seen || Math.random() < .35) Crab.say(D.talk.fly);
  if (hasAvatar) CrabcakeAvatar.still({ view: 'head', height: 256 }).then(c => { flight.face = c; }).catch(() => {});
  function arrive() {
    if (over || me !== screen) return;
    over = true;
    const p = save(s => { s.dust += flight.stars; });
    if (p.dust >= 200) { const fresh = []; award('sx_dust', fresh); if (fresh.length) setTimeout(() => toast(fresh), 600); }
    visit(id);
  }
}

/* ---------- visiting a stop: hello, try it out, a question, a sticker ---------- */
function visit(id) {
  const { view, panel, me } = open('is-visit is-' + id, 'Map');
  const s = stop(id);
  let mistakes = 0;
  save(x => { x.at = id; });
  const scene = SpacePlay.stage(view);
  scene.show(SpacePlay.portrait({ pic, id }));
  view.append(el('div', 'sx-sign', s.name));
  setDots(0, 3);
  hello();

  function hello() {
    const t = ask(panel, s.hello, { quiet: true });
    t.body.append(el('div', 'sx-kid'));
    showKid(t.body.firstChild);
    act('wave', 3);
    t.tell('fact', 'Finley says', s.story);
    Crab.say([s.hello, { fact: s.story }]);
    t.next('Let’s try it!', tryIt);
  }

  function tryIt() {
    setDots(1, 3);
    let at = 0;
    const t = ask(panel, s.tasks[0], { quiet: true });
    const pads = el('div', 'sx-pads'), corner = el('div', 'sx-kid');
    t.body.append(corner, pads);
    showKid(corner, s.play === 'spin');
    act('think', 3);
    t.speak();
    const game = SpacePlay.plays[s.play]({
      pic, sfx, calm: calm.matches, suit: hasAvatar ? suit() : null, corner, act,
      /* big buttons that do the same as playing in the picture: [label, name, while held or once, fn] */
      pads(list) {
        scene.held.length = 0;
        pads.replaceChildren(...list.map(([label, name, hold, fn]) => {
          const b = button(label, name ? 'is-second sx-pad' : 'is-second sx-wide', e => { if (!hold || e.detail === 0) fn(e.detail === 0 && hold ? .25 : 0); });
          if (name) b.setAttribute('aria-label', name);
          if (hold) {
            b.classList.add('is-hold');
            const off = () => { b.held = false; };
            b.addEventListener('pointerdown', e => { b.held = true; try { b.setPointerCapture(e.pointerId); } catch { /* fine without */ } });
            ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(k => b.addEventListener(k, off));
            b.addEventListener('contextmenu', e => e.preventDefault());
            scene.held.push(dt => { if (b.held && b.isConnected) fn(dt); });
          }
          return b;
        }));
      },
      count(n) { live.textContent = n; Crab.quick(NUMBERS[n]); },
      cheer() { sfx('right'); act('cheer', 1.6); },
      /* one part is done; returns true while there is another */
      step() {
        if (me !== screen) return false;
        if (++at < s.tasks.length) {
          sfx('right');
          act('cheer', 1.6);
          Crab.right();
          t.change(s.tasks[at]);
          t.speak();
          return true;
        }
        pads.remove();
        if (s.count) return howMany();
        t.good(s.done, ['clouds', 'fit', 'rings'].includes(s.play) ? 'Wow!' : 'Hooray!');
        t.next('Next', quiz);
        return false;
      }
    });
    scene.show(game);
  }

  function howMany() {
    const t = ask(panel, s.count, { quiet: true });
    t.body.append(el('div', 'sx-kid'));
    showKid(t.body.firstChild);
    act('think', 4);
    choose(t, ['4', '2', '8'], { right: s.done, done: wrong => { mistakes += wrong; t.next('Next', quiz); } });
    t.speak();
    return false;
  }

  function quiz() {
    setDots(2, 3);
    scene.show(SpacePlay.portrait({ pic, id }));
    const t = ask(panel, s.q, { quiet: true });
    t.body.append(el('div', 'sx-kid'));
    showKid(t.body.firstChild);
    act('think', 4);
    choose(t, s.options, { pictures: s.pictures, right: s.why, done: wrong => { mistakes += wrong; t.next('Get my sticker!', sticker); } });
    t.speak();
  }

  function sticker() {
    dots.hidden = true;
    const stars = starsFor(mistakes), first = !progress().stickers[id];
    const p = save(x => { x.stickers[id] = Math.max(stars, x.stickers[id] || 0); });
    const all = Object.keys(p.stickers).length === D.stops.length;
    played(['sx_first', ...(id === 'moon' ? ['sx_moon'] : []), ...(all ? ['sx_all'] : [])]);
    const words = all && first ? D.talk.all : 'You got the ' + s.name.replace(/^The /, '') + ' sticker!';
    const t = ask(panel, words, { quiet: true });
    const row = el('div', 'sx-top', '<div class="sx-kid"></div>');
    row.append(el('div', 'sx-sticker is-new', '<img src="' + pic(id) + '" alt=""><b>' + s.name + '</b>' + starRow(stars, true)));
    t.body.append(row);
    showKid(row.firstChild);
    act(all ? 'dance' : 'cheer', 4);
    sfx('win');
    t.tell('fact', 'One more thing', s.extra);
    Crab.win();
    Crab.say([words, { fact: s.extra }]);
    t.next('Fly on!', showHome);
  }
}

/* ---------- the space log: stickers and rocket trails ---------- */
function showLog() {
  const { view, panel } = open('is-book', 'Map');
  const p = progress(), done = Object.keys(p.stickers).length;
  const book = el('div', 'sx-book');
  D.stops.forEach(s => {
    const n = p.stickers[s.id];
    book.append(el('div', 'sx-sticker' + (n ? '' : ' is-empty'), '<img src="' + pic(s.id) + '" alt=""><b>' + s.name + '</b>' + (n ? starRow(n) : '')));
  });
  view.append(book);
  const t = ask(panel, done === D.stops.length ? D.talk.all : done ? D.talk.log : D.talk.logEmpty, { quiet: true });
  Crab.say([done === D.stops.length ? D.talk.all : done ? D.talk.log : D.talk.logEmpty, D.talk.trails]);
  const box = el('div', 'sx-trails', '<h3>Rocket trails</h3>');
  TRAILS.forEach(x => {
    const open = p.dust >= x.need;
    const b = el('button', 'sx-trail is-' + x.id + (p.trail === x.id ? ' is-on' : ''), '<i></i><b>' + x.name + '</b><span>' + (open ? (p.trail === x.id ? 'On your rocket' : 'Use this') : p.dust + ' of ' + x.need + ' stars') + '</span>');
    b.disabled = !open;
    b.setAttribute('aria-pressed', p.trail === x.id);
    b.addEventListener('click', () => { sfx('pop'); save(s => { s.trail = x.id; }); p.trail = x.id;
      box.querySelectorAll('.sx-trail').forEach((n, i) => { const on = TRAILS[i].id === x.id; n.classList.toggle('is-on', on); n.setAttribute('aria-pressed', on); if (!n.disabled) n.lastChild.textContent = on ? 'On your rocket' : 'Use this'; }); });
    box.append(b);
  });
  t.body.append(box);
  t.next('Back to the map', showHome);
}

/* ---------- planet order ---------- */
function planetOrder() {
  const { view, panel } = open('is-order', 'Map');
  let at = 0, mistakes = 0, misses = 0;
  const lane = el('div', 'sx-lane', '<img class="sx-lane-sun" src="' + pic('sun') + '" alt="The Sun">');
  const slots = PLANETS.map((id, i) => { const n = el('div', 'sx-slot', '<b>' + (i + 1) + '</b>'); lane.append(n); return n; });
  view.append(lane);
  slots[0].classList.add('is-now');
  const t = ask(panel, D.talk.order1);
  const tray = el('div', 'sx-tray');
  t.body.append(el('div', 'sx-kid'), tray);
  showKid(t.body.firstChild);
  act('think', 4);
  shuffle(PLANETS).forEach(id => {
    const b = el('button', 'sx-chip', '<img src="' + pic(id) + '" alt=""><span>' + stop(id).name + '</span>');
    b.dataset.id = id;
    b.addEventListener('click', () => {
      if (id !== PLANETS[at]) {
        mistakes++;
        again(b, 'cc-shake');
        t.oops(D.talk.try);
        if (++misses > 1) tray.querySelector('[data-id=' + PLANETS[at] + ']').classList.add('is-hint');
        return;
      }
      misses = 0;
      b.remove();
      t.clear();
      slots[at].classList.remove('is-now');
      slots[at].classList.add('is-full');
      slots[at].append(el('img'), el('span', '', stop(id).name));
      slots[at].querySelector('img').src = pic(id);
      slots[at].querySelector('img').alt = '';
      sfx('pop');
      act('cheer', 1);
      at++;
      if (at < 8) {
        slots[at].classList.add('is-now');
        t.change(D.talk.orderNext);
        Crab.say([stop(id).name + '!', D.talk.orderNext]);
        return;
      }
      const stars = starsFor(mistakes);
      save(s => { s.order = Math.max(stars, s.order); });
      played(mistakes ? [] : ['sx_order']);
      finish(panel, D.talk.orderDone, stars, planetOrder, D.talk.orderHelp);
    });
    tray.append(b);
  });
}

/* ---------- mystery planet ---------- */
function mysteryPlanet() {
  const { view, panel, me } = open('is-mystery', 'Map');
  const rounds = shuffle(PLANETS).slice(0, 5);
  let at = 0, wrong = 0, t = null, busy = true, given = 0, list = null, right = 0;
  const board = el('div', 'sx-board'), cards = {};
  PLANETS.forEach(id => {
    const b = el('button', 'sx-guess', '<img src="' + pic(id) + '" alt=""><span>' + stop(id).name + '</span>');
    b.addEventListener('click', () => guess(id));
    cards[id] = b;
    board.append(b);
  });
  view.append(board);
  turn();

  function turn() {
    if (at === rounds.length) {
      const stars = right >= 4 ? 3 : right >= 2 ? 2 : 1;       // planets found without a wrong guess
      save(s => { s.mystery = Math.max(stars, s.mystery); });
      played(stars === 3 ? ['sx_mystery'] : []);
      return finish(panel, D.talk.mysteryDone, stars, mysteryPlanet);
    }
    setDots(at, rounds.length);
    Object.values(cards).forEach(b => { b.disabled = false; b.classList.remove('is-right'); });
    wrong = given = 0;
    busy = false;
    t = ask(panel, D.talk.mystery, { quiet: true });
    list = el('ol', 'sx-clues');
    const more = button('Another clue', 'is-second sx-more', () => { sfx('pop'); clue(); });
    t.body.append(list, el('div', 'sx-kid'), more);
    showKid(t.body.querySelector('.sx-kid'));
    act('think', 5);
    clue(true);
  }
  function clue(first) {
    const all = D.mystery[rounds[at]];
    if (given >= all.length) return;
    const words = all[given++];
    const n = el('li', '', words);
    list.append(n);
    live.textContent = words;
    if (given === all.length) t.body.querySelector('.sx-more').remove();
    Crab.say(first ? (at ? words : [D.talk.mystery, words]) : words);
  }
  function guess(id) {
    if (busy || me !== screen) return;
    const answer = rounds[at];
    if (id !== answer) {
      wrong++;
      cards[id].disabled = true;
      again(cards[id], 'cc-shake');
      const more = given < D.mystery[answer].length;
      t.oops(more ? D.talk.clue : D.talk.try);
      if (more) { Crab.say(D.talk.clue).then(() => { if (!busy && me === screen && answer === rounds[at]) clue(); }); }
      return;
    }
    busy = true;
    if (!wrong) right++;
    Object.entries(cards).forEach(([k, b]) => { b.disabled = k !== id; });
    cards[id].classList.add('is-right');
    again(cards[id], 'cc-squish');
    t.tell('good', 'Yes!', 'It’s ' + stop(id).name + '!');
    sfx('right');
    act('cheer', 2);
    Crab.right();
    Crab.say(stop(id).name + '!');
    const m = t.body.querySelector('.sx-more');
    if (m) m.remove();
    at++;
    t.next(at < rounds.length ? 'Next planet' : 'Finish', turn);
  }
}

function finish(panel, words, stars, replay, extra) {
  dots.hidden = true;
  const t = ask(panel, words, { quiet: true });
  t.body.append(el('div', 'sx-kid'), el('div', '', starRow(stars, true)));
  showKid(t.body.firstChild);
  act('dance', 5);
  sfx('win');
  if (extra) t.tell('fact', 'Captain’s trick', extra);
  Crab.win();
  Crab.say([words, extra]);
  const row = el('div', 'sx-games');
  row.append(button('Play again', 'is-second', () => { Crab.hush(); replay(); }), button('Back to the map', '', showHome));
  t.body.append(row);
  t.show();
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => { if (onMap) location.href = '/'; else { sfx('pop'); showHome(); } });
showSound();
fetch('/data/space-crab.json?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { D = data; showHome(); })
  .catch(() => { document.getElementById('loading').textContent = 'The rocket can’t take off. Check your internet, then reload the page.'; });
})();
