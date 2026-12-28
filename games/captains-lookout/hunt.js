/* Makes a hunt: which clues, which things, and where they lie. No page needed, so docs/captains-lookout-source/check.js can test thousands.

   LookHunt.make(sceneId, band, random)  → { clues, things: [ids] }
   LookHunt.place(sceneId, ids, aspect, random)       → { id: { x, y, w, h } } in scene units (100 by 75); x is the middle, y the floor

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
    band_1: { things: 10, least: 8, named: 'picture', namedCount: 3, riddles: 0 },
    band_2: { things: 12, least: 10, named: 'word', namedCount: 2, riddles: 1 }
  };

  function attempt(scene, band, rnd) {
    const plan = PLAN[band], pool = mix(scene.things, rnd).map(id => T.THINGS[id]), open = [];
    const one = a => a[Math.floor(rnd() * a.length)];
    const young = band === 'band_1';
    const colour = one(scene.colours), many = pool.filter(t => t.colour === colour).length;
    const letters = [...new Set(pool.filter(t => T.LETTERS[t.letter] && !scene.noLetters.includes(t.letter) && !t.alt.includes(t.letter)).map(t => t.letter))];
    const letter = { type: 'letter', letter: one(letters), need: 1 }, group = scene.groups.length && { type: 'group', group: one(scene.groups), need: 2 };
    const colours = { type: 'colour', colour, need: Math.min(many, young ? 2 : 2 + (rnd() < .5)) }, plain = group && rnd() < .3; // now and then no colour, so things of every colour get a turn
    open.push(plain ? group : colours);
    if (young) open.push(group && !plain && rnd() < .5 ? group : letter);
    else open.push(rnd() < .5 && group && !plain ? group : letter, { type: 'rhyme', rhyme: one([...new Set(pool.map(t => t.r).filter(r => r && !scene.noRhymes.includes(r)))]), need: 1 });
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
    const riddles = rest.filter(t => t.riddle && !used.some(u => t.near.includes(u.id))).slice(0, plan.riddles), near = riddles.flatMap(t => t.near);
    if (riddles.some(t => near.includes(t.id))) return null;
    const others = rest.filter(t => !near.includes(t.id)), named = others.filter(t => !riddles.includes(t)).slice(0, plan.namedCount);
    if (riddles.length < plan.riddles || named.length < plan.namedCount) return null;
    riddles.forEach(t => { take(t); clues.push({ type: 'riddle', id: t.id, need: 1 }); });
    named.forEach(t => { take(t); clues.unshift({ type: plan.named, id: t.id, need: 1 }); });
    for (const t of others) if (used.length < plan.things && !words.has(t.word)) take(t);
    if (used.length < plan.least || !seats(scene, used.map(t => t.id), rnd)) return null;
    return { scene: scene.id, band, clues: clues.map(c => ({ ...c, got: [] })), things: mix(used.map(t => t.id), rnd) };
  }
  function make(sceneId, band, rnd = Math.random) {
    for (let i = 0; i < 4000; i++) { const h = attempt(T.SCENES[sceneId], band, rnd); if (h) return h; }
    throw new Error('No hunt for ' + sceneId);
  }

  /* How much of the smaller of two boxes is covered. Pictures don't fill their corners, so the boxes count a little smaller. */
  function overlap(a, b) {
    const k = .43, w = Math.min(a.x + a.w * k, b.x + b.w * k) - Math.max(a.x - a.w * k, b.x - b.w * k), h = Math.min(a.y, b.y) - Math.max(a.y - a.h * .93, b.y - b.h * .93);
    return w > 0 && h > 0 ? w * h / (.8 * Math.min(a.w * a.h, b.w * b.h)) : 0;
  }
  /* Every thing gets a spot where it belongs, or null when that can't be done */
  function seats(scene, ids, rnd) {
    const taken = new Map(), spots = mix(scene.spots, rnd);
    const sit = (id, tried) => spots.some(p => { if (!p.who.includes(id) || tried.has(p)) return false; tried.add(p); if (taken.has(p) && !sit(taken.get(p), tried)) return false; taken.set(p, id); return true; });
    return ids.every(id => sit(id, new Set())) ? taken : null;
  }
  function place(sceneId, ids, aspect, rnd = Math.random) {
    let best = null;
    for (let i = 0; i < 30 && !(best && best.worst < .02); i++) {
      const out = {}, all = []; let worst = 0;
      seats(T.SCENES[sceneId], mix(ids, rnd), rnd).forEach((id, p) => {
        const a = aspect(id), big = p.size * T.THINGS[id].size, w = a >= 1 ? big : big * a, h = a >= 1 ? big / a : big;
        const s = { x: Math.min(99.5 - w / 2, Math.max(w / 2 + .5, p.x)), y: p.how === 'h' ? p.y + h : p.y, w, h, on: p.how };
        all.forEach(o => { worst = Math.max(worst, overlap(s, o)); }); all.push(out[id] = s);
      });
      if (!best || worst < best.worst) best = { out, worst };
    }
    return best.out;
  }
  return { make, place, fits, overlap, mix };
})();
if (typeof module !== 'undefined') module.exports = LookHunt;
