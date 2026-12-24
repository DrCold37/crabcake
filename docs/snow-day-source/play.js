// node docs/snow-day-source/play.js [activity ...] : plays every level in both age groups in a real browser, ten times as fast, with one mistake per question.
// SOUND=1 LEVELS=2 plays at the real speed with the voices on and lists lines without a recording.
// Needs Playwright and the site on http://localhost:8123 (python3 -m http.server 8123)
const { chromium } = require('playwright');
(async () => {
  const want = process.argv.slice(2), ids = want.length ? want : ['bundle', 'sled', 'melt', 'animals', 'thermo', 'flake'], browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  await Promise.all(ids.map(async id => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' })).newPage(), bad = [];
    page.on('pageerror', e => bad.push(e.message)); page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
    await page.addInitScript(sound => { const t = window.setTimeout; if (!sound) window.setTimeout = (f, ms, ...a) => t(f, (ms || 0) / 10, ...a); localStorage.setItem('ck_snowday_progress', JSON.stringify({ sound })); }, !!process.env.SOUND);
    await page.goto('http://localhost:8123/games/snow-day.html');
    for (const band of (process.env.BAND || 'band_1 band_2').split(' ')) for (const level of (process.env.LEVELS || '1 2 3 4').split(' ')) {
      const ok = await page.evaluate(([id, band, level]) => {
        SnowProgress.state.done[band] = { [id]: level - 1 }; const G = SnowDay.G, make = SnowLevels.make, keep = make[id]; let rounds; make[id] = (...a) => rounds = keep(...a);
        SnowProgress.band = band; SnowDay.start(id); make[id] = keep;
        const slip = new Set(), $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], tray = () => all('#tray button');
        const by = n => $(`#play [aria-label="${n}"]`), NAMES = { pants: 'Snow pants', boots: 'Winter boots', coat: 'Winter coat', hat: 'Woolly hat', scarf: 'Scarf', mitts: 'Mittens', raincoat: 'Raincoat', rainboots: 'Rubber boots', tee: 'T-shirt', shorts: 'Shorts', sunhat: 'Sun hat', sandals: 'Sandals' };
        return new Promise(done => {
          const t0 = performance.now(), timer = setInterval(() => {
            if (!$('#end').hidden) { clearInterval(timer); return done(rounds.length + ' rounds, ' + G.misses + ' mistakes'); }
            if (performance.now() - t0 > 150000) { clearInterval(timer); return done('STUCK in round ' + G.round + ' ' + JSON.stringify(rounds[G.round])); }
            const r = rounds[G.round]; if (!r) return;
            if (id === 'sled') { const v = G.view; if (!v || !v.items) return; const it = v.items.find(i => i.ok && !i.n.classList.contains('caught')); if (it) v.steer(it.l); return; }
            if (!G.open || !$('#play .stage').children.length) return;
            const first = !slip.has(G.round); slip.add(G.round);
            const hit = (right, wrong) => (first && wrong ? wrong : right).click(), other = b => tray().find(x => x !== b) || all('.is-day').find(x => x !== b);
            if (id === 'bundle') { const no = r.items.find(k => !r.wants.includes(k)); if (first) by(NAMES[no]).click(); else r.wants.forEach(k => by(NAMES[k]).click()); }
            else if (id === 'melt') { const i = r.kind === 'make' ? (r.cold ? 0 : 1) : r.kind === 'state' ? (r.solid ? 0 : 1) : r.kind === 'spot' ? r.options.indexOf(r.right) : r.frozen ? 0 : 1, b = tray()[i]; hit(b, other(b)); }
            else if (id === 'animals') { const b = tray()[r.kind === 'where' ? ['sleep', 'fly', 'stay'].indexOf(r.place) : r.options.indexOf(r.a)]; hit(b, other(b)); }
            else if (id === 'thermo') {
              if (r.kind === 'compare') { const d = all('.is-day'), b = d[r.temps.indexOf(r.right)]; hit(b, other(b)); }
              else if (r.kind === 'read') { const b = tray()[r.options.indexOf(r.temp)]; hit(b, other(b)); }
              else { const [down, up, check] = tray(); if (first) return check.click(); const mid = Math.max(-20, Math.min(30, Math.round((r.ok[0] + r.ok[1]) / 10) * 5)), n = (mid - r.from) / 5; for (let i = 0; i < Math.abs(n); i++) (n > 0 ? up : down).click(); check.click(); }
            } else if (r.kind === 'make') { all('.is-piece')[2].click(); all('.is-piece')[4].click(); $('.tools .is-main').click(); }
            else { const b = tray()[r.kind === 'count' ? 1 : r.options.findIndex(a => SnowLevels.same(a, r.arm))]; hit(b, other(b)); }
          }, 60);
        });
      }, [id, band, +level]);
      for (const line of await page.evaluate(() => [...Crab.missing])) bad.push('no recording: ' + line);
      if (/STUCK/.test(ok)) bad.push(ok);
      console.log(id, band, level, ok);
      const gift = page.locator('#gifts button').first(); if (await gift.count()) await gift.click();
    }
    const s = await page.evaluate(() => [JSON.parse(localStorage.ck_snowday_progress), Object.keys(JSON.parse(localStorage.crabcake_badges_v1)), localStorage.crabcake_plays_v1]);
    console.log(id, JSON.stringify(s), bad.length ? 'PROBLEMS ' + [...new Set(bad)].join(' | ') : 'fine');
  }));
  await browser.close();
})();
