/* Pizza Pier: the orders of each shift, and every sentence the game can say.
   No page code in here, so docs/pizza-pier-source/check.js can run it in Node.
   A fraction is [top, bottom]: [3, 4] is three fourths. An order can also name how many slices the pizza
   has: [1, 2, 4] is one half of a pizza that is cut into fourths. */
const PizzaTasks = (() => {
'use strict';

/* ---------- words. Ontario starts writing fractions with numbers in Grade 4, so the game says them in words ---------- */
const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const PART = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'] };
const cap = s => s[0].toUpperCase() + s.slice(1);
const frac = ([a, b]) => WORD[a] + ' ' + PART[b][a === 1 ? 0 : 1];
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const simple = ([a, b]) => { const g = gcd(a, b); return [a / g, b / g]; };
const same = (x, y) => x[0] * y[1] === y[0] * x[1];

/* id: [on a pizza order, the start of a sentence]. The first four are there from the start. */
const TOPPINGS = {
  pepperoni: 'pepperoni', mushroom: 'mushrooms', olive: 'olives', pepper: 'peppers',
  tomato: 'tomatoes', pineapple: 'pineapple', corn: 'corn', basil: 'basil', star: 'cheese stars', onion: 'onions',
  broccoli: 'broccoli', chili: 'hot peppers', strawberry: 'strawberries', blueberry: 'blueberries', marshmallow: 'marshmallows', heart: 'candy hearts'
};
const FIRST = ['pepperoni', 'mushroom', 'olive', 'pepper'];
/* Every shift that is finished for the first time gives the next one of these for the child's own pizzas */
const PRIZES = ['tomato', 'pineapple', 'base-red', 'corn', 'star', 'basil', 'onion', 'base-green', 'strawberry', 'broccoli', 'marshmallow', 'chili', 'blueberry', 'base-blue', 'heart'];

const TEXT = {
  fair: 'Which pizza is cut into equal pieces?', cut: n => 'Cut this pizza into ' + n + ' equal pieces.',
  cutDone: n => WORDY[n] + ' equal pieces! Each piece is ' + frac([1, n]) + '.',
  order: f => 'This order is for ' + frac(f) + ' of a pizza.', serve: 'Tap the slices to serve.',
  top: (t, f) => 'Put ' + TOPPINGS[t] + ' on ' + frac(f) + ' of the pizza.',
  name: 'How much pizza is left?', bigger: 'Which slice is bigger?', rather: 'Which one is more pizza?',
  line: 'Tap the slices from biggest to smallest.', lineDone: 'Biggest to smallest! More pieces means smaller slices.',
  match: 'Which pizza shows the same amount?',
  share: (p, f) => 'Share ' + p + (p === 1 ? ' pizza' : ' pizzas') + ' fairly with ' + f + ' friends.',
  each: 'How much pizza does each friend get?',
  gets(p, f) {
    const w = Math.floor(p / f), r = p % f;
    if (!r) return 'Each friend gets ' + w + (w === 1 ? ' pizza!' : ' pizzas!');
    const part = frac(simple([r, f]));
    return w ? 'Each friend gets ' + WORD[w] + ' and ' + part + ' pizzas!' : 'Each friend gets ' + part + ' of a pizza!';
  },
  is: f => cap(frac(f)) + '!',
  sameAs: f => cap(frac(f)) + ' is the same as ' + frac(simple(f)) + '!',
  need: (n, k) => n + ' slices make the whole pizza. You need ' + k + '.',
  topping: t => cap(TOPPINGS[t]) + '!', all: 'The whole pizza!',
  // after a slip
  fairHint: 'Equal pieces are all the same size.',
  cutMore: 'You need more pieces. Make another cut.', cutLess: 'That is too many pieces. Tap a cut to take it away.', cutUneven: 'Some pieces are bigger than others. Move a cut.',
  more: 'That is not enough pizza. Add a slice.', less: 'That is too much pizza. Take a slice back.',
  topMore: 'Some slices still need toppings.', topLess: 'That is too many slices with toppings. Tap one to clear it.',
  nameHint: 'Count all the pieces the pizza had. Then count the ones that are left.',
  sizeHint: 'When more friends share a pizza, each slice gets smaller.',
  matchHint: 'Look at how much of the pizza is there, not how many slices.',
  notEnough: 'There is not a whole pizza for everyone. Cut what is left!',
  wholeFirst: 'Everyone can have a whole pizza first.',
  leftover: 'Some pieces are left over. Try a different cut.',
  eachHint: 'Look at one plate. Count the whole pizzas, then the slices.'
};
const WORDY = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 8: 'Eight', 10: 'Ten' };
const FACTS = [
  'Many people say pizza with pineapple was invented right here in Ontario, in Chatham.',
  'One fourth is also called one quarter. Four quarters make a whole.',
  'The word fraction comes from an old Latin word that means to break.',
  'People in ancient Egypt used fractions more than three thousand years ago.',
  'Pizza became famous in Naples, a city by the sea in Italy.',
  'A wood oven is so hot that a thin pizza can bake in about 90 seconds.',
  'A tomato is a fruit, because it has seeds inside.',
  'Mushrooms are not plants. They belong to a group called fungi.',
  'An octopus has eight arms, so each arm is one eighth of all its arms.',
  'Half an hour is 30 minutes. A quarter of an hour is 15 minutes.',
  'In music, a half note lasts half as long as a whole note.',
  'Two halves, three thirds or ten tenths all make one whole pizza.',
  'Basil is a cousin of mint. Rub a leaf and it smells wonderful!',
  'Every cut through the middle of a round pizza makes two equal halves.'
];

/* ---------- chance ---------- */
let rnd = Math.random;
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- the kinds of jobs ---------- */
/* Cuts are angles in degrees, clockwise from the top */
const even = n => Array.from({ length: n }, (_, i) => i * 360 / n);
const TICKS = { 2: 8, 4: 8, 3: 12, 6: 12, 8: 16, 5: 10, 10: 20 };
/* the same number of pieces, but clearly not the same size */
const UNEVEN = {
  2: [[0, 110], [30, 285]], 3: [[0, 60, 200], [0, 180, 270]], 4: [[0, 45, 180, 230], [0, 120, 180, 300]],
  6: [[0, 30, 120, 180, 210, 300], [0, 90, 120, 180, 270, 300]], 8: [[0, 25, 90, 115, 180, 250, 270, 335], [0, 60, 90, 120, 180, 210, 290, 320]]
};
const fair = ns => () => {
  const n = pick(ns), options = shuffle([{ cuts: even(n), ok: true }, ...UNEVEN[n].map(cuts => ({ cuts, ok: false }))]);
  return { type: 'fair', n, options, value: options.findIndex(o => o.ok), say: [TEXT.fair] };
};
const cut = ns => () => { const n = pick(ns); return { type: 'cut', n, ticks: TICKS[n], say: [TEXT.cut(n)] }; };
const serve = list => () => {
  const [a, b, n = b] = pick(list);
  return { type: 'serve', f: [a, b], n, need: a * n / b, say: [TEXT.order([a, b]), TEXT.serve] };
};
const top = list => () => {
  const [a, b, n = b] = pick(list), t = pick(FIRST);
  return { type: 'top', n, order: [{ t, f: [a, b], need: a * n / b }], say: [TEXT.top(t, [a, b])] };
};
/* several toppings on one pizza: [slices, [fraction], [fraction]...] */
const mix = list => () => {
  const [n, ...fs] = pick(list), ts = shuffle(FIRST), order = shuffle(fs).map((f, i) => ({ t: ts[i], f, need: f[0] * n / f[1] }));
  return { type: 'mix', n, order, say: order.map(o => TEXT.top(o.t, o.f)) };
};
/* two answers that are really different amounts, close to the right one */
function others([a, b], pool) {
  const near = shuffle([[a + 1, b], [a - 1, b], [a, b === 2 ? 4 : b - 1], [b - a, b], [1, b], ...(pool || [])])
    .filter(f => f[0] > 0 && f[0] < f[1] && PART[f[1]] && !same(f, [a, b]));
  return near.filter((f, i) => near.findIndex(g => same(f, g)) === i).slice(0, 2);
}
const name = list => () => { const f = pick(list); return { type: 'name', f, value: frac(f), options: shuffle([f, ...others(f, [[1, 2], [1, 3], [1, 4], [3, 4]])]).map(frac), say: [TEXT.name] }; };
const bigger = list => () => { const o = shuffle(pick(list)); return { type: 'bigger', options: o, value: Math.min(...o), say: [TEXT.bigger] }; };
const rather = list => () => { const o = shuffle(pick(list)); return { type: 'rather', options: o.map(n => frac([1, n])), value: frac([1, Math.min(...o)]), say: [TEXT.rather] }; };
const line = list => () => { const o = pick(list); let mixed; do mixed = shuffle(o); while (mixed.every((n, i) => !i || mixed[i - 1] < n)); return { type: 'line', options: mixed, say: [TEXT.line] }; };
const match = list => () => {
  const [f, twin] = pick(list), wrong = shuffle([[1, 4], [3, 4], [1, 3], [2, 3], [1, 2], [1, 6], [5, 6], [3, 8], [5, 8], [3, 10]])
    .filter(g => !same(f, g) && Math.abs(g[0] / g[1] - f[0] / f[1]) > .11).slice(0, 2);
  const options = shuffle([twin, ...wrong]);
  return { type: 'match', f, twin, options, value: options.indexOf(twin), say: [TEXT.match] };
};
const share = list => () => {
  const [p, f] = pick(list), w = Math.floor(p / f);
  const right = TEXT.gets(p, f), near = shuffle([[p + 1, f], [p - 1, f], [p + f, f], [w * f + (f - p % f), f], [p + 2, f]]).filter(([a]) => a > 0).map(([a, b]) => TEXT.gets(a, b));
  const wrong = near.filter((t, i) => t !== right && near.indexOf(t) === i).slice(0, 2);
  return { type: 'share', pizzas: p, friends: f, value: right, options: shuffle([right, ...wrong]), say: [TEXT.share(p, f)] };
};

/* Five shifts a grade, six jobs a shift. What each grade learns follows Ontario Mathematics 2020: see docs/pizza-pier.md */
const PLAN = {
  grade_1: [
    ['Halves', fair([2]), cut([2]), serve([[1, 2]]), top([[1, 2]]), share([[1, 2]]), share([[3, 2]])],
    ['Fourths', fair([4]), cut([4]), serve([[1, 4]]), top([[1, 4], [3, 4]]), share([[1, 4]]), serve([[3, 4]])],
    ['Leftover pizza', cut([4]), share([[5, 2], [7, 2]]), serve([[2, 4], [3, 4]]), share([[5, 4]]), name([[1, 2], [1, 4], [3, 4]]), share([[2, 4]])],
    ['Same amount', match([[[1, 2], [2, 4]]]), serve([[1, 2, 4]]), fair([2, 4]), top([[1, 2, 4]]), share([[6, 4]]), mix([[4, [1, 2], [1, 4]]])],
    ['Pier party', bigger([[2, 4], [2, 3], [3, 4]]), share([[5, 4], [9, 2]]), line([[2, 4, 8], [2, 3, 6], [2, 5, 10]]), cut([2, 4]), bigger([[4, 8], [3, 10], [5, 10], [6, 10]]), mix([[4, [1, 2], [1, 4], [1, 4]]])]
  ],
  grade_2: [
    ['Thirds', fair([3]), cut([3]), serve([[1, 3], [2, 3]]), share([[1, 3]]), top([[1, 3], [2, 3]]), share([[4, 3]])],
    ['Sixths', cut([6]), serve([[4, 6], [5, 6]]), name([[1, 6], [5, 6], [2, 3]]), share([[1, 6], [5, 6]]), bigger([[3, 6], [2, 6], [4, 6]]), mix([[6, [1, 6], [3, 6]], [6, [2, 6], [3, 6]]])],
    ['Same amount', match([[[1, 3], [2, 6]]]), serve([[1, 3, 6]]), share([[2, 6]]), top([[2, 3, 6]]), match([[[2, 3], [4, 6]], [[1, 2], [3, 6]]]), serve([[1, 2, 6]])],
    ['Big orders', share([[5, 3], [7, 3], [8, 3]]), cut([3, 6]), share([[7, 4], [9, 4]]), line([[2, 3, 6], [3, 4, 6], [2, 4, 6]]), share([[9, 6], [8, 6]]), mix([[6, [1, 2], [1, 3]]])],
    ['Pier party', share([[10, 3], [10, 4]]), rather([[3, 6], [2, 3], [4, 6]]), mix([[6, [1, 2], [1, 3], [1, 6]]]), share([[8, 4], [6, 3], [9, 3]]), serve([[2, 3, 6]]), share([[10, 6], [7, 6]])]
  ],
  grade_3: [
    ['Eighths', cut([8]), serve([[3, 8], [5, 8], [7, 8]]), match([[[1, 4], [2, 8]]]), name([[3, 8], [5, 8], [7, 8]]), serve([[1, 4, 8], [3, 4, 8]]), share([[2, 8], [4, 8], [6, 8]])],
    ['Fifths and tenths', cut([5]), serve([[2, 5], [3, 5], [4, 5]]), share([[6, 5], [7, 5], [8, 5]]), cut([10]), match([[[1, 5], [2, 10]], [[2, 5], [4, 10]]]), serve([[2, 5, 10], [3, 5, 10]])],
    ['Same amount', match([[[1, 2], [4, 8]], [[3, 4], [6, 8]]]), top([[1, 2, 8], [3, 4, 8]]), share([[2, 10], [4, 10], [5, 10]]), match([[[1, 3], [2, 6]], [[2, 3], [4, 6]]]), serve([[1, 2, 10], [4, 5, 10]]), share([[12, 8], [10, 8]])],
    ['Big orders', share([[13, 4], [15, 4], [11, 3], [14, 3]]), rather([[5, 10], [8, 10], [5, 6]]), mix([[8, [1, 2], [1, 4], [1, 8]], [8, [3, 8], [1, 4]]]), share([[20, 8], [18, 8]]), line([[3, 5, 8, 10], [2, 4, 6, 10]]), share([[13, 10], [15, 10]])],
    ['Pier party', share([[17, 5], [18, 5], [19, 5]]), mix([[10, [1, 2], [1, 5], [1, 10]], [10, [2, 5], [1, 2]]]), match([[[1, 2], [5, 10]], [[3, 5], [6, 10]]]), share([[20, 6], [14, 6], [16, 6]]), serve([[3, 4, 8], [4, 5, 10]]), share([[19, 2], [18, 4], [20, 4]])]
  ]
};
/* The knives a grade can use when friends share */
const KNIVES = { grade_1: [2, 4], grade_2: [2, 3, 4, 6], grade_3: [2, 3, 4, 5, 6, 8, 10] };

const like = (a, b) => a.type === b.type && JSON.stringify([a.f, a.n, a.pizzas, a.friends, (a.options || []).slice().sort()]) === JSON.stringify([b.f, b.n, b.pizzas, b.friends, (b.options || []).slice().sort()]);
function shift(grade, n) {
  const jobs = [];
  PLAN[grade][n].slice(1).forEach(make => {
    let j = make();
    for (let i = 0; i < 20 && jobs.some(k => like(j, k)); i++) j = make();
    jobs.push(j);
  });
  return jobs;
}

return { WORD, PART, TOPPINGS, FIRST, PRIZES, TEXT, FACTS, PLAN, KNIVES, TICKS, frac, simple, same, even, shuffle, pick, shift, cap, seed(f) { rnd = f; } };
})();
if (typeof module !== 'undefined') module.exports = PizzaTasks;
