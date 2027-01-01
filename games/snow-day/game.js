/* Snow Day: six winter activities. No lives, no countdown, and every word is read aloud. */
(() => {
  const L = SnowLevels, W = SnowWords, P = SnowProgress, S = SnowScene, Snd = SnowSound, $ = id => document.getElementById(id);
  const calm = S.calm, img = S.img;

  const el = (tag, cls, parent, css) => {
    const e = S.make(tag, cls, parent);
    if (css) Object.entries(css).forEach(([k, v]) => k[0] === '-' ? e.style.setProperty(k, v) : e.style[k] = v);
    return e;
  };
  const icon = name => `<svg class="ico"><use href="#i-${name}"/></svg>`;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const move = (node, frames, opts) => node.animate(frames, { easing: 'cubic-bezier(.3,.9,.4,1)', ...opts, duration: calm ? 1 : opts.duration }).finished.catch(() => {});
  const pop = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); setTimeout(() => node.classList.remove(cls), 500); };
  const button = (cls, parent, label, fn) => { const b = el('button', cls, parent); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', fn); return b; };

  function confetti(node) {
    if (calm) return;
    const b = node.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    ['blue', 'yellow', 'pink', 'white', 'purple', 'orange', 'white', 'mint'].forEach((c, i) => {
      const a = i / 8 * 6.28 + Math.random() * .5, d = 60 + Math.random() * 70, p = el('div', 'bit', document.body);
      p.append(ClayShapes.piece({ shape: ['star', 'circle', 'heart', 'circle'][i % 4], w: 18, color: c }));
      move(p, [{ transform: `translate(${x - 9}px,${y - 9}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) rotate(${200 - i * 50}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${x + Math.cos(a) * d * 1.2}px,${y + Math.sin(a) * d + 90}px) rotate(${360 - i * 90}deg)`, opacity: 0 }], { duration: 950, easing: 'ease-out' }).then(() => p.remove());
    });
  }

  /* ---------- the crab, the avatar and what they say ---------- */
  function crab(node) { const i = el('img', '', node); i.alt = ''; return { node, img: i, set(m) { i.src = Crab.art(m); } }; }
  const G = { open: false, trip: 0, id: '', level: 1, round: 0, rounds: 1, misses: 0, here: 0, view: null };
  const stage = $('stage'), tray = $('tray'), host = crab($('crab')), endHost = crab($('endCrab'));
  const kidBox = el('div', 'kid-box'); kidBox.dataset.crabClear = '';
  let kid = null; // the avatar in the game, made when the first activity starts
  let steering = false; // on the sled the crab keeps quiet
  Crab.setup({
    game: 'snow', voice: 'snow', lines: W.CAPTAIN, muted: () => !P.state.sound,
    seat: () => !$('play').hidden ? host.img : !$('end').hidden ? endHost.img : null,
    playing: () => $('dress').hidden && ($('play').hidden ? !$('home').hidden : G.open && !steering)
  });
  host.set('still'); endHost.set('still');

  const tell = (text, finley = false) => { $('say').textContent = text; $('say').classList.toggle('is-fact', finley); };
  // Say a line and show it. With the sound off it stays a moment, so a grown-up can read it out.
  async function say(key, text = W.LINES[key]) {
    tell(text);
    if (!P.state.sound) { await wait(1500); return; }
    await Crab.say(text);
  }
  async function fact(text) { // Finley reads it; a tap skips the rest
    tell(text, true); Snd.duck(true);
    let skip; const tapped = new Promise(r => { skip = () => { Crab.hush(); r(); }; });
    const t = setTimeout(() => addEventListener('pointerdown', skip, { once: true }), 600);
    await Promise.race([tapped, P.state.sound ? Crab.say({ fact: text }) : (Crab.say({ fact: text }), wait(5000))]);
    clearTimeout(t); removeEventListener('pointerdown', skip); Snd.duck(false);
  }
  const lightUp = nodes => { document.querySelectorAll('.glow').forEach(n => n.classList.remove('glow')); nodes.forEach(n => n && n.classList.add('glow')); };
  function pips(at, n) {
    const box = $('pips'); if (box.children.length !== n) box.innerHTML = '<i></i>'.repeat(n);
    [...box.children].forEach((d, i) => { d.className = i < at ? 'on' : i === at ? 'now' : ''; });
    box.setAttribute('aria-label', `${Math.min(at + 1, n)} of ${n}`);
  }
  function clear(cls) { stage.innerHTML = ''; tray.innerHTML = ''; stage.className = 'stage v-' + cls; tray.className = 'tray t-' + cls; tray.hidden = false; }

  /* ---------- one activity ---------- */
  function halt() { G.trip++; G.open = false; steering = false; if (G.view) G.view.stop(); G.view = null; Crab.hush(); Snd.duck(false); }
  async function start(id) {
    halt();
    const trip = G.trip, alive = () => G.trip === trip;
    Object.assign(G, { id, level: P.level(P.band, id), misses: 0 });
    $('home').hidden = $('end').hidden = $('dress').hidden = true; $('play').hidden = false;
    const rounds = L.make[id](P.band, G.level);
    if (!kid) kid = S.kid(kidBox, S.warm());
    for (G.round = 0; G.round < rounds.length; G.round++) {
      G.here = 0; lightUp([]); clear(id); host.set('still');
      if (id !== 'sled') pips(G.round, rounds.length);
      if (id !== 'bundle') S.place('winter', 'snow');
      kid.play('idle');
      let done; const solved = new Promise(r => { done = r; });
      G.view = VIEWS[id](rounds[G.round], done, alive);
      if (id !== 'bundle') kid.setState(S.warm()); // only once the avatar is on the page, so it knows its size
      if (!calm) move(stage, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350 });
      G.view.again();
      await solved; if (!alive()) return;
      G.open = false; G.view.stop(); lightUp([]);
      await wait(300); if (!alive()) return;
    }
    finish(trip);
  }

  /* ---------- a question: ask, a wrong tap, a right tap ---------- */
  function ask(key, solved, alive, right = () => []) {
    let turn = 0;
    return {
      again() { G.open = true; if (kid) kid.play('think', 2.4); return say(key); },
      stop() { turn++; },
      async wrong(b, why) {
        if (!G.open) return;
        const me = ++turn; G.misses++; G.here++;
        Snd.play('wrong'); pop(b, 'cc-shake'); kid.play('oops', 1.4);
        await say(why, W.LINES[why] || Crab.line('wrong'));
        if (me !== turn || !alive()) return;
        if (G.here > 1) { lightUp(right()); await say('glowing'); }
      },
      // `show` runs at once, `after` when the captain has finished
      async right(b, line, show, after) {
        if (!G.open) return;
        const me = ++turn, ok = () => me === turn && alive(); G.open = false; lightUp([]);
        Snd.play('right'); pop(b, 'cc-squish'); confetti(b); kid.play('cheer', 2);
        if (show) await show(); if (!ok()) return;
        await say(line, W.LINES[line] || Crab.line('right')); if (!ok()) return;
        if (after) { await after(); if (!ok()) return; }
        await wait(450); if (ok()) solved();
      }
    };
  }
  const choice = (label, cls, fn) => button('choice ' + cls, tray, label, fn);
  const titled = (b, text) => { const t = el('b', '', b); t.textContent = text; return b; };

  const NAMES = { pants: 'Snow pants', boots: 'Winter boots', coat: 'Winter coat', hat: 'Woolly hat', scarf: 'Scarf', mitts: 'Mittens', raincoat: 'Raincoat', rainboots: 'Rubber boots', tee: 'T-shirt', shorts: 'Shorts', sunhat: 'Sun hat', sandals: 'Sandals' };
  const VIEWS = {
    /* Bundle Up: tap the clothes that fit the weather */
    bundle(r, solved, alive) {
      const hot = r.w === 'hot', on = [], left = new Set(r.wants);
      S.place(hot ? 'beach' : r.w === 'rain' ? 'spring' : 'winter', r.w === 'snow' ? 'snow' : r.w === 'rain' ? 'rain' : 'none');
      stage.append(kidBox); kid.setState(S.outfit(on, hot));
      const th = S.thermometer(stage, r.temp); th.box.classList.add('is-side');
      const tag = el('b', 'temp', th.box); tag.textContent = S.label(r.temp);
      if (r.w === 'wind' || hot) img('sun', stage, 'sunny');
      const Q = ask(r.say, solved, alive, () => [buttons[r.wants.find(k => left.has(k) && !(k === 'mitts' && left.has('coat')))]]), buttons = {};
      r.items.forEach(k => {
        buttons[k] = choice(NAMES[k], 'cloth', async () => {
          const b = buttons[k];
          if (!G.open || b.disabled) return;
          if (!left.has(k)) { b.classList.add('tried'); return Q.wrong(b, r.no[k]); }
          if (k === 'mitts' && left.has('coat')) { pop(b, 'cc-shake'); Snd.play('wrong'); return say('b_last'); }
          left.delete(k); on.push(k); G.here = 0; lightUp([]);
          b.disabled = true; b.classList.add('worn');
          Snd.play('pop', .9 + Math.random() * .25); kid.setState(S.outfit(on, hot));
          if (!calm) kidBox.animate([{ scale: 1 }, { scale: '1.06 .95', offset: .4 }, { scale: 1 }], { duration: 300 });
          if (left.size) return say('w_' + k);
          Q.right(kidBox, 'w_' + k, null, () => { kid.play('dance', 4); return say('b_ready'); });
        });
        img(k, buttons[k]);
      });
      return Q;
    },

    /* Sled Run: three lanes; steer into the right thing */
    sled(r, solved, alive) {
      tray.hidden = true;
      const run = el('div', 'run', stage), track = el('div', 'track', run), sled = el('div', 'sled', run);
      const bumps = el('div', 'bumps', track); el('i', 'rut', track); el('i', 'rut', track);
      img('sledfront', sled, 'back'); sled.append(kidBox); img('sledfront', sled, 'front');
      const turnBy = d => steer(lane + d);
      button('cc-btn is-plain is-round go-l', run, 'Steer left', () => turnBy(-1)).innerHTML = icon('left');
      button('cc-btn is-plain is-round go-r', run, 'Steer right', () => turnBy(1)).innerHTML = icon('right');
      let lane = 1, at = 0, last = 0, items = [], hits = null, dead = false, loose = 0, frame = 0, slide = 0;
      steering = true;
      function steer(n) { n = Math.max(0, Math.min(2, n)); if (n === lane) return; if (!calm) sled.animate([{ rotate: n < lane ? '7deg' : '-7deg' }, { rotate: '0deg' }], { duration: 380 }); lane = n; Snd.play('whoosh', 1 + Math.random() * .2); sled.style.setProperty('--lane', n); }
      const toLane = e => { if (e.target.closest('.cc-btn')) return; const b = track.getBoundingClientRect(); steer(Math.floor((e.clientX - b.left) / b.width * 3)); };
      run.addEventListener('pointerdown', e => { toLane(e); if (run.setPointerCapture && !e.target.closest('.cc-btn')) run.setPointerCapture(e.pointerId); });
      run.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') toLane(e); });
      const keys = e => { if (e.key === 'ArrowLeft') turnBy(-1); else if (e.key === 'ArrowRight') turnBy(1); else return; e.preventDefault(); };
      addEventListener('keydown', keys);
      function add(o, l, speed) { const n = el('div', 'thing' + (o.flake ? ' is-flake' : ''), track, { left: (l + .5) / 3 * 100 + '%' }); if (o.flake) S.flakeBox(n, L.arm(2), {}, 96); else if (o.pic) img(o.pic, n); else { const b = el('b', '', n); b.textContent = S.label(o.temp); } const it = { ...o, l, y: 1.12, speed, n }; items.push(it); return it; }
      const drop = it => { it.n.remove(); items = items.filter(x => x !== it); };
      function tick(t) {
        if (dead) return;
        const dt = Math.min(.05, (t - last) / 1000 || 0), h = track.clientHeight, cy = sled.offsetHeight * .8 / h; last = t; // cy: the front of the sled
        frame = requestAnimationFrame(tick);
        if (!calm) { slide = (slide + h * dt * .3) % 400; bumps.style.transform = `translateY(${-slide}px)`; }
        if (!hits && (loose -= dt) < 0) { loose = .8; add({ flake: true }, Math.floor(Math.random() * 3), .3); } // something to catch while the captain talks
        [...items].forEach(it => {
          it.y -= it.speed * dt; it.n.style.transform = `translate(-50%,-50%) translateY(${it.y * h}px)`;
          const near = Math.abs(it.y - cy) < .05 && it.l === lane;
          if (near && it.flake) { Snd.play('pop', 1.2); drop(it); }
          else if (near && hits) { const f = hits; hits = null; f(it); }
          else if (it.y < -.12) drop(it);
        });
      }
      frame = requestAnimationFrame(tick);
      (async () => {
        await say('d_start'); if (dead) return;
        for (at = 0; at < r.waves.length;) {
          const wave = r.waves[at]; pips(at, r.waves.length);
          await say(wave.say); if (dead) return;
          items.forEach(it => { if (it.y > .6) drop(it); });
          const set = L.shuffle(wave.items).map((o, l) => add(o, l, .88 / r.seconds));
          if (G.here > 1) lightUp(set.filter(o => o.ok).map(o => o.n));
          const got = await new Promise(f => { hits = f; }); if (dead) return;
          if (got.ok) {
            Snd.play('right'); confetti(sled); kid.play('cheer', 1.4); at++; G.here = 0; pips(at, r.waves.length);
            got.n.classList.add('caught'); items = items.filter(x => x !== got); setTimeout(() => got.n.remove(), 400);
            await say('d_got', Crab.line('got', W.LINES.d_got));
          } else { Snd.play('wrong'); G.misses++; G.here++; kid.play('oops', 1.3); pop(got.n, 'cc-shake'); await say('d_oops', Crab.line('oops', W.LINES.d_oops)); }
          if (dead) return;
          set.forEach(it => { if (items.includes(it)) { it.n.classList.add('gone'); it.speed = .9; } });
        }
        kid.play('cheer', 3); await say('d_end', Crab.line('ride', W.LINES.d_end)); if (!dead) solved();
      })();
      return { again() {}, stop() { if (dead) return; dead = true; steering = false; cancelAnimationFrame(frame); removeEventListener('keydown', keys); }, steer, get wave() { return r.waves[at]; }, get items() { return items; }, get lane() { return lane; } };
    },

    /* Freeze or Melt */
    melt(r, solved, alive) {
      stage.append(kidBox);
      const show = el('div', 'show', stage), both = {}; let Q;
      const pair = first => { r.pair.forEach((k, i) => { const p = img(k, show, 'half'); p.style.opacity = i === first ? 1 : 0; both[i] = p; }); };
      async function change(to) { // 0 is the frozen picture
        Snd.play(to ? 'melt' : 'freeze');
        show.classList.add(to ? 'warming' : 'freezing');
        both[to].style.opacity = 1; both[1 - to].style.opacity = 0; await wait(calm ? 300 : 1500);
      }
      if (r.kind === 'make') {
        pair(r.cold ? 1 : 0);
        const go = cold => async e => cold === r.cold ? Q.right(e.currentTarget, cold ? 'm_froze' : 'm_melted', () => change(cold ? 0 : 1)) : Q.wrong(e.currentTarget, r.cold ? 'm_needcold' : 'm_needheat');
        const c = titled(choice('Cold', 'power is-cold', go(true)), 'Cold'), h = titled(choice('Heat', 'power is-heat', go(false)), 'Heat');
        c.insertAdjacentHTML('afterbegin', icon('flake')); h.insertAdjacentHTML('afterbegin', icon('sun'));
        Q = ask(r.say, solved, alive, () => [r.cold ? c : h]);
      } else if (r.kind === 'state') {
        img(r.pic, show);
        const mk = solid => { const b = titled(choice(solid ? 'Solid' : 'Liquid', 'wide', () => solid === r.solid ? Q.right(b, solid ? 'm_yesS' : 'm_yesL') : Q.wrong(b, 'm_look')), solid ? 'Solid' : 'Liquid'); b.prepend(img(solid ? 'cube' : 'water', null)); return b; };
        const a = [mk(true), mk(false)];
        Q = ask(r.say, solved, alive, () => [a[r.solid ? 0 : 1]]);
      } else if (r.kind === 'spot') {
        img('snowball', show); const at = {};
        r.options.forEach(k => { const b = at[k] = choice({ fire: 'A campfire', freezer: 'A freezer', hill: 'A snowy hill', beach: 'A sunny beach' }[k], 'spot p-' + k, () => k === r.right ? Q.right(b, r.yes) : Q.wrong(b, r.no)); if (k !== 'hill') img(k === 'beach' ? 'sun' : k, b); });
        Q = ask(r.say, solved, alive, () => [at[r.right]]);
      } else {
        show.classList.add('is-guess');
        const th = S.thermometer(stage, r.temp); th.box.classList.add('is-by'); el('b', 'temp', th.box).textContent = S.label(r.temp);
        pair(r.ice ? 0 : 1);
        const mk = i => { const b = choice(i ? 'Water' : 'Ice', 'wide', () => (i === 0) === r.frozen ? Q.right(b, i ? 'm_above' : 'm_below', () => i === (r.ice ? 0 : 1) ? null : change(i)) : Q.wrong(b, 'm_zero')); img(r.pair[i], b); titled(b, i ? 'Water' : 'Ice'); return b; };
        const a = [mk(0), mk(1)];
        Q = ask(r.say, solved, alive, () => [a[r.frozen ? 0 : 1]]);
      }
      return Q;
    },

    /* Winter Animals */
    animals(r, solved, alive) {
      stage.append(kidBox);
      const show = el('div', 'show', stage), a = W.ANIMALS[r.a]; let Q;
      const tellFact = async () => { if (r.a === 'hare') { both(show); } await fact(a[2]); };
      const both = box => { const w = img('harewhite', box, 'swap'); if (!calm) w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200 }); const old = box.querySelector('.beast'); if (old) old.style.opacity = 0; };
      if (r.kind === 'where') {
        const pic = img(r.a, show, 'beast cc-bob'), at = {};
        ['sleep', 'fly', 'stay'].forEach(p => {
          const b = at[p] = titled(choice(W.LINES['a_' + p], 'place p-' + p, () => {
            if (p !== r.place) return Q.wrong(b, 'a_h' + r.place);
            Q.right(b, 'y_' + r.a, async () => {
              if (calm) return;
              const f = pic.getBoundingClientRect(), t = b.getBoundingClientRect(); pic.classList.remove('cc-bob');
              await move(pic, [{ transform: 'none' }, { transform: `translate(${(t.left + t.width / 2 - f.left - f.width / 2) / 2}px,${(t.top - f.top) / 2 - 70}px) scale(.8)`, offset: .5 }, { transform: `translate(${t.left + t.width / 2 - f.left - f.width / 2}px,${t.top + t.height * .4 - f.top - f.height / 2}px) scale(.3)` }], { duration: 800, easing: 'ease-in-out' });
              img(r.a, b, 'guest'); pic.style.opacity = 0; await wait(150);
              pic.style.opacity = 1; pic.animate([{ opacity: 0, scale: .7 }, { opacity: 1, scale: 1 }], { duration: 300 });
            }, tellFact);
          }), W.LINES['a_' + p]);
        });
        Q = ask(r.say, solved, alive, () => [at[r.place]]);
        if (G.round === 0) { const plain = Q.again; let first = true; Q.again = async () => { if (!first) return plain(); first = false; G.open = true; const n = G.trip; await say('a_intro'); if (n === G.trip && G.open && !G.here) plain(); }; }
      } else {
        const who = el('div', 'mystery', show); who.textContent = '?'; const at = {};
        r.options.forEach(k => { const b = at[k] = titled(choice(W.ANIMALS[k][0], 'beasty', () => k === r.a ? Q.right(b, 'y_' + k, () => { who.remove(); img(k, show, 'beast'); }, tellFact) : (b.classList.add('tried'), Q.wrong(b, 'a_who'))), W.ANIMALS[k][0]); b.prepend(img(k, null)); });
        Q = ask(r.say, solved, alive, () => [at[r.a]]);
      }
      return Q;
    },

    /* How Cold Is It? */
    thermo(r, solved, alive) {
      stage.append(kidBox); let Q;
      if (r.kind === 'compare') {
        tray.hidden = true;
        const at = r.temps.map(t => { const b = button('choice is-day', stage, S.label(t), () => t === r.right ? Q.right(b, 'is_' + t, () => S.byTemp(t)) : Q.wrong(b, r.cold ? 't_short' : 't_tall')); S.thermometer(b, t); el('b', 'temp', b).textContent = S.label(t); return b; });
        S.place('winter', 'none');
        Q = ask(r.say, solved, alive, () => [at[r.temps.indexOf(r.right)]]);
        return Q;
      }
      const live = r.kind !== 'read', th = S.thermometer(stage, live ? r.from : r.temp); th.box.classList.add('is-big');
      S.byTemp(live ? r.from : r.temp);
      if (!live) {
        const at = {}; r.options.forEach(t => { const b = at[t] = choice(S.label(t), 'number', () => t === r.temp ? Q.right(b, 'is_' + t) : (b.classList.add('tried'), Q.wrong(b, Math.abs(t) === Math.abs(r.temp) ? 't_sign' : 't_top'))); b.textContent = S.label(t); });
        Q = ask(r.say, solved, alive, () => [at[r.temp]]);
        return Q;
      }
      const tag = el('b', 'temp', th.box); let drag = false;
      const set = t => { if (!G.open || t < -20 || t > 30 || t === th.value) return; th.set(t); tag.textContent = S.label(t); S.byTemp(t); Snd.play('pop', 1 + t / 60); lightUp([]); };
      tag.textContent = S.label(r.from);
      th.box.addEventListener('pointerdown', e => { drag = true; th.box.setPointerCapture(e.pointerId); set(th.from(e.clientY)); });
      th.box.addEventListener('pointermove', e => { if (drag) set(th.from(e.clientY)); });
      ['pointerup', 'pointercancel'].forEach(k => th.box.addEventListener(k, () => { drag = false; }));
      const down = button('cc-btn is-plain is-round big', tray, 'Colder', () => set(th.value - 5)), up = button('cc-btn is-plain is-round big', tray, 'Warmer', () => set(th.value + 5));
      down.innerHTML = icon('down'); up.innerHTML = icon('up');
      const ok = button('cc-btn is-main big', tray, 'Check', () => {
        const t = th.value;
        if (t >= r.ok[0] && t <= r.ok[1]) Q.right(ok, r.yes); else Q.wrong(ok, t > r.ok[1] ? 't_down' : 't_up');
      });
      ok.innerHTML = icon('check');
      Q = ask(r.say, solved, alive, () => [th.value > r.ok[1] ? down : th.value < r.ok[0] ? up : ok]);
      return Q;
    },

    /* Snowflake Maker */
    flake(r, solved, alive) {
      stage.append(kidBox); let Q;
      const show = el('div', 'show is-flake', stage);
      if (r.kind === 'make') return makeFlake(show, solved, alive);
      const miss = r.kind === 'miss' ? Math.floor(Math.random() * 6) : -1, cv = S.flakeBox(show, r.arm, { miss });
      if (r.kind === 'count') {
        const count = async () => { for (let i = 0; i < 6; i++) { S.flake(cv, r.arm, { lit: i }); Snd.play('pop', 1 + i * .1); await wait(480); if (!alive() || !cv.isConnected) return; } S.flake(cv, r.arm, {}); };
        const at = {}; [4, 6, 8].forEach(n => { const b = at[n] = choice(String(n), 'number', () => n === 6 ? Q.right(b, 'f_six', count) : (b.classList.add('tried'), Q.wrong(b, 'f_again'), count())); b.textContent = n; });
        Q = ask(r.say, solved, alive, () => [at[6]]);
      } else {
        const at = r.options.map(a => { const b = choice('Snowflake arm', 'arm', () => L.same(a, r.arm) ? Q.right(b, 'f_fits', () => { S.flake(cv, r.arm, {}); if (!calm) cv.animate([{ rotate: '0deg' }, { rotate: '60deg' }], { duration: 900, easing: 'ease-in-out' }); }) : (b.classList.add('tried'), Q.wrong(b, 'f_not'))); S.flakeBox(b, a, { alone: true }, 260); return b; });
        Q = ask(r.say, solved, alive, () => [at[r.options.findIndex(a => L.same(a, r.arm))]]);
      }
      return Q;
    }
  };

  function makeFlake(show, solved, alive) {
    const f = { arm: [], c: 'ice' }, cv = S.flakeBox(show, f, {}), places = [.5, .92, .7, .3]; let ending = false;
    const draw = () => { S.flake(cv, f, {}); if (!calm) cv.animate([{ scale: .94 }, { scale: 1 }], { duration: 220 }); };
    const shelf = el('div', 'shelf', tray), tools = el('div', 'tools', tray);
    L.SHAPES.forEach(k => {
      const b = button('choice arm is-piece', shelf, 'Add a ' + k, () => {
        if (ending) return;
        if (f.arm.length === 4) f.arm.shift();
        const p = places.find(q => !f.arm.some(a => a.p === q)); f.arm.push({ k, p }); Snd.play('pop', .9 + p * .4); draw(); ok.classList.add('is-ready');
      });
      S.flakeBox(b, [{ k, p: .62 }], { alone: true }, 180);
    });
    Object.entries(S.PAINT).forEach(([c, hex]) => { button('dab', tools, 'Colour', () => { if (ending) return; f.c = c; Snd.play('pop'); draw(); }).style.setProperty('--dab', hex); });
    button('cc-btn is-plain is-round', tools, 'Take the last one off', () => { if (ending || !f.arm.length) return; f.arm.pop(); Snd.play('pop', .7); draw(); }).innerHTML = icon('undo');
    const ok = button('cc-btn is-main', tools, 'Done', async () => {
      if (ending) return;
      if (!f.arm.length) { say('f_first'); return; }
      ending = true; P.state.flakes = [f, ...P.state.flakes].slice(0, 8); P.save();
      S.flakes(P.state.flakes); Snd.play('win'); confetti(cv); kid.play('dance', 5);
      if (!calm) cv.animate([{ rotate: '0deg', scale: 1 }, { rotate: '360deg', scale: 1.12 }, { rotate: '720deg', scale: 1 }], { duration: 4000, easing: 'ease-in-out' });
      await Promise.all([say('f_done'), wait(3600)]); if (alive()) solved();
    });
    ok.innerHTML = icon('check');
    return { again() { G.open = true; return say('f_make'); }, stop() {} };
  }

  /* ---------- the end, with something new for the snow friend ---------- */
  let endKid = null;
  async function finish(trip) {
    G.view = null; $('play').hidden = true;
    const stars = G.misses <= 1 ? 3 : G.misses <= 5 ? 2 : 1, won = P.finish(P.band, G.id, stars, G.misses), st = P.state, alive = () => G.trip === trip;
    const isNew = !st.stage; if (isNew) { st.stage = 1; P.save(); }
    const done = Crab.line('done', W.LINES.done); $('endTitle').textContent = done;
    $('stars').innerHTML = ''; $('stars').setAttribute('aria-label', stars + ' of 3 stars');
    for (let i = 0; i < 3; i++) {
      const d = el('div', '', $('stars')); d.append(ClayShapes.piece({ shape: 'star', w: innerHeight < 480 ? 44 : 72, color: i < stars ? 'yellow' : 'sand', dent: i >= stars }));
      if (i < stars && !calm) d.animate([{ scale: 0, rotate: '-60deg' }, { scale: 1.25, offset: .7 }, { scale: 1, rotate: '0deg' }], { duration: 420, delay: 300 + i * 260, fill: 'backwards' });
    }
    const badges = list => list.forEach(b => { const s = el('span', '', $('won')); el('i', 'cc-coin', s).textContent = b.em; s.append(b.name); });
    $('won').innerHTML = ''; badges(won);
    S.place('winter', 'snow'); S.friend($('endFriend'), st.friend);
    const cat = S.CATS[st.stage - 1], gifts = $('gifts'); gifts.innerHTML = '';
    let picked = false;
    if (cat) [0, 1, 2].forEach(i => {
      const b = button('choice gift', gifts, 'Choice ' + (i + 1), async () => {
        if (picked) return; picked = true;
        st.friend[cat] = i; st.stage++; P.save();
        [...gifts.children].forEach(c => c.classList.add(c === b ? 'got' : 'tried'));
        S.friend($('endFriend'), st.friend); Snd.play('pop'); confetti($('endFriend')); pop($('endFriend').firstChild, 'cc-squish');
        if (st.stage > S.CATS.length) { const more = P.award('snow_friend'); badges(more); Snd.play('win'); await Crab.say([W.LINES.n_done, more.length && W.LINES.badge]); }
      });
      S.partIcon(cat, i, b);
    });
    $('end').hidden = false; endHost.set('still');
    endKid = endKid || S.kid($('endKid'), S.warm()); endKid.play('cheer', 4);
    $('endNext').focus({ preventScroll: true });
    Snd.play('win');
    await wait(1000); if (!alive() || picked) return;
    await Crab.say([done, won.length ? W.LINES.badge : stars === 3 && W.LINES.threestars, isNew && W.LINES.n_start, cat && W.LINES.n_pick]);
    if (!alive() || picked || !P.state.sound) return;
    Snd.duck(true); await Crab.say({ fact: L.pick(W.ENDS[G.id]) }); Snd.duck(false);
  }

  /* ---------- dressing up the snow friend, any time ---------- */
  function dress() {
    const st = P.state, box = $('closet'); box.innerHTML = ''; $('dress').hidden = false;
    S.friend($('dressFriend'), st.friend);
    S.CATS.slice(0, st.stage - 1).forEach(cat => {
      const row = el('div', 'row', box);
      [0, 1, 2].forEach(i => {
        const b = button('choice gift', row, cat + ' ' + (i + 1), () => { st.friend[cat] = i; P.save(); Snd.play('pop'); S.friend($('dressFriend'), st.friend); [...row.children].forEach((c, k) => c.classList.toggle('got', k === i)); });
        b.classList.toggle('got', st.friend[cat] === i); S.partIcon(cat, i, b);
      });
    });
    $('dressDone').focus({ preventScroll: true });
    Crab.say(W.LINES.n_dress);
  }
  $('homeFriend').addEventListener('click', () => { Snd.unlock(); Snd.play('pop'); dress(); });
  $('dressDone').addEventListener('click', home);

  /* ---------- start screen ---------- */
  const PICS = { bundle: ['var(--clay-pink)', 'coat'], sled: ['var(--clay-butter)', 'toboggan'], melt: ['var(--clay-orange)', 'popsicle'], animals: ['var(--clay-mint)', 'harewhite'], thermo: ['var(--clay-lilac)', null], flake: ['var(--clay-blue)', null] };
  let homeKid = null;
  function home() {
    halt();
    $('play').hidden = $('end').hidden = $('dress').hidden = true; $('home').hidden = false;
    S.place('winter', 'snow');
    document.querySelectorAll('[data-band]').forEach(b => b.setAttribute('aria-pressed', b.dataset.band === P.band));
    const box = $('stations'); box.innerHTML = '';
    P.STATIONS.forEach(id => {
      const b = el('button', 'station cc-card cc-pop', box), pic = el('div', 'pic', b), n = P.done(P.band, id); b.type = 'button';
      pic.style.setProperty('--ground', PICS[id][0]); b.append(W.LINES['s_' + id].replace('!', ''));
      const d = el('div', 'dots', b); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${n} of 4 levels finished`); d.innerHTML = [0, 1, 2, 3].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      if (PICS[id][1]) img(PICS[id][1], pic); else if (id === 'thermo') S.thermometer(pic, 5, { numbers: false }); else S.flakeBox(pic, [{ k: 'twig', p: .5 }, { k: 'diamond', p: .92 }], {}, 300);
      b.addEventListener('click', () => { Snd.unlock(); Snd.play('pop'); start(id); });
    });
    homeKid = homeKid || S.kid($('homeKid'), S.warm()); homeKid.play('wave', 2.4);
    $('homeFriend').hidden = !P.state.stage; if (P.state.stage) S.friend($('homeFriend'), P.state.friend);
    if (window.Buddy && Buddy.card && !home.asked) { home.asked = true; Buddy.card('#ages'); }
  }

  /* ---------- buttons ---------- */
  function toggles() {
    const on = P.state.sound; Snd.muted = !on; Snd.music(on);
    document.querySelectorAll('[data-toggle]').forEach(b => { b.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute'); b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); });
  }
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => { P.state.sound = !P.state.sound; P.save(); Snd.unlock(); toggles(); if (!P.state.sound) Crab.hush(); }));
  document.querySelectorAll('[data-band]').forEach(b => b.addEventListener('click', () => { P.band = b.dataset.band; Snd.unlock(); Snd.play('pop'); home(); }));
  ['pointerup', 'keydown'].forEach(t => document.addEventListener(t, () => Snd.unlock(), true));
  $('leave').addEventListener('click', home); $('endHome').addEventListener('click', home);
  $('endAgain').addEventListener('click', () => start(G.id));
  $('endNext').addEventListener('click', () => start(P.STATIONS[(P.STATIONS.indexOf(G.id) + 1) % P.STATIONS.length]));
  $('say').addEventListener('click', () => { if (G.view && G.open) G.view.again(); });
  S.flakes(P.state.flakes); toggles(); home();
  window.SnowDay = { G, start, home, VIEWS };
})();
