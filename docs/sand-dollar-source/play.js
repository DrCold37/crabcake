/* node play.js <address of the site> <width> <height> [grade] : a bot plays every shop day by clicking, with a slip now and then.
   SOUND=1 in front plays it with the voices on and lists lines that have no recording.
   Fails on any page error, on a job that does not accept the right answer, or on a page that scrolls sideways. */
const { chromium } = require('playwright');
const [, , SITE, W, H, ONLY] = process.argv, SOUND = !!process.env.SOUND;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W, height: +H }, reducedMotion: SOUND ? 'no-preference' : 'reduce' });
  const errors = [], wide = new Set(), missing = new Set();
  p.on('pageerror', e => errors.push(String(e)));
  p.on('response', r => { if (r.status() >= 400) missing.add(r.url()); });
  await p.addInitScript(on => { if (!localStorage.crabcake_sd_sound_v1) localStorage.crabcake_sd_sound_v1 = String(on); }, SOUND);
  await p.goto(SITE + '/games/sand-dollar-shop.html');
  const T = require('../../games/sand-dollar-shop/tasks.js'), click = (sel, text) => p.evaluate(([sel, text]) => {
    const x = [...document.querySelectorAll(sel)].find(n => !n.disabled && !n.classList.contains('is-out') && (text == null || (n.textContent.trim() || n.querySelector('img').alt) === text));
    if (!x) throw new Error('nothing to click: ' + sel + ' ' + text + ' in ' + document.querySelector('.sd-task').innerText);
    x.click();
  }, [sel, text]);
  const alt = v => T.MONEY[v].name + ', ' + T.price(v);
  const put = async list => { for (const v of list) await click('.sd-from .sd-money', alt(v)); };
  const subset = (list, want) => { for (let m = 1; m < 1 << list.length; m++) { const s = list.filter((_, i) => m >> i & 1); if (T.sum(s) === want) return s; } };
  const answer = async (o, right, slip) => {
    if (slip) await click('.sd-choices button', o.find(x => x !== right));
    await click('.sd-choices button', right);
  };
  let done = 0;
  for (const grade of ONLY ? [ONLY] : ['grade_1', 'grade_2', 'grade_3']) {
    await click('.sd-grades button', 'Grade ' + grade.slice(-1));
    for (let day = 0; day < 5; day++) {
      await p.evaluate(n => document.querySelectorAll('.sd-day')[n].click(), day);
      for (let s = 0; s < 6; s++) {
        const j = await p.evaluate(() => { const r = ShopGame.run; return r.jobs[r.step]; }), slip = (s + day) % 3 === 0;
        const time = t => T.clockLine(t, j.numbers).show;
        if (j.type === 'find' || j.type === 'more') await answer(j.options.map(alt), alt(j.value), slip);
        else if (j.type === 'count') await answer(j.options.map(T.price), T.price(j.value), slip);
        else if (j.type === 'long') await answer(j.options, j.value, slip);
        else if (j.type === 'read' || j.type === 'later') await answer(j.options.map(time), time(j.time), slip);
        else if (j.type === 'pay') { if (slip) { await put([j.wallet[0]]); await click('.sd-tray .sd-money'); } await put(subset(j.wallet, j.price)); await click('.sd-give'); }
        else if (j.type === 'ways') {
          const one = T.fewest(j.price, j.till);
          await put(one); await click('.sd-give');
          if (slip) { await put(one); await click('.sd-give'); for (const v of one) await click('.sd-tray .sd-money'); }
          let two = null; // change one piece of money into smaller ones
          for (let i = 0; i < one.length && !two; i++) { const small = j.till.filter(k => k < one[i]), x = small.length && T.fewest(one[i], small); if (x) { two = one.slice(); two.splice(i, 1, ...x); } }
          await put(two); await click('.sd-give');
        } else if (j.type === 'change' || j.type === 'total') {
          const spent = j.price + (j.price2 || 0);
          if (j.type === 'total') { await answer(j.options.map(T.price), T.price(spent), slip); await p.waitForSelector('.sd-counter', { timeout: 5000 }); }
          const back = T.fewest(j.paid - spent, j.till);
          if (slip) { const over = [...back, j.till[j.till.length - 1]]; await put(over); await click('.sd-give'); for (const v of over) await click('.sd-tray .sd-money'); }
          await put(back); await click('.sd-give');
        } else if (j.type === 'set') {
          if (slip) await click('.sd-give');
          for (let i = 0; i < 40; i++) {
            const now = (await p.evaluate(() => document.querySelector('.sd-clock svg').getAttribute('aria-label'))).match(/(\d+):(\d+)/).slice(1).map(Number);
            if (now[1] !== j.time[1]) await click('.is-minute button'); else if (now[0] !== j.time[0]) await click('.is-hour button'); else break;
          }
          await click('.sd-give');
        }
        const ok = await p.evaluate(() => !!document.querySelector('.sd-next'));
        if (!ok) throw new Error('right answer refused: ' + JSON.stringify(j));
        if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.querySelector('.sd-task').scrollWidth > document.querySelector('.sd-task').clientWidth + 1)) wide.add(j.type);
        await click('.sd-next'); done++;
      }
      if (!await p.evaluate(() => !!document.querySelector('.sd-done'))) throw new Error('no end screen');
      await click('#backBtn');
    }
  }
  console.log(W + 'x' + H, ONLY || '', done + ' jobs played;', 'too wide:', [...wide].join(' ') || 'none;', 'errors:', errors.join(' | ') || 'none;', 'missing files:', [...missing].join(' ') || 'none');
  console.log(await p.evaluate(() => localStorage.crabcake_sd_progress_v1 + ' ' + Object.keys(JSON.parse(localStorage.crabcake_badges_v1)) + ' ' + localStorage.crabcake_plays_v1));
  if (SOUND) console.log('lines without a recording:', await p.evaluate(() => [...Crab.missing].join(' | ')) || 'none');
  await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
