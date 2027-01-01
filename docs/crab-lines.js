/* Every line Crabcake can say, collected from the games themselves.
   Run from the repository root:  python3 -m http.server 8124 &  node docs/crab-lines.js > lines.txt   (ONLY=canada for one game)
   Prints one JSON object: { game: [texts], 'facts-<game>': [fun facts and explanations], 'more-<game>': [the captain's variations from js/crab.js] }. Texts are written exactly as the games pass them to
   Crab.say(), because that is how the recordings are looked up. See docs/crab-voice.md. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8124/games/';
const MASTERED = ['Ages 4–6', 'Ages 6–8', 'Ages 7–8', 'Ages 8–10', 'Ages 9–10'];

/* Each function runs inside the game's own page, so it can use the game's data and helpers */
const GAMES = {
  math: ['maths-dive.html', async () => {
    const d = await (await fetch('/data/math-dive-questions.json')).json(), out = [];
    d.question_sets.filter(_canHandle).forEach(s => _normSet(s).forEach(q => out.push(q.prompt)));
    Object.values(GRADE_META).forEach(g => out.push(g.label + ' unlocked!'));
    Object.values(BAND_META).forEach(b => out.push(b.label + ' Mastered!'));
    return out.concat('Oops! That’s okay.',
      'Keep Diving!', "Don't give up — every diver starts somewhere! Try again!", 'Nice Try!', "Good effort! Keep practising and you'll catch more next time!",
      'Great Dive!', "You're getting better! Can you beat your score next time?", 'Amazing Diver!', "Wow, you're a math superstar! The ocean is yours! 🌊",
      'LEGENDARY!', "Unbelievable score! You're the greatest math diver ever! 🤿🦀");
  }],
  jungle: ['jungle-words.html', async () => {
    const d = await (await fetch('/data/jungle-words-questions.json')).json(), out = ['Spell the word!', 'Build the sentence!'];
    d.question_sets.filter(_canHandleJW).forEach(s => _normSetJW(s).forEach(q => {
      if (q.isLetterMode) out.push(q.words.join(''), ...q.words.map(w => w.toUpperCase()));
      else out.push(q.hint, ...[q.words, ...q.also].map(s => s.join(' ').replace(/ ([.,!?])/g, '$1')), ...q.words);
    }));
    Object.values(GRADE_META).forEach(g => out.push(g.label + ' unlocked!'));
    Object.values(BAND_META).forEach(b => out.push(b.label + ' Mastered!'));
    for (const f of [getCelebPhrase, getOuchPhrase]) out.push(...f.toString().match(/\[('.*')\]/)[1].split(/', '/).map(s => s.replace(/^'|'$/g, '')));
    return out.concat('Keep Exploring!', 'The jungle is full of surprises — try again!', 'Good Try!', 'Nice exploring! Can you build more sentences next time?',
      'Great Explorer!', 'The jungle is yours! Keep practising to reach the top!', 'Jungle Master!', "Incredible! You're a true word explorer! 🦁",
      'LEGEND OF THE JUNGLE!', 'Perfect run! The jungle bows before you! 🌿🦁🌿');
  }],
  kitchen: ['kitchen-lab.html', async () => {
    const d = await (await fetch('/data/kitchen-lab-questions.json')).json();
    const out = ['Mix the right things to make this!', 'Try adding this one!', 'Next time, try this one!', 'Correct!', 'Oops!', 'Game over!', 'Quiz time!', 'Not quite. The answer is this one!',
      'Perfect Lab! 🎉', 'Great Science!', 'Keep Experimenting!'];
    Object.values(EXPERIMENTS).flat().forEach(x => out.push(x.target.n + '!', { fact: x.fact }, ...x.ingredients.map(i => i.n + '!')));
    d.question_sets.filter(_canHandleKL).forEach(s => _normSetKL(s).forEach(q => out.push(q.prompt, String(q.answer), ...q.distractors.map(String))));
    Object.values(GRADE_META).forEach(g => out.push(g.label + ' unlocked!'));
    Object.values(BAND_META).forEach(b => out.push(b.label + ' Mastered!'));
    return out;
  }],
  witch: ['potion-game.html', () => [...ING.map(i => i.name + '!'), ...RCP.flatMap(r => [r.n + '!', r.fx, { fact: r.sci }]), ...MYSTERIES.map(m => m.fx), ...WITCH_LINES, ...FAIL_LINES,
    'Already brewed!', 'Try a different mix!', 'New discovery!', 'Mystery Brew!', 'Try a different mix next time!', 'All brewed up! What a lot of potions!']],
  tubes: ['color-sort-game.html', () => {
    const out = ['All sorted!', 'You mastered all 15 levels!', 'Hmm, that tube is full.', 'You got one star!', 'You got two stars!', 'Three stars! Wow!'];
    for (let i = 1; i <= 20; i++) out.push(`Level ${i}!`, `Level ${i} done!`);
    return out.concat(Object.values(COLOR_NAME).map(c => c + '!'));
  }],
  town: ['community-helpers.html', async () => {
    const out = ["Let's help our town! Tap the helper or building when I ask!", "Let's help our town! Find the right helper or building!", 'Hmm, not that one!', "Here's a hint!", 'Try again!',
      'Amazing work! You really know your community helpers!', "Good job! You're learning about your community!", "Nice try! Let's play again to learn more!", 'that building'];
    const d = await (await fetch('/data/community-builder-questions.json')).json();
    (function walk(x) { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x.question && x.target) out.push(x.question, x.hint); Object.values(x).forEach(walk); } })({ ...d, mystery_mode: 0, crisis_mode: 0 });
    Object.values(CI).forEach(c => out.push(`Let me help you with this one! It's the ${c.l}!`));
    Object.values(GRADE_META).forEach(g => out.push(g.label + ' unlocked!'));
    return out;
  }],
  train: ['shape-train.html', () => Object.values(ShapeTrainAudio.LINES)], // the list as the game builds it, with the shape and colour words
  band: ['bandstand-bop.html', () => [...Object.values(BopWords.LINES), ...[...Object.values(BopWords.FACTS), ...Object.values(BopWords.ENDS).flat()].map(fact => ({ fact }))]],
  habitat: ['habitat-heroes.html', () => {
    const out = ['Yes!', 'Not quite.', 'Try another one.', 'Look for the one that comes first.', 'Look! Energy moves along the chain.', 'Who uses sunlight to make food?',
      'Build the food chain! What gives everything energy?', 'Build the food chain! Start with the one that makes its own food.', 'Build the food chain! Start with the smallest one.', 'Tap the animals to learn about them.'];
    GRADES.forEach(g => out.push('You brought every habitat back in ' + g.label + '!'));
    Object.keys(D.orgs).forEach(id => out.push({ fact: org(id).fact }));
    for (const h of D.habitats) {
      out.push(h.intro, h.name + ' is alive again!');
      for (const m of Object.values(h.grades).flat()) {
        if (m.type === 'home') m.items.forEach(([id, , why]) => out.push('Does ' + the(id) + ' live in ' + h.place + '?', 'Think about what ' + the(id) + ' needs to live.', { fact: why }));
        else if (m.type === 'quiz') m.items.forEach(it => out.push(it.q, { fact: it.why }));
        else if (m.type === 'chain') m.chains.forEach((links, c) => {
          out.push(tellChain(links));
          links.slice(0, -1).forEach(l => { if (l !== 'sun') out.push('Who eats ' + foodName(l) + '?'); });
          if (m.extra) { const x = m.extra[c]; out.push(cap(the(x)) + (isMany(x) ? ' do' : ' does') + ' not fit in this chain.'); }
        });
        else if (m.type === 'web') m.items.forEach(([kind, id]) => {
          const eaters = m.edges.filter(e => e[0] === id).map(e => e[1]), foods = m.edges.filter(e => e[1] === id).map(e => e[0]);
          const answers = kind === 'fewer' ? foods : eaters, verb = isMany(id) ? ' are' : ' is';
          if (answers.length > 1) out.push('Tap ' + answers.length + '.');
          out.push(kind === 'fewer' ? 'Follow the arrows that go to ' + the(id) + '.' : 'Follow the arrows that start at ' + the(id) + '.');
          if (kind === 'eats') out.push('Arrows point from food to eater.', 'Who eats ' + foodName(id) + '?', 'The arrows from ' + the(id) + ' go to ' + listNames(answers) + '.');
          else if (kind === 'gone') out.push('Oh no, ' + the(id) + verb + ' gone!', 'Who lost a food?', cap(listNames(answers)) + ' must find other food, or go hungry.');
          else out.push('What if ' + the(id) + ' left?', 'Who would be safer?', cap(the(id)) + ' would not be there to eat ' + listNames(answers) + '.', 'Too many could eat up their own food!');
        });
        else m.items.forEach(id => out.push(m.bins === 'diet' ? 'What does ' + the(id) + ' eat?' : m.bins === 'terms' ? 'What kind of eater is ' + the(id) + '?' : 'What job ' + (isMany(id) ? 'do ' : 'does ') + the(id) + ' do?'));
      }
    }
    return out;
  }],
  mystery: ['town-mysteries.html', () => {
    const out = ['Hi, Detective! Strange things are going on in town. Pick a case and let’s find out why.', 'Which case is next?', 'You have every clue. Time to solve it!',
      'Sorry, Detective. I didn’t see anything. Try somebody with a question mark!', 'You’ve got clues, Detective. So what really happened?', 'Hmm, that doesn’t fit.', 'Only one answer is left!', 'Try again!',
      'Yes! That fits every clue.', 'You know the answer, but we don’t have enough proof yet. Let’s find more clues!', 'That’s true, but it doesn’t show how it happened.', 'Swap it for something better.'];
    RANKS.forEach(r => out.push(`Welcome back, ${r[1]}!`));
    Object.values(proofNeeded).forEach(n => out.push(`Now prove it! Pick the ${n} clues that show how it happened.`));
    cases.forEach(c => out.push(c.problem, c.right, c.resolution, { fact: c.fact }, ...c.wrong.flatMap(w => [w.text, w.why]), ...c.clues.map(k => k.clue), ...c.evidence.flatMap(e => [e.name + '!', e.clue])));
    return out;
  }],
  rescue: ['town-rescue.html', () => {
    const out = ['Good try, rescuer!', 'Perfect rescue!', 'The town is safe!', 'Nice try! Let’s play again to learn more!', 'Amazing work!'];
    Object.values(DATA.helpers).forEach(h => out.push(h.hint, h.job, h.name + ' is on the way!', `Let me help you with this one! It’s the ${h.place}!`));
    Object.values(DATA.levels).forEach(l => l.crises.forEach(c => out.push(c.text, c.hint, { fact: c.done }, ...c.steps.map(s => s.prompt))));
    return out;
  }],
  canada: ['canada-quest.html', () => {
    const { regions, regions2, more, answer, ...talk } = D.talk, out = [...Object.values(talk), regions, regions2, more, answer];
    out.push(...Object.values(D.symbols).map(n => n + '.'), ...Object.values(M.places).flatMap(p => p.cities.map(c => c[0] + '.')));
    D.places.forEach(x => out.push(x.hello, x.name + '!', 'What is the capital city of ' + (x.the || x.name) + '?', 'You got ' + x.souvenir.text + '!', ...x.clues, { fact: x.story }, { fact: x.capital },
      ...[x.symbol, x.land, x.known].flatMap(q => [q.q, { fact: q.why }]), ...[x.land, x.known].flatMap(q => q.options.map(o => o + '.'))));
    D.regions.forEach(r => out.push(r.name + '!', r.find, r.clue, { fact: r.fact }));
    return out;
  }],
  code: ['treasure-code.html', () => {
    const out = [...Object.values(WHY), LOOK, MORE, ...Object.values(SAY)];
    D.islands.forEach(isle => { out.push(isle.intro); isle.levels.forEach(l => out.push(l.say, l.hint, l.fact && { fact: l.fact })); });
    return out;
  }],
  space: ['space-crab.html', () => {
    const out = [...Object.values(D.talk), ...NUMBERS, ...Object.values(D.mystery).flat()];
    D.stops.forEach(s => out.push(s.name + '!', s.kind + '!', s.hello, ...s.tasks, s.count, s.q, ...s.options.map(o => o + (s.pictures ? '!' : '.')),
      'You got the ' + s.name.replace(/^The /, '') + ' sticker!', ...[s.story, s.done, s.why, s.extra].map(fact => ({ fact }))));
    return out;
  }],
  bonjour: ['bonjour-crabcake.html', () => {   // Margot's French is not in here: see docs/bonjour.md
    const out = Object.values(D.talk).filter(t => typeof t === 'string');
    D.stops.forEach(s => out.push(s.intro, ...s.build.map(b => b[1]), ...s.talk.map(t => t.en), { fact: s.fact }));
    out.push({ fact: D.cafe.fact });
    return out;
  }],
  story: ['story-shell.html', () => { const { crab, finley } = ShellWords.all(); return [...crab, ...finley.map(fact => ({ fact }))]; }],
  trace: ['trace-sand.html', () => [...Object.values(TraceWords.LINES), ...Object.values(TraceWords.FACTS).flat().map(fact => ({ fact }))]],
  scrap: ['scrapbook.html', () => ScrapWords.all()],
  rides: ['pet-star-rides.html', () => [...Object.values(RideWords.LINES), ...Object.values(RideWords.PETS), ...Object.values(RideWords.FACTS).flat().map(fact => ({ fact }))]],
  lookout: ['captains-lookout.html', () => [...LookWords.all(), ...Object.values(LookWords.FACTS).flat().map(fact => ({ fact }))]]
};

/* Some games keep everything inside one function, so open a way in while collecting */
const CLOSED = { mystery: /games\/town-mysteries\.js/, town: /community-helpers\.html/, habitat: /games\/habitat-heroes\.js/, rescue: /games\/town-rescue\.js/, canada: /games\/canada-quest\.js/, code: /games\/treasure-code\.js/, space: /games\/space-crab\.js/, bonjour: /games\/bonjour-crabcake\.js/ };

(async () => {
  const b = await chromium.launch(), all = {};
  await Promise.all(Object.entries(GAMES).filter(([g]) => !process.env.ONLY || process.env.ONLY === g).map(async ([game, [url, read]]) => {
    const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
    if (CLOSED[game]) await p.route(CLOSED[game], async r => {
      const res = await r.fetch(), text = await res.text(), end = text.lastIndexOf('})();');
      await r.fulfill({ response: res, body: text.slice(0, end) + 'window.__inside = s => eval(s);' + text.slice(end) });
    });
    await p.goto(BASE + url, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(1500);
    const [lines, crab] = [await p.evaluate(CLOSED[game] ? `__inside(${JSON.stringify(`(${read})()`)})` : read), await p.evaluate(g => [Crab.GAMES[g].hello, ...Crab.GAMES[g].silly], game)];
    if (game === 'math') { // what js/crab.js itself knows: his lines everywhere, and the variations of every game
      all.crab = await p.evaluate(() => Object.values(Crab.TALK).flat());
      Object.assign(all, await p.evaluate(() => Object.fromEntries(Object.entries(Crab.MORE).map(([g, m]) => ['more-' + g, Object.values(m).flat()]))));
    }
    if (game === 'town') lines.push(...MASTERED.map(a => a + ' Mastered!'));
    all[game] = [...new Set([...crab, ...lines].filter(t => t && !t.fact && typeof t === 'string'))];
    const facts = [...new Set(lines.filter(t => t && t.fact).map(t => t.fact))];
    if (facts.length) all['facts-' + game] = facts;
  }));
  await b.close();
  console.log(JSON.stringify(all, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
