/* Sounds and music for the scrapbook. Everything is loaded at the first tap and played through one audio context.
   ScrapSound.play('pop')   one sound     ScrapSound.music(true)   the tune, quieter while somebody talks
   ScrapSound.scrape(0-1)   a crayon on the paper: how fast it moves; 0 is silent */
const ScrapSound = (() => {
  'use strict';
  const OWN = '/assets/scrapbook/audio/', SHARED = '/assets/clay/habitat/audio/';
  const FILES = { pop: SHARED + 'pop', right: SHARED + 'right', win: SHARED + 'win', scrib: OWN + 'scrib', splat: OWN + 'splat', page: OWN + 'page', music: OWN + 'music' };
  const LOUD = { right: .6, win: .7 };
  const buffers = {}, loops = {};
  let ctx = null, out = null, wanted = false, muted = false, talking = false;
  function unlock() { // must run inside a tap
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ctx.destination);
      Object.entries(FILES).forEach(([k, url]) => load(url).then(b => { buffers[k] = b; if (k === 'music') tune(); }).catch(() => {}));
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
  function loop(name, level) {
    if (loops[name] || !buffers[name]) return loops[name];
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffers[name]; s.loop = true; g.gain.value = level; s.connect(g).connect(out); s.start();
    return loops[name] = { s, g };
  }
  const level = () => talking ? .05 : .15;
  const tune = () => { if (ctx && wanted) loop('music', level()); };
  function music(on) { wanted = on; if (on) tune(); else if (loops.music) { loops.music.s.stop(); delete loops.music; } }
  function scrape(v) { if (!ctx || !buffers.scrib) return; const l = loop('scrib', 0); l.g.gain.setTargetAtTime(Math.min(1, v) * .5, ctx.currentTime, v ? .04 : .09); }
  document.addEventListener('voicetalk', e => { talking = !!e.detail; if (loops.music) loops.music.g.gain.setTargetAtTime(level(), ctx.currentTime, .15); });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); });
  return { unlock, play, music, scrape, set muted(m) { muted = m; if (out) out.gain.value = m ? 0 : 1; } };
})();
