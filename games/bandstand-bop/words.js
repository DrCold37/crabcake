/* Everything Captain Crabcake says in Bandstand Bop, and the facts Finley reads.
   Every text needs a recording: see docs/crab-voice.md. */
const BopWords = (() => {
  const LINES = {
    // Drum Echo
    listen: 'Listen to my drum!', yourturn: 'Your turn!', together: 'Let’s play it together!', echo: 'Listen to my drum, then play it back!',
    // Mystery Music
    who: 'Who is playing behind the curtain?', first: 'Which one played first?', both: 'Two are playing at once! Find them both.', order: 'Tap them in the order you heard them.',
    // High and Low
    highlow: 'Is it high like a bird, or low like a bear?', higher: 'Which sound is higher?', lower: 'Which sound is lower?', shape: 'Which picture goes up and down like the tune?',
    // Fast and Slow
    animal: 'Which animal moves to this beat?', change: 'Is the beat getting faster or slower?', change3: 'Is the beat getting faster, getting slower, or staying the same?',
    fastest2: 'Which drum is faster?', slowest2: 'Which drum is slower?', fastest: 'Which drum is the fastest?', slowest: 'Which drum is the slowest?',
    // Song Time
    songlisten: 'Listen first!', songlight: 'Now tap the notes that light up.', songfind: 'Now you! I’ll help if you get stuck.', concert: 'Here comes the whole song!',
    // Tune Maker
    tune: 'Make your own tune! Tap the squares.', tunefirst: 'Tap a square first!', stage: 'Here’s your tune, live on stage!', bravo: 'Bravo! What a tune!', kept: 'I’ll keep that one for you!',
    // Not yet
    again: 'Listen again!', another: 'Hmm, try another one.', more: 'Not quite. Listen one more time!', close: 'So close! Listen again.', glowing: 'Look for the glowing one.',
    // Yes
    bird: 'Yes, high like a bird!', bear: 'Yes, low like a bear!', turtle: 'Slow like a turtle!', dog: 'Steady like a dog on a walk!', rabbit: 'Quick like a rabbit!',
    faster: 'It got faster!', slower: 'It got slower!', same: 'It stayed the same!',
    // The end of a show
    show: 'What a show!', threestars: 'Three stars! Wow!', badge: 'You earned a new badge!', see: 'Now you can see the sounds!',
    s_echo: 'Drum Echo!', s_who: 'Mystery Music!', s_high: 'High and Low!', s_fast: 'Fast and Slow!', s_song: 'Song Time!', s_tune: 'Tune Maker!'
  };
  const NAMES = { drum: 'drum', maracas: 'maracas', tambourine: 'tambourine', triangle: 'triangle', piano: 'piano', guitar: 'guitar', violin: 'violin', trumpet: 'trumpet', flute: 'flute', xylophone: 'xylophone' };
  Object.entries(NAMES).forEach(([k, n]) => { LINES['is_' + k] = `It’s the ${n}!`; LINES['no_' + k] = k === 'maracas' ? 'Those are the maracas.' : `That one is the ${n}.`; });
  const SONGS = { buns: 'Hot Cross Buns', clair: 'Au clair de la lune', mary: 'Mary Had a Little Lamb', twinkle: 'Twinkle, Twinkle, Little Star', joy: 'Ode to Joy', bridge: 'London Bridge', row: 'Row, Row, Row Your Boat', jingle: 'Jingle Bells' };
  Object.entries(SONGS).forEach(([k, n]) => { LINES['song_' + k] = `Let’s play ${n}!`; });

  const FACTS = {
    drum: 'A drum makes a sound because its skin shakes very fast when you hit it.',
    maracas: 'Maracas are hollow. Little seeds or beads inside them make the rattle.',
    tambourine: 'The little metal discs on a tambourine are called jingles.',
    triangle: 'A triangle hangs from a string so that it can keep on ringing.',
    piano: 'Inside a piano, little hammers covered in felt hit the strings.',
    guitar: 'Most guitars have six strings. The thickest string plays the lowest notes.',
    violin: 'The bow of a violin is often made with real horsehair.',
    trumpet: 'To play a trumpet, you buzz your lips into it.',
    flute: 'Some of the oldest flutes in the world are made of bone. They are about forty thousand years old.',
    xylophone: 'On a xylophone, the short bars play high notes and the long bars play low notes.'
  };
  const ENDS = { // one at the end of a show
    echo: ['Your heart plays a steady beat too. Put your hand on your chest and see if you can feel it.', 'You can feel music as well as hear it. Put your hand on a drum and feel it shake.'],
    who: ['Every sound starts with something that shakes. We call that shaking vibration.'],
    high: ['Small instruments often play high notes, and big instruments often play low notes.', 'Blue whales make sounds so low that our ears can hardly hear them.'],
    fast: ['Musicians have a special word for how fast the music goes. They call it tempo.', 'When you run, your heart beats faster. When you rest, it slows down.'],
    song: ['Music has its own alphabet. It goes from A to G, and then it starts again at A.', 'The song Jingle Bells is more than one hundred and sixty years old.'],
    tune: ['Somebody who makes up music is called a composer. That means you are one!', 'Mozart started making up music when he was only five years old.']
  };
  const CAPTAIN = { hello: 'Welcome to the bandstand! Let’s make some music!', silly: ['Tap, tap, clickety clack! My claws love a beat!', 'I play the claw-rinet!', 'Do you like my marching band hat?'] };
  return { LINES, NAMES, SONGS, FACTS, ENDS, CAPTAIN };
})();
if (typeof module !== 'undefined') module.exports = BopWords;
