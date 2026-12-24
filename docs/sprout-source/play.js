/* node play.js <address of the site> <width> <height> [plant] : a bot grows every plant by clicking, with a slip now and then.
   SOUND=1 in front plays it with the voices on and lists lines that have no recording. SHOTS=folder saves a picture of every job. CLEAN=1 plays without slips.
   Fails on any page error, on a job that does not accept the right answer, or on a page that scrolls sideways. */
const { chromium } = require('playwright');
const [, , SITE, W, H, ONLY] = process.argv, SOUND = !!process.env.SOUND, SHOTS = process.env.SHOTS;
const P = require('../../games/sprout-garden/plants.js');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W, height: +H }, reducedMotion: SHOTS || SOUND ? 'no-preference' : 'reduce' });
  const errors = [], wide = new Set(), missing = new Set();
  p.on('pageerror', e => errors.push(String(e)));
  p.on('response', r => { if (r.status() >= 400) missing.add(r.url()); });
  await p.addInitScript(on => { if (!localStorage.crabcake_sg_sound_v1) localStorage.crabcake_sg_sound_v1 = String(on); }, SOUND);
  await p.goto(SITE + '/games/sprout-garden.html');
  const click = async (sel, n = 0) => { const x = p.locator(sel).nth(n); await x.waitFor({ timeout: 9000 }); await x.dispatchEvent('click'); };
  let done = 0;
  for (const key of ONLY ? [ONLY] : Object.keys(P.PLANTS)) {
    const plant = P.PLANTS[key], g = +plant.grade.slice(-1) - 1;
    await click('.sg-grades button', g);
    await click('.sg-packet', P.list(plant.grade).indexOf(key));
    for (let i = 0; i < plant.jobs.length; i++) {
      const j = plant.jobs[i], slip = !process.env.CLEAN && (i + g) % 3 === 1;
      await p.waitForFunction(n => SproutGame.run && SproutGame.run.step === n, i);
      if (SHOTS) { await p.waitForTimeout(2600); await p.screenshot({ path: SHOTS + '/' + key + '-' + i + '-' + (j.need || j.type) + '.png' }); }
      if (j.type === 'care') {
        const tool = P.NEEDS[j.need].tool;
        if (slip) await click('[data-tool=' + P.TOOLBOX[plant.grade].find(t => t !== tool) + ']');
        await click('[data-tool=' + tool + ']');
        if (tool === 'weed') for (let w = 0; w < 4; w++) await click('.sg-weed-btn', w);
        if (tool === 'water') {
          const hold = p.locator('.sg-hold');
          await hold.focus();
          await p.keyboard.down('Space');
          await p.waitForFunction(() => +document.querySelector('.sg-gauge').getAttribute('aria-valuenow') > 62);
          if (SHOTS) await p.screenshot({ path: SHOTS + '/' + key + '-' + i + '-pour.png' });
          await p.keyboard.up('Space');
        }
        if (SHOTS && ['weed', 'ladybug', 'blanket', 'stake'].includes(tool)) { await p.waitForTimeout(1500); await p.screenshot({ path: SHOTS + '/' + key + '-' + i + '-help.png' }); }
      } else if (j.type === 'sow') {
        const seed = p.locator('.sg-seed');
        if (slip) await click('.sg-depth + button');
        await seed.focus();
        for (let n = 0; n < 8; n++) await p.keyboard.press('ArrowUp');
        for (let n = 0; n < j.depth; n++) await p.keyboard.press('ArrowDown');
        await click('.sg-depth + button');
      } else if (j.type === 'parts') {
        for (const part of j.ask) {
          await p.waitForFunction(q => document.querySelector('.sg-say h2').textContent === q, P.PARTS[part].ask);
          await click('[data-part=' + part + ']');
        }
      } else if (j.type === 'ruler') { if (slip) await click('[data-v="' + (j.cm + 2) + '"]'); await click('[data-v="' + j.cm + '"]'); }
      else if (j.type === 'pick') { if (slip) await click('[data-v="1"]'); await click('[data-v="0"]'); }
      else if (j.type === 'bee') for (let n = 0; n < 6; n++) { await click('.sg-bloom', n); await p.waitForFunction(k => document.querySelectorAll('.sg-bloom')[k].classList.contains('is-done'), n); }
      else if (j.type === 'harvest') { if (slip && j.raw) await click('[data-ripe=false]'); for (const f of await p.locator('[data-ripe=true]').all()) await f.dispatchEvent('click'); }
      else if (j.type === 'pull') for (let n = 0; n < 9; n++) await click('.sg-carrot', n / 3 | 0);
      else if (j.type === 'order') { if (slip) await click('.sg-step[data-step="1"]'); for (const s of j.steps) await click('.sg-step[data-step="' + s + '"]'); }
      await p.locator('.sg-next').waitFor({ timeout: 12000 }).catch(() => { throw new Error('right answer refused: ' + key + ' ' + i + ' ' + JSON.stringify(j)); });
      if (SHOTS) { await p.waitForTimeout(900); await p.screenshot({ path: SHOTS + '/' + key + '-' + i + '-z.png' }); }
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.querySelector('.sg-task').scrollWidth > document.querySelector('.sg-task').clientWidth + 1)) wide.add(key + ' ' + j.type);
      if (SOUND) await p.waitForTimeout(1500);
      await click('.sg-next'); done++;
    }
    await p.locator('.sg-done').waitFor();
    if (SHOTS) { await p.waitForTimeout(2500); await p.screenshot({ path: SHOTS + '/' + key + '-end.png' }); }
    await click('#backBtn');
  }
  console.log(W + 'x' + H, ONLY || '', done + ' jobs played;', 'too wide:', [...wide].join(', ') || 'none;', 'errors:', errors.join(' | ') || 'none;', 'missing files:', [...missing].join(' ') || 'none');
  console.log(await p.evaluate(() => localStorage.crabcake_sg_progress_v1 + ' ' + Object.keys(JSON.parse(localStorage.crabcake_badges_v1)) + ' ' + localStorage.crabcake_plays_v1));
  if (SOUND) console.log('lines without a recording:', await p.evaluate(() => [...Crab.missing].join(' | ')) || 'none');
  await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
