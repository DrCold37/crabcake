/* Sounds and music for Snow Day. Everything is loaded at the first tap and played through one audio context.
   SnowSound.play('pop')      one sound      SnowSound.music(true)   the winter tune, quieter while somebody talks */
const SnowSound = (() => {
  'use strict';
  const OWN = '/assets/snow-day/audio/', SHARED = '/assets/clay/habitat/audio/';
  const FILES = { pop: SHARED + 'pop', right: SHARED + 'right', wrong: SHARED + 'wrong', win: SHARED + 'win', whoosh: OWN + 'whoosh', freeze: OWN + 'freeze', melt: OWN + 'melt', zip: OWN + 'zip', crunch: OWN + 'crunch' };
  const LOUD = { wrong: .5, right: .6, win: .7, whoosh: .5, melt: .8 };
  const buffers = {};
  let ctx = null, out = null, tune = null, tuneGain = null, wanted = false, muted = false, talking = false;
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
  const load = url => fetch(url + '.mp3?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
  function play(name, rate = 1) {
    if (!ctx || muted || !buffers[name]) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffers[name]; s.playbackRate.value = rate; g.gain.value = LOUD[name] || .8;
    s.connect(g).connect(out); s.start();
  }
  const level = () => talking ? .05 : .16;
  function start() {
    if (!wanted || tune || !buffers.music) return;
    tune = ctx.createBufferSource(); tuneGain = ctx.createGain();
    tune.buffer = buffers.music; tune.loop = true; tuneGain.gain.value = level();
    tune.connect(tuneGain).connect(out); tune.start();
  }
  function music(on) { wanted = on; if (on) start(); else if (tune) { tune.stop(); tune = null; } }
  document.addEventListener('crabtalk', e => { talking = !!e.detail; if (tune) tuneGain.gain.setTargetAtTime(level(), ctx.currentTime, .15); });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); });
  return { unlock, play, music, duck(on) { talking = on; if (tune) tuneGain.gain.setTargetAtTime(level(), ctx.currentTime, .15); }, set muted(m) { muted = m; if (out) out.gain.value = m ? 0 : 1; } };
})();
