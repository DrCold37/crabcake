/* Captain's Lookout: the Captain reads a list, the child finds each thing in the scene, then Finley hides too. No clock, no lives. */
(() => {
  const T = LookThings, W = LookWords, H = LookHunt, P = LookProgress, Snd = LookSound, $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.append(e); return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const image = (src, parent) => { const i = el('img', '', parent); i.src = src; i.alt = ''; i.draggable = false; return i; };
  const FINLEY = '/assets/clay/sidekick/still.webp';

  /* ---------- the captain ---------- */
  const host = el('img', '', $('crab')), endHost = el('img', '', $('endCrab')); host.alt = endHost.alt = '';
  const G = { trip: 0, scene: 'beach', hunt: null, items: {}, hints: 0, stage: 'list', chosen: null };
  Crab.setup({
    game: 'lookout', voice: 'lookout', v: 1, lines: { hello: W.LINES.hello, silly: W.SILLY }, muted: () => !P.state.sound,
    seat: () => !$('play').hidden && host.offsetWidth ? host : !$('end').hidden && endHost.offsetWidth ? endHost : null,
    playing: () => !$('play').hidden && !G.reading
  });
  host.src = endHost.src = Crab.art('still');
  const tell = t => { $('say').textContent = t; };
  const say = (...texts) => { const t = texts.filter(Boolean); if (t.length) tell(t.map(x => x.fact || x).join(' ')); return P.state.sound ? Crab.say(t) : wait(1100).then(() => true); };

  /* ---------- pictures: size and shape, so a tap in an empty corner of a picture doesn't count ---------- */
  const shapes = {};
  const shape = src => shapes[src] = shapes[src] || new Promise(ok => {
    const i = new Image(), N = 32;
    i.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = N;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, N, N);
      const d = x.getImageData(0, 0, N, N).data; ok({ aspect: i.naturalWidth / i.naturalHeight, solid: (u, v) => u >= 0 && v >= 0 && u < 1 && v < 1 && d[(Math.floor(v * N) * N + Math.floor(u * N)) * 4 + 3] > 60 });
    };
    i.onerror = () => { delete shapes[src]; ok({ aspect: 1, solid: () => true }); };
    i.src = src;
  });

  /* ---------- the view: the whole scene where it fits, otherwise a window that can be dragged ---------- */
  const view = $('view'), world = $('world'), V = { x: 0, w: 0, h: 0, full: 0 };
  function fit() {
    const cell = $('cell'), css = getComputedStyle(view), cw = cell.clientWidth - 2 * parseFloat(css.marginLeft), ch = cell.clientHeight - 2 * parseFloat(css.marginTop); if (cw < 1 || ch < 1) return;
    V.h = Math.min(ch, Math.max(cw * .75, Math.min(ch, 470))); if (V.h * 4 / 3 < cw * 1.18) V.h = Math.min(V.h, cw * .75); V.full = V.h * 4 / 3; V.w = Math.min(cw, V.full);
    view.style.width = V.w + 'px'; view.style.height = V.h + 'px'; world.style.width = V.full + 'px';
    view.classList.toggle('can-look', V.full - V.w > 8); slide(V.x);
  }
  function slide(x, smooth) {
    const far = Math.max(0, V.full - V.w); V.x = Math.max(0, Math.min(far, x));
    world.style.transition = smooth && !calm ? 'transform .55s cubic-bezier(.3,.8,.3,1)' : 'none'; world.style.transform = `translateX(${-V.x}px)`;
    $('lookLeft').disabled = V.x < 4; $('lookRight').disabled = V.x > far - 4;
  }
  new ResizeObserver(fit).observe($('cell'));
  $('lookLeft').addEventListener('click', () => slide(V.x - V.w * .6, true)); $('lookRight').addEventListener('click', () => slide(V.x + V.w * .6, true));

  let drag = null;
  view.addEventListener('pointerdown', e => { if (e.target.closest('.look') || !e.isPrimary) return; drag = { x: e.clientX, y: e.clientY, from: V.x, far: 0, id: e.pointerId }; try { view.setPointerCapture(e.pointerId); } catch (_) {} });
  view.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x; drag.far = Math.max(drag.far, Math.hypot(d, e.clientY - drag.y)); if (drag.far > 12) slide(drag.from - d); });
  view.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
    if (d.far > 12 && V.full - V.w > 8) return;
    const b = view.getBoundingClientRect(); tapped((d.x - b.left + V.x) / V.full * 100, (d.y - b.top) / V.full * 100);
  });
  view.addEventListener('pointercancel', () => { drag = null; });

  /* What lies under a finger: first a picture that was really touched, then the nearest one a small finger could have meant */
  function tapped(x, y) {
    if (G.stage === 'over') return;
    const px = 100 / V.full, all = Object.values(G.items).filter(i => !i.gone).sort((a, b) => b.y - a.y);
    const hit = all.find(i => i.shape.solid((x - i.x) / i.w + .5, (y - i.y + i.h) / i.h));
    let near = null;
    if (!hit) all.forEach(i => {
      const dx = Math.max(0, Math.abs(x - i.x) - i.w / 2), dy = Math.max(0, i.y - i.h - y, y - i.y), pad = Math.max(8, 26 - Math.min(i.w, i.h) / px / 2) * px;
      if (dx > pad || dy > pad) return;
      const far = Math.hypot(x - i.x, y - i.y + i.h / 2) - (wanted(i) ? 100 : 0); if (!near || far < near.far) near = { i, far };
    });
    const i = hit || near && near.i;
    if (i) touch(i); else ripple(x, y);
  }
  function ripple(x, y) { const r = el('i', 'ripple', world); r.style.left = x + '%'; r.style.top = y / .75 + '%'; setTimeout(() => r.remove(), 500); Snd.play('pop', .7); }
  const clueFor = i => i.finley ? null : G.hunt.clues.find(c => c.got.length < c.need && H.fits(c, T.THINGS[i.id]));
  const wanted = i => i.finley || !!clueFor(i);

  /* ---------- a hunt ---------- */
  /* The child's pet sits beside the avatar on every screen. No pet chosen: the avatar chases a butterfly, which then flies off. */
  const petId = CrabcakeAvatar.load().petId, hasPet = petId && petId !== 'none', pet = image(hasPet ? CrabcakeAvatar.petImage(petId) : T.THINGS.butterfly.src); pet.className = 'pet' + (hasPet ? '' : ' is-butterfly'); pet.hidden = !hasPet;
  function stand(spot) { Buddy.at(spot); $(spot.slice(1)).append(pet); }
  const petHop = () => { if (!calm && hasPet) pet.animate([0, 1, 0, 1, 0].map(u => ({ transform: `translateY(${-u * 38}%)` })), { duration: 800, easing: 'ease-in-out' }); };

  /* Before the things are laid out, the pet runs across the front of the scene with the avatar after it, and both jump up to their own spot. A tap ends it. */
  let dashing = null;
  async function dash() {
    const kid = $('kid').querySelector('.ck-buddy'), v = view.getBoundingClientRect(), k = kid && kid.getBoundingClientRect(); if (calm || !k || !k.height) return;
    const talk = document.querySelector('.talk'), TIME = 3000, floor = v.bottom - v.height * .04, way = k.left + k.width / 2 > v.left + v.width / 2 ? 1 : -1; talk.classList.add('is-dashing');
    const run = (node, tall, late, hops) => {
      const r = node.getBoundingClientRect(), big = tall / r.height, w = r.width * big, y = floor - r.bottom, from = (way > 0 ? -w : innerWidth + w) - r.left - r.width / 2;
      const to = Math.max(v.left + w / 2, Math.min(v.right - w / 2, r.left + r.width / 2)) - r.left - r.width / 2, steps = [], N = hops * 2; // up and down, all the way along the floor
      for (let i = 0; i <= N; i++) { const u = i / N, up = i % 2; steps.push({ transform: `translate(${from + (to - from) * u}px,${y - up * tall * .24}px) rotate(${up ? way * 5 : 0}deg) scale(${big})`, offset: late + u * (.8 - late * .6), easing: up ? 'ease-in' : 'ease-out' }); }
      const last = steps[N].offset; steps.unshift({ ...steps[0], opacity: 1, offset: 0 });
      steps.push({ transform: `translate(${to * .5}px,${Math.min(y * .5, 0) - tall * .35}px) rotate(${-way * 8}deg) scale(${(big + 1) / 2})`, opacity: 1, offset: (last + 1) / 2, easing: 'ease-in' }, { transform: 'none', opacity: node === pet && !hasPet ? 0 : 1, offset: 1 });
      return node.animate(steps, { duration: TIME, fill: 'backwards' });
    };
    const tall = Math.min(v.height * .42, 300); node0(pet); pet.hidden = false; Buddy.play('walk', TIME / 1000 + .1); Snd.play('pop', 1.3);
    dashing = [run(pet, tall * (hasPet ? .5 : .3), 0, 6), run(kid, tall, .13, 5)];
    await Promise.all(dashing.map(a => a.finished.catch(() => {}))); dashing = null; pet.hidden = !hasPet; talk.classList.remove('is-dashing'); petHop();
  }
  const node0 = n => n.getAnimations().forEach(a => a.cancel());
  const endDash = () => { if (dashing) dashing.forEach(a => a.finish()); };
  document.addEventListener('pointerdown', endDash, true);

  function halt() { G.trip++; endDash(); G.reading = false; clearTimeout(G.nudge); light(null); Crab.hush(); listMark(null); }
  async function start(scene) {
    halt(); const trip = G.trip, ok = () => trip === G.trip, band = P.state.band;
    G.scene = scene; G.hunt = H.make(scene, band); G.hints = 0; G.won = []; G.stage = 'list'; G.items = {}; G.chosen = null;
    $('home').hidden = $('end').hidden = $('book').hidden = true; $('play').hidden = false; $('play').className = 'screen is-' + band;
    world.innerHTML = ''; world.style.backgroundImage = `url(${T.SCENES[scene].bg})`; host.src = Crab.art('still'); $('say').textContent = ''; stand('#kid'); drawList(); fit(); slide((V.full - V.w) / 2);
    const s = {}; await Promise.all([...G.hunt.things.map(async id => { s[id] = await shape(T.THINGS[id].src); }), shape(FINLEY).then(f => { G.finShape = f; })]); if (!ok()) return;
    fit(); slide((V.full - V.w) / 2); G.reading = true; const greet = say(W.LINES[scene]); await dash(); if (!ok()) return;
    const spots = H.place(scene, G.hunt.things, id => s[id].aspect);
    G.hunt.things.forEach((id, n) => put({ id, ...spots[id], shape: s[id] }, n));
    nudgeLater();
    await greet; if (!ok()) return;
    for (const c of G.hunt.clues) { if (!ok() || !G.reading) return; if (c.got.length >= c.need) continue; listMark(c); await say(W.clue(c)); await wait(120); }
    if (ok() && G.reading) { G.reading = false; listMark(null); }
  }
  function put(i, n) {
    const t = i.finley ? { src: FINLEY, word: 'Finley' } : T.THINGS[i.id], b = i.el = el('button', 'thing is-on-' + i.on + (i.finley ? ' is-finley' : ''), world);
    b.type = 'button'; b.setAttribute('aria-label', t.word); b.style.cssText = `left:${i.x - i.w / 2}%;top:${(i.y - i.h) / .75}%;width:${i.w}%;height:${i.h / .75}%;z-index:${Math.round(i.y * 10)}`;
    image(t.src, b); b.addEventListener('click', e => { if (e.detail === 0) touch(i); }); // the keyboard; fingers go through tapped()
    if (!calm) b.firstChild.animate([{ transform: 'translateY(-14%) scale(.4)', opacity: 0 }, { transform: 'scale(1.06,.94)', opacity: 1, offset: .75 }, { transform: 'none' }], { duration: 380, delay: 60 + n * 25, fill: 'backwards', easing: 'ease-out' });
    G.items[i.id] = i; return i;
  }

  /* ---------- the list ---------- */
  const splat = colour => { // drawn, not a CSS colour: some phones recolour CSS in dark mode
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
    const [a, b] = { red: ['#e5322d', '#b51f22'], orange: ['#ff8a1c', '#d9640a'], yellow: ['#ffd21f', '#e0a800'], green: ['#43b649', '#2b8a34'], blue: ['#1f8fe8', '#1468b8'], purple: ['#8a4fd0', '#6431a6'], pink: ['#ff7fb0', '#e0568c'] }[colour];
    x.fillStyle = b; blob(3); x.fillStyle = a; blob(0); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(34, 30, 10, 6, -.6, 0, 7); x.fill();
    function blob(dy) { x.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * 6.283, r = 36 + 6 * Math.sin(t * 5) + 3 * Math.sin(t * 3 + 1); x.lineTo(48 + r * Math.cos(t), 46 + dy + r * Math.sin(t)); } x.fill(); }
    return c;
  };
  const GROUP = { animal: ['🐾', 'animals'], eat: ['🍴', 'to eat'], wear: ['👕', 'to wear'], music: ['🎵', 'make music'] };
  function drawList() {
    const box = $('list'); box.innerHTML = ''; box.dataset.n = G.hunt.clues.length;
    G.hunt.clues.forEach(c => {
      const b = c.el = el('button', 'clue is-' + c.type, box), t = c.id && T.THINGS[c.id]; b.type = 'button';
      const pic = el('span', 'pic', b), words = el('span', 'words', b);
      if (c.type === 'picture') { image(t.src, pic); words.textContent = t.word; }
      else if (c.type === 'word') { pic.remove(); words.textContent = t.word; }
      else if (c.type === 'riddle') { pic.textContent = '?'; words.textContent = 'riddle'; }
      else if (c.type === 'colour') { pic.append(splat(c.colour)); words.textContent = `${c.need} ${c.colour} things`; }
      else if (c.type === 'group') { pic.textContent = GROUP[c.group][0]; words.textContent = `${c.need} ${GROUP[c.group][1]}`; }
      else if (c.type === 'letter') { pic.textContent = c.letter.toUpperCase() + c.letter; words.textContent = `starts with ${c.letter.toUpperCase()}`; }
      else { pic.textContent = '👂'; words.textContent = `rhymes with ${T.RHYMES[c.rhyme]}`; }
      b.setAttribute('aria-label', W.clue(c)); const row = el('span', 'got', b);
      for (let i = 0; i < c.need; i++) el('i', '', row);
      b.addEventListener('click', () => { if (G.stage !== 'list') return; Snd.play('pop'); G.reading = false; if (c.got.length >= c.need) { say(W.thats(T.THINGS[c.got[0]])); return; } G.chosen = c; listMark(c); say(W.clue(c)); });
    });
  }
  function listMark(c) { document.querySelectorAll('.clue.is-now').forEach(e => e.classList.remove('is-now')); if (c && c.el) { c.el.classList.add('is-now'); if (c.el.scrollIntoView && $('list').scrollWidth > $('list').clientWidth + 4) c.el.scrollIntoView({ inline: 'center', block: 'nearest' }); } }

  /* ---------- touching a thing ---------- */
  function touch(i) {
    G.reading = false; nudgeLater();
    if (i.finley) return foundFinley(i);
    if (G.stage !== 'list') { wobble(i); say(W.thats(T.THINGS[i.id]), Crab.line('keep', W.LINES.keep)); return; }
    const c = clueFor(i), t = T.THINGS[i.id];
    if (!c) { Snd.play('pop', .8); wobble(i); label(i, t.word); Buddy.play('think', 1.2); say(W.thats(t), Math.random() < .4 && Crab.line('keep', W.LINES.keep)); return; }
    c.got.push(i.id); i.gone = true; light(null); P.found(i.id); Snd.play('right'); petHop(); label(i, t.word); Buddy.play('cheer', 1.4);
    if (G.chosen === c || c.got.length >= c.need) { G.chosen = null; listMark(null); }
    fly(i, c);
    const left = c.need - c.got.length, over = G.hunt.clues.every(k => k.got.length >= k.need);
    const words = [Math.random() < .45 && Crab.line('good', W.GOOD), W.thats(t), left && W.LINES['more_' + left]];
    if (over) { G.stage = 'finley'; const trip = G.trip; clearTimeout(G.nudge); say(...words).then(() => trip === G.trip && hideFinley()); } else say(...words);
  }
  function wobble(i) { if (!calm) i.el.firstChild.animate([{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '7deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], { duration: 420 }); }
  function label(i, word) {
    const l = el('span', 'name', world); l.textContent = word; l.style.left = Math.max(9, Math.min(91, i.x)) + '%'; l.style.top = Math.max(6, (i.y - i.h) / .75) + '%';
    setTimeout(() => l.remove(), 1500);
  }
  /* It hops out of the scene and onto the list */
  function fly(i, c) {
    const a = i.el.getBoundingClientRect(), slot = c.el.querySelectorAll('.got i')[c.got.length - 1], b = (c.need > 1 ? slot : c.el).getBoundingClientRect(), p = image(T.THINGS[i.id].src, document.body);
    i.el.classList.add('is-gone'); i.el.tabIndex = -1; p.className = 'flying'; p.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
    const land = () => { p.remove(); image(T.THINGS[i.id].src, slot); slot.classList.add('is-on'); if (c.got.length >= c.need) { c.el.classList.add('is-done'); if (c.need === 1 && c.type !== 'picture') { const pic = c.el.querySelector('.pic') || el('span', 'pic'); c.el.prepend(pic); pic.replaceChildren(); image(T.THINGS[i.id].src, pic); if (c.type === 'riddle') c.el.querySelector('.words').textContent = T.THINGS[i.id].word; } } };
    if (calm) return land();
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, k = Math.min(1, 40 / Math.max(a.width, a.height));
    p.animate([{ transform: 'none' }, { transform: `translate(${dx * .2}px,${dy * .2 - 50}px) scale(1.35)`, offset: .4 }, { transform: `translate(${dx}px,${dy}px) scale(${k})` }], { duration: 750, easing: 'ease-in-out' }).finished.catch(() => {}).then(land);
  }

  /* ---------- hints ---------- */
  function light(i) {
    const old = world.querySelector('.light'); if (old) old.remove(); clearTimeout(G.lightOff); if (!i) return;
    const r = Math.max(i.w, i.h) * 1.25 + 4, off = i.finley ? 0 : r * .3, x = i.x + (Math.random() - .5) * off, y = i.y - i.h / 2 + (Math.random() - .5) * off, l = el('div', 'light', world);
    const at = `circle at ${x}% ${y / .75}%`, w = V.full / 100; l.style.background = `radial-gradient(${at},rgba(30,30,70,0) ${r * w * .85}px,rgba(30,30,70,.62) ${r * w}px)`;
    slide(x * w - V.w / 2, true); G.lightOff = setTimeout(() => light(null), 4200);
  }
  $('hint').addEventListener('click', () => {
    if (G.stage === 'over' || !G.hunt) return; Snd.play('pop'); $('hint').classList.remove('is-calling'); nudgeLater();
    if (G.stage === 'finley') { const f = G.items.finley; if (f && !f.gone) { light(f); say(W.LINES.hint); } return; }
    G.reading = false; const open = G.hunt.clues.filter(c => c.got.length < c.need), c = open.includes(G.chosen) ? G.chosen : open[0], i = c && Object.values(G.items).find(i => !i.gone && !i.finley && H.fits(c, T.THINGS[i.id])); if (!i) return;
    G.hints++; G.chosen = c; listMark(c); light(i); say(W.clue(c), W.LINES.hint);
  });
  function nudgeLater() { clearTimeout(G.nudge); const trip = G.trip; G.nudge = setTimeout(() => { if (trip !== G.trip || G.reading || G.stage === 'over') return; $('hint').classList.add('is-calling'); say(W.LINES.nudge); }, 32000); }

  /* ---------- Finley hides last, and then tells something he knows ---------- */
  function hideFinley() {
    const trip = G.trip, free = T.SCENES[G.scene].spots.filter(p => p.how === 'g' && p.size >= 7.5 && !Object.values(G.items).some(i => !i.gone && Math.abs(i.x - p.x) < 6 && Math.abs(i.y - p.y) < 6)), w = 7, h = w / G.finShape.aspect;
    // partly behind something that is still there, but never so well hidden that a child can't see and touch him
    const here = Object.values(G.items).filter(i => !i.gone), covers = here.filter(i => i.on === 'g' && i.h > 7);
    const seen = (x, y) => { let all = 0, free = 0; for (let a = .05; a < 1; a += .1) for (let b = .05; b < 1; b += .1) if (G.finShape.solid(a, b)) { all++; const px = x + (a - .5) * w, py = y - h + b * h; if (!here.some(i => i.y > y && i.shape.solid((px - i.x) / i.w + .5, (py - i.y + i.h) / i.h))) free++; } return free / all; };
    let spot = null;
    for (let n = 0; n < 60; n++) {
      const c = n < 40 && covers.length ? pick(covers) : null, row = pick(free), y = c ? c.y - .6 : row.y, x = c ? c.x + (Math.random() < .5 ? -1 : 1) * (c.w / 2 + w * .12) : row.x;
      if (x < w / 2 + 1 || x > 99 - w / 2) continue; const open = seen(x, y); if (!spot || open > spot.open) spot = { x, y, open }; if (open > .55 && (open < .95 || !c)) break;
    }
    put({ id: 'finley', finley: true, x: spot.x, y: spot.y, w, h, on: 'g', shape: G.finShape }, 0);
    Buddy.play('cheer', 2); nudgeLater(); return say(W.LINES.all, W.LINES.where).then(() => trip === G.trip);
  }
  async function foundFinley(i) {
    if (G.stage === 'over') return; G.stage = 'over'; const trip = G.trip, ok = () => trip === G.trip; i.gone = true; clearTimeout(G.nudge); light(null); $('hint').classList.remove('is-calling');
    Snd.play('win'); label(i, 'Finley'); confetti(i.el); Buddy.play('dance', 3); if (!calm) i.el.firstChild.animate([{ transform: 'none' }, { transform: 'translateY(-40%) scale(1.5) rotate(8deg)' }, { transform: 'scale(1.4)' }], { duration: 700, fill: 'forwards' }); i.el.style.zIndex = 900;
    await say(W.LINES.there); if (!ok()) return; i.el.classList.add('is-gone');
    const seen = G.lastFact || {}, all = W.FACTS[G.scene], n = seen[G.scene] === undefined ? Math.floor(Math.random() * all.length) : (seen[G.scene] + 1) % all.length; G.lastFact = { ...seen, [G.scene]: n };
    await say({ fact: all[n] }); if (!ok()) return; if (!P.state.sound) await wait(2600); if (ok()) finish();
  }
  function confetti(node) {
    if (calm) return; const b = node.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    ['#ff7f73', '#ffe27a', '#9ad8f7', '#cdb4f5', '#9fe3c4', '#ffbe8f', '#ffa8bd', '#ffe27a', '#9ad8f7', '#ff7f73'].forEach((c, i) => {
      const a = i / 10 * 6.28, d = 90 + Math.random() * 60, p = el('i', 'bit', document.body); p.style.background = c;
      p.animate([{ transform: `translate(${x}px,${y}px) scale(.3)` }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px)`, opacity: 1, offset: .6 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d + 90}px)`, opacity: 0 }], { duration: 1100, easing: 'ease-out' }).finished.catch(() => {}).then(() => p.remove());
    });
  }

  function finish() {
    const won = P.finished(G.scene, P.state.band, G.hints), got = G.hunt.clues.flatMap(c => c.got); halt(); const trip = G.trip;
    $('play').hidden = true; $('end').hidden = false; endHost.src = Crab.art('still'); const end = Crab.line('end', W.LINES.end); $('endTitle').textContent = end;
    const row = $('haul'); row.innerHTML = ''; row.setAttribute('aria-label', 'You found: ' + got.map(id => T.THINGS[id].word).join(', '));
    got.forEach((id, i) => { const p = image(T.THINGS[id].src, row); if (!calm) p.animate([{ scale: 0 }, { scale: 1.25, offset: .7 }, { scale: 1 }], { duration: 380, delay: 150 + i * 90, fill: 'backwards' }); });
    $('won').innerHTML = ''; won.forEach(b => { const s = el('span', '', $('won')); el('i', 'cc-coin', s).textContent = b.em; s.append(b.name); });
    stand('#endKid'); Buddy.play('dance', 5); Snd.play('win'); $('endNext').focus({ preventScroll: true });
    setTimeout(() => { if (trip === G.trip) Crab.say([end, won.length && W.LINES.badge]); }, 600);
  }
  const nextPlace = () => { const s = P.SCENES, i = s.indexOf(G.scene), round = s.slice(i + 1).concat(s.slice(0, i + 1)); return round.find(k => !P.state.done[k + '.' + P.state.band]) || round[0]; };

  /* ---------- start screen ---------- */
  function home() {
    halt(); G.hunt = null; $('play').hidden = $('end').hidden = $('book').hidden = true; $('home').hidden = false; stand('#homeKid');
    document.querySelectorAll('[data-band]').forEach(b => b.setAttribute('aria-pressed', b.dataset.band === P.state.band));
    $('known').textContent = P.known() || '';
    const box = $('places'); box.innerHTML = '';
    P.SCENES.forEach(id => {
      const s = T.SCENES[id], done = P.state.done[id + '.' + P.state.band], b = el('button', 'place' + (done ? ' is-done' : ''), box); b.type = 'button';
      image(`/assets/captains-lookout/card-${id}.webp?v=2`, b); el('b', '', b).textContent = s.name;
      if (done) { const k = el('i', 'tick', b); k.innerHTML = '<svg class="ico"><use href="#i-check"/></svg>'; }
      b.setAttribute('aria-label', s.name + (done ? ', finished' : '')); b.addEventListener('click', () => { Snd.unlock(); Snd.play('pop'); start(id); });
    });
  }
  document.querySelectorAll('[data-band]').forEach(b => b.addEventListener('click', () => { P.state.band = b.dataset.band; P.save(); Snd.unlock(); Snd.play('pop'); home(); if (P.state.sound) Crab.say(W.LINES[b.dataset.band === 'band_1' ? 'young' : 'old']); }));

  /* ---------- the word book ---------- */
  function openBook() {
    halt(); $('home').hidden = true; $('book').hidden = false; const box = $('pages'); box.innerHTML = '';
    const byLetter = {}; P.HIDDEN.map(id => T.THINGS[id]).sort((a, b) => a.word.localeCompare(b.word, 'en', { sensitivity: 'base' })).forEach(t => (byLetter[t.letter] = byLetter[t.letter] || []).push(t));
    Object.keys(byLetter).sort().forEach(l => {
      const part = el('section', '', box); el('h3', '', part).textContent = l.toUpperCase() + l; const grid = el('div', 'grid', part);
      byLetter[l].forEach(t => {
        const known = P.state.words[t.id], b = el('button', 'word' + (known ? '' : ' is-new'), grid); b.type = 'button'; b.disabled = !known; const i = image(t.src, b); i.loading = 'lazy'; el('span', '', b).textContent = known ? t.word : '?';
        if (!known) b.setAttribute('aria-label', 'Not found yet'); b.addEventListener('click', () => { Snd.play('pop'); if (P.state.sound) Crab.say(W.thats(t)); });
      });
    });
    box.scrollTop = 0; if (P.state.sound) Crab.say(P.known() ? W.LINES.book : W.LINES.empty);
  }

  /* ---------- buttons ---------- */
  function toggles() {
    const on = P.state.sound; Snd.muted = !on; Snd.music(on);
    document.querySelectorAll('[data-toggle]').forEach(b => { b.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute'); b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); });
  }
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => { P.state.sound = !P.state.sound; P.save(); Snd.unlock(); toggles(); if (!P.state.sound) Crab.hush(); }));
  ['pointerup', 'keydown'].forEach(t => document.addEventListener(t, () => Snd.unlock(), true));
  $('leave').addEventListener('click', home); $('endHome').addEventListener('click', home); $('closeBook').addEventListener('click', home); $('openBook').addEventListener('click', openBook);
  $('endNext').addEventListener('click', () => start(nextPlace())); $('endAgain').addEventListener('click', () => start(G.scene));
  $('say').addEventListener('click', () => { const t = $('say').textContent; if (P.state.sound && t) Crab.say(W.FACTS[G.scene].includes(t) ? { fact: t } : t); });
  Buddy.setup({ at: '#homeKid', gear: { held: 'magnifier' } });
  toggles(); home(); Buddy.card('#ages');
  let met = false; document.addEventListener('pointerup', () => { if (!met && !$('home').hidden) { met = true; setTimeout(() => { if (!$('home').hidden && $('book').hidden) Crab.hello(); }, 60); } else met = true; }, true);
  window.Lookout = { G, V, P, start, home, finish, hideFinley, wanted };
})();
