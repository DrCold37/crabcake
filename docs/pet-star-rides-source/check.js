// node docs/pet-star-rides-source/check.js [lines.json] : tests thousands of rides, and writes out every line for recording
const L = require('../../games/pet-star-rides/levels.js'), W = require('../../games/pet-star-rides/words.js'), fs = require('fs');
const bad = new Set(), need = (ok, why) => { if (!ok) bad.add(why); }, texts = new Set(Object.values(W.LINES)), sizes = {};
for (const kind of ['colour', 'number', 'letter']) for (const band of ['band_1', 'band_2']) for (let i = 0; i < 3000; i++) {
  const r = L.make(kind, band), id = kind + ' ' + band;
  need(r.sections.length === 6 && new Set(r.sections.map(s => s.target)).size === 6, id + ': six different targets');
  sizes[id] = sizes[id] || r.length; need(Math.abs(sizes[id] - r.length) < 1e-9, id + ': same length every time');
  let last = -1;
  for (const s of r.sections) {
    need(texts.has(W.ask(kind, s.target)), 'no line for ' + s.target);
    need(s.stars.filter(x => x.ok).length === L.BANDS[band].right, id + ': number of right stars');
    s.stars.forEach((x, k) => {
      need(x.at > last, id + ': order'); last = x.at; need(x.what !== undefined && x.ok === (x.what === s.target), id + ': wrong star equals target ' + x.what);
      if (k) need(x.y !== s.stars[k - 1].y, id + ': neighbours at one height');
      if (kind === 'colour' && !x.ok) need(!L.clash(x.what, s.target), id + ': colours too close');
    });
  }
}
const time = (band, step) => { let t = 0, steps = 0, d = 0; const r = L.make('colour', band), all = r.sections.flatMap(s => s.stars); while (d < r.length) { d += L.speed(band, steps) / 50; t += .02; while (all.length && all[0].at < d + .5) steps = Math.max(-3, Math.min(L.TOP, steps + step(all.shift()))); } return t.toFixed(0) + 's'; };
for (const b of ['band_1', 'band_2']) console.log(b, 'every right star', time(b, s => s.ok ? 1 : 0), '| nothing', time(b, () => 0), '| everything', time(b, s => s.ok ? 1 : -1.5), '| only wrong', time(b, s => s.ok ? 0 : -1.5));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ rides: [W.CAPTAIN.hello, ...W.CAPTAIN.silly, ...Object.values(W.LINES), ...Object.values(W.PETS)], 'facts-rides': Object.values(W.FACTS).flat() }, null, 1));
console.log(bad.size ? [...bad] : 'all fine'); process.exit(bad.size ? 1 : 0);
