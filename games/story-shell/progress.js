/* Saved stories, stars and badges. Shared keys follow the same rules as every other game; no key is renamed. */
const ShellProgress = (() => {
  const KEY = 'ck_storyshell_progress', SHELF = 24;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };

  // The home page needs the same list to show these: see docs/story-shell.md
  const BADGES = {
    ss_first: { em: '📖', name: 'First Story' }, ss_author: { em: '✍️', name: 'Author' }, ss_cast: { em: '🐾', name: 'Friends of the Shell' },
    ss_places: { em: '🗺️', name: 'Story Traveller' }, ss_order: { em: '🧩', name: 'Story Fixer' }, ss_perfect: { em: '💎', name: 'Perfect Pages' },
    ss_next: { em: '🔮', name: 'Good Guesser' }, ss_band_1: { em: '🥉', name: 'Ages 5–6 Storyteller' }, ss_band_2: { em: '🥈', name: 'Ages 6–8 Storyteller' }, ss_band_3: { em: '🥇', name: 'Ages 8–9 Storyteller' }
  };
  const SHARED = {
    cg_dedicated: { em: '🎮', name: 'Dedicated' }, cg_earlybird: { em: '🌅', name: 'Early Bird' }, cg_returning: { em: '🔁', name: 'Coming Back' },
    cg_collector: { em: '🏅', name: 'Badge Collector' }, cg_fan: { em: '🦀', name: 'Crabcake Fan' }
  };
  const state = Object.assign({ sound: true, books: [], made: 0, friends: {}, places: {}, bands: {}, tales: {}, next: {}, facts: 0 }, read(KEY, {}));
  const save = () => write(KEY, state);

  function award(id, won) {
    const d = read('crabcake_badges_v1', {});
    if (d[id]) return;
    d[id] = { earned: true, date: new Date().toLocaleDateString() };
    write('crabcake_badges_v1', d);
    won.push({ ...(BADGES[id] || SHARED[id]), id });
  }
  /* what: { book } a new story, { tale, stars } a story put in order, { next: true, stars } a round of What Comes Next? */
  function finish(band, what) {
    const won = [], plays = read('crabcake_plays_v1', {}), W = ShellWords;
    plays.storyshell = (plays.storyshell || 0) + 1; plays._total = (plays._total || 0) + 1;
    write('crabcake_plays_v1', plays);
    if (what.book) {
      state.books.unshift(what.book); state.books.length = Math.min(state.books.length, SHELF);
      state.made++; state.friends[what.book.friend] = 1; state.places[what.book.place] = 1; state.bands[band] = 1;
      award('ss_first', won);
      if (state.made >= 5) award('ss_author', won);
      if (Object.keys(W.FRIENDS).every(f => state.friends[f])) award('ss_cast', won);
      if (Object.keys(W.PLACES).every(p => state.places[p])) award('ss_places', won);
    }
    if (what.tale) {
      state.tales[what.tale] = Math.max(state.tales[what.tale] || 0, what.stars);
      if (what.stars === 3) award('ss_perfect', won);
      if (Object.keys(state.tales).length >= 4) award('ss_order', won);
    }
    if (what.next) {
      state.next[band] = Math.max(state.next[band] || 0, what.stars);
      if (what.stars === 3) award('ss_next', won);
    }
    save();
    if (state.bands[band] && state.next[band] === 3 && W.TALES.every(t => t.band !== band || state.tales[t.id])) award('ss_' + band, won);
    // Badges shared by every game, with the same rules
    if (Object.keys(plays).filter(k => k !== '_total' && plays[k] > 0).length >= 5) award('cg_fan', won);
    if (plays._total >= 10) award('cg_dedicated', won);
    if (new Date().getHours() < 8) award('cg_earlybird', won);
    const days = read('crabcake_days_v1', []), today = new Date().toDateString();
    if (!days.includes(today)) { days.push(today); write('crabcake_days_v1', days); }
    if (days.length >= 3) award('cg_returning', won);
    if (Object.keys(read('crabcake_badges_v1', {})).length >= 10) award('cg_collector', won);
    return won;
  }
  let band;
  try { band = localStorage.getItem('ck_band'); } catch (e) { /* private mode */ }
  if (!['band_1', 'band_2', 'band_3'].includes(band)) band = 'band_1';
  return { state, save, finish, get band() { return band; }, set band(b) { band = b; try { localStorage.setItem('ck_band', b); } catch (e) { /* private mode */ } } };
})();
