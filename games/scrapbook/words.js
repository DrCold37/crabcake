/* Everything Captain Crabcake says in the scrapbook, and the facts Finley reads.
   Every text needs a recording: see docs/crab-voice.md. */
const ScrapWords = (() => {
  const LINES = {
    crayon: 'Crayon!', brush: 'Paint brush!', fill: 'Paint bucket! Tap a spot to fill it in.', rub: 'Eraser!', sticker: 'Stickers! Pick one.', letters: 'Type some words!',
    pick: 'Pick a page to start. A blank one, or a picture to colour!', mine: 'Here is your scrapbook. Tap a page to open it.', none: 'Your scrapbook is still empty. Let’s make the first page!',
    blank: 'A blank page. You can draw anything!', lines: 'Draw a picture, then write about it on the lines.', again: 'Let’s keep going on this one!',
    place: 'Drag it where you like, then tap the check mark.', done1: 'What a masterpiece!', done2: 'Wow! Look at those colours!', done3: 'That belongs in a museum!',
    toss: 'Do you want to throw this page away?', tossed: 'Bye bye, page!', full: 'Your scrapbook is full. Throw a page away to make room.', unkept: 'I can’t keep pages on this device. Save or print your picture when you finish!', badge: 'You won a new badge!', print: 'Ask a grown-up to help you print it.'
  };
  /* Said when a colouring page is opened */
  const PAGES = {
    'captain-at-the-beach': 'Hey, that’s me at the beach! Make me look handsome.', 'finley-reads': 'It’s Finley with his favourite book!', 'three-puppies': 'Three puppies at the park. Woof!',
    'three-kittens': 'Three cosy kittens. Meow!', 'bunny-and-turtle': 'Bunny and Turtle grew nine big carrots!', 'dragon-and-unicorn': 'A dragon, a unicorn and a rainbow!',
    'captain-in-space': 'Look at me, I’m on the moon!', 'penguin-and-snowman': 'Brrr! A penguin and a snowman.',
    'superhero-friends': 'Super Captain and Super Finley, ready to help!', 'super-pets': 'Three super pets, up on the roof!',
    'toy-parade': 'The toys are awake! Boom, boom goes the drum.', 'captains-pizza': 'I made the biggest pizza ever! Who wants a slice?',
    'margot-at-the-lighthouse': 'Margot the puffin is waving at us. Hello, Margot!', 'forest-friends': 'Look at all the animals in the forest!',
    'under-the-sea': 'Finley and his friends found a sunken ship!', 'pet-train': 'All aboard! The pet train is leaving.',
    'kitten-rescue': 'Hold on, little kitten! I’m coming up!', 'camping-by-the-lake': 'I love camping. Pass me a marshmallow!',
    'birthday-party': 'It’s a birthday party! Time for cake!', 'pond-hockey': 'Hockey on the pond! I hope I get a goal.',
    'seashell-pattern': 'Round and round go the shells and the fish. Take your time!'
  };
  /* Things to draw, for the light bulb on a blank page */
  const IDEAS = ['Draw your favourite animal!', 'Draw a house for a snail!', 'Draw what you ate for breakfast!', 'Draw a silly monster with lots of eyes!', 'Draw your family!', 'Draw a boat on a stormy sea!',
    'Draw a robot that helps you clean up!', 'Draw a garden full of flowers!', 'Draw yourself as a superhero!', 'Draw a treasure map!', 'Draw a birthday cake for a dragon!', 'Draw what you see out of the window!'];
  const FACTS = ['When you mix yellow and blue paint, you get green.', 'When you mix red and yellow paint, you get orange.', 'Crayons are made of coloured wax.',
    'A picture that you make of yourself is called a self-portrait.', 'Long, long ago, people painted animals on the walls of caves. We can still see some of them today!', 'A picture of things that don’t move, like fruit in a bowl, is called a still life.'];
  const CAPTAIN = { hello: 'Artist hat on! Let’s make something beautiful!', silly: ['I painted my shell. Do you like it?', 'My favourite colour is crab red!', 'Oops! I think I sat on a crayon.'] };
  return { LINES, PAGES, IDEAS, FACTS, CAPTAIN, all: () => [...Object.values(LINES), ...Object.values(PAGES), ...IDEAS, ...FACTS.map(fact => ({ fact }))] };
})();
