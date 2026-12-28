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
// different players: what each scores and how long the ride takes, on average over 200 rides
const ride = (band, tap) => { let sum = 0, time = 0; for (let i = 0; i < 200; i++) { const r = L.make('colour', band), all = r.sections.flatMap(s => s.stars), me = L.tally(); let d = 0, t = 0; while (d < r.length) { d += L.speed(band, me.steps) / 50; t += .02; while (all.length && all[0].at < d + .5) { const s = all.shift(), hit = tap(s); if (hit) s.ok ? me.catchStar() : me.wrongStar(); else if (s.ok) me.missStar(); } } sum += me.score + L.quick(band, r.length, t * 1000); time += t; } return [Math.round(sum / 200), Math.round(time / 200)]; };
const some = share => s => s.ok && Math.random() < share, PLAYERS = { 'every star': some(1), '9 in 10': some(.9), '3 in 4': some(.75), half: some(.5), 'a quarter': some(.25), nothing: () => false, 'taps everything': () => true };
for (const b of ['band_1', 'band_2']) { const got = Object.entries(PLAYERS).map(([n, tap]) => [n, ...ride(b, tap)]); got.forEach(([n, score, t]) => console.log(b, n.padEnd(16), String(score).padStart(5), 'points', t + 's', L.medal(b, score))); got.slice(1, 5).forEach((g, i) => need(got[i][1] > g[1] * 1.15 && got[i][2] < g[2], b + ': ' + got[i][0] + ' must clearly beat ' + g[0])); need(got[6][1] < got[3][1], b + ': tapping everything must not pay'); }
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ rides: [W.CAPTAIN.hello, ...W.CAPTAIN.silly, ...Object.values(W.LINES), ...Object.values(W.PETS)], 'facts-rides': Object.values(W.FACTS).flat() }, null, 1));
console.log(bad.size ? [...bad] : 'all fine'); process.exit(bad.size ? 1 : 0);
