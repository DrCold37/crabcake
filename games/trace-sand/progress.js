/* Saved progress and badges for Trace in the Sand. Uses the site's shared badge, play-count and day keys; no key is renamed. */
const TraceProgress = (() => {
  const KEY = 'ck_trace_progress';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // The home page needs the same list to show these: see docs/trace-sand.md
  const BADGES = {
    trace_first: { em: '✏️', name: 'First Squiggle', desc: 'Trace your first letter or number' },
    trace_ten: { em: '🏖️', name: 'Sand Writer', desc: 'Trace 10 different letters or numbers' },
    trace_big: { em: '🔠', name: 'Big Letter Star', desc: 'Trace every big letter' },
    trace_small: { em: '🔡', name: 'Small Letter Star', desc: 'Trace every small letter' },
    trace_number: { em: '🔢', name: 'Number Star', desc: 'Trace every number from 0 to 10' },
    trace_all: { em: '🏆', name: 'Captain of Writing', desc: 'Trace every letter and number' }
  };
  const SHARED = {
    cg_dedicated: { em: '🎮', name: 'Dedicated' }, cg_earlybird: { em: '🌅', name: 'Early Bird' }, cg_returning: { em: '🔁', name: 'Coming Back' },
    cg_collector: { em: '🏅', name: 'Badge Collector' }, cg_fan: { em: '🦀', name: 'Crabcake Fan' }
  };
  const SETS = { big: Object.keys(Strokes.big), small: Object.keys(Strokes.small), number: Object.keys(Strokes.number) };
  const saved = read(KEY, {});
  const state = { sound: saved.sound !== false, set: SETS[saved.set] ? saved.set : 'big', done: Object.assign({ big: {}, small: {}, number: {} }, saved.done) };
  const save = () => write(KEY, state);
  const count = set => SETS[set].filter(c => state.done[set][c]).length;

  function award(id, won) {
    const d = read('crabcake_badges_v1', {});
    if (d[id]) return;
    d[id] = { earned: true, date: new Date().toLocaleDateString() };
    write('crabcake_badges_v1', d);
    won.push({ ...(BADGES[id] || SHARED[id]), id });
  }
  /* One letter or number is written. Returns new badges, and `all` when it was the last one of its set. */
  function wrote(set, ch) {
    const won = [], fresh = !state.done[set][ch];
    state.done[set][ch] = 1; save();
    award('trace_first', won);
    const n = count('big') + count('small') + count('number'), all = count(set) === SETS[set].length;
    if (n >= 10) award('trace_ten', won);
    if (all) award('trace_' + set, won);
    if (n === SETS.big.length + SETS.small.length + SETS.number.length) award('trace_all', won);
    return { won, all: all && fresh };
  }
  /* Five of them make one play, with the badges every game shares */
  function played() {
    const won = [], plays = read('crabcake_plays_v1', {});
    plays.tracesand = (plays.tracesand || 0) + 1; plays._total = (plays._total || 0) + 1;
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
  /* The next one that is not written yet, in order; when all are, simply the next */
  function next(set, ch) {
    const a = SETS[set], i = a.indexOf(ch), round = a.slice(i + 1).concat(a.slice(0, i + 1));
    return round.find(c => !state.done[set][c]) || round[0];
  }
  return { SETS, state, save, count, wrote, played, next };
})();
