/* Snow Day: what each activity asks. No page code in here, so docs/snow-day-source/check.js can run it in Node.
   band_1 is ages 4-6, band_2 is ages 6-8. Each age group has four levels; level goes from 1 to 4. */
const SnowLevels = (() => {
  const W = typeof SnowWords !== 'undefined' ? SnowWords : require('./words.js');
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const some = (a, n) => shuffle(a).slice(0, n);

  /* ---------- Bundle Up: the weather, what to wear, and why the other things are wrong ---------- */
  const WEATHER = {
    snow: { temps: [-15, -10], wants: ['pants', 'boots', 'coat', 'hat', 'scarf', 'mitts'], no: { shorts: 'b_cold', sandals: 'b_cold', sunhat: 'b_cold', raincoat: 'b_dry' } },
    wind: { temps: [-20, -15], wants: ['coat', 'hat', 'mitts', 'boots'], no: { shorts: 'b_cold', sandals: 'b_cold', tee: 'b_cold', sunhat: 'b_cold' } },
    rain: { temps: [5, 10], wants: ['raincoat', 'rainboots'], no: { sandals: 'b_wet', mitts: 'b_wet', scarf: 'b_wet', sunhat: 'b_wet' } },
    hot: { temps: [25, 30], wants: ['tee', 'shorts', 'sunhat'], no: { coat: 'b_toohot', mitts: 'b_toohot', scarf: 'b_toohot', hat: 'b_toohot', raincoat: 'b_rainhot', rainboots: 'b_rainhot' } }
  };
  function bundle(band, level) {
    const older = band === 'band_2', days = level === 1 ? ['snow', 'rain'] : [pick(['snow', 'wind']), ...shuffle(['rain', 'hot'])];
    return days.map(w => {
      const d = WEATHER[w], extra = Math.min(Object.keys(d.no).length, (older ? 3 : 1) + Math.ceil(level / 2));
      return { say: older ? 'b_check' : 'b_' + w, w, temp: pick(d.temps), wants: d.wants, no: d.no, items: shuffle([...d.wants, ...some(Object.keys(d.no), extra)]) };
    });
  }

  /* ---------- Sled Run: three lanes, one right answer ---------- */
  const THINGS = { wear: ['mitts', 'hat', 'scarf', 'coat'], ice: ['icicle', 'snowball', 'snowman', 'cube'], play: ['shovel', 'toboggan', 'skis', 'skates'], summer: ['ball', 'bucket', 'melon', 'sandals'] };
  const OTHERS = { wear: ['ice', 'summer'], ice: ['wear', 'summer'], play: ['summer'], summer: ['wear', 'ice', 'play'] }; // only things that clearly don't belong
  function sled(band, level) {
    const older = band === 'band_2', out = [];
    const clash = { play: ['ball', 'bucket'], summer: ['cube'] }; // could be right too: a bucket for snow, ice in a cold drink
    const kinds = older ? ['play', 'cold', 'ice', 'cold', 'summer', 'warm'] : ['wear', 'ice', 'play', 'wear', level > 2 ? 'summer' : 'ice', 'play'];
    let before = null;
    kinds.forEach(k => {
      if (k === 'cold' || k === 'warm') {
        const pool = W.TEMPS.filter(t => level > 2 ? t <= 15 : t % 10 === 0 && (level > 1 || t <= 20)), set = some(pool, 3), sorted = [...set].sort((a, b) => a - b), right = k === 'cold' ? sorted[0] : sorted[2];
        out.push({ say: k === 'cold' ? 'd_coldest' : 'd_warmest', items: set.map(t => ({ temp: t, ok: t === right })) });
        return;
      }
      const right = pick(THINGS[k].filter(x => x !== before)), pool = OTHERS[k].flatMap(o => THINGS[o]).filter(x => !(clash[k] || []).includes(x));
      before = right;
      out.push({ say: 'd_' + k, items: shuffle([{ pic: right, ok: true }, ...some(pool, 2).map(pic => ({ pic, ok: false }))]) });
    });
    return [{ waves: out, seconds: (older ? 4.2 : 5.2) - level * .2 }];
  }

  /* ---------- Freeze or Melt ---------- */
  const PAIRS = { pond: ['pondice', 'pondwater'], man: ['snowman', 'snowmelt'], cube: ['cube', 'water'], pop: ['popsicle', 'popmelt2'] };
  const MAKE = [['pond', 'F'], ['pond', 'M'], ['man', 'M'], ['cube', 'F'], ['cube', 'M'], ['pop', 'F'], ['pop', 'M']];
  const SOLID = ['rock', 'snowball', 'icicle', 'cone'], LIQUID = ['milk', 'juice', 'soup', 'cocoa'];
  function melt(band, level) {
    const older = band === 'band_2', make = some(MAKE.filter(([p], i, a) => older || p !== 'pop' || level > 1), 4);
    // no two rounds in a row with the same thing
    const makes = make.filter(([p], i) => make.findIndex(m => m[0] === p) === i);
    while (makes.length < 3) { const m = pick(MAKE); if (!makes.some(x => x[0] === m[0])) makes.push(m); }
    const mk = i => ({ kind: 'make', say: 'm_' + makes[i][0] + makes[i][1], pair: PAIRS[makes[i][0]], cold: makes[i][1] === 'F' });
    const solids = shuffle([pick(SOLID), pick(LIQUID)]), st = i => ({ kind: 'state', say: 'm_solid', pic: solids[i], solid: SOLID.includes(solids[i]) });
    const spot = Math.random() < .5 ? { kind: 'spot', say: 'm_first', right: 'fire', options: shuffle(['fire', 'freezer', 'hill']), yes: 'm_fast', no: 'm_notfast' } : { kind: 'spot', say: 'm_keep', right: 'freezer', options: shuffle(['fire', 'freezer', 'beach']), yes: 'm_stay', no: 'm_notstay' };
    if (!older) return [mk(0), mk(1), st(0), spot, level > 2 ? st(1) : mk(2)];
    const guess = cold => { const ice = Math.random() < .5, temp = pick(cold ? [-20, -15, -10, -5] : level > 1 ? [5, 10, 15] : [15, 20, 25]); return { kind: 'guess', say: ice ? 'm_willmelt' : 'm_willfreeze', temp, pair: PAIRS[pick(['pond', 'cube'])], ice, frozen: cold }; };
    const g = shuffle([true, false, Math.random() < .5]);
    return [mk(0), guess(g[0]), st(0), guess(g[1]), level > 2 ? guess(g[2]) : spot];
  }

  /* ---------- Winter Animals ---------- */
  // riddles that would fit these animals too
  const ALIKE = { hummingbird: ['chickadee'], chickadee: ['hummingbird'], bear: ['groundhog', 'bat'], groundhog: ['bear'], squirrel: ['chickadee'], loon: ['goose'], fox: ['hare'] };
  function animals(band, level) {
    const all = Object.keys(W.ANIMALS), of = p => all.filter(a => W.ANIMALS[a][1] === p), easy = ['bear', 'groundhog', 'goose', 'monarch', 'hare', 'squirrel', 'fox', 'turtle', 'hummingbird'];
    const pool = p => of(p).filter(a => band === 'band_2' || level > 2 || easy.includes(a));
    const set = [...some(pool('sleep'), 2), ...some(pool('fly'), 2), ...some(pool('stay'), 2)], five = shuffle(set).slice(0, 5);
    return five.map((a, i) => {
      if (band === 'band_2' && i % 2) return { kind: 'who', say: 'r_' + a, a, options: shuffle([a, ...some(all.filter(x => x !== a && !(ALIKE[a] || []).includes(x)), level > 2 ? 3 : 2)]) };
      return { kind: 'where', say: 'q_' + a, a, place: W.ANIMALS[a][1] };
    });
  }

  /* ---------- How Cold Is It ---------- */
  function thermo(band, level) {
    const compare = gap => { let a, b; do { a = pick(W.TEMPS); b = pick(W.TEMPS); } while (Math.abs(a - b) < gap); const cold = Math.random() < .5; return { kind: 'compare', say: cold ? 't_colder' : 't_warmer', temps: [a, b], right: cold ? Math.min(a, b) : Math.max(a, b), cold }; };
    const goal = { snow: { kind: 'goal', say: 't_snow', from: 15, ok: [-25, -5], yes: 't_isnow' }, thaw: { kind: 'goal', say: 't_thaw', from: -15, ok: [5, 35], yes: 't_ithaw' }, beach: { kind: 'goal', say: 't_beach', from: 0, ok: [25, 35], yes: 't_ibeach' }, zero: { kind: 'goal', say: 't_zero', from: 20, ok: [0, 0], yes: 't_izero' } };
    if (band === 'band_1') return [goal.snow, compare(30 - level * 4), goal.thaw, compare(30 - level * 5), goal.beach];
    const pool = W.TEMPS.filter(t => level > 1 || t % 10 === 0), [s, r1, r2] = some(pool.filter(t => t), 3);
    const near = (t, list) => some(list.filter((x, i) => x !== t && W.TEMPS.includes(x) && list.indexOf(x) === i), 2); // mistakes a child might make
    const read = t => ({ kind: 'read', say: 't_read', temp: t, options: shuffle([t, ...near(t, level > 1 ? [-t, t + 5, t - 5, t + 10, t - 10] : [-t, t + 10, t - 10, t + 20, t - 20])]) });
    return [read(r1), { kind: 'set', say: 'set_' + s, from: s > 0 ? -10 : 10, ok: [s, s], yes: 'is_' + s }, compare(level > 2 ? 5 : 10), goal.zero, read(r2)];
  }

  /* ---------- Snowflake Maker: an arm is a list of clay pieces, each at a place from 0 (middle) to 1 (tip) ---------- */
  const SHAPES = ['twig', 'dot', 'diamond', 'ring', 'leaf', 'bar'], PLACES = [.3, .5, .7, .92];
  const arm = n => { const s = some(SHAPES, n); return some(PLACES, n).sort((a, b) => a - b).map((p, i) => ({ k: s[i], p })); };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function others(right, n, hard) {
    const out = [];
    while (out.length < n) {
      const a = right.map(x => ({ ...x })), i = Math.floor(Math.random() * a.length);
      if (!hard) a.splice(0, a.length, ...arm(right.length));
      else if (a.length > 1 && Math.random() < .5) { const j = (i + 1) % a.length;[a[i].k, a[j].k] = [a[j].k, a[i].k]; } // two pieces changed places
      else a[i].k = pick(SHAPES.filter(s => !right.some(r => r.k === s)));
      if (!same(a, right) && !out.some(o => same(o, a))) out.push(a);
    }
    return out;
  }
  function flake(band, level) {
    const older = band === 'band_2', n = Math.min(4, (older ? 2 : 1) + Math.ceil(level / 2)), miss = () => { const a = arm(n); return { kind: 'miss', say: 'f_miss', arm: a, options: shuffle([a, ...others(a, older && level > 1 ? 3 : 2, older || level > 2)]) }; };
    return [level === 1 ? { kind: 'count', say: 'f_count', arm: arm(2) } : miss(), miss(), miss(), { kind: 'make', say: 'f_make' }];
  }

  return { make: { bundle, sled, melt, animals, thermo, flake }, WEATHER, THINGS, SHAPES, PLACES, arm, pick, shuffle, same };
})();
if (typeof module !== 'undefined') module.exports = SnowLevels;
