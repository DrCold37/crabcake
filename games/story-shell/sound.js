/* Short sounds and quiet music. The music goes down while somebody is talking. */
const ShellSound = (() => {
  const DIR = '/assets/story-shell/sounds/', FILES = { page: 'page.mp3', sparkle: 'sparkle.mp3', cheer: 'cheer.mp3', music: 'music.mp3' };
  let ctx = null, muted = false, wantMusic = false, music = null, musicGain = null;
  const bufs = {};
  const load = k => bufs[k] = bufs[k] || fetch(DIR + FILES[k] + '?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => null);
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) { ctx = new AC(); ['page', 'sparkle', 'cheer'].forEach(load); if (wantMusic) startMusic(); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function tone(from, to, length, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + length);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + length);
  }
  async function play(name) {
    if (muted || !ctx) return;
    if (name === 'pop') return tone(420, 720, .1, .16);
    if (name === 'no') return tone(300, 210, .22, .13);
    const b = await load(name);
    if (!b || muted) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; g.gain.value = .45; s.connect(g).connect(ctx.destination); s.start();
  }
  const LOUD = .16, LOW = .05;
  async function startMusic() {
    wantMusic = true;
    if (!ctx || music || muted) return;
    const b = await load('music');
    if (!b || music || !wantMusic || muted) return;
    music = ctx.createBufferSource(); musicGain = ctx.createGain();
    music.buffer = b; music.loop = true; musicGain.gain.value = LOW;
    music.connect(musicGain).connect(ctx.destination); music.start();
  }
  function stopMusic() { wantMusic = false; if (music) { music.stop(); music = null; } }
  document.addEventListener('voicetalk', e => { if (musicGain) musicGain.gain.setTargetAtTime(e.detail ? LOW : LOUD, ctx.currentTime, .25); });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume().catch(() => {}); });
  return {
    unlock, play, startMusic, stopMusic,
    get muted() { return muted; }, set muted(m) { muted = m; if (m && music) { music.stop(); music = null; } else if (!m && wantMusic) startMusic(); }
  };
})();
