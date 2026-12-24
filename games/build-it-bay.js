/* Build-It Bay: build bridges that hold or fall, and move heavy things with ramps, levers and pulleys.
   The child's own avatar is the builder, Captain Crabcake reads and guides, Finley reads the facts.
   Rules: build-it-bay-engine.js. Levels and words: build-it-bay-levels.js. Drawing: build-it-bay-scene.js.
   After changing a level or a word, see docs/build-it-bay.md. */
(function () {
'use strict';

const E = window.BuildEngine, { AREAS, SAY, HELLO, SILLY, solution } = window.BuildLevels;
const ART = '/assets/clay/build/';
const MACHINES = AREAS.slice(0, 4).map(a => a.id);
const NAMES = { bridge: 'Bridge', ramp: 'Ramp', lever: 'Lever', pulley: 'Pulley' };
const BADGES = {
  build_first:  { em: '🌉', name: 'Bridge Builder', desc: 'Build a bridge that holds' },
  build_truss:  { em: '🔺', name: 'Triangle Power', desc: 'Finish the great truss bridge' },
  build_fix:    { em: '🔧', name: 'Try, Try Again', desc: 'Fix 5 builds that didn’t work at first' },
  build_machines:{ em: '⚙️', name: 'Machine Master', desc: 'Finish every ramp, lever and pulley' },
  build_perfect:{ em: '💎', name: 'Smart Builder', desc: 'Get 3 stars on every level in one place' },
  build_boss:   { em: '👷', name: 'Harbour Boss', desc: 'Finish all the big jobs' },
  build_band_2: { em: '🥈', name: 'Ages 7–8 Builder', desc: 'Finish Ramp Rock and Lever Landing' },
  build_band_3: { em: '🥇', name: 'Ages 8–10 Builder', desc: 'Finish Bridge Bay and Big Jobs Harbour' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
const svg = d => '<svg viewBox="0 0 48 48" aria-hidden="true">' + d + '</svg>';
const LINE = 'fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  bridge: svg('<path d="M4 34H44M4 34 14 18 24 34 34 18 44 34M14 18H34" ' + LINE + '/>'),
  ramp: svg('<path d="M4 38H44V14Z" ' + LINE + '/><rect x="15" y="9" width="12" height="12" rx="3" transform="rotate(-30 21 15)" fill="currentColor"/>'),
  lever: svg('<path d="M4 32 44 16" ' + LINE + '/><path d="M18 42 24 26 32 42Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="10" cy="20" r="6" fill="currentColor"/>'),
  pulley: svg('<circle cx="24" cy="14" r="9" ' + LINE + '/><path d="M15 14V32M33 14V42" ' + LINE + '/><rect x="8" y="31" width="14" height="12" rx="3" fill="currentColor"/>'),
  bin: svg('<path d="M10 14h28M19 13V8h10v5M14 15l2 25h16l2-25" ' + LINE + '/>'),
  undo: svg('<path d="M17 10 8 19l9 9M9 19h18a11 11 0 0 1 0 22H17" ' + LINE + '/>'),
  left: svg('<path d="M30 10 16 24 30 38" ' + LINE + '/>'), right: svg('<path d="M18 10 32 24 18 38" ' + LINE + '/>'),
  speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
};

const app = document.getElementById('app');
const backBtn = document.getElementById('backBtn');
const soundBtn = document.getElementById('soundBtn');
const where = document.getElementById('where');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);

let G = null;       // the level being played
let screenId = 0;   // goes up on every screen change, so late timers can tell they are stale
let back = null;    // what the button in the corner does

/* ---------- saving ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } }
};
const PROGRESS = 'crabcake_bb_progress_v1';   // { stars: { bridge: [3, 2, …] }, fixed: 0 }
const loadProgress = () => Object.assign({ stars: {}, fixed: 0 }, store.get(PROGRESS, {}));
const starsOf = (p, area) => area.levels.map((l, i) => (p.stars[area.id] || [])[i] || 0);
const isDone = (p, id) => starsOf(p, AREAS.find(a => a.id === id)).every(Boolean);

function award(id, list) {
  const all = store.get('crabcake_badges_v1', {});
  if (all[id]) return;
  all[id] = { earned: true, date: new Date().toLocaleDateString() };
  store.set('crabcake_badges_v1', all);
  list.push(id);
}

/* ---------- sound ---------- */
let soundOn = store.get('crabcake_bb_sound_v1', true) !== false;
const clips = {};
/* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
const music = new Audio(ART + 'audio/music-soft.mp3');
music.loop = true;
music.preload = 'none';
function sfx(name, volume) {
  if (!soundOn) return;
  const a = (clips[name] || (clips[name] = new Audio(ART + 'audio/' + name + '.mp3'))).cloneNode();
  a.volume = volume || 0.5;
  a.play().catch(() => {});
}
const playMusic = () => { if (soundOn && !document.hidden) music.play().catch(() => {}); };
addEventListener('pointerup', playMusic, { once: true });

Crab.setup({
  game: 'build', muted: () => !soundOn,
  lines: { hello: HELLO, silly: SILLY }, voice: 'build',
  playing: () => !(G && G.running),
  seat: () => document.querySelector('.bb-say img, .bb-hero img')
});
document.addEventListener('voicetalk', e => { music.volume = e.detail ? 0.4 : 1; });
function showSound() {
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', soundOn);
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  store.set('crabcake_bb_sound_v1', soundOn);
  showSound();
  if (soundOn) playMusic(); else { Crab.hush(); music.pause(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) music.pause(); else if (music.currentTime) playMusic(); });

/* ---------- helpers ---------- */
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  if (tag === 'button') n.type = 'button';
  return n;
}
function button(cls, html, fn, label) {
  const b = el('button', cls, html);
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', fn);
  return b;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const tell = text => { document.getElementById('live').textContent = text; };
const starRow = (n, cls) => [0, 1, 2].map(i => '<i class="bb-star ' + (cls || '') + (i < n ? ' on' : '') + '" style="--d:' + (0.2 + i * 0.25) + 's"></i>').join('');
function replay(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
const nice = n => String(Math.round(n * 10) / 10);

function toast(ids) {
  const box = document.getElementById('toast');
  ids.forEach((id, i) => setTimeout(() => {
    box.innerHTML = '<i>' + BADGES[id].em + '</i><span>New badge!<b>' + BADGES[id].name + '</b>' + BADGES[id].desc + '</span>';
    box.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => box.classList.remove('show'), 3000);
  }, i * 3400));
}

/* The child's own avatar, in a hard hat: drawn once for the canvas, or moving on the start screen */
const GEAR = { hat: 'hardhat' }, hasKid = typeof CrabcakeAvatar !== 'undefined' && CrabcakeAvatar.sheet;
let sheet = null, kid = null;
const kidSheet = () => sheet = sheet || (hasKid ? CrabcakeAvatar.sheet({ height: 256, gear: GEAR, actions: ['idle', 'walk', 'cheer', 'oops', 'think', 'jump', 'swim'] }).catch(() => null) : Promise.resolve(null));

function newScreen(title, backText, onBack) {
  screenId++;
  if (G) { cancelAnimationFrame(G.raf); G.watch.disconnect(); }
  G = null;
  if (kid) kid.destroy();
  kid = null;
  Crab.hush();
  where.textContent = title;
  backBtn.textContent = backText;
  back = onBack;
  scrollTo(0, 0);
}

/* ---------- start screen: the five places ---------- */
function showMap() {
  newScreen('', 'Home', () => { location.href = '/'; });
  const p = loadProgress(), mine = startArea(p), home = el('div', 'bb-home'), wrap = el('div', 'cc-wrap');
  wrap.innerHTML = '<div class="bb-hero"><img src="' + Crab.art('silly') + '" alt="Captain Crabcake in a hard hat">' +
    '<div><h1 class="cc-sign">Build-It Bay</h1><p>Build bridges that hold, and lift things much heavier than you!</p></div><a class="bb-kid" href="/avatar.html"><span></span><b></b></a></div>';
  const map = el('div', 'bb-map');
  AREAS.forEach(area => {
    const got = starsOf(p, area), all = got.reduce((a, b) => a + b, 0);
    map.append(button('cc-card cc-pop bb-area' + (area === mine ? ' is-next' : ''),
      '<img src="' + ART + 'card-' + area.id + '.webp" alt="" width="640" height="480"><b>' + area.name + '</b><span>' + area.idea + '</span>' +
      '<span class="bb-area-foot"><i class="cc-tag">' + area.grade + '</i><i class="bb-count"><i class="bb-star mini on"></i>' + all + ' of ' + got.length * 3 + '</i></span>',
      () => { sfx('pop'); showArea(area); }));
  });
  wrap.append(map);
  home.append(wrap);
  app.replaceChildren(home);
  home.querySelector('.bb-kid b').textContent = hasKid && CrabcakeAvatar.isCustomised() ? 'Change me' : 'Make your own!';
  if (hasKid) { kid = CrabcakeAvatar.mount(home.querySelector('.bb-kid span'), { pet: false, gear: GEAR }); kid.play('wave', 4); }
}
/* The place to point at: the one for the child's age, or the first that isn't finished */
function startArea(p) {
  const young = params.get('band') === 'band_2' || params.get('grade') === 'grade_2', order = young ? [1, 2, 3, 0, 4] : [0, 1, 2, 3, 4];
  return AREAS[order.find(i => !starsOf(p, AREAS[i]).every(Boolean)) ?? order[0]];
}

function showArea(area) {
  newScreen(area.name, 'Map', showMap);
  const got = starsOf(loadProgress(), area), next = got.findIndex(s => !s);
  const page = el('div', 'bb-home'), wrap = el('div', 'cc-wrap');
  wrap.innerHTML = '<div class="bb-hero is-area"><img src="' + Crab.art('still') + '" alt=""><div><h1 class="cc-sign">' + area.name + '</h1><p>' + area.intro + '</p></div></div>';
  const row = el('div', 'bb-levels');
  area.levels.forEach((l, i) => {
    const shut = next >= 0 && i > next;
    const b = button('cc-btn cc-pop bb-level' + (i === next ? ' is-next' : '') + (got[i] ? ' is-done' : ''),
      '<b>' + (i + 1) + '</b><span>' + l.name + '</span><span class="bb-row">' + starRow(got[i], 'mini') + '</span>',
      () => { sfx('pop'); play(area, i); },
      'Level ' + (i + 1) + ', ' + l.name + (got[i] ? ', ' + got[i] + ' of 3 stars' : shut ? ', locked' : ''));
    b.disabled = shut;
    row.append(b);
  });
  wrap.append(row);
  page.append(wrap);
  app.replaceChildren(page);
  Crab.say(area.intro);
  row.children[next < 0 ? 0 : next].focus({ preventScroll: true });
}

/* ---------- playing a level ---------- */
function play(area, i) {
  const top = area.levels[i];
  newScreen(area.name + ' ' + (i + 1), 'Levels', () => showArea(area));
  G = { area, i, top, step: 0, wrong: 0, low: 3, running: false, fails: 0, everFailed: false, id: screenId };
  const page = el('div', 'bb-play');
  G.box = el('section', 'bb-scene');
  G.canvas = el('canvas');
  G.box.append(G.canvas);
  G.panel = el('section', 'bb-panel');
  page.append(G.box, G.panel);
  app.replaceChildren(page);
  G.scene = BuildScene(G.canvas);
  G.scene.calm = calm.matches;
  G.watch = new ResizeObserver(() => { if (G) G.scene.resize(); });
  G.watch.observe(G.box);
  const g = G;
  kidSheet().then(s => { if (g === G) G.scene.setKid(s); });
  touches(G.canvas);
  if (top.steps) choose(true); else setUp(top, top.say);
  let last = performance.now();
  const loop = now => {
    if (g !== G) return;
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (G.tick) G.tick(dt);
    G.scene.frame(dt);
    G.raf = requestAnimationFrame(loop);
  };
  G.raf = requestAnimationFrame(loop);
}

function wordsRow(text) {
  const say = el('div', 'bb-say', '<img src="' + Crab.art('still') + '" alt="">');
  G.words = el('h2', '', text);
  G.words.tabIndex = -1;
  say.append(G.words, button('cc-btn is-second is-round', ICON.speak, () => Crab.say(G.words.textContent), 'Read it to me'));
  return say;
}
/* Shows a text and reads it */
function speak(text) {
  G.words.textContent = [].concat(text).join(' ');
  tell(G.words.textContent);
  return Crab.say(text);
}

/* The view a machine starts with */
function startSet(l) {
  if (l.type === 'ramp') return { len: l.lens[0], ground: l.grounds ? l.grounds[0] : '' };
  if (l.type === 'lever') return l.balance ? { sack: l.sacks[0], at: 1 } : { pivot: 5, bags: 0 };
  return { wheels: 0, pals: 0 };
}

/* Get a build ready: the scene, the words and the controls */
function setUp(l, words) {
  const g = G;
  G.l = l;
  G.hints = 0;
  G.tick = null;
  G.pieces = [];
  G.past = [];
  G.from = null;
  G.ghost = null;
  G.cursor = null;
  G.taking = false;
  G.set = l.type === 'bridge' ? null : startSet(l);
  if (l.type === 'bridge') { G.pegs = E.pegs(l); G.canvas.tabIndex = 0; } else G.canvas.removeAttribute('tabindex');
  G.canvas.setAttribute('role', 'img');
  G.canvas.setAttribute('aria-label', l.type === 'bridge' ? 'Building place. Use the arrow keys to move between the dots, and Enter to join two of them.' : NAMES[l.type] + ' and a ' + (l.thing === 'eggs' ? 'basket of eggs' : l.thing));
  G.scene.show(l);
  G.tools = el('div', 'bb-tools is-' + l.type);
  const foot = el('div', 'bb-foot');
  G.hint = button('cc-btn is-plain bb-small', 'Hint', hint);
  G.go = button('cc-btn cc-pop bb-go', l.type === 'bridge' ? 'Test it!' : 'Go!', () => { if (!G.running) go(); });
  foot.append(G.hint, G.go);
  G.panel.className = 'bb-panel';
  G.panel.replaceChildren(wordsRow(words), G.tools, foot);
  controls();
  look();
  tell(words);
  Crab.say(words).then(() => { if (g === G && l.type === 'bridge' && G.i === 0 && !G.pieces.length && !G.top.steps) G.nudge = true; });
}

/* What the canvas shows while the child is building */
function look(extra) {
  const l = G.l;
  if (l.type === 'bridge') {
    const joins = G.from ? G.pegs.all.filter(p => kindFor(G.from, p) && !G.pieces.some(q => E.sameSpot(q, G.from, p))) : null;
    G.scene.view = Object.assign({ pieces: G.pieces, pegs: G.pegs.all, fixed: G.pegs.fixed, from: G.from, joins, finger: G.finger, ghost: G.ghost, cursor: G.cursor }, extra);
  } else G.scene.view = Object.assign({ set: G.set }, extra);
}

/* ---------- controls ---------- */
function chips(title, list, now, pick) {
  const box = el('div', 'bb-group', '<b>' + title + '</b>'), row = el('div', 'bb-chips');
  list.forEach(([value, face, label]) => {
    const b = button('bb-chip' + (value === now ? ' is-on' : ''), face, () => { if (!G.running) { sfx('pop', .35); pick(value); } }, label);
    b.setAttribute('aria-pressed', value === now);
    row.append(b);
  });
  box.append(row);
  return box;
}
function counter(title, now, min, max, change, icons) {
  const box = el('div', 'bb-group', '<b>' + title + '</b>'), row = el('div', 'bb-chips');
  const step = (by, face, name) => {
    const b = button('bb-chip is-step', face, () => { if (!G.running) { sfx('pop', .35); change(now + by); } }, name);
    b.disabled = now + by < min || now + by > max;
    return b;
  };
  const what = title === 'Move it' ? 'sandbag' : title.toLowerCase();
  row.append(step(-1, icons ? ICON.left : '−', icons ? 'Move the ' + what + ' left' : 'Fewer ' + what));
  row.append(icons ? el('span', 'bb-num', icons) : el('span', 'bb-num', now));
  row.append(step(1, icons ? ICON.right : '+', icons ? 'Move the ' + what + ' right' : 'More ' + what));
  box.append(row);
  return box;
}
/* Two bars to compare: how hard the job is, and how strong the child is */
function bars(title, need, power, note) {
  const top = Math.max(need, power) * 1.05, ok = need <= power, row = (name, n, cls) => '<span>' + name + '</span><i class="bb-bar-line ' + cls + '"><i style="width:' + Math.max(4, n / top * 100) + '%"></i></i><b>' + nice(n) + '</b>';
  return el('div', 'bb-bars' + (ok ? ' is-ok' : ''), row(title, need, 'is-need') + row('Your strength', power, 'is-power') + (note || ''));
}
/* Redraws the controls. Keeps the keyboard focus on the same button */
function controls() {
  const l = G.l, tools = G.tools, had = tools.contains(document.activeElement) && document.activeElement.getAttribute('aria-label');
  const set = change => { Object.assign(G.set, change); G.dirty = true; controls(); look(); };
  tools.replaceChildren();
  if (l.type === 'bridge') {
    const n = G.pieces.length;
    const count = el('p', 'bb-pieces', '<b>' + n + '</b> ' + (n === 1 ? 'piece' : 'pieces') + '<span><i class="bb-star mini on"></i><i class="bb-star mini on"></i><i class="bb-star mini on"></i> ' + l.par + ' or fewer</span>');
    const undo = button('bb-chip is-wide', ICON.undo + '<span>Undo</span>', () => {
      if (G.running || !G.past.length) return;
      sfx('pop', .35); G.pieces = G.past.pop(); G.from = null; controls(); look();
    }, 'Undo');
    undo.disabled = !G.past.length;
    const take = button('bb-chip is-wide' + (G.taking ? ' is-on' : ''), ICON.bin + '<span>Take out</span>', () => {
      if (G.running) return;
      sfx('pop', .35); G.taking = !G.taking; G.from = null; controls(); look();
    }, 'Take out a piece');
    take.setAttribute('aria-pressed', G.taking);
    take.disabled = !n && !G.taking;
    tools.append(count, undo, take);
  }
  if (l.type === 'ramp') {
    if (l.lens.length > 1) tools.append(chips('How long?', l.lens.map(n => [n, String(n), 'Ramp of ' + n]), G.set.len, len => set({ len })));
    if (l.grounds) tools.append(chips('On top', l.grounds.map(g => [g, E.GROUND[g].name]), G.set.ground, ground => set({ ground })));
    if (!l.down) tools.append(bars('Push you need', E.ramp(l, G.set).push, l.power));
  }
  if (l.type === 'lever' && l.balance) {
    if (l.sacks.length > 1) tools.append(chips('Pick one', l.sacks.map(n => [n, String(n), 'Sandbag of ' + n]), G.set.sack, sack => set({ sack })));
    tools.append(counter('Move it', G.set.at, 1, 4, at => set({ at }), '<img src="' + ART + 'bag.webp" alt="">'));
  }
  if (l.type === 'lever' && !l.balance) {
    tools.append(counter('Wedge', G.set.pivot, 1, 7, pivot => set({ pivot }), '<img src="' + ART + 'wedge.webp" alt="">'));
    if (l.bags) tools.append(counter('Sandbags', G.set.bags, 0, l.bags, bags => set({ bags })));
  }
  if (l.type === 'pulley') {
    const r = E.pulley(l, G.set);
    tools.append(counter('Wheels', G.set.wheels, 0, 4, wheels => set({ wheels })));
    if (l.pals) tools.append(counter('Friends', G.set.pals, 0, l.pals, pals => set({ pals })));
    tools.append(bars('Pull you need', r.pull, r.power, l.rope ? '<em class="' + (r.rope > l.rope ? 'is-over' : '') + '">Rope: ' + r.rope + ' of ' + l.rope + '</em>' : ''));
  }
  if (had) { const again = [...tools.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === had && !b.disabled); if (again) again.focus({ preventScroll: true }); }
}

/* ---------- building a bridge with a finger, a mouse or the keyboard ---------- */
function kindFor(a, b) {
  if (E.canJoin('road', a, b, G.pegs.fixed)) return 'road';
  const other = G.l.kinds.find(k => k !== 'road');
  return other && E.canJoin(other, a, b, G.pegs.fixed) ? other : '';
}
const samePeg = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
function nearest(at, reach) {
  let best = null, d = reach;
  G.pegs.all.forEach(p => { const k = Math.hypot(p[0] - at.x, p[1] - at.y); if (k < d) { d = k; best = p; } });
  return best;
}
function join(a, b) {
  const there = G.pieces.find(q => E.sameSpot(q, a, b));
  if (there) return true;
  const kind = kindFor(a, b);
  if (!kind) {
    replay(G.box, 'cc-shake');
    sfx('bonk', .4);
    speak(G.l.kinds.length === 1 || (a[1] === 0 && b[1] === 0) ? SAY.roadonly : SAY.far);
    return false;
  }
  change(G.pieces.concat({ kind, a, b }));
  sfx(kind === 'rope' ? 'rope' : 'hammer', .5);
  return true;
}
function change(pieces) {
  G.past.push(G.pieces);
  G.pieces = pieces;
  controls();
  if (G.hints < 2) G.ghost = null; else G.ghost = solution(G.l).filter(p => !pieces.some(q => E.sameSpot(q, p.a, p.b)));
}
function takeAt(at) {
  let best = null, d = .34;
  G.pieces.forEach(p => {
    const [ax, ay] = p.a, [bx, by] = p.b, dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((at.x - ax) * dx + (at.y - ay) * dy) / (dx * dx + dy * dy)));
    const far = Math.hypot(ax + dx * k - at.x, ay + dy * k - at.y);
    if (far < d) { d = far; best = p; }
  });
  if (!best) return;
  change(G.pieces.filter(p => p !== best));
  sfx('pop', .4);
  if (!G.pieces.length) { G.taking = false; controls(); }
}
function tapPeg(p) {
  if (!p) { G.from = null; return; }
  if (!G.from) { G.from = p; sfx('pop', .3); return; }
  if (!samePeg(G.from, p)) join(G.from, p);
  G.from = null;
}
function touches(canvas) {
  let down = null;
  const busy = () => !G || G.running || G.choosing || G.over || !G.l;
  canvas.addEventListener('pointerdown', e => {
    if (busy() || e.button) return;
    const at = G.scene.at(e.clientX, e.clientY);
    if (G.l.type === 'lever') {
      down = { id: e.pointerId, lever: true };
      canvas.setPointerCapture(e.pointerId);
      return dragLever(at);
    }
    if (G.l.type !== 'bridge') return;
    G.cursor = null;
    if (G.taking) { takeAt(at); return look(); }
    const p = nearest(at, .62);
    down = { id: e.pointerId, peg: p, start: G.from, moved: false };
    canvas.setPointerCapture(e.pointerId);
    if (!G.from) tapPeg(p); else down.second = true;
    look();
  });
  canvas.addEventListener('pointermove', e => {
    if (!down || e.pointerId !== down.id || busy()) return;
    const at = G.scene.at(e.clientX, e.clientY);
    if (down.lever) return dragLever(at);
    if (!down.peg) return;
    if (down.second && Math.hypot(at.x - down.peg[0], at.y - down.peg[1]) > .6) { G.from = down.peg; down.second = false; } // a drag from a new dot starts there
    if (down.second) return;
    const p = nearest(at, .36);
    G.finger = at;
    // drag along the dots to lay several pieces in one go
    if (p && !samePeg(p, G.from) && G.from && kindFor(G.from, p)) { join(G.from, p); G.from = p; down.moved = true; }
    look();
  });
  const up = e => {
    if (!down || e.pointerId !== down.id) return;
    const d = down;
    down = null;
    if (busy() || d.lever) return;
    const at = G.scene.at(e.clientX, e.clientY), p = nearest(at, .62);
    G.finger = null;
    if (e.type === 'pointercancel') G.from = null;
    else if (d.second) tapPeg(d.peg);
    else if (d.moved) G.from = null;
    else if (d.peg && p && !samePeg(p, d.peg)) tapPeg(p); // let go on a dot that is too far
    look();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', e => {
    if (busy() || G.l.type !== 'bridge') return;
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!by && e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape') return;
    e.preventDefault();
    if (!G.cursor) G.cursor = G.pegs.all.find(p => p[0] === 0 && p[1] === 0);
    else if (by) {
      const [x, y] = G.cursor;
      const next = G.pegs.all.filter(p => (p[0] - x) * by[0] + (p[1] - y) * by[1] > 0)
        .sort((a, b) => Math.abs(a[0] - x) + Math.abs(a[1] - y) + 3 * (by[0] ? Math.abs(a[1] - y) : Math.abs(a[0] - x)) - (Math.abs(b[0] - x) + Math.abs(b[1] - y) + 3 * (by[0] ? Math.abs(b[1] - y) : Math.abs(b[0] - x))))[0];
      if (next) G.cursor = next;
    } else if (e.key === 'Escape') G.from = null;
    else tapPeg(G.cursor);
    const [x, y] = G.cursor;
    tell('Dot ' + (x + 1) + (y === 0 ? ', on the road' : y < 0 ? ', above the road' : ', below the road') + (G.pegs.fixed[E.id(x, y)] ? ', fixed' : '') + (samePeg(G.from, G.cursor) ? ', picked' : ''));
    look();
  });
}
function dragLever(at) {
  const l = G.l, key = l.balance ? 'at' : 'pivot', v = Math.round(l.balance ? at.x - 4 : at.x);
  const now = Math.min(l.balance ? 4 : 7, Math.max(1, v));
  if (now === G.set[key] || at.x < .3) return;
  G.set[key] = now;
  sfx('pop', .25);
  controls();
  look();
}

/* ---------- hints ---------- */
function hint() {
  if (G.running) return;
  G.hints++;
  G.hint.classList.remove('is-ready');
  const l = G.l;
  if (G.hints === 1) return speak(l.hint);
  if (l.type === 'bridge') { G.ghost = solution(l).filter(p => !G.pieces.some(q => E.sameSpot(q, p.a, p.b))); look(); return speak(SAY.show); }
  // show the best build, so that the child only has to try it
  const top = E.best(l), c = E.choices(l).find(x => { const r = E.RUN[l.type](l, x); return r.ok && r.cost === top; });
  G.set = Object.assign({}, c);
  controls(); look(); speak(l.hint);
}

/* ---------- trying it out ---------- */
function setRunning(on) {
  G.running = on;
  G.panel.classList.toggle('is-running', on);
  G.go.disabled = on;
  G.hint.disabled = on;
}
/* Runs fn(k) with k from 0 to 1, for the given seconds. Resolves false when the child left. */
function play01(seconds, fn) {
  const g = G;
  return new Promise(done => {
    let k = 0;
    G.tick = dt => {
      k = Math.min(1, k + dt / seconds);
      fn(k);
      if (k === 1) { G.tick = null; done(true); }
    };
    const gone = setInterval(() => { if (g !== G) { clearInterval(gone); done(false); } else if (k === 1) clearInterval(gone); }, 200);
  });
}
function failed(lines) {
  setRunning(false);
  G.fails++;
  G.everFailed = true;
  look();
  document.dispatchEvent(new CustomEvent('crabreact', { detail: 'wrong' }));
  speak(lines);
  if (G.fails >= 2 && G.hints < 2) G.hint.classList.add('is-ready');
  G.go.focus({ preventScroll: true });
}
async function go() {
  if (G.over) return;
  const l = G.l;
  if (l.type === 'bridge' && !G.pieces.length) { speak(SAY.empty); replay(G.box, 'cc-squish'); return; }
  Crab.hush();
  G.from = null;
  setRunning(true);
  await ({ bridge: runBridge, ramp: runRamp, lever: runLever, pulley: runPulley })[l.type]();
}

async function runBridge() {
  const g = G, l = G.l, T = E.Bridge(l, G.pieces), S = G.scene;
  let spare = 0, broke = 0, steps = 0;
  G.scene.view = Object.assign(G.scene.view, { test: T, ghost: null });
  await new Promise(done => {
    G.tick = dt => {
      spare += dt;
      while (spare >= E.STEP && T.state !== 'done' && T.state !== 'fell') {
        spare -= E.STEP;
        T.step();
        while (broke < T.broken.length) { S.snap(T.broken[broke++]); sfx('snap', .55); }
        if (T.state === 'go' && ++steps % 24 === 0) sfx('step', .25);
      }
      if (T.state === 'done' || T.state === 'fell') { G.tick = null; done(); }
    };
  });
  if (g !== G) return;
  if (T.state === 'done') { await wait(500); if (g === G) finished(G.pieces.length); return; }
  // down into the water, and a swim back
  T.fallX = Math.min(l.gap - .3, Math.max(.3, T.fall.x)); T.fallY = 0;
  let wet = false;
  const here = await play01(2.1, k => {
    S.view.sink = k * 2.1;
    for (let n = 0; n < 1; n++) if (T.state === 'fell') T.step();
    while (broke < T.broken.length) S.snap(T.broken[broke++]);
    if (!wet && k > .18) { wet = true; sfx('splash', .5); S.splash(T.fallX, (l.down || 0) + .6); }
  });
  if (!here || g !== G) return;
  const props = G.pieces.some(p => p.kind !== 'road');
  failed(T.fall.first ? SAY.hole : T.fall.sag && !T.broken.length ? SAY.sag : !props ? (l.towers ? SAY.noropes : SAY.bare) : SAY.snap);
}

async function runRamp() {
  const g = G, l = G.l, c = G.set, r = E.ramp(l, c), show = extra => look(extra);
  if (r.why === 'room' && !r.ok) { sfx('bonk'); await play01(.7, () => show({ bonk: true, kid: 'oops' })); if (g === G) failed(SAY.room); return; }
  if (l.down) {
    const secs = r.ok ? 1.2 + (4 - r.speed) * .7 : r.why === 'fast' ? .75 : 1.2, end = r.ok ? -.12 : r.why === 'fast' ? -.42 : .72;
    sfx('slide', .4);
    if (!await play01(secs, k => { const q = r.why === 'fast' && !r.ok ? k * k : k; show({ u: 1.12 + (end - 1.12) * q, kid: 'idle', tumble: r.why === 'fast' && !r.ok ? -q * .8 : 0 }); }) || g !== G) return;
    if (r.ok) return finished(r.cost);
    if (r.why === 'fast') sfx('bonk');
    await play01(.9, () => show({ u: end, kid: 'oops', tumble: r.why === 'fast' ? -.8 : 0 }));
    if (g === G) failed(SAY[r.why]);
    return;
  }
  const secs = 1.4 + c.len * .32, stopAt = .34;
  let feet = 0;
  const walk = k => { const n = Math.floor(k * secs * 2.4); if (n !== feet) { feet = n; sfx('step', .25); } };
  if (r.ok) {
    if (!await play01(secs, k => { walk(k); show({ u: -.1 + k * (1.1 + 1.15 / c.len), kid: 'walk' }); }) || g !== G) return;
    return finished(r.cost);
  }
  if (!await play01(1.3, k => { walk(k * .5); show({ u: -.1 + (stopAt + .1) * (1 - Math.pow(1 - k, 2)), kid: 'walk' }); }) || g !== G) return;
  sfx('slide', .4);
  if (!await play01(.8, k => show({ u: stopAt - (stopAt + .1) * k * k, kid: 'oops' })) || g !== G) return;
  failed(SAY.steep);
}

async function runLever() {
  const g = G, l = G.l, r = E.lever(l, G.set);
  if (l.balance) {
    sfx('creak', .4);
    if (!await play01(1.6, k => look({ tip: r.tip ? r.tip * (1 - Math.pow(1 - k, 3)) : Math.sin(k * 14) * .1 * (1 - k), kid: 'think' })) || g !== G) return;
    if (r.ok) return finished(0);
    sfx('bonk', .4);
    await play01(1, () => look({ tip: r.tip, kid: 'oops' }));
    if (g === G) failed(SAY[(l.sacks.length > 1 ? '' : 'far') + (r.tip > 0 ? 'right' : 'left')]);
    return;
  }
  sfx('jump', .45);
  if (!await play01(.75, k => look({ jump: k, tip: -1, kid: 'jump' })) || g !== G) return;
  sfx(r.tip > 0 ? 'creak' : 'bonk', .45);
  if (r.tip < 0) {
    if (!await play01(1.1, k => look({ jump: 1, tip: -1 + Math.sin(k * 16) * .04 * (1 - k), kid: 'oops' })) || g !== G) return;
    return failed(l.bags ? SAY.morebags : SAY.tooheavy);
  }
  if (!await play01(.8, k => look({ jump: 1, tip: -1 + 2 * (1 - Math.pow(1 - k, 3)), kid: 'cheer' })) || g !== G) return;
  if (r.ok) {
    if (l.reach && !await play01(.9, k => look({ jump: 1, tip: 1, slide: Math.max(.001, k), kid: 'cheer' }))) return;
    if (g === G) finished(r.cost, { jump: 1, tip: 1, slide: l.reach ? 1 : 0 });
    return;
  }
  await play01(1, () => look({ jump: 1, tip: 1, kid: 'think' }));
  if (g === G) failed(SAY.low);
}

async function runPulley() {
  const g = G, l = G.l, r = E.pulley(l, G.set);
  if (r.why === 'nowheel' && !r.ok) { await play01(.8, () => look({ kid: 'think' })); if (g === G) failed(SAY.nowheel); return; }
  if (r.why === 'rope' && !r.ok) {
    if (!await play01(1.3, k => look({ up: Math.min(k * 1.4, l.rope / r.rope) * .9, pulling: true })) || g !== G) return;
    sfx('bonk');
    await play01(.7, () => look({ up: l.rope / r.rope * .9, kid: 'oops' }));
    if (g === G) failed(SAY.rope);
    return;
  }
  if (!r.ok) {
    sfx('rope');
    if (!await play01(1.6, k => look({ up: Math.abs(Math.sin(k * 9)) * .03, pulling: true })) || g !== G) return;
    await play01(.6, () => look({ kid: 'oops' }));
    if (g === G) failed(l.pals ? SAY.pullpals : SAY.pull);
    return;
  }
  const secs = 1.3 + G.set.wheels * .55;
  let tugs = -1;
  if (!await play01(secs, k => { const n = Math.floor(k * secs * 1.6); if (n !== tugs) { tugs = n; sfx('rope', .4); } look({ up: k, pulling: true }); }) || g !== G) return;
  if (!await play01(.8, k => look({ up: 1, slide: k })) || g !== G) return;
  finished(r.cost, { up: 1, slide: 1 });
}

/* ---------- a build that works ---------- */
function finished(cost, stay) {
  const stars = E.stars(G.l, cost), last = !G.top.steps || G.step === G.top.steps.length - 1;
  const still = { ramp: G.l.down ? { u: -.12 } : { u: 1 + 1.15 / (G.set ? G.set.len : 1) } }[G.l.type] || stay || {};
  if (G.l.type !== 'bridge') look(Object.assign({}, still, { kid: 'cheer' }));
  G.low = Math.min(G.low, stars);
  if (last) return win(stars);
  // the next step of a big job
  sfx('good');
  G.scene.party();
  setRunning(false);
  G.step++;
  const g = G;
  document.dispatchEvent(new CustomEvent('crabreact', { detail: 'right' }));
  G.panel.replaceChildren(wordsRow(SAY.step), stepRow(), el('div', 'bb-btns'));
  G.panel.lastChild.append(button('cc-btn cc-pop', 'Next step', () => { if (g === G) { sfx('pop'); choose(); } }));
  G.panel.lastChild.firstChild.focus({ preventScroll: true });
  speak(SAY.step);
}
function stepRow() {
  const row = el('ol', 'bb-steps');
  G.top.steps.forEach((s, k) => row.append(el('li', k < G.step ? 'is-done' : k === G.step ? 'is-now' : '', k < G.step ? ICON[s.type] : String(k + 1))));
  return row;
}
/* Big jobs: which machine is right for this step? */
function choose(first) {
  const l = G.l = G.top.steps[G.step];
  G.choosing = true;
  G.set = l.type === 'bridge' ? null : startSet(l);
  G.canvas.removeAttribute('tabindex');
  G.canvas.setAttribute('role', 'img');
  G.canvas.setAttribute('aria-label', 'The job');
  G.scene.show(l);
  G.scene.view = l.type === 'bridge' ? { pieces: [], pegs: [], fixed: {}, kid: 'think' } : { set: G.set, hide: true, kid: 'think' };
  const picks = el('div', 'bb-picks');
  MACHINES.forEach(m => picks.append(button('cc-btn cc-pop bb-pick is-' + m, ICON[m] + '<span>' + NAMES[m] + '</span>', e => pickMachine(m, e.currentTarget))));
  const words = (first ? [G.top.say] : []).concat(l.ask);
  G.panel.className = 'bb-panel';
  G.panel.replaceChildren(wordsRow(words.join(' ')), stepRow(), picks);
  tell(words.join(' '));
  Crab.say(words);
}
function pickMachine(m, b) {
  const l = G.l;
  if (m !== l.type) {
    G.wrong++;
    b.disabled = true;
    replay(b, 'cc-shake');
    sfx('wrong', .4);
    document.dispatchEvent(new CustomEvent('crabreact', { detail: 'wrong' }));
    Crab.say(SAY['not' + l.type]);
    tell(SAY['not' + l.type]);
    G.words.textContent = SAY['not' + l.type] + ' ' + l.ask;
    return;
  }
  sfx('good', .5);
  G.choosing = false;
  setUp(l, SAY['do' + m]);
}

/* ---------- the end of a level ---------- */
function win(own) {
  const { area, i, top } = G, me = screenId;
  const stars = top.steps ? Math.max(1, 3 - (G.wrong > 0 ? 1 : 0) - (G.low < 3 ? 1 : 0)) : own;
  const p = loadProgress(), mine = p.stars[area.id] || (p.stars[area.id] = []);
  for (let k = 0; k < i; k++) mine[k] = mine[k] || 0; // no holes in the saved list
  mine[i] = Math.max(stars, mine[i] || 0);
  if (G.everFailed) p.fixed++;
  store.set(PROGRESS, p);

  const plays = store.get('crabcake_plays_v1', {});
  plays.builditbay = (plays.builditbay || 0) + 1;
  plays._total = (plays._total || 0) + 1;
  store.set('crabcake_plays_v1', plays);

  const fresh = [], done = id => isDone(p, id);
  if (area.id === 'bridge') award('build_first', fresh);
  if (starsOf(p, AREAS[0])[7]) award('build_truss', fresh);
  if (p.fixed >= 5) award('build_fix', fresh);
  if (done('ramp') && done('lever') && done('pulley')) award('build_machines', fresh);
  if (AREAS.some(a => starsOf(p, a).every(s => s === 3))) award('build_perfect', fresh);
  if (done('jobs')) award('build_boss', fresh);
  if (done('ramp') && done('lever')) award('build_band_2', fresh);
  if (done('bridge') && done('jobs')) award('build_band_3', fresh);
  if (new Date().getHours() < 8) award('cg_earlybird', fresh);
  if (plays._total >= 10) award('cg_dedicated', fresh);
  if (Object.keys(store.get('crabcake_badges_v1', {})).length >= 10) award('cg_collector', fresh);

  G.over = true;
  G.scene.party();
  sfx('win');
  document.dispatchEvent(new CustomEvent('crabreact', { detail: 'win' }));

  const last = i === area.levels.length - 1, whole = last && done(area.id), nextArea = AREAS[AREAS.indexOf(area) + 1];
  const line = whole ? SAY.area : stars < 3 && !top.steps ? SAY.fewer : Crab.TALK.right[(i * 5 + stars) % Crab.TALK.right.length];
  const box = el('div', 'bb-done', '<div class="bb-big-stars" data-crab-clear role="img" aria-label="' + stars + ' of 3 stars">' + starRow(stars) + '</div>');
  box.append(el('h2', '', line), el('p', 'bb-fact', '<img src="/assets/clay/sidekick/still.webp" alt=""><span></span>'));
  box.querySelector('.bb-fact span').textContent = top.fact;
  const btns = el('div', 'bb-btns');
  if (!last) btns.append(button('cc-btn cc-pop', 'Next level', () => { sfx('pop'); play(area, i + 1); }));
  else if (nextArea) btns.append(button('cc-btn cc-pop', 'Go to ' + nextArea.name, () => { sfx('pop'); showArea(nextArea); }));
  btns.append(button('cc-btn cc-pop is-second', 'Try again', () => { sfx('pop'); play(area, i); }));
  if (last) btns.append(button('cc-btn cc-pop is-plain', 'Map', () => { sfx('pop'); showMap(); }));
  box.append(btns);
  tell(line + ' ' + top.fact);
  setTimeout(() => {
    if (me !== screenId) return;
    G.panel.className = 'bb-panel is-won';
    G.panel.replaceChildren(box);
    btns.firstChild.focus({ preventScroll: true });
    Crab.visit('cheer', line).then(() => { if (me === screenId) Crab.say({ fact: top.fact }); });
    if (fresh.length) setTimeout(() => toast(fresh), 1200);
  }, calm.matches ? 300 : 900);
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => { sfx('pop'); back(); });
showSound();
if (typeof CrabcakeAvatar !== 'undefined') CrabcakeAvatar.refreshHUD();
showMap();
Crab.hello().then(() => { if (!G && !where.textContent) Crab.say(SAY.pick); });
})();
