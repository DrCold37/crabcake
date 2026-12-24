/* The musician on stage: the child's own avatar, drawn so that every step lands on the beat.
   const p = BopPlayer(element);   p.beat(T, seconds)  dance, with a hop on every beat from time T
   p.hit()   one drum stroke       p.act('cheer', 2)   any avatar move        p.rest() */
const BopPlayer = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let art = null;
  const load = () => art = art || (typeof CrabcakeAvatar === 'undefined' ? Promise.resolve(null)
    : CrabcakeAvatar.sheet({ height: 300, fps: 12, actions: ['idle', 'dance', 'cheer', 'oops'] }).catch(() => null));
  return function (box) {
    const cv = document.createElement('canvas'), x = cv.getContext('2d');
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Your avatar');
    box.append(cv);
    let s = null, mode = 'idle', from = 0, until = 0, spb = .5, hitAt = -9, side = 0, last = -1, dead = false;
    load().then(a => { s = a; if (a) { cv.width = a.frameWidth; cv.height = a.frameHeight; } });
    const frameOf = (name, u) => { const a = s.animations[name]; return a.start + Math.floor((u - Math.floor(u)) * a.frames) % a.frames; };
    function choose(t) {
      if (t - hitAt < .5) { // the arms swing across and stay there a moment
        const k = calm.matches ? 1 : Math.min(1, (t - hitAt) / .09);
        return frameOf('dance', (side ? .75 : .25) + k * .5);
      }
      if (until && t > until) { mode = 'idle'; until = 0; }
      if (calm.matches) return frameOf(mode === 'beat' ? 'dance' : mode, mode === 'idle' ? 0 : .25);
      // one dance is four hops, so a quarter of it is a beat
      if (mode === 'beat') return t < from ? frameOf('idle', 0) : frameOf('dance', (t - from) / spb / 4);
      const a = s.animations[mode]; return frameOf(mode, (t - from) * a.fps / a.frames);
    }
    function draw() {
      if (dead) return;
      requestAnimationFrame(draw);
      if (!s || !cv.offsetParent) return;
      const f = choose(Sound.now());
      if (f === last) return;
      last = f; x.clearRect(0, 0, cv.width, cv.height);
      x.drawImage(s.canvas, f % s.columns * s.frameWidth, Math.floor(f / s.columns) * s.frameHeight, s.frameWidth, s.frameHeight, 0, 0, s.frameWidth, s.frameHeight);
    }
    draw();
    return {
      beat(t, seconds) { mode = 'beat'; from = t; spb = seconds; until = 0; },
      hit() { side ^= 1; hitAt = Sound.now(); },
      act(name, seconds) { mode = name; from = Sound.now(); until = seconds ? from + seconds : 0; hitAt = -9; },
      rest() { mode = 'idle'; from = Sound.now(); until = 0; },
      to(node) { node.append(box); }, box
    };
  };
})();
