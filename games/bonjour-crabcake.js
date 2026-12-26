/* Bonjour, Crabcake!: first French words and phrases with a French-speaking friend.
   Words, sentences and talk: data/bonjour.json. The friend's recordings: assets/bonjour/voice/,
   looked up by their French text in voice.json. The Captain reads the English and Finley the facts
   (js/crab.js). Notes on changing things: docs/bonjour.md */
(function () {
'use strict';

const ART = '/assets/bonjour/', VOICE = ART + 'voice/', SOUNDS = '/assets/clay/habitat/audio/';
const DATA = '/data/bonjour.json?v=1', VOICES = VOICE + 'voice.json?v=1';
const BADGES = {
  bj_first:   { em: '👋', name: 'Bonjour!', desc: 'Finish your first French place' },
  bj_perfect: { em: '👂', name: 'Sharp Listener', desc: 'Finish a French place with no mistakes' },
  bj_cafe:    { em: '🍪', name: 'Café Star', desc: 'Get three stars in the French café' },
  bj_all:     { em: '⚜️', name: 'French Explorer', desc: 'Visit all eight places in the French village' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_returning: { em: '🔁', name: 'Coming Back', desc: 'Play on 3 different days' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
const svg = d => '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">' + d + '</svg>';
const SPEAKER = svg('<path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>');

const app = document.getElementById('app');
const backBtn = document.getElementById('backBtn');
const gameName = document.getElementById('gameName');
const soundBtn = document.getElementById('soundBtn');
const dots = document.getElementById('dots');
const live = document.getElementById('live');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let D = null;
let screen = 0;       // goes up on every screen change, so late timers can tell they are stale
let atHome = true;

/* ---------- saving ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } }
};
const PROGRESS = 'crabcake_bj_progress_v1', SOUND = 'crabcake_bj_sound_v1';     // { stops: { quai: 3 }, cafe: 0 }
const progress = () => Object.assign({ stops: {}, cafe: 0 }, store.get(PROGRESS, {}));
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
/* a finished place or café round counts as one play */
function played(ids) {
  const fresh = [], plays = store.get('crabcake_plays_v1', {});
  plays.bonjour = (plays.bonjour || 0) + 1;
  plays._total = (plays._total || 0) + 1;
  store.set('crabcake_plays_v1', plays);
  ids.forEach(id => award(id, fresh));
  if (new Date().getHours() < 8) award('cg_earlybird', fresh);
  if (plays._total >= 10) award('cg_dedicated', fresh);
  const days = store.get('crabcake_days_v1', []), today = new Date().toDateString();
  if (!days.includes(today)) { days.push(today); store.set('crabcake_days_v1', days); }
  if (days.length >= 3) award('cg_returning', fresh);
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
let soundOn = store.get(SOUND, true) !== false;
const clips = {};
const clip = url => clips[url] || (clips[url] = new Audio(url));
function sfx(name) {
  if (!soundOn) return;
  const a = clip(SOUNDS + name + '.mp3').cloneNode();
  a.volume = .45;
  a.play().catch(() => {});
}
/* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
const music = new Audio(ART + 'music-soft.mp3');
music.loop = true;
music.preload = 'none';
const MUSIC = 1;
function playMusic(on) {
  if (on && soundOn && !document.hidden) { music.volume = MUSIC; music.play().catch(() => {}); } else music.pause();
}
/* music only on the village map: during a lesson nothing should cover the French */
const wantMusic = () => atHome;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* The friend's voice. One player for every clip, because phones only trust a player a tap has started. */
const Fr = (() => {
  const player = new Audio(), missing = new Set();
  const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  let list = {}, end = null, trusted = false, on = false;
  const key = t => t.replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  addEventListener('pointerup', () => {
    if (trusted) return;
    trusted = true;
    if (!on) { player.src = SILENCE; player.play().catch(() => {}); }
  }, true);
  function face(talks) {
    on = talks;
    document.querySelectorAll('.bj-friend').forEach(n => { n.src = friendArt(talks ? 'talk' : 'still'); });
    music.volume = talks ? .29 : MUSIC;
  }
  function stop() {
    player.pause();
    if (end) end(false);
  }
  /* Says it and shows the words above the friend. Resolves true at the end, false if cut off. */
  async function say(text, opts = {}) {
    Crab.hush();
    stop();
    if (!opts.secret || !soundOn) bubble(text);
    else bubble('…');
    const src = list[key(text)];
    if (!src) missing.add(text);
    if (!soundOn || !src) {
      let cut = false;
      await new Promise(r => { const t = setTimeout(r, 1000); end = () => { cut = true; clearTimeout(t); r(); }; });
      end = null;
      return !cut;
    }
    return new Promise(done => {
      const finish = ok => {
        if (end !== finish) return;
        end = player.onended = player.onerror = null;
        face(false);
        done(ok);
      };
      end = finish;
      player.onended = () => finish(true);
      player.onerror = () => finish(true);
      player.src = VOICE + src + '.mp3';
      player.preservesPitch = true;
      player.playbackRate = opts.slow ? .7 : 1;
      face(true);
      player.play().catch(e => { if (e.name !== 'AbortError') finish(true); });
    });
  }
  return { say, stop, missing, load: d => { list = d; }, get talking() { return on; } };
})();
const friendArt = move => ART + 'friend-' + (calm.matches ? 'still' : move) + '.webp';
function hush() { turn++; Crab.hush(); Fr.stop(); }

/* Says a list in order: 'English' for the Captain, { fact } for Finley, { fr } for the friend.
   A newer talk() or hush() ends it. */
let turn = 0;
async function talk(...items) {
  hush();
  const me = turn;
  for (const x of items.filter(Boolean)) {
    const ok = x.fr ? await Fr.say(x.fr, x) : typeof x === 'function' ? await x() : await Crab.say(x);
    if (me !== turn || ok === false) return false;
  }
  return true;
}

function showSound() {
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', soundOn);
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  store.set(SOUND, soundOn);
  showSound();
  if (!soundOn) hush();
  playMusic(wantMusic());
});
// browsers only allow sound after a tap
addEventListener('pointerup', () => { if (music.paused && wantMusic()) playMusic(true); });
document.addEventListener('voicetalk', e => { music.volume = e.detail ? .29 : MUSIC; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); music.pause(); } else playMusic(wantMusic()); });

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
const some = (list, n) => shuffle(list).slice(0, n);
const any = list => list[Math.floor(Math.random() * list.length)];
function again(n, cls) {
  n.classList.remove(cls);
  void n.offsetWidth;
  n.classList.add(cls);
}
const starsFor = mistakes => mistakes <= 2 ? 3 : mistakes <= 6 ? 2 : 1;
const starRow = (n, big) => '<span class="bj-stars' + (big ? ' big' : '') + '" role="img" aria-label="' + n + ' of 3 stars">' +
  [0, 1, 2].map(i => '<i class="' + (i < n ? 'on' : '') + '" style="--d:' + (.3 + i * .3) + 's"></i>').join('') + '</span>';
const pic = id => '<img src="' + ART + id + '.webp" alt="" draggable="false">';
/* French text, with le in blue and la in pink */
const french = t => '<span lang="fr">' + t.replace(/^(le|la) /, (m, a) => '<em class="is-' + a + '">' + a + '</em> ') + '</span>';
/* A colour as a picture, not a style: dark mode tools change styles, and then red is no longer red */
const paint = colour => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" preserveAspectRatio="none" viewBox="0 0 1 1"><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".22" stop-color="#fff" stop-opacity="0"/><stop offset=".74" stop-color="#40264f" stop-opacity="0"/><stop offset="1" stop-color="#40264f" stop-opacity=".28"/></linearGradient><path fill="' + colour + '" d="M0 0h1v1H0z"/><path fill="url(#g)" d="M0 0h1v1H0z"/></svg>');
/* what a word looks like without its French */
function picture(w) {
  if (w.pic) return pic(w.pic);
  if (w.num) return '<b class="bj-num" style="--h:' + w.num * 47 % 360 + '">' + w.num + '</b>';
  if (w.color) return '<b class="bj-blob"><img src="' + paint(w.color) + '" alt="" draggable="false"></b>';
  return (w.sign ? pic(w.sign) : '') + '<small>' + w.en + '</small>';
}
const hasPics = stop => !stop.words[0].sign;

/* ---------- the scene: the friend and the child's own avatar ---------- */
let kid = null;
function scene(id) {
  const view = el('section', 'bj-view');
  view.style.backgroundImage = 'url(' + ART + 'scene-' + id + '.webp)';
  const me = el('div', 'bj-kid');
  me.dataset.crabClear = '';   // the Captain and Finley pick another spot
  view.append(me);
  const f = el('button', 'bj-friend-btn', '<img class="bj-friend" src="' + friendArt('still') + '" alt="' + D.friend.name + '">');
  f.dataset.crabClear = '';
  f.addEventListener('click', () => { if (!Fr.talking && !Crab.talking) { cheerFriend(); talk({ fr: D.friend.hello }); } });
  view.append(f, el('p', 'bj-bubble'), el('div', 'bj-prop'));
  return view;
}
function bubble(text) {
  const b = app.querySelector('.bj-bubble');
  if (!b) return;
  b.innerHTML = text ? french(text) : '';
  if (text) again(b, 'is-new');
}
function cheerFriend() {
  const f = app.querySelector('.bj-friend');
  if (f) again(f, 'is-happy');
}
function showKid(box) {
  if (kid) kid.destroy();
  kid = null;
  if (!box || typeof CrabcakeAvatar === 'undefined') { if (box) box.remove(); return; }
  kid = CrabcakeAvatar.mount(box, { pet: false });
}
const act = (move, seconds) => { if (kid) kid.play(move, seconds); };

/* Every screen has a scene and a panel */
function open(cls, back, sceneId) {
  screen++;
  hush();
  dots.hidden = true;
  atHome = back === 'Home';
  gameName.hidden = !atHome;
  backBtn.textContent = back;
  const view = scene(sceneId), panel = el('section', 'bj-panel'), both = el('div', 'bj-play ' + cls);
  both.append(view, panel);
  app.replaceChildren(both);
  showKid(view.querySelector('.bj-kid'));
  playMusic(atHome);
  scrollTo(0, 0);
  return { view, panel };
}
function setDots(at, total) {
  dots.hidden = false;
  dots.innerHTML = Array.from({ length: total }, (_, i) => '<i class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"></i>').join('');
  dots.setAttribute('aria-label', 'Part ' + Math.min(at + 1, total) + ' of ' + total);
}

/* A task in the panel: the Captain says what to do, and a body to fill */
function task(panel, text) {
  screen++;
  const say = el('div', 'bj-say', '<img src="' + Crab.art('still') + '" alt="">');
  const h = el('h2', '', text), body = el('div', 'bj-body'), note = el('div', 'bj-note');
  h.tabIndex = -1;
  say.append(h);
  panel.replaceChildren(say, body, note);
  panel.scrollTop = 0;
  scrollTo(0, 0);
  h.focus({ preventScroll: true });
  return {
    body, me: screen,
    change(t) { h.textContent = t; },
    tell(kind, word, msg) {
      note.className = 'bj-note ' + kind;
      if (kind === 'fact') note.dataset.crabClear = '';   // nobody stands on a fact
      else delete note.dataset.crabClear;
      note.innerHTML = '<b>' + word + '</b>';
      note.append(el('span', '', msg));   // our own words, never a child's
      live.textContent = note.textContent;
    },
    clear() { note.className = 'bj-note'; note.textContent = ''; },
    noNote() { note.remove(); },
    next(label, fn) {
      const b = button(label, 'bj-next', () => { sfx('pop'); fn(); });
      body.append(b);
      requestAnimationFrame(() => b.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
      return b;
    }
  };
}
/* Hear the French again, or slowly */
function hearRow(say) {
  const row = el('div', 'bj-hear');
  row.append(button(SPEAKER + 'Listen', 'is-second', () => say(false)), button(SPEAKER + 'Slowly', 'is-plain', () => say(true)));
  return row;
}

/* Right: the friend or the Captain cheers, then the friend says the French once more */
let rights = 0, lastCheer = '';
function good(text) {
  sfx('right');
  act('cheer', 2);
  cheerFriend();
  if (rights++ % 2) return talk(() => Promise.race([Crab.right(), wait(2700)]).then(() => true), text && { fr: text });
  const cheer = any(D.friend.cheers.filter(c => c !== lastCheer));
  lastCheer = cheer;
  return talk({ fr: cheer }, text && { fr: text });
}
function bad(...then) {
  sfx('wrong');
  act('oops', 1.6);
  return talk(...then);
}

/* ---------- the village ---------- */
let greeted = false;
function showHome() {
  const { panel } = open('is-home', 'Home', 'village');
  const p = progress(), done = D.stops.filter(s => p.stops[s.id]).length;
  const line = done === D.stops.length ? D.talk.all : done ? D.talk.pick : D.talk.meet;
  const t = task(panel, line);
  t.noNote();
  const grid = el('div', 'bj-places');
  const card = (s, stars, fn) => {
    const b = el('button', 'bj-place cc-pop', '<span class="bj-icon">' + pic(s.icon) + '</span>' +
      '<strong lang="fr">' + s.name + '</strong><small>' + s.en + '</small>' + starRow(stars || 0));
    b.addEventListener('click', () => { sfx('pop'); fn(); });
    grid.append(b);
  };
  D.stops.forEach(s => card(s, p.stops[s.id], () => visit(s)));
  card(D.cafe, p.cafe, cafe);
  t.body.append(grid, button('My French words', 'is-second', () => { sfx('pop'); wordBook(); }));
  act('wave', 3);
  if (greeted) talk(line);
  else {
    greeted = true;
    talk(() => Crab.hello().then(() => true), line, { fr: D.friend.hello });
  }
}

/* All the words of the places the child has finished */
function wordBook() {
  const { panel } = open('is-book', 'Village', 'village');
  const p = progress(), known = D.stops.filter(s => p.stops[s.id]);
  const line = known.length ? D.talk.book : D.talk.bookEmpty, t = task(panel, line);
  t.noNote();
  known.forEach(s => t.body.append(el('h3', '', '<span lang="fr">' + s.name + '</span>'), wordCards(s)));
  t.body.append(button('Back to the village', '', showHome));
  talk(line);
}
function wordCards(stop, heard) {
  const grid = el('div', 'bj-cards' + (stop.words.length > 12 ? ' is-many' : ''));
  stop.words.forEach(w => {
    const b = el('button', 'bj-card cc-pop', '<span class="bj-pic">' + picture(w) + '</span><strong>' + french(w.fr) + '</strong>' + (w.sign || w.num ? '' : '<small>' + w.en + '</small>'));
    b.addEventListener('click', () => {
      b.classList.add('is-heard');
      again(b, 'cc-squish');
      talk({ fr: w.fr });
      if (heard) heard(w);
    });
    grid.append(b);
  });
  return grid;
}

/* ---------- visiting a place ---------- */
function visit(stop) {
  const { view, panel } = open('is-visit', 'Village', stop.id);
  const parts = [learn, listen, match, build, chat], tricky = new Set();
  const talkSet = D.talk;
  let mistakes = 0, at = -1, used = [];
  next();
  function next() {
    at++;
    bubble('');
    view.querySelector('.bj-prop').innerHTML = '';
    setDots(at, parts.length);
    if (parts[at]) parts[at](); else stamp();
  }

  function learn() {
    const t = task(panel, talkSet.learn), seen = new Set(), need = Math.min(10, stop.words.length);
    t.noNote();
    let ready = false;
    t.body.append(wordCards(stop, w => {
      seen.add(w);
      if (seen.size < need || ready) return;
      ready = true;
      t.next('Let’s play!', next);
    }));
    act('wave', 2.5);
    talk(stop.intro, talkSet.learn);
  }

  /* Hear a word, tap its picture. A missed word comes back at the end. */
  function listen() {
    const line = soundOn ? talkSet.listen : talkSet.listenMuted, t = task(panel, line);
    const queue = some(stop.words, 6);
    used = queue.slice();
    let first = true;
    ask();
    function ask() {
      const w = queue.shift(), wrongOnes = some(stop.words.filter(x => x !== w), 3), me = screen;
      let over = false, missed = false;
      const row = el('div', 'bj-choices ' + (hasPics(stop) ? 'has-pics' : 'has-words'));
      const hear = slow => talk({ fr: w.fr, slow, secret: !missed });
      shuffle([w, ...wrongOnes]).forEach(o => {
        const b = el('button', 'bj-choice cc-pop', picture(o));
        b.setAttribute('aria-label', o.en);
        b.addEventListener('click', async () => {
          if (over || b.disabled) return;
          if (o !== w) {
            mistakes++;
            b.disabled = true;
            again(b, 'cc-shake');
            t.tell('oops', 'Oops!', 'That one is <b>' + french(o.fr) + '</b>. ' + talkSet.again);
            if (!missed) { missed = true; if (!tricky.has(w)) queue.push(w); tricky.add(w); }
            bad({ fr: o.fr }, talkSet.again, { fr: w.fr });
            return;
          }
          over = true;
          row.classList.add('is-done');
          b.classList.add('is-right');
          again(b, 'cc-squish');
          t.tell('good', 'Yes!', french(w.fr) + ' = ' + w.en);
          await good(w.fr);
          await wait(soundOn ? 500 : 900);
          if (me !== screen) return;
          if (queue.length) { t.clear(); ask(); } else next();
        });
        row.append(b);
      });
      t.body.replaceChildren(hearRow(hear), row);
      act('think');
      if (first) { first = false; talk(line, { fr: w.fr, secret: true }); } else hear(false);
    }
  }

  /* Read a word, find its picture */
  function match() {
    const line = hasPics(stop) ? talkSet.match : talkSet.matchText, t = task(panel, line), me = screen;
    const words = [...tricky, ...shuffle(stop.words.filter(w => !tricky.has(w) && !used.includes(w))), ...shuffle(stop.words)]
      .filter((w, i, all) => all.indexOf(w) === i).slice(0, 5);
    const board = el('div', 'bj-match'), left = el('div', 'bj-col'), right = el('div', 'bj-col is-pics');
    let held = null, todo = words.length;
    const sides = [[left, w => french(w.fr)], [right, picture]];
    sides.forEach(([col, draw], side) => shuffle(words).forEach(w => {
      const b = el('button', 'bj-half cc-pop', draw(w));
      if (side) b.setAttribute('aria-label', w.en);
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (!side) talk({ fr: w.fr });
        if (!held || held.side === side) {
          if (held) held.b.classList.remove('is-held');
          if (held && held.b === b) { held = null; return; }
          held = { side, w, b };
          b.classList.add('is-held');
          return;
        }
        const other = held;
        held = null;
        other.b.classList.remove('is-held');
        if (other.w !== w) {
          mistakes++;
          [b, other.b].forEach(n => again(n, 'cc-shake'));
          const word = side ? other.w : w;
          tricky.add(word);
          t.tell('oops', 'Oops!', 'Those two don’t go together. Try again!');
          bad({ fr: word.fr });
          return;
        }
        [b, other.b].forEach(n => { n.disabled = true; n.classList.add('is-right'); again(n, 'cc-squish'); });
        t.tell('good', 'Yes!', french(w.fr) + ' = ' + w.en);
        todo--;
        if (todo) { sfx('right'); act('cheer', 1.4); talk({ fr: w.fr }); return; }
        good(w.fr).then(() => { if (me === screen && !t.body.querySelector('.bj-next')) t.next('Next', next); });
        setTimeout(() => { if (me === screen && !t.body.querySelector('.bj-next')) t.next('Next', next); }, 2500);
      });
      col.append(b);
    }));
    board.append(left, right);
    t.body.append(board);
    act('think');
    talk(line);
  }

  /* Put the pieces of a sentence in order */
  function build() {
    let n = 0;
    one();
    function one() {
      const [pieces, en] = stop.build[n], whole = pieces.join(' '), t = task(panel, talkSet.build), me = screen;
      const goal = el('p', 'bj-goal', '“' + en + '”'), line = el('div', 'bj-line'), tray = el('div', 'bj-tray');
      pieces.forEach(() => line.append(el('span', 'bj-slot')));
      let at = 0;
      // never start in the right order
      let mixed = shuffle(pieces);
      while (mixed.join(' ') === whole) mixed = shuffle(pieces);
      mixed.forEach(word => {
        const b = button('<span lang="fr">' + word + '</span>', 'is-plain bj-piece', () => {
          if (word !== pieces[at]) {
            mistakes++;
            again(b, 'cc-shake');
            t.tell('oops', 'Oops!', talkSet.buildNo);
            bad(talkSet.buildNo);
            return;
          }
          const slot = line.children[at++];
          slot.textContent = word;
          slot.lang = 'fr';
          slot.classList.add('is-full');
          b.remove();
          if (at < pieces.length) { sfx('pop'); t.clear(); return; }
          t.tell('good', 'Yes!', '<span lang="fr">' + whole + '</span>');
          tray.replaceWith(hearRow(slow => talk({ fr: whole, slow })));
          good(whole);
          t.next('Next', () => { n++; if (n < stop.build.length) { bubble(''); one(); } else next(); });
        });
        tray.append(b);
      });
      t.body.append(goal, line, tray);
      act('think');
      if (me === screen) talk(n ? null : talkSet.build, en);
    }
  }

  /* The friend says something, the child picks the answer that fits */
  function chat() {
    let n = 0;
    one();
    function one() {
      const q = stop.talk[n], t = task(panel, talkSet.talk), prop = view.querySelector('.bj-prop');
      prop.innerHTML = q.pic ? pic(q.pic).repeat(q.count || 1) : '';
      const row = el('div', 'bj-answers'), means = el('p', 'bj-means');
      let over = false;
      const help = button('What does it mean?', 'is-plain', () => { sfx('pop'); help.remove(); means.textContent = '“' + q.en + '”'; talk(q.en); });
      const hear = hearRow(slow => talk({ fr: q.fr, slow }));
      hear.append(help);
      shuffle(q.a.map((a, i) => ({ fr: a[0], en: a[1], right: !i }))).forEach(a => {
        const b = button('<span lang="fr">' + a.fr + '</span>', 'is-second', () => {
          if (over || b.disabled) return;
          if (!a.right) {
            mistakes++;
            b.disabled = true;
            again(b, 'cc-shake');
            t.tell('oops', 'Oops!', '<span lang="fr">' + a.fr + '</span> = ' + a.en + ' ' + talkSet.talkNo);
            bad({ fr: a.fr }, talkSet.talkNo, { fr: q.fr });
            return;
          }
          over = true;
          row.classList.add('is-done');
          b.classList.add('is-right');
          again(b, 'cc-squish');
          t.tell('good', 'Yes!', '<span lang="fr">' + a.fr + '</span> = ' + a.en);
          good(a.fr);
          t.next(n + 1 < stop.talk.length ? 'Next' : 'Get my sticker!', () => { n++; if (n < stop.talk.length) one(); else next(); });
        });
        row.append(b);
      });
      t.body.append(hear, means, row);
      talk(n ? null : talkSet.talk, { fr: q.fr });
    }
  }

  function stamp() {
    const stars = starsFor(mistakes);
    const p = save(s => { s.stops[stop.id] = Math.max(stars, s.stops[stop.id] || 0); });
    played(['bj_first', ...(mistakes ? [] : ['bj_perfect']), ...(D.stops.every(s => p.stops[s.id]) ? ['bj_all'] : [])]);
    finish(panel, talkSet.stamp, stars, stop, stop.fact, () => visit(stop));
  }
}

/* The end of a place or the café */
function finish(panel, line, stars, place, fact, replay) {
  dots.hidden = true;
  const t = task(panel, line);
  t.body.append(el('div', 'bj-sticker', '<span class="bj-icon">' + pic(place.icon) + '</span><b lang="fr">' + place.name + '</b>' + starRow(stars, true)));
  t.tell('fact', 'Finley says', fact);
  const row = el('div', 'bj-hear');
  row.append(button('Keep exploring', '', showHome), button('Play again', 'is-plain', () => { sfx('pop'); replay(); }));
  t.body.append(row);
  sfx('win');
  act('dance');
  cheerFriend();
  talk(line, { fact });
}

/* ---------- the café: listen to an order and fill the plate ---------- */
function cafe() {
  const { panel } = open('is-cafe', 'Village', 'cafe');
  // easy orders of one food first, then two foods
  const single = D.cafe.orders.filter(o => Object.keys(o[1]).length === 1), double = D.cafe.orders.filter(o => Object.keys(o[1]).length > 1);
  const orders = [...some(single, 2), ...some(double, 3)], foods = D.stops.find(s => s.id === 'nourriture').words;
  let mistakes = 0, n = 0;
  one();
  function one() {
    const [fr, want] = orders[n], t = task(panel, D.talk.cafe), me = screen, plate = [];
    setDots(n, orders.length);
    let over = false, misses = 0;
    const dish = el('div', 'bj-plate'), shelf = el('div', 'bj-shelf');
    dish.setAttribute('role', 'group');
    const hear = hearRow(slow => talk({ fr, slow, secret: !misses }));
    const give = button('Here you go!', 'bj-give', check);
    function draw() {
      dish.replaceChildren(...plate.map((id, i) => {
        const b = el('button', '', pic(id));
        b.setAttribute('aria-label', 'Take away one ' + foods.find(f => f.pic === id).en);
        b.addEventListener('click', () => { if (over) return; sfx('pop'); plate.splice(i, 1); draw(); });
        return b;
      }));
      dish.setAttribute('aria-label', plate.length + ' on the plate');
      give.disabled = !plate.length;
    }
    foods.filter(f => f.pic !== 'lait').forEach(f => {
      const b = el('button', 'bj-food cc-pop', pic(f.pic));
      b.setAttribute('aria-label', 'Add one ' + f.en);
      b.addEventListener('click', () => {
        if (over || plate.length >= 10) return;
        sfx('pop');
        plate.push(f.pic);
        draw();
      });
      shelf.append(b);
    });
    async function check() {
      if (over) return;
      const got = {};
      plate.forEach(id => { got[id] = (got[id] || 0) + 1; });
      const right = Object.keys({ ...got, ...want }).every(k => got[k] === want[k]);
      if (!right) {
        mistakes++;
        misses++;
        again(dish, 'cc-shake');
        t.tell('oops', 'Oops!', D.talk.cafeNo);
        bad(D.talk.cafeNo, { fr });
        return;
      }
      over = true;
      give.disabled = true;
      again(dish, 'cc-squish');
      t.tell('good', 'Yes!', '<span lang="fr">' + fr + '</span>');
      sfx('right');
      act('cheer', 2);
      cheerFriend();
      await talk({ fr }, { fr: D.friend.yum });
      await wait(400);
      if (me !== screen) return;
      n++;
      bubble('');
      if (n < orders.length) one(); else end();
    }
    draw();
    t.body.append(hear, dish, shelf, give);
    talk(n ? null : D.talk.cafe, { fr, secret: true });
  }
  function end() {
    const stars = mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
    save(s => { s.cafe = Math.max(stars, s.cafe || 0); });
    played(stars === 3 ? ['bj_cafe'] : []);
    finish(panel, D.talk.cafeDone, stars, D.cafe, D.cafe.fact, cafe);
  }
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => {
  hush();
  if (atHome) location.href = '/'; else showHome();
});
showSound();
async function start() {
  try {
    const get = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    const [d, v] = await Promise.all([get(DATA), get(VOICES).catch(() => ({}))]);
    D = d;
    Fr.load(v);
    Crab.setup({
      game: 'bonjour', voice: 'bonjour', v: 1, muted: () => !soundOn, playing: () => !Fr.talking,
      seat: () => document.querySelector('.bj-say img'),
      lines: { hello: D.talk.hello, silly: D.talk.silly }
    });
    window.BonjourMissing = Fr.missing;   // French without a recording, for checking
    showHome();
  } catch (e) {
    app.replaceChildren(el('p', 'bj-loading', 'The village didn’t open. '), button('Try again', '', () => location.reload()));
  }
}
start();
})();
