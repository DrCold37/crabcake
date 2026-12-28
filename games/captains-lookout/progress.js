/* Saved progress and badges for Captain's Lookout. Uses the site's shared badge, play-count and day keys; no key is renamed. */
const LookProgress = (() => {
  const KEY = 'ck_lookout_progress';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // The home page needs the same list to show these: see docs/captains-lookout.md
  const BADGES = {
    look_first: { em: '🔎', name: 'First Lookout', desc: 'Find everything on your first list' },
    look_sharp: { em: '👀', name: 'Sharp Eyes', desc: 'Finish a list without a hint' },
    look_finley: { em: '🐟', name: 'Finley Finder', desc: 'Find Finley 10 times' },
    look_words: { em: '📖', name: 'Word Collector', desc: 'Put 50 things in your word book' },
    look_book: { em: '📚', name: 'Full Word Book', desc: 'Put everything in your word book' },
    look_band_1: { em: '🔭', name: 'Picture Spotter', desc: 'Finish all six places with pictures' },
    look_band_2: { em: '🧭', name: 'Riddle Spotter', desc: 'Finish all six places with words and riddles' }
  };
  const SHARED = {
    cg_dedicated: { em: '🎮', name: 'Dedicated' }, cg_earlybird: { em: '🌅', name: 'Early Bird' }, cg_returning: { em: '🔁', name: 'Coming Back' },
    cg_collector: { em: '🏅', name: 'Badge Collector' }, cg_fan: { em: '🦀', name: 'Crabcake Fan' }
  };
  const SCENES = Object.keys(LookThings.SCENES), HIDDEN = [...new Set(Object.values(LookThings.SCENES).flatMap(s => s.things))];
  const saved = read(KEY, {});
  const state = { sound: saved.sound !== false, band: saved.band === 'band_2' ? 'band_2' : 'band_1', done: saved.done || {}, words: saved.words || {}, finley: saved.finley || 0 };
  const save = () => write(KEY, state);
  const known = () => HIDDEN.filter(id => state.words[id]).length;

  function award(id, won) {
    const d = read('crabcake_badges_v1', {});
    if (d[id]) return;
    d[id] = { earned: true, date: new Date().toLocaleDateString() };
    write('crabcake_badges_v1', d);
    won.push({ ...(BADGES[id] || SHARED[id]), id });
  }
  /* A thing was found: it goes in the word book */
  function found(id) { if (!state.words[id]) { state.words[id] = 1; save(); } }
  /* A whole list and Finley were found. Returns the new badges. */
  function finished(scene, band, hints) {
    const won = [], id = scene + '.' + band;
    state.done[id] = (state.done[id] || 0) + 1; state.finley++; save();
    award('look_first', won);
    if (!hints) award('look_sharp', won);
    if (state.finley >= 10) award('look_finley', won);
    if (known() >= 50) award('look_words', won);
    if (known() === HIDDEN.length) award('look_book', won);
    if (SCENES.every(s => state.done[s + '.' + band])) award('look_' + band, won);
    const plays = read('crabcake_plays_v1', {});
    plays.lookout = (plays.lookout || 0) + 1; plays._total = (plays._total || 0) + 1;
    write('crabcake_plays_v1', plays);
    if (Object.keys(plays).filter(k => k !== '_total' && plays[k] > 0).length >= 5) award('cg_fan', won);
    if (plays._total >= 10) award('cg_dedicated', won);
    if (new Date().getHours() < 8) award('cg_earlybird', won);
    const days = read('crabcake_days_v1', []), today = new Date().toDateString();
    if (!days.includes(today)) { days.push(today); write('crabcake_days_v1', days); }
    if (days.length >= 3) award('cg_returning', won);
    if (Object.keys(read('crabcake_badges_v1', {})).length >= 10) award('cg_collector', won);
    return won;
  }
  return { SCENES, HIDDEN, state, save, known, found, finished };
})();
