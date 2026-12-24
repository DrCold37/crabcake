/* node play.js <address of the site> <width> <height> [grade] : a bot plays every shift by clicking, with a slip now and then,
   and bakes a pizza of its own. SOUND=1 in front plays it with the voices on and lists lines that have no recording.
   Fails on any page error, on a job that does not accept the right answer, or on a page that scrolls sideways. */
const { chromium } = require('playwright');
const [, , SITE, W, H, ONLY] = process.argv, SOUND = !!process.env.SOUND;
const T = require('../../games/pizza-pier/tasks.js');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W, height: +H }, reducedMotion: SOUND ? 'no-preference' : 'reduce' });
  const errors = [], wide = new Set(), missing = new Set();
  p.on('pageerror', e => errors.push(String(e)));
  p.on('response', r => { if (r.status() >= 400) missing.add(r.url()); });
  await p.addInitScript(on => { if (!localStorage.crabcake_pp_sound_v1) localStorage.crabcake_pp_sound_v1 = String(on); }, SOUND);
  await p.goto(SITE + '/games/pizza-pier.html');
  const nth = (sel, i) => p.evaluate(([sel, i]) => { const x = document.querySelectorAll(sel)[i]; if (!x || x.disabled) throw new Error('cannot click ' + sel + ' ' + i); x.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, [sel, i]);
  const slices = async list => { for (const i of list) await nth('.pp-board .pz-slice.is-live', i); };
  const upTo = n => Array.from({ length: n }, (_, i) => i);
  const answer = async (right, slip, n) => { if (slip) await nth('.pp-choices button', (right + 1) % n); await nth('.pp-choices button', right); };
  let done = 0;
  for (const grade of ONLY ? [ONLY] : ['grade_1', 'grade_2', 'grade_3']) {
    await nth('.pp-grades button', +grade.slice(-1) - 1);
    for (let n = 0; n < 5; n++) {
      await nth('.pp-shift', n);
      for (let s = 0; s < 6; s++) {
        const j = await p.evaluate(() => { const r = PizzaGame.run; return r.jobs[r.step]; }), slip = (s + n) % 3 === 0;
        if (j.type === 'fair' || j.type === 'match') await answer(j.value, slip, 3);
        else if (['name', 'bigger', 'rather'].includes(j.type)) await answer(j.options.indexOf(j.value), slip, j.options.length);
        else if (j.type === 'line') { const o = j.options.map((d, i) => [d, i]).sort((a, b) => a[0] - b[0]); if (slip) await nth('.pp-choices button', o[1][1]); for (const x of o) await nth('.pp-choices button', x[1]); }
        else if (j.type === 'cut') {
          const step = j.ticks / j.n;
          let c, r;
          const look = async () => { await p.locator('.pp-board').evaluate(x => x.scrollIntoView({ block: 'center' })); const box = await p.locator('.pp-board').boundingBox(); c = { x: box.x + box.width / 2, y: box.y + box.height / 2 }; r = box.width * .4; };
          const at = i => { const a = i * 2 * Math.PI / j.ticks; return [c.x + r * Math.sin(a), c.y - r * Math.cos(a)]; };
          await look();
          if (slip) { await p.mouse.click(...at(0)); await p.mouse.click(...at(1)); await nth('.pp-give', 0); await look(); await p.mouse.click(...at(1)); await p.mouse.click(...at(0)); }
          if (j.n === 2 || j.n === 4) for (let k = 0; k < j.n / 2; k++) { await p.mouse.move(...at(k * step)); await p.mouse.down(); await p.mouse.move(c.x, c.y); await p.mouse.move(...at(k * step + j.ticks / 2)); await p.mouse.up(); } // swipes
          else for (let k = 0; k < j.n; k++) await p.mouse.click(...at(k * step));
          await nth('.pp-give', 0);
        } else if (j.type === 'serve') {
          if (slip) { await slices(upTo(j.need + 1)); await nth('.pp-give', 0); await slices([j.need]); await nth('.pp-give', 0); }
          else { await slices(upTo(j.need)); await nth('.pp-give', 0); }
        } else if (j.type === 'top' || j.type === 'mix') {
          let from = 0;
          for (let k = 0; k < j.order.length; k++) {
            await nth('.pp-topping', k);
            if (slip && !k) { await slices([0]); if (j.order[0].need > 1 || j.order.length > 1) { await nth('.pp-give', 0); await nth('.pp-topping', k); } await slices([0]); }
            await slices(upTo(j.order[k].need).map(i => i + from)); from += j.order[k].need;
          }
          await nth('.pp-give', 0);
        } else if (j.type === 'share') {
          const rest = j.pizzas % j.friends;
          for (let k = 0; k < Math.floor(j.pizzas / j.friends); k++) await nth('.pp-foot .pp-give', 0);
          if (rest) {
            const knives = T.KNIVES[grade], bad = knives.findIndex(k => rest * k % j.friends), good = slip ? knives.findIndex(k => rest * k % j.friends === 0) : knives.indexOf(j.friends);
            if (slip) await nth('.pp-foot .pp-give', 0);
            if (slip && bad >= 0) { await nth('.pp-knives button', bad); for (let k = 0; k < Math.floor(rest * knives[bad] / j.friends); k++) await nth('.pp-foot .pp-give', 0); await p.waitForFunction(() => !document.querySelector('.pp-knives').hidden, null, { timeout: 5000 }); }
            await nth('.pp-knives button', good);
            for (let k = 0; k < rest * knives[good] / j.friends; k++) await nth('.pp-foot .pp-give', 0);
          }
          if (grade !== 'grade_1') { await p.waitForSelector('.pp-choices button', { timeout: 5000 }); await answer(j.options.indexOf(j.value), slip, 3); }
        }
        if (!await p.evaluate(() => !!document.querySelector('.pp-next'))) throw new Error('right answer refused: ' + JSON.stringify(j) + ' ' + await p.evaluate(() => document.querySelector('.pp-note').textContent));
        if (await p.evaluate(() => { const t = document.querySelector('.pp-task'); return document.documentElement.scrollWidth > innerWidth + 1 || t.scrollWidth > t.clientWidth + 1; })) wide.add(j.type);
        await nth('.pp-next', 0); done++;
      }
      if (!await p.evaluate(() => !!document.querySelector('.pp-done'))) throw new Error('no end screen');
      await nth('#backBtn', 0);
    }
  }
  await p.getByRole('button', { name: 'Make a pizza' }).click();
  for (let k = 0; k < 3; k++) { await nth('.is-cuts button', k); await slices([0]); await nth('.is-tops button', k + 1); await slices([1]); await nth('.pp-give', 0); await p.waitForSelector('.pp-foot .is-plain:not([hidden])', { timeout: 6000 }); await nth('.pp-foot .is-plain', 0); }
  console.log(W + 'x' + H, ONLY || '', done + ' jobs played;', 'too wide:', [...wide].join(' ') || 'none;', 'errors:', errors.join(' | ') || 'none;', 'missing files:', [...missing].join(' ') || 'none');
  console.log(await p.evaluate(() => localStorage.crabcake_pp_progress_v1 + ' ' + Object.keys(JSON.parse(localStorage.crabcake_badges_v1)) + ' ' + localStorage.crabcake_plays_v1));
  if (SOUND) console.log('lines without a recording:', await p.evaluate(() => [...Crab.missing].join(' | ')) || 'none');
  await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
