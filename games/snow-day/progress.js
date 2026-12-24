/* Saved progress and badges. Uses the site's shared badge, play-count and day keys; no key is renamed. */
const SnowProgress = (() => {
  const KEY = 'ck_snowday_progress';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // The home page needs the same list to show these: see docs/snow-day.md
  const BADGES = {
    snow_first: { em: '❄️', name: 'First Snow', desc: 'Finish your first activity on a Snow Day' },
    snow_bundle: { em: '🧤', name: 'Snug as a Bug', desc: 'Get 3 stars at Bundle Up' },
    snow_sled: { em: '🛷', name: 'Super Sledder', desc: 'Get 3 stars at Sled Run' },
    snow_melt: { em: '🧊', name: 'Ice Expert', desc: 'Get 3 stars at Freeze or Melt' },
    snow_animals: { em: '🐾', name: 'Winter Wildlife Pal', desc: 'Get 3 stars at Winter Animals' },
    snow_thermo: { em: '🌡️', name: 'Weather Watcher', desc: 'Get 3 stars at How Cold Is It?' },
    snow_flake: { em: '✨', name: 'Snowflake Artist', desc: 'Get 3 stars at Snowflake Maker' },
    snow_friend: { em: '⛄', name: 'Snow Friend', desc: 'Finish building your snow friend' },
    snow_perfect: { em: '💎', name: 'Perfect Snow Day', desc: 'Finish an activity with no mistakes' },
    snow_band_1: { em: '🥉', name: 'Ages 4–6 Snow Star', desc: 'Finish every level for Ages 4–6 in Snow Day' },
    snow_band_2: { em: '🥈', name: 'Ages 6–8 Snow Star', desc: 'Finish every level for Ages 6–8 in Snow Day' }
  };
  const SHARED = {
    cg_dedicated: { em: '🎮', name: 'Dedicated' }, cg_earlybird: { em: '🌅', name: 'Early Bird' }, cg_returning: { em: '🔁', name: 'Coming Back' },
    cg_collector: { em: '🏅', name: 'Badge Collector' }, cg_fan: { em: '🦀', name: 'Crabcake Fan' }
  };
  const STATIONS = ['bundle', 'sled', 'melt', 'animals', 'thermo', 'flake'];
  const state = Object.assign({ done: { band_1: {}, band_2: {} }, sound: true, stage: 0, friend: {}, flakes: [] }, read(KEY, {}));
  const save = () => write(KEY, state);

  const done = (band, id) => state.done[band][id] || 0;             // levels finished in this age group, 0-4
  function award(id, won) {
    const d = read('crabcake_badges_v1', {});
    if (d[id]) return;
    d[id] = { earned: true, date: new Date().toLocaleDateString() };
    write('crabcake_badges_v1', d);
    won.push({ ...(BADGES[id] || SHARED[id]), id });
  }
  function finish(band, id, stars, misses) {
    const won = [], plays = read('crabcake_plays_v1', {});
    plays.snowday = (plays.snowday || 0) + 1; plays._total = (plays._total || 0) + 1;
    write('crabcake_plays_v1', plays);
    if (stars > 1) state.done[band][id] = Math.min(4, done(band, id) + 1);
    save();
    award('snow_first', won);
    if (stars === 3) award('snow_' + id, won);
    if (!misses) award('snow_perfect', won);
    if (STATIONS.every(s => done(band, s) >= 4)) award('snow_' + band, won);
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
    STATIONS, state, save, done, finish,
    level: (band, id) => Math.min(done(band, id), 3) + 1,
    award: id => { const won = []; award(id, won); return won; },
    get band() { return band === 'band_1' || !band ? 'band_1' : 'band_2'; }, // older children start at the top group here
    set band(b) { band = b; try { localStorage.setItem('ck_band', b); } catch (e) {} }
  };
})();
