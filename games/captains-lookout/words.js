/* Everything the Captain says and the facts Finley reads in Captain's Lookout.
   A changed or new text needs a new recording: docs/crab-voice.md, voice folder "lookout". */
const LookWords = (() => {
  const T = typeof LookThings !== 'undefined' ? LookThings : require('./things.js');
  const COUNT = { 1: 'one', 2: 'two', 3: 'three', 4: 'four' };
  const GROUPS = { animal: 'animals', eat: 'things you can eat', wear: 'things you can wear', music: 'things that make music' };
  const MASS = ['bread', 'broccoli', 'butter', 'corn', 'jam', 'juice', 'milk', 'lemonade', 'ice cream', 'hot chocolate']; // no "a" in front
  const LINES = {
    hello: 'Ahoy, lookout! What can you spy today?',
    young: 'Let’s find things with pictures!', old: 'Let’s find things with words and riddles!',
    beach: 'Here we are at the beach! Look for these things.', playroom: 'Welcome to the playroom! Look for these things.', kitchen: 'Here we are in the kitchen! Look for these things.',
    garden: 'Welcome to the garden! Look for these things.', ship: 'All aboard my ship! Look for these things.', snow: 'Brr! Here we are in the snow! Look for these things.',
    hint: 'Look inside the light!', nudge: 'Need a hint? Tap the spyglass!', keep: 'Keep looking!',
    more_1: 'One more to go!', more_2: 'Two more to go!', more_3: 'Three more to go!',
    all: 'You found everything!', where: 'Now, where is Finley hiding?', there: 'There you are, Finley!',
    end: 'Great looking, lookout!', badge: 'You earned a new badge!', book: 'This is your word book. Tap a picture to hear its word!', empty: 'Find things to fill your word book!'
  };
  const GOOD = ['Good eyes!', 'Well spotted!', 'Yes, there it is!', 'You have sharp eyes!'];
  const SILLY = ['I spy with my little eye, my own nose!', 'My spyglass makes everything look closer. Even lunch!', 'I lost my hat once. It was on my head!'];
  const FACTS = {
    beach: ['Starfish have no blood! They pump sea water through their bodies instead.', 'A lot of beach sand is rock that broke into tiny, tiny pieces.'],
    playroom: ['The teddy bear got its name from a president called Teddy Roosevelt.', 'Children in Greece played with yo-yos more than two thousand years ago!'],
    kitchen: ['An apple floats in water, because there is a lot of air inside it.', 'A pumpkin is really a fruit, because it has seeds inside!'],
    garden: ['Butterflies taste with their feet!', 'Ladybugs help gardens. They eat the tiny bugs that eat the plants.'],
    ship: ['An octopus has three hearts!', 'On a ship, the left side is called port, and the right side is called starboard.'],
    snow: ['Most snowflakes have six sides or six arms.', 'Snowshoe hares turn white in winter, so it is hard to spot them in the snow.']
  };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const find = t => `Find the ${t.word}!`;
  const thats = t => t.many ? `Those are ${t.word}!` : MASS.includes(t.word) ? `That’s ${t.word}!` : `That’s ${/^[aeiou]/.test(t.word) ? 'an' : 'a'} ${t.word}!`;
  /* What the Captain says for a clue on the list */
  const clue = c => c.type === 'picture' || c.type === 'word' ? find(T.THINGS[c.id]) : c.type === 'riddle' ? T.THINGS[c.id].riddle
    : c.type === 'colour' ? `Find ${COUNT[c.need]} ${c.colour} things!` : c.type === 'group' ? `Find ${COUNT[c.need]} ${GROUPS[c.group]}!`
    : c.type === 'letter' ? `Find something that starts with ${c.letter.toUpperCase()}, like ${T.LETTERS[c.letter]}!` : `Find something that rhymes with ${T.RHYMES[c.rhyme]}!`;
  /* Every text, for the recordings and the offline list */
  function all() {
    const out = [...Object.values(LINES), ...GOOD, ...SILLY], things = Object.values(T.THINGS), scenes = Object.values(T.SCENES), inUse = new Set(scenes.flatMap(s => s.things));
    things.filter(t => inUse.has(t.id)).forEach(t => out.push(find(t), thats(t), t.riddle));
    new Set(scenes.flatMap(s => s.colours)).forEach(colour => [2, 3, 4].forEach(need => out.push(clue({ type: 'colour', colour, need }))));
    Object.keys(GROUPS).forEach(group => [2, 3].forEach(need => out.push(clue({ type: 'group', group, need }))));
    Object.keys(T.LETTERS).forEach(letter => out.push(clue({ type: 'letter', letter })));
    new Set(things.map(t => t.r).filter(Boolean)).forEach(rhyme => out.push(clue({ type: 'rhyme', rhyme })));
    return [...new Set(out.filter(Boolean))];
  }
  return { LINES, GOOD, SILLY, FACTS, GROUPS, COUNT, cap, find, thats, clue, all };
})();
if (typeof module !== 'undefined') module.exports = LookWords;
