/* Treasure Code: a first coding game for Grades 1 to 4. The child's own avatar follows the code,
   Captain Crabcake reads and guides, Finley swims with his own code on the second island.
   Levels: data/treasure-code.json. How code runs: games/treasure-code-engine.js.
   After changing a level, run docs/treasure-code-check.js. */
(function () {
'use strict';

const E = window.TreasureEngine;
const ART = '/assets/clay/treasure/';
const BADGES = {
  tc_first:  { em: '🗺️', name: 'First Treasure', desc: 'Lead your avatar to a treasure chest' },
  tc_bug:    { em: '🐞', name: 'Bug Fixer', desc: 'Fix 5 broken programs' },
  tc_loop:   { em: '🔁', name: 'Loop Star', desc: 'Finish every level on Loop Reef' },
  tc_if:     { em: '🔮', name: 'If Wizard', desc: 'Finish every level in the If Caves' },
  tc_perfect:{ em: '💎', name: 'Neat Coder', desc: 'Get 3 stars on every level of one island' },
  tc_all:    { em: '🏴‍☠️', name: 'Treasure Hunter', desc: 'Finish every level on all five islands' },
  tc_band_2: { em: '🥈', name: 'Ages 6–8 Champion', desc: 'Finish Step Beach and Twin Lagoon' },
  tc_band_3: { em: '🥇', name: 'Ages 8–10 Champion', desc: 'Finish Loop Reef and Nesting Island' },
  cg_earlybird: { em: '🌅', name: 'Early Bird', desc: 'Play any game before 8am' },
  cg_dedicated: { em: '🎮', name: 'Dedicated', desc: 'Play 10 games in total' },
  cg_collector: { em: '🏅', name: 'Badge Collector', desc: 'Earn 10 badges' }
};
/* What the Captain says when the code goes wrong */
const WHY = {
  rock: 'Bonk! There’s a rock in the way.',
  sea: 'Splash! That’s the sea.',
  gate: 'Bonk! The gate is still shut.',
  nodig: 'Hmm, there’s nothing to dig here.',
  short: 'The code stopped before the treasure.',
  past: 'Oops! You walked right past the treasure.',
  gem: 'You missed a gem! The chest needs them all.',
  searock: 'Bump! Finley can’t swim there.',
  land: 'Oh no! Fish can’t walk on sand.',
  seagate: 'Bump! The sea gate is still shut.',
  pearl: 'Finley didn’t get to his pearl.',
  endless: 'This code is too long for me!'
};
const LOOK = 'Look at the glowing block. That’s where the bug is!';
const MORE = 'Change your code and try again.';
const SAY = {
  empty: 'There is no code yet. Tap a block to start!',
  full: 'That’s all the blocks you can use! Can a repeat help?',
  again: 'It worked! Now let’s try the other map.',
  other: 'It worked on one map, but not on this one.',
  fewer: 'You did it! Want another star? Try to use fewer blocks.',
  path: 'Follow the dots! They show the way.',
  nope: 'Hmm, not that spot.',
  notHere: 'Let’s run the code and watch!',
  tryRead: 'Read it one more time, then tap again.',
  pick: 'Pick an island to start coding!',
  isle: 'You finished the whole island! You’re a real coder!'
};
const HELLO = 'Beep boop! I’m Robo-Captain! Let’s write some code!';
const SILLY = ['Beep boop! Does this robot suit look good on me?', 'Left, right, left, right. I only walk sideways!', 'Bugs in my code? I hope they don’t tickle!'];

const PIECES = {
  R: { name: 'Right', tint: 'yellow' }, L: { name: 'Left', tint: 'rose' }, U: { name: 'Up', tint: 'lilac' }, D: { name: 'Down', tint: 'blue' },
  dig: { name: 'Dig', tint: 'orange' }, wait: { name: 'Wait', tint: 'tag' }, rep: { name: 'Repeat', tint: 'green' }
};
const IFS = { o: 'sand pile', '*': 'starfish' };
const svg = d => '<svg viewBox="0 0 48 48" aria-hidden="true">' + d + '</svg>';
const LINE = 'fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"';
const arrow = turn => svg('<path transform="rotate(' + turn + ' 24 24)" d="M9 24H37M26 12 38 24 26 36" ' + LINE + '/>');
const ICON = {
  R: arrow(0), D: arrow(90), L: arrow(180), U: arrow(270),
  dig: svg('<path d="M24 6v20M17 6h14" ' + LINE + '/><path d="M14 25h20v7c0 6-5 10-10 12-5-2-10-6-10-12z" fill="currentColor"/>'),
  wait: svg('<circle cx="24" cy="25" r="17" ' + LINE + '/><path d="M24 15v11l7 4" ' + LINE + '/>'),
  rep: svg('<path d="M38 20A15 15 0 0 0 11 17M10 28a15 15 0 0 0 27 3" ' + LINE + '/><path d="M9 8v11h11M39 40V29H28" ' + LINE + '/>'),
  bin: svg('<path d="M10 14h28M19 13V8h10v5M14 15l2 25h16l2-25" ' + LINE + '/>'),
  speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
};

const app = document.getElementById('app');
const backBtn = document.getElementById('backBtn');
const soundBtn = document.getElementById('soundBtn');
const where = document.getElementById('where');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);

let D = null;       // the levels
let G = null;       // the level being played
let screenId = 0;   // goes up on every screen change, so late timers can tell they are stale
let back = null;    // what the button in the corner does

/* ---------- saving ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } }
};
const PROGRESS = 'crabcake_tc_progress_v1';   // { stars: { steps: [3, 2, …] }, fixed: 0 }
const loadProgress = () => Object.assign({ stars: {}, fixed: 0 }, store.get(PROGRESS, {}));
const starsOf = (p, isle) => isle.levels.map((l, i) => (p.stars[isle.id] || [])[i] || 0);
const isDone = (p, id) => starsOf(p, D.islands.find(x => x.id === id)).every(Boolean);

function award(id, list) {
  const all = store.get('crabcake_badges_v1', {});
  if (all[id]) return;
  all[id] = { earned: true, date: new Date().toLocaleDateString() };
  store.set('crabcake_badges_v1', all);
  list.push(id);
}

/* ---------- sound ---------- */
let soundOn = store.get('crabcake_tc_sound_v1', true) !== false;
const clips = {};
/* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
const music = new Audio(ART + 'audio/music-soft.mp3');
music.loop = true;
music.preload = 'none';
const clip = name => clips[name] || (clips[name] = new Audio(ART + 'audio/' + name + '.mp3'));
function sfx(name, volume) {
  if (!soundOn) return;
  const a = clip(name).cloneNode();
  a.volume = volume || 0.5;
  a.play().catch(() => {});
}
const playMusic = () => { if (soundOn && !document.hidden) music.play().catch(() => {}); };
addEventListener('pointerup', playMusic, { once: true });

Crab.setup({
  game: 'code', muted: () => !soundOn,
  lines: { hello: HELLO, silly: SILLY }, voice: 'code',
  playing: () => !(G && G.running),
  seat: () => document.querySelector('.tc-say img, .tc-hero img')
});
document.addEventListener('voicetalk', e => { music.volume = e.detail ? 0.4 : 1; });
function showSound() {
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', soundOn);
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  store.set('crabcake_tc_sound_v1', soundOn);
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
const starRow = (n, cls) => [0, 1, 2].map(i => '<i class="tc-star ' + (cls || '') + (i < n ? ' on' : '') + '" style="--d:' + (0.2 + i * 0.25) + 's"></i>').join('');
function replay(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }

function toast(ids) {
  const box = document.getElementById('toast');
  ids.forEach((id, i) => setTimeout(() => {
    box.innerHTML = '<i>' + BADGES[id].em + '</i><span>New badge!<b>' + BADGES[id].name + '</b>' + BADGES[id].desc + '</span>';
    box.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => box.classList.remove('show'), 3000);
  }, i * 3400));
}

/* The child's own avatar. If its script is missing the Captain walks instead. */
let kid = null;
function dropKid() { if (kid) kid.destroy(); kid = null; }
function putKid(box, move) {
  dropKid();
  if (typeof CrabcakeAvatar === 'undefined' || !CrabcakeAvatar.mount) { box.innerHTML = '<img src="' + Crab.art('still') + '" alt="">'; return; }
  kid = CrabcakeAvatar.mount(box, { pet: false });
  if (move) kid.play(move, 4);
}
const act = (move, seconds) => { if (kid) kid.play(move, seconds); };

function newScreen(title, backText, onBack) {
  screenId++;
  if (G) { G.stop = true; G.watch.disconnect(); }
  G = null;
  Crab.hush();
  dropKid();
  where.textContent = title;
  backBtn.textContent = backText;
  back = onBack;
  scrollTo(0, 0);
}

/* ---------- start screen: the five islands ---------- */
function showMap() {
  newScreen('', 'Home', () => { location.href = '/'; });
  const p = loadProgress(), mine = startIsle(p);
  const home = el('div', 'tc-home'), wrap = el('div', 'cc-wrap');
  wrap.innerHTML = '<div class="tc-hero"><img src="' + Crab.art('silly') + '" alt="Captain Crabcake in a robot suit">' +
    '<div><h1 class="cc-sign">Treasure Code</h1><p>Write code to lead your explorer to the treasure!</p></div><a class="tc-kid" href="/avatar.html"><span></span><b></b></a></div>';
  const map = el('div', 'tc-map');
  D.islands.forEach(isle => {
    const got = starsOf(p, isle), all = got.reduce((a, b) => a + b, 0);
    const b = button('cc-card cc-pop tc-isle' + (isle === mine ? ' is-next' : ''),
      '<img src="' + ART + 'card-' + isle.id + '.webp" alt="" width="640" height="480"><b>' + isle.name + '</b><span>' + isle.idea + '</span>' +
      '<span class="tc-isle-foot"><i class="cc-tag">' + (isle.extra ? 'Extra challenge' : 'Grade ' + isle.grade.slice(-1)) + '</i>' +
      '<i class="tc-count"><i class="tc-star mini on"></i>' + all + ' of ' + got.length * 3 + '</i></span>',
      () => { sfx('pop'); showIsle(isle); });
    map.append(b);
  });
  wrap.append(map);
  home.append(wrap);
  app.replaceChildren(home);
  const made = typeof CrabcakeAvatar !== 'undefined' && CrabcakeAvatar.isCustomised();
  home.querySelector('.tc-kid b').textContent = made ? 'Change me' : 'Make your own!';
  putKid(home.querySelector('.tc-kid span'), 'wave');
}
/* The island to point at: the grade the child came from, or the first one that isn't finished */
function startIsle(p) {
  const asked = params.get('grade') || { band_2: 'grade_1', band_3: 'grade_3' }[params.get('band')];
  const from = Math.max(0, D.islands.findIndex(i => i.grade === asked));
  return D.islands.slice(from).find(i => !starsOf(p, i).every(Boolean)) || D.islands[from];
}

function showIsle(isle) {
  newScreen(isle.name, 'Map', showMap);
  const got = starsOf(loadProgress(), isle), next = got.findIndex(s => !s);
  const page = el('div', 'tc-home'), wrap = el('div', 'cc-wrap');
  wrap.innerHTML = '<div class="tc-hero is-isle"><img src="' + Crab.art('still') + '" alt=""><div><h1 class="cc-sign">' + isle.name + '</h1><p>' + isle.intro + '</p></div></div>';
  const row = el('div', 'tc-levels');
  const KIND = { code: 'Write code', fix: 'Fix the bug', guess: 'Read the code' };
  isle.levels.forEach((l, i) => {
    const shut = next >= 0 && i > next;
    const b = button('cc-btn cc-pop tc-level' + (i === next ? ' is-next' : '') + (got[i] ? ' is-done' : ''),
      '<b>' + (i + 1) + '</b><span>' + KIND[l.kind] + '</span><span class="tc-row">' + starRow(got[i], 'mini') + '</span>',
      () => { sfx('pop'); play(isle, i); },
      'Level ' + (i + 1) + ', ' + KIND[l.kind] + (got[i] ? ', ' + got[i] + ' of 3 stars' : shut ? ', locked' : ''));
    b.disabled = shut;
    row.append(b);
  });
  wrap.append(row);
  page.append(wrap);
  app.replaceChildren(page);
  Crab.say(isle.intro);
  const focus = row.children[next < 0 ? 0 : next];
  if (focus) focus.focus({ preventScroll: true });
}

/* ---------- playing a level ---------- */
function play(isle, i) {
  const l = isle.levels[i];
  newScreen(isle.name + ' ' + (i + 1), 'Levels', () => showIsle(isle));
  G = {
    isle, i, l, id: screenId, maps: l.maps.map(E.readMap), shown: 0,
    best: E.count(E.parse(l.sol)) + E.count(E.parse(l.solF)),
    code: { me: E.parse(l.kind === 'guess' ? l.sol : l.start), fin: E.parse(l.kind === 'guess' ? l.solF : l.startF) },
    picked: null, running: false, hints: 0, tries: 0
  };
  G.two = !!G.maps[0].fin;
  // new blocks go to the end of this list: the program itself, or the inside of a repeat or an if
  G.into = { lane: 'me', list: G.code.me };
  G.guess = l.kind === 'guess';

  const page = el('div', 'tc-play');
  G.scene = el('section', 'tc-scene');
  G.scene.setAttribute('aria-label', 'Map');
  G.panel = el('section', 'tc-panel' + (G.two ? ' has-two' : ''));
  page.append(G.scene, G.panel);
  app.replaceChildren(page);

  const say = el('div', 'tc-say', '<img src="' + Crab.art('still') + '" alt="">');
  G.words = el('h2', '', l.say);
  G.words.tabIndex = -1;
  say.append(G.words, button('cc-btn is-second is-round', ICON.speak, () => Crab.say(G.words.textContent), 'Read it to me'));
  G.codeBox = el('div', 'tc-code');
  G.box = el('div', 'tc-blocks');
  G.go = button('cc-btn cc-pop tc-go', 'Go!', () => G.running ? stop() : go());
  const foot = el('div', 'tc-foot');
  G.hint = button('cc-btn is-plain tc-small', 'Hint', hint);
  G.clear = button('cc-btn is-plain tc-small', l.kind === 'fix' ? 'Start over' : 'Clear', clearAll);
  if (G.guess) { foot.append(G.hint); G.box.hidden = true; } else foot.append(G.hint, G.clear, G.go);
  G.panel.append(say, G.codeBox, G.box, foot);

  if (!G.guess) blockBox();
  drawMap(0);
  drawCode();
  G.watch = new ResizeObserver(fit);
  G.watch.observe(G.scene);
  fit();
  G.words.focus({ preventScroll: true });
  tell(l.say);
  Crab.say(l.say);
}

function speak(text) {
  const all = [].concat(text);
  G.words.textContent = all.map(t => t.fact || t).join(' ');
  tell(G.words.textContent);
  return Crab.say(all);
}

/* ---------- the map ---------- */
function drawMap(k) {
  const m = G.maps[k];
  G.shown = k;
  G.map = m;
  G.scene.replaceChildren();
  const board = G.board = el('div', 'tc-board');
  board.setAttribute('data-crab-clear', '');   // the Captain keeps off the map
  board.style.setProperty('--cols', m.w);
  board.style.setProperty('--rows', m.h);
  G.cells = {};
  G.things = {};
  const what = { '#': 'rock', T: 'chest', o: 'sand pile', '*': 'starfish', P: 'pearl', r: 'sea rock', g: 'gate', w: 'sea gate', b: 'sea button', B: 'button' };
  const art = { '#': 'rock', T: 'chest', o: 'pile', '*': 'starfish', P: 'pearl', r: 'coral', g: 'gate', w: 'gate', b: 'button-red', B: 'button-blue' };
  m.cells.forEach((row, y) => row.forEach((c, x) => {
    const sea = E.SEA.includes(c);
    const n = G.guess ? button('', '', () => guess(x, y), 'Row ' + (y + 1) + ', spot ' + (x + 1) + (what[c] ? ', ' + what[c] : '')) : el('div');
    n.className = 'tc-cell ' + (sea ? G.two ? 'is-sea' : 'is-none' : 'is-sand');
    n.style.cssText = '--x:' + x + ';--y:' + y;
    if (G.guess && (G.l.who === 'fin') !== sea) n.disabled = true;
    board.append(n);
    G.cells[x + ',' + y] = n;
    if (!art[c]) return;
    const t = el('div', 'tc-thing is-' + art[c] + (c === 'w' ? ' is-seagate' : ''), '<img src="' + ART + art[c] + '.webp" alt="">');
    t.style.cssText = '--x:' + x + ';--y:' + y;
    t.style.zIndex = '*bB'.includes(c) ? 2 : 10 + y * 10;
    board.append(t);
    G.things[x + ',' + y] = t;
  }));
  G.me = el('div', 'tc-me', '<div></div>');
  G.me.setAttribute('role', 'img');
  G.me.setAttribute('aria-label', 'Your explorer');
  board.append(G.me);
  putKid(G.me.firstChild);
  if (m.fin) {
    G.fin = el('div', 'tc-me is-fin', '<div><img src="' + ART + 'finley.webp" alt="Finley the fish"></div>');
    board.append(G.fin);
  }
  G.scene.append(board);
  if (G.maps.length > 1) {
    const tabs = el('div', 'tc-tabs');
    G.maps.forEach((_, j) => {
      const b = button('cc-btn is-plain tc-small', 'Map ' + (j + 1), () => { if (!G.running && j !== G.shown) { sfx('pop'); drawMap(j); fit(); } });
      b.setAttribute('aria-pressed', j === k);
      tabs.append(b);
    });
    G.scene.append(tabs);
  }
  place(G.me, m.me);
  if (m.fin) place(G.fin, m.fin);
  if (G.path) showPath();
}
function fit() {
  if (!G || !G.map) return;
  const w = G.scene.clientWidth, h = G.scene.clientHeight, tabs = G.maps.length > 1 ? 64 : 0;
  // the avatar is taller than a square, so the top row needs a little room
  const size = Math.max(30, Math.min((w - 24) / G.map.w, (h - 24 - tabs) / (G.map.h + 0.55), 118));
  G.scene.style.setProperty('--cell', Math.floor(size) + 'px');
}
function place(n, p) {
  n.style.setProperty('--x', p.x);
  n.style.setProperty('--y', p.y);
  n.style.zIndex = 15 + p.y * 10;
}
function resetMap() { if (G.dirty) { G.dirty = false; drawMap(G.shown); fit(); } }

function showPath() {
  G.board.querySelectorAll('.tc-dot').forEach(n => n.remove());
  const r = E.run(G.map, E.parse(G.l.sol), E.parse(G.l.solF)), seen = {};
  r.turns.forEach((t, i) => ['me', 'fin'].forEach(who => {
    const to = t[who] && t[who].to;
    if (!to) return;
    const key = to.x + ',' + to.y;
    if (seen[key]) return;
    seen[key] = 1;
    const d = el('i', 'tc-dot is-' + who);
    d.style.cssText = '--x:' + to.x + ';--y:' + to.y + ';--d:' + i * 0.12 + 's';
    G.board.append(d);
  }));
}

/* ---------- the code ---------- */
const listOf = lane => G.code[lane];
const size = () => E.count(G.code.me) + E.count(G.code.fin);
function findBlock(id) {
  let hit = null;
  const look = (list, lane) => list.forEach((b, i) => {
    if (b.id === id) hit = { list, i, block: b, lane };
    if (b.body) look(b.body, lane);
    if (b.other) look(b.other, lane);
  });
  look(G.code.me, 'me');
  look(G.code.fin, 'fin');
  return hit;
}
const inside = (block, list) => block.body === list || block.other === list || [...(block.body || []), ...(block.other || [])].some(b => inside(b, list));

function makeBlock(kind) {
  if (kind === 'rep') return E.node('rep', { n: 2, body: [] });
  if (kind === '?*') return E.node('if', { when: '*', body: [], other: [] });
  if (kind[0] === '?') return E.node('if', { when: kind[1], body: [] });
  return E.node(kind);
}
const nameOf = b => b.op === 'if' ? 'If ' + IFS[b.when] : PIECES[b.op].name;
const tintOf = b => b.op === 'if' ? 'if' : PIECES[b.op].tint;
const ifFace = when => '<em>If</em><img src="' + ART + (when === 'o' ? 'pile' : 'starfish') + '.webp" alt="">';

/* The box of blocks to pick from */
function blockBox() {
  const l = G.l, kinds = G.isle.blocks.concat(l.dig ? 'dig' : [], l.wait ? 'wait' : [], [...(l.ifs || '')].map(c => '?' + c));
  kinds.forEach(kind => {
    const isIf = kind[0] === '?', name = isIf ? 'If ' + IFS[kind[1]] : PIECES[kind].name;
    const b = el('button', 'tc-block is-' + (isIf ? 'if' : PIECES[kind].tint), (isIf ? ifFace(kind[1]) : ICON[kind]) + (isIf ? '' : '<span>' + name + '</span>'));
    b.dataset.kind = kind;
    b.setAttribute('aria-label', 'Add ' + name);
    b.addEventListener('click', () => { if (!b.dragged) add(kind); b.dragged = false; });
    dragStart(b, () => ({ kind }));
    G.box.append(b);
  });
}
function add(kind) {
  if (G.running) return;
  resetMap();
  const picked = G.picked && findBlock(G.picked), fresh = makeBlock(kind);
  if (picked && !picked.block.body) { // a picked block is swapped for the new one
    if (!fits(fresh, picked.lane)) return;
    picked.list[picked.i] = fresh;
    G.picked = null;
  } else {
    if (!room() || !fits(fresh, G.into.lane)) return;
    G.into.list.push(fresh);
    G.picked = null;
  }
  if (fresh.body) G.into = { lane: G.into.lane, list: fresh.body };
  sfx('pop');
  drawCode(fresh.id);
}
function room() {
  if (!G.l.max || size() < G.l.max) return true;
  speak(SAY.full);
  replay(G.codeBox, 'cc-shake');
  return false;
}
/* Finley can't dig */
function fits(block, lane) {
  if (lane !== 'fin' || block.op !== 'dig') return true;
  replay(G.codeBox, 'cc-shake');
  return false;
}
function pick(id) {
  if (G.running) return;
  resetMap();
  const hit = findBlock(id);
  if (!hit) return;
  G.picked = G.picked === id ? null : id;
  G.into = { lane: hit.lane, list: hit.block.body || listOf(hit.lane) };
  sfx('pop', 0.3);
  drawCode();
  const n = G.codeBox.querySelector('[data-id="' + id + '"]');
  if (n) (n.matches('button') ? n : n.querySelector('button')).focus({ preventScroll: true });
}
function takeOut(id) {
  const hit = findBlock(id);
  if (!hit || G.running) return;
  resetMap();
  hit.list.splice(hit.i, 1);
  if (hit.block.body && inside(hit.block, G.into.list)) G.into = { lane: hit.lane, list: listOf(hit.lane) };
  G.picked = null;
  sfx('pop', 0.3);
  drawCode();
}
function clearAll() {
  if (G.running) return;
  if (G.picked) return takeOut(G.picked);
  resetMap();
  G.code = { me: E.parse(G.l.start), fin: E.parse(G.l.startF) };
  G.into = { lane: G.into.lane, list: listOf(G.into.lane) };
  G.picked = null;
  sfx('pop', 0.3);
  drawCode();
}

function drawCode(fresh) {
  G.codeBox.replaceChildren();
  G.bug = null;
  (G.two ? ['me', 'fin'] : ['me']).forEach(lane => {
    const row = el('div', 'tc-lane is-' + lane + (G.into.lane === lane ? ' is-on' : ''));
    if (G.two) {
      const face = button('tc-face', lane === 'fin' ? '<img src="' + ART + 'finley.webp" alt="">' : '', () => { if (G.running) return; G.into = { lane, list: listOf(lane) }; G.picked = null; drawCode(); }, lane === 'fin' ? 'Finley’s code' : 'Your explorer’s code');
      if (lane === 'me') kidFace(face);
      row.append(face);
    }
    const list = el('div', 'tc-list');
    fillList(list, listOf(lane), lane, fresh);
    row.append(list);
    G.codeBox.append(row);
  });
  if (G.l.max && !G.guess) G.codeBox.append(el('p', 'tc-room', size() + ' of ' + G.l.max + ' blocks'));
  const picked = G.picked && findBlock(G.picked);
  G.clear.innerHTML = picked ? 'Take out' : G.l.kind === 'fix' ? 'Start over' : 'Clear';
  G.box.classList.toggle('is-swap', !!picked && !picked.block.body);
  const last = fresh && G.codeBox.querySelector('[data-id="' + fresh + '"]');
  if (last) last.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  // show a new child what to tap first
  const first = G.isle.id === 'steps' && G.i === 0;
  G.box.classList.toggle('is-first', first && !size());
  G.go.classList.toggle('is-ready', first && size() === 3);
}
let facePic = null;
function kidFace(box) {
  if (typeof CrabcakeAvatar === 'undefined' || !CrabcakeAvatar.still) { box.textContent = 'You'; return; }
  facePic = facePic || CrabcakeAvatar.still({ view: 'round', height: 108 }).then(c => c.toDataURL());
  facePic.then(src => { box.innerHTML = '<img src="' + src + '" alt="">'; });
}
function fillList(box, list, lane, fresh) {
  box.list = list;
  box.lane = lane;
  list.forEach(b => box.append(blockNode(b, lane, fresh)));
  if (G.guess) return;
  const here = G.into.list === list && !(G.picked && !findBlock(G.picked).block.body);
  box.append(button('tc-slot' + (here ? ' is-on' : ''), '<b>+</b>', () => { if (G.running) return; G.into = { lane, list }; G.picked = null; drawCode(); }, 'Add here'));
}
function blockNode(b, lane, fresh) {
  const cls = 'tc-block is-' + tintOf(b) + (b.id === G.picked ? ' is-picked' : '') + (b.id === fresh ? ' is-new' : '');
  let n;
  if (!b.body) {
    n = G.guess ? el('div', cls, ICON[b.op]) : el('button', cls, ICON[b.op]);
    if (G.guess) n.setAttribute('role', 'img');
    n.setAttribute('aria-label', nameOf(b));
  } else {
    n = el('div', 'tc-group is-' + tintOf(b) + (b.id === G.picked ? ' is-picked' : '') + (b.id === fresh ? ' is-new' : ''));
    const head = el('div', 'tc-head');
    const grip = el(G.guess ? 'div' : 'button', 'tc-grip', b.op === 'rep' ? ICON.rep : ifFace(b.when));
    if (G.guess) grip.setAttribute('role', 'img');
    grip.setAttribute('aria-label', b.op === 'rep' ? 'Repeat ' + b.n + ' times' : nameOf(b));
    head.append(grip);
    if (b.op === 'rep') {
      const num = el('b', 'tc-num', b.n);
      const step = by => () => {
        if (G.running) return;
        resetMap();
        b.n = Math.min(9, Math.max(2, b.n + by));
        sfx('pop', 0.3);
        drawCode();
        const again = G.codeBox.querySelector('[data-id="' + b.id + '"] [aria-label="' + (by > 0 ? 'More' : 'Fewer') + '"]');
        if (again) again.focus({ preventScroll: true });
      };
      if (G.guess) head.append(num); else head.append(button('tc-step', '−', step(-1), 'Fewer'), num, button('tc-step', '+', step(1), 'More'));
    }
    n.append(head);
    const body = el('div', 'tc-list');
    fillList(body, b.body, lane, fresh);
    n.append(body);
    if (b.other) {
      n.append(el('div', 'tc-head is-else', '<em>Or else</em>'));
      const other = el('div', 'tc-list');
      fillList(other, b.other, lane, fresh);
      n.append(other);
    }
  }
  n.dataset.id = b.id;
  if (G.guess) return n;
  const handle = b.body ? n.querySelector('.tc-grip') : n;
  handle.addEventListener('click', () => { if (!handle.dragged) pick(b.id); handle.dragged = false; });
  handle.addEventListener('keydown', e => {
    if (G.running) return;
    const hit = findBlock(b.id), by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); takeOut(b.id); }
    else if (by && hit.list[hit.i + by]) {
      e.preventDefault();
      resetMap();
      hit.list.splice(hit.i, 1);
      hit.list.splice(hit.i + by, 0, b);
      drawCode();
      const again = G.codeBox.querySelector('[data-id="' + b.id + '"]');
      (again.matches('button') ? again : again.querySelector('button')).focus();
    }
  });
  dragStart(handle, () => ({ id: b.id }), n);
  return n;
}

/* Drag a block into the code, to another place, or out of the code to throw it away */
function dragStart(handle, what, whole) {
  handle.addEventListener('pointerdown', e => {
    if (!G || G.running || e.button) return;
    const g = G, sx = e.clientX, sy = e.clientY, item = what(), src = whole || handle;
    let ghost = null, mark = null, target = null;
    handle.dragged = false;
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!ghost) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 9) return;
        resetMap();
        handle.dragged = true;
        const r = src.getBoundingClientRect();
        ghost = src.cloneNode(true);
        ghost.classList.add('is-ghost');
        ghost.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
        document.body.append(ghost);
        if (item.id) src.classList.add('is-lifted');
        mark = el('i', 'tc-mark');
      }
      ghost.style.translate = (ev.clientX - sx) + 'px ' + (ev.clientY - sy) + 'px';
      target = dropSpot(ev.clientX, ev.clientY, item);
      if (target) target.box.insertBefore(mark, target.before); else mark.remove();
      ghost.classList.toggle('is-out', !target && !!item.id);
    };
    const end = ev => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      if (!ghost) return;
      ghost.remove();
      mark.remove();
      src.classList.remove('is-lifted');
      setTimeout(() => { handle.dragged = false; }, 0);
      if (g !== G || G.running || ev.type === 'pointercancel') return;
      drop(item, target);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  });
}
function dropSpot(x, y, item) {
  const r = G.codeBox.getBoundingClientRect();
  if (x < r.left - 20 || x > r.right + 20 || y < r.top - 24 || y > r.bottom + 16) return null;
  const moving = item.id && findBlock(item.id).block;
  // the smallest list under the finger, or the nearest one
  let best = null;
  G.codeBox.querySelectorAll('.tc-list').forEach(box => {
    if (moving && inside(moving, box.list)) return;
    const q = box.getBoundingClientRect(), dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom);
    const score = Math.hypot(dx, dy) * 1000 + q.width * q.height / 1000;
    if (!best || score < best.score) best = { box, score };
  });
  if (!best) return null;
  const kids = [...best.box.children].filter(n => n.dataset.id || n.classList.contains('tc-slot'));
  const before = kids.find(n => {
    const q = n.getBoundingClientRect();
    return n.classList.contains('tc-slot') || y < q.top || (y < q.bottom && x < q.left + q.width / 2);
  });
  const next = before && before.dataset.id ? best.box.list.findIndex(b => b.id === +before.dataset.id) : best.box.list.length;
  return { box: best.box, before: before || null, at: next };
}
function drop(item, target) {
  if (!target) { if (item.id) takeOut(item.id); return; }
  const list = target.box.list, lane = target.box.lane;
  let block;
  if (item.id) {
    const hit = findBlock(item.id);
    block = hit.block;
    if (!fits(block, lane)) return drawCode();
    let at = target.at;
    if (hit.list === list && hit.i < at) at--;
    hit.list.splice(hit.i, 1);
    list.splice(at, 0, block);
  } else {
    block = makeBlock(item.kind);
    if (!room() || !fits(block, lane)) return;
    list.splice(target.at, 0, block);
    G.into = { lane, list: block.body || list };
  }
  G.picked = null;
  sfx('pop');
  drawCode(block.id);
}

/* ---------- hints ---------- */
function hint() {
  if (G.running) return;
  G.hints++;
  resetMap();
  if (G.hints === 1 || G.guess) speak(G.l.hint);
  else { G.path = true; showPath(); speak(SAY.path); G.hint.disabled = true; }
}

/* ---------- running the code ---------- */
function stop() { if (G) G.stop = true; }
function glow(who, item) {
  const row = G.codeBox.querySelector('.tc-lane.is-' + who);
  if (!row) return;
  row.querySelectorAll('.is-now').forEach(n => n.classList.remove('is-now'));
  if (!item) return;
  const n = row.querySelector('[data-id="' + item.block.id + '"]');
  if (!n) return;
  n.classList.add('is-now');
  n.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (item.turn) n.querySelector('.tc-num').textContent = item.turn; // counts the repeats
}
function setRunning(on) {
  G.running = on;
  G.panel.classList.toggle('is-running', on);
  G.go.textContent = on ? 'Stop' : 'Go!';
  G.go.classList.toggle('is-second', on);
  G.go.classList.remove('is-ready');
  G.hint.disabled = on || !!G.path;
  G.clear.disabled = on;
}
async function go() {
  if (G.over) return;
  if (!size()) { speak(SAY.empty); replay(G.box, 'cc-squish'); return; }
  const g = G;
  Crab.hush();
  G.picked = null;
  G.stop = false;
  drawCode();
  setRunning(true);
  let result = null;
  for (let k = 0; k < G.maps.length; k++) {
    if (k) { await speak(SAY.again); await wait(300); if (g !== G || g.stop) break; }
    drawMap(k);
    fit();
    result = await runOn(k);
    if (g !== G || g.stop || !result.ok) break;
  }
  if (g !== G) return;
  setRunning(false);
  G.dirty = true;
  if (g.stop) { drawCode(); resetMap(); return; }
  if (result.ok) return win();
  G.tries++;
  act('oops', 2);
  sfx('wrong');
  showBug(result);
}
/* Plays one run on the map that is showing */
async function runOn(k, code) {
  const g = G, mine = code ? code.me : G.code.me, his = code ? code.fin : G.code.fin;
  const r = E.run(G.maps[k], mine, his);
  const beat = calm.matches ? 420 : r.turns.length > 14 ? 360 : 540;
  G.scene.style.setProperty('--beat', beat * 0.85 + 'ms');
  await wait(350);
  for (const t of r.turns) {
    if (g !== G || g.stop) return r;
    // questions and repeats light up first, then the block that does something
    const looks = ['me', 'fin'].flatMap(who => t[who] ? t[who].seen.filter(s => !s.act).map(s => [who, s]) : []);
    for (const [who, s] of looks) {
      glow(who, s);
      if (s.block.op === 'if') {
        const cell = G.cells[(t.me.from.x) + ',' + t.me.from.y];
        if (cell) replay(cell, s.yes ? 'is-yes' : 'is-no');
        await wait(beat * 0.6);
      } else await wait(beat * 0.25);
      if (g !== G || g.stop) return r;
    }
    ['me', 'fin'].forEach(who => {
      const did = t[who];
      if (!did) { glow(who); return; }
      if (!did.act) return;
      glow(who, { block: did.block });
      doStep(who, did);
    });
    await wait(beat);
    if (g !== G) return r;
    t.open.forEach(kind => {
      G.maps[k].cells.forEach((row, y) => row.forEach((c, x) => {
        if (c === kind) G.things[x + ',' + y].classList.add('is-open');
        if (c === (kind === 'g' ? 'b' : 'B')) G.things[x + ',' + y].classList.add('is-down');
      }));
      sfx('gate');
    });
    if (t.open.length) await wait(300);
  }
  if (g !== G) return r;
  act('idle');
  if (!r.ok && !g.stop) await wait(250);
  return r;
}
function doStep(who, did) {
  const n = who === 'me' ? G.me : G.fin;
  if (did.act === 'wait') return;
  if (did.act === 'dig') {
    replay(n, 'is-digging');
    sfx('dig');
    if (did.gem) {
      const t = G.things[did.from.x + ',' + did.from.y];
      t.classList.add('is-dug');
      const gem = el('div', 'tc-thing tc-gem', '<img src="' + ART + 'gem.webp" alt="">');
      gem.style.cssText = '--x:' + did.from.x + ';--y:' + did.from.y;
      G.board.append(gem);
      sfx('gem');
      act('cheer', 0.8);
    }
    return;
  }
  const dx = did.to.x - did.from.x;
  if (dx) n.classList.toggle('is-left', dx < 0);
  if (did.bonk) {
    n.style.setProperty('--bx', dx);
    n.style.setProperty('--by', did.to.y - did.from.y);
    replay(n, 'is-bonk');
    sfx(did.bonk === 'sea' ? 'splash' : 'bonk');
    return;
  }
  if (who === 'me') act('walk', 1);
  place(n, did.to);
  if (who === 'me') sfx('step', 0.35); else sfx('splash', 0.12);
}
function showBug(r) {
  const n = r.block && G.codeBox.querySelector('[data-id="' + r.block.id + '"]');
  G.codeBox.querySelectorAll('.is-now').forEach(x => x.classList.remove('is-now'));
  G.codeBox.querySelectorAll('.tc-num').forEach(x => { x.textContent = findBlock(+x.closest('[data-id]').dataset.id).block.n; });
  if (n) { n.classList.add('is-bug'); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  const lines = [WHY[r.why], n ? LOOK : MORE];
  if (G.shown) lines.unshift(SAY.other);
  speak(lines);
}

/* "Where will it stop?" */
async function guess(x, y) {
  if (G.running || G.over) return;
  const g = G, who = G.l.who || 'me';
  const r = E.run(G.map, G.code.me, G.code.fin), end = r[who], right = end.x === x && end.y === y;
  G.tries++;
  Crab.hush();
  G.board.querySelectorAll('.tc-flag').forEach(n => n.remove());
  const flag = el('div', 'tc-flag', '<b>?</b>');
  flag.style.cssText = '--x:' + x + ';--y:' + y;
  G.board.append(flag);
  sfx('pop');
  if (!right && G.tries === 1) { replay(G.cells[x + ',' + y], 'cc-shake'); speak([SAY.nope, SAY.tryRead]); return; }
  setRunning(true);
  if (!right) await speak(SAY.notHere);
  if (g !== G) return;
  place(G.me, G.map.me);
  await runOn(0);
  if (g !== G) return;
  setRunning(false);
  G.over = true;
  const spot = G.cells[end.x + ',' + end.y];
  spot.classList.add('is-yes');
  if (right) flag.classList.add('is-right');
  win(right ? (G.tries === 1 ? 3 : 2) : 1);
}

/* ---------- the end of a level ---------- */
function win(given) {
  const { isle, i, l } = G, me = screenId;
  const extra = size() - G.best;
  const stars = given || (extra <= 0 ? 3 : extra <= 2 ? 2 : 1);
  const p = loadProgress(), mine = p.stars[isle.id] || (p.stars[isle.id] = []), first = !mine[i];
  for (let k = 0; k < i; k++) mine[k] = mine[k] || 0; // no holes in the saved list
  mine[i] = Math.max(stars, mine[i] || 0);
  if (l.kind === 'fix' && first) p.fixed++;
  store.set(PROGRESS, p);

  const plays = store.get('crabcake_plays_v1', {});
  plays.treasurecode = (plays.treasurecode || 0) + 1;
  plays._total = (plays._total || 0) + 1;
  store.set('crabcake_plays_v1', plays);

  const fresh = [], done = id => isDone(p, id);
  if (l.kind !== 'guess') award('tc_first', fresh);
  if (p.fixed >= 5) award('tc_bug', fresh);
  if (done('loops')) award('tc_loop', fresh);
  if (done('ifs')) award('tc_if', fresh);
  if (D.islands.some(x => starsOf(p, x).every(s => s === 3))) award('tc_perfect', fresh);
  if (D.islands.every(x => done(x.id))) award('tc_all', fresh);
  if (done('steps') && done('twins')) award('tc_band_2', fresh);
  if (done('loops') && done('nest')) award('tc_band_3', fresh);
  if (new Date().getHours() < 8) award('cg_earlybird', fresh);
  if (plays._total >= 10) award('cg_dedicated', fresh);
  if (Object.keys(store.get('crabcake_badges_v1', {})).length >= 10) award('cg_collector', fresh);

  G.over = true;
  if (G.map.chest) {
    const chest = G.things[G.map.chest.x + ',' + G.map.chest.y];
    chest.classList.add('is-won');
    chest.firstChild.src = ART + 'chest-open.webp';
  }
  if (!calm.matches) sparkle();
  G.codeBox.querySelectorAll('.is-now').forEach(n => n.classList.remove('is-now'));
  if (G.map.chest) G.me.classList.add('is-won');
  act('dance');
  sfx('win');

  const last = i === isle.levels.length - 1, whole = last && done(isle.id);
  const box = el('div', 'tc-done', '<div class="tc-big-stars" role="img" aria-label="' + stars + ' of 3 stars">' + starRow(stars) + '</div>');
  const cheer = whole ? SAY.isle : stars < 3 && !G.guess ? SAY.fewer : '';
  const lines = [cheer || Crab.TALK.right[(i * 5 + stars) % Crab.TALK.right.length]];
  box.append(el('h2', '', lines[0]));
  if (l.fact) {
    box.append(el('p', 'tc-fact', '<img src="' + ART + 'finley.webp" alt=""><span></span>'));
    box.querySelector('.tc-fact span').textContent = l.fact;
    lines.push({ fact: l.fact });
  }
  const btns = el('div', 'tc-btns'), nextIsle = D.islands[D.islands.indexOf(isle) + 1];
  if (!last) btns.append(button('cc-btn cc-pop', 'Next level', () => play(isle, i + 1)));
  else if (nextIsle) btns.append(button('cc-btn cc-pop', 'Go to ' + nextIsle.name, () => showIsle(nextIsle)));
  btns.append(button('cc-btn cc-pop is-second', 'Try again', () => play(isle, i)));
  if (last) btns.append(button('cc-btn cc-pop is-plain', 'Map', showMap));
  box.append(btns);
  tell(lines.map(t => t.fact || t).join(' '));
  setTimeout(() => {
    if (me !== screenId) return;
    // what the child wrote stays in view above the stars
    G.panel.classList.add('is-won');
    G.panel.append(box);
    G.panel.querySelector('.tc-say').remove();
    G.box.remove();
    G.panel.querySelector('.tc-foot').remove();
    box.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    btns.firstChild.focus({ preventScroll: true });
    Crab.visit('cheer', lines[0]).then(ok => { if (ok && lines[1] && me === screenId) Crab.say(lines[1]); });
    if (fresh.length) setTimeout(() => toast(fresh), 1200);
  }, calm.matches ? 300 : 900);
}
function sparkle() {
  const at = G.map.chest || G.map.me, tints = ['yellow', 'coral', 'green', 'lilac', 'blue'];
  for (let k = 0; k < 22; k++) {
    const s = el('i', 'tc-spark');
    s.style.cssText = '--x:' + at.x + ';--y:' + at.y + ';--a:' + k * 16.4 + 'deg;--r:' + (1.1 + Math.random() * 1.6) + ';--c:var(--clay-' + tints[k % 5] + ')';
    G.board.append(s);
    setTimeout(() => s.remove(), 1300);
  }
}

/* ---------- start ---------- */
backBtn.addEventListener('click', () => { sfx('pop'); back(); });
showSound();
if (typeof CrabcakeAvatar !== 'undefined') CrabcakeAvatar.refreshHUD();
fetch('/data/treasure-code.json?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
  D = d;
  showMap();
  Crab.hello().then(() => { if (!G && !where.textContent) Crab.say(SAY.pick); });
}).catch(e => {
  console.error(e);
  document.getElementById('loading').textContent = 'The map didn’t load. Check the internet and try again.';
});
})();
