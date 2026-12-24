/* Shape Train puzzles. Levels 1-4 are for ages 4-6 (JK, SK), 5-8 for ages 6-8 (Grades 1, 2).
   Curriculum: Ontario Mathematics 2020, C1.1-C1.3 (patterns) and E1.1-E1.3 (shapes),
   and the Kindergarten patterning and sorting expectations in data/ontario-math.json. */
const ShapeTrainLevels = (() => {
  const pick = a => a[Math.random() * a.length | 0];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const some = (a, n) => shuffle(a).slice(0, n);
  const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'hexagon'];
  // Colours that stay easy to tell apart, also for colour-blind children
  const PAIRS = [['blue', 'yellow'], ['red', 'blue'], ['purple', 'yellow'], ['blue', 'orange'], ['green', 'purple']];
  const TRIOS = [['red', 'yellow', 'blue'], ['purple', 'yellow', 'green'], ['orange', 'blue', 'yellow'], ['red', 'blue', 'yellow']];
  const same = (a, b) => a.shape === b.shape && a.color === b.color && a.count === b.count && a.rot === b.rot && !a.flip === !b.flip;

  /* ---------- 1. Pattern Train ---------- */
  function pattern(level, round) {
    const core = (code, things) => [...code].map(c => things['ABC'.indexOf(c)]);
    const repeat = (unit, n) => Array.from({ length: n }, (_, i) => unit[i % unit.length]);
    const both = n => { const s = some(SHAPES, n), c = n > 2 ? shuffle(pick(TRIOS)) : shuffle(pick(PAIRS)); return s.map((x, i) => ({ shape: x, color: c[i] })); };
    const extra = used => {
      const s = pick(SHAPES.filter(x => !used.some(u => u.shape === x)));
      return { shape: s, color: pick(['pink', 'mint'].concat(used.map(u => u.color))) };
    };
    const make = (unit, n, blanks, choices, more = {}) => ({
      prompt: blanks[blanks.length - 1] === n - 1 ? 'next' : 'missing', seq: repeat(unit, n), blanks,
      choices: shuffle(choices), chant: repeat(unit, n).map(x => more.by === 'color' ? x.color : x.shape), ...more
    });

    if (level === 1) { const t = both(2); return make(core('AB', t), 6, [5], t); }
    if (level === 2) {
      if (round % 2) {
        const s = pick(SHAPES), c = pick(TRIOS), t = c.map(x => ({ shape: s, color: x }));
        return make(t.slice(0, 2), 6, [5], t, { by: 'color' });
      }
      const c = pick(['red', 'blue', 'purple', 'orange']), t = some(SHAPES, 3).map(x => ({ shape: x, color: c }));
      return make(t.slice(0, 2), 6, [5], t);
    }
    if (level === 3) {
      const t = both(2), code = ['ABB', 'AAB'][round % 2], n = pick([6, 7]);
      return make(core(code, t), n, [n - 1], [...t, extra(t)]);
    }
    if (level === 4) { const t = both(3); return make(core('ABC', t), 7, round < 2 ? [6] : [5, 6], t); }
    if (level === 5) {
      const code = ['ABC', 'AABB', 'ABB', 'ABAC', 'AAB'][round % 5], three = code.includes('C'), t = both(three ? 3 : 2);
      const n = code.length === 4 ? 8 : 7, at = 2 + (Math.random() * (n - 4) | 0);
      return make(core(code, t), n, [at], three ? t : [...t, extra(t)]);
    }
    if (level === 6) {
      const code = ['ABB', 'ABC', 'AAB', 'AABB', 'ABAC'][round % 5], k = code.includes('C') ? 3 : 2;
      const a = both(k); let b;
      do b = both(k); while (b.some(x => a.some(y => y.shape === x.shape)));
      const n = code.length === 4 ? 8 : 6;
      return { ...make(core(code, b), n, Array.from({ length: n - code.length }, (_, i) => i + code.length), b), prompt: 'newshapes', model: repeat(core(code, a), n) };
    }
    // Growing and shrinking towers
    const color = pick(['red', 'blue', 'purple', 'orange', 'green']);
    const tower = (counts, blank) => {
      const v = counts[blank], near = shuffle([v - 1, v + 1, v + 2, v - 2].filter(x => x > 0 && x < 9 && x !== counts[blank - 1])).slice(0, 2);
      const box = c => ({ shape: 'square', color, count: c });
      return { prompt: 'howmany', seq: counts.map(box), blanks: [blank], choices: [v, ...near].sort((x, y) => x - y).map(box), chant: counts.map(c => 'n' + c) };
    };
    if (level === 7) return tower([[1, 2, 3, 4], [2, 3, 4, 5], [5, 4, 3, 2], [1, 2, 3, 4, 5], [6, 5, 4, 3]][round % 5], round === 3 ? 4 : 3);
    if (round % 2) { // shape and colour each follow their own pattern
      const s = some(SHAPES, 2), c = shuffle(pick(TRIOS)), at = i => ({ shape: s[i % 2], color: c[i % 3] }), ans = at(6);
      return { prompt: 'next', seq: Array.from({ length: 7 }, (_, i) => at(i)), blanks: [6], choices: shuffle([ans, { shape: s[1], color: ans.color }, { shape: s[0], color: c[1] }, { shape: s[1], color: c[2] }]), chant: Array.from({ length: 7 }, (_, i) => c[i % 3]) };
    }
    return [() => tower([1, 3, 5, 7], 3), () => tower([8, 6, 4, 2], 3), () => tower([2, 4, 6, 8], 2)][round / 2 % 3]();
  }

  /* ---------- 2. Cargo Sort ---------- */
  const THINGS = { circle: ['cookie', 'clock'], triangle: ['pizza', 'flag'], rectangle: ['door', 'chocolate'],
    ball: ['beachball', 'orange'], cube: ['gift', 'block'], cone: ['partyhat', 'icecone', 'roadcone'], cylinder: ['can', 'drum'] };
  const SIDES = { 3: ['triangle', 'rtriangle'], 4: ['square', 'rectangle', 'rhombus', 'trapezoid', 'kite', 'parallelogram'], 5: ['pentagon', 'house5'], 6: ['hexagon', 'lhexagon'] };
  function sort(level, round) {
    const fill = (bins, make, n) => {
      const keys = bins.map(b => b.key); let list = [...keys];
      while (list.length < n) list.push(pick(keys));
      const seen = {};
      return { bins, items: shuffle(list).map(k => ({ ...make(k, seen[k] = (seen[k] ?? -1) + 1), key: k })) };
    };
    const byColor = () => {
      const c = shuffle(pick(PAIRS));
      return { prompt: 'colour', ...fill(c.map(k => ({ key: k, label: { shape: 'splat', color: k }, say: k })), k => ({ shape: pick(SHAPES), color: k, say: k }), 5) };
    };
    const byShape = (set, n, varied) => ({
      prompt: 'shape', ...fill(set.map(k => ({ key: k, label: { shape: k, color: 'lilac' }, say: k })), k => ({
        shape: k, color: pick(['red', 'blue', 'yellow', 'green', 'purple', 'orange']), say: k,
        size: varied ? pick([.7, 1]) : 1, rot: varied && k !== 'circle' ? pick([0, 0, 20, -20, 180]) : 0
      }), n)
    });
    const bySize = () => {
      const s = pick(SHAPES);
      return { prompt: 'size', ...fill(['big', 'small'].map(k => ({ key: k, label: { shape: s, color: 'lilac', size: k === 'big' ? 1 : .5 }, say: k })), k => ({ shape: s, color: pick(['red', 'blue', 'yellow', 'green', 'purple']), size: k === 'big' ? 1 : .5, say: k }), 5) };
    };
    const byThing = (set, n) => {
      const order = {}; set.forEach(k => order[k] = shuffle(THINGS[k]));
      return { prompt: 'like', ...fill(set.map(k => ({ key: k, label: k in { ball: 1, cube: 1, cone: 1, cylinder: 1 } ? { solid: k } : { shape: k, color: 'lilac' }, say: k })), (k, i) => ({ img: order[k][i % order[k].length], say: k }), n) };
    };
    const bySides = (set, n) => {
      const order = {}; set.forEach(k => order[k] = shuffle(SIDES[k]));
      return { prompt: 'sides', ...fill(set.map(k => ({ key: k, label: { num: k }, say: 'n' + k })), (k, i) => ({ shape: order[k][i % order[k].length], color: pick(['red', 'blue', 'yellow', 'green', 'purple', 'orange']), rot: pick([0, 0, 15, -15]), say: 'n' + k }), n) };
    };
    if (level === 1) return byColor();
    if (level === 2) return byShape([['circle', 'square'], ['circle', 'triangle'], ['square', 'triangle'], ['star', 'heart'], ['square', 'circle']][round], 5);
    if (level === 3) return [byColor, bySize, () => byShape(some(['circle', 'square', 'triangle', 'rectangle'], 2), 5, true), bySize, byColor][round]();
    if (level === 4) return byShape(round % 2 ? ['circle', 'square', 'triangle'] : some(['circle', 'square', 'triangle', 'rectangle', 'hexagon'], 3), 6, true);
    if (level === 5) return byThing(['circle', 'triangle', 'rectangle'], 6);
    if (level === 6) return byThing(some(['ball', 'cube', 'cone', 'cylinder'], 3), 6);
    if (level === 7) return bySides(round < 2 ? [3, 4] : [3, 4, 5], round < 2 ? 5 : 6);
    return round % 2 ? byThing(['ball', 'cube', 'cone', 'cylinder'], 7) : bySides([3, 4, 5, 6], 7);
  }

  /* ---------- 3. Shape Builder ----------
     Pieces sit on a 100 by 100 board: [shape, centre x, centre y, width, height, colour, turn] */
  const R = 'rectangle', S = 'square', T = 'triangle', C = 'circle';
  const PICTURES = {
    house: [[S, 50, 68, 48, 48, 'yellow'], [T, 50, 25, 66, 36, 'red']],
    icecream: [[C, 50, 30, 46, 46, 'pink'], [T, 50, 70, 40, 46, 'orange', 180]],
    tree: [[R, 50, 82, 14, 28, 'brown'], [T, 50, 53, 62, 34, 'green'], [T, 50, 25, 44, 32, 'green']],
    fish: [['oval', 42, 50, 60, 42, 'orange'], [T, 83, 50, 40, 26, 'yellow', -90]],
    boat: [['semicircle', 50, 78, 76, 30, 'red', 180], [R, 47, 44, 6, 36, 'brown'], ['rtriangle', 66, 40, 28, 36, 'blue']],
    cat: [[C, 50, 60, 60, 60, 'orange'], [T, 29, 25, 26, 26, 'orange', -14], [T, 71, 25, 26, 26, 'orange', 14], [T, 50, 62, 11, 9, 'pink', 180]],
    truck: [[R, 36, 50, 56, 40, 'yellow'], [S, 81, 57, 27, 27, 'red'], [C, 27, 80, 22, 22, 'purple'], [C, 76, 80, 22, 22, 'purple']],
    rocket: [[R, 50, 54, 28, 44, 'blue'], [T, 50, 18, 32, 26, 'red'], ['rtriangle', 75, 67, 18, 26, 'orange'], ['rtriangle', 25, 67, 18, 26, 'orange', 0, 1], [C, 50, 48, 14, 14, 'yellow']],
    crown: [[R, 50, 74, 72, 22, 'yellow'], [T, 26, 46, 24, 32, 'yellow'], [T, 50, 42, 24, 40, 'yellow'], [T, 74, 46, 24, 32, 'yellow'], ['rhombus', 50, 74, 11, 16, 'red']],
    flower: [[C, 50, 34, 20, 20, 'yellow'], ['oval', 50, 14, 18, 20, 'pink'], ['oval', 50, 54, 18, 20, 'pink'], ['oval', 29, 34, 22, 18, 'pink'], ['oval', 71, 34, 22, 18, 'pink'], [R, 50, 81, 7, 32, 'green']],
    robot: [[S, 50, 26, 32, 32, 'blue'], [R, 50, 63, 46, 38, 'purple'], [R, 18, 60, 12, 30, 'orange'], [R, 82, 60, 12, 30, 'orange'], [R, 38, 91, 14, 14, 'yellow'], [R, 62, 91, 14, 14, 'yellow'], ['semicircle', 50, 63, 24, 12, 'red', 180]],
    castle: [[R, 50, 66, 44, 46, 'pink'], [R, 17, 60, 22, 58, 'purple'], [R, 83, 60, 22, 58, 'purple'], [T, 17, 18, 28, 24, 'blue'], [T, 83, 18, 28, 24, 'blue'], [T, 50, 30, 46, 24, 'red'], ['semicircle', 50, 79, 20, 20, 'brown']]
  };
  const EYES = {
    fish: [[C, 28, 44, 7, 7, 'plum']], cat: [[C, 39, 52, 8, 8, 'plum'], [C, 61, 52, 8, 8, 'plum']],
    robot: [[C, 43, 25, 7, 7, 'plum'], [C, 57, 25, 7, 7, 'plum']], house: [[R, 50, 80, 13, 23, 'red'], [S, 35, 60, 10, 10, 'blue'], [S, 65, 60, 10, 10, 'blue']],
    truck: [[S, 83, 53, 12, 12, 'blue']], tree: [[C, 40, 58, 7, 7, 'red'], [C, 58, 50, 7, 7, 'red'], [C, 50, 28, 7, 7, 'red']], icecream: [[C, 50, 10, 11, 11, 'red']],
    castle: [[S, 17, 52, 8, 10, 'yellow'], [S, 83, 52, 8, 10, 'yellow']], boat: [[C, 36, 74, 6, 6, 'yellow'], [C, 50, 74, 6, 6, 'yellow'], [C, 64, 74, 6, 6, 'yellow']]
  };
  const toPiece = ([shape, x, y, w, h, color, rot = 0, flip = 0]) => ({ shape, x, y, w, h, color, rot, flip: !!flip });

  // Pattern-block pictures: whole outlines to fill, on a grid of equal triangles
  const u = 23, v = u * Math.sqrt(3) / 2;
  const P = (cx, cy, pts) => pts.map(([a, b]) => [cx + (a + b / 2) * u, cy + b * v]); // a across, b down-right
  const poly = (pts, color) => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    return { points: pts.map(([x, y]) => [+((x - x0) / w).toFixed(4), +((y - y0) / h).toFixed(4)]), x: x0 + w / 2, y: y0 + h / 2, w, h, color, rot: 0 };
  };
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  // corners of a hexagon with side k around the centre, clockwise from the right
  const H = k => [[k, 0], [0, k], [-k, k], [-k, 0], [0, -k], [k, -k]];
  const hexAt = () => H(1.6), O = [0, 0];
  const FILL = {
    square2: () => [poly([[20, 20], [80, 80], [20, 80]], 'blue'), poly([[20, 20], [80, 20], [80, 80]], 'yellow')],
    rect3: () => [poly(box(5, 28, 45, 45), 'red'), poly([[50, 28], [95, 28], [50, 73]], 'yellow'), poly([[95, 28], [95, 73], [50, 73]], 'blue')],
    hex2: () => { const h = hexAt(); return [poly(P(50, 50, [h[3], h[4], h[5], h[0]]), 'red'), poly(P(50, 50, [h[0], h[1], h[2], h[3]]), 'orange')]; },
    hex3: () => { const h = hexAt(); return [poly(P(50, 50, [O, h[0], h[1], h[2]]), 'blue'), poly(P(50, 50, [O, h[2], h[3], h[4]]), 'yellow'), poly(P(50, 50, [O, h[4], h[5], h[0]]), 'red')]; },
    hex4: () => { const h = hexAt(); return [poly(P(50, 50, [h[3], h[4], h[5], h[0]]), 'red'), poly(P(50, 50, [O, h[0], h[1]]), 'green'), poly(P(50, 50, [O, h[1], h[2]]), 'yellow'), poly(P(50, 50, [O, h[2], h[3]]), 'blue')]; },
    diamond2: () => { const k = 1.9; return [poly(P(50, 50, [[k / 2, -k], [k / 2, 0], [-k / 2, 0]]), 'purple'), poly(P(50, 50, [[k / 2, 0], [-k / 2, k], [-k / 2, 0]]), 'yellow')]; },
    tri4: () => { // one big triangle from four
      const top = [50, 12], left = [8, 85], right = [92, 85], mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const a = mid(top, left), b = mid(top, right), c = mid(left, right);
      return [poly([top, b, a], 'red'), poly([a, c, left], 'blue'), poly([b, right, c], 'yellow'), poly([a, b, c], 'purple')];
    },
    trap3: () => { const s = 44, h = s * Math.sqrt(3) / 2, y = 30; return [poly([[50 - s / 2, y], [50, y + h], [50 - s, y + h]], 'green'), poly([[50 - s / 2, y], [50 + s / 2, y], [50, y + h]], 'orange'), poly([[50 + s / 2, y], [50 + s, y + h], [50, y + h]], 'purple')]; },
    star12: () => { const h = H(1.05), n = i => h[(i + 6) % 6], tip = i => [n(i)[0] + n(i + 1)[0], n(i)[1] + n(i + 1)[1]];
      return [poly(P(50, 50, [n(3), n(4), n(5), n(0)]), 'orange'), poly(P(50, 50, [n(0), n(1), n(2), n(3)]), 'orange'), ...[0, 1, 2, 3, 4, 5].map(i => poly(P(50, 50, [n(i), tip(i), n(i + 1)]), 'yellow'))]; },
    hex6: () => { const h = hexAt(); return h.map((p, i) => poly(P(50, 50, [O, p, h[(i + 1) % 6]]), i % 2 ? 'purple' : 'yellow')); },
    arrow: () => [poly(box(12, 38, 36, 26), 'green'), poly([[48, 15], [88, 51], [48, 51]], 'yellow'), poly([[48, 51], [88, 51], [48, 87]], 'blue')],
    cross: () => [poly(box(35, 5, 30, 30), 'red'), poly(box(5, 35, 30, 30), 'red'), poly(box(65, 35, 30, 30), 'red'), poly(box(35, 65, 30, 30), 'red'), poly([[35, 35], [65, 35], [35, 65]], 'yellow'), poly([[65, 35], [65, 65], [35, 65]], 'orange')]
  };
  const BUILD = {
    1: ['house', 'icecream', 'fish', 'tree', 'boat'], 2: ['boat', 'tree', 'truck', 'cat', 'house'], 3: ['cat', 'truck', 'rocket', 'crown', 'fish'], 4: ['rocket', 'crown', 'flower', 'robot', 'castle'],
    5: ['flower', 'castle', 'robot', 'rocket', 'crown'], 6: ['square2', 'hex2', 'diamond2', 'trap3', 'rect3'], 7: ['hex3', 'tri4', 'arrow', 'hex4', 'trap3'], 8: ['hex6', 'cross', 'tri4', 'hex4', 'star12']
  };
  function build(level, round) {
    const name = BUILD[level][round];
    if (level >= 6) { const pieces = FILL[name](); return { prompt: 'fill', name: null, pieces, extras: [], whole: true, eyes: [] }; }
    const pieces = PICTURES[name].map(toPiece), extras = [];
    if (level === 3 || level === 5) {
      const used = pieces.map(p => p.shape), pool = ['star', 'heart', 'hexagon', 'trapezoid', 'circle', 'square'].filter(s => !used.includes(s));
      some(pool, level === 3 ? 1 : 2).forEach(s => extras.push({ shape: s, w: 24, h: 24 / ClayShapes.ratio(s), color: pick(['mint', 'pink', 'purple']), rot: 0, extra: true }));
    }
    return { prompt: 'build', name, pieces, extras, eyes: (EYES[name] || []).map(toPiece) };
  }

  /* ---------- 4. Mirror Match ----------
     Spots are on the left half: x is the distance from the fold (0-1), y is down (0-1), s is size */
  const BODIES = {
    butterfly: { color: ['pink', 'lilac', 'mint'], ratio: 1.25, spots: [[.66, .22, .2], [.56, .8, .19], [.28, .45, .16], [.8, .42, .12], [.3, .72, .12]] },
    ladybug: { shape: 'circle', color: ['red'], ratio: 1, spots: [[.44, .27, .2], [.44, .73, .2], [.24, .5, .16], [.76, .5, .17], [.14, .86, .1]] },
    leaf: { color: ['green'], ratio: .95, spots: [[.42, .36, .2], [.44, .64, .2], [.2, .17, .13], [.8, .51, .14], [.18, .85, .12]] }
  };
  function mirror(level, round) {
    const name = ['butterfly', 'ladybug', 'leaf'][(round + level) % 3], body = BODIES[name];
    const n = [1, 2, 3, 3, 4, 3, 4, 5][level - 1], turny = level >= 6;
    const color = pick(body.color), ok = ['yellow', 'blue', 'purple', 'orange', 'cream'].filter(c => !(color === 'lilac' && c === 'purple') && !(color === 'red' && c === 'orange'));
    const spots = body.spots.slice(0, n).map(([x, y, s]) => ({ x, y, s }));
    const items = [];
    const shapes = level <= 2 ? ['circle', 'square', 'triangle', 'star', 'heart'] : SHAPES;
    const only = level === 4 || level === 5 ? some(SHAPES, 2) : null;
    spots.forEach((_, i) => {
      let it, guard = 0;
      do {
        it = turny && i < 3
          ? { shape: pick(['rtriangle', 'semicircle', 'heart']), color: pick(ok), rot: 0 }
          : { shape: pick(only || shapes), color: pick(ok), rot: 0 };
        if (it.shape === 'semicircle' || (turny && it.shape === 'heart')) it.rot = pick([90, -90]);
      } while (items.some(j => j.shape === it.shape && j.color === it.color) && guard++ < 50);
      items.push(it);
    });
    const flipped = it => it.shape === 'rtriangle' ? { ...it, flip: !it.flip } : it.rot ? { ...it, rot: -it.rot } : { ...it };
    const answers = items.map(flipped), extras = [];
    const want = level < 4 ? 1 : 2;
    if (turny) { const t = items.map((it, i) => [it, answers[i]]).filter(([a, b]) => !same(a, b) && !answers.some(z => same(z, a))); some(t, 2).forEach(([a]) => extras.push({ ...a })); }
    let guard = 0;
    while (extras.length < want && guard++ < 80) {
      const b = pick(items), e = level < 3 || guard > 40 ? { shape: pick(shapes), color: pick(ok), rot: 0 } : { shape: b.shape, color: pick(ok), rot: 0 };
      if (![...answers, ...extras].some(a => same(a, e))) extras.push(e);
    }
    return { prompt: 'mirror', name, body: { shape: body.shape || name, color, ratio: body.ratio }, spots, items, answers, extras };
  }

  return { make: { pattern, sort, build, mirror }, same, shuffle, pick, THINGS };
})();
