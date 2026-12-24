/* Makes thousands of rounds for every activity and checks them. Run: node docs/snow-day-source/check.js [lines.json]
   With a file name it also writes every line the game can say, for the recordings. */
const L = require('../../games/snow-day/levels.js'), W = require('../../games/snow-day/words.js'), fs = require('fs'), assert = require('assert');
const used = new Set();
for (const band of ['band_1', 'band_2']) for (const id in L.make) for (let level = 1; level < 5; level++) for (let i = 0; i < 1500; i++) {
  const rounds = L.make[id](band, level);
  for (const r of rounds) for (const q of r.waves || [r]) {
    const why = id + ' ' + JSON.stringify(q);
    used.add(q.say); assert(W.LINES[q.say], why);
    if (id === 'sled') assert(q.items.length === 3 && q.items.filter(x => x.ok).length === 1, why);
    if (id === 'bundle') assert(q.items.filter(x => q.wants.includes(x)).length === q.wants.length && q.items.every(x => q.wants.includes(x) ? W.LINES['w_' + x] : W.LINES[q.no[x]]), why);
    if (q.kind === 'read') assert(new Set(q.options).size === 3 && q.options.includes(q.temp), why);
    if (q.kind === 'compare') assert(q.temps[0] !== q.temps[1], why);
    if (q.kind === 'spot') assert(q.options.includes(q.right), why);
    if (q.kind === 'who') assert(new Set(q.options).size === q.options.length && q.options.includes(q.a), why);
    if (q.kind === 'miss') assert(q.options.filter(o => L.same(o, q.arm)).length === 1 && new Set(q.options.map(o => JSON.stringify(o))).size === q.options.length, why);
    if (q.kind === 'guess') assert(q.temp !== 0 && q.frozen === q.temp < 0, why);
  }
}
console.log('All rounds are fine.');
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ snow: [W.CAPTAIN.hello, ...W.CAPTAIN.silly, ...Object.values(W.LINES)], 'facts-snow': [...Object.values(W.ANIMALS).map(a => a[2]), ...Object.values(W.ENDS).flat()] }, null, 1));
