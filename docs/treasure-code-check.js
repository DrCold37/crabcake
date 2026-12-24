/* Checks every Treasure Code level: node docs/treasure-code-check.js
   The answer must win on every map, a broken program must fail, and the block limit must fit the answer. */
const E = require('../games/treasure-code-engine.js'), D = require('../data/treasure-code.json');
let bad = 0;
const fail = (where, what) => { bad++; console.log('PROBLEM', where, what); };
const OPS = l => new Set(JSON.stringify(E.parse(l)).match(/"op":"\w+"/g));
for (const isle of D.islands) isle.levels.forEach((l, i) => {
  const at = isle.name + ' ' + (i + 1), size = E.count(E.parse(l.sol)) + E.count(E.parse(l.solF));
  const play = (a, b) => l.maps.map(m => E.run(E.readMap(m), E.parse(a), E.parse(b)));
  play(l.sol, l.solF).forEach((r, k) => { if (!r.ok) fail(at, 'answer fails on map ' + (k + 1) + ': ' + r.why); });
  if (l.kind === 'fix' && play(l.start, l.startF).every(r => r.ok)) fail(at, 'the broken code works');
  if (l.max && l.max < size) fail(at, 'limit is smaller than the answer');
  const used = OPS(l.sol + ' ' + (l.solF || ''));
  if (used.has('"op":"dig"') && !l.dig) fail(at, 'needs the dig block');
  if (used.has('"op":"wait"') && !l.wait) fail(at, 'needs the wait block');
  // without repeats, is there a shorter way?
  if (isle.id === 'steps' && l.kind !== 'guess') {
    const ops = isle.blocks.concat(l.dig ? 'dig' : []), map = E.readMap(l.maps[0]);
    let codes = [''];
    for (let n = 1; n < size; n++) {
      codes = codes.flatMap(c => ops.map(o => c + ' ' + o)).filter(c => ['', 'short', 'past', 'gem'].includes(E.run(map, E.parse(c)).why));
      if (codes.some(c => E.run(map, E.parse(c)).ok)) { fail(at, 'can be done in ' + n); break; }
    }
  }
});
console.log(bad ? bad + ' problems' : 'All ' + D.islands.reduce((n, i) => n + i.levels.length, 0) + ' levels work');
process.exitCode = bad ? 1 : 0;
