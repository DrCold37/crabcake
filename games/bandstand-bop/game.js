/* Bandstand Bop: six music activities. No timer, no lives, nothing to read, and every sound can be seen. */
(() => {
  const L = BopLevels, W = BopWords, P = BopProgress, $ = id => document.getElementById(id), now = Sound.now;
  const ROUNDS = 5, ART = '/assets/bandstand-bop/';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // One colour for every note, the same all through the game
  const COLOUR = { C: '#f2695c', D: '#ffa04d', E: '#ffd54a', F: '#7ccf6b', G: '#4fb7ea', A: '#a583e6', c: '#f58ab4' };
  const DRUMS = [0, 200, 85]; // degrees to turn the red drum's colour: red, blue, green

  const el = (tag, cls, parent, css) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (css) Object.entries(css).forEach(([k, v]) => k[0] === '-' ? e.style.setProperty(k, v) : e.style[k] = v);
    if (parent) parent.append(e);
    return e;
  };
  const img = (name, parent, cls = '') => { const i = el('img', cls, parent); i.src = ART + name + '.webp?v=1'; i.alt = ''; i.draggable = false; return i; };
  const icon = name => `<svg class="ico"><use href="#i-${name}"/></svg>`;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const move = (node, frames, opts) => node.animate(frames, { easing: 'cubic-bezier(.3,.9,.4,1)', ...opts, duration: calm ? 1 : opts.duration }).finished.catch(() => {});
  const pop = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); setTimeout(() => node.classList.remove(cls), 500); };
  const see = () => P.state.see || !P.state.sound;
  const colourOf = midi => COLOUR['CCDDEFFGGAAA'[midi % 12]];

  /* A tap counts from the moment the finger lands. Enter, the space bar and switches work too. */
  function press(node, fn) {
    let last = -1e9;
    node.addEventListener('pointerdown', e => { if (e.button) return; last = performance.now(); fn(e.timeStamp && Math.abs(e.timeStamp - last) < 400 ? e.timeStamp / 1000 : last / 1000, e); });
    node.addEventListener('click', e => { if (performance.now() - last > 700) fn(now(), e); });
  }

  /* ---------- the crab ---------- */
  function crab(node) {
    const i = el('img', '', node); i.alt = '';
    return { node, img: i, set(m) { i.src = Crab.art(m); }, nod() { if (!calm) node.animate([{ translate: '0 0' }, { translate: '0 7%' }, { translate: '0 0' }], { duration: 220 }); } };
  }

  /* ---------- pictures that move with the sound ---------- */
  const HOW = { // how each instrument is played
    hit: [{ transform: 'none' }, { transform: 'scale(1.06,.88)', offset: .25 }, { transform: 'none' }],
    shake: [{ transform: 'none' }, { transform: 'rotate(-16deg)', offset: .25 }, { transform: 'rotate(14deg)', offset: .6 }, { transform: 'none' }],
    press: [{ transform: 'none' }, { transform: 'translateY(5%) scaleY(.96)', offset: .3 }, { transform: 'none' }],
    pluck: [{ transform: 'none' }, { transform: 'rotate(5deg)', offset: .15 }, { transform: 'rotate(-3deg)', offset: .4 }, { transform: 'rotate(2deg)', offset: .7 }, { transform: 'none' }],
    bow: [{ transform: 'none' }, { transform: 'translateX(-9%) rotate(-4deg)', offset: .4 }, { transform: 'translateX(5%)', offset: .8 }, { transform: 'none' }],
    blow: [{ transform: 'none' }, { transform: 'scale(1.12)', offset: .4 }, { transform: 'none' }]
  };
  const sway = (node, how, seconds = .3) => { if (!calm) node.animate(HOW[how], { duration: seconds * 1000, easing: 'ease-out' }); else flash(node); };
  const flash = node => { node.classList.add('lit'); setTimeout(() => node.classList.remove('lit'), 180); };
  function ring(node, colour = '#fff') { // a wave of sound, for everybody who listens with their eyes
    if (calm) return flash(node);
    const r = el('i', 'ring', node); r.style.borderColor = colour;
    r.animate([{ transform: 'scale(.55)', opacity: .95 }, { transform: 'scale(1.35)', opacity: 0 }], { duration: 480, easing: 'ease-out' }).finished.then(() => r.remove(), () => r.remove());
  }
  function confetti(node) {
    if (calm) return;
    const b = node.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    ['red', 'yellow', 'blue', 'green', 'purple', 'orange', 'pink', 'mint'].forEach((c, i) => {
      const a = i / 8 * 6.28 + Math.random() * .5, d = 60 + Math.random() * 70, p = el('div', 'bit', document.body);
      p.append(ClayShapes.piece({ shape: ['circle', 'star', 'heart', 'star'][i % 4], w: 18, color: c }));
      move(p, [{ transform: `translate(${x - 9}px,${y - 9}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) rotate(${200 - i * 50}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${x + Math.cos(a) * d * 1.2}px,${y + Math.sin(a) * d + 90}px) rotate(${360 - i * 90}deg)`, opacity: 0 }], { duration: 950, easing: 'ease-out' }).then(() => p.remove());
    });
  }
  function drum(parent, hue = 0) { const d = el('div', 'drum', parent), i = img('drum', d); if (hue) i.style.filter = `hue-rotate(${hue}deg)`; return d; }
  const thump = d => { sway(d.querySelector('img'), 'hit', .22); ring(d); };
  /* Coloured balls that sit higher when the note is higher */
  function ladder(parent, tune, cls = '') {
    const box = el('div', 'ladder ' + cls, parent), lo = Math.min(...tune), hi = Math.max(...tune), span = Math.max(hi - lo, 1);
    return { box, balls: tune.map((m, i) => el('i', 'ball', box, { left: (i + .5) / tune.length * 100 + '%', bottom: 12 + (hi === lo ? .5 : (m - lo) / span) * 64 + '%', '--ball': colourOf(m) })) };
  }

  /* ---------- state and talk ---------- */
  const G = { open: false, trip: 0, id: '', level: 1, round: 0, misses: 0, here: 0, view: null };
  const stage = $('stage'), tray = $('tray'), host = crab($('crab')), endHost = crab($('endCrab'));
  const kid = BopPlayer(el('div', 'kid-box')); kid.box.dataset.crabClear = '';
  let busy = false; // music is sounding or the child is playing: the crab keeps quiet
  Crab.GAMES.band = W.CAPTAIN;
  Crab.setup({
    game: 'band', voice: 'band', muted: () => !P.state.sound,
    seat: () => !$('play').hidden ? host.img : !$('end').hidden ? endHost.img : null,
    playing: () => $('play').hidden ? !$('home').hidden : G.open && !busy
  });
  host.set('still'); endHost.set('still');

  const tell = (text, finley = false) => { $('say').textContent = text; $('say').classList.toggle('is-fact', finley); };
  // Say a line and show it. Without sound it stays a moment, so there is time to look.
  async function say(key, text = W.LINES[key]) {
    tell(text);
    if (!P.state.sound) { await wait(1500); return; }
    await Crab.say(text);
  }
  async function praise(key) {
    const text = key ? W.LINES[key] : Crab.line('right');
    kid.act('cheer', 1.8); await say(key, text);
  }
  async function fact(text) { // Finley reads it; a tap skips the rest
    tell(text, true);
    const skip = new Promise(r => stage.addEventListener('pointerdown', () => { Crab.hush(); r(); }, { once: true }));
    await Promise.race([skip, P.state.sound ? Crab.say({ fact: text }) : (Crab.say({ fact: text }), wait(4500))]);
  }
  const lightUp = nodes => { document.querySelectorAll('.glow').forEach(n => n.classList.remove('glow')); nodes.forEach(n => n && n.classList.add('glow')); };
  function pips(n) {
    const box = $('pips'); if (box.children.length !== n) box.innerHTML = '<i></i>'.repeat(n);
    [...box.children].forEach((d, i) => { d.className = i < G.round ? 'on' : i === G.round ? 'now' : ''; });
    box.setAttribute('aria-label', `${Math.min(G.round + 1, n)} of ${n}`); box.hidden = n < 2; box.classList.toggle('is-many', n > 5);
  }
  function clear(cls) { stage.innerHTML = ''; tray.innerHTML = ''; stage.className = 'stage v-' + cls; tray.className = 'tray t-' + cls; tray.hidden = false; kid.rest(); }

  /* ---------- one show ---------- */
  function halt() { G.trip++; G.open = false; busy = false; if (G.view) G.view.stop(); G.view = null; Sound.stopAll(); Crab.hush(); }
  async function start(id) {
    halt();
    const trip = G.trip;
    Object.assign(G, { id, level: P.level(P.band, id), round: 0, misses: 0 });
    $('home').hidden = true; $('end').hidden = true; $('play').hidden = false;
    const whole = id === 'song' || id === 'tune';
    for (G.round = 0; G.round < (whole ? 1 : ROUNDS); G.round++) {
      G.here = 0; lightUp([]); clear(id); host.set('still');
      if (!whole) pips(ROUNDS);
      let done; const solved = new Promise(r => { done = r; });
      G.view = VIEWS[id](whole ? null : L.make[id](G.level, G.round), done, () => G.trip === trip);
      stage.prepend(kid.box); if (G.view.seat) G.view.seat(kid.box);
      if (!calm) move(stage, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350 });
      G.view.again(true);
      await solved; if (G.trip !== trip) return;
      G.open = false; busy = false; G.view.stop(); lightUp([]);
      await wait(350); if (G.trip !== trip) return;
    }
    finish(trip);
  }

  /* ---------- questions with a sound: used by three activities ----------
     v.ask       the line that asks          v.sound(run, T)   play it from T, return when it ends
     v.reset()   before it plays again       v.reveal()        show the answer
     v.answer    the button(s) that are right */
  function quiz(v, solved, alive) {
    let turn = 0, run = null;
    const ok = me => me === turn && alive();
    const replay = el('button', 'cc-btn is-second is-round again', stage); replay.type = 'button'; replay.innerHTML = icon('sound'); replay.setAttribute('aria-label', 'Listen again');
    press(replay, () => { if (G.open) again(false); });
    async function again(ask) {
      const me = ++turn; stop(); if (v.reset) v.reset();
      if (ask) { G.open = false; await say(v.ask); if (!ok(me)) return; }
      G.open = false; busy = true; run = Sound.run();
      const T = now() + .5, end = v.sound(run, T);
      run.cue(T, () => { G.open = true; }); // no answers before there is something to hear
      run.cue(end, () => { busy = false; kid.rest(); });
    }
    const stop = () => { if (run) run.stop(); run = null; busy = false; };
    return {
      again, stop: () => { turn++; stop(); },
      async wrong(b, first) { // first: something to say or do before "listen again"
        const me = ++turn; stop(); G.open = false; G.misses++; G.here++;
        Sound.play('wrong'); pop(b, 'cc-shake'); b.classList.add('tried'); kid.act('oops', 1.2);
        if (first) { await first(() => ok(me)); if (!ok(me)) return; }
        const help = G.here >= 2;
        if (help) lightUp([].concat(v.answer()));
        await say(help ? 'glowing' : first ? 'again' : L.pick(['another', 'more', 'close'])); if (!ok(me)) return;
        b.classList.remove('tried'); again(false);
      },
      async right(b, key, after) {
        const me = ++turn; stop(); G.open = false; lightUp([]);
        Sound.play('right'); pop(b, 'cc-squish'); confetti(b); if (v.reveal) v.reveal();
        await praise(key); if (!ok(me)) return;
        if (after) { await after(); if (!ok(me)) return; }
        await wait(500); if (ok(me)) solved();
      }
    };
  }
  function choice(label, cls = '') {
    const b = el('button', 'choice ' + cls, tray); b.type = 'button'; b.setAttribute('aria-label', label);
    return b;
  }

  const VIEWS = {
    /* ---------- Drum Echo ---------- */
    echo(q, solved, alive) {
      const spb = 60 / q.bpm, n = q.beats.length, targets = [], owner = [], young = P.band === 'band_1';
      q.beats.forEach((b, i) => { for (let k = 0; k < b; k++) { targets.push((i + k / 2) * spb); owner.push(i); } });
      const lane = el('div', 'lane' + (n > 4 ? ' is-long' : ''), stage);
      lane.setAttribute('role', 'img'); lane.setAttribute('aria-label', q.beats.map(b => ['rest', 'tap', 'two quick taps'][b]).join(', '));
      const tiles = q.beats.map(b => {
        const t = el('div', 'beat', lane), d = el('div', 'dots-in', t);
        if (!b) d.innerHTML = '<svg class="ico hush"><use href="#i-hush"/></svg>'; else for (let k = 0; k < b; k++) el('i', 'ball', d);
        el('b', '', t).textContent = ['shh', 'ta', 'ti-ti'][b];
        return t;
      });
      const pad = el('button', 'pad', stage); pad.type = 'button'; pad.setAttribute('aria-label', 'Drum');
      const d = drum(pad), count = el('div', 'count', stage);
      let turn = 0, run = null, taps = [], from = 0, listening = false, helped = 0;
      const ok = me => me === turn && alive();
      tray.hidden = true;

      function tap(t) {
        Sound.play('drum'); kid.hit(); thump(d);
        if (!listening) return;
        taps.push(t); busy = true;
      }
      press(stage, (t, e) => { if (!e.target.closest('.again')) tap(t); });
      const keys = e => { if (e.code === 'Space' && !e.repeat && !$('play').hidden && document.activeElement !== pad) { e.preventDefault(); tap(e.timeStamp / 1000); } };
      addEventListener('keydown', keys);

      // Did these taps have the shape of the rhythm? Starting late, or a little fast or slow, is fine.
      function fits(t, want) {
        const m = want.length; if (t.length !== m) return false;
        if (m === 1) return true;
        const mt = t.reduce((a, c) => a + c) / m, mw = want.reduce((a, c) => a + c) / m;
        let top = 0, low = 0;
        want.forEach((w, i) => { top += (w - mw) * (t[i] - mt); low += (w - mw) ** 2; });
        const pace = top / low, gap = Math.min(...want.slice(1).map((w, i) => w - want[i]));
        if (pace < (young ? .68 : .8) || pace > (young ? 1.45 : 1.25)) return false;
        const slack = Math.min(gap * .45, young ? .25 : .17);
        return want.every((w, i) => Math.abs(t[i] - (mt + pace * (w - mw))) < slack);
      }
      function good() {
        const mine = taps.filter(t => t > from - spb * .5);
        return [mine, taps].some(t => {
          if (fits(t, targets)) return true;
          if (!young || targets.length < 4) return false; // the youngest may drop or add one tap
          return t.length === targets.length - 1 ? targets.some((x, i) => fits(t, targets.filter((y, j) => j !== i)))
            : t.length === targets.length + 1 && t.some((x, i) => fits(t.filter((y, j) => j !== i), targets));
        });
      }
      function mark(all) {
        const lag = P.state.lag, near = Math.min(.3 * spb, .22), hit = targets.map(w => all || taps.some(t => Math.abs(t - from - w - lag) < near));
        tiles.forEach((t, i) => t.classList.add(owner.every((o, k) => o !== i || hit[k]) ? 'good' : 'missed'));
      }
      function learn() { // how late this child's taps arrive on this device
        const off = taps.length === targets.length ? taps.map((t, i) => t - from - targets[i]).sort((a, b) => a - b)[taps.length >> 1] : null;
        if (off !== null && Math.abs(off) < .3) { P.state.lag = +(P.state.lag * .7 + off * .3).toFixed(3); P.save(); }
      }
      const beats = (T, k, fn) => { for (let i = 0; i < k; i++) run.cue(T + i * spb, () => fn(i)); };
      const light = i => tiles.forEach((t, k) => t.classList.toggle('now', k === i));
      function stop() { if (run) run.stop(); run = null; listening = false; busy = false; light(-1); count.textContent = ''; }

      async function again(ask) {
        const me = ++turn; stop(); G.open = false; taps = [];
        tiles.forEach(t => t.classList.remove('good', 'missed'));
        const help = G.here >= 2;
        await say(help ? 'together' : ask === true && G.round === 0 ? 'echo' : 'listen'); if (!ok(me)) return;
        run = Sound.run(); busy = true;
        if (!help) {
          const T = now() + .6;
          kid.beat(T, spb); beats(T, n, light);
          targets.forEach(t => { run.note(T + t, 'drum'); run.cue(T + t, () => { host.nod(); thump(d); }); });
          await new Promise(r => run.cue(T + n * spb, r)); if (!ok(me)) return;
          light(-1); kid.rest();
          await say('yourturn'); if (!ok(me)) return;
        }
        // count in, then the child's turn. The beat goes on softly, to hear and to see.
        const T = now() + .5; from = T + 4 * spb; listening = true; G.open = true; busy = true;
        beats(T, 4, i => { count.textContent = i + 1; pop(count, 'cc-squish'); ring(count); });
        const bars = 3 * n;
        for (let i = 0; i < 4 + bars; i++) run.note(T + i * spb, 'tick', i < 4 ? 0 : 72, i < 4 ? .9 : .35);
        run.cue(from, () => { count.textContent = ''; });
        if (help) targets.forEach(t => { run.note(from + t, 'drum', 0, .55); run.cue(from + t, () => { ring(d, '#ffe27a'); host.nod(); }); });
        beats(from, bars, i => light(i % n));
        for (let i = 1; i < 4 + bars; i++) run.cue(T + (i + .6) * spb, t => {
          if (!ok(me) || !taps.length) { if (i === 3 + bars && ok(me)) again(false); return; } // nobody played: once more
          const quiet = t - taps[taps.length - 1] > spb * 1.05, over = t > from + n * spb;
          if ((good() && quiet) || (over && (quiet || t > from + 2 * n * spb))) judge(me);
        });
      }
      async function judge(me) {
        const right = good(); stop(); G.open = false;
        if (right || (G.here >= 2 && (taps.length >= targets.length / 2 || ++helped > 1))) {
          turn++; me = turn; if (right) learn();
          mark(right); lightUp([]); Sound.play('right'); confetti(pad); await praise();
          if (ok(me)) solved();
          return;
        }
        mark(false); G.misses++; G.here++; kid.act('oops', 1.2); Sound.play('wrong');
        await say('close'); await wait(300); if (ok(me)) again(false);
      }
      return { again, stop() { turn++; stop(); removeEventListener('keydown', keys); }, seat(box) { pad.prepend(box); } };
    },

    /* ---------- Mystery Music ---------- */
    who(q, solved, alive) {
      const box = el('div', 'theatre', stage), cloth = img('curtain', box, 'cloth'), shade = el('div', 'shades', box), out = el('div', 'shown', box);
      const need = q.need || q.play.length, got = [];
      const shades = q.play.map(k => img(k, shade)), buttons = {};
      const waves = el('div', 'waves', box);
      q.choices.forEach(k => {
        const b = buttons[k] = choice(W.NAMES[k]); img(k, b); el('b', '', b).textContent = W.NAMES[k];
        press(b, () => { if (G.open && !got.includes(k)) answer(k); });
      });
      const SPB = .46;
      function perform(run, T, k, node, vol = 1) {
        const it = L.INSTRUMENTS[k];
        L.TUNES[it.tune].forEach(([beat, up = 0, len = 0]) => {
          run.note(T + beat * SPB, k, it.low ? it.low + up : 0, vol, len * SPB);
          run.cue(T + beat * SPB, () => { sway(node, it.how, len ? len * SPB : .28); ring(waves, '#fff'); if (!q.together) sway(cloth, 'hit', .25); });
        });
        return T + 4 * SPB;
      }
      const v = {
        ask: q.ask, answer: () => q.ask === 'both' ? q.play.filter(k => !got.includes(k)).map(k => buttons[k]) : buttons[q.play[got.length]],
        sound(run, T) {
          shade.classList.toggle('on', see());
          if (q.together) { shades.forEach(s => s.classList.add('on')); return Math.max(...q.play.map((k, i) => perform(run, T, k, shades[i], .8))); }
          q.play.forEach((k, i) => {
            const at = T + i * 5 * SPB;
            run.cue(at - .1, () => shades.forEach((s, j) => s.classList.toggle('on', i === j)));
            perform(run, at, k, shades[i]);
          });
          return T + (q.play.length * 5 - 1) * SPB;
        },
        reveal() { shade.classList.remove('on'); box.classList.add('open'); }
      };
      const Q = quiz(v, solved, alive);
      function answer(k) {
        const b = buttons[k], want = q.ask === 'both' ? q.play.filter(x => !got.includes(x)) : [q.play[got.length]];
        if (!want.includes(k)) return Q.wrong(b, async ok => { // hear what that one sounds like
          await say('no_' + k); if (!ok()) return;
          const run = Sound.run(), pic = b.querySelector('img'), end = perform(run, now() + .4, k, pic);
          await new Promise(r => run.cue(end, r)); run.stop();
        });
        got.push(k); img(k, out); b.classList.add('got');
        if (q.play.length > 1 && need > 1) el('span', 'num', b).textContent = q.ask === 'both' ? '✓' : got.length;
        if (got.length < need) { Sound.play('pop'); pop(b, 'cc-squish'); return; }
        const tells = G.round % 2 ? W.FACTS[k] : null; // Finley has something to add every other time
        Q.right(b, q.play.length === 1 ? 'is_' + k : null, tells && (() => fact(tells)));
      }
      return { again: a => { got.length = 0; Object.values(buttons).forEach(b => { b.classList.remove('got'); b.querySelectorAll('.num').forEach(x => x.remove()); }); out.innerHTML = ''; return Q.again(a); }, stop: Q.stop, refresh() { shade.classList.toggle('on', see()); } };
    },

    /* ---------- High and Low ---------- */
    high(q, solved, alive) {
      const show = el('div', 'show', stage), notes = q.pair || q.tune, spb = q.ask === 'highlow' ? .5 : .55, lad = ladder(show, q.ask === 'highlow' ? [40, 96] : notes, q.ask);
      let buttons = [], known = false;
      if (q.ask === 'highlow') { // one big ball between the bird in the sky and the bear on the ground
        lad.balls.forEach(b => b.remove());
        lad.balls = notes.map((m, i) => el('i', 'ball', lad.box, { left: 50 + (i - 1) * 26 + '%', bottom: (q.right === 'bird' ? 76 : 12) + '%', '--ball': colourOf(m) }));
        q.choices.forEach(k => { const b = choice(k); img(k, b); b.id_ = k; buttons.push(b); });
      } else if (q.pair) q.pair.forEach((m, i) => { const b = choice('Sound ' + (i + 1), 'is-sound'); el('i', 'ball big', b); el('b', '', b).textContent = i + 1; b.id_ = i; buttons.push(b); });
      else q.cards.forEach((c, i) => {
        const b = choice('Picture ' + (i + 1), 'is-path'), lo = Math.min(...c.at), hi = Math.max(...c.at), n = c.at.length;
        const pt = c.at.map((y, k) => [12 + k * 76 / (n - 1), hi === lo ? 35 : 58 - (y - lo) / (hi - lo) * 46]);
        b.innerHTML = `<svg viewBox="0 0 100 70" aria-hidden="true"><polyline points="${pt.join(' ')}"/>${pt.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="8.5"/><circle class="shine" cx="${p[0] - 2.5}" cy="${p[1] - 3}" r="2.4"/>`).join('')}</svg>`;
        b.id_ = c.id; buttons.push(b);
      });
      buttons.forEach(b => press(b, () => { if (!G.open) return; if (b.id_ === q.right) Q.right(b, q.ask === 'highlow' ? q.right : null); else Q.wrong(b); }));
      const v = {
        ask: q.ask, answer: () => buttons.find(b => b.id_ === q.right),
        reset() { lad.box.classList.toggle('seen', known || see()); lad.balls.forEach(b => b.classList.remove('on')); },
        sound(run, T) {
          const gap = q.pair ? 1.1 : spb;
          kid.beat(T, gap);
          notes.forEach((m, i) => {
            run.note(T + i * gap, q.voice, m, 1, q.pair ? .95 : 0);
            run.cue(T + i * gap, () => { lad.balls[i].classList.add('on'); ring(q.pair ? buttons[i] : waves, '#fff'); if (q.pair) sway(buttons[i].querySelector('.ball'), 'blow', .5); });
          });
          return T + notes.length * gap + .2;
        },
        reveal() { known = true; lad.box.classList.add('seen'); lad.balls.forEach(b => b.classList.add('on')); }
      };
      const waves = el('div', 'waves', show);
      const Q = quiz(v, solved, alive);
      return { again: Q.again, stop: Q.stop, refresh() { lad.box.classList.toggle('seen', known || see()); } };
    },

    /* ---------- Fast and Slow ---------- */
    fast(q, solved, alive) {
      const many = q.bpms, show = many ? null : el('div', 'show', stage), buttons = [];
      if (many) stage.classList.add('v-many');
      let ask = q.ask;
      if (q.ask === 'change' && q.choices.length > 2) ask = 'change3';
      if (many && many.length === 2) ask += '2';
      const drums = many ? many.map((b, i) => {
        const c = choice('Drum ' + (i + 1), 'is-drum'); buttons.push(c); c.id_ = i; return drum(c, DRUMS[i]);
      }) : [drum(show)];
      if (q.ask === 'animal') q.choices.forEach(k => { const b = choice(k); img(k, b); b.id_ = k; buttons.push(b); });
      if (q.ask === 'change') q.choices.forEach(k => {
        const b = choice({ faster: 'Getting faster', slower: 'Getting slower', same: 'Staying the same' }[k], 'is-change'); b.id_ = k; buttons.push(b);
        const pair = { faster: ['turtle', 'rabbit'], slower: ['rabbit', 'turtle'], same: ['dog', 'dog'] }[k];
        img(pair[0], b); el('span', '', b).innerHTML = icon('next'); img(pair[1], b);
      });
      buttons.forEach(b => press(b, () => { if (!G.open) return; if (b.id_ === q.right) Q.right(b, many ? null : q.right); else Q.wrong(b); }));
      const v = {
        ask, answer: () => buttons.find(b => b.id_ === q.right),
        sound(run, T) {
          const at = (t, i) => { run.note(t, 'drum'); run.cue(t, () => thump(drums[i])); };
          if (many) {
            let t = T;
            many.forEach((bpm, i) => { const s = 60 / bpm, n = Math.max(4, Math.round(2.6 / s)); run.cue(t, () => kid.beat(now(), s)); for (let k = 0; k < n; k++) at(t + k * s, i); t += n * s + .75; });
            return t - .5;
          }
          if (q.ask === 'animal') { const s = 60 / q.bpm, n = Math.max(6, Math.round(4.6 / s)); kid.beat(T, s); for (let k = 0; k < n; k++) at(T + k * s, 0); return T + n * s; }
          let t = T; const n = 14;
          for (let k = 0; k < n; k++) { const s = 60 / (q.from * Math.pow(q.to / q.from, k / (n - 1))); at(t, 0); run.cue(t, () => kid.hit()); t += s; }
          return t;
        }
      };
      const Q = quiz(v, solved, alive);
      return { again: Q.again, stop: Q.stop };
    },

    /* ---------- Song Time ---------- */
    song(_, solved, alive) {
      const s = L.make.song(G.level), spb = 60 / s.bpm, strip = el('div', 'strip', stage), keys = {};
      const lo = Math.min(...s.bars.map(k => L.NOTE[k])), hi = Math.max(...s.bars.map(k => L.NOTE[k]));
      let turn = 0, run = null, line = 0, at = 0, timer = 0, balls = [], fumbled = false, jam = false;
      const ok = me => me === turn && alive();
      s.bars.forEach((k, i) => {
        const b = keys[k] = el('button', 'key', tray, { '--ball': COLOUR[k], height: 100 - i * (30 / (s.bars.length - 1)) + '%' }); b.type = 'button';
        el('b', '', b).textContent = k.toUpperCase(); b.setAttribute('aria-label', 'Note ' + k.toUpperCase());
        press(b, () => hit(k));
      });
      pips(s.lines.length);
      function draw() {
        strip.innerHTML = ''; const notes = s.lines[line], all = notes.reduce((a, n) => a + n.beats, 0); let x = 0;
        balls = notes.map(n => {
          const b = el('i', 'ball', strip, { left: (x + .5 * Math.min(1, n.beats)) / all * 100 + '%', bottom: (n.midi - lo) / (hi - lo) * 74 + '%', '--ball': COLOUR[n.key] }); x += n.beats;
          return b;
        });
        strip.style.setProperty('--n', Math.max(all, notes.length));
      }
      const strike = k => { const b = keys[k]; flash(b); ring(b); if (!calm) b.animate([{ translate: '0 0' }, { translate: '0 6px' }, { translate: '0 0' }], { duration: 160 }); };
      function play(T, notes, seen) { // a line, with the bars and balls lighting up in time
        let t = T;
        notes.forEach((n, i) => { run.note(t, 'xylophone', n.midi + 12); run.cue(t, () => { strike(n.key); if (seen) { balls[i].classList.add('on'); } }); t += n.beats * spb; });
        return t;
      }
      function ready() { // light the next note, straight away or after a little while
        clearTimeout(timer); lightUp([]);
        balls.forEach((b, i) => b.classList.toggle('next', i === at));
        const b = keys[s.lines[line][at].key], me = turn;
        if (!s.hide || fumbled) lightUp([b]); else timer = setTimeout(() => { if (ok(me) && G.open) lightUp([b]); }, 3500);
      }
      function hit(k) {
        if (!G.open && !jam) return;
        Sound.play('xylophone', L.NOTE[k] + 12); strike(k); kid.hit();
        if (jam) return;
        if (k !== s.lines[line][at].key) { if (!fumbled) { fumbled = true; G.misses++; } pop(keys[k], 'cc-shake'); ready(); return; }
        const b = balls[at]; b.classList.add('on'); pop(b, 'cc-squish'); fumbled = false; at++;
        if (at < balls.length) return ready();
        G.open = false; lightUp([]); clearTimeout(timer); Sound.play('right'); confetti(strip); G.round++; line++; const me = turn;
        kid.act('cheer', 1.1);
        pips(s.lines.length); wait(1100).then(() => { if (!ok(me)) return; if (line < s.lines.length) again(false); else concert(); });
      }
      function stop() { if (run) run.stop(); run = null; busy = false; jam = false; clearTimeout(timer); lightUp([]); }
      async function again(ask) {
        if (line >= s.lines.length) return concert();
        const me = ++turn; stop(); G.open = false; at = 0; fumbled = false; draw();
        if (ask === true && !line) { await say('song_' + s.id); if (!ok(me)) return; await say('songlisten'); if (!ok(me)) return; } else tell(W.LINES.songlisten);
        run = Sound.run(); busy = true;
        const T = now() + .5, end = play(T, s.lines[line], true); kid.beat(T, spb * (s.bar || 1));
        await new Promise(r => run.cue(end + .15, r)); if (!ok(me)) return;
        kid.rest(); balls.forEach(b => b.classList.remove('on')); busy = false;
        const key = s.hide ? 'songfind' : 'songlight';
        G.open = true; ready();
        if (!line) await say(key); else tell(W.LINES[key]);
      }
      async function concert() { // the whole song in time with a band; the child may join in
        const me = ++turn; stop(); G.open = false;
        await say('concert'); if (!ok(me)) return;
        run = Sound.run(); busy = true; jam = true;
        const T = now() + .7, bar = s.bar || 1; let t = T;
        s.lines.forEach((notes, i) => { run.cue(t - .05, () => { line = i; draw(); }); t = play(t, notes, true); });
        const beats = Math.round((t - T) / spb / bar);
        for (let i = 0; i < beats; i++) { run.note(T + i * spb * bar, i % 2 ? 'maracas' : 'drum', 0, i % 2 ? .4 : .5); run.cue(T + i * spb * bar, () => host.nod()); }
        kid.beat(T, spb * bar);
        await new Promise(r => run.cue(t + .2, r)); if (!ok(me)) return;
        line = s.lines.length; jam = false; Sound.play('cheer'); confetti(kid.box); await praise(); if (ok(me)) solved();
      }
      draw();
      return { again, stop() { turn++; stop(); } };
    },

    /* ---------- Tune Maker ---------- */
    tune(_, solved, alive) {
      const upright = matchMedia('(orientation: portrait)').matches, steps = L.STEPS(P.band), VOICES = ['xylophone', 'piano', 'guitar', 'violin', 'trumpet', 'flute'];
      const last = P.state.tunes.find(t => t.cells.length === steps);
      let cells = Array.from({ length: steps }, () => []), voice = 0, quick = false, run = null, turn = 0, step = -1, paint = null, live = false;
      pips(1);
      const grid = el('div', 'grid', stage, { '--cols': steps }), at = [];
      L.ROWS.forEach((m, r) => { for (let c = 0; c < steps; c++) {
        const b = el('button', 'cell' + (r === 6 ? ' is-drum' : ''), grid, { '--ball': r === 6 ? '#e2574b' : colourOf(m) }); b.type = 'button'; b.dataset.r = r; b.dataset.c = c;
        el('i', 'ball', b); (at[c] = at[c] || [])[r] = b;
        b.setAttribute('aria-label', `${r === 6 ? 'Drum' : 'Note ' + 'CAGEDC'[r]}, beat ${c + 1}`); b.setAttribute('aria-pressed', 'false');
      } });
      const length = () => (steps === 4 ? .56 : .32) * (quick ? .72 : 1.12);
      const sing = (r, T) => { const m = L.ROWS[r]; if (m === 'drum') run.note(T, 'drum', 0, .9); else run.note(T, VOICES[voice], m + (VOICES[voice] === 'xylophone' ? 12 : 0), .8, Math.max(.35, length() * 1.1)); };
      function set(r, c, on) {
        const i = cells[c].indexOf(r); if (on === (i >= 0)) return;
        on ? cells[c].push(r) : cells[c].splice(i, 1); show(r, c);
        if (on && !run) { const m = L.ROWS[r]; m === 'drum' ? Sound.play('drum') : Sound.play(VOICES[voice], m + (VOICES[voice] === 'xylophone' ? 12 : 0), .8, .5); kid.hit(); }
      }
      const show = (r, c) => { const on = cells[c].includes(r); at[c][r].classList.toggle('on', on); at[c][r].setAttribute('aria-pressed', on); };
      const showAll = () => cells.forEach((_, c) => L.ROWS.forEach((_, r) => show(r, c)));
      // tap a square, or slide over many
      grid.addEventListener('pointerdown', e => { const b = e.target.closest('.cell'); if (!b || live || e.button) return; try { grid.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ } paint = !cells[b.dataset.c].includes(+b.dataset.r); set(+b.dataset.r, +b.dataset.c, paint); });
      grid.addEventListener('pointermove', e => { if (paint === null) return; const n = document.elementFromPoint(e.clientX, e.clientY), b = n && n.closest('.cell'); if (b) set(+b.dataset.r, +b.dataset.c, paint); });
      ['pointerup', 'pointercancel'].forEach(t => grid.addEventListener(t, () => { paint = null; }));
      grid.addEventListener('keydown', e => { const b = e.target.closest('.cell'); if (b && !live && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); set(+b.dataset.r, +b.dataset.c, !cells[b.dataset.c].includes(+b.dataset.r)); } });

      const button = (cls, label, html, fn) => { const b = el('button', 'cc-btn is-round ' + cls, tools); b.type = 'button'; b.setAttribute('aria-label', label); b.innerHTML = html; b.addEventListener('click', () => { if (!live) fn(b); }); return b; };
      const tools = el('div', 'tools', tray);
      const go = button('is-second', 'Play', icon('play'), () => run ? stop() : loop());
      const pic = k => `<img src="${ART}${k}.webp?v=1" alt="">`;
      const inst = button('is-plain', 'Instrument', pic(VOICES[0]), b => { voice = (voice + 1) % VOICES.length; face(); if (!run) Sound.play(VOICES[voice], voice ? 64 : 76, .8, .6); });
      const pace = button('is-plain', 'Slow or fast', pic('turtle'), () => { quick = !quick; face(); Sound.play('pop'); if (run) loop(); });
      button('is-plain', 'Surprise tune', icon('dice'), () => { cells = L.surprise(steps); showAll(); if (!run) loop(); });
      button('is-plain', 'Clear', icon('clear'), () => { stop(); cells = cells.map(() => []); showAll(); Sound.play('wrong'); });
      function face() { inst.innerHTML = pic(VOICES[voice]); inst.setAttribute('aria-label', 'Instrument: ' + VOICES[voice]); pace.innerHTML = pic(quick ? 'rabbit' : 'turtle'); pace.setAttribute('aria-label', quick ? 'Fast' : 'Slow'); }
      const shelf = el('div', 'shelf', tray);
      function stock() { // the last tunes played on stage
        shelf.innerHTML = '';
        P.state.tunes.filter(t => t.cells.length === steps).slice(0, upright ? 2 : 3).forEach((t, i) => {
          const b = el('button', 'saved', shelf, { '--cols': steps }); b.type = 'button'; b.setAttribute('aria-label', 'Saved tune ' + (i + 1));
          L.ROWS.forEach((m, r) => { for (let c = 0; c < steps; c++) el('i', '', b, { background: t.cells[c].includes(r) ? r === 6 ? '#e2574b' : colourOf(m) : 'transparent' }); });
          b.addEventListener('click', () => { if (!live) { cells = t.cells.map(c => c.slice()); voice = t.voice; quick = t.quick; face(); showAll(); loop(); } });
        });
        const b = el('button', 'cc-btn show-it', shelf); b.type = 'button'; b.setAttribute('aria-label', 'Play it on stage'); b.innerHTML = pic('curtain') + icon('next');
        b.addEventListener('click', () => { if (!live) perform(); });
      }
      function stop() { if (run) run.stop(); run = null; busy = false; step = -1; at.flat().forEach(b => b.classList.remove('now')); go.innerHTML = icon('play'); go.setAttribute('aria-label', 'Play'); if (!live) kid.rest(); }
      function loop(times = Infinity) { // each step is handed over just before it sounds, so changes are heard straight away
        stop(); run = Sound.run(); busy = true; go.innerHTML = icon('stop'); go.setAttribute('aria-label', 'Stop');
        const len = length(), T = now() + .5, ahead = .2 + Sound.lag(), mine = run;
        kid.beat(T, steps === 4 ? len : len * 2);
        return new Promise(done => {
          (function queue(k) {
            const t = T + k * len, c = k % steps;
            if (k >= times * steps) { mine.cue(t + .3, done); return; }
            mine.cue(t - ahead, () => { cells[c].forEach(r => sing(r, t)); if (live && !cells.some(x => x.includes(6)) && c % 2 === 0) mine.note(t, 'maracas', 0, .35); queue(k + 1); });
            mine.cue(t, () => { step = c; at.forEach((col, i) => col.forEach((b, r) => { b.classList.toggle('now', i === c); if (i === c && cells[c].includes(r)) { ring(b); pop(b.firstChild, 'cc-squish'); } })); });
          })(0);
        });
      }
      async function perform() {
        if (!cells.some(c => c.length)) { await say('tunefirst'); return; }
        const me = ++turn; stop(); live = true; G.open = false; stage.prepend(kid.box); stage.classList.add('is-live'); tray.hidden = true;
        P.state.tunes = [{ cells: cells.map(c => c.slice()), voice, quick }, ...P.state.tunes.filter(t => JSON.stringify(t.cells) !== JSON.stringify(cells))].slice(0, 6); P.save();
        await say('stage'); if (me !== turn || !alive()) return;
        await loop(steps === 4 ? 4 : 3); if (me !== turn || !alive()) return;
        stop(); Sound.play('cheer'); confetti(kid.box); kid.act('cheer', 3); await say('bravo', Crab.line('bravo', W.LINES.bravo)); if (me !== turn || !alive()) return;
        solved();
      }
      stock(); face();
      if (last) { voice = last.voice; quick = last.quick; face(); }
      return {
        seat(box) { if (upright) shelf.prepend(box); },
        async again(ask) { stop(); live = false; if (upright) shelf.prepend(kid.box); stage.classList.remove('is-live'); tray.hidden = false; G.open = true; if (ask) await say('tune'); },
        stop() { turn++; stop(); }
      };
    }
  };

  /* ---------- end of a show ---------- */
  let endKid;
  async function finish(trip) {
    G.view = null;
    [...$('pips').children].forEach(d => { d.className = 'on'; });
    const made = G.id === 'tune' || G.id === 'song'; // these cannot go wrong, only better
    const stars = G.id === 'tune' ? 3 : G.misses <= (G.id === 'song' ? 3 : 1) ? 3 : made || G.misses <= 5 ? 2 : 1, won = P.finish(P.band, G.id, stars, G.misses);
    const show = Crab.line('show', W.LINES.show); $('endTitle').textContent = show.split('!')[0] + '!';
    $('stars').innerHTML = ''; $('stars').setAttribute('aria-label', stars + ' of 3 stars');
    for (let i = 0; i < 3; i++) {
      const s = ClayShapes.piece({ shape: 'star', w: innerHeight < 480 ? 54 : 82, color: i < stars ? 'yellow' : 'sand', dent: i >= stars }), d = el('div', '', $('stars')); d.append(s);
      if (i < stars && !calm) d.animate([{ scale: 0, rotate: '-60deg' }, { scale: 1.25, offset: .7 }, { scale: 1, rotate: '0deg' }], { duration: 420, delay: 300 + i * 260, fill: 'backwards' });
    }
    $('won').innerHTML = '';
    won.forEach(b => { const s = el('span', '', $('won')); el('i', 'cc-coin', s).textContent = b.em; s.append(b.name); });
    $('end').hidden = false; endHost.set('still');
    endKid = endKid || (typeof CrabcakeAvatar !== 'undefined' ? CrabcakeAvatar.mount($('endKid'), { pet: false }) : null); if (endKid) endKid.play('cheer');
    $('endNext').focus({ preventScroll: true });
    Sound.play('fanfare');
    const alive = () => G.trip === trip;
    await wait(1200); if (!alive()) return;
    const quiet = !P.state.sound;
    await Crab.say([show, won.length ? W.LINES.badge : stars === 3 && W.LINES.threestars, { fact: L.pick(W.ENDS[G.id]) }]);
    if (quiet) return;
  }

  /* ---------- start screen ---------- */
  const PICS = { echo: ['var(--clay-pink)', 'drum'], who: ['var(--clay-lilac)', 'curtain'], high: ['var(--clay-sky)', 'bird'], fast: ['var(--clay-mint)', 'rabbit', 'turtle'], song: ['var(--clay-butter)', 'xylophone'], tune: ['var(--clay-orange)', null] };
  const homeKid = BopPlayer(el('div', 'kid-box', null));
  let homeBeat = 0;
  function home() {
    halt();
    $('play').hidden = true; $('end').hidden = true; $('home').hidden = false;
    document.querySelectorAll('[data-band]').forEach(b => b.setAttribute('aria-pressed', b.dataset.band === P.band));
    const box = $('stations'); box.innerHTML = '';
    P.STATIONS.forEach(id => {
      const b = el('button', 'station cc-card cc-pop', box), pic = el('div', 'pic p-' + id, b), n = P.done(P.band, id); b.type = 'button';
      pic.style.setProperty('--ground', PICS[id][0]); b.append(W.LINES['s_' + id].slice(0, -1));
      const d = el('div', 'dots', b); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${n} of 4 levels finished`); d.innerHTML = [0, 1, 2, 3].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      PICS[id].slice(1).forEach(k => k && img(k, pic));
      if (id === 'tune') [[0, 2], [1, 1], [2, 3], [3, 0]].forEach(([c, r]) => el('i', 'ball', pic, { left: 20 + c * 20 + '%', top: 18 + r * 20 + '%', '--ball': Object.values(COLOUR)[c * 2 % 7] }));
      b.addEventListener('click', () => { Sound.unlock(); Sound.play('drum'); start(id); });
    });
    const band = $('homeBand'); band.innerHTML = '';
    ['guitar', 'trumpet'].forEach(k => img(k, band)); homeKid.to(band); ['violin', 'maracas'].forEach(k => img(k, band));
    homeKid.beat(now(), .6);
    clearInterval(homeBeat);
    if (!calm) homeBeat = setInterval(() => { if (!$('home').hidden && !document.hidden) [...band.querySelectorAll('img')].forEach((n, i) => setTimeout(() => sway(n, ['pluck', 'blow', 'bow', 'shake'][i], .5), i * 150)); }, 2400);
    if (window.Buddy && Buddy.card && !home.asked) { home.asked = true; Buddy.card('#ages'); }
  }

  /* ---------- buttons ---------- */
  function toggles() {
    Sound.muted = !P.state.sound;
    document.querySelectorAll('[data-toggle]').forEach(b => {
      const s = b.dataset.toggle === 'sound', on = s ? P.state.sound : see();
      if (s) b.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute'); else b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', s ? (on ? 'Sound on' : 'Sound off') : on ? 'Seeing the sounds: on' : 'Seeing the sounds: off');
    });
    if (G.view && G.view.refresh) G.view.refresh();
  }
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.toggle; P.state[k] = !P.state[k]; P.save(); Sound.unlock(); toggles();
    if (k === 'sound' && !P.state.sound) Crab.hush();
    if (k === 'see' && P.state.see && G.trip && $('play').hidden) Crab.say(W.LINES.see);
  }));
  document.querySelectorAll('[data-band]').forEach(b => b.addEventListener('click', () => { P.band = b.dataset.band; Sound.unlock(); Sound.play('pop'); home(); }));
  ['pointerup', 'keydown'].forEach(t => document.addEventListener(t, () => Sound.unlock(), true)); // again after a phone call or a locked screen
  $('leave').addEventListener('click', home); $('endHome').addEventListener('click', home);
  $('endAgain').addEventListener('click', () => start(G.id));
  $('endNext').addEventListener('click', () => start(P.STATIONS[(P.STATIONS.indexOf(G.id) + 1) % P.STATIONS.length]));
  $('say').addEventListener('click', () => { if (G.view && G.open && G.id !== 'tune') G.view.again(true); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.view && !$('play').hidden) G.view.again(false); }); // the music stopped while the page was away
  toggles(); home();
  window.BandstandBop = { G, start, home, VIEWS };
})();
