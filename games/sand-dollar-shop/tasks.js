/* Sand Dollar Shop: what happens on each shop day, and every sentence the game can say.
   No page code in here, so docs/sand-dollar-source/check.js can run it in Node.
   All money is in cents. A time is [hour 1-12, minute]. */
const ShopTasks = (() => {
'use strict';

/* Pennies left the shops in 2013, so every price ends in 0 or 5 */
const MONEY = {
  5: { name: 'nickel', mm: 21.2 }, 10: { name: 'dime', mm: 18.03 }, 25: { name: 'quarter', mm: 23.88 },
  100: { name: 'loonie', mm: 26.5 }, 200: { name: 'toonie', mm: 28 },
  500: { name: '5 dollar bill', bill: true }, 1000: { name: '10 dollar bill', bill: true },
  2000: { name: '20 dollar bill', bill: true }, 5000: { name: '50 dollar bill', bill: true }
};
/* Small things cost cents, big things cost dollars */
const SMALL = {
  lemonade: 'some lemonade', icecream: 'an ice cream cone', watermelon: 'a watermelon pop', popsicle: 'a popsicle',
  seashell: 'a seashell', cookie: 'a star cookie', pinwheel: 'a pinwheel', bubbles: 'some bubbles'
};
const BIG = {
  ball: 'a beach ball', bucket: 'a sand bucket', sunglasses: 'some sunglasses', necklace: 'a shell necklace',
  kite: 'a kite', hat: 'a sun hat', towel: 'a beach towel', sailboat: 'a toy sailboat', flipflops: 'some flip-flops', ring: 'a swim ring'
};
const ITEMS = { ...SMALL, ...BIG };

/* ---------- words ---------- */
const price = c => c < 100 ? c + '¢' : c % 100 ? '$' + (c / 100).toFixed(2) : '$' + c / 100;
const dollars = c => c / 100 + (c === 100 ? ' dollar' : ' dollars');
const amount = c => (c < 100 ? c + ' cents' : dollars(c - c % 100) + (c % 100 ? ' and ' + c % 100 + ' cents' : '')) + '!';
const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const MINUTES = { 5: 'oh five', 10: 'ten', 20: 'twenty', 25: 'twenty-five', 35: 'thirty-five', 40: 'forty', 50: 'fifty', 55: 'fifty-five', 15: 'fifteen', 30: 'thirty', 45: 'forty-five' };
const digital = ([h, m]) => h + ':' + String(m).padStart(2, '0');
const inWords = ([h, m]) => m === 0 ? h + ' o’clock' : m === 30 ? 'Half past ' + h : m === 15 ? 'Quarter past ' + h : m === 45 ? 'Quarter to ' + (h % 12 + 1) : digital([h, m]);
const cap = s => s[0].toUpperCase() + s.slice(1);
/* { show, say }: the screen shows 4:35, the Captain says "Four thirty-five!" */
const clockLine = (t, numbers) => {
  if (numbers || t[1] % 15) return { show: digital(t), say: t[1] ? cap(NUMBERS[t[0]]) + ' ' + MINUTES[t[1]] + '!' : t[0] + ' o’clock!' };
  return { show: inWords(t), say: inWords(t) + '!' };
};
const wants = id => 'Someone wants ' + ITEMS[id] + '.';
const alsoWants = id => 'They want ' + ITEMS[id] + ', too.';
const paid = c => 'They gave you ' + dollars(c) + '.';

const TEXT = {
  open: 'Time to open the shop! Set the clock.', close: 'Time to close the shop! Set the clock.',
  read: 'What time is it?', find: v => 'Can you find the ' + MONEY[v].name + '?', more: 'Which one is worth more?',
  count: 'How much money is this?', pay: 'Help them pay!', ways: 'Can you make it two different ways?', again: 'Now make it with different money!',
  change: 'How much change do they get?', total: 'How much is that all together?',
  is: v => 'That is the ' + MONEY[v].name + '.',
  // after a slip
  countHint: 'Start with the biggest coin, then count up.', billHint: 'Start with the biggest bill, then count up.', sameCoins: 'Say the number on each coin and keep adding.',
  tooMuch: 'That is too much. Take some back.', tooLittle: 'Not enough yet. Add some more.',
  changeMore: 'They need more change. Count up from the price.', changeLess: 'That is too much change. Count up from the price.',
  same: 'You made it that way already. Try different money!', totalHint: 'Add the two prices together.',
  size: 'A bigger coin is not always worth more. Look at the number!', look: 'Look at the number on it.',
  hour: 'The short hand shows the hour. Try again.', minute: 'The long hand shows the minutes. Try again.',
  laterHint: 'Move the long hand forward and count the minutes.', longHint: 'Think about doing it yourself.'
};
const LATER = [
  [10, 'The ice cream truck comes in 10 minutes. What time will it be?'],
  [15, 'The cookies are ready in 15 minutes. What time will it be?'],
  [20, 'The boat comes back in 20 minutes. What time will it be?'],
  [30, 'The puppet show starts in 30 minutes. What time will it be?'],
  [45, 'The kite race starts in 45 minutes. What time will it be?'],
  [60, 'Your friend comes to help in 1 hour. What time will it be?']
];
/* number, the right unit, question */
const LONG = [
  [5, 'minutes', 'About how long does it take to eat a popsicle?'],
  [5, 'seconds', 'About how long does it take to put on a sun hat?'],
  [10, 'hours', 'About how long do you sleep at night?'],
  [2, 'minutes', 'About how long should you brush your teeth?'],
  [3, 'hours', 'About how long is a big trip to the beach?'],
  [10, 'minutes', 'About how long does it take to eat an ice cream cone?'],
  [2, 'seconds', 'About how long does it take to pop a bubble?'],
  [20, 'minutes', 'About how long does it take to build a sandcastle?']
];
const FACTS = [
  'The loonie gets its name from the loon on it. A loon is a water bird.',
  'The loonie is not a perfect circle. It has eleven sides!',
  'The toonie is made with two colours of metal, silver on the outside and gold in the middle.',
  'The toonie has a polar bear on it.',
  'The ship on the dime is the Bluenose, a very fast sailing ship from Nova Scotia.',
  'The dime is our smallest coin, but it is worth more than the nickel.',
  'The quarter has a caribou on it. Caribou are also called reindeer.',
  'A quarter means one fourth. Four quarters make one dollar.',
  'The beaver on the nickel is a symbol of Canada.',
  'Canada stopped giving out pennies in 2013, so prices paid with coins end in 0 or 5.',
  'Canadian bills are made of a thin plastic, so they do not fall apart when they get wet.',
  'Every Canadian bill has its own colour. The five is blue and the ten is purple.',
  'A sand dollar is a real sea animal. It is a cousin of the sea star.',
  'A living sand dollar is fuzzy and dark. The white ones on the beach are empty shells.',
  'One hour has 60 minutes. One minute has 60 seconds.',
  'The long hand goes all the way around the clock in one hour.'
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
const sum = a => a.reduce((x, y) => x + y, 0);
const key = coins => coins.slice().sort((a, b) => a - b).join('+');
const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
/* fewest coins and bills for an amount */
function fewest(c, kinds) {
  const out = [];
  kinds.slice().sort((a, b) => b - a).forEach(k => { while (c >= k) { out.push(k); c -= k; } });
  return c ? null : out;
}
/* a mixed handful that adds up exactly: swap some coins for smaller ones */
function handful(c, kinds, most) {
  const out = fewest(c, kinds);
  for (let tries = 0; tries < 6; tries++) {
    const i = int(0, out.length - 1), smaller = kinds.filter(k => k < out[i]);
    const swap = smaller.length && fewest(out[i], smaller);
    if (swap && out.length - 1 + swap.length <= most) out.splice(i, 1, ...swap);
  }
  return out.sort((a, b) => b - a);
}
/* the right answer and two near misses */
function near(c, steps) {
  const wrong = shuffle(steps.flatMap(s => [c - s, c + s])).filter((v, i, a) => v > 0 && a.indexOf(v) === i);
  return shuffle([c, ...wrong.slice(0, 2)]);
}
const small = () => pick(Object.keys(SMALL)), big = () => pick(Object.keys(BIG));
const itemFor = c => c < 300 ? small() : big();

/* ---------- the jobs in a shop day ---------- */
const COINS = [5, 10, 25], LOON = [100, 200], BILLS = [500, 1000, 2000];
const find = kinds => () => { const o = shuffle(kinds).slice(0, 4); const v = pick(o); return { type: 'find', value: v, options: o, say: [TEXT.find(v)] }; };
const more = pairs => () => { const o = shuffle(pick(pairs)); return { type: 'more', value: Math.max(...o), options: o, say: [TEXT.more] }; };
const count = (amounts, kinds, most) => function again() {
  const c = pick(amounts), coins = handful(c, kinds, most), same = new Set(coins).size === 1;
  if (coins.length < 2) return again();
  return { type: 'count', coins, value: c, options: near(c, c < 300 ? [5, 10, 25] : c <= 1000 ? [100, 200] : [100, 500, 1000]), say: [TEXT.count],
    hint: same ? TEXT.sameCoins : coins.some(k => k >= 500) ? TEXT.billHint : TEXT.countHint };
};
const pay = (amounts, kinds, most) => () => {
  const c = pick(amounts), item = itemFor(c), coins = handful(c, kinds, most);
  const extra = shuffle(kinds.concat(kinds)).slice(0, Math.max(2, Math.min(3, 9 - coins.length)));
  return { type: 'pay', item, price: c, wallet: coins.concat(extra).sort((a, b) => b - a), say: [wants(item), amount(c), TEXT.pay] };
};
const ways = (amounts, kinds) => () => {
  const c = pick(amounts), item = itemFor(c);
  return { type: 'ways', item, price: c, till: kinds.filter(k => k <= c), say: [wants(item), amount(c), TEXT.ways] };
};
const tillFor = c => (c >= 100 ? [1000, 500, 200, 100] : COINS.slice().reverse()).filter(k => k <= Math.max(c, 25));
const change = (gives, step, least) => () => {
  const gave = pick(gives), c = pick(range(least || step, gave - step, step)), item = c < 100 ? small() : big();
  return { type: 'change', item, price: c, paid: gave, till: tillFor(gave - c), say: [wants(item), amount(c), paid(gave), TEXT.change] };
};
const total = (gives, top) => () => {
  const gave = pick(gives), a = int(2, top) * 100, b = int(2, top) * 100;
  const least = gave === 1000 ? 0 : gave / 2;
  if (a + b >= gave || a + b < least) return total(gives, top)();
  const [x, y] = shuffle(Object.keys(BIG));
  return { type: 'total', item: x, item2: y, price: a, price2: b, paid: gave, till: tillFor(gave - a - b), options: near(a + b, [100, 200, 1000].filter(s => s < a + b)),
    say: [wants(x), amount(a), alsoWants(y), amount(b), TEXT.total], then: [paid(gave), TEXT.change] };
};
const OPEN = [7, 8, 9, 10, 11], CLOSE = [3, 4, 5, 6], DAY = range(1, 12, 1);
const set = (when, minutes, numbers) => () => {
  const t = [pick(when === 'open' ? OPEN : CLOSE), pick(minutes)], line = clockLine(t, numbers);
  return { type: 'set', time: t, line, numbers, step: minutes.every(m => m === 0) ? 60 : numbers ? 5 : minutes.every(m => m % 30 === 0) ? 30 : 15, say: [TEXT[when], line] };
};
const read = (minutes, numbers) => () => {
  const [h, m] = [pick(OPEN.concat(CLOSE)), pick(minutes)], other = d => (h + d + 11) % 12 + 1;
  const swapped = [m === 0 ? 12 : Math.round(m / 5) || 12, h * 5 % 60];
  const wrong = shuffle([[other(1), m], [other(-1), m], ...minutes.filter(x => x !== m).map(x => [h, x])]);
  if (numbers) wrong.unshift(swapped);
  const seen = new Set([digital([h, m])]), o = [[h, m]];
  wrong.forEach(t => { if (o.length < 3 && !seen.has(digital(t))) { seen.add(digital(t)); o.push(t); } });
  return { type: 'read', time: [h, m], numbers, options: shuffle(o), say: [TEXT.read] };
};
const plus = ([h, m], add) => { const t = (h % 12) * 60 + m + add; return [Math.floor(t / 60) % 12 || 12, t % 60]; };
const later = adds => () => {
  const [add, text] = pick(LATER.filter(l => adds.includes(l[0]))), from = [pick([8, 9, 10, 11, 1, 2, 3, 4]), pick([0, 15, 30, 45, 5, 10, 20, 40])], to = plus(from, add);
  const o = [to], seen = new Set([digital(to), digital(from)]);
  shuffle([add - 5, add + 5, add + 60, add - 10, add + 15]).filter(x => x > 0).forEach(x => { const t = plus(from, x); if (o.length < 3 && !seen.has(digital(t))) { seen.add(digital(t)); o.push(t); } });
  return { type: 'later', from, add, time: to, numbers: true, options: shuffle(o), say: [text] };
};
const long = () => () => {
  const [n, unit, q] = pick(LONG), o = ['seconds', 'minutes', 'hours'].map(u => n + ' ' + u);
  return { type: 'long', value: n + ' ' + unit, options: o, say: [q, longChoices(n)] };
};
const longChoices = n => n + ' seconds, ' + n + ' minutes, or ' + n + ' hours?';

const H = [0], HALF = [0, 30], QUARTER = [0, 15, 30, 45], FIVE = [5, 10, 20, 25, 35, 40, 50, 55];
const d = (a, b) => range(a * 100, b * 100, 100);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
/* Six jobs a day. What each grade learns follows Ontario Mathematics 2020: see docs/sand-dollar-shop.md */
const PLAN = {
  grade_1: [
    ['Meet the coins', set('open', H), find([5, 10, 25, 100, 200]), more([[5, 10], [100, 25], [200, 100]]), pay(d(2, 5), LOON, 4), find([5, 10, 25, 100, 200]), read(H)],
    ['Nickels and dimes', set('open', H), count(range(20, 50, 10), [10], 5), count(range(15, 30, 5), [5], 6), pay(range(10, 30, 5), [5, 10], 4), more([[5, 10], [5, 25], [10, 25]]), set('close', H)],
    ['Meet the bills', set('open', HALF), find(BILLS.concat(5000)), more([[500, 1000], [2000, 500], [200, 500], [5000, 2000]]), pay(d(5, 10), [100, 200, 500], 4), count([1000, 1500, 2000, 2500, 3000], BILLS, 4), read(HALF)],
    ['Quarters join in', set('open', H), count([25, 30, 35, 40, 45, 50], COINS, 4), pay([25, 30, 35, 50], COINS, 4), find([5, 10, 25, 100, 200]), pay([35, 40, 45, 50], COINS, 5), read(HALF)],
    ['Busy Friday', set('open', HALF), pay(range(20, 50, 5), COINS, 5), count(d(6, 12), [100, 200, 500], 5), pay(d(8, 20), [100, 200, 500, 1000], 5), count(range(30, 50, 5), COINS, 5), set('close', HALF)]
  ],
  grade_2: [
    ['Up to one dollar', set('open', HALF), count(range(50, 100, 5), COINS, 6), pay(range(50, 100, 5), COINS, 6), ways([20, 25, 30], COINS), long(), read(HALF)],
    ['Two ways to pay', set('open', QUARTER), ways([30, 35, 40, 50], COINS), pay(range(60, 100, 5), COINS, 6), ways([50, 60, 75], COINS), long(), read([0, 15, 30])],
    ['Loonies and coins', set('open', QUARTER), count(range(105, 200, 5), COINS.concat(100), 6), pay(range(105, 200, 5), COINS.concat(100), 6), ways([100, 200], [5, 10, 25, 100]), long(), read(QUARTER)],
    ['Bills and more bills', set('open', QUARTER), count(d(15, 40), [100, 200, 500, 1000, 2000], 6), ways([1000, 1500, 2000], [100, 200, 500, 1000, 2000]), pay(d(21, 40), [100, 200, 500, 1000, 2000], 6), long(), set('close', QUARTER)],
    ['Busy Friday', set('open', QUARTER), ways([75, 80, 100, 150], [5, 10, 25, 100]), pay(range(110, 200, 5), COINS.concat(100), 6), count(d(20, 50), [100, 200, 500, 1000, 2000], 6), ways([1000, 2000, 2500], [100, 200, 500, 1000, 2000]), read(QUARTER)]
  ],
  grade_3: [
    ['First change', set('open', QUARTER, true), change([500], 100), change([1000], 100, 300), count(range(105, 200, 5), COINS.concat(100), 7), change([1000], 100, 200), read(FIVE, true)],
    ['Change from a loonie', set('open', FIVE, true), change([100], 5, 50), change([100], 5, 25), later([10, 15, 30]), change([100], 5, 10), read(FIVE, true)],
    ['Two things, please', set('open', FIVE, true), total([1000], 6), change([2000], 100, 900), total([2000], 11), later([15, 20, 30]), read(FIVE, true)],
    ['The big bills', set('open', FIVE, true), change([2000], 100, 300), total([2000], 12), change([5000], 100, 3000), later([20, 30, 45, 60]), set('close', FIVE, true)],
    ['Busy Friday', set('open', FIVE, true), total([2000, 5000], 24), change([100], 5, 5), later([20, 45, 60]), total([5000], 30), read(FIVE, true)]
  ]
};
function day(grade, n) {
  // the same thing isn't sold twice in one day
  const sold = new Set(), jobs = [];
  PLAN[grade][n].slice(1).forEach(make => {
    let j = make();
    for (let i = 0; i < 20 && j.item && (sold.has(j.item) || sold.has(j.item2) || jobs.some(k => k.type === j.type && k.price === j.price)); i++) j = make();
    if (j.type === 'find' || j.type === 'long') for (let i = 0; i < 20 && jobs.some(k => k.type === j.type && k.value === j.value); i++) j = make();
    if (j.item) sold.add(j.item).add(j.item2);
    jobs.push(j);
  });
  return jobs;
}

return { MONEY, ITEMS, SMALL, BIG, TEXT, FACTS, LONG, LATER, DAYS, PLAN, price, amount, digital, inWords, clockLine, wants, alsoWants, paid, longChoices, plus, sum, key, fewest, shuffle, pick, day,
  seed(f) { rnd = f; } };
})();
if (typeof module !== 'undefined') module.exports = ShopTasks;
