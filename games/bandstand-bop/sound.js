/* Sound and time for Bandstand Bop.

   The game runs on the page's own clock (Sound.now(), in seconds). A note for time T is handed
   to the audio early enough that it is HEARD at T, however slow the phone's speaker or headphones
   are, so pictures drawn at T and taps made at T line up with it. With the sound off, or no sound
   at all, everything still happens on time in the pictures.

   const run = Sound.run();        one stretch of music
   run.note(T, 'piano', 60)        play a note: time, instrument, MIDI number (60 is middle C)
   run.cue(T, fn)                  call fn when T comes
   run.stop()                      stop it all, now
   Sound.play('drum')              play something this instant, for a tap */
const Sound = (() => {
  'use strict';
  /* Recorded instruments: how loud, and for those that play tunes the pitch of the recording
     (measured, in MIDI numbers with cents after the point). See docs/bandstand-bop.md. */
  const SAMPLES = {
    drum: { vol: 1 }, maracas: { vol: .9 }, tambourine: { vol: .8 }, triangle: { vol: .6 },
    piano: { vol: .9, pitch: 60.02 }, guitar: { vol: .9, pitch: 59.11 }, violin: { vol: .7, pitch: 69 }, trumpet: { vol: .6, pitch: 60.17 }, flute: { vol: .7, pitch: 71.98 },
    cheer: { vol: .5 }
  };
  const FOLDER = '/assets/bandstand-bop/sounds/';
  let ctx = null, out = null, muted = false, noise = null;
  const buffers = {};
  const now = () => performance.now() / 1000;

  function unlock() { // must run inside a tap
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      // so that an iPhone with its ring switch off still plays the game
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older phones */ }
      ctx = new AC({ latencyHint: 'interactive' });
      const squash = ctx.createDynamicsCompressor();
      squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = .004;
      out = ctx.createGain(); out.gain.value = muted ? 0 : 1;
      out.connect(squash).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * .4, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      Object.keys(SAMPLES).forEach(load);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function load(name) {
    fetch(FOLDER + name + '.mp3?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)))
      .then(buffer => {
        // some browsers leave a sliver of silence in front of an MP3, which would make it late
        const d = buffer.getChannelData(0);
        let peak = 0, i = 0;
        for (let n = 0; n < d.length; n++) peak = Math.max(peak, Math.abs(d[n]));
        while (i < d.length && Math.abs(d[i]) < peak * .04) i++;
        buffers[name] = { buffer, skip: Math.max(0, i / buffer.sampleRate - .002) };
      }).catch(() => { /* the built-in sound is used instead */ });
  }

  /* ---------- the two clocks ---------- */
  const lag = () => ctx ? Math.min(.4, ctx.outputLatency || ctx.baseLatency || 0) : 0;
  // The audio clock moves in small jumps, so the furthest-ahead of several looks is the true one
  let looks = [];
  function look() {
    if (!ctx || ctx.state !== 'running') { looks = []; return; }
    looks.push(ctx.currentTime - now());
    if (looks.length > 40) looks.shift();
  }
  const offset = () => { look(); return looks.length ? Math.max(...looks) : 0; };

  /* ---------- instruments ---------- */
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  function voice(at, wave, freq, vol, fade, end) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.setValueAtTime(freq, at);
    if (end) o.frequency.exponentialRampToValueAtTime(end, at + fade * .7);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .003);
    g.gain.exponentialRampToValueAtTime(.0008, at + fade);
    o.connect(g); o.start(at); o.stop(at + fade + .02);
    return [o, g];
  }
  function hiss(at, vol, fade, freq) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0008, at + fade);
    s.connect(f).connect(g); s.start(at); s.stop(at + fade + .02);
    return [s, g];
  }
  /* Bars of a xylophone: exactly in tune at any pitch */
  const bar = (at, midi, vol) => [voice(at, 'sine', hz(midi), .55 * vol, 1.1), voice(at, 'sine', hz(midi) * 4, .16 * vol, .22), voice(at, 'sine', hz(midi) * 10, .05 * vol, .06), hiss(at, .12 * vol, .02, 2500)];
  const MADE = {
    xylophone: bar,
    drum: (at, m, vol) => [voice(at, 'sine', 170, .9 * vol, .32, 62), hiss(at, .3 * vol, .05, 900)],
    tick: (at, m, vol) => [voice(at, 'triangle', m ? hz(m) : 1250, .3 * vol, .07)],
    maracas: (at, m, vol) => [hiss(at, .5 * vol, .09, 6000)],
    tambourine: (at, m, vol) => [hiss(at, .4 * vol, .2, 8000), voice(at, 'sine', 5200, .05 * vol, .2)],
    triangle: (at, m, vol) => [voice(at, 'sine', 2637, .22 * vol, 1.6), voice(at, 'sine', 5920, .1 * vol, 1.1)],
    right: (at, m, vol) => [...bar(at, 72, .6 * vol), ...bar(at + .09, 76, .6 * vol), ...bar(at + .18, 79, .7 * vol)],
    wrong: (at, m, vol) => [voice(at, 'sine', 230, .3 * vol, .22, 150)],
    pop: (at, m, vol) => [voice(at, 'sine', 420, .3 * vol, .09, 800)],
    fanfare: (at, m, vol) => [[0, 60], [.14, 64], [.28, 67], [.42, 72], [.42, 67], [.42, 64]].flatMap(([t, n]) => bar(at + t, n + 12, .6 * vol))
  };
  // Returns the parts that can be stopped: [source, gain]
  function sound(at, name, midi, vol = 1, length = 0) {
    const s = SAMPLES[name], b = buffers[name];
    let parts;
    if (s && b) {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = b.buffer;
      const rate = s.pitch && midi ? Math.pow(2, (midi - s.pitch) / 12) : 1;
      src.playbackRate.value = rate;
      g.gain.setValueAtTime(s.vol * vol, at);
      const whole = (b.buffer.duration - b.skip) / rate, len = length ? Math.min(length, whole) : whole;
      if (length) { g.gain.setValueAtTime(s.vol * vol, at + Math.max(.02, len - .07)); g.gain.linearRampToValueAtTime(0, at + len); }
      src.connect(g); src.start(at, b.skip); src.stop(at + len + .02);
      parts = [[src, g]];
    } else parts = (MADE[name] || bar)(at, midi || 72, vol);
    parts.forEach(p => p[1].connect(out));
    return parts;
  }
  function play(name, midi, vol, length) {
    if (!ctx || ctx.state !== 'running') return;
    sound(ctx.currentTime, name, midi, vol, length);
  }

  /* ---------- a stretch of music ---------- */
  const runs = new Set();
  let frame = 0;
  function turn() {
    frame = 0; look();
    const t = now();
    runs.forEach(r => r.step(t));
    if (runs.size) frame = requestAnimationFrame(turn);
  }
  function run() {
    let notes = [], cues = [], parts = [], shift = null;
    const me = {
      note(t, name, midi, vol = 1, length = 0) { notes.push({ t, name, midi, vol, length }); return me; },
      cue(t, fn) { cues.push({ t, fn }); return me; },
      step(t) {
        // hand over what is due soon; one shift for the whole run keeps the beat even
        const ready = ctx && ctx.state === 'running';
        if (ready && shift === null && notes.length) shift = offset() - lag();
        const soon = t + .3 + lag();
        notes = notes.filter(n => {
          if (n.t > soon) return true;
          if (ready && n.t > t - .05) {
            const at = Math.max(ctx.currentTime, n.t + shift);
            sound(at, n.name, n.midi, n.vol, n.length).forEach(p => parts.push([...p, at + 3]));
          }
          return false;
        });
        const due = cues.filter(c => c.t <= t).sort((a, b) => a.t - b.t);
        cues = cues.filter(c => c.t > t);
        due.forEach(c => { if (runs.has(me)) c.fn(c.t); });
        if (ready) parts = parts.filter(p => p[2] > ctx.currentTime);
      },
      stop() {
        runs.delete(me); notes = []; cues = [];
        if (ctx) parts.forEach(([s, g]) => { try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .015); s.stop(ctx.currentTime + .08); } catch (e) { /* already over */ } });
        parts = [];
      }
    };
    runs.add(me);
    if (!frame) frame = requestAnimationFrame(turn);
    return me;
  }
  const stopAll = () => [...runs].forEach(r => r.stop());

  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { stopAll(); ctx.suspend(); } else { looks = []; ctx.resume().catch(() => {}); } });
  return {
    now, unlock, play, run, stopAll, lag, SAMPLES,
    get muted() { return muted; },
    set muted(v) { muted = v; if (out) out.gain.value = v ? 0 : 1; },
    get buffers() { return buffers; }, get ctx() { return ctx; }
  };
})();
