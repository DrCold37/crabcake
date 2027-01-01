/* Trace in the Sand: the captain shows how a letter or number is written, then the child traces it. No clock, no lives, no wrong. */
(() => {
  const W = TraceWords, P = TraceProgress, Snd = TraceSound, $ = id => document.getElementById(id), calm = SandTray.calm;
  const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.append(e); return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const NAME = { big: 'Big letter', small: 'Small letter', number: 'Number' }, FIVE = 5;
  const colour = (set, ch) => P.SETS[set].indexOf(ch);
  const picture = src => { const i = el('img'); i.src = src + '?v=1'; i.alt = ''; i.draggable = false; return i; };

  /* ---------- the captain ---------- */
  function crab(node) { const i = el('img', '', node); i.alt = ''; return i; }
  const G = { trip: 0, set: 'big', ch: 'A', round: 0, wrote: [], won: [] };
  const host = crab($('crab')), endHost = crab($('endCrab'));
  Crab.setup({
    game: 'trace', voice: 'trace', v: 1, lines: W.CAPTAIN, muted: () => !P.state.sound,
    seat: () => !$('play').hidden ? host : !$('end').hidden ? endHost : null,
    playing: () => !tray.busy && !showing
  });
  host.src = endHost.src = Crab.art('still');
  let showing = false, told = 0;
  const tell = text => { $('say').textContent = text; };
  const say = (key, text = W.LINES[key]) => { tell(text); told = Date.now(); return P.state.sound ? Crab.say(text) : wait(900); };

  /* ---------- the tray ---------- */
  const tray = SandTray($('tray'), { on(what, n) {
    if (what === 'early') { if (showing) { showing = false; walking(false); tray.trace(false); } return; }
    if (what === 'start') { if (G.round === 0) say('c_' + strokes()[n].say); }
    else if (what === 'stroke') { Snd.play('pop', .9 + n * .12); if (G.round === 0) say('c_' + strokes()[n].say); }
    else if (what === 'missed') { if (Date.now() - told > 2500) say('dot'); }
    else if (what === 'lost') { Buddy.play('nod', 1.4); say('back'); }
    else if (what === 'done') traced();
  } });
  const strokes = () => Strokes[G.set][G.ch].strokes;
  function pips() {
    const box = $('pips'); box.innerHTML = '<i></i>'.repeat(FIVE);
    [...box.children].forEach((d, i) => { d.className = i < G.wrote.length ? 'on' : i === G.wrote.length ? 'now' : ''; });
    box.setAttribute('aria-label', `${G.wrote.length} of ${FIVE} written`);
  }
  // only one captain at a time: the one beside the words steps away while he walks along the letter
  const walking = on => $('play').classList.toggle('is-showing', on);
  function halt() { G.trip++; showing = false; walking(false); tray.stop(); Crab.hush(); }

  async function write(set, ch) {
    halt(); const trip = G.trip, ok = () => trip === G.trip;
    Object.assign(G, { set, ch, round: 0 });
    $('home').hidden = $('end').hidden = true; $('play').hidden = false;
    $('prize').innerHTML = ''; $('next').hidden = true; $('show').hidden = false;
    $('tray').setAttribute('aria-label', `${NAME[set]} ${ch}. Trace it with your finger.`);
    pips(); tray.open(set, ch); Buddy.at('#kid'); host.src = Crab.art('still');
    if (!calm) $('tray').animate([{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 });
    showing = true;
    await say(`${set}_${ch}`); if (!ok() || !showing) return;
    show(trip);
  }
  /* The captain walks along the letter, then it is the child's turn */
  async function show(trip) {
    const ok = () => trip === G.trip; showing = true; G.round = 0;
    say('watch', Crab.line('watch', W.LINES.watch)); walking(true);
    if (!await tray.demo() || !ok() || !showing) return;
    showing = false; walking(false); tray.trace(false); say('turn');
  }
  async function traced() {
    const trip = G.trip, ok = () => trip === G.trip;
    Snd.play('right');
    if (G.round === 0) {
      Buddy.play('cheer', 1.6); await wait(650); if (!ok()) return;
      G.round = 1; tray.trace(true); $('show').hidden = true; return say(pick(['own', 'own2']));
    }
    $('show').hidden = true;
    const got = P.wrote(G.set, G.ch); G.won.push(...got.won); G.wrote.push([G.set, G.ch]);
    await wait(350); if (!ok()) return;
    tray.finish(colour(G.set, G.ch)); Snd.play('win'); confetti($('tray')); Buddy.play('dance', 3.2); pips();
    $('next').hidden = false; $('next').focus({ preventScroll: true });
    if (G.set === 'number') await count(+G.ch, ok);
    else { const k = G.ch.toUpperCase(), i = picture(W.WORDS[k][1]); i.alt = W.WORDS[k][0]; $('prize').append(i); await say('is_' + k); }
    if (ok() && got.all) { Buddy.play('dance', 5); await say('all_' + G.set); }
  }
  /* A number brings that many shells, counted aloud */
  async function count(n, ok) {
    const box = el('div', 'shells', $('prize'));
    for (let i = 1; i <= n; i++) {
      box.append(picture('/assets/clay/shop/item-seashell.webp')); Snd.play('pop', .85 + i * .06);
      await say('n_' + i); if (!ok()) return;
    }
    if (n === 1) await wait(150);
    if (ok()) await say('shells_' + n);
  }
  function onward() { if (G.wrote.length >= FIVE) finish(); else write(G.set, P.next(G.set, G.ch)); }

  function confetti(node) {
    if (calm) return;
    const b = node.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    ['blue', 'yellow', 'pink', 'purple', 'orange', 'mint', 'yellow', 'pink', 'blue', 'mint'].forEach((c, i) => {
      const a = i / 10 * 6.28, d = Math.min(b.width, b.height) * (.4 + Math.random() * .25), p = el('div', 'bit', document.body);
      p.append(ClayShapes.piece({ shape: ['star', 'circle', 'heart'][i % 3], w: 22, color: c }));
      p.animate([{ transform: `translate(${x - 11}px,${y - 11}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) rotate(200deg)`, opacity: 1, offset: .6 },
        { transform: `translate(${x + Math.cos(a) * d * 1.1}px,${y + Math.sin(a) * d + 80}px) rotate(330deg)`, opacity: 0 }], { duration: 1100, easing: 'ease-out' }).finished.catch(() => {}).then(() => p.remove());
    });
  }

  /* ---------- after five ---------- */
  async function finish() {
    halt(); const trip = G.trip, ok = () => trip === G.trip, won = G.won.concat(P.played());
    $('play').hidden = true; $('end').hidden = false; endHost.src = Crab.art('still');
    const row = $('five'); row.innerHTML = '';
    G.wrote.forEach(([s, c], i) => { const g = SandTray.glyph(s, c, colour(s, c)); row.append(g); if (!calm) g.animate([{ scale: 0 }, { scale: 1.2, offset: .7 }, { scale: 1 }], { duration: 400, delay: 200 + i * 160, fill: 'backwards' }); });
    row.setAttribute('aria-label', 'You wrote ' + G.wrote.map(x => x[1]).join(', '));
    const five = Crab.line('five', W.LINES.five); $('endTitle').textContent = five.split('!')[0] + '!';
    $('won').innerHTML = ''; won.forEach(b => { const s = el('span', '', $('won')); el('i', 'cc-coin', s).textContent = b.em; s.append(b.name); });
    const numbers = G.wrote.at(-1)[0] === 'number'; G.wrote = []; G.won = [];
    Buddy.at('#endKid'); Buddy.play('dance', 5); Snd.play('win'); $('endNext').focus({ preventScroll: true });
    await wait(700); if (!ok()) return;
    await Crab.say([five, won.length && W.LINES.badge, { fact: pick(numbers ? W.FACTS.numbers : W.FACTS.letters) }]);
  }

  /* ---------- start screen ---------- */
  function home() {
    halt(); G.wrote = []; const set = P.state.set;
    $('play').hidden = $('end').hidden = true; $('home').hidden = false; Buddy.at('#homeKid');
    document.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === set));
    const box = $('letters'); box.innerHTML = ''; box.className = 'letters is-' + set;
    const upNext = P.state.done[set][P.SETS[set][0]] ? P.next(set, P.SETS[set][0]) : P.SETS[set][0];
    P.SETS[set].forEach(ch => {
      const done = P.state.done[set][ch], b = el('button', 'tile' + (done ? ' is-done' : '') + (ch === upNext ? ' is-next' : ''), box); b.type = 'button';
      b.setAttribute('aria-label', `${NAME[set]} ${ch}${done ? ', written' : ''}`); b.append(SandTray.glyph(set, ch, done ? colour(set, ch) : undefined));
      b.addEventListener('click', () => { Snd.unlock(); Snd.play('pop'); G.won = []; write(set, ch); });
    });
  }
  document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => { P.state.set = b.dataset.set; P.save(); Snd.unlock(); Snd.play('pop'); home(); if (P.state.sound) Crab.say(W.LINES[b.dataset.set]); }));

  /* ---------- buttons ---------- */
  function toggles() {
    const on = P.state.sound; Snd.muted = !on; Snd.music(on);
    document.querySelectorAll('[data-toggle]').forEach(b => { b.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute'); b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); });
  }
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => { P.state.sound = !P.state.sound; P.save(); Snd.unlock(); toggles(); if (!P.state.sound) Crab.hush(); }));
  ['pointerup', 'keydown'].forEach(t => document.addEventListener(t, () => Snd.unlock(), true));
  $('leave').addEventListener('click', home); $('endHome').addEventListener('click', home);
  $('next').addEventListener('click', () => { Snd.play('pop'); onward(); });
  $('endNext').addEventListener('click', () => write(G.set, P.next(G.set, G.ch)));
  $('show').addEventListener('click', () => { halt(); Snd.play('pop'); show(G.trip); });
  $('say').addEventListener('click', () => { if (P.state.sound && $('say').textContent) Crab.say($('say').textContent); });
  Buddy.setup({ at: '#homeKid' });
  toggles(); home(); Buddy.card('#sets');
  let met = false; document.addEventListener('pointerup', () => { if (!met && !$('home').hidden) { met = true; setTimeout(() => { if (!$('home').hidden) Crab.hello(); }, 60); } else met = true; }, true);
  window.TraceSand = { G, P, tray, write, home, finish };
})();
