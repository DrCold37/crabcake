/* Crabcake the crab: the one voice of every game, and the friend who pops up while you play.

   Crab.setup({ game, muted, playing, seat })   once per page, before anything else.
                                       seat: where the page shows him already: his <img>, a function
                                       that finds it, or a function returning true when the page
                                       animates him itself (it can listen for 'crabtalk')
   Crab.say(text | [texts], opts)      read it aloud. Resolves true at the end, false if cut off
   Crab.quick(text | [texts])          a short cheer that the next say() waits for
   Crab.right() .wrong() .win() .hello()   what just happened; he decides how to react
   Crab.visit(move, text)              pop up: 'cheer', 'silly' or 'talk'
   Crab.hush()                         stop talking

   Lines are looked up by their text in /assets/crab-voice/lines.json. A line without a
   recording stays silent: he never borrows the device's voice. New text needs a new
   recording, see docs/crab-voice.md. */
const Crab = (() => {
  'use strict';
  const VOICE = '/assets/crab-voice/', ART = '/assets/clay/crab/';
  const LINES_URL = VOICE + 'lines.json?v=1';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Things he says in every game */
  const TALK = {
    right: ['Great job!', 'You got it!', 'Awesome!', 'That’s right!', 'Way to go!', 'Super!', 'Claw-some!', 'High claw!', 'Woo-hoo!', 'Great thinking!', 'Clever claws!', 'Snip snap, perfect!'],
    wrong: ['Nice try! Have another go.', 'Oops! That’s okay.', 'So close! Try again.', 'Hmm, not that one.', 'Even crabs make mistakes.', 'Keep going, you can do it!'],
    win: ['You did it! Happy crab dance!', 'Hooray! You are a superstar!', 'Wow! That was amazing!', 'High claws all around!'],
    idle: ['Psst! I’m right here if you need me.', 'Take your time. No rush!', 'Hmm, what should we do next?', 'I believe in you!', 'You’ve got this, friend!', 'Tickle tickle! Oh, that’s just my own claw.']
  };
  /* And what he says in each game: hello when it starts, silly when he drops by */
  const GAMES = {
    math: { hello: 'Snorkel on! Let’s dive for numbers!', silly: ['Glub glub! Numbers are fun!', 'I can count to ten. I have ten legs!', 'Did a fish just wink at me?'] },
    tubes: { hello: 'Let’s sort some colours!', silly: ['Red is the best colour. I’m not biased!', 'Ooh, so squishy!', 'One colour in each tube. Easy peasy!'] },
    jungle: { hello: 'Welcome to the jungle! Let’s build some words!', silly: ['Do you like my jungle hat?', 'Was that a monkey? Or my tummy?', 'Words, words, wonderful words!'] },
    kitchen: { hello: 'Aprons on! Let’s do some science!', silly: ['Something smells yummy! Is it me?', 'Science is like cooking. But don’t lick it!', 'Stir, stir, stir!'] },
    witch: { hello: 'Hocus pocus! Let’s brew something strange!', silly: ['Bubble, bubble, wiggle and giggle!', 'Abra-crab-dabra!', 'I hope nobody turns me into a frog.'] },
    town: { hello: 'Hello, neighbour! Let’s explore the town!', silly: ['What a lovely day in town!', 'Everybody here has a job. Mine is being a crab!', 'Do you like my mayor hat?'] },
    train: { hello: 'All aboard the Shape Train!', silly: ['Choo choo! I love trains!', 'Tickets, please! Just kidding.', 'What shape am I? Crab shape!'] },
    habitat: { hello: 'Hello, explorer! Let’s help some animals!', silly: ['Shh! I think I heard something.', 'Every animal needs a home. Mine is right here with you!', 'I look very wild in this hat.'] },
    mystery: { hello: 'Detective Crabcake here. Let’s crack this case!', silly: ['I smell a clue. Or is that cheese?', 'Hmm, very suspicious!', 'Nothing gets past these claws.'] },
    rescue: { hello: 'Rescue team, ready! Let’s help the town!', silly: ['Crab to base! All clear!', 'Heroes help each other.', 'I’m listening for the next call.'] }
  };

  let game = 'math', muted = () => false, seat = () => null;
  let clips = null, loading = null;
  const missing = new Set();

  /* ---------- words ---------- */
  const key = t => String(t).replace(/<[^>]*>/g, ' ').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200D\uFE0F]/gu, ' ')
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
  /* The files for a text: the whole text if it was recorded in one go, otherwise its sentences */
  function find(text) {
    const k = key(text);
    if (!/[\p{L}\d]/u.test(k)) return []; // nothing to say in a full stop
    if (clips[k]) return [clips[k]];
    const parts = k.match(/.+?[.!?…]+["')]*(?=\s|$)|.+$/g).map(s => s.trim()).filter(Boolean), out = [];
    for (let i = 0; i < parts.length;) {
      let n = parts.length;
      while (n > i && !clips[parts.slice(i, n).join(' ')]) n--;
      if (n === i) { missing.add(parts[i]); i++; } else { out.push(clips[parts.slice(i, n).join(' ')]); i = n; }
    }
    return out;
  }
  function load() {
    return loading = loading || fetch(LINES_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { clips = d; }).catch(() => { clips = {}; loading = null; });
  }

  /* ---------- voice ---------- */
  /* One player for every clip, because phones only trust a player that a tap has started */
  const player = new Audio();
  player.preload = 'auto';
  let turn = 0, stopClip = null, quickly = null, waiting = null, talking = false;

  function playFile(id) {
    return new Promise(done => {
      const end = how => { if (stopClip !== end) return; stopClip = null; player.onended = player.onerror = null; done(how); };
      stopClip = end;
      player.onended = () => end('ended');
      player.onerror = () => end('error');
      player.src = VOICE + id + '.mp3';
      player.play().catch(e => {
        if (stopClip !== end) return;
        if (e.name === 'NotAllowedError') end('blocked'); else if (e.name !== 'AbortError') end('error');
      });
    });
  }
  function hush() {
    turn++; waiting = null; quickly = null;
    player.pause();
    if (stopClip) stopClip('cut');
    setTalking(false);
  }
  async function speak(texts, opts) {
    const me = ++turn;
    waiting = null;
    player.pause();
    if (stopClip) stopClip('cut');
    if (muted()) { setTalking(false); return true; }
    if (!clips) await load();
    if (me !== turn) return false;
    const files = texts.flatMap(find);
    if (!files.length) { setTalking(false); return true; }
    if (opts.start) opts.start();
    setTalking(true, opts);
    for (const id of files) {
      const how = await playFile(id);
      if (me !== turn) return false;
      if (how === 'blocked') { // no tap yet: say it at the first one
        setTalking(false);
        return new Promise(done => { waiting = () => speak(texts, opts).then(done); });
      }
    }
    setTalking(false);
    return true;
  }
  const list = t => (Array.isArray(t) ? t : [t]).filter(Boolean);
  function say(text, opts = {}) {
    lastTalk = Date.now();
    if (!quickly) return speak(list(text), opts);
    // let a short cheer finish first; only the newest line waits
    const cheer = quickly, me = ++queued;
    return cheer.then(() => me === queued ? speak(list(text), opts) : false);
  }
  let queued = 0, lastTalk = 0;
  function quick(text, opts = {}) {
    queued++;
    const p = speak(list(text), opts).then(ok => { if (quickly === p) quickly = null; return ok; });
    quickly = p;
    return p;
  }
  function onTap() {
    lastTouch = Date.now();
    if (waiting) { const w = waiting; waiting = null; w(); }
  }
  ['pointerup', 'keydown'].forEach(t => addEventListener(t, onTap, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); leave(); } });

  /* ---------- the crab himself ---------- */
  let pal = null, pic = null, bubble = null, gone = null, busyMove = null, seated = null, away = null, guard = 0;
  const art = move => ART + game + '-' + (calm.matches ? 'still' : move) + '.webp';

  function build() {
    if (pal) return;
    const css = document.createElement('style');
    css.textContent = `
.crab-pal{position:fixed;z-index:9000;width:clamp(104px,19vmin,190px);aspect-ratio:1;pointer-events:none;visibility:hidden;transition:transform .45s cubic-bezier(.3,1.5,.5,1),visibility 0s .45s}
.crab-pal[data-at=bl]{left:max(2px,env(safe-area-inset-left));bottom:-1.2vmin;transform:translateY(115%)}
.crab-pal[data-at=br]{right:max(2px,env(safe-area-inset-right));bottom:-1.2vmin;transform:translateY(115%)}
.crab-pal[data-at=ml]{left:-3%;top:var(--y,45%);transform:translateX(-115%) rotate(20deg)}
.crab-pal[data-at=mr]{right:-3%;top:var(--y,45%);transform:translateX(115%) rotate(-20deg)}
.crab-pal.is-in{visibility:visible;transform:none;transition-delay:0s}
.crab-pal[data-at=ml].is-in{transform:translateX(-14%) rotate(14deg)}
.crab-pal[data-at=mr].is-in{transform:translateX(14%) rotate(-14deg)}
.crab-pal img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 5px 6px rgba(74,45,86,.28))}
.crab-pal p{position:absolute;bottom:76%;margin:0;width:max-content;max-width:min(230px,56vw);padding:10px 14px;border-radius:18px;background:#fff;color:#3d2a4a;font-family:inherit;font-weight:700;font-size:clamp(15px,2.3vmin,19px);line-height:1.25;box-shadow:0 5px 0 rgba(74,45,86,.16),0 8px 18px rgba(74,45,86,.2);opacity:0;scale:.7;transition:opacity .2s,scale .3s cubic-bezier(.3,1.6,.5,1)}
.crab-pal[data-at=bl] p,.crab-pal[data-at=ml] p{left:14px;transform-origin:20% 100%}
.crab-pal[data-at=br] p,.crab-pal[data-at=mr] p{right:14px;transform-origin:80% 100%}
.crab-pal[data-at=ml] p{left:38%;rotate:-14deg}.crab-pal[data-at=mr] p{right:38%;rotate:14deg}
.crab-pal.has-words p{opacity:1;scale:1}
@media (prefers-reduced-motion:reduce){.crab-pal,.crab-pal p{transition:none}}`;
    document.head.append(css);
    pal = document.createElement('div');
    pal.className = 'crab-pal';
    pal.dataset.at = 'bl';
    pal.setAttribute('aria-hidden', 'true');
    pic = document.createElement('img');
    pic.alt = '';
    pic.src = art('still');
    bubble = document.createElement('p');
    pal.append(pic, bubble);
    document.body.append(pal);
  }

  /* Pick the place where he covers the least: buttons matter most, then words */
  const SPOTS = ['bl', 'br', 'ml', 'mr'];
  function settle() {
    const s = pal.offsetWidth, W = innerWidth, H = innerHeight, ys = [.55, .4, .25, .7];
    let best = null;
    const tries = [['bl', 0, H - s], ['br', W - s, H - s]];
    ys.forEach(y => tries.push(['ml', -s * .15, H * y], ['mr', W - s * .85, H * y]));
    tries.forEach(([at, x, y], order) => {
      if (y + s > H + 2) return;
      let cost = order * .4 + (at === pal.dataset.at ? -.5 : 0);
      for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) {
        const px = x + s * i / 6, py = y + s * j / 6;
        if (px < 0 || px >= W) continue;
        const n = document.elementFromPoint(px, py);
        if (!n) continue;
        if (n.closest('button,a,input,select,[onclick],[role=button],[draggable=true],[data-crab-clear]')) cost += 3;
        else if ([...n.childNodes].some(c => c.nodeType === 3 && c.data.trim())) cost += 1;
        else if (n.tagName === 'IMG') cost += .3;
      }
      if (!best || cost < best.cost) best = { cost, at, y };
    });
    if (!best) return;
    pal.dataset.at = best.at;
    pal.style.setProperty('--y', best.y + 'px');
  }
  function come(move, words) {
    build();
    clearTimeout(gone);
    if (!pal.classList.contains('is-in')) {
      settle();
      pal.style.transition = 'none'; void pal.offsetWidth; pal.style.transition = '';
    }
    // there is only one Crabcake, so his place on the page is empty while he is here
    emptySeat();
    clearInterval(guard);
    guard = setInterval(emptySeat, 150); // the page may draw a new seat meanwhile
    const src = art(move);
    if (!pic.src.endsWith(src)) pic.src = src;
    if (words) bubble.textContent = words;
    pal.classList.toggle('has-words', !!words);
    pal.classList.add('is-in');
  }
  function emptySeat() {
    const s = seat();
    if (!s || s === true || s === away) return;
    if (away) away.style.visibility = '';
    s.style.visibility = 'hidden';
    away = s;
  }
  function leave() {
    clearTimeout(gone);
    clearInterval(guard);
    if (pal) pal.classList.remove('is-in', 'has-words');
    if (away) { away.style.visibility = ''; away = null; }
  }
  const leaveIn = ms => { clearTimeout(gone); gone = setTimeout(leave, ms); };

  /* While he talks: the crab already on the page moves his mouth, or he pops up in a corner */
  function setTalking(on, opts = {}) {
    if (on === talking && !on) return;
    talking = on;
    if (seated) { if (seated.src.endsWith(art('talk'))) seated.src = art('still'); seated = null; }
    document.dispatchEvent(new CustomEvent('crabtalk', { detail: on }));
    if (!on) { if (!busyMove) leaveIn(900); return; }
    const s = !opts.move && seat();
    if (s === true) return;
    if (s && s.isConnected && s.offsetWidth) {
      if (s.src.endsWith('-still.webp')) { s.src = art('talk'); seated = s; }
      if (!busyMove) leaveIn(300);
    } else come(opts.move || 'talk', opts.words);
  }

  /* Pop up with a move and maybe a line. He still comes when the sound is off. */
  function visit(move = 'silly', text, opts = {}) {
    if (document.hidden) return Promise.resolve(false);
    if (seat() === true) return text ? (opts.quick ? quick : say)(text) : Promise.resolve(true);
    const me = busyMove = {};
    const least = new Promise(r => setTimeout(r, calm.matches ? 1800 : 2600));
    const words = list(text)[0];
    come(move, words);
    const spoken = text ? (opts.quick ? quick : say)(text, { move, words }) : Promise.resolve(true);
    return Promise.all([spoken, least]).then(() => {
      if (busyMove === me) { busyMove = null; if (!talking) leaveIn(200); }
    });
  }

  /* ---------- when he comes ---------- */
  const last = {};
  function pick(name, from) {
    const a = from || TALK[name];
    let n;
    do n = Math.floor(Math.random() * a.length); while (a.length > 1 && n === last[name]);
    last[name] = n;
    return a[n];
  }
  let rights = 0, wrongs = 0, lastTouch = Date.now(), nextDrop = 0, nudges = 0;

  /* Every right answer gets a cheer; every third one brings him up dancing */
  function right() {
    nudges = 0;
    const t = pick('right');
    return ++rights % 3 === 1 ? visit('cheer', t, { quick: true }) : quick(t);
  }
  function wrong(text) {
    nudges = 0;
    return quick(text || pick('wrong'), ++wrongs % 2 ? { words: null } : {});
  }
  const win = text => visit('cheer', text || pick('win'));
  const hello = () => visit('cheer', GAMES[game].hello, { quick: true });

  /* Now and then: a nudge when nothing happens, or a silly visit between things */
  let playing = () => true;
  function tick() {
    const now = Date.now(), quiet = now - Math.max(lastTouch, lastTalk);
    if (document.hidden || talking || busyMove || waiting || !playing()) return;
    if (!nextDrop) nextDrop = now + 40000;
    if (now > nextDrop && quiet > 3500) {
      nextDrop = now + 55000 + Math.random() * 35000;
      visit('silly', pick('silly-' + game, GAMES[game].silly));
    } else if (quiet > 22000 * (nudges + 1) && nudges < 3) {
      nudges++;
      visit(nudges % 2 ? 'talk' : 'silly', pick('idle'));
    }
  }

  function setup(o) {
    game = o.game;
    if (o.muted) muted = o.muted;
    if (o.playing) playing = o.playing;
    if (o.seat) seat = typeof o.seat === 'string' ? () => document.querySelector(o.seat) : o.seat;
    load();
    const ready = () => {
      build();
      setInterval(tick, 1000);
      // fetch his moves once the game itself has loaded
      if (!calm.matches) setTimeout(() => ['talk', 'cheer', 'silly'].forEach(m => { new Image().src = art(m); }), 1500);
    };
    if (document.body) ready(); else addEventListener('DOMContentLoaded', ready);
  }

  return { art, setup, say, quick, hush, visit, right, wrong, win, hello, key, missing, TALK, GAMES, SPOTS, get talking() { return talking; } };
})();
window.Crab = Crab;
