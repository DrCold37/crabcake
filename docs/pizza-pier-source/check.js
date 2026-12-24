/* node check.js [lines.json] : makes every shift 300 times without a screen and checks every pizza, fraction and answer.
   With a file name it also writes every sentence the game can say: { pizza: [...], "facts-pizza": [...] } */
const T = require('../../games/pizza-pier/tasks.js'), fs = require('fs'), assert = require('assert');
const words = new Set(), hear = s => words.add(s), kinds = {}, X = T.TEXT;
const value = ([a, b]) => a / b, close = (a, b) => Math.abs(a - b) < 1e-9;
const equal = f => T.simple(f)[1] === f[1] ? X.is(f) : X.sameAs(f);
const fromWords = w => { for (const b in T.PART) for (let a = 1; a < b; a++) if (T.frac([a, +b]) === w) return a / b; assert.fail('no fraction: ' + w); };
const amount = t => { // reads "Each friend gets one and one half pizzas!" back into a number
  let m = t.match(/^Each friend gets (\d+) pizzas?!$/); if (m) return +m[1];
  m = t.match(/^Each friend gets (\w+) and (.+) pizzas!$/); if (m) return T.WORD.indexOf(m[1]) + fromWords(m[2]);
  return fromWords(t.match(/^Each friend gets (.+) of a pizza!$/)[1]);
};
function check(j, grade) {
  kinds[grade + ' ' + j.type] = (kinds[grade + ' ' + j.type] || 0) + 1;
  j.say.forEach(hear);
  if (j.options) assert(j.options.length >= 2, 'too few answers ' + JSON.stringify(j));
  if (j.type === 'fair') {
    hear(X.cutDone(j.n));
    j.options.forEach((o, i) => {
      assert.strictEqual(o.cuts.length, j.n);
      const gaps = o.cuts.map((c, k) => (k + 1 < j.n ? o.cuts[k + 1] : o.cuts[0] + 360) - c);
      assert(gaps.every(g => g > 10)); assert.strictEqual(gaps.every(g => close(g, 360 / j.n)), i === j.value);
      if (i !== j.value) assert(Math.max(...gaps) > Math.min(...gaps) * 1.45, 'hard to see: ' + gaps);
    });
  }
  if (j.type === 'cut') { assert.strictEqual(j.ticks % j.n, 0); hear(X.cutDone(j.n)); }
  if (j.type === 'serve') { assert(Number.isInteger(j.need) && j.need < j.n && close(j.need / j.n, value(j.f))); hear(equal([j.need, j.n])); hear(X.need(j.n, j.need)); }
  if (j.type === 'top' || j.type === 'mix') {
    let sum = 0;
    j.order.forEach(o => { assert(Number.isInteger(o.need) && close(o.need / j.n, value(o.f))); sum += o.need; hear(X.top(o.t, o.f)); hear(X.need(j.n, o.need)); hear(X.is(o.f)); hear(equal([o.need, j.n])); });
    assert(sum <= j.n, 'does not fit'); assert.strictEqual(new Set(j.order.map(o => o.t)).size, j.order.length);
  }
  if (j.type === 'name') { const v = j.options.map(fromWords); assert.strictEqual(j.options.length, 3); assert.strictEqual(new Set(v.map(x => x.toFixed(6))).size, 3); assert.strictEqual(v.filter(x => close(x, value(j.f))).length, 1); assert.strictEqual(j.value, T.frac(j.f)); hear(X.is(j.f)); }
  if (j.type === 'bigger') { assert(j.options.every(n => n === j.value || 1 / n < 1 / j.value)); hear(X.is([1, j.value])); }
  if (j.type === 'rather') { const best = Math.max(...j.options.map(fromWords)); assert(close(fromWords(j.value), best)); j.options.forEach(o => hear(T.cap(o) + '!')); }
  if (j.type === 'line') { assert.strictEqual(new Set(j.options).size, j.options.length); assert(j.options.some((n, i) => i && j.options[i - 1] > n)); }
  if (j.type === 'match') { assert.strictEqual(j.options.length, 3); assert.strictEqual(j.options.filter(o => close(value(o), value(j.f))).length, 1); assert.strictEqual(j.options[j.value], j.twin); hear(X.sameAs(j.twin)); }
  if (j.type === 'share') {
    assert.strictEqual(new Set(j.options).size, 3, JSON.stringify(j)); assert(j.options.includes(j.value));
    assert.strictEqual(j.options.filter(o => close(amount(o), j.pizzas / j.friends)).length, 1); assert(close(amount(j.value), j.pizzas / j.friends));
    hear(j.value);
    const left = j.pizzas % j.friends, ok = T.KNIVES[grade].filter(k => left * k % j.friends === 0);
    if (left) assert(ok.length, 'nobody can cut this'); else assert(grade !== 'grade_1');
    if (left) ok.forEach(k => { const f = [left * k / j.friends, k]; if (T.simple(f)[1] !== k) hear(X.sameAs(f)); });
  }
}
let jobs = 0;
for (const grade in T.PLAN) for (let n = 0; n < 5; n++) for (let i = 0; i < 300; i++) { const s = T.shift(grade, n); assert.strictEqual(s.length, 6); s.forEach(j => { check(j, grade); jobs++; }); }
assert.strictEqual(T.PRIZES.length, 15);
T.PRIZES.forEach(p => assert(p.startsWith('base-') || T.TOPPINGS[p]));
Object.values(X).forEach(t => { if (typeof t === 'string') hear(t); });
Object.keys(T.TOPPINGS).forEach(t => hear(X.topping(t)));
for (const b in T.PART) for (let a = 1; a < b; a++) hear(X.is([a, +b])); // the child's own pizzas can show any of these
console.log(jobs + ' jobs checked, all right.', words.size + ' sentences'); console.log(kinds);
if (process.argv[2]) {
  const page = fs.readFileSync(__dirname + '/../../games/pizza-pier/game.js', 'utf8');
  const read = name => eval('(' + page.match(new RegExp('const ' + name + ' = (\\{[\\s\\S]*?\\n\\});'))[1] + ')');
  Object.values(read('SAY')).forEach(hear);
  const captain = read('CAPTAIN');
  [captain.hello, ...captain.silly].forEach(hear);
  fs.writeFileSync(process.argv[2], JSON.stringify({ pizza: [...words], 'facts-pizza': T.FACTS }, null, 1));
  console.log(words.size, 'sentences for the Captain');
}
