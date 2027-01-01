/* Pet Star Rides: ride with your pet and tap the right stars. The score counts how many and how
   fast: a right star speeds the ride up and is worth more at speed, a wrong or a missed one slows it down.
   The best score of every ride is kept on this device. */
(() => {
  'use strict';
  const L = RideLevels, W = RideWords, P = RideProgress, S = RideScene, Snd = RideSound, $ = id => document.getElementById(id);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const RIDE_NAMES = { coaster: 'Coaster', plane: 'Plane', train: 'Train', car: 'Car' }, KIND_NAMES = { colour: 'Colours', number: 'Numbers', letter: 'Letters' };
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.append(e); return e; };
  const MEDALS = { gold: '🥇', silver: '🥈', bronze: '🥉' };
  const clockText = ms => { const s = Math.floor(ms / 100) / 10; return s < 60 ? s.toFixed(1) : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + '.' + Math.floor(s * 10 % 10); };

  /* ---------- pets: only the ones this child has ---------- */
  const mine = CrabcakeAvatar.load().petId, opened = AvatarPacks.open();
  const PETS = Object.keys(CrabcakeAvatar.catalog.pets).filter(id => AvatarPacks.has('pets', id, opened) || id === mine);
  if (!PETS.includes(P.state.pet)) P.state.pet = PETS.includes(mine) ? mine : PETS[0];
  addEventListener('pageshow', e => { if (e.persisted && AvatarPacks.open().length !== opened.length) location.reload(); }); // back from opening a pack

  /* ---------- the ride going on ---------- */
  const world = S.create($('world'));
  let ride = null, frame = 0, before = 0; // ride: everything about the one going on, or null
  const told = new Set();                 // facts read since the page opened

  Crab.setup({
    game: 'rides', voice: 'rides', v: 2, lines: W.CAPTAIN, muted: () => !P.state.sound,
    seat: () => !$('end').hidden ? $('endCrab') : !$('play').hidden ? $('crab') : null,
    playing: () => !$('home').hidden // no surprise visits in front of the stars
  });
  $('crab').src = $('endCrab').src = Crab.art('still');

  function ask(again) {
    const s = ride.sections[ride.part], text = W.ask(ride.kind, s.target);
    if (!again) {
      const box = $('want'); box.replaceChildren();
      // older children read the colour word, and look for the small letter of a capital one
      if (ride.kind === 'colour' && ride.band === 'band_2') box.textContent = s.target;
      else box.append(copy(S.star(ride.kind, ride.kind === 'letter' ? s.target.toUpperCase() : s.target, ride.kind === 'colour' ? s.target : 'yellow', 38)));
      $('ask').setAttribute('aria-label', text + ' Tap to hear it again.');
      $('tell').textContent = text;
      $('ask').classList.remove('is-new'); void $('ask').offsetWidth; $('ask').classList.add('is-new');
    }
    ride.lastAsk = ride.ms;
    return Crab.say(text);
  }
  const copy = c => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; };

  async function start() {
    const me = { band: P.band, ride: P.state.ride, kind: P.state.kind, ...L.make(P.state.kind, P.band), part: 0, sum: L.tally(), next: 0, ms: 0, slips: 0, at: [], top: false, going: false };
    me.of = me.sections.reduce((n, s) => n + s.stars.filter(x => x.ok).length, 0);
    me.best = P.best(me.band, me.ride, me.kind);
    me.stars = me.sections.flatMap(s => s.stars).filter(s => s.ok);
    ride = me;
    Crab.hush(); Snd.unlock(); Snd.pace(1);
    $('home').hidden = true; $('end').hidden = true; $('play').hidden = false;
    $('clock').textContent = '0.0'; $('score').textContent = '0'; $('count').replaceChildren(); $('want').replaceChildren();
    $('ghost').hidden = !me.best; meters();
    await Promise.all([world.load(me.ride), S.seatPet(P.state.pet), document.fonts.load('700 40px Fredoka').catch(() => {})]);
    if (ride !== me) return;
    world.begin(me.kind, me.sections.flatMap(s => s.stars), me.length);
    world.speed = 0; world.act('wave', 2);
    before = performance.now(); if (!frame) frame = requestAnimationFrame(turn);
    Snd.music(true);
    // how it works, once; what is new for older children, once
    const say = async (key, line) => { if (P.state.told[key]) return; P.state.told[key] = 1; P.save(); if (P.state.sound) await Crab.say(line); else $('tell').textContent = line; };
    const still = () => ride === me;
    await say('how', W.LINES.how); if (!still()) return;
    if (me.band === 'band_2' && me.kind === 'colour') await say('words', W.LINES.words);
    if (me.band === 'band_2' && me.kind === 'letter') await say('small', W.LINES.small);
    if (!still()) return;
    await Promise.all([ask(), wait(900)]); if (!still()) return;
    Crab.say(W.LINES.ready);
    for (const word of ['Ready', 'Set', 'Go!']) {
      $('count').replaceChildren(el('span', '', null, word));
      if (word !== 'Go!') { Snd.play('pop', word === 'Set' ? 1.15 : 1); await wait(650); if (!still()) return; }
    }
    me.going = true; Snd.play('boost'); world.act('cheer', 1);
    setTimeout(() => { if (still()) $('count').replaceChildren(); }, 700);
  }

  function turn(now) {
    frame = 0;
    if (!ride) return;
    const dt = Math.min(.1, Math.max(0, (now - before) / 1000)); before = now; // a pause of the page is not counted
    if (ride.going) {
      const aim = L.speed(ride.band, ride.sum.steps);
      world.speed += (aim - world.speed) * Math.min(1, dt * 3.5);
      world.d += world.speed * dt; ride.ms += dt * 1000;
      const here = ride.sections[ride.part];
      if (world.d > here.to + .12 && ride.part < ride.sections.length - 1) { ride.at.push(Math.round(ride.ms)); ride.part++; ride.slips = 0; ask(); }
      else if (ride.ms - ride.lastAsk > 9000 && !Crab.talking && world.d < here.to) ask(true);
      world.stars().forEach(s => { // right ones that got away
        if (!s.ok || s.caught || s.lost || !world.passed(s)) return;
        s.lost = true; ride.sum.missStar(); Snd.pace(pace());
        if (++ride.slips >= 3) { ride.slips = 0; if (!Crab.talking) ask(true); }
      });
      if (world.d >= ride.length) return finish();
      meters();
    } else if (ride.over) world.speed *= Math.max(0, 1 - dt * 1.5), world.d += world.speed * dt;
    world.draw(dt);
    frame = requestAnimationFrame(turn);
  }
  /* Time, speed, how far, and where the best ride was at this moment */
  function meters() {
    const text = clockText(ride.ms); if ($('clock').textContent !== text) $('clock').textContent = text;
    const far = Math.min(1, world.d / ride.length) || 0;
    $('me').style.setProperty('--at', (ride.ms ? far * 100 : 0) + '%');
    if (ride.best) {
      const marks = [[0, 0], ...ride.best.at.map((ms, i) => [ms, (ride.sections[i].to + .12) / ride.length]), [ride.best.ms, 1]];
      let i = 1; while (i < marks.length - 1 && marks[i][0] < ride.ms) i++;
      const [a, b] = [marks[i - 1], marks[i]];
      $('ghost').style.setProperty('--at', Math.min(100, (a[1] + (b[1] - a[1]) * (ride.ms - a[0]) / Math.max(1, b[0] - a[0])) * 100) + '%');
    }
    const u = Math.max(0, ride.sum.steps) / L.TOP, gear = '×' + ride.sum.gear;
    if ($('gear').textContent !== gear) $('gear').textContent = gear;
    if ($('score').textContent !== String(ride.sum.score)) $('score').textContent = ride.sum.score;
    $('speed').style.transform = `scaleX(${.12 + .88 * u})`; $('speed').parentNode.classList.toggle('is-full', u >= 1);
  }

  const pace = () => 1 + Math.max(0, ride.sum.steps) / L.TOP * .12;
  $('world').addEventListener('pointerdown', e => {
    if (!ride || !ride.going) return;
    const s = world.at(e.clientX, e.clientY);
    if (!s) return;
    const sum = ride.sum;
    if (s.ok) {
      Snd.chime(sum.row); if (sum.row % 3 === 2) Snd.play('boost', 1 + sum.row * .02);
      world.points(s, '+' + sum.catchStar(), true); world.catchStar(s); ride.slips = 0;
      if (sum.steps >= L.TOP && !ride.top) { ride.top = true; if (!Crab.talking) Crab.say(Crab.line('top', W.LINES.top)); }
    } else {
      const lost = sum.wrongStar(); if (lost) world.points(s, '−' + lost, false);
      world.missTap(s); Snd.play('slow');
      if (++ride.slips >= 2) { ride.slips = 0; ask(true); } // say again what to look for
    }
    Snd.pace(pace());
    meters();
  });

  async function finish() {
    const r = ride; r.going = false; r.over = true; r.ms = Math.round(r.ms);
    const bonus = L.quick(r.band, r.length, r.ms), { right, wrong } = r.sum, score = r.sum.score += bonus, medal = L.medal(r.band, score);
    const news = P.finish({ ...r, score, right, wrong });
    meters(); world.confetti(); world.act('cheer', 3); Snd.play('win'); Snd.pace(1);
    frame = requestAnimationFrame(turn);
    await wait(1300); if (ride !== r) return;
    const close = !news.record && news.old && news.old - score < 60, clean = !wrong && right === r.of;
    const line = news.first ? 'first' : news.record ? 'best' : close ? 'close' : 'done';
    $('endTitle').textContent = { first: 'You made it!', best: 'New best score!', close: 'So close to your best!', done: 'What a ride!' }[line];
    $('endScore').textContent = score; $('endMedal').textContent = MEDALS[medal];
    const goal = medal === 'gold' ? 0 : L.BANDS[r.band][medal === 'silver' ? 'gold' : 'silver'];
    $('tally').replaceChildren(...[`⭐ ${right} of ${r.of} stars`, `⏱️ ${clockText(r.ms)} · +${bonus}`, news.old ? `Best score ${Math.max(news.old, score)}` : '', goal ? `${MEDALS[medal === 'silver' ? 'gold' : 'silver']} at ${goal} points` : ''].filter(Boolean).map(t => el('span', '', null, t)));
    $('won').replaceChildren(...news.won.map(b => { const n = el('span'); el('b', '', n, b.em); n.append(b.name); return n; }));
    $('end').hidden = false; $('endAgain').focus({ preventScroll: true });
    endShow.ride(r.ride); endShow.act('cheer', 4);
    Snd.music(false);
    const here = () => ride === r && !$('end').hidden;
    if (line !== 'done') { await Crab.say(W.LINES[line]); if (!here()) return; }
    await Crab.say(W.LINES[medal]); if (!here()) return;
    if (clean) { await Crab.say(W.LINES.perfect); if (!here()) return; }
    if (news.won.length) { await Crab.say(W.LINES.badge); if (!here()) return; }
    const fact = W.FACTS[r.ride].find(f => !told.has(f));
    if (fact) { told.add(fact); Crab.say({ fact }); }
  }

  /* ---------- start screen ---------- */
  const homeShow = S.show($('show')), endShow = S.show($('endShow'));
  function home() {
    ride = null; Crab.hush(); Snd.music(false);
    $('play').hidden = $('end').hidden = true; $('home').hidden = false;
    marks(); homeShow.ride(P.state.ride); homeShow.act('wave', 1.6);
  }
  function marks() {
    const on = (box, key, want) => [...$(box).children].forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === want));
    on('ages', 'band', P.band); on('pets', 'id', P.state.pet); on('rides', 'id', P.state.ride); on('kinds', 'id', P.state.kind);
    const b = P.best(P.band, P.state.ride, P.state.kind);
    $('homeBest').textContent = b && b.score ? `${MEDALS[L.medal(P.band, b.score)]} Best score ${b.score} · ${clockText(b.ms)}` : '';
  }
  function choose(what, id, line) { P.state[what] = id; P.save(); Snd.unlock(); Snd.play('pop'); marks(); if (line) Crab.say(line); }
  const pick = (box, id, label, fn) => { const b = el('button', 'pick', $(box)); b.type = 'button'; b.dataset.id = id; b.addEventListener('click', fn); if (label) b.setAttribute('aria-label', label); return b; };
  $('pets').classList.toggle('is-many', PETS.length > 5);
  PETS.forEach(id => { const i = el('img', '', pick('pets', id, CrabcakeAvatar.catalog.pets[id].label, () => { choose('pet', id, W.PETS[id]); S.seatPet(id); homeShow.act('cheer', 1.2); })); i.alt = ''; i.src = CrabcakeAvatar.petImage(id); });
  P.RIDES.forEach(id => { const b = pick('rides', id, '', () => { choose('ride', id, W.LINES[id]); homeShow.ride(id); homeShow.act('cheer', 1.2); S.preload(id); }), i = el('img', '', b); i.alt = ''; i.src = `/assets/pet-star-rides/${id}.webp?v=1`; b.append(RIDE_NAMES[id]); });
  requestAnimationFrame(() => { const box = $('pets'), b = [...box.children].find(x => x.dataset.id === P.state.pet); if (b) box.scrollLeft = b.offsetLeft - box.clientWidth / 2 + b.offsetWidth / 2; }); // the chosen pet in sight
  document.fonts.load('700 40px Fredoka').catch(() => {}).then(() => P.KINDS.forEach(id => {
    const b = pick('kinds', id, '', () => choose('kind', id, W.LINES[id])), of = { colour: ['blue', 'blue'], number: ['5', 'yellow'], letter: ['A', 'pink'] }[id];
    b.append(copy(S.star(id, of[0], of[1], 26)), KIND_NAMES[id]); marks();
  }));
  [...$('ages').children].forEach(b => b.addEventListener('click', () => { P.band = b.dataset.band; Snd.unlock(); Snd.play('pop'); marks(); }));
  $('show').addEventListener('click', () => homeShow.act(['cheer', 'wave'][Math.floor(Math.random() * 2)], 1.6));
  Buddy.card('#go'); // who is riding, and the way to the avatar maker and back
  $('go').addEventListener('click', start); $('endAgain').addEventListener('click', start);
  $('leave').addEventListener('click', home); $('endHome').addEventListener('click', home);
  $('ask').addEventListener('click', () => { if (ride && ride.going) ask(true); });

  function sound() {
    Snd.muted = !P.state.sound;
    document.querySelectorAll('[data-toggle=sound]').forEach(b => { b.setAttribute('aria-label', P.state.sound ? 'Sound is on' : 'Sound is off'); b.querySelector('use').setAttribute('href', P.state.sound ? '#i-sound' : '#i-mute'); });
  }
  document.querySelectorAll('[data-toggle=sound]').forEach(b => b.addEventListener('click', () => { P.state.sound = !P.state.sound; P.save(); sound(); Snd.unlock(); if (!P.state.sound) Crab.hush(); else if (ride && ride.going) ask(true); }));

  sound(); S.seatPet(P.state.pet); home(); S.preload(P.state.ride);
  Crab.hello().then(() => { if (!$('home').hidden) Crab.say(W.LINES.pick); });
  window.PetRides = { world, get ride() { return ride; }, start, home }; // for docs/pet-star-rides-source/play.js
})();
