/* Shape Train: four stations, five puzzles each. No timer, no lives, nothing to read. */
(() => {
  const L = ShapeTrainLevels, A = ShapeTrainAudio, P = ShapeTrainProgress, $ = id => document.getElementById(id);
  const ROUNDS = 5, ART = '/assets/shape-train/';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NAMES = { pattern: 'Pattern Train', sort: 'Cargo Sort', build: 'Shape Builder', mirror: 'Mirror Match' };
  const TEXT = {
    next: 'What comes next?', missing: 'What is missing?', newshapes: 'Make the same pattern with new shapes!', howmany: 'How many blocks come next?',
    wagon: 'Put each one on the matching wagon.', colour: 'Look at the colour!', shape: 'Look at the shape!', size: 'Look at the size!', sides: 'How many sides does it have?', like: 'What shape is it like?',
    build: 'Drag the pieces to build the picture.', fill: 'Fill the whole shape!', mirror: 'Make both sides match!'
  };
  const PRAISE = { gotit: 'You got it!', great: 'Great job!', wonderful: 'Wonderful!', matches: 'Yes! It matches!' };
  const PICTURE = { icecream: 'An ice cream cone!' };

  const el = (tag, cls, parent, css) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (css) Object.assign(e.style, css);
    if (parent) parent.append(e);
    return e;
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const move = (node, frames, opts) => node.animate(frames, { fill: 'both', easing: 'cubic-bezier(.3,.9,.4,1)', ...opts, duration: calm ? 1 : opts.duration }).finished.catch(() => {});
  const pop = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); setTimeout(() => node.classList.remove(cls), 500); };
  const nameOf = it => it.points ? it.color + ' piece' : it.img ? it.img : it.count ? it.count + ' blocks' : [it.color, it.shape === 'rtriangle' ? 'triangle' : it.shape].join(' ');

  /* ---------- drawing ---------- */
  // Fit an item in a square of the given size
  function draw(it, size, dent) {
    if (it.img) {
      const i = el('img', '', null, { width: size + 'px', height: size + 'px', objectFit: 'contain', objectPosition: '50% 100%', display: 'block', pointerEvents: 'none' });
      i.src = ART + it.img + '.webp?v=1'; i.alt = ''; i.draggable = false;
      return i;
    }
    size *= it.size || 1;
    const r = it.w ? it.w / it.h : ClayShapes.ratio(it.shape), w = r > 1 ? size : size * r;
    return ClayShapes.piece({ shape: it.shape, points: it.points, w, h: w / r, color: it.color, rot: it.rot, flip: it.flip, dent });
  }
  function tower(it, block) {
    const t = el('div', 'load');
    for (let i = 0; i < it.count; i++) el('div', '', t, { height: block * .94 + 'px' }).append(ClayShapes.piece({ shape: 'square', w: block, color: it.color }));
    return t;
  }

  function count(it, block, digit) { // a tower with its number beside it
    const d = el('div', 'count'); d.append(tower(it, block));
    el('b', '', d, { fontSize: digit + 'px' }).textContent = it.count;
    return d;
  }

  /* ---------- the crab ---------- */
  // Sprite sheets. w, h: one frame; floor: empty pixels under the feet, so both moods stand in the same place
  const SHEETS = {
    idle: { src: 'crab-idle.webp?v=1', cols: 4, n: 16, fps: 7.5, w: 296, h: 229, floor: 8 },
    cheer: { src: 'crab-cheer.webp?v=1', cols: 5, n: 25, fps: 12, w: 317, h: 380, floor: 58 }
  }, BASE = SHEETS.idle;
  const crabs = [];
  function crab(node) {
    const art = {}; // one layer for each mood, so changing mood never flashes
    for (const m in SHEETS) {
      const s = SHEETS[m];
      art[m] = el('i', '', node, {
        width: s.w / BASE.w * 100 + '%', height: s.h / BASE.h * 100 + '%', left: (1 - s.w / BASE.w) * 50 + '%', bottom: (BASE.floor - s.floor) / BASE.h * 100 + '%',
        backgroundImage: `url(${ART}${s.src})`, backgroundSize: `${s.cols * 100}% ${s.n / s.cols * 100}%`
      });
    }
    const c = { node, art, t: 0, mood: '', set(m) {
      if (c.mood === m) return; c.mood = m; c.t = 0; show(c);
      for (const k in art) art[k].style.visibility = k === m ? '' : 'hidden';
    } };
    crabs.push(c); c.set('idle');
    return c;
  }
  function show(c) {
    const s = SHEETS[c.mood], f = Math.floor(c.t) % s.n, rows = s.n / s.cols;
    c.art[c.mood].style.backgroundPosition = `${f % s.cols / (s.cols - 1) * 100}% ${(f / s.cols | 0) / (rows - 1) * 100}%`;
  }
  let last = 0;
  if (!calm) requestAnimationFrame(function tick(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    crabs.forEach(c => { if (c.node.offsetParent) { c.t += dt * SHEETS[c.mood].fps; show(c); } });
    requestAnimationFrame(tick);
  });

  /* ---------- the train ---------- */
  // A child who has made an avatar rides in the cab, and cheers beside the crab at the end.
  let kidHead;
  const hasKid = (() => { try { return !!localStorage.getItem('crabcake_avatar_v1') && typeof CrabcakeAvatar !== 'undefined' && !!CrabcakeAvatar.still; } catch (e) { return false; } })();
  function driver(engineNode) {
    if (!hasKid) return;
    kidHead = kidHead || CrabcakeAvatar.still({ view: 'face', height: 160 }).catch(() => null);
    kidHead.then(head => {
      if (!head) return;
      const copy = document.createElement('canvas'); copy.width = head.width; copy.height = head.height;
      copy.getContext('2d').drawImage(head, 0, 0);
      const d = el('div', 'driver'); d.append(copy); engineNode.prepend(d);
    });
  }
  const ENGINE = 560 / 347;
  function engine(parent, width) {
    const e = el('div', 'engine', parent, { width: width + 'px', height: width / ENGINE + 'px' });
    const i = el('img', '', e); i.src = ART + 'engine.webp?v=1'; i.alt = ''; driver(e);
    return e;
  }
  function wagon(parent, width, tag = 'div') {
    const w = el(tag, 'wagon', parent, { width: width + 'px' }), i = el('img', '', w);
    i.src = ART + 'wagon.webp?v=1'; i.alt = ''; i.style.height = width * .193 + 'px';
    return w;
  }
  let trackArt;
  function track(parent) {
    if (!trackArt) {
      const c = document.createElement('canvas'), k = 2; c.width = 52 * k; c.height = 22 * k;
      const g = c.getContext('2d'); g.scale(k, k);
      const sleeper = ClayShapes.piece({ shape: 'rectangle', w: 24, h: 10, color: 'brown' });
      g.drawImage(sleeper, 14 - 5, 10 - 5, parseFloat(sleeper.style.width), parseFloat(sleeper.style.height));
      const rail = g.createLinearGradient(0, 5, 0, 13); rail.addColorStop(0, '#efe6ff'); rail.addColorStop(.45, '#bba6de'); rail.addColorStop(1, '#8a72b5');
      g.fillStyle = rail; g.fillRect(0, 5, 52, 7);
      trackArt = c.toDataURL();
    }
    const t = el('div', 'track', parent); t.style.backgroundImage = `url(${trackArt})`; t.style.backgroundSize = '52px 22px';
    return t;
  }
  function puffs(eng) {
    if (calm || !eng) return;
    for (let i = 0; i < 5; i++) setTimeout(() => {
      if (!eng.isConnected) return;
      const s = 20 + Math.random() * 16, p = el('div', 'puff', eng, { left: '17%', top: '0' });
      p.append(ClayShapes.piece({ shape: 'splat', w: Math.round(s), color: 'white' }));
      move(p, [{ transform: 'scale(.4)', opacity: 1 }, { transform: `translate(${30 + Math.random() * 40}px,-${70 + Math.random() * 40}px) scale(1.7)`, opacity: 0 }], { duration: 1100, easing: 'ease-out' }).then(() => p.remove());
    }, i * 260);
  }
  const arrive = async train => {
    A.sfx('chug', .7); puffs(train.querySelector('.engine'));
    await move(train, [{ translate: '110vw 0' }, { translate: '0 0' }], { duration: 1100 });
  };
  const depart = async train => {
    A.sfx('whistle', .8); A.sfx('chug', .8); puffs(train.querySelector('.engine'));
    await move(train, [{ translate: '0 0' }, { translate: '-6px 0', offset: .12 }, { translate: '-130vw 0' }], { duration: 1300, easing: 'cubic-bezier(.6,0,.9,.6)' });
  };
  function confetti(node) {
    if (calm) return;
    const b = node.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    ['red', 'yellow', 'blue', 'green', 'purple', 'orange', 'pink', 'mint'].forEach((c, i) => {
      const a = i / 8 * 6.28 + Math.random() * .5, d = 60 + Math.random() * 70, p = el('div', 'bit', document.body);
      p.append(ClayShapes.piece({ shape: ['circle', 'square', 'triangle', 'star'][i % 4], w: 18, color: c }));
      move(p, [{ transform: `translate(${x - 9}px,${y - 9}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) rotate(${200 - i * 50}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${x + Math.cos(a) * d * 1.2}px,${y + Math.sin(a) * d + 90}px) rotate(${360 - i * 90}deg)`, opacity: 0 }], { duration: 950, easing: 'ease-out' }).then(() => p.remove());
    });
  }

  /* ---------- pick up, drag, tap ----------
     onTap: a press without moving, or Enter. onDrop(x, y): false sends the piece back. */
  function grab(node, { onTap, onDrop, onLift }) {
    let id = null, x0, y0, moved, lastUp = 0;
    const inner = node.querySelector('.in');
    node.addEventListener('pointerdown', e => {
      if (id !== null || !G.open || node.disabled || e.button) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; moved = false;
      try { node.setPointerCapture(id); } catch (err) {}
    });
    node.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!moved && Math.hypot(dx, dy) > 8) { moved = true; node.classList.add('drag'); inner.style.scale = 1; A.sfx('pop', .7); onLift && onLift(); }
      if (moved) node.style.transform = `translate(${dx}px,${dy}px)`;
    });
    const end = e => {
      if (e.pointerId !== id) return;
      id = null; lastUp = performance.now();
      if (!moved) { if (e.type === 'pointerup') onTap(); return; }
      const b = node.getBoundingClientRect(), stays = e.type === 'pointerup' && G.open && onDrop(b.left + b.width / 2, b.top + b.height / 2);
      node.classList.remove('drag');
      if (!stays) {
        const from = node.style.transform; node.style.transform = ''; inner.style.scale = node.dataset.scale || 1;
        node.animate([{ transform: from }, { transform: 'none' }], { duration: calm ? 1 : 260, easing: 'ease-out' });
      }
    };
    node.addEventListener('pointerup', end); node.addEventListener('pointercancel', end);
    node.addEventListener('click', () => { if (performance.now() - lastUp > 400 && G.open && !node.disabled) onTap(); }); // keyboard and switch access
  }
  function piece(parent, cls, label, content, box, scale = 1) {
    const b = el('button', 'piece ' + cls, parent, { width: box + 'px', height: box + 'px' }); b.type = 'button';
    b.setAttribute('aria-label', label); b.dataset.scale = scale;
    const inner = el('div', 'in', b, { scale }); inner.append(content);
    return b;
  }
  const centre = n => { const b = n.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const near = (n, x, y, slack) => { const b = n.getBoundingClientRect(); return x > b.left - slack && x < b.right + slack && y > b.top - slack && y < b.bottom + slack; };
  async function fly(node, target) {
    const [x1, y1] = centre(node), [x2, y2] = centre(target), t = node.style.transform || 'none';
    const m = t.match(/translate\((.+)px,\s*(.+)px\)/), ox = m ? +m[1] : 0, oy = m ? +m[2] : 0;
    node.style.zIndex = 50;
    await move(node, [{ transform: `translate(${ox}px,${oy}px)` }, { transform: `translate(${ox + x2 - x1}px,${oy + y2 - y1}px) scale(.8)` }], { duration: m ? 130 : 300 });
  }

  /* ---------- one trip: five puzzles at a station ---------- */
  const G = { open: false, trip: 0, id: '', level: 1, round: 0, misses: 0, here: 0, puzzle: null, view: null };
  const stage = $('stage'), tray = $('tray'), host = crab($('crab')), endHost = crab($('endCrab'));
  const alive = trip => G.trip === trip;

  function tell(text) { $('say').textContent = text; }
  async function instruct() {
    const p = G.puzzle; tell(TEXT[p.prompt]);
    if (G.id === 'sort' && G.round === 0) { tell(TEXT.wagon); if (!await A.say('wagon')) return; tell(TEXT[p.prompt]); }
    await A.say(p.prompt);
  }
  function miss(node) {
    G.misses++; G.here++;
    A.sfx('wrong', .8); if (node) pop(node, 'cc-shake');
    if (G.here >= 2) { G.view.hint(); tell('Look closely at the glowing one.'); A.say('glowing'); }
    else if (G.misses % 2) { tell('Hmm, try another one.'); A.say('tryanother'); }
    else { tell('Not quite. Look again!'); A.say('notquite'); }
  }
  const lightUp = nodes => { stage.querySelectorAll('.glow').forEach(n => n.classList.remove('glow')); tray.querySelectorAll('.glow').forEach(n => n.classList.remove('glow')); nodes.forEach(n => n && n.classList.add('glow')); };

  async function start(id) {
    const trip = ++G.trip;
    Object.assign(G, { id, level: P.level(P.band, id), round: 0, misses: 0, open: false });
    $('home').hidden = true; $('end').hidden = true; $('play').hidden = false;
    $('play').classList.toggle('side', id === 'build' || id === 'mirror');
    $('pips').innerHTML = '<i></i>'.repeat(ROUNDS);
    A.stop();
    for (; G.round < ROUNDS; G.round++) {
      [...$('pips').children].forEach((d, i) => d.className = i < G.round ? 'on' : i === G.round ? 'now' : '');
      $('pips').setAttribute('aria-label', `Puzzle ${G.round + 1} of ${ROUNDS}`);
      G.puzzle = L.make[id](G.level, G.round); G.here = 0;
      host.set('idle');
      let finished; const solved = new Promise(r => finished = r);
      G.view = VIEWS[id](G.puzzle, finished);
      G.view.layout(); instruct();
      await G.view.enter(); if (!alive(trip)) return;
      G.open = true;
      await solved; if (!alive(trip)) return;
      G.open = false; host.set('cheer');
      await G.view.leave(trip); if (!alive(trip)) return;
    }
    finish(trip);
  }
  async function praise() { const k = L.pick(Object.keys(PRAISE)); tell(PRAISE[k]); await A.say(k); }

  const VIEWS = {
    /* Pattern Train */
    pattern(p, solved) {
      const filled = {}; let train, holes = {}, wagons, w;
      const left = () => p.blanks.filter(b => !filled[b]);
      function layout() {
        stage.innerHTML = ''; tray.innerHTML = '';
        const size = Math.min(130, (tray.parentNode.clientWidth - 60) / p.choices.length - 10, stage.parentNode.clientHeight < 480 ? 78 : 200);
        tray.style.minHeight = size + 24 + 'px'; track(stage);
        const W = stage.clientWidth, H = stage.clientHeight, n = p.seq.length, roomy = W > 700, towers = p.chant[0][0] === 'n' && p.seq[0].count;
        w = Math.min(150, (W - 10) / (n + (roomy ? 1.75 : .42)), p.model ? H * .34 : H * .62);
        train = el('div', 'train', stage);
        const eng = engine(train, w * 1.8), total = w * (n + 1.8);
        train.style.left = (roomy ? Math.max(5, (W - total) / 2) : W - total - 5) + 'px';
        const block = towers ? Math.min(w * .42, (H - w * .3) / 8.6) : 0;
        wagons = p.seq.map((it, i) => {
          const c = wagon(train, w), blank = p.blanks.includes(i) && !filled[i];
          if (blank) {
            const h = el('div', 'hole', null, { width: w * .82 + 'px', height: w * .82 + 'px', fontSize: w * .5 + 'px' });
            h.textContent = '?'; c.prepend(h); holes[i] = h;
          } else c.prepend(load(it, block));
          return c;
        });
        mark();
        if (p.model) {
          const s = el('div', 'plaque', stage, { left: parseFloat(train.style.left) + w * 1.8 - 1 + 'px', bottom: 9 + w * 1.25 + 'px', height: w * .82 + 'px' });
          p.model.forEach(it => el('div', '', s, { width: w - 1 + 'px' }).append(draw(it, w * .58)));
        }
        const most = Math.max(...p.choices.map(c => c.count || 0));
        p.choices.forEach(c => {
          const b = piece(tray, 'choice', nameOf(c), c.count ? count(c, size * .84 / Math.max(5, most), size * .36) : draw(c, size * .7), size);
          b.item = c;
          grab(b, { onTap: () => answer(b, left()[0]), onDrop: (x, y) => { const t = left().find(i => near(wagons[i], x, y, w * .4)) ?? (near(train, x, y, 30) ? left()[0] : undefined); if (t === undefined) return false; answer(b, t); return true; } });
        });
      }
      const load = (it, block) => it.count ? tower(it, block || Math.min(w * .42, (stage.clientHeight - w * .3) / 8.6)) : (() => { const d = el('div', 'load', null, { height: w * .9 + 'px' }); d.append(draw(it, w * .86)); return d; })();
      const mark = () => { const n = left()[0]; Object.entries(holes).forEach(([i, h]) => h.classList.toggle('next', +i === n)); };
      async function answer(b, at) {
        if (at === undefined) return;
        const right = L.same(b.item, p.seq[at]);
        G.open = false;
        if (!right) {
          back(b); b.classList.add('tried'); miss(b);
          setTimeout(() => b.classList.remove('tried'), 2600);
          G.open = true; return;
        }
        const trip = G.trip;
        lightUp([]); await fly(b, holes[at]); if (!alive(trip)) return;
        back(b);
        filled[at] = true; const d = load(p.seq[at]); holes[at].replaceWith(d); delete holes[at];
        A.sfx('right'); pop(wagons[at], 'cc-squish'); confetti(d); mark();
        if (left().length) G.open = true; else solved();
      }
      return {
        layout, async enter() { await arrive(train); },
        hint() { const n = left()[0]; lightUp([...tray.children].filter(b => L.same(b.item, p.seq[n]))); },
        async leave(trip) {
          await wait(450);
          for (let i = 0; i < wagons.length && alive(trip); i++) { // say the pattern aloud, wagon by wagon
            pop(wagons[i], 'cc-squish'); tell(p.chant.slice(0, i + 1).map(c => c.replace(/^n/, '')).join(', '));
            await A.say(p.chant[i]);
          }
          if (!alive(trip)) return;
          await praise(); if (alive(trip)) await depart(train);
        }
      };
    },

    /* Cargo Sort */
    sort(p, solved) {
      let at = 0, train, wagons, w, item; const put = [];
      function sign(b, s) {
        const d = el('div', 'sign', null, { width: w * .62 + 'px', height: w * .6 + 'px', fontSize: w * .32 + 'px' });
        if (b.label.num) { el('b', '', d).textContent = b.label.num; const r = el('div', '', d, { display: 'flex', gap: '3px' }); for (let i = 0; i < b.label.num; i++) el('i', '', r, { width: Math.max(4, w * .055) + 'px', height: Math.max(4, w * .055) + 'px', borderRadius: '50%', background: 'var(--clay-coral)' }); }
        else d.append(b.label.solid ? draw({ img: 'solid-' + b.label.solid }, w * .46) : draw(b.label, w * .44));
        return d;
      }
      const pile = (it, box) => box.append(draw(it, w * .3));
      function layout() {
        const big = stage.parentNode.clientHeight < 480 ? 76 : 118;
        stage.innerHTML = ''; tray.style.minHeight = big + 24 + 'px'; track(stage);
        const W = stage.clientWidth, H = stage.clientHeight, n = p.bins.length, roomy = W > 700;
        w = Math.min(230, (W - 12) / (n + (roomy ? 1.3 : .35)), H / 1.25);
        train = el('div', 'train', stage);
        const ew = Math.min(w * 1.3, H * 1.3), show = roomy ? ew : w * .35, total = ew + w * n;
        engine(train, ew); train.style.left = (roomy ? Math.max(5, (W - total) / 2) : W - total - 5) + 'px';
        wagons = p.bins.map(b => {
          const c = wagon(train, w, 'button'); c.type = 'button'; c.bin = b; c.setAttribute('aria-label', 'Wagon for ' + (b.label.num ? b.label.num + ' sides' : b.key));
          const cargo = el('div', 'cargo', null, { minHeight: w * .3 + 'px', width: w * .96 + 'px' });
          c.prepend(sign(b), cargo); put.filter(q => q.key === b.key).forEach(q => pile(q, cargo));
          c.addEventListener('click', () => { if (G.open && item) answer(c); });
          return c;
        });
        serve();
      }
      function serve() {
        tray.innerHTML = ''; item = null;
        if (at >= p.items.length) return;
        const big = stage.parentNode.clientHeight < 480 ? 76 : 118, it = p.items[at];
        item = piece(tray, 'choice', nameOf(it), draw(it, big * .8), big);
        grab(item, { onTap: () => { pop(item, 'cc-squish'); A.sfx('pop', .7); if (p.prompt !== 'like' && p.prompt !== 'sides') A.say(it.say); }, onDrop: (x, y) => { const c = wagons.find(c => near(c, x, y, 6)); if (!c) return false; answer(c); return true; } });
        const q = el('div', 'queue', tray); p.items.slice(at + 1).forEach(i => q.append(draw(i, 26)));
        if (!calm) item.animate([{ scale: 0 }, { scale: 1.12, offset: .7 }, { scale: 1 }], { duration: 300 });
      }
      async function answer(c) {
        const it = p.items[at], node = item;
        if (c.bin.key !== it.key) { back(node); miss(c); return; }
        G.open = false; const trip = G.trip; lightUp([]);
        await fly(node, c.querySelector('.cargo')); if (!alive(trip)) return;
        pile(it, c.querySelector('.cargo')); put.push(it); at++; G.here = 0;
        A.sfx('right'); pop(c, 'cc-squish'); confetti(c.querySelector('.cargo')); A.say(it.say); serve();
        if (at < p.items.length) G.open = true; else solved();
      }
      return { layout, async enter() { await arrive(train); }, hint() { lightUp(wagons.filter(c => c.bin.key === p.items[at].key)); },
        async leave(trip) { await wait(700); if (!alive(trip)) return; await praise(); if (alive(trip)) await depart(train); } };
    },

    /* Shape Builder */
    build(p, solved) {
      const key = q => JSON.stringify([q.shape, q.points, q.w.toFixed(1), q.h.toFixed(1), q.rot, q.flip]);
      const slots = p.pieces.map(q => ({ ...q, key: key(q) }));
      const loose = L.shuffle([...p.pieces, ...p.extras]).map(q => ({ ...q, key: q.extra ? 'extra' : key(q) }));
      return puzzleBoard({
        slots, loose, ratio: 1,
        size: q => q, // same units as the board
        dents(board, k) {
          if (p.whole) at(board, 50 * k, 50 * k, ClayShapes.piece({ parts: p.pieces, w: 100 * k, h: 100 * k, color: 'sand', dent: true }));
          else slots.forEach(q => at(board, q.x * k, q.y * k, ClayShapes.piece({ ...q, w: q.w * k, h: q.h * k, color: 'sand', dent: true })));
        },
        async after(board, k) {
          p.eyes.forEach((q, i) => { const a = at(board, q.x * k, q.y * k, ClayShapes.piece({ ...q, w: q.w * k, h: q.h * k })); if (!calm) a.animate([{ scale: 0 }, { scale: 1.3, offset: .7 }, { scale: 1 }], { duration: 350, delay: i * 90, fill: 'backwards' }); });
          pop(board, 'cc-squish');
          if (!p.name) { tell('You built it!'); return A.say('builtit'); }
          tell(PICTURE[p.name] || `A ${p.name}!`); await A.say(p.name);
        }
      }, solved);
    },

    /* Mirror Match */
    mirror(p, solved) {
      const r = p.body.ratio, H = p.name === 'butterfly' ? 88 : 80, W = Math.min(94, H * r), h = W / r, y0 = (p.name === 'ladybug' ? 55 : p.name === 'leaf' ? 46 : 50) - h / 2; // the body in board units
      const spot = (s, side) => ({ x: 50 + side * s.x * W / 2, y: y0 + s.y * h, d: s.s * h });
      const key = it => JSON.stringify([it.shape, it.color, it.rot || 0, !!it.flip]);
      const sized = (it, d) => { const q = ClayShapes.ratio(it.shape); return { ...it, w: q > 1 ? d : d * q, h: q > 1 ? d / q : d }; };
      const slots = p.spots.map((s, i) => { const c = spot(s, 1); return { ...sized(p.answers[i], c.d), x: c.x, y: c.y, key: key(p.answers[i]), hit: c.d * 1.12 }; });
      const loose = L.shuffle([...p.answers, ...p.extras]).map(it => ({ ...sized(it, 19), key: key(it) }));
      return puzzleBoard({
        slots, loose, ratio: 1, size: q => q,
        dents(board, k) {
          const add = (o, x, y) => at(board, x * k, y * k, ClayShapes.piece({ ...o, w: o.w * k, h: o.h * k }));
          if (p.name === 'ladybug') add({ shape: 'circle', w: h * .42, h: h * .36, color: 'plum' }, 50, y0 + 6);
          if (p.name === 'leaf') add({ shape: 'rectangle', w: 5, h: 14, color: 'brown' }, 50, y0 + h + 3);
          add({ shape: p.body.shape, w: W, h, color: p.body.color }, 50, y0 + h / 2);
          if (p.name === 'butterfly') { add({ shape: 'oval', w: 7, h: h * .72, color: 'plum' }, 50, 52); add({ shape: 'circle', w: 11, h: 11, color: 'plum' }, 50, y0 + h * .13); }
          else el('div', 'fold', board, { top: (y0 + 12) * k + 'px', height: (h - 18) * k + 'px' });
          p.items.forEach((it, i) => { const c = spot(p.spots[i], -1); add(sized(it, c.d), c.x, c.y); });
          slots.forEach(s => add({ shape: 'circle', w: s.hit, h: s.hit, color: p.body.color, dent: true }, s.x, s.y));
        },
        async after(board) { pop(board, 'cc-squish'); tell('Perfect match!'); if (await A.say('perfect')) { const a = `A ${p.name}!`; tell(a); await A.say(p.name); } }
      }, solved);
    }
  };
  function at(board, x, y, node) { const d = el('div', 'at', board, { left: x + 'px', top: y + 'px' }); d.append(node); return d; }
  const back = b => { if (!b) return; b.getAnimations().forEach(a => a.cancel()); b.classList.remove('drag', 'sel'); b.style.transform = ''; b.style.zIndex = ''; b.querySelector('.in').style.scale = b.dataset.scale || 1; };

  // Shared by the builder and the mirror: a board with places to fill and a tray of loose pieces
  function puzzleBoard(o, solved) {
    let board, k, sel = null;
    const open = () => o.slots.filter(s => !s.full);
    function layout() {
      stage.innerHTML = ''; tray.innerHTML = ''; sel = null;
      const left = o.loose.filter(q => !q.used), W = $('play').clientWidth, side = matchMedia('(orientation:landscape)').matches;
      const cols = side ? (left.length > 4 ? 3 : 2) : Math.min(5, Math.max(3, Math.ceil(left.length / 2))), room = side ? Math.min(W * .36, 410) - 28 : W - 50;
      const rows = Math.ceil(left.length / cols), tall = side ? $('play').clientHeight * .7 - 30 : 230, gap = Math.min(22, Math.max(8, W * .02));
      const box = Math.min(112, room / cols - gap - 2, tall / rows - gap);
      tray.style.minHeight = rows * (box + gap) - gap + 26 + 'px'; // before measuring the stage, so the board never sits under it
      const S = Math.min(stage.clientWidth, stage.clientHeight - 10, 720); k = S / 100;
      board = el('div', 'board', stage, { width: S + 'px', height: S + 'px', left: (stage.clientWidth - S) / 2 + 'px', top: (stage.clientHeight - S) / 2 + 'px' });
      o.dents(board, k);
      o.slots.filter(s => s.full).forEach(show);
      open().forEach((s, i) => {
        const d = Math.max(48, (s.hit || Math.min(s.w, s.h)) * k), b = el('button', 'slot', board, { left: s.x * k + 'px', top: s.y * k + 'px', width: d + 'px', height: d + 'px' });
        b.type = 'button'; b.setAttribute('aria-label', 'Empty place ' + (i + 1)); s.node = b; b.spot = s;
        b.addEventListener('click', e => { e.stopPropagation(); if (G.open && sel) place(sel, e.detail ? nearest(sel, e.clientX, e.clientY) || s : s); });
      });
      board.addEventListener('click', e => { if (G.open && sel) { const s = nearest(sel, e.clientX, e.clientY); if (s) place(sel, s); } });
      left.forEach(q => {
        const max = Math.max(q.w, q.h) * k * (q.rot % 90 ? 1.25 : 1), b = piece(tray, '', nameOf(q), ClayShapes.piece({ ...q, w: q.w * k, h: q.h * k }), box, Math.min(1, box * .92 / max));
        b.q = q;
        grab(b, {
          onLift: () => pick(null),
          onTap: () => { A.sfx('pop', .7); pick(sel === b ? null : b); if (sel && open().length === 1) place(b, open()[0]); },
          onDrop: (x, y) => { const s = nearest(b, x, y); if (!s) return false; place(b, s); return true; }
        });
      });
    }
    const show = s => at(board, s.x * k, s.y * k, ClayShapes.piece({ ...s, w: s.w * k, h: s.h * k, color: s.color }));
    function pick(b) { if (sel) sel.classList.remove('sel'); sel = b; if (b) b.classList.add('sel'); board.classList.toggle('picking', !!b); }
    // The closest place that fits wins; otherwise the closest place counts as a try
    function nearest(b, x, y) {
      const r = board.getBoundingClientRect(), X = (x - r.left) / k, Y = (y - r.top) / k;
      const by = list => list.map(s => [Math.hypot(s.x - X, s.y - Y), s]).sort((a, c) => a[0] - c[0])[0];
      const fit = by(open().filter(s => s.key === b.q.key)), any = by(open());
      if (fit && fit[0] < 17) return fit[1];
      return any && any[0] < 24 ? any[1] : null;
    }
    async function place(b, s) {
      pick(null);
      if (s.key !== b.q.key) { back(b); miss(b); return; }
      G.open = false; const trip = G.trip; lightUp([]);
      b.querySelector('.in').style.scale = 1;
      await fly(b, s.node); if (!alive(trip)) return;
      s.full = true; s.color = b.q.color; b.q.used = true; s.node.remove(); G.here = 0;
      b.style.visibility = 'hidden'; b.disabled = true;
      const d = show(s); A.sfx('right'); pop(d, 'cc-squish'); confetti(d);
      if (open().length) G.open = true; else { tray.querySelectorAll('.piece').forEach(n => n.style.opacity = 0); solved(); }
    }
    return {
      layout,
      async enter() { await move(board, [{ transform: 'translateY(60px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420 }); },
      hint() { const s = open()[0], b = [...tray.children].find(n => !n.disabled && n.q.key === s.key); lightUp([b, s.node]); },
      async leave(trip) { await wait(400); if (!alive(trip)) return; await o.after(board, k); if (!alive(trip)) return; await wait(350); await move(board, [{ transform: 'none' }, { transform: 'translateY(-110vh) rotate(4deg)' }], { duration: 480, easing: 'ease-in' }); }
    };
  }

  /* ---------- end of a station ---------- */
  let endKid;
  async function finish(trip) {
    [...$('pips').children].forEach(d => d.className = 'on');
    const stars = G.misses <= 1 ? 3 : G.misses <= 5 ? 2 : 1, won = P.finish(P.band, G.id, stars, G.misses);
    $('endTitle').textContent = 'You finished the station!';
    $('stars').innerHTML = ''; $('stars').setAttribute('aria-label', stars + ' of 3 stars');
    for (let i = 0; i < 3; i++) {
      const s = ClayShapes.piece({ shape: 'star', w: innerHeight < 480 ? 54 : 82, color: i < stars ? 'yellow' : 'sand', dent: i >= stars }), d = el('div', '', $('stars')); d.append(s);
      if (i < stars && !calm) d.animate([{ scale: 0, rotate: '-60deg' }, { scale: 1.25, offset: .7 }, { scale: 1, rotate: '0deg' }], { duration: 420, delay: 300 + i * 260, fill: 'backwards' });
    }
    $('won').innerHTML = '';
    won.forEach(b => { const s = el('span', '', $('won')); el('i', 'cc-coin', s).textContent = b.em; s.append(b.name); });
    $('end').hidden = false; endHost.set('cheer');
    if (hasKid) { $('endKid').hidden = false; endKid = endKid || CrabcakeAvatar.mount($('endKid'), { pet: false }); endKid.play('cheer'); } $('endNext').focus({ preventScroll: true });
    A.sfx('fanfare'); await wait(1500); if (!alive(trip)) return;
    if (!await A.say('finished')) return;
    if (won.length) await A.say('badge'); else if (stars === 3) await A.say('threestars');
  }

  /* ---------- start screen ---------- */
  const PICS = {
    pattern: ['var(--clay-pink)', [['circle', 'red'], ['square', 'blue'], ['circle', 'red'], ['square', 'blue']]],
    sort: ['var(--clay-mint)', null], build: ['var(--clay-butter)', null], mirror: ['var(--clay-sky)', null]
  };
  function picture(id, box) {
    const h = box.clientHeight || 110, w = box.clientWidth || 180, k = Math.min(h / 100, w / 130);
    const put = (o, x, y) => at(box, w / 2 + x * k, h / 2 + y * k, ClayShapes.piece({ ...o, w: o.w * k, h: (o.h || o.w / ClayShapes.ratio(o.shape)) * k }));
    if (id === 'pattern') PICS.pattern[1].forEach(([s, c], i) => {
      put({ shape: s, w: 25, color: c }, -46.5 + i * 31, -8);
      const t = wagon(box, 31 * k); Object.assign(t.style, { position: 'absolute', left: w / 2 + (-62 + i * 31) * k + 'px', top: h / 2 + 5 * k + 'px' });
    });
    if (id === 'sort') {
      [['circle', 'yellow', -30], ['triangle', 'purple', 30]].forEach(([s, c, x]) => {
        const t = wagon(box, 58 * k); Object.assign(t.style, { position: 'absolute', left: w / 2 + (x - 29) * k + 'px', top: h / 2 + 22 * k + 'px' });
        put({ shape: s, w: 23, color: c }, x - 12, 11); put({ shape: s, w: 23, color: s === 'circle' ? 'red' : 'blue' }, x + 12, 11); put({ shape: s, w: 23, color: 'orange' }, x, -11);
      });
    }
    if (id === 'build') { put({ shape: 'square', w: 44, color: 'yellow' }, 0, 19); put({ shape: 'triangle', w: 64, h: 34, color: 'red' }, 0, -21); put({ shape: 'rectangle', w: 13, h: 23, color: 'blue' }, 0, 28); }
    if (id === 'mirror') {
      put({ shape: 'butterfly', w: 96, h: 76, color: 'pink' }, 0, 0); put({ shape: 'oval', w: 8, h: 58, color: 'plum' }, 0, 2);
      [-1, 1].forEach(s => { put({ shape: 'star', w: 19, color: 'yellow' }, s * 31, -19); put({ shape: 'circle', w: 14, color: 'blue' }, s * 23, 19); });
    }
  }
  function home() {
    G.trip++; G.open = false; A.stop();
    $('play').hidden = true; $('end').hidden = true; $('home').hidden = false;
    document.querySelectorAll('[data-band]').forEach(b => b.setAttribute('aria-pressed', b.dataset.band === P.band));
    const box = $('stations'); box.innerHTML = '';
    P.STATIONS.forEach(id => {
      const b = el('button', 'station cc-card cc-pop', box), pic = el('div', 'pic', b), n = P.done(P.band, id); b.type = 'button';
      pic.style.setProperty('--ground', PICS[id][0]); b.append(NAMES[id]);
      const d = el('div', 'dots', b); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${n} of 4 levels finished`); d.innerHTML = [0, 1, 2, 3].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      picture(id, pic);
      b.addEventListener('click', async () => { A.unlock(); A.sfx('whistle', .8); start(id); });
    });
    const t = $('homeTrain'); t.innerHTML = ''; track(t);
    if (t.clientHeight) {
      const H = t.clientHeight, train = el('div', 'train', t), e = Math.min(H * 1.45, innerWidth * .42), w = e * .62, n = Math.max(2, Math.min(6, (innerWidth - e) / w | 0));
      engine(train, e); train.style.left = (innerWidth - e - w * n) / 2 + 'px';
      const cast = [['star', 'yellow'], ['heart', 'red'], ['hexagon', 'blue']];
      for (let i = 0; i < n; i++) { const c = wagon(train, w), d = el('div', 'load', null, { height: w * .66 + 'px' }); d.append(draw({ shape: cast[i % 3][0], color: cast[i % 3][1] }, w * .6)); c.prepend(d); }
      if (!calm) train.animate([{ translate: '110vw 0' }, { translate: '0 0' }], { duration: 1600, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
  }

  /* ---------- buttons ---------- */
  function toggles() {
    A.muted = !P.state.sound; A.music = P.state.music;
    document.querySelectorAll('[data-toggle]').forEach(b => {
      const s = b.dataset.toggle === 'sound', on = s ? P.state.sound : P.state.music;
      b.querySelector('use').setAttribute('href', s ? (on ? '#i-sound' : '#i-mute') : (on ? '#i-music' : '#i-nomusic'));
      b.setAttribute('aria-label', (s ? 'Sound ' : 'Music ') + (on ? 'on' : 'off'));
    });
  }
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.toggle; P.state[k] = !P.state[k]; P.save(); A.unlock(); toggles(); }));
  document.querySelectorAll('[data-band]').forEach(b => b.addEventListener('click', () => { P.band = b.dataset.band; A.unlock(); A.sfx('pop'); home(); }));
  document.addEventListener('pointerdown', () => A.unlock(), { once: true });
  $('leave').addEventListener('click', home); $('endHome').addEventListener('click', home);
  $('endAgain').addEventListener('click', () => start(G.id));
  $('endNext').addEventListener('click', () => start(P.STATIONS[(P.STATIONS.indexOf(G.id) + 1) % 4]));
  $('say').addEventListener('click', () => { if (G.open) instruct(); });
  let resize; addEventListener('resize', () => { clearTimeout(resize); resize = setTimeout(() => { if (!$('home').hidden) home(); else if (G.view && G.open) G.view.layout(); }, 200); });
  toggles(); home();
  window.ShapeTrain = { G, start, home };
})();
