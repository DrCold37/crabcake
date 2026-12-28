/* Everything Captain Crabcake says in Pet Star Rides, and the facts Finley reads.
   Every text needs a recording: see docs/crab-voice.md. */
const RideWords = (() => {
  const COLOURS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'white', 'black'];
  const LINES = {
    pick: 'Pick your pet, pick your ride, and pick your stars!',
    how: 'Tap the right stars to go faster and win more points! Don’t let them get away!',
    ready: 'Ready, set, go!',
    colour: 'Colour stars!', number: 'Number stars!', letter: 'Letter stars!',
    words: 'Read the colour word, and tap the matching stars.',
    small: 'The stars have small letters. Find the ones that match!',
    top: 'Full speed! Wheee!',
    first: 'You made it! Now you have a score to beat.', best: 'New best score! You beat your record!', close: 'So close to your best score! Try again?',
    gold: 'Gold medal! What a ride!', silver: 'Silver medal! Catch more stars to win gold.', bronze: 'Bronze medal! Catch more stars to win silver.',
    perfect: 'Not one wrong star! Amazing!', badge: 'You earned a new badge!',
    coaster: 'Roller coaster!', plane: 'Airplane!', train: 'Train!', car: 'Car!'
  };
  const PETS = {
    golden: 'The puppy is ready to ride!', husky: 'The husky is ready to ride!', beagle: 'The beagle is ready to ride!', tabby: 'The orange cat is ready to ride!',
    greyfold: 'The grey cat is ready to ride!', blackcat: 'The black cat is ready to ride!', bunny: 'The bunny is ready to ride!', dragon: 'The dragon is ready to ride!',
    unicorn: 'The unicorn is ready to ride!', turtle: 'The turtle is ready to ride!', penguin: 'The penguin is ready to ride!'
  };
  const ask = (kind, what) => kind === 'colour' ? `Tap the ${what} stars!` : kind === 'number' ? `Tap the number ${what}!` : `Tap the letter ${String(what).toUpperCase()}!`;
  COLOURS.forEach(c => { LINES['c_' + c] = ask('colour', c); });
  for (let n = 1; n <= 50; n++) LINES['n_' + n] = ask('number', n);
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(l => { LINES['l_' + l] = ask('letter', l); });
  const FACTS = { // sources: docs/pet-star-rides.md
    coaster: ['A chain pulls a roller coaster up the first big hill. Then gravity does the rest!', 'Hundreds of years ago, people in Russia slid down giant wooden slides covered in ice. That is where roller coasters began.'],
    plane: ['Air pushes harder under a plane’s wings than on top of them. That push lifts the plane up.'],
    train: ['The train from Toronto to Vancouver takes four nights. You sleep on board!'],
    car: ['The first cars had no steering wheel. Drivers steered with a handle called a tiller.']
  };
  const CAPTAIN = { hello: 'Climb aboard! Let’s go for a ride with your pet!', silly: ['I always scream on the big hill. Wheee!', 'Claws up, everybody!', 'Hold on to your shell!'] };
  return { COLOURS, LINES, PETS, FACTS, CAPTAIN, ask };
})();
if (typeof module !== 'undefined') module.exports = RideWords;
