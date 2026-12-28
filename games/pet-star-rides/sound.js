/* Sounds and music for Pet Star Rides, all through one audio context, because iPhones ignore the volume of a plain player.
   RideSound.play('boost', 1.2)   one sound, a little higher     RideSound.music(true)   the tune, quieter while somebody talks
   RideSound.pace(1.05)           the tune speeds up with the ride */
const RideSound = (() => {
  'use strict';
  const OWN = '/assets/pet-star-rides/audio/', SHARED = '/assets/clay/habitat/audio/';
  const FILES = { pop: SHARED + 'pop', win: SHARED + 'win', boost: OWN + 'boost', slow: OWN + 'slow' };
  const LOUD = { win: .7, boost: .5, slow: .45 };
  const buffers = {};
  let ctx = null, out = null, tune = null, tuneGain = null, wanted = false, muted = false, talking = false, rate = 1;
  const load = url => fetch(url + '.mp3?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
  function unlock() { // must run inside a tap
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ctx.destination);
      Object.entries(FILES).forEach(([k, url]) => load(url).then(b => { buffers[k] = b; }).catch(() => {}));
      load(OWN + 'music').then(b => { buffers.music = b; start(); }).catch(() => {});
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function play(name, pitch = 1) {
    if (!ctx || muted || !buffers[name]) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffers[name]; s.playbackRate.value = pitch; g.gain.value = LOUD[name] || .8;
    s.connect(g).connect(out); s.start();
  }
  /* A bell for a right star: one note higher each time in a row, always in tune */
  const NOTES = [0, 2, 4, 7, 9, 12, 14, 16];
  function chime(n) {
    if (!ctx || muted) return;
    const f = 523.25 * Math.pow(2, NOTES[Math.min(n, NOTES.length - 1)] / 12), t = ctx.currentTime;
    [[1, .16, .6], [2.01, .07, .35], [4.2, .03, .15]].forEach(([k, vol, len]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * k;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len);
      o.connect(g).connect(out); o.start(t); o.stop(t + len + .05);
    });
  }
  const level = () => talking ? .035 : .12;
  function start() {
    if (!wanted || tune || !buffers.music) return;
    tune = ctx.createBufferSource(); tuneGain = ctx.createGain();
    tune.buffer = buffers.music; tune.loop = true; tune.playbackRate.value = rate; tuneGain.gain.value = level();
    tune.connect(tuneGain).connect(out); tune.start();
  }
  function music(on) { wanted = on; if (on) start(); else if (tune) { tune.stop(); tune = null; } }
  function pace(r) { rate = r; if (tune) tune.playbackRate.setTargetAtTime(r, ctx.currentTime, .4); }
  document.addEventListener('voicetalk', e => { talking = !!e.detail; if (tune) tuneGain.gain.setTargetAtTime(level(), ctx.currentTime, .15); });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); });
  return { unlock, play, chime, music, pace, set muted(m) { muted = m; if (out) out.gain.value = m ? 0 : 1; } };
})();
