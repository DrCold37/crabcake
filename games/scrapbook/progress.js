/* Badges and settings for the scrapbook. Uses the site's shared badge, play-count and day keys; no key is renamed. The pages themselves are in store.js. */
const ScrapProgress = (() => {
  const KEY = 'ck_scrapbook_progress';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  // The home page needs the same list to show these: see docs/scrapbook.md
  const BADGES = {
    scrap_first: { em: '🖼️', name: 'First Masterpiece', desc: 'Finish your first scrapbook page' },
    scrap_five: { em: '📒', name: 'Busy Artist', desc: 'Finish 5 scrapbook pages' },
    scrap_blank: { em: '💡', name: 'Big Imagination', desc: 'Finish 3 pages that started blank' },
    scrap_colour: { em: '🖍️', name: 'Colour Captain', desc: 'Colour all the colouring pages' },
    scrap_sticker: { em: '⭐', name: 'Sticker Star', desc: 'Use 10 different stickers' },
    scrap_tools: { em: '🧰', name: 'Full Toolbox', desc: 'Use every tool in the scrapbook' }
  };
  const SHARED = {
    cg_dedicated: { em: '🎮', name: 'Dedicated' }, cg_earlybird: { em: '🌅', name: 'Early Bird' }, cg_returning: { em: '🔁', name: 'Coming Back' },
    cg_collector: { em: '🏅', name: 'Badge Collector' }, cg_fan: { em: '🦀', name: 'Crabcake Fan' }
  };
  const TOOLS = ['crayon', 'brush', 'fill', 'rub', 'sticker', 'letters'];
  const saved = read(KEY, {});
  const state = Object.assign({ sound: true, finished: 0, blank: 0, coloured: {}, stickers: {}, tools: {} }, saved);
  const save = () => write(KEY, state);
  function award(id, won) {
    const d = read('crabcake_badges_v1', {});
    if (d[id]) return;
    d[id] = { earned: true, date: new Date().toLocaleDateString() };
    write('crabcake_badges_v1', d);
    won.push({ ...(BADGES[id] || SHARED[id]), id });
  }
  function used(tool, sticker) {
    if (state.tools[tool] && (!sticker || state.stickers[sticker])) return;
    state.tools[tool] = 1; if (sticker) state.stickers[sticker] = 1; save();
  }
  /* A page is finished for the first time: one play. Returns the new badges. */
  function finished(base) {
    const won = [], plays = read('crabcake_plays_v1', {});
    state.finished++; if (ScrapPages.some(p => p.id === base)) state.coloured[base] = 1; else state.blank++;
    save();
    award('scrap_first', won);
    if (state.finished >= 5) award('scrap_five', won);
    if (state.blank >= 3) award('scrap_blank', won);
    if (ScrapPages.every(p => state.coloured[p.id])) award('scrap_colour', won);
    plays.scrapbook = (plays.scrapbook || 0) + 1; plays._total = (plays._total || 0) + 1;
    write('crabcake_plays_v1', plays);
    if (Object.keys(plays).filter(k => k !== '_total' && plays[k] > 0).length >= 5) award('cg_fan', won);
    if (plays._total >= 10) award('cg_dedicated', won);
    if (new Date().getHours() < 8) award('cg_earlybird', won);
    const days = read('crabcake_days_v1', []), today = new Date().toDateString();
    if (!days.includes(today)) { days.push(today); write('crabcake_days_v1', days); }
    if (days.length >= 3) award('cg_returning', won);
    return won.concat(tried());
  }
  /* Badges for trying things, given whenever a page is finished */
  function tried() {
    const won = [];
    if (Object.keys(state.stickers).length >= 10) award('scrap_sticker', won);
    if (TOOLS.every(t => state.tools[t])) award('scrap_tools', won);
    if (Object.keys(read('crabcake_badges_v1', {})).length >= 10) award('cg_collector', won);
    return won;
  }
  return { state, save, used, finished, tried };
})();
