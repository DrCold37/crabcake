/* Voice, sound effects and music for Shape Train. All clips sit in one file; TIMES says where. */
const ShapeTrainAudio = (() => {
  const TIMES = {
    circle: [0.0, 0.93], square: [1.13, 0.9], triangle: [2.23, 0.97], rectangle: [3.4, 0.98], star: [4.58, 0.87],
    heart: [5.65, 0.61], hexagon: [6.46, 0.89], rhombus: [7.55, 0.88], trapezoid: [8.63, 0.9], semicircle: [9.73, 1.07],
    oval: [11.0, 0.68], pentagon: [11.88, 0.83], ball: [12.91, 0.71], cube: [13.82, 0.68], cone: [14.7, 0.65],
    cylinder: [15.55, 0.89], red: [16.64, 0.63], yellow: [17.47, 0.7], blue: [18.37, 0.65], green: [19.22, 0.71],
    purple: [20.13, 0.66], orange: [20.99, 0.73], big: [21.92, 0.7], small: [22.82, 0.73], n1: [23.75, 0.64],
    n2: [24.59, 0.58], n3: [25.37, 0.66], n4: [26.23, 0.69], n5: [27.12, 0.73], n6: [28.05, 0.77],
    n7: [29.02, 0.74], n8: [29.96, 0.53], aboard: [30.69, 1.7], next: [32.59, 1.14], missing: [33.93, 1.09],
    newshapes: [35.22, 2.53], howmany: [37.95, 1.68], wagon: [39.83, 2.33], colour: [42.36, 1.13], shape: [43.69, 1.03],
    size: [44.92, 1.32], sides: [46.44, 1.65], like: [48.29, 1.3], build: [49.79, 2.2], fill: [52.19, 1.54],
    mirror: [53.93, 1.61], tap: [55.74, 1.48], gotit: [57.42, 1.2], great: [58.82, 1.2], fits: [60.22, 1.01],
    matches: [61.43, 1.83], wonderful: [63.46, 1.07], tryanother: [64.73, 1.77], notquite: [66.7, 1.94], listen: [68.84, 1.33],
    glowing: [70.37, 1.95], chugga: [72.52, 1.99], finished: [74.71, 1.57], threestars: [76.48, 1.36], badge: [78.04, 1.25],
    letsgo: [79.49, 1.32], builtit: [81.01, 1.11], perfect: [82.32, 1.25], house: [83.77, 1.01], boat: [84.98, 0.96],
    rocket: [86.14, 1.08], icecream: [87.42, 1.43], fish: [89.05, 0.88], robot: [90.13, 1.07], tree: [91.4, 0.91],
    cat: [92.51, 0.8], truck: [93.51, 0.82], castle: [94.53, 1.02], flower: [95.75, 0.91], crown: [96.86, 0.93],
    butterfly: [97.99, 1.12], ladybug: [99.31, 1.01], leaf: [100.52, 0.76], s_pattern: [101.48, 1.05], s_sort: [102.73, 1.04],
    s_build: [103.97, 1.09], s_mirror: [105.26, 1.03], sfx_whistle: [106.49, 1.167], sfx_chug: [107.857, 2.588], sfx_pop: [110.645, 0.429],
    sfx_right: [111.274, 0.574], sfx_wrong: [112.048, 0.288], sfx_fanfare: [112.536, 2.012],
  };
  let ctx, buffer, loading, voice, voiceDone, muted = false, musicOn = true;
  const music = new Audio('/assets/shape-train/music.mp3');
  music.loop = true; music.volume = .22; music.preload = 'none';

  function unlock() { // must run inside a tap
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      loading = fetch('/assets/shape-train/sounds.mp3?v=1').then(r => r.arrayBuffer())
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
  function stop() {
    if (voice) { try { voice.stop(); } catch (e) {} voice = null; }
    if (voiceDone) { voiceDone(false); voiceDone = null; }
  }
  // Resolves true when the clip ended by itself, false when something else cut in
  async function say(name) {
    stop();
    if (loading && !buffer) await Promise.race([loading, new Promise(r => setTimeout(r, 2500))]);
    stop();
    return new Promise(done => {
      voiceDone = done;
      if (buffer && !muted && TIMES[name]) {
        voice = clip(name, 1.15);
        music.volume = .1;
        voice.onended = () => { if (voiceDone === done) { voiceDone = null; music.volume = .22; done(true); } };
      } else setTimeout(() => { if (voiceDone === done) { voiceDone = null; done(true); } }, Math.min(900, (TIMES[name] || [0, .5])[1] * 700));
    });
  }
  document.addEventListener('visibilitychange', () => { if (ctx) { document.hidden ? ctx.suspend() : ctx.resume(); syncMusic(); } });
  return {
    unlock, say, sfx, stop,
    set muted(v) { muted = v; if (v) stop(); syncMusic(); }, get muted() { return muted; },
    set music(v) { musicOn = v; syncMusic(); }, get music() { return musicOn; }
  };
})();
