/* Habitat Heroes: habitats, food chains and food webs for Grades 1 to 4.
   All questions live in data/habitat-heroes.json. */
(function () {
'use strict';

const ART = '/assets/clay/habitat/';
const GRADES = [
  { id: 'grade_1', label: 'Grade 1', band: 'band_2' },
  { id: 'grade_2', label: 'Grade 2', band: 'band_2' },
  { id: 'grade_3', label: 'Grade 3', band: 'band_3' },
  { id: 'grade_4', label: 'Grade 4', band: 'band_3' }
];
const FLOATERS = ['dragonfly', 'chickadee', 'hawk', 'tadpole', 'minnow', 'perch', 'krill', 'herring', 'salmon', 'orca', 'otter', 'jellyfish', 'cod', 'plankton', 'bacteria'];
const BADGES = {
  hh_first:    { em: '🦫', name: 'First Habitat', desc: 'Bring your first habitat back to life' },
  hh_perfect:  { em: '💎', name: 'Nature Whiz', desc: 'Finish a habitat with no wrong answers' },
  hh_chain:    { em: '🔗', name: 'Chain Champion', desc: 'Build 8 food chains' },
  hh_web:      { em: '🕸️', name: 'Web Wizard', desc: 'Solve a Grade 4 food web' },
  hh_all:      { em: '🌎', name: 'Habitat Hero', desc: 'Bring all four habitats back to life' },
  hh_band_2:   { em: '🥈', name: 'Ages 6–8 Champion', desc: 'Finish every habitat in Grade 1 and Grade 2' },
  hh_band_3:   { em: '🥇', name: 'Ages 8–10 Champion', desc: 'Finish every habitat in Grade 3 and Grade 4' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
const SPEAKER = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

const app = document.getElementById('app');
const backBtn = document.getElementById('backBtn');
const soundBtn = document.getElementById('soundBtn');
const dots = document.getElementById('stepDots');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);

let D = null;          // the data file
let grade = null;      // 'grade_1' to 'grade_4'
let run = null;        // the habitat being played
let runId = 0;         // goes up on every screen change, so late timers can tell they are stale

/* ---------- saving ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } }
};
const PROGRESS = 'crabcake_hh_progress_v1';   // { stars: {grade_1: {pond: 3}}, chains: 0 }
const loadProgress = () => Object.assign({ stars: {}, chains: 0 }, store.get(PROGRESS, {}));

function award(id, list) {
  const all = store.get('crabcake_badges_v1', {});
  if (all[id]) return;
  all[id] = { earned: true, date: new Date().toLocaleDateString() };
  store.set('crabcake_badges_v1', all);
  list.push(id);
}

/* ---------- sound ---------- */
let soundOn = store.get('crabcake_hh_sound_v1', true) !== false;
const clips = {};
let music = null;

function clip(name) {
  return clips[name] || (clips[name] = new Audio(ART + 'audio/' + name + '.mp3'));
}
function sfx(name) {
  if (!soundOn) return;
  const a = clip(name).cloneNode();
  a.volume = 0.6;
  a.play().catch(() => {});
}
/* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
function playLoop(name, volume) {
  if (music && music.name === name) { if (soundOn) music.audio.play().catch(() => {}); return; }
  if (music) music.audio.pause();
  const audio = clip(name);
  audio.loop = true;
  audio.volume = volume;
  music = { name, audio, volume };
  if (soundOn) audio.play().catch(() => {});
}
const hush = () => Crab.hush();
const speak = text => Crab.say(text);
Crab.setup({ game: 'habitat', muted: () => !soundOn, seat: () => document.querySelector('.hh-say img, .hh-hero img') });
document.addEventListener('voicetalk', e => { if (music) music.audio.volume = music.volume * (e.detail ? 0.4 : 1); });

function showSound() {
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', soundOn);
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  store.set('crabcake_hh_sound_v1', soundOn);
  showSound();
  if (soundOn) { if (music) music.audio.play().catch(() => {}); }
  else { hush(); if (music) music.audio.pause(); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hush(); if (music) music.audio.pause(); }
  else if (soundOn && music) music.audio.play().catch(() => {});
});

/* ---------- helpers ---------- */
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  if (tag === 'button') n.type = 'button';
  return n;
}
const org = id => D.orgs[id];
const cap = s => s[0].toUpperCase() + s.slice(1);
/* "the frogs" reads oddly, so names that are already plural or a mass keep a plural verb */
const MANY = ['algae', 'icealgae', 'berries', 'plankton', 'krill', 'bacteria'];
const isMany = id => MANY.includes(id);
const the = id => 'the ' + org(id).name;
/* nobody eats a whole oak tree, so a food can have its own wording for the question and for each eater */
const foodName = (id, eater) => (org(id).food || {})[eater || 'ask'] || the(id);
const still = id => ART + (org(id).art || id) + '.webp';
const moving = id => {
  const art = org(id).art || id;
  return !calm.matches && D.animated.includes(art) ? ART + art + '-move.webp' : ART + art + '.webp';
};
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 250) : ms));
const listNames = ids => ids.map(the).join(' and ').replace(/ and (?=.* and )/g, ', ');

function toast(ids) {
  const box = document.getElementById('toast');
  ids.forEach((id, i) => setTimeout(() => {
    box.innerHTML = '<i>' + BADGES[id].em + '</i><span>New badge!<b>' + BADGES[id].name + '</b>' + BADGES[id].desc + '</span>';
    box.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => box.classList.remove('show'), 3000);
  }, i * 3400));
}

/* The child's own avatar. The game plays the same without it. */
let kid = null;
function showKid(box, move) {
  if (kid) { kid.destroy(); kid = null; }
  if (typeof CrabcakeAvatar === 'undefined' || !CrabcakeAvatar.mount) { box.remove(); return; }
  kid = CrabcakeAvatar.mount(box, { pet: false });
  kid.play(move, 4);
}

const buddySpot = el('div', 'hh-buddy');
const BUDDY_X = { pond: 90, forest: 12, ocean: 90, arctic: 9 }; // where each scene has room
Buddy.setup({ at: buddySpot });

/* ---------- start screen and map ---------- */
function showMap() {
  runId++;
  run = null;
  hush();
  dots.hidden = true;
  backBtn.textContent = 'Home';
  const p = loadProgress();
  const home = el('div', 'hh-home');
  const wrap = el('div', 'cc-wrap');
  wrap.innerHTML =
    '<div class="hh-hero"><img src="' + Crab.art('silly') + '" alt="Captain Crabcake, waving">' +
    '<div><h1>Habitat Heroes</h1><p>Four wild places have gone quiet. Bring the animals home and build food chains!</p></div><div class="hh-kid" aria-hidden="true"></div></div>';

  const pick = el('fieldset', 'hh-grades');
  pick.append(el('legend', '', 'What grade are you in?'));
  GRADES.forEach(g => {
    const b = el('button', 'cc-btn cc-pop is-plain', g.label);
    b.setAttribute('aria-pressed', g.id === grade);
    b.addEventListener('click', () => {
      grade = g.id;
      store.set('crabcake_hh_grade_v1', grade);
      sfx('pop');
      showMap();
      app.querySelector('[aria-pressed=true]').focus();
    });
    pick.append(b);
  });

  const map = el('div', 'hh-map');
  D.habitats.forEach(h => {
    const stars = (p.stars[grade] || {})[h.id] || 0;
    const b = el('button', 'cc-card cc-pop hh-place' + (stars ? ' alive' : ''),
      '<img src="' + ART + 'card-' + h.id + '.webp" alt="" width="640" height="480"><b>' + h.name + '</b>' +
      (stars ? '<span class="hh-row" role="img" aria-label="' + stars + ' of 3 stars">' + starRow(stars, 'mini') + '</span>' : '<span>Needs a hero!</span>'));
    b.addEventListener('click', () => { sfx('pop'); startHabitat(h); });
    map.append(b);
  });
  wrap.append(pick, map);
  home.append(wrap);
  app.replaceChildren(home);
  showKid(home.querySelector('.hh-kid'), 'wave');
  Buddy.card(home.querySelector('.hh-grades'));
  scrollTo(0, 0);
  playLoop('music-soft', 1);
}
function starRow(n, cls) {
  return [0, 1, 2].map(i => '<i class="hh-star ' + (cls || '') + (i < n ? ' on' : '') + '" style="--d:' + (0.25 + i * 0.3) + 's"></i>').join('');
}

/* ---------- playing a habitat ---------- */
function startHabitat(h) {
  runId++;
  run = { h, missions: h.grades[grade], step: -1, mistakes: 0, here: new Set() };
  backBtn.textContent = 'Map';
  dots.hidden = false;
  dots.innerHTML = '';
  dots.setAttribute('role', 'img');

  if (kid) { kid.destroy(); kid = null; }
  // The child's avatar stands in the scene with the animals, and swims in the ocean
  const swims = h.id === 'ocean';
  buddySpot.style.setProperty('--x', BUDDY_X[h.id] + '%');
  Buddy.gear(swims ? { face: 'snorkel', feet: 'flippers' } : null);
  Buddy.rest(swims ? 'swim' : 'idle');
  const play = el('div', 'hh-play');
  run.scene = el('section', 'hh-scene');
  run.scene.setAttribute('aria-label', h.name);
  run.scene.style.backgroundImage = 'url(' + ART + 'bg-' + h.id + '.webp)';
  run.task = el('section', 'hh-task');
  run.scene.append(buddySpot);
  play.append(run.scene, run.task);
  app.replaceChildren(play);
  scrollTo(0, 0);
  playLoop('amb-' + h.id + '-soft', 1);
  setQuiet();
  nextMission();
}
/* the scene starts pale and gains colour with each mission */
function setQuiet() {
  const left = 1 - Math.max(0, run.step) / run.missions.length;
  run.scene.style.setProperty('--quiet', (left * 0.75).toFixed(2));
}
function nextMission() {
  run.step++;
  setQuiet();
  dots.innerHTML = run.missions.map((m, i) => '<i class="hh-dot' + (i < run.step ? ' done' : i === run.step ? ' now' : '') + '"></i>').join('');
  dots.setAttribute('aria-label', 'Part ' + Math.min(run.step + 1, run.missions.length) + ' of ' + run.missions.length);
  const m = run.missions[run.step];
  if (!m) return finish();
  if (m.type === 'quiz') return quiz(m);
  if (m.type === 'chain') return chain(m);
  if (m.type === 'web') return web(m);
  return sort(m);
}

/* put a critter in the scene for good */
function moveIn(id) {
  const spot = run.h.spots[id];
  if (!spot || run.here.has(id)) return;
  run.here.add(id);
  const b = el('button', 'hh-crit arrive' + (org(id).plant ? ' is-plant' : FLOATERS.includes(id) ? ' is-float' : ''));
  b.dataset.id = id;
  b.setAttribute('aria-label', 'About ' + the(id));
  b.style.cssText = 'left:' + spot[0] + '%;top:' + spot[1] + '%;--w:' + spot[2] + ';z-index:' + (spot[1] > 60 ? 2 : 1);
  const img = el('img');
  img.src = moving(id);
  img.classList.toggle('is-moving', img.src.endsWith('-move.webp'));
  img.alt = '';
  b.append(img);
  b.addEventListener('click', () => { hop(id); showFact(id); });
  run.scene.append(b);
}
const inScene = id => run.scene.querySelector('[data-id="' + id + '"]');
function hop(id) {
  const n = inScene(id);
  if (!n) return;
  n.classList.remove('arrive', 'hop');
  void n.offsetWidth;
  n.classList.add('hop');
}
function showFact(id) {
  const old = run.scene.querySelector('.hh-fact');
  if (old) old.remove();
  const box = el('div', 'hh-fact', '<b>' + org(id).name + '</b>' + org(id).fact);
  run.scene.append(box);
  sfx('pop');
  speak({ fact: org(id).fact });
  setTimeout(() => box.remove(), 6500);
}

/* the crab asks, the child answers, the note explains */
function ask(text) {
  const say = el('div', 'hh-say', '<img src="' + Crab.art('still') + '" alt="">');
  const h = el('h2', '', text);
  h.tabIndex = -1;
  const read = el('button', 'cc-btn is-second is-round', SPEAKER);
  read.setAttribute('aria-label', 'Read it to me');
  read.addEventListener('click', () => speak(h.textContent));
  say.append(h, read);
  const body = el('div', 'hh-body');
  const note = el('div', 'hh-note');
  run.task.replaceChildren(say, body, note);
  run.task.scrollTop = 0;
  h.focus({ preventScroll: true });
  speak(text);
  return {
    body,
    good(msg, fact) { tell(note, 'good', 'Yes!', msg, fact); sfx('right'); Buddy.right(); },
    oops(msg, fact) { run.mistakes++; tell(note, 'oops', Crab.line('no'), msg, fact); sfx('wrong'); Buddy.wrong(); },
    ask(t) { h.textContent = t; speak(t); },
    clear() { note.className = 'hh-note'; note.textContent = ''; },
    next(label, fn) {
      // on a small screen the answer and the button may be below the fold
      requestAnimationFrame(() => note.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }));
      const b = el('button', 'cc-btn cc-pop hh-next', label);
      b.addEventListener('click', () => { hush(); fn(); }, { once: true });
      return b;
    }
  };
}
/* A message that explains something (fact) is read by the sidekick */
function tell(note, kind, word, msg, fact) {
  note.className = 'hh-note ' + kind;
  note.innerHTML = '<b>' + word + '</b>';
  note.append(el('span', '', msg));
  document.getElementById('live').textContent = word + ' ' + msg;
  if (kind === 'good') { Crab.right(); Crab.say(fact ? { fact: msg } : msg); } else Crab.say([word, fact ? { fact: msg } : msg]);
}
function shake(n) {
  n.classList.remove('cc-shake');
  void n.offsetWidth;
  n.classList.add('cc-shake');
}

/* Sorting: who lives here, what does it eat, what is its job? */
function sort(m) {
  const kind = m.type;
  const bins = D.bins[m.bins || 'home'].filter(b => !m.only || m.only.includes(b.id));
  const items = shuffle(kind === 'home' ? m.items.map(([id, bin, why]) => ({ id, bin, why }))
    : m.items.map(id => ({ id, bin: org(id)[kind], why: org(id).fact })));
  const question = id => kind === 'home' ? 'Does ' + the(id) + ' live in ' + run.h.place + '?'
    : m.bins === 'diet' ? 'What does ' + the(id) + ' eat?'
    : m.bins === 'terms' ? 'What kind of eater is ' + the(id) + '?'
    : 'What job ' + (isMany(id) ? 'do ' : 'does ') + the(id) + ' do?';
  let i = 0;

  (function turn() {
    const it = items[i];
    if (!it) return nextMission();
    let q = question(it.id);
    if (kind === 'home' && i === 0) q = run.h.intro + ' ' + q;
    const t = ask(q);
    const who = el('div', 'hh-visitor enter', '<img' + (moving(it.id).endsWith('-move.webp') ? ' class="is-moving"' : '') + ' src="' + moving(it.id) + '" alt=""><strong>' + org(it.id).name + '</strong>');
    who.querySelector('strong').style.display = 'block';
    const row = el('div', 'hh-choices cols');
    row.style.setProperty('--n', bins.length);
    bins.forEach((b, k) => {
      const btn = el('button', 'cc-btn cc-pop', b.label + (b.sub ? '<small>' + b.sub + '</small>' : ''));
      btn.style.setProperty('--piece', ['var(--clay-yellow)', 'var(--clay-rose)', 'var(--clay-blue)'][k]);
      btn.addEventListener('click', () => {
        if (b.id !== it.bin) {
          btn.disabled = true;
          shake(btn);
          t.oops(kind === 'home' ? 'Think about what ' + the(it.id) + ' needs to live.' : it.why, kind !== 'home');
          return;
        }
        row.replaceWith(t.next(i === items.length - 1 ? 'Keep going' : 'Next', () => { i++; turn(); }));
        t.good(it.why, true);
        if (it.bin === 'no') who.classList.add('leave-right');
        else { who.classList.add('leave-in'); moveIn(it.id); }
      });
      row.append(btn);
    });
    t.body.append(who, row);
  })();
}

function quiz(m) {
  let i = 0;
  (function turn() {
    const it = m.items[i];
    if (!it) return nextMission();
    moveIn(it.org);
    const t = ask(it.q);
    const who = el('div', 'hh-visitor enter', '<img' + (moving(it.org).endsWith('-move.webp') ? ' class="is-moving"' : '') + ' src="' + moving(it.org) + '" alt="">');
    const row = el('div', 'hh-choices');
    shuffle(it.options.map((text, k) => ({ text, right: k === it.answer }))).forEach(o => {
      const btn = el('button', 'cc-btn cc-pop is-second', o.text);
      btn.addEventListener('click', () => {
        if (!o.right) {
          btn.disabled = true;
          shake(btn);
          t.oops('Try another one.');
          return;
        }
        row.replaceChildren(el('div', 'cc-btn is-yes cc-squish', o.text));
        hop(it.org);
        t.good(it.why, true);
        t.body.append(t.next(i === m.items.length - 1 ? 'Keep going' : 'Next', () => { i++; turn(); }));
      });
      row.append(btn);
    });
    t.body.append(who, row);
  })();
}

/* Food chains: drag or tap the cards into order, then watch the energy travel */
function chain(m) {
  let c = 0;
  (function turn() {
    const links = m.chains[c];
    if (!links) return nextMission();
    const me = runId;
    const extra = m.extra ? [m.extra[c]] : [];
    const first = links[0] === 'sun' ? 'Build the food chain! What gives everything energy?'
      : org(links[0]).plant ? 'Build the food chain! Start with the one that makes its own food.'
      : 'Build the food chain! Start with the smallest one.';
    const t = ask(first);
    const slots = el('div', 'hh-slots');
    const boxes = links.map((id, k) => {
      if (k) slots.append(el('i', 'hh-arrow'));
      const s = el('div', 'hh-slot' + (k ? '' : ' next'), k + 1);
      slots.append(s);
      return s;
    });
    const tray = el('div', 'hh-tray');
    let at = 0;

    const question = () => links[at - 1] === 'sun' ? 'Who uses sunlight to make food?' : 'Who eats ' + foodName(links[at - 1]) + '?';

    function place(id, card) {
      if (id !== links[at]) {
        shake(card);
        t.oops(extra.includes(id) ? cap(the(id)) + (isMany(id) ? ' do' : ' does') + ' not fit in this chain.'
          : at === 0 ? 'Look for the one that comes first.' : question());
        return;
      }
      const done = el('div', 'hh-card cc-squish', card.innerHTML);
      card.remove();
      boxes[at].classList.remove('next');
      boxes[at].replaceChildren(done);
      if (id !== 'sun') moveIn(id);
      at++;
      t.clear();
      if (at < links.length) {
        sfx('pop');
        boxes[at].classList.add('next');
        t.ask(question());
      } else energy();
    }

    async function energy() {
      tray.replaceChildren();
      const arrows = slots.querySelectorAll('.hh-arrow');
      t.ask('Look! Energy moves along the chain.');
      sfx('energy');
      await wait(350);
      let orb = null;
      if (!calm.matches) { orb = el('div', 'hh-orb'); document.body.append(orb); }
      for (let k = 0; k < boxes.length && me === runId; k++) {
        const r = boxes[k].getBoundingClientRect();
        const to = { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px' };
        if (orb) {
          if (k) await orb.animate([{ left: orb.style.left, top: orb.style.top }, to], { duration: 480, easing: 'ease-in-out' }).finished;
          Object.assign(orb.style, to);
        }
        if (k) arrows[k - 1].classList.add('lit');
        boxes[k].classList.add('lit');
        hop(links[k]);
        sfx('pop');
        await wait(260);
      }
      if (orb) orb.remove();
      if (me !== runId) return;
      const p = loadProgress();
      p.chains++;
      store.set(PROGRESS, p);
      t.good(tellChain(links));
      tray.append(t.next(c === m.chains.length - 1 ? 'Keep going' : 'Next chain', () => { c++; turn(); }));
    }

    shuffle(links.concat(extra)).forEach(id => {
      const card = el('button', 'hh-card', '<img src="' + still(id) + '" alt="" draggable="false"><span>' + org(id).name + '</span>');
      makeCard(card, () => boxes[at], () => place(id, card));
      tray.append(card);
    });
    t.body.append(slots, tray);
  })();
}
function tellChain(links) {
  const parts = [];
  for (let k = links.length - 1; k > 0; k--) {
    const eater = the(links[k]), food = links[k - 1];
    parts.push(food === 'sun' ? eater + (isMany(links[k]) ? ' use' : ' uses') + ' sunlight'
      : eater + (isMany(links[k]) ? ' eat ' : ' eats ') + foodName(food, links[k]));
  }
  const last = parts.pop();
  return cap(parts.length ? parts.join(', ') + ' and ' + last : last) + '.';
}

/* A tap places the card. A drag places it when it is dropped on the open slot. */
function makeCard(card, target, place) {
  let start = null, ghost = null, moved = false;
  const over = e => {
    const r = target().getBoundingClientRect();
    return e.clientX > r.left - 24 && e.clientX < r.right + 24 && e.clientY > r.top - 24 && e.clientY < r.bottom + 24;
  };
  card.addEventListener('pointerdown', e => {
    if (e.button) return;
    start = { x: e.clientX, y: e.clientY };
    moved = false;
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointermove', e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!ghost && Math.hypot(dx, dy) > 9) {
      moved = true;
      const r = card.getBoundingClientRect();
      ghost = card.cloneNode(true);
      ghost.classList.add('drag');
      ghost.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px';
      document.body.append(ghost);
      card.classList.add('ghost');
    }
    if (ghost) {
      ghost.style.translate = dx + 'px ' + dy + 'px';
      target().classList.toggle('over', over(e));
    }
  });
  const end = e => {
    if (!start) return;
    start = null;
    if (!ghost) return;
    ghost.remove();
    ghost = null;
    card.classList.remove('ghost');
    target().classList.remove('over');
    if (e.type === 'pointerup' && over(e)) place();
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
  card.addEventListener('click', () => { if (moved) { moved = false; return; } place(); });
}

/* Food web: tap every animal that fits. The arrows are the clues. */
function web(m) {
  let i = 0;
  m.cols.flat().forEach(moveIn);
  (function turn() {
    if (!m.items[i]) return nextMission();
    const [kind, id] = m.items[i];
    const eaters = m.edges.filter(e => e[0] === id).map(e => e[1]);
    const foods = m.edges.filter(e => e[1] === id).map(e => e[0]);
    const answers = kind === 'fewer' ? foods : eaters;
    const verb = isMany(id) ? ' are' : ' is';
    const text = kind === 'eats' ? 'Arrows point from food to eater. Who eats ' + foodName(id) + '?'
      : kind === 'gone' ? 'Oh no, ' + the(id) + verb + ' gone! Who lost a food?'
      : 'What if ' + the(id) + ' left? Who would be safer?';
    const why = kind === 'eats' ? 'The arrows from ' + the(id) + ' go to ' + listNames(answers) + '.'
      : kind === 'gone' ? cap(listNames(answers)) + ' must find other food, or go hungry.'
      : cap(the(id)) + ' would not be there to eat ' + listNames(answers) + '. Too many could eat up their own food!';
    const t = ask(text + (answers.length > 1 ? ' Tap ' + answers.length + '.' : ''));
    const box = el('div', 'hh-web');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.innerHTML = '<defs>' + ['cold:#5f4570', 'hot:#c65a00'].map(s => {
      const [n, col] = s.split(':');
      return '<marker id="hh-' + n + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="' + (n === 'hot' ? 3.4 : 4.6) + '" markerHeight="' + (n === 'hot' ? 3.4 : 4.6) + '" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:' + col + ';stroke:none;opacity:1"/></marker>';
    }).join('') + '</defs>';
    box.append(svg);
    const nodes = {};
    const found = new Set();
    m.cols.forEach(col => {
      const c = el('div', 'hh-col');
      col.forEach(n => {
        const b = el('button', 'hh-node' + (n === id ? (kind === 'eats' ? ' star' : ' gone') : ''), '<i><img src="' + still(n) + '" alt=""></i><span>' + org(n).name + '</span>');
        nodes[n] = b;
        b.addEventListener('click', () => {
          if (found.has(n) || found.size === answers.length || n === id) return;
          if (!answers.includes(n)) {
            shake(b);
            t.oops(kind === 'fewer' ? 'Follow the arrows that go to ' + the(id) + '.' : 'Follow the arrows that start at ' + the(id) + '.');
            return;
          }
          found.add(n);
          b.classList.add('yes');
          b.querySelector('i').classList.add('cc-squish');
          b.setAttribute('aria-label', org(n).name + ', correct');
          hop(n);
          draw();
          if (found.size < answers.length) { sfx('pop'); t.clear(); return; }
          t.good(why);
          t.body.append(t.next(i === m.items.length - 1 ? 'Keep going' : 'Next', () => {
            watch.disconnect();
            const lost = inScene(id);
            if (lost) lost.classList.remove('away');
            i++;
            turn();
          }));
        });
        c.append(b);
      });
      box.append(c);
    });
    const lines = m.edges.map(([a, b]) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.append(path);
      return { a, b, path };
    });
    const colOf = n => m.cols.findIndex(c => c.includes(n));
    const toward = (p, c, by) => {
      const d = Math.hypot(c.x - p.x, c.y - p.y) || 1;
      return (p.x + (c.x - p.x) / d * by) + ' ' + (p.y + (c.y - p.y) / d * by);
    };
    function draw() {
      const o = box.getBoundingClientRect();
      const mid = n => {
        const r = nodes[n].firstChild.getBoundingClientRect();
        return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, r: r.width / 2 };
      };
      lines.forEach(({ a, b, path }) => {
        const p = mid(a), q = mid(b), d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        // an arrow that skips a column bends outward, so it doesn't run through another animal
        const skips = Math.abs(colOf(a) - colOf(b)) > 1;
        const bend = skips ? (p.y + q.y > o.height ? 1 : -1) * d * 0.24 : 0;
        const cx = (p.x + q.x) / 2, cy = (p.y + q.y) / 2 + bend;
        const from = toward(p, { x: cx, y: cy }, p.r + 2), to = toward(q, { x: cx, y: cy }, q.r + 7);
        path.setAttribute('d', 'M' + from + 'Q' + cx + ' ' + cy + ' ' + to);
        const hot = kind === 'fewer' ? b === id && found.has(a) : a === id && found.has(b);
        path.classList.toggle('hot', hot);
        path.setAttribute('marker-end', 'url(#hh-' + (hot ? 'hot' : 'cold') + ')');
      });
    }
    t.body.append(box);
    const watch = new ResizeObserver(draw);
    watch.observe(box);
    if (kind !== 'eats' && inScene(id)) inScene(id).classList.add('away');
  })();
}

/* ---------- the end of a habitat ---------- */
function finish() {
  const { h, mistakes, missions } = run;
  const stars = mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
  const p = loadProgress();
  const mine = p.stars[grade] || (p.stars[grade] = {});
  mine[h.id] = Math.max(stars, mine[h.id] || 0);
  store.set(PROGRESS, p);

  const plays = store.get('crabcake_plays_v1', {});
  plays.habitatheroes = (plays.habitatheroes || 0) + 1;
  plays._total = (plays._total || 0) + 1;
  store.set('crabcake_plays_v1', plays);

  const fresh = [];
  const full = g => D.habitats.every(x => (p.stars[g] || {})[x.id]);
  award('hh_first', fresh);
  if (!mistakes) award('hh_perfect', fresh);
  if (p.chains >= 8) award('hh_chain', fresh);
  if (missions.some(m => m.type === 'web')) award('hh_web', fresh);
  if (D.habitats.every(x => GRADES.some(g => (p.stars[g.id] || {})[x.id]))) award('hh_all', fresh);
  ['band_2', 'band_3'].forEach(b => { if (GRADES.filter(g => g.band === b).every(g => full(g.id))) award('hh_' + b, fresh); });
  if (new Date().getHours() < 8) award('cg_earlybird', fresh);
  if (plays._total >= 10) award('cg_dedicated', fresh);
  if (Object.keys(store.get('crabcake_badges_v1', {})).length >= 10) award('cg_collector', fresh);

  // everyone who belongs here comes to the party
  const me = runId;
  Object.keys(h.spots).filter(id => !run.here.has(id)).forEach((id, k) => setTimeout(() => { if (me === runId) moveIn(id); }, calm.matches ? 0 : 200 + k * 180));
  setTimeout(() => { if (me === runId) [...run.here].forEach((id, k) => setTimeout(() => { if (me === runId) hop(id); }, k * 90)); }, 2600);

  sfx('win');
  const later = D.habitats.slice(D.habitats.indexOf(h) + 1).concat(D.habitats);
  const next = later.find(x => !mine[x.id]);
  const msg = h.name + ' is alive again!';
  const box = el('div', 'hh-body hh-done', '<div class="hh-kid" aria-hidden="true"></div><h2 tabindex="-1">' + msg + '</h2><div class="hh-big-stars" role="img" aria-label="' + stars + ' of 3 stars">' + starRow(stars) + '</div>' +
    '<p>' + (next ? 'Tap the animals to learn about them.' : 'You brought every habitat back in ' + GRADES.find(g => g.id === grade).label + '! Tap the animals to learn about them.') + '</p>');
  const btns = el('div', 'hh-btns');
  const add = (label, cls, fn) => { const b = el('button', 'cc-btn cc-pop ' + cls, label); b.addEventListener('click', fn); btns.append(b); };
  if (next) add('Go to ' + next.name, '', () => startHabitat(next));
  add('Play again', next ? 'is-second' : '', () => startHabitat(h));
  add('Map', 'is-plain', showMap);
  box.append(btns);
  run.task.replaceChildren(box);
  showKid(box.querySelector('.hh-kid'), 'dance');
  box.querySelector('h2').focus({ preventScroll: true });
  Crab.visit('cheer', [msg, box.querySelector('p').textContent]);
  if (fresh.length) setTimeout(() => toast(fresh), 1400);
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => { if (run) showMap(); else location.href = '/'; });

function firstGrade() {
  const asked = params.get('grade');
  if (GRADES.some(g => g.id === asked)) return asked;
  const band = params.get('band') || (() => { try { return localStorage.getItem('ck_band'); } catch { return null; } })();
  const saved = store.get('crabcake_hh_grade_v1', null);
  const known = GRADES.find(g => g.id === saved);
  if (known && (!band || band === known.band)) return saved;
  return band === 'band_3' ? 'grade_3' : 'grade_1';
}

showSound();
fetch('/data/habitat-heroes.json?v=5')
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => {
    D = data;
    grade = firstGrade();
    showMap();
    const hud = document.getElementById('hh-avatar-hud');
    if (window.CrabcakeAvatar || typeof CrabcakeAvatar !== 'undefined') CrabcakeAvatar.injectHUD(hud, { size: 48, showPet: false });
  })
  .catch(() => { document.getElementById('loading').textContent = 'The animals are still asleep. Check your internet, then reload the page.'; });
})();
