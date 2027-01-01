/* Sound effects and music for Shape Train. The effects sit in one file; TIMES says where.
   The crab reads the words (js/crab.js); LINES says what. */
const ShapeTrainAudio = (() => {
  const TIMES = {
    sfx_whistle: [106.49, 1.167], sfx_chug: [107.857, 2.588], sfx_pop: [110.645, 0.429],
    sfx_right: [111.274, 0.574], sfx_wrong: [112.048, 0.288], sfx_fanfare: [112.536, 2.012],
  };
  const LINES = {
    ball: 'Ball!', cube: 'Cube!', cone: 'Cone!', cylinder: 'Cylinder!', big: 'Big!', small: 'Small!',
    n1: 'One!', n2: 'Two!', n3: 'Three!', n4: 'Four!', n5: 'Five!', n6: 'Six!', n7: 'Seven!', n8: 'Eight!',
    next: 'What comes next?', missing: 'What is missing?', newshapes: 'Make the same pattern with new shapes!', howmany: 'How many blocks come next?',
    wagon: 'Put each one on the matching wagon.', colour: 'Look at the colour!', shape: 'Look at the shape!', size: 'Look at the size!',
    sides: 'How many sides does it have?', like: 'What shape is it like?', build: 'Drag the pieces to build the picture.', fill: 'Fill the whole shape!', mirror: 'Make both sides match!',
    gotit: 'You got it!', great: 'Great job!', matches: 'Yes! It matches!', wonderful: 'Wonderful!',
    tryanother: 'Hmm, try another one.', notquite: 'Not quite. Look again!', glowing: 'Look closely at the glowing one.',
    finished: 'You finished the station!', threestars: 'Three stars! Wow!', badge: 'You earned a new badge!', builtit: 'You built it!', perfect: 'Perfect match!',
    house: 'A house!', boat: 'A boat!', rocket: 'A rocket!', icecream: 'An ice cream cone!', fish: 'A fish!', robot: 'A robot!', tree: 'A tree!', cat: 'A cat!',
    truck: 'A truck!', castle: 'A castle!', flower: 'A flower!', crown: 'A crown!', butterfly: 'A butterfly!', ladybug: 'A ladybug!', leaf: 'A leaf!',
    s_pattern: 'Pattern Train!', s_sort: 'Cargo Sort!', s_build: 'Shape Builder!', s_mirror: 'Mirror Match!'
  };
  ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart', 'hexagon', 'rhombus', 'trapezoid', 'semicircle', 'oval', 'pentagon',
    'red', 'yellow', 'blue', 'green', 'purple', 'orange'].forEach(w => { LINES[w] = w[0].toUpperCase() + w.slice(1) + '!'; });
  let ctx, buffer, muted = false, musicOn = true;
  /* The music file itself is quiet: iPhones and iPads ignore audio.volume, so it must sound right at full volume. */
  const music = new Audio('/assets/shape-train/music-soft.mp3');
  music.loop = true; music.preload = 'none';

  function unlock() { // must run inside a tap
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      fetch('/assets/shape-train/sounds.mp3?v=1').then(r => r.arrayBuffer())
        .then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(b => { buffer = b; }).catch(() => {});
    }
    if (ctx.state !== 'running') ctx.resume();
    syncMusic();
  }
  function syncMusic() {
    if (ctx && musicOn && !muted && !document.hidden) music.play().catch(() => {}); else music.pause();
  }
  function clip(name, volume) {
    const [at, len] = TIMES[name], src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buffer; g.gain.value = volume; src.connect(g).connect(ctx.destination);
    src.start(0, at, len + .05);
    return src;
  }
  function sfx(name, volume = 1) { if (buffer && !muted) clip('sfx_' + name, volume); }
  const stop = () => Crab.hush();
  // Resolves true when the line ended by itself, false when something else cut in
  const say = name => read(LINES[name]);
  function read(text) {
    if (muted) return new Promise(done => setTimeout(() => done(true), 700)); // time to look instead of listen
    return Crab.say(text);
  }
  document.addEventListener('crabtalk', e => { music.volume = e.detail ? .45 : 1; });
  document.addEventListener('visibilitychange', () => { if (ctx) { document.hidden ? ctx.suspend() : ctx.resume(); syncMusic(); } });
  return {
    unlock, say, read, sfx, stop, LINES,
    set muted(v) { muted = v; if (v) stop(); syncMusic(); }, get muted() { return muted; },
    set music(v) { musicOn = v; syncMusic(); }, get music() { return musicOn; }
  };
})();
