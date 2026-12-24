/* Checks every Build-It Bay level: node docs/build-it-bay-source/check.js [lines.json]
   Every bridge answer must hold and use exactly `par` pieces, the bare road must fail where support is the
   point, and every machine must have a way to win and a way to lose. With a file name after it, it also
   writes every line the Captain (build) and Finley (facts-build) say. */
const E = require('../../games/build-it-bay-engine.js'), L = require('../../games/build-it-bay-levels.js');
let bad = 0, count = 0;
const fail = (at, what) => { bad++; console.log('PROBLEM', at, what); };
const crab = [L.HELLO, ...L.SILLY, ...Object.values(L.SAY)], facts = [];
function check(l, at) {
  count++;
  if (l.type === 'bridge') {
    const sol = L.solution(l), { all, fixed } = E.pegs(l), known = p => all.some(q => q[0] === p[0] && q[1] === p[1]);
    if (sol.length !== l.par) fail(at, 'answer has ' + sol.length + ' pieces, par is ' + l.par);
    sol.forEach(p => {
      if (!l.kinds.includes(p.kind) || !known(p.a) || !known(p.b) || !E.canJoin(p.kind, p.a, p.b, fixed)) fail(at, 'answer has a piece nobody can build: ' + JSON.stringify(p));
    });
    const r = E.testBridge(l, sol);
    if (!r.ok) fail(at, 'answer falls down');
    if (r.worst > .95) fail(at, 'answer only just holds: ' + r.worst.toFixed(2));
    if (l.kinds.length > 1 && E.testBridge(l, sol.filter(p => p.kind === 'road')).ok) fail(at, 'the bare road holds');
    // no piece of the answer is spare
    sol.forEach(p => { if (E.testBridge(l, sol.filter(q => q !== p)).ok) fail(at, 'can be done without ' + JSON.stringify(p)); });
    console.log(at.padEnd(32), 'pieces', l.par, 'load on the busiest piece', Math.round(r.worst * 100) + '%');
  } else {
    const all = E.choices(l).map(c => ({ c, r: E.RUN[l.type](l, c) })), good = all.filter(x => x.r.ok), top = E.best(l);
    if (!good.length) fail(at, 'nobody can win');
    if (good.length === all.length) fail(at, 'every choice wins');
    console.log(at.padEnd(32), good.length + ' of ' + all.length + ' choices win; best:', good.filter(x => x.r.cost === top).map(x => JSON.stringify(x.c)).join(' '));
  }
}
L.AREAS.forEach(a => {
  crab.push(a.intro);
  a.levels.forEach((l, i) => {
    const at = a.name + ' ' + (i + 1);
    crab.push(l.say); facts.push(l.fact);
    if (l.hint) crab.push(l.hint);
    if (l.steps) l.steps.forEach((s, k) => { crab.push(s.ask); check(s, at + ', step ' + (k + 1)); }); else check(l, at);
  });
});
if (process.argv[2]) require('fs').writeFileSync(process.argv[2], JSON.stringify({ build: crab, 'facts-build': facts }, null, 1));
console.log(bad ? bad + ' problems' : 'All ' + count + ' builds work');
process.exitCode = bad ? 1 : 0;
