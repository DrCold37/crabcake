/* Bandstand Bop: what each activity asks. Levels 1-4 are for ages 4-6 (JK, SK, Grade 1),
   5-8 for ages 6-8 (Grades 1, 2).
   Curriculum: The Ontario Curriculum, Grades 1-8: The Arts (2009), Music: C1.1 (play simple melodies
   and accompaniments), C1.2 (apply the elements of music), C1.3 (create compositions), C1.4 (tools and
   techniques: clap back rhythms, keep a steady beat), C1.5 (symbols for sounds), C2.2. */
const BopLevels = (() => {
  const pick = a => a[Math.random() * a.length | 0];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const some = (a, n) => shuffle(a).slice(0, n);
  const between = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  /* ---------- 1. Drum Echo ----------
     One sign a beat: 1 is one tap (ta), 2 is two quick taps (ti-ti), 0 is a rest (shh) */
  const RHYTHMS = [null,
    [66, ['1111', '1110', '1010', '1110', '1011']],
    [72, ['1101', '1010', '1011', '0111', '1101']],
    [72, ['1121', '2111', '1112', '2110', '1210']],
    [76, ['1212', '2211', '1120', '2101', '1221']],
    [80, ['1121', '2101', '2210', '1221', '2012']],
    [84, ['2121', '2212', '1022', '2221', '0212']],
    [84, ['11101121', '11212110', '10102211', '12121110', '21102110']],
    [92, ['12102210', '21212011', '22112210', '10221021', '22101221']]];
  function echo(level, round) { const [bpm, list] = RHYTHMS[level]; return { bpm, beats: [...list[round]].map(Number) }; }

  /* ---------- 2. Mystery Music ---------- */
  const TUNES = { // what each instrument plays behind the curtain: [beat, semitones above its low note, length]
    beat: [[0], [1], [2], [2.5], [3]],
    ring: [[0], [2]],
    tune: [[0, 0, .95], [1, 4, .95], [2, 7, .95], [3, 12, 1.6]]
  };
  const INSTRUMENTS = {
    drum: { how: 'hit', tune: 'beat' }, maracas: { how: 'shake', tune: 'beat' }, tambourine: { how: 'shake', tune: 'beat' }, triangle: { how: 'hit', tune: 'ring' },
    piano: { how: 'press', tune: 'tune', low: 60 }, guitar: { how: 'pluck', tune: 'tune', low: 52 }, violin: { how: 'bow', tune: 'tune', low: 67 },
    trumpet: { how: 'blow', tune: 'tune', low: 60 }, flute: { how: 'blow', tune: 'tune', low: 72 }, xylophone: { how: 'hit', tune: 'tune', low: 72 }
  };
  const ALL = Object.keys(INSTRUMENTS);
  const FAR = [['drum', 'flute'], ['trumpet', 'maracas'], ['piano', 'drum'], ['guitar', 'triangle'], ['violin', 'maracas'], ['xylophone', 'trumpet']];
  let deck = [], decks = '';
  function next(level) { // everything gets a turn before anything comes back
    if (decks !== level || !deck.length) { decks = level; deck = shuffle(level === 1 ? FAR : ALL); }
    return deck.pop();
  }
  function who(level, round) {
    if (!round) deck = [];
    if (level === 1) { const pair = next(1); return { ask: 'who', play: [pick(pair)], choices: shuffle(pair) }; }
    if (level <= 5) {
      const it = next(level), n = [0, 2, 3, 3, 4, 5][level];
      // from level 4 on, the wrong answers sound more alike
      const near = ALL.filter(x => x !== it && INSTRUMENTS[x].tune === INSTRUMENTS[it].tune), rest = ALL.filter(x => x !== it && !near.includes(x));
      const others = level > 3 ? [...some(near, 2), ...some(rest, 9)] : some([...near, ...rest], 9);
      return { ask: 'who', play: [it], choices: shuffle([it, ...others.slice(0, n - 1)]) };
    }
    if (level === 6) { const c = some(ALL, 3); return { ask: 'first', play: c.slice(0, 2), need: 1, choices: shuffle(c) }; }
    if (level === 7) {
      const c = [pick(['drum', 'maracas', 'tambourine']), pick(['piano', 'guitar', 'violin', 'trumpet', 'flute', 'xylophone'])];
      return { ask: 'both', play: c, together: true, choices: shuffle([...c, ...some(ALL.filter(x => !c.includes(x)), 2)]) };
    }
    const c = some(ALL, 3); return { ask: 'order', play: c, choices: shuffle(c) };
  }

  /* ---------- 3. High and Low ---------- */
  const steps = (from, moves) => moves.reduce((a, m) => [...a, a[a.length - 1] + m], [from]);
  const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84]; // C major, so every tune sounds right
  const tune = at => at.map(i => SCALE[i]);
  function high(level, round) {
    if (level <= 2) {
      const up = round < 2 ? round === 0 : Math.random() < .5, voice = level === 1 ? 'xylophone' : pick(['piano', 'violin', 'xylophone']);
      const m = level === 1 ? (up ? 91 : 43) : up ? pick([84, 86, 88]) : pick([48, 50, 52]);
      return { ask: 'highlow', voice, tune: [m, m, m], choices: ['bird', 'bear'], right: up ? 'bird' : 'bear' };
    }
    if (level === 3 || level === 5) { // two sounds
      const gap = level === 3 ? pick([7, 8, 9]) : pick([2, 3, 4]), low = between(0, 14 - gap), a = tune([low, low + gap]), flip = Math.random() < .5;
      const want = level === 3 ? 'higher' : pick(['higher', 'lower']), t = flip ? a.slice().reverse() : a;
      return { ask: want, voice: 'piano', pair: t, right: t.indexOf(want === 'higher' ? a[1] : a[0]) };
    }
    const from = between(4, 7);
    const shapes = level === 4 ? [[2, 2], [-2, -2], [0, 0]]
      : level === 6 ? [[2, 2], [-2, -2], [2, -2], [-2, 2]]
      : level === 7 ? [[1, 1, 1], [-1, -1, -1], [2, 0, -2], [-2, 0, 2], [2, -2, 2], [0, 0, 2], [0, 0, -2]]
      : [[1, 1, 1, 1], [-1, -1, -1, -1], [1, 1, -1, -1], [-1, -1, 1, 1], [2, -2, 2, -2], [0, 0, 1, 1], [0, 0, -1, -1]];
    const c = some(shapes, 3);
    return { ask: 'shape', voice: 'xylophone', tune: tune(steps(from, c[0])), right: 0, cards: shuffle(c.map((s, i) => ({ id: i, at: steps(0, s) }))) };
  }

  /* ---------- 4. Fast and Slow ---------- */
  function fast(level, round) {
    const coin = Math.random() < .5;
    if (level <= 2) {
      const q = round < 2 ? round === 0 : coin;
      return { ask: 'animal', bpm: level === 1 ? (q ? 176 : 56) : q ? pick([144, 152, 160]) : pick([66, 72, 76]), choices: ['turtle', 'rabbit'], right: q ? 'rabbit' : 'turtle' };
    }
    if (level === 3) { const right = ['turtle', 'dog', 'rabbit'][(round + (coin ? 1 : 2)) % 3]; return { ask: 'animal', bpm: { turtle: 54, dog: 100, rabbit: 180 }[right], choices: ['turtle', 'dog', 'rabbit'], right }; }
    if (level <= 5) {
      const list = level === 4 ? ['faster', 'slower'] : ['faster', 'slower', 'same'], right = pick(list);
      return { ask: 'change', from: right === 'faster' ? 62 : right === 'slower' ? 184 : 108, to: right === 'faster' ? 184 : right === 'slower' ? 62 : 108, choices: list, right };
    }
    const set = level === 6 ? [60, 126] : level === 7 ? [80, 116] : [62, 96, 148], bpms = shuffle(set), ask = pick(['fastest', 'slowest']);
    return { ask, bpms, right: bpms.indexOf((ask === 'fastest' ? Math.max : Math.min)(...bpms)) };
  }

  /* ---------- 5. Song Time ----------
     Old songs that belong to everybody. Notes are 'letter:beats', one beat when left out. */
  const NOTE = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, c: 72 };
  const SONGS = [null,
    { id: 'buns', bpm: 96, lines: ['E D C:2', 'E D C:2', 'C:.5 C:.5 C:.5 C:.5 D:.5 D:.5 D:.5 D:.5', 'E D C:2'] },
    { id: 'clair', bpm: 104, lines: ['C C C D E:2 D:2', 'C E D D C:4', 'C C C D E:2 D:2', 'C E D D C:4'] },
    { id: 'mary', bpm: 108, lines: ['E D C D E E E:2', 'D D D:2 E G G:2', 'E D C D E E E E', 'D D E D C:4'] },
    { id: 'twinkle', bpm: 104, lines: ['C C G G A A G:2', 'F F E E D D C:2', 'G G F F E E D:2', 'G G F F E E D:2', 'C C G G A A G:2', 'F F E E D D C:2'] },
    { id: 'joy', bpm: 112, lines: ['E E F G G F E D', 'C C D E E:1.5 D:.5 D:2', 'E E F G G F E D', 'C C D E D:1.5 C:.5 C:2'] },
    { id: 'bridge', bpm: 112, lines: ['G:1.5 A:.5 G F E F G:2', 'D E F:2 E F G:2', 'G:1.5 A:.5 G F E F G:2', 'D:2 G:2 E C:3'] },
    { id: 'row', bpm: 216, bar: 3, lines: ['C:3 C:3 C:2 D E:3', 'E:2 D E:2 F G:6', 'c c c G G G E E E C C C', 'G:2 F E:2 D C:6'] }, // a beat is a third of a stroke
    { id: 'jingle', bpm: 132, lines: ['E E E:2 E E E:2', 'E G C:1.5 D:.5 E:4', 'F F F:1.5 F:.5 F E E E:.5 E:.5', 'E D D E D:2 G:2', 'E E E:2 E E E:2', 'E G C:1.5 D:.5 E:4', 'F F F:1.5 F:.5 F E E E:.5 E:.5', 'G G F D C:4'] }];
  function song(level) {
    const s = SONGS[level], lines = s.lines.map(l => l.split(' ').map(n => { const [k, b] = n.split(':'); return { key: k, midi: NOTE[k], beats: b ? +b : 1 }; }));
    const bars = Object.keys(NOTE).filter(k => lines.some(l => l.some(n => n.key === k)));
    return { ...s, lines, bars, hide: level > 4 }; // older children find the note first; the light comes when they wait
  }

  /* ---------- 6. Tune Maker ----------
     The five notes C D E G A sound well together in any order */
  const ROWS = [72, 69, 67, 64, 62, 60, 'drum'];
  const STEPS = band => band === 'band_1' ? 4 : 8;
  function surprise(steps) { // a tune that walks up and down and comes home
    let r = between(2, 4);
    const out = Array.from({ length: steps }, (_, i) => { r = Math.max(0, Math.min(5, r + pick([-1, -1, 0, 1, 1, 2, -2]))); return i % 2 && Math.random() < .35 ? [] : [i === steps - 1 ? 5 : r]; });
    out.forEach((c, i) => { if (i % 2 === 0) c.push(6); });
    return out;
  }

  return { make: { echo, who, high, fast, song }, INSTRUMENTS, TUNES, SONGS, NOTE, ROWS, STEPS, surprise, pick, shuffle, some };
})();
if (typeof module !== 'undefined') module.exports = BopLevels;
