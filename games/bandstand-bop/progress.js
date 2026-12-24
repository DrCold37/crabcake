/* Saved progress and badges. Uses the site's shared badge, play-count and day keys; no key is renamed. */
const BopProgress = (() => {
  const KEY = 'ck_bandstandbop_progress';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // The home page needs the same list to show these: see docs/bandstand-bop.md
  const BADGES = {
    bb_first: { em: '🥁', name: 'First Beat', desc: 'Finish your first show at the Bandstand' },
    bb_echo: { em: '👏', name: 'Rhythm Star', desc: 'Get 3 stars at Drum Echo' },
    bb_who: { em: '👂', name: 'Super Ears', desc: 'Get 3 stars at Mystery Music' },
    bb_high: { em: '🐦', name: 'High and Low Hero', desc: 'Get 3 stars at High and Low' },
    bb_fast: { em: '🐢', name: 'Tempo Champ', desc: 'Get 3 stars at Fast and Slow' },
    bb_song: { em: '🎹', name: 'Song Star', desc: 'Get 3 stars at Song Time' },
    bb_tune: { em: '🎼', name: 'Composer', desc: 'Play your own tune for the crowd' },
    bb_perfect: { em: '💎', name: 'Perfect Show', desc: 'Finish a show with no mistakes' },
    bb_repeat: { em: '🎫', name: 'Encore', desc: 'Finish 10 shows' },
    bb_band_1: { em: '🥉', name: 'Ages 4–6 Musician', desc: 'Finish every level for Ages 4–6 at the Bandstand' },
    bb_band_2: { em: '🥈', name: 'Ages 6–8 Musician', desc: 'Finish every level for Ages 6–8 at the Bandstand' }
  };
  const SHARED = {
    cg_dedicated: { em: '🎮', name: 'Dedicated' }, cg_earlybird: { em: '🌅', name: 'Early Bird' }, cg_returning: { em: '🔁', name: 'Coming Back' },
    cg_collector: { em: '🏅', name: 'Badge Collector' }, cg_fan: { em: '🦀', name: 'Crabcake Fan' }
  };
  const STATIONS = ['echo', 'who', 'high', 'fast', 'song', 'tune'];
  const state = Object.assign({ done: { band_1: {}, band_2: {} }, sound: true, see: false, lag: 0, tunes: [] }, read(KEY, {}));
  const save = () => write(KEY, state);

  const done = (band, id) => state.done[band][id] || 0;             // levels finished in this age group, 0-4
  const level = (band, id) => Math.min(done(band, id), 3) + (band === 'band_2' ? 5 : 1);
  function award(id, won) {
    const d = read('crabcake_badges_v1', {});
    if (d[id]) return;
    d[id] = { earned: true, date: new Date().toLocaleDateString() };
    write('crabcake_badges_v1', d);
    won.push({ ...(BADGES[id] || SHARED[id]), id });
  }
  function finish(band, id, stars, misses) {
    const won = [], plays = read('crabcake_plays_v1', {});
    plays.bandstandbop = (plays.bandstandbop || 0) + 1; plays._total = (plays._total || 0) + 1;
    write('crabcake_plays_v1', plays);
    if (stars > 1) state.done[band][id] = Math.min(4, done(band, id) + 1);
    save();
    award('bb_first', won);
    if (stars === 3) award('bb_' + id, won);
    if (!misses && id !== 'tune') award('bb_perfect', won);
    if (plays.bandstandbop >= 10) award('bb_repeat', won);
    if (STATIONS.every(s => done(band, s) >= 4)) award('bb_' + band, won);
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
  try { band = localStorage.getItem('ck_band'); } catch (e) {}
  return {
    STATIONS, state, save, done, level, finish,
    get band() { return band === 'band_1' || !band ? 'band_1' : 'band_2'; }, // older children start at the top group here
    set band(b) { band = b; try { localStorage.setItem('ck_band', b); } catch (e) {} }
  };
})();
