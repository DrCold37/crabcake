/* Makes a hunt: which clues, which things, and where they lie. No page needed, so docs/captains-lookout-source/check.js can test thousands.

   LookHunt.make(sceneId, band, random)  → { clues, things: [ids] }
   LookHunt.place(sceneId, ids, band, aspect, random) → { id: { x, y, w, h } } in scene units (100 by 75); x is the middle, y the floor

   The one rule that keeps every hunt fair: a thing in the scene fits one clue at most, and nothing is there
   that a child could argue fits a clue (its x, not and alt lists in things.js). So any order of tapping works. */
const LookHunt = (() => {
  const T = typeof LookThings !== 'undefined' ? LookThings : require('./things.js');
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* Does a thing fit a clue: true, false, or null when a child could argue about it */
  function fits(c, t) {
    if (c.id) return c.id === t.id;
    if (c.type === 'colour') return t.colour === c.colour || (t.x.includes(c.colour) ? null : false);
    if (c.type === 'group') return t.is.includes(c.group) || (t.not.includes(c.group) ? null : false);
    if (c.type === 'letter') return t.alt.includes(c.letter) ? null : t.letter === c.letter;
    return t.r === c.rhyme;
  }
  const PLAN = {
    band_1: { things: 15, least: 13, named: 'picture', namedCount: 4, riddles: 0 },
    band_2: { things: 22, least: 19, named: 'word', namedCount: 2, riddles: 2 }
  };

  function attempt(scene, band, rnd) {
    const plan = PLAN[band], pool = mix(scene.things, rnd).map(id => T.THINGS[id]), open = [];
    const one = a => a[Math.floor(rnd() * a.length)];
    const young = band === 'band_1';
    const colour = one(scene.colours), many = pool.filter(t => t.colour === colour).length;
    open.push({ type: 'colour', colour, need: Math.min(many, young ? 2 + (rnd() < .5) : 3 + (rnd() < .5)) });
    const letters = [...new Set(pool.filter(t => T.LETTERS[t.letter] && !t.alt.includes(t.letter)).map(t => t.letter))];
    const letter = { type: 'letter', letter: one(letters), need: 1 }, group = scene.groups.length && { type: 'group', group: one(scene.groups), need: 2 };
    if (young) open.push(group && rnd() < .5 ? group : letter);
    else open.push(letter, group || { type: 'colour', colour: one(scene.colours.filter(c => c !== colour)), need: 2 }, { type: 'rhyme', rhyme: one([...new Set(pool.map(t => t.r).filter(Boolean))]), need: 1 });
    // leave out anything arguable, and anything that fits two clues
    const good = pool.filter(t => { const f = open.map(c => fits(c, t)); return !f.includes(null) && f.filter(Boolean).length < 2; });
    const used = [], clues = [], words = new Set();
    const take = t => { used.push(t); words.add(t.word); };
    for (const c of open) {
      const some = good.filter(t => fits(c, t) && !words.has(t.word));
      if (some.length < c.need) return null;
      some.slice(0, c.need + (some.length > c.need && c.need > 1 && rnd() < .5 ? 1 : 0)).forEach(take);
      clues.push(c);
    }
    const rest = good.filter(t => !words.has(t.word) && !open.some(c => fits(c, t)));
    const riddles = rest.filter(t => t.riddle).slice(0, plan.riddles), named = rest.filter(t => !riddles.includes(t)).slice(0, plan.namedCount);
    if (riddles.length < plan.riddles || named.length < plan.namedCount) return null;
    riddles.forEach(t => { take(t); clues.push({ type: 'riddle', id: t.id, need: 1 }); });
    named.forEach(t => { take(t); clues.unshift({ type: plan.named, id: t.id, need: 1 }); });
    for (const t of rest) if (used.length < plan.things && !words.has(t.word)) take(t);
    if (used.length < plan.least) return null;
    return { scene: scene.id, band, clues: clues.map(c => ({ ...c, got: [] })), things: mix(used.map(t => t.id), rnd) };
  }
  function make(sceneId, band, rnd = Math.random) {
    for (let i = 0; i < 4000; i++) { const h = attempt(T.SCENES[sceneId], band, rnd); if (h) return h; }
    throw new Error('No hunt for ' + sceneId);
  }

  const SIZE = 10.4, SMALLER = { band_1: 1, band_2: .88 };
  /* How much of the smaller of two boxes is covered. Pictures don't fill their corners, so the boxes count a little smaller. */
  function overlap(a, b) {
    const k = .43, w = Math.min(a.x + a.w * k, b.x + b.w * k) - Math.max(a.x - a.w * k, b.x - b.w * k), h = Math.min(a.y, b.y) - Math.max(a.y - a.h * .93, b.y - b.h * .93);
    return w > 0 && h > 0 ? w * h / (.8 * Math.min(a.w * a.h, b.w * b.h)) : 0;
  }
  function spot(t, row, size, aspect, rnd) {
    let big = size * t.size * row.s, w = aspect >= 1 ? big : big * aspect, h = aspect >= 1 ? big / aspect : big;
    const room = Math.min(row.room || 99, row.y - .6), wide = row.b - row.a, k = Math.min(1, room / h, wide / (w * .8));
    if (k < .74) return null;
    w *= k; h *= k;
    const a = row.a + w * .38, b = row.b - w * .38, x = b > a ? a + rnd() * (b - a) : (row.a + row.b) / 2;
    return { x: Math.min(99 - w / 2, Math.max(1 + w / 2, x)), y: row.y + (row.on === 'g' ? (rnd() - .5) * 3 : row.on === 's' ? -rnd() * Math.max(0, row.y - h - 1) : 0), w, h, on: row.on };
  }
  function layout(scene, ids, band, aspect, rnd) {
    const out = {}, size = SIZE * SMALLER[band]; let worst = 0;
    const order = ids.map(id => T.THINGS[id]).sort((a, b) => b.size - a.size);
    for (const t of order) {
      const rows = scene.rows.filter(r => t.on.includes(r.on)); let best = null;
      const all = rows.reduce((n, r) => n + weight(r), 0);
      for (let i = 0; i < 60 && !(best && best.bad <= (band === 'band_1' ? 0 : .12)); i++) {
        let n = rnd() * all, row = rows[0];
        for (const r of rows) { row = r; if ((n -= weight(r)) < 0) break; }
        const s = spot(t, row, size, aspect(t.id), rnd); if (!s) continue;
        s.bad = Math.max(0, ...Object.values(out).map(o => overlap(s, o)));
        if (!best || s.bad < best.bad) best = s;
      }
      if (!best) return null;
      worst = Math.max(worst, best.bad); out[t.id] = best;
    }
    return { out, worst };
  }
  const weight = r => (r.b - r.a + 6) * (r.on === 'g' ? 1 : 1.7);
  function place(sceneId, ids, band, aspect, rnd = Math.random) {
    let best = null;
    for (let i = 0; i < 25 && !(best && best.worst <= (band === 'band_1' ? .05 : .2)); i++) { const l = layout(T.SCENES[sceneId], ids, band, aspect, rnd); if (l && (!best || l.worst < best.worst)) best = l; }
    return best.out;
  }
  return { make, place, fits, overlap, mix };
})();
if (typeof module !== 'undefined') module.exports = LookHunt;
