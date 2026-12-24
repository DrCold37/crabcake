/* node docs/sprout-source/check.js [lines.json] : checks every plant and job of Sprout Garden.
   With a file name it also writes every sentence the game can say: { sprout: [...], "facts-sprout": [...] } */
const fs = require('fs'), path = require('path'), assert = require('assert');
const P = require('../../games/sprout-garden/plants.js'), root = path.join(__dirname, '../..');
const { NEEDS, TOOLS, TOOLBOX, PARTS, TEXT, DEPTH, PLANTS, FRIENDS } = P;
const words = new Set(), facts = new Set(), art = new Set();
const hear = s => { assert(s && typeof s === 'string', 'an empty line'); words.add(s); };
const page = fs.readFileSync(root + '/games/sprout-garden/game.js', 'utf8');
const sizes = eval(fs.readFileSync(root + '/games/sprout-garden/art.js', 'utf8') + ';SproutArt');
let jobs = 0;
for (const [key, p] of Object.entries(PLANTS)) {
  assert.strictEqual(p.look.length, p.jobs.length + 1, key + ': one look for every job and one for the end');
  p.look.forEach((l, i) => assert(l >= (p.look[i - 1] || 0) && l <= 4, key + ': a plant never shrinks'));
  assert(FRIENDS[p.friend], key + ' has no friend');
  assert.strictEqual(sizes[key].length, 4);
  [1, 2, 3, 4].forEach(n => art.add(key + '-' + n));
  facts.add(p.fact);
  p.jobs.forEach((j, i) => {
    jobs++;
    if (j.type === 'care') {
      const n = NEEDS[j.need];
      assert(TOOLBOX[p.grade].includes(n.tool), key + ': no tool for ' + j.need);
      assert(p.look[i] >= 1, key + ': nothing to care for yet');
      [n.clue, n.why].forEach(hear);
    } else if (j.type === 'sow') { hear(DEPTH[j.depth]); art.add('seed-' + key); }
    else if (j.type === 'parts') {
      const s = sizes.spots[j.lab ? 'lab' : key];
      j.ask.forEach(a => assert(s.at[a], key + ': no spot for ' + a));
      Object.keys(s.at).forEach(a => { hear(PARTS[a].is); hear(PARTS[a].ask); });
      art.add(j.lab ? 'flower-lab' : key + '-whole');
    } else if (j.type === 'ruler') {
      const o = P.rulerOptions(j.cm);
      assert(new Set(o).size === 3 && o.every(c => c > 0 && c <= 18));
      hear(P.tall(j.cm));
    } else if (j.type === 'pick') {
      [j.q, j.yes, j.hint].forEach(hear);
      assert.strictEqual(new Set(j.options.map(o => o[1])).size, 3, key + ': the same answer twice');
      j.options.forEach(o => art.add('pick-' + o[0]));
    } else if (j.type === 'bee') art.add('bloom-' + j.art);
    else if (j.type === 'harvest') { hear(j.say); [].concat(j.ripe, j.raw || []).forEach(f => art.add('fruit-' + f)); }
    else if (j.type === 'order') { assert(j.steps[0] === 'seed'); art.add('seed-' + key); }
    else assert.strictEqual(j.type, 'pull');
  });
}
Object.keys(TOOLS).forEach(t => art.add('tool-' + t));
Object.entries(FRIENDS).forEach(([k, f]) => { facts.add(f[1]); art.add('friend-' + k); });
Object.values(TEXT).forEach(hear);
const read = name => eval('(' + page.match(new RegExp('const ' + name + ' = (\\{[\\s\\S]*?\\n\\});'))[1] + ')');
Object.values(read('SAY')).forEach(hear);
const captain = read('CAPTAIN');
[captain.hello, ...captain.silly].forEach(hear);
const lost = [...art].filter(a => !fs.existsSync(root + '/assets/clay/sprout/' + a + '.webp'));
console.log(Object.keys(PLANTS).length + ' plants, ' + jobs + ' jobs checked.', words.size + ' lines for the Captain, ' + facts.size + ' for Finley.');
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ sprout: [...words], 'facts-sprout': [...facts] }, null, 1));
if (lost.length) { console.log('Pictures that are missing: ' + lost.join(' ')); process.exitCode = 1; }
