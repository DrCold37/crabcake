/* Town Mysteries: a detective game for ages 8-10 (Grades 3 and 4).
   Story, witness clues and answers: data/community-builder-questions.json (mystery_mode).
   Hidden clues, proof and explanations: data/town-mysteries.json.
   One case runs: board > intro > map (talk, search) > solve > prove > end. */
(function () {
'use strict';

const ART = '/assets/clay/mysteries/';
const TOWN = '/assets/clay/town/';
const CAST = {
  firefighter:  { name: 'Firefighter Frank', place: 'Fire Station',      art: 'fire-station' },
  doctor:       { name: 'Doctor Dan',        place: 'Hospital',          art: 'hospital' },
  police:       { name: 'Officer Oakley',    place: 'Police Station',    art: 'police-station' },
  chef:         { name: 'Chef Charlie',      place: 'Pizza Shop',        art: 'pizza-shop' },
  farmer:       { name: 'Farmer Felix',      place: 'Farmers Market',    art: 'farmers-market' },
  teacher:      { name: 'Teacher Miss T',    place: 'School',            art: 'school' },
  librarian:    { name: 'Librarian Lily',    place: 'Library',           art: 'library' },
  construction: { name: 'Builder Blake',     place: 'Building Site',     art: 'construction-site' },
  mailcarrier:  { name: 'Mail Carrier Mo',   place: 'Post Office',       art: 'post-office' },
  busdriver:    { name: 'Bus Driver Ben',    place: 'Bus Stop',          art: 'bus-stop' },
  mechanic:     { name: 'Mechanic Max',      place: 'Auto Shop',         art: 'auto-shop' },
  vet:          { name: 'Vet Vivian',        place: 'Vet Clinic',        art: 'vet-clinic' }
};
const TOWN_ORDER = ['school', 'library', 'hospital', 'fire', 'post', 'pizza', 'police', 'vet', 'bus', 'auto', 'market', 'site'];
const PLACE_OF = { school: 'teacher', library: 'librarian', hospital: 'doctor', fire: 'firefighter', post: 'mailcarrier', pizza: 'chef', police: 'police', vet: 'vet', bus: 'busdriver', auto: 'mechanic', market: 'farmer', site: 'construction' };
const GRADES = { grade_3: 'Grade 3', grade_4: 'Grade 4' };
const RANKS = [[24, 'Master Detective'], [16, 'Chief Detective'], [8, 'Detective'], [3, 'Clue Finder'], [0, 'New Detective']];
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5 9-11"/></svg>';

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- saved data ---------- */
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
};
const PROGRESS = 'ck_mysteries_progress';   // { cases: {id: {stars}}, grade, open: {unfinished case} }
const BADGES = {
  tm_first:   { name: 'First Case',        desc: 'Solved your first mystery' },
  tm_proof:   { name: 'Rock-Solid Proof',  desc: 'Got all 3 stars on a case' },
  tm_eyes:    { name: 'Eagle Eyes',        desc: 'Found every hidden clue in a case' },
  tm_town:    { name: 'Good Listener',     desc: 'Talked to every witness in a case' },
  tm_g_gr3:   { name: 'Grade 3 Detective', desc: 'Solved every Grade 3 mystery' },
  tm_g_gr4:   { name: 'Grade 4 Detective', desc: 'Solved every Grade 4 mystery' },
  tm_band_3:  { name: 'Master Detective',  desc: 'Got every star in Town Mysteries' }
};
function award(id) {
  const all = store.get('crabcake_badges_v1');
  if (all[id]) return;
  all[id] = { earned: true, date: new Date().toLocaleDateString() };
  store.set('crabcake_badges_v1', all);
  toasts.push(id);
  if (toasts.length === 1) nextToast();
}
const toasts = [];
async function nextToast() {
  const b = BADGES[toasts[0]];
  const t = el('div', 'toast', `<img src="${ART}star.webp" alt=""><div>New badge!<b>${b.name}</b>${b.desc}</div>`);
  t.setAttribute('role', 'status');
  document.body.append(t);
  await wait(3600);
  t.remove();
  toasts.shift();
  if (toasts.length) nextToast();
}
function countPlay() {
  const p = store.get('crabcake_plays_v1');
  p.townmysteries = (p.townmysteries || 0) + 1;
  p._total = (p._total || 0) + 1;
  store.set('crabcake_plays_v1', p);
}

/* ---------- sound ---------- */
const sound = {
  on: localStorage.getItem('ck_mysteries_sound') !== 'off',
  sfx: {}, music: new Audio(ART + 'audio/music-soft.mp3'), started: false,
  start() {
    if (this.started || !this.on) return;
    this.started = true;
    this.music.loop = true;
    this.music.play().catch(() => { this.started = false; });
  },
  play(name, volume = .6) {
    if (!this.on) return;
    const a = this.sfx[name] || (this.sfx[name] = new Audio(`${ART}audio/${name}.mp3`));
    a.currentTime = 0; a.volume = volume; a.play().catch(() => {});
  },
  say(text, onEnd) { Crab.say(text).then(done => { if (done && onEnd) onEnd(); }); },
  hush() { Crab.hush(); },
  toggle() {
    this.on = !this.on;
    try { localStorage.setItem('ck_mysteries_sound', this.on ? 'on' : 'off'); } catch (e) {}
    if (this.on) this.start(); else { this.hush(); this.music.pause(); this.started = false; }
    this.draw();
  },
  draw() {
    $('sound').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${this.on ? '<path d="M16 9a4.500 4.500 0 010 6M18.800 6a8.500 8.500 0 010 12"/>' : '<path d="M16.500 9.500l5 5m0-5l-5 5"/>'}</svg>`;
    $('sound').setAttribute('aria-pressed', this.on);
  }
};
document.addEventListener('pointerdown', () => sound.start());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.music.pause();
  else if (sound.started) sound.music.play().catch(() => {});
});

Crab.setup({
  game: 'mystery', muted: () => !sound.on,
  seat: () => [...document.querySelectorAll('.screen:not([hidden]) [data-crab] img')].find(i => i.src.endsWith('.webp') && i.dataset.seat && !$('layer').firstChild),
  playing: () => screen !== 'end'
});
/* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
document.addEventListener('voicetalk', e => { sound.music.volume = e.detail ? .32 : 1; });

/* ---------- sprite sheets: a still picture that swaps to moving frames ---------- */
const SHEETS = {
  'crab-walk': {"src": "/assets/clay/mysteries/crab-walk.webp", "cols": 4, "rows": 4, "frames": 16, "fps": 20, "w": 200, "h": 170, "still": "/assets/clay/mysteries/crab-walk-still.webp"},
  'talk-police': {"src": "/assets/clay/mysteries/talk-police.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 256, "h": 395},
  'talk-firefighter': {"src": "/assets/clay/mysteries/talk-firefighter.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 289, "h": 388},
  'talk-mechanic': {"src": "/assets/clay/mysteries/talk-mechanic.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 320, "h": 333},
  'talk-librarian': {"src": "/assets/clay/mysteries/talk-librarian.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 280, "h": 389},
  'talk-mailcarrier': {"src": "/assets/clay/mysteries/talk-mailcarrier.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 316, "h": 392},
  'talk-chef': {"src": "/assets/clay/mysteries/talk-chef.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 269, "h": 389},
  'talk-busdriver': {"src": "/assets/clay/mysteries/talk-busdriver.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 285, "h": 389},
  'talk-farmer': {"src": "/assets/clay/mysteries/talk-farmer.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 320, "h": 382},
  'talk-construction': {"src": "/assets/clay/mysteries/talk-construction.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 292, "h": 388},
  'talk-teacher': {"src": "/assets/clay/mysteries/talk-teacher.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 276, "h": 389},
  'talk-vet': {"src": "/assets/clay/mysteries/talk-vet.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 217, "h": 389},
  'talk-doctor': {"src": "/assets/clay/mysteries/talk-doctor.webp", "cols": 5, "rows": 5, "frames": 25, "fps": 11, "w": 259, "h": 388}
};
class Sprite {
  constructor(box, key, still) {
    this.box = box; this.sheet = SHEETS[key]; this.playing = false;
    box.innerHTML = '';
    const s = this.sheet;
    if (s) box.style.aspectRatio = `${s.w} / ${s.h}`;
    this.img = el('img'); this.img.alt = ''; this.img.src = still || s.still;
    if (s) Object.assign(this.img.style, { position: 'absolute', inset: 0, height: '100%', objectFit: 'contain', objectPosition: '50% 100%' });
    box.append(this.img);
    if (s) { this.film = el('i'); box.append(this.film); this.film.style.visibility = 'hidden'; }
  }
  async play() {
    if (!this.sheet || this.playing || calm.matches) return;
    this.playing = true;
    const s = this.sheet;
    if (!s.ready) { const i = new Image(); i.src = s.src; s.ready = i.decode().catch(() => { s.failed = true; }); }
    await s.ready;
    if (!this.playing || s.failed) return;
    const st = this.film.style;
    st.backgroundImage = `url(${s.src})`;
    st.backgroundSize = `${s.cols * 100}% ${s.rows * 100}%`;
    let f = 0;
    const step = () => {
      const c = f % s.cols, r = Math.floor(f / s.cols);
      st.backgroundPosition = `${s.cols > 1 ? c / (s.cols - 1) * 100 : 0}% ${s.rows > 1 ? r / (s.rows - 1) * 100 : 0}%`;
      f = (f + 1) % s.frames;
    };
    step();
    st.visibility = 'visible'; this.img.style.visibility = 'hidden';
    clearInterval(this.timer);
    this.timer = setInterval(() => { if (!this.box.isConnected) return this.stop(); if (this.box.offsetParent) step(); }, 1000 / s.fps);
  }
  stop() {
    this.playing = false; clearInterval(this.timer);
    if (this.film) { this.film.style.visibility = 'hidden'; this.img.style.visibility = 'visible'; }
  }
}
const crabs = {};
function setUpCrabs() {
  document.querySelectorAll('[data-crab]').forEach(box => {
    if (box.dataset.crab === 'walk') { crabs.walk = new Sprite(box, 'crab-walk', ART + 'crab-detective.webp'); return; }
    const img = el('img'); img.alt = ''; img.dataset.seat = 1;
    img.src = Crab.art(box.dataset.crab === 'happy' ? 'cheer' : 'still');
    box.append(img);
  });
}

/* ---------- screens ---------- */
const kids = {};
const DETECTIVE = { hat: 'detectivecap', held: 'magnifier' };
// The avatar goes along to every screen that asks something
const buddyHere = () => Buddy.at({ solve: '#solveKid', prove: '#proveKid' }[screen] || '#introKid');
function setUpKids() {
  if (typeof CrabcakeAvatar === 'undefined') return;
  CrabcakeAvatar.injectHUD($('tm-avatar-hud'));
  kids.map = CrabcakeAvatar.mount($('mapKid'), { pet: false, gear: DETECTIVE });
  kids.end = CrabcakeAvatar.mount($('endKid'), { action: 'cheer', gear: { hat: 'detectivecap' } });
  Buddy.setup({ at: '#introKid', gear: DETECTIVE, start: '#boardCard' });
}
let screen = 'board';
function show(id, title) {
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
  screen = id;
  document.body.dataset.screen = id;
  $('barTitle').textContent = title || '';
  $(id).scrollTop = 0;
  sound.hush();
  closeOver();
  buddyHere();
}
let lastFocus = null;
function openOver(node, onClose) {
  closeOver();
  lastFocus = document.activeElement;
  const o = el('div', 'over');
  o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
  o.append(node); o.onClose = onClose;
  $('layer').append(o);
  document.querySelector('.app').inert = true;
  const b = o.querySelector('[data-main]') || o.querySelector('button');
  if (b) b.focus({ preventScroll: true });
}
function closeOver() {
  const o = $('layer').firstChild;
  if (!o) return;
  o.remove();
  buddyHere();
  document.querySelector('.app').inert = false;
  sound.hush();
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  if (o.onClose) o.onClose();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeOver(); });
$('back').onclick = () => {
  sound.play('tap');
  if (screen === 'board') location.href = '/';
  else if (screen === 'search' || screen === 'solve') openMap();
  else openBoard();
};
$('sound').onclick = () => sound.toggle();

/* ---------- data ---------- */
let cases = [], rules = {}, proofNeeded = {};
async function load() {
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
  const [bank, extra] = await Promise.all([get('/data/community-builder-questions.json'), get('/data/town-mysteries.json?v=2')]);
  proofNeeded = extra.proof_needed;
  for (const grade in GRADES) {
    const set = bank.mystery_mode[grade];
    rules[grade] = set.rules;
    set.mysteries.forEach(m => {
      const x = extra.cases[m.id];
      if (!x) return;
      const wrong = m.solutions.filter(s => !s.correct).map((s, i) => ({ text: s.text, why: x.why_not[i] }));
      cases.push({ ...m, ...x, grade, right: m.solutions.find(s => s.correct).text, wrong });
    });
  }
}
const pic = (c, solved) => `${ART}${c.id}${solved ? '-solved' : ''}.webp`;
const itemArt = id => `${ART}clue-${id}.webp`;

/* ---------- case board ---------- */
let grade = 'grade_3';
function starRow(n) { return `<span class="stars" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map(i => `<img class="${i < n ? '' : 'off'}" style="--i:${i}" src="${ART}star.webp" alt="">`).join('')}</span>`; }
function openBoard(quiet) {
  const saved = store.get(PROGRESS), done = saved.cases || {};
  const total = Object.values(done).reduce((n, c) => n + c.stars, 0);
  const rank = RANKS.find(r => total >= r[0])[1];
  $('boardSay').textContent = total ? `Welcome back, ${rank}! You have ${total} of ${cases.length * 3} stars. Which case is next?`
    : 'Hi, Detective! Strange things are going on in town. Pick a case and let’s find out why.';
  $('grades').innerHTML = '';
  for (const g in GRADES) {
    const b = el('button', 'cc-btn is-plain', GRADES[g] + ' cases');
    b.setAttribute('aria-pressed', g === grade);
    b.onclick = () => { grade = g; saveProgress(p => { p.grade = g; }); sound.play('tap'); openBoard(true); };
    $('grades').append(b);
  }
  $('cases').innerHTML = '';
  cases.filter(c => c.grade === grade).forEach((c, i) => {
    const d = done[c.id], open = saved.open && saved.open.id === c.id;
    const b = el('button', 'cc-card cc-pop case', `<img src="${pic(c, d)}" alt=""><b>${c.title}</b>${d && !open ? starRow(d.stars) : `<span class="state">${open ? 'Keep going' : 'New case'}</span>`}`);
    b.onclick = () => { sound.play('tap'); openCase(c, open ? saved.open : null); };
    $('cases').append(b);
  });
  show('board');
  if (!quiet) sound.say(total ? [`Welcome back, ${rank}!`, 'Which case is next?'] : $('boardSay').textContent);
}
function saveProgress(change) { const p = store.get(PROGRESS); p.cases = p.cases || {}; change(p); store.set(PROGRESS, p); }

/* ---------- one case ---------- */
let S = null;   // the case being played
function openCase(c, saved) {
  S = { c, found: [], misses: 0, crossed: [], solved: false, proofMisses: 0, at: 'police' };
  if (saved) for (const k of ['found', 'misses', 'crossed', 'solved', 'proofMisses']) if (saved[k] !== undefined) S[k] = saved[k];
  S.answers = shuffle([{ text: c.right, right: true }, ...c.wrong]);
  if (saved) return openMap();
  $('introPic').src = pic(c);
  $('introTitle').textContent = c.title;
  $('introSay').textContent = c.problem;
  show('intro');
  sound.say(c.problem);
  $('takeCase').focus({ preventScroll: true });
}
$('takeCase').onclick = () => { sound.play('tap'); saveCase(); openMap(); };
function saveCase() {
  const { c, found, misses, crossed, solved, proofMisses } = S;
  saveProgress(p => { p.open = { id: c.id, found, misses, crossed, solved, proofMisses }; });
}
const clueInfo = id => {
  const w = S.c.clues.find(k => k.target === id);
  if (w) return { id, person: true, name: CAST[id].name, text: w.clue, art: TOWN + 'helpers/' + id + '.webp' };
  const e = S.c.evidence.find(k => k.id === id);
  return { id, name: e.name, text: e.clue, art: itemArt(id) };
};
function addClue(id) {
  if (S.found.includes(id)) return;
  S.found.push(id);
  saveCase();
  sound.play('clue');
}
function flyToBook(id) {
  const to = $('goBook').getBoundingClientRect();
  if (calm.matches || !to.width) return;
  const f = el('img', 'fly'); f.src = clueInfo(id).art; f.alt = '';
  document.body.append(f);
  const x = innerWidth / 2 - 32, y = innerHeight / 2 - 32;
  f.animate([{ transform: `translate(${x}px,${y}px) scale(1.4)` }, { transform: `translate(${(x + to.x) / 2}px,${y - 90}px) scale(1.1)`, offset: .45 }, { transform: `translate(${to.x + to.width / 2 - 32}px,${to.y}px) scale(.4)` }], { duration: 700, easing: 'ease-in-out' })
    .onfinish = () => { f.remove(); $('goBook').classList.remove('cc-squish'); void $('goBook').offsetWidth; $('goBook').classList.add('cc-squish'); };
}

/* ---------- town map ---------- */
const spots = {};
function drawTown() {
  const box = $('town').getBoundingClientRect();
  if (!box.width) return;
  const W = box.width, H = box.height, wide = W > H, cols = wide ? 4 : 3, rows = 12 / cols;
  const road = Math.min(46, H / rows * .2), cw = W / cols, ch = (H - 8) / rows;
  const ys = Array.from({ length: rows }, (_, r) => (r + 1) * ch - road / 2);
  const xs = wide ? [cw, cw * 3] : [cw, cw * 2];
  const line = ys.map(y => `M-40 ${y}H${W + 40}`).join('') + xs.map(x => `M${x} ${ys[0]}V${ys[rows - 1]}`).join('');
  const s = (c, w, more = '') => `<path d="${line}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${more}/>`;
  $('roads').innerHTML = s('rgba(64,38,79,.18)', road + 10, 'transform="translate(0 5)"') + s('#f6ead2', road + 8) + s('#8f879d', road) + s('#a49cb1', road - 9, 'transform="translate(0 -2)"') + s('#fff3d6', 4, 'stroke-dasharray="16 20"');
  spots.w = Math.min(cw * .5, ch * .56, 110);
  $('walker').style.setProperty('--w', spots.w + 'px');
  TOWN_ORDER.forEach((p, i) => {
    const id = PLACE_OF[p], c = i % cols, r = Math.floor(i / cols);
    spots[id] = { x: (c + .5) * cw, y: ys[r], r };
    const b = $('b-' + id);
    b.style.left = spots[id].x + 'px';
    b.style.top = ys[r] - road / 2 + 6 + 'px';
    b.style.width = Math.min(cw * (wide ? .78 : .84), ch * 1.15) + 'px';
    b.style.height = ch - road - 4 + 'px';
    b.style.zIndex = r * 10;
  });
  spots.xs = xs; spots.ys = ys;
  if (!walking) placeWalker(S ? S.at : 'police');
}
let walking = false;
function placeWalker(id) {
  const w = $('walker'), p = spots[id];
  w.style.left = p.x + spots.w * .55 + 'px'; w.style.top = p.y + 'px'; w.style.zIndex = p.r * 10 + 5;
}
async function walkTo(id) {
  const w = $('walker'), a = { x: parseFloat(w.style.left), y: parseFloat(w.style.top) }, from = spots[S.at], to = spots[id];
  const end = { x: to.x + spots.w * .55, y: to.y };
  const path = [a];
  if (from.r !== to.r) {
    const x = spots.xs.reduce((m, v) => Math.abs(a.x - v) + Math.abs(end.x - v) < Math.abs(a.x - m) + Math.abs(end.x - m) ? v : m);
    path.push({ x, y: a.y }, { x, y: end.y });
  }
  path.push(end);
  S.at = id;
  if (calm.matches) return placeWalker(id);
  w.style.zIndex = Math.max(from.r, to.r) * 10 + 5;
  crabs.walk.play();
  if (kids.map) kids.map.play('walk');
  sound.play('steps', .35);
  const speed = Math.max(420, innerWidth * .55);
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1], q = path[i], d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < 2) continue;
    await w.animate([{ left: p.x + 'px', top: p.y + 'px' }, { left: q.x + 'px', top: q.y + 'px' }], { duration: d / speed * 1000, fill: 'none' }).finished;
    w.style.left = q.x + 'px'; w.style.top = q.y + 'px';
  }
  crabs.walk.stop();
  if (kids.map) kids.map.play('idle');
  if (sound.sfx.steps) sound.sfx.steps.pause();
  placeWalker(id);
}
function buildTown() {
  TOWN_ORDER.forEach(p => {
    const id = PLACE_OF[p], b = el('button', 'bld', `<img src="${TOWN}buildings/${CAST[id].art}.webp" alt="" draggable="false"><span>${CAST[id].place}</span>`);
    b.id = 'b-' + id;
    b.onclick = async () => {
      if (walking) return;
      walking = true;
      sound.play('tap');
      const forCase = S;
      await walkTo(id);
      walking = false;
      if (S === forCase && screen === 'map') talk(id);
    };
    $('town').append(b);
  });
  new ResizeObserver(drawTown).observe($('town'));
}
function openMap() {
  show('map', S.c.title);
  drawTown();
  const minimum = rules[S.c.grade].min_clues_to_solve, n = S.found.length;
  const items = S.c.evidence.filter(e => S.found.includes(e.id)).length;
  const missingProof = S.solved && S.c.proof.filter(id => S.found.includes(id)).length < proofNeeded[S.c.grade];
  for (const id in CAST) {
    const b = $('b-' + id), has = S.c.clues.some(k => k.target === id), asked = S.found.includes(id);
    b.classList.toggle('asked', asked);
    b.classList.toggle('nudge', !!missingProof && has && !asked && S.c.proof.includes(id));
    const old = b.querySelector('em'); if (old) old.remove();
    if (has) b.append(el('em', asked ? '' : 'cc-bob', asked ? TICK : '?'));
    b.setAttribute('aria-label', `${CAST[id].place}, ${CAST[id].name}${asked ? ', already asked' : has ? ', knows something' : ''}`);
  }
  $('searchCount').textContent = `${items} of ${S.c.evidence.length}`;
  $('bookCount').textContent = n === 1 ? '1 clue' : n + ' clues';
  const ready = n >= minimum;
  $('goSolve').disabled = !ready;
  $('goSolve').classList.toggle('ready', ready && !missingProof);
  $('solveCount').textContent = ready ? 'Ready!' : `${minimum - n} more ${minimum - n === 1 ? 'clue' : 'clues'}`;
}
$('goSolve').onclick = () => { sound.play('tap'); S.solved ? openProve() : openSolve(); };
$('goSearch').onclick = () => { sound.play('tap'); openSearch(); };
$('goBook').onclick = () => { sound.play('page'); openBook(); };

function talk(id) {
  const w = S.c.clues.find(k => k.target === id), p = CAST[id], isNew = w && !S.found.includes(id);
  const line = w ? w.clue : 'Sorry, Detective. I didn’t see anything. Try somebody with a question mark!';
  const n = el('div', 'talk', `<div class="who"><div class="spr"></div></div><div class="kid"></div><div class="card"><h2>${p.name}</h2><p class="job">${p.place}</p><p class="line"></p><div class="row"><button class="cc-btn" data-main>${isNew ? 'Write it down' : 'Thanks!'}</button><button class="cc-btn is-plain is-round" aria-label="Hear it again"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M16 9a4.500 4.500 0 010 6"/></svg></button></div></div>`);
  n.querySelector('.line').textContent = line;
  const spr = new Sprite(n.querySelector('.spr'), 'talk-' + id, TOWN + 'helpers/' + id + '.webp');
  const speak = () => { spr.play(); if (sound.on) sound.say(line, () => spr.stop()); else setTimeout(() => spr.stop(), 2600); };
  const [ok, again] = n.querySelectorAll('button');
  ok.onclick = () => { closeOver(); if (isNew) { addClue(id); flyToBook(id); } openMap(); allFound(); };
  again.onclick = speak;
  openOver(n);
  Buddy.at(n.querySelector('.kid'));
  Buddy.play('nod', 2.2);
  speak();
}
function allFound() {
  if (S.found.length === S.c.clues.length + S.c.evidence.length) { $('live').textContent = 'You have every clue. Time to solve it!'; Crab.visit('cheer', 'You have every clue. Time to solve it!'); }
}

/* ---------- notebook ---------- */
function clueCard(id, tag) {
  const k = clueInfo(id), n = el(tag || 'div', 'clue' + (k.person ? '' : ' item'), `<span class="face"><img src="${k.art}" alt=""></span><span><b>${k.name}</b><span></span></span><span class="pin">${TICK}</span>`);
  n.children[1].lastChild.textContent = k.text;
  return n;
}
function openBook() {
  const n = el('div', 'book', `<header><img src="${ART}notebook.webp" alt=""><h2>My clues</h2><button class="cc-btn" data-main>Close</button></header>`);
  const g = el('div', 'clues');
  S.found.forEach(id => g.append(clueCard(id)));
  n.append(S.found.length ? g : el('p', 'empty', 'No clues yet. Visit a building with a question mark, or search the scene!'));
  n.querySelector('button').onclick = closeOver;
  openOver(n);
}

/* ---------- search the scene ----------
   The scene is dim, and hidden clues only show inside the magnifying glass. */
const lens = { x: 50, y: 50, zoom: 1.8, over: null };
function openSearch() {
  const c = S.c;
  show('search', c.place);
  const layers = [$('sceneLayer'), $('lensLayer')];
  layers.forEach(l => {
    l.innerHTML = `<img class="bg" src="${pic(c)}" alt="" draggable="false">`;
    c.evidence.forEach(e => {
      const i = el('img', 'ev' + (S.found.includes(e.id) ? ' got' : ''));
      i.src = itemArt(e.id); i.alt = ''; i.draggable = false; i.dataset.id = e.id;
      i.style.cssText = `left:${e.x}%;top:${e.y}%;width:${e.w}%`;
      l.append(i);
    });
  });
  lens.x = 50; lens.y = 45; lens.over = null;
  drawSlots(); moveLens(); hintLater();
  $('scene').focus({ preventScroll: true });
}
function drawSlots() {
  const c = S.c, left = c.evidence.filter(e => !S.found.includes(e.id)).length;
  $('slots').innerHTML = '';
  c.evidence.forEach(e => $('slots').append(el('i', S.found.includes(e.id) ? 'got' : '', S.found.includes(e.id) ? `<img src="${itemArt(e.id)}" alt="${e.name}">` : '?')));
  if (!left) { const b = el('button', 'cc-btn is-second', 'Back to town'); b.onclick = () => { sound.play('tap'); openMap(); }; $('slots').append(b); }
  $('searchTip').textContent = left ? `Move the magnifying glass. ${left} ${left === 1 ? 'clue is' : 'clues are'} still hiding.` : 'You found everything here!';
}
function hintLater() {   // a glint shows where to look when a child has been stuck for a while
  clearTimeout(lens.hint);
  lens.hint = setTimeout(() => {
    if (screen !== 'search') return;
    const e = S.c.evidence.find(k => !S.found.includes(k.id));
    if (!e) return;
    const g = el('i', 'glint'); g.style.cssText = `left:${e.x}%;top:${e.y}%`;
    $('sceneLayer').append(g);
    setTimeout(() => g.remove(), 2400);
    hintLater();
  }, 11000);
}
function moveLens() {
  const box = $('scene').getBoundingClientRect(), d = Math.min(box.width * .36, 220), L = $('lens').style, l = $('lensLayer').style;
  L.setProperty('--d', d + 'px');
  L.left = lens.x + '%'; L.top = lens.y + '%';
  l.width = box.width + 'px'; l.height = box.height + 'px';
  const px = lens.x / 100 * box.width, py = lens.y / 100 * box.height;
  l.transform = `translate(${d / 2 - px * lens.zoom}px,${d / 2 - py * lens.zoom}px) scale(${lens.zoom})`;
  const near = S.c.evidence.find(e => !S.found.includes(e.id) && Math.hypot((e.x - lens.x) / 100 * box.width, (e.y - lens.y) / 100 * box.height) < d * .24);
  $('lens').classList.toggle('hot', !!near);
  if ((near && near.id) !== lens.over) {
    lens.over = near ? near.id : null;
    clearTimeout(lens.timer);
    if (near) lens.timer = setTimeout(() => { if (screen === 'search' && lens.over === near.id && !$('layer').firstChild) foundItem(near); }, 450);
  }
}
function foundItem(e) {
  addClue(e.id);
  document.querySelectorAll(`#search [data-id="${e.id}"]`).forEach(i => i.classList.add('got'));
  const n = el('div', 'found', `<img class="big" src="${itemArt(e.id)}" alt=""><h2>${e.name}</h2><p></p><button class="cc-btn" data-main>Write it down</button>`);
  n.querySelector('p').textContent = e.clue;
  n.querySelector('button').onclick = () => { sound.play('page'); closeOver(); drawSlots(); lens.over = null; moveLens(); hintLater(); allFound(); };
  openOver(n);
  sound.say([e.name + '!', e.clue]);
}
function aimLens(ev) {
  const box = $('scene').getBoundingClientRect(), lift = ev.pointerType === 'touch' ? box.width * .16 : 0;
  lens.x = Math.max(0, Math.min(100, (ev.clientX - box.left) / box.width * 100));
  lens.y = Math.max(0, Math.min(100, (ev.clientY - lift - box.top) / box.height * 100));
  moveLens();
}
$('search').addEventListener('pointerdown', ev => { if (!ev.target.closest('button')) aimLens(ev); });
$('search').addEventListener('pointermove', aimLens);
$('scene').addEventListener('keydown', ev => {
  const go = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[ev.key];
  if (!go) return;
  ev.preventDefault();
  lens.x = Math.max(0, Math.min(100, lens.x + go[0])); lens.y = Math.max(0, Math.min(100, lens.y + go[1]));
  moveLens();
});
addEventListener('resize', () => { if (screen === 'search') moveLens(); });

/* ---------- solve it ---------- */
function openSolve() {
  show('solve', S.c.title);
  $('solveSay').textContent = 'You’ve got clues, Detective. So what really happened?';
  sound.say([$('solveSay').textContent, ...S.answers.filter(a => !S.crossed.includes(a.text)).map(a => a.text)]);
  drawAnswers();
}
function drawAnswers() {
  const lives = rules[S.c.grade].lives;
  $('guesses').innerHTML = 'Guesses ' + Array.from({ length: lives }, (_, i) => `<i class="${i < lives - S.misses ? '' : 'off'}"></i>`).join('');
  $('guesses').setAttribute('aria-label', `${lives - S.misses} guesses left`);
  $('answers').innerHTML = '';
  S.answers.forEach(a => {
    const b = el('button', 'answer'); b.textContent = a.text;
    b.disabled = S.crossed.includes(a.text);
    b.onclick = () => guess(a, b);
    $('answers').append(b);
  });
}
async function guess(a, b) {
  if (S.solved || S.crossed.includes(a.text)) return; // a second tap on the same wrong answer costs nothing
  if (!a.right) {
    S.misses++; S.crossed.push(a.text); saveCase();
    sound.play('wrong'); Buddy.wrong();
    b.classList.add('cc-shake');
    const last = S.crossed.length === S.c.wrong.length;
    $('solveSay').textContent = `${Crab.line('no', 'Hmm, that doesn’t fit.')} ${a.why}${last ? ' Only one answer is left!' : ' Try again!'}`;
    sound.say($('solveSay').textContent);
    await wait(420);
    drawAnswers();
    $('solve').scrollTop = 0;
    return;
  }
  S.solved = true; saveCase();
  sound.hush(); sound.play('right'); Buddy.right();
  b.classList.add('right', 'cc-squish');
  const fits = Crab.line('fit', 'Yes! That fits every clue.'); $('solveSay').textContent = fits;
  await Promise.all([Crab.visit('cheer', fits), wait(1300)]);
  if (screen === 'solve') openProve();
}

/* ---------- prove it ---------- */
let picked = [];
function openProve() {
  const need = proofNeeded[S.c.grade], have = S.c.proof.filter(id => S.found.includes(id)).length;
  show('prove', S.c.title);
  picked = [];
  $('proveClues').innerHTML = '';
  if (have < need) {
    $('proveSay').textContent = 'You know the answer, but we don’t have enough proof yet. Let’s find more clues!';
    sound.say($('proveSay').textContent);
    $('proveGo').textContent = 'Back to town'; $('proveGo').disabled = false;
    $('proveGo').onclick = () => { sound.play('tap'); openMap(); };
    return;
  }
  $('proveSay').textContent = `Now prove it! Pick the ${need} clues that show how it happened.`;
  sound.say($('proveSay').textContent);
  S.found.forEach(id => {
    const b = clueCard(id, 'button');
    b.setAttribute('aria-pressed', 'false');
    b.dataset.id = id;
    b.onclick = () => {
      sound.play('tap');
      if (picked.includes(id)) picked = picked.filter(p => p !== id);
      else { picked.push(id); if (picked.length > need) picked.shift(); }
      document.querySelectorAll('#proveClues .clue').forEach(n => n.setAttribute('aria-pressed', picked.includes(n.dataset.id)));
      drawProveButton(need);
    };
    $('proveClues').append(b);
  });
  $('proveGo').onclick = () => checkProof(need);
  drawProveButton(need);
}
function drawProveButton(need) {
  $('proveGo').disabled = picked.length < need;
  $('proveGo').textContent = picked.length < need ? `${picked.length} of ${need} picked` : 'That proves it!';
}
function checkProof(need) {
  const bad = picked.filter(id => !S.c.proof.includes(id));
  if (!bad.length) return finish();
  S.proofMisses++; saveCase();
  sound.play('wrong'); Buddy.wrong();
  const names = bad.map(id => clueInfo(id).name).join(' and ');
  $('proveSay').textContent = `${names}: that’s true, but it doesn’t show how it happened. Swap ${bad.length === 1 ? 'it' : 'them'} for something better.`;
  sound.say(['That’s true, but it doesn’t show how it happened.', 'Swap it for something better.']);
  bad.forEach(id => {
    const n = document.querySelector(`#proveClues [data-id="${id}"]`);
    n.classList.add('dim', 'cc-shake'); n.disabled = true; n.setAttribute('aria-pressed', 'false');
  });
  picked = picked.filter(id => !bad.includes(id));
  drawProveButton(need);
  $('prove').scrollTop = 0;
}

/* ---------- the ending ---------- */
function finish() {
  const c = S.c, stars = 1 + (S.misses === 0) + (S.proofMisses === 0);
  saveProgress(p => {
    p.cases[c.id] = { stars: Math.max(stars, (p.cases[c.id] || {}).stars || 0) };
    delete p.open;
  });
  countPlay();
  show('end', c.title);
  $('endPic').src = pic(c, true);
  $('endStars').innerHTML = starRow(stars);
  $('endEarned').innerHTML = [['Case solved', true], ['Right on the first guess', !S.misses], ['Perfect proof', !S.proofMisses]].filter(r => r[1]).map(r => `<span>${r[0]}</span>`).join('');
  $('endSay').textContent = c.resolution;
  $('endFact').textContent = c.fact;
  sound.play('solved', .55);
  confetti();
  setTimeout(() => { if (screen === 'end') sound.say([c.resolution, { fact: c.fact }]); }, 1900);
  const done = store.get(PROGRESS).cases, inGrade = cases.filter(k => k.grade === c.grade);
  award('tm_first');
  if (stars === 3) award('tm_proof');
  if (c.evidence.every(e => S.found.includes(e.id))) award('tm_eyes');
  if (c.clues.every(k => S.found.includes(k.target))) award('tm_town');
  if (inGrade.every(k => done[k.id])) award(c.grade === 'grade_3' ? 'tm_g_gr3' : 'tm_g_gr4');
  if (cases.every(k => (done[k.id] || {}).stars === 3)) award('tm_band_3');
  const order = [...cases.slice(cases.indexOf(c) + 1), ...cases], next = order.find(k => !done[k.id]);
  $('nextCase').hidden = !next;
  $('nextCase').onclick = () => { sound.play('tap'); grade = next.grade; openCase(next); };
}
$('toBoard').onclick = () => { sound.play('tap'); openBoard(); };
function confetti() {
  if (calm.matches) return;
  const box = el('div', 'bits'), colours = ['coral', 'yellow', 'rose', 'green', 'lilac', 'blue'];
  for (let i = 0; i < 46; i++) {
    const b = el('i');
    b.style.cssText = `left:${Math.random() * 100}%;--c:var(--clay-${colours[i % 6]});--t:${2.2 + Math.random() * 1.8}s;--dl:${Math.random() * .8}s;--dx:${Math.random() * 160 - 80}px`;
    box.append(b);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 5000);
}

/* ---------- start ---------- */
sound.draw();
setUpCrabs();
buildTown();
setUpKids();
load().then(() => {
  grade = store.get(PROGRESS).grade || 'grade_3';
  const direct = cases.find(c => c.id === new URLSearchParams(location.search).get('case'));
  if (direct) { grade = direct.grade; openCase(direct); } else openBoard();
}).catch(() => {
  $('boardSay').textContent = 'The case files won’t open. Check your internet, then try again.';
  const b = el('button', 'cc-btn', 'Try again'); b.onclick = () => location.reload();
  $('grades').append(b);
});
})();
