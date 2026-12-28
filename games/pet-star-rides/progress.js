/* Best times, choices and badges of Pet Star Rides, saved on this device. The shared badge, play-count
   and day keys are the site's own; never rename a key. */
const RideProgress = (() => {
  const KEY = 'ck_petrides_progress', RIDES = ['coaster', 'plane', 'train', 'car'], KINDS = ['colour', 'number', 'letter'];
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };

  // The home page needs the same list to show these: see docs/pet-star-rides.md
  const BADGES = {
    ride_first: { em: '🎢', name: 'All Aboard, Pets!', desc: 'Finish your first ride with your pet' },
    ride_colour: { em: '🌈', name: 'Colour Catcher', desc: 'Tap 20 right stars in one colour ride' },
    ride_number: { em: '🔢', name: 'Number Racer', desc: 'Tap 20 right stars in one number ride' },
    ride_letter: { em: '🔤', name: 'Letter Pilot', desc: 'Tap 20 right stars in one letter ride' },
    ride_record: { em: '⏱️', name: 'Record Breaker', desc: 'Beat your own best score' },
    ride_top: { em: '🚀', name: 'Full Speed', desc: 'Reach full speed on a ride' },
    ride_perfect: { em: '💎', name: 'Star Eyes', desc: 'Tap every right star and no wrong ones' },
    ride_all: { em: '🎟️', name: 'Ticket to Ride', desc: 'Go on all four rides' },
    ride_band_1: { em: '🥉', name: 'Ages 4–6 Ride Star', desc: 'Finish every ride with colours, numbers and letters for Ages 4–6' },
    ride_band_2: { em: '🥈', name: 'Ages 6–9 Ride Star', desc: 'Finish every ride with colours, numbers and letters for Ages 6–9' }
  };
  const SHARED = {
    cg_dedicated: { em: '🎮', name: 'Dedicated' }, cg_earlybird: { em: '🌅', name: 'Early Bird' }, cg_returning: { em: '🔁', name: 'Coming Back' },
    cg_collector: { em: '🏅', name: 'Badge Collector' }, cg_fan: { em: '🦀', name: 'Crabcake Fan' }
  };
  const state = Object.assign({ sound: true, ride: 'coaster', kind: 'colour', pet: '', told: {}, best: {} }, read(KEY, {}));
  if (!RIDES.includes(state.ride)) state.ride = 'coaster';
  if (!KINDS.includes(state.kind)) state.kind = 'colour';
  const save = () => write(KEY, state);
  const id = (band, ride, kind) => `${band}.${ride}.${kind}`;
  /* The best-scoring ride: { score, ms, at: [when each part of the way was done], fast: the quickest time ever } or undefined */
  const best = (band, ride, kind) => state.best[id(band, ride, kind)];

  function award(badge, won) {
    const d = read('crabcake_badges_v1', {});
    if (d[badge]) return;
    d[badge] = { earned: true, date: new Date().toLocaleDateString() };
    write('crabcake_badges_v1', d);
    won.push({ ...(BADGES[badge] || SHARED[badge]), id: badge });
  }
  /* A finished ride: { band, ride, kind, score, ms, at, right, wrong, of, top }. Tells what is new. */
  function finish(r) {
    const won = [], old = best(r.band, r.ride, r.kind), before = old ? old.score || 0 : 0, record = !!old && r.score > before, fast = Math.min(r.ms, old ? old.fast || old.ms : r.ms);
    if (!old || record) state.best[id(r.band, r.ride, r.kind)] = { score: r.score, ms: r.ms, at: r.at, fast }; else old.fast = fast;
    save();
    const plays = read('crabcake_plays_v1', {});
    plays.petrides = (plays.petrides || 0) + 1; plays._total = (plays._total || 0) + 1;
    write('crabcake_plays_v1', plays);
    award('ride_first', won);
    if (r.right >= 20) award('ride_' + r.kind, won);
    if (record) award('ride_record', won);
    if (r.top) award('ride_top', won);
    if (r.right === r.of && !r.wrong) award('ride_perfect', won);
    const done = (band, ride, kind) => !!best(band, ride, kind);
    if (RIDES.every(a => ['band_1', 'band_2'].some(b => KINDS.some(k => done(b, a, k))))) award('ride_all', won);
    if (RIDES.every(a => KINDS.every(k => done(r.band, a, k)))) award('ride_' + r.band, won);
    // Badges shared by every game, with the same rules
    if (Object.keys(plays).filter(k => k !== '_total' && plays[k] > 0).length >= 5) award('cg_fan', won);
    if (plays._total >= 10) award('cg_dedicated', won);
    if (new Date().getHours() < 8) award('cg_earlybird', won);
    const days = read('crabcake_days_v1', []), today = new Date().toDateString();
    if (!days.includes(today)) { days.push(today); write('crabcake_days_v1', days); }
    if (days.length >= 3) award('cg_returning', won);
    if (Object.keys(read('crabcake_badges_v1', {})).length >= 10) award('cg_collector', won);
    return { won, record, first: !old, old: before };
  }
  let band;
  try { band = localStorage.getItem('ck_band'); } catch (e) { /* private mode */ }
  return {
    RIDES, KINDS, BADGES, state, save, best, finish,
    get band() { return band === 'band_1' || !band ? 'band_1' : 'band_2'; }, // older children start at the top group here
    set band(b) { band = b; try { localStorage.setItem('ck_band', b); } catch (e) { /* private mode */ } }
  };
})();
