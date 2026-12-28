/* What a ride asks. Every ride of the same kind has the same number of stars in the same places along
   the way, so best scores can be compared. Only the targets and the heights differ.
   Distances are in screens: 1 is the way from the right edge of the screen to the front of the ride. */
const RideLevels = (() => {
  const { COLOURS } = typeof RideWords !== 'undefined' ? RideWords : require('./words.js');
  const BANDS = {
    band_1: { stars: 8, right: 4, step: .24, slow: .17, start: .25, fast: .52, silver: 400, gold: 750 },   // speeds in screens a second
    band_2: { stars: 10, right: 4, step: .19, slow: .19, start: .29, fast: .74, silver: 400, gold: 750 }
  };
  const SECTIONS = 6, GAP = 1.05, TOP = 14; // taps from the start speed to full speed
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* Colours that look too much alike are never in one round together */
  const TOO_CLOSE = [['red', 'orange'], ['red', 'pink'], ['orange', 'yellow'], ['purple', 'blue'], ['purple', 'pink'], ['brown', 'orange'], ['brown', 'red'], ['white', 'yellow'], ['brown', 'black'], ['white', 'pink']];
  const clash = (a, b) => TOO_CLOSE.some(p => p.includes(a) && p.includes(b));
  function colours(band) {
    const all = COLOURS.slice(0, band === 'band_1' ? 7 : 10);
    return shuffle(all).slice(0, SECTIONS).map(target => {
      const others = [];
      shuffle(all).forEach(c => { if (c !== target && !clash(c, target) && !others.some(o => clash(o, c)) && others.length < (band === 'band_1' ? 2 : 4)) others.push(c); });
      return { target, others };
    });
  }
  const NEAR = { 6: [9, 8], 9: [6, 8], 1: [7, 4], 7: [1, 4], 2: [5, 3], 5: [2, 3], 3: [8, 5], 8: [3, 6], 4: [9, 1], 10: [1, 9] };
  function numbers(band) {
    if (band === 'band_1') return shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, SECTIONS).map(target => ({ target, others: [...NEAR[target], shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(n => n !== target && !NEAR[target].includes(n)))[0]] }));
    const all = Array.from({ length: 40 }, (_, i) => i + 11);
    return shuffle(all).slice(0, SECTIONS).map(target => {
      const swapped = Number(String(target).split('').reverse().join('')); // 14 and 41
      const near = [swapped, target + 10, target - 10, target + 1, target - 1].filter((n, i, a) => n !== target && n >= 10 && n <= 99 && a.indexOf(n) === i);
      return { target, others: [near[0], ...shuffle(near.slice(1)).slice(0, 3)] };
    });
  }
  const LOOK_ALIKE = { b: 'dpq', d: 'bpq', p: 'qbd', q: 'pgd', m: 'nw', n: 'mhu', u: 'nv', h: 'nb', w: 'vm', v: 'wy', g: 'qy', a: 'oe', e: 'ac', c: 'oe', o: 'ac', i: 'jt', j: 'ig', l: 'tk', t: 'fl', f: 'tk', r: 'ns', s: 'zc', z: 'sx', x: 'kz', y: 'vg', k: 'hx' };
  function letters(band) {
    const all = 'abcdefghijklmnopqrstuvwxyz'.split('');
    return shuffle(all).slice(0, SECTIONS).map(target => {
      // a small l looks like a capital I and like a 1, so the two never meet
      const free = all.filter(l => l !== target && !(target === 'l' && l === 'i') && !(target === 'i' && l === 'l'));
      if (band === 'band_1') return { target: target.toUpperCase(), others: shuffle(free).slice(0, 3).map(l => l.toUpperCase()) };
      const like = LOOK_ALIKE[target].split('');
      return { target, others: [...like, ...shuffle(free.filter(l => !like.includes(l)))].slice(0, 4) };
    });
  }

  /* No two neighbours at the same height, so fingers have room. Heights go from 0 (top) to 1. */
  function heights(n) {
    const lanes = [.02, .34, .66, .98], out = [];
    let last = -1, before = -1;
    for (let i = 0; i < n; i++) {
      const free = [0, 1, 2, 3].filter(l => l !== last && (l !== before || Math.random() < .3) && Math.abs(l - last) > (i % 2 ? 1 : 0));
      const l = free.length ? free[Math.floor(Math.random() * free.length)] : (last + 2) % 4;
      out.push(lanes[l]); before = last; last = l;
    }
    return out;
  }
  function make(kind, band) {
    const b = BANDS[band], parts = { colour: colours, number: numbers, letter: letters }[kind](band);
    let at = .9;
    const sections = parts.map(({ target, others }) => {
      const from = at, ys = heights(b.stars);
      let spread; // never three right ones, or more than three wrong ones, in a row
      do spread = shuffle(Array.from({ length: b.stars }, (_, i) => i < b.right)); while (/(?:1{3}|0{4})/.test(spread.map(Number).join('')));
      let w = Math.floor(Math.random() * others.length);
      const stars = spread.map((ok, i) => ({ at: from + i * b.step, y: ys[i], ok, what: ok ? target : others[w++ % others.length] }));
      at = stars[stars.length - 1].at + GAP;
      return { target, from, to: stars[stars.length - 1].at, stars };
    });
    return { kind, band, sections, length: at + .15 };
  }
  /* The score. A right star is worth 10 points in first gear and 50 in fifth, and moves the speed one step up.
     A right star that gets away moves it one step down. A wrong one costs 10 points and a step and a half.
     So catching many in a row is worth far more than catching half of them. At the end, being quick adds points. */
  const gear = steps => 1 + Math.min(4, Math.floor(Math.max(0, steps) / 3));
  function tally() {
    const me = { steps: 0, score: 0, right: 0, wrong: 0, missed: 0, row: 0, get gear() { return gear(me.steps); },
      catchStar() { const won = me.gear * 10; me.right++; me.row++; me.score += won; me.steps = Math.min(TOP, me.steps + 1); return won; },
      wrongStar() { const lost = Math.min(10, me.score); me.wrong++; me.row = 0; me.score -= lost; me.steps = Math.max(-3, me.steps - 1.5); return lost; },
      missStar() { me.missed++; me.row = 0; if (me.steps > 0) me.steps = Math.max(0, me.steps - 1); } };
    return me;
  }
  /* 5 points for every second faster than a ride that never speeds up */
  const quick = (band, length, ms) => Math.max(0, Math.round((length / BANDS[band].start - ms / 1000) * 5));
  const medal = (band, score) => score >= BANDS[band].gold ? 'gold' : score >= BANDS[band].silver ? 'silver' : 'bronze';

  /* The speed at a number of steps. The first ones do a little more, so everybody feels the wind. */
  function speed(band, steps) {
    const b = BANDS[band];
    if (steps >= 0) { const u = Math.min(1, steps / TOP); return b.start + (b.fast - b.start) * (1 - Math.pow(1 - u, 1.3)); }
    return b.start + (b.slow - b.start) * Math.min(1, -steps / 3);
  }
  return { BANDS, SECTIONS, TOP, make, speed, clash, tally, quick, medal };
})();
if (typeof module !== 'undefined') module.exports = RideLevels;
