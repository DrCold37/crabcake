/* node docs/captains-lookout-source/check.js [hunts per scene and age] : makes thousands of hunts and checks that each can always be finished, in any order */
const path = require('path'), { execFileSync } = require('child_process'), G = path.join(__dirname, '../../games/captains-lookout/');
const T = require(G + 'things.js'), H = require(G + 'hunt.js'), W = require(G + 'words.js'), N = +process.argv[2] || 1000;
const ids = Object.keys(T.THINGS), root = path.join(__dirname, '../..');
const sizes = JSON.parse(execFileSync('python3', ['-c', 'import sys,json\nfrom PIL import Image\nprint(json.dumps([Image.open(f).size for f in sys.argv[1:]]))', ...ids.map(i => root + T.THINGS[i].src.split('?')[0])]));
const aspect = id => { const [w, h] = sizes[ids.indexOf(id)]; return w / h; }, texts = new Set(W.all()), bad = [];
for (const scene of Object.keys(T.SCENES)) for (const band of ['band_1', 'band_2']) {
  let least = 99, hidden = 0, worst = 0; const asked = new Set(), seen = new Set();
  for (let n = 0; n < N; n++) {
    const h = H.make(scene, band), things = h.things.map(i => T.THINGS[i]); least = Math.min(least, things.length);
    if (h.clues.length !== (band === 'band_1' ? 5 : 6)) bad.push([scene, 'clues', h.clues.length]);
    if (new Set(things.map(t => t.word)).size !== things.length) bad.push([scene, 'two things with one word']);
    h.clues.forEach(c => {
      const f = things.map(t => H.fits(c, t)); asked.add(W.clue(c));
      if (f.includes(null)) bad.push([scene, W.clue(c), 'arguable', things[f.indexOf(null)].id]);
      if (f.filter(Boolean).length < c.need) bad.push([scene, W.clue(c), 'too few']);
      if (!texts.has(W.clue(c))) bad.push(['no text', W.clue(c)]);
    });
    h.clues.filter(c => c.type === 'riddle').forEach(c => T.THINGS[c.id].near.forEach(i => { if (h.things.includes(i)) bad.push([scene, c.id, 'the riddle fits this too', i]); }));
    things.forEach(t => { seen.add(t.id); if (h.clues.filter(c => H.fits(c, t)).length > 1) bad.push([scene, t.id, 'fits two clues']); });
    if (n % 10 === 0) {
      const p = H.place(scene, h.things, aspect), all = Object.values(p);
      all.forEach((a, i) => { if (a.x - a.w / 2 < 0 || a.x + a.w / 2 > 100 || a.y - a.h < -.01 || a.y > 75) bad.push([scene, 'outside', Object.keys(p)[i], a]); all.slice(i + 1).forEach(b => { const o = H.overlap(a, b); worst = Math.max(worst, o); if (o > .4) hidden++; }); });
    }
  }
  console.log(scene, band, 'things from', least, '| different clues', asked.size, '| never seen:', T.SCENES[scene].things.filter(i => !seen.has(i)).join(' ') || '-', '| most covered', worst.toFixed(2), 'over 40%:', hidden);
}
console.log(texts.size, 'texts,', bad.length ? bad.length + ' PROBLEMS' : 'no problems'); bad.slice(0, 15).forEach(b => console.log(JSON.stringify(b)));
process.exitCode = bad.length ? 1 : 0;
