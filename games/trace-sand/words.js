/* Everything Captain Crabcake says in Trace in the Sand, and the facts Finley reads.
   Every text needs a recording: see docs/crab-voice.md. */
const TraceWords = (() => {
  /* the word for each letter, and its picture. Whole addresses, so that the offline list finds them */
  const WORDS = {
    A: ['apple', '/assets/trace-sand/apple.webp'], B: ['ball', '/assets/clay/shop/item-ball.webp'], C: ['crab', '/assets/clay/crab/trace-still.webp'], D: ['dog', '/assets/clay/words/dog.webp'], E: ['egg', '/assets/trace-sand/egg.webp'], F: ['fish', '/assets/clay/words/fish.webp'],
    G: ['goat', '/assets/trace-sand/goat.webp'], H: ['hat', '/assets/clay/words/hat.webp'], I: ['igloo', '/assets/trace-sand/igloo.webp'], J: ['jellyfish', '/assets/clay/habitat/jellyfish.webp'], K: ['kite', '/assets/clay/words/kite.webp'], L: ['leaf', '/assets/clay/words/leaf.webp'],
    M: ['moon', '/assets/clay/words/moon.webp'], N: ['nest', '/assets/clay/words/nest.webp'], O: ['octopus', '/assets/clay/pizza/who-octopus.webp'], P: ['pig', '/assets/clay/words/pig.webp'], Q: ['queen', '/assets/trace-sand/queen.webp'], R: ['rainbow', '/assets/trace-sand/rainbow.webp'],
    S: ['sun', '/assets/clay/words/sun.webp'], T: ['turtle', '/assets/clay/habitat/turtle.webp'], U: ['umbrella', '/assets/clay/sprout/umbrella.webp'], V: ['van', '/assets/clay/words/van.webp'], W: ['whale', '/assets/trace-sand/whale.webp'], X: ['fox', '/assets/clay/words/fox.webp'],
    Y: ['yo-yo', '/assets/trace-sand/yoyo.webp'], Z: ['zebra', '/assets/trace-sand/zebra.webp']
  };
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const LINES = {
    // what the finger does, one for each kind of stroke in strokes.js
    c_down: 'Straight down!', c_across: 'Straight across!', c_slant: 'Slide down the slope!', c_bump: 'Around the bump!', c_curve: 'Back and around, like a wave!', c_curvein: 'Around the curve, and then in!',
    c_around: 'All the way around!', c_hook: 'Down, and curl at the bottom!', c_inout: 'Slide in, then slide out!', c_corner: 'Down, then across!', c_zigzag: 'Zig and zag!', c_snake: 'Wiggle like a snake!',
    c_cup: 'Down, around, and up!', c_valley: 'Slide down, then slide up!', c_dot: 'Now tap to make a dot!', c_acrossround: 'Across, then all the way around!', c_cane: 'Curl at the top, then go straight down!',
    c_arch: 'Up, over, and down!', c_over: 'Up and over!', c_curveacross: 'Around, down, and across!', c_twobumps: 'Around, and around again!', c_downbump: 'Down, then around the bump!',
    c_curl: 'Curve down, then curl around!', c_acrossdown: 'Across, then slide down!', c_eight: 'Wiggle down, then loop back up!', c_rounddown: 'Around, then straight down!',
    // each round
    watch: 'Watch me!', turn: 'Your turn! Start at the glowing dot.', own: 'Now write it all by yourself!', own2: 'You know the way now. Try it on your own!',
    dot: 'Start at the glowing dot.', back: 'Oops! Go back to the glowing dot.',
    // start screen and the end
    big: 'Big letters! Pick one to trace.', small: 'Small letters! Pick one to trace.', number: 'Numbers! Pick one to trace.',
    five: 'You wrote five in the sand! High claw!', badge: 'You earned a new badge!',
    all_big: 'Wow! You traced every big letter!', all_small: 'Wow! You traced every small letter!', all_number: 'Wow! You traced every number!'
  };
  Object.entries(WORDS).forEach(([k, [w]]) => {
    LINES['big_' + k] = `This is the big letter ${k}.`;
    LINES['small_' + k.toLowerCase()] = `This is the small letter ${k}.`;
    LINES['is_' + k] = k === 'X' ? 'X is at the end of fox!' : k === 'C' ? 'C is for crab! That’s me!' : `${k} is for ${w}!`;
  });
  // written out in full: docs/offline-source/build.js looks here for lines whose recording is in the shared folder
  const COUNT = ['', 'One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!', 'Seven!', 'Eight!', 'Nine!', 'Ten!'];
  NUM.forEach((w, n) => {
    LINES['number_' + n] = `This is the number ${w}.`;
    if (n) LINES['n_' + n] = COUNT[n];
    LINES['shells_' + n] = n ? `Yes, ${w} ${n > 1 ? 'shells' : 'shell'}!` : 'Zero! That means no shells at all.';
  });
  const FACTS = { // Finley reads one at the end of five
    letters: ['The dot on top of a small i has a funny name. It’s called a tittle!', 'Every word in English is spelled with just twenty-six letters.', 'E is the letter we use the most in English.',
      'In English, the letter Q almost always has a U right beside it.', 'Long ago, people pressed their writing into soft clay with a reed.'],
    numbers: ['You can write any number you like with just ten digits, from zero to nine.', 'A crab has ten legs, if you count both claws.', 'An octopus has eight arms.']
  };
  const CAPTAIN = { hello: 'Let’s write in the sand!', silly: ['This sand tickles my toes!', 'I tried to write my name, but a wave ate it!', 'I write with my claw. Snip, snap, squiggle!'] };
  return { WORDS, LINES, FACTS, CAPTAIN };
})();
if (typeof module !== 'undefined') module.exports = TraceWords;
