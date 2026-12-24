/* node check.js [lines.json] : plays every shop day 400 times without a screen and checks every sum, clock and answer.
   With a file name it also writes every sentence the game can say: { shop: [...], "facts-shop": [...] } */
const T = require('../../games/sand-dollar-shop/tasks.js'), fs = require('fs'), assert = require('assert');
const words = new Set(), kinds = {};
const hear = s => words.add(s.say || s);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const minutes = ([h, m]) => (h % 12) * 60 + m;
const five = c => assert(Number.isInteger(c) && c > 0 && c % 5 === 0, 'not a price in nickels: ' + c);
function reach(target, list) { // can some of these add up to the target?
  let set = new Set([0]);
  list.forEach(v => { set = new Set([...set, ...[...set].map(x => x + v)]); });
  return set.has(target);
}
function check(j, grade) {
  kinds[grade + ' ' + j.type] = (kinds[grade + ' ' + j.type] || 0) + 1;
  j.say.forEach(hear);
  if (j.price) { five(j.price); hear(T.amount(j.price)); assert(T.ITEMS[j.item]); }
  const spent = (j.price || 0) + (j.price2 || 0);
  if (j.options) {
    const o = j.options.map(x => Array.isArray(x) ? T.digital(x) : x);
    assert.strictEqual(new Set(o).size, o.length, 'the same answer twice: ' + o);
    assert(o.length >= 2);
    const right = j.type === 'total' ? spent : j.time ? T.digital(j.time) : j.value;
    assert.strictEqual(o.filter(x => x === right).length, 1, 'no right answer: ' + JSON.stringify(j));
  }
  if (j.type === 'find') { hear(T.TEXT.is(j.value)); j.options.forEach(v => hear(T.TEXT.is(v))); hear(T.amount(j.value)); }
  if (j.type === 'more') { assert.strictEqual(j.value, Math.max(...j.options)); hear(T.amount(j.value)); }
  if (j.type === 'count') { assert.strictEqual(j.coins.reduce((a, b) => a + b, 0), j.value); five(j.value); hear(T.amount(j.value)); assert(j.coins.length >= 2 && j.coins.length <= 8); }
  if (j.type === 'pay') { assert(reach(j.price, j.wallet), 'cannot pay ' + JSON.stringify(j)); assert(j.wallet.length <= 11, 'big wallet ' + j.wallet.length); }
  if (j.type === 'ways') { // at least two ways
    let ways = [1]; j.till.forEach(k => { for (let c = k; c <= j.price; c++) ways[c] = (ways[c] || 0) + (ways[c - k] || 0); });
    assert(ways[j.price] >= 2, 'only one way ' + JSON.stringify(j));
  }
  if (j.type === 'change' || j.type === 'total') {
    const back = j.paid - spent; five(back); hear(T.amount(back)); hear(T.amount(spent));
    assert(T.fewest(back, j.till), 'till cannot give ' + back); assert(T.fewest(back, j.till).length <= 10);
    if (j.then) j.then.forEach(hear);
  }
  if (j.time) { hear(T.clockLine(j.time, j.numbers)); assert(j.time[0] >= 1 && j.time[0] <= 12 && j.time[1] >= 0 && j.time[1] < 60); }
  if (j.type === 'later') assert.strictEqual((minutes(j.from) + j.add) % 720, minutes(j.time));
  if (j.type === 'set') assert.strictEqual(j.time[1] % (j.step === 60 ? 60 : j.step), 0);
  if (j.type === 'long') hear('About ' + j.value + '.');
}
// the words for a time say the same as its numbers
for (let h = 1; h <= 12; h++) for (const [m, w] of [[0, h + ' o’clock'], [15, 'Quarter past ' + h], [30, 'Half past ' + h], [45, 'Quarter to ' + (h === 12 ? 1 : h + 1)]]) assert.strictEqual(T.inWords([h, m]), w);
assert(same(T.plus([12, 45], 30), [1, 15]) && same(T.plus([11, 45], 15), [12, 0]));
let jobs = 0;
for (const grade in T.PLAN) for (let n = 0; n < 5; n++) for (let i = 0; i < 400; i++) T.day(grade, n).forEach(j => { check(j, grade); jobs++; });
Object.values(T.TEXT).forEach(t => { if (typeof t === 'string') hear(t); });
console.log(jobs + ' jobs checked, all right.', words.size + ' sentences'); console.log(kinds);
if (process.argv[2]) {
  const page = fs.readFileSync(__dirname + '/../../games/sand-dollar-shop/game.js', 'utf8');
  const read = name => eval('(' + page.match(new RegExp('const ' + name + ' = (\\{[\\s\\S]*?\\n\\});'))[1] + ')');
  Object.values(read('SAY')).forEach(hear);
  const captain = read('CAPTAIN');
  [captain.hello, ...captain.silly].forEach(hear);
  // every price and time, also the ones chance didn't bring up
  for (let c = 5; c <= 200; c += 5) hear(T.amount(c));
  for (let c = 300; c <= 5000; c += 100) hear(T.amount(c));
  for (let h = 1; h <= 12; h++) for (let m = 0; m < 60; m += 5) hear(T.clockLine([h, m], true));
  Object.keys(T.BIG).forEach(i => { hear(T.wants(i)); hear(T.alsoWants(i)); }); Object.keys(T.SMALL).forEach(i => hear(T.wants(i)));
  T.LONG.forEach(([n, unit, q]) => { hear(q); hear(T.longChoices(n)); hear('About ' + n + ' ' + unit + '.'); });
  fs.writeFileSync(process.argv[2], JSON.stringify({ shop: [...words], 'facts-shop': T.FACTS }, null, 1));
}
