// node docs/pet-star-rides-source/play.js [folder for screenshots] : rides every ride with every kind of star, in both age groups, in a real
// browser, five times as fast. CATCH=0.5 lets about half of the right stars get away and shows the scores. Needs python3 -m http.server 8123 in the repository root.
const { chromium } = require('playwright'), shots = process.argv[2], CATCH = +(process.env.CATCH || 1);
const SIZES = { tall: [390, 844], wide: [750, 340], small: [667, 331], desk: [1280, 800] }, KINDS = ['colour', 'number', 'letter'];
(async () => {
  const b = await chromium.launch(), bad = [];
  const play = async ([size, ride, band]) => {
    const c = await b.newContext({ viewport: { width: SIZES[size][0], height: SIZES[size][1] }, serviceWorkers: 'block' }), p = await c.newPage(), tag = `${size} ${ride} ${band}`;
    p.on('pageerror', e => bad.push(tag + ': ' + e.message)); p.on('response', r => { if (r.status() >= 400) bad.push(tag + ': ' + r.status() + ' ' + r.url()); });
    await p.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), t0 = performance.now(), now = performance.now.bind(performance), fast = t => t0 + (t - t0) * 5;
      window.requestAnimationFrame = f => raf(t => f(fast(t))); performance.now = () => fast(now()); window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / 5, ...a);
    });
    await p.goto('http://localhost:8123/games/pet-star-rides.html'); await p.waitForTimeout(700);
    if (shots) await p.screenshot({ path: `${shots}/${size}-home.png` });
    const over = await p.evaluate(() => [...document.querySelectorAll('#home .bar .cc-btn, #home .home-main button, #home .ck-me')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || r.height < 43); }).map(e => e.dataset.id || e.id || e.textContent));
    if (over.length) bad.push(tag + ': off the screen or too small: ' + over);
    await p.click(`#ages [data-band=${band}]`); await p.click(`#rides [data-id=${ride}]`);
    for (const kind of KINDS) {
      await p.click(`#kinds [data-id=${kind}]`); await p.click('#go');
      await p.waitForFunction(() => PetRides.ride && PetRides.ride.going, null, { timeout: 40000 });
      // tap every right star with a real press on the screen, and one wrong one
      await p.evaluate(([kind, share]) => {
        const w = PetRides.world, cv = document.getElementById('world'); let wrong = kind === 'number' ? 1 : 0;
        const go = () => {
          if (!PetRides.ride || !PetRides.ride.going) return;
          for (const s of w.stars()) { const [x, y] = w.where(s); if (s.caught || s.hit || s.gone || x < w.plan().pass || x > innerWidth * .85) continue; if (s.ok && s.pass === undefined) s.pass = Math.random() > share; if (s.pass) continue; if (s.ok || wrong) { const top = document.elementFromPoint(x, y); if (top !== cv) window.covered = top && (top.id || top.className); if (!s.ok) wrong--; cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y })); } }
          requestAnimationFrame(go);
        }; go();
      }, [kind, CATCH]);
      if (shots) { await p.waitForTimeout(2600); await p.screenshot({ path: `${shots}/${size}-${ride}-${kind}.png` }); }
      await p.waitForSelector('#end:not([hidden])', { timeout: 60000 });
      const r = await p.evaluate(() => ({ right: PetRides.ride.sum.right, of: PetRides.ride.of, wrong: PetRides.ride.sum.wrong, time: document.getElementById('endScore').textContent, covered: window.covered }));
      if ((CATCH === 1 && r.right !== r.of) || r.wrong !== (kind === 'number' ? 1 : 0) || r.covered) bad.push(tag + ' ' + kind + ': ' + JSON.stringify(r));
      console.log(tag, kind, r.time, r.right + '/' + r.of);
      if (shots) { await p.waitForTimeout(250); await p.screenshot({ path: `${shots}/${size}-end.png` }); }
      const cut = await p.evaluate(() => [...document.querySelectorAll('#end button')].some(e => e.getBoundingClientRect().bottom > innerHeight)); if (cut) bad.push(tag + ': end buttons below the screen');
      await p.click('#endHome');
    }
    const saved = await p.evaluate(() => ({ missing: [...Crab.missing], best: Object.keys(RideProgress.state.best).length, plays: JSON.parse(localStorage.crabcake_plays_v1), badges: Object.keys(JSON.parse(localStorage.crabcake_badges_v1)) }));
    if (saved.missing.length) bad.push(tag + ': no recording: ' + saved.missing.join(' | '));
    if (saved.best !== 3 || saved.plays.petrides !== 3) bad.push(tag + ': not saved ' + JSON.stringify(saved));
    console.log(tag, saved.badges.join(' ')); await c.close();
  };
  const jobs = [['tall', 'coaster', 'band_1'], ['wide', 'plane', 'band_1'], ['desk', 'train', 'band_1'], ['small', 'car', 'band_1'], ['small', 'coaster', 'band_2'], ['desk', 'plane', 'band_2'], ['tall', 'train', 'band_2'], ['wide', 'car', 'band_2']];
  await Promise.all(Array.from({ length: 8 }, async () => { while (jobs.length) { const j = jobs.shift(); try { await play(j); } catch (e) { bad.push(j + ': ' + e.message.split('\n')[0]); } } }));
  console.log(bad.length ? bad.join('\n') : 'all fine'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
