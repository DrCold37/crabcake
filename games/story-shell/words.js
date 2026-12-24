/* Story Shell: every story piece, story and line. Captain Crabcake reads all of it; Finley reads FACTS.
   Every text needs a recording: see docs/crab-voice.md and docs/story-shell.md. Any mix of pieces in
   PIECES has to make a kind, sensible story for a five-year-old, so a new piece must suit all the others. */
const ShellWords = (() => {
  const FRIENDS = {
    puppy: { name: 'Pip the puppy', first: 'Pip', tries: 'Pip wagged and wagged' },
    kitten: { name: 'Coco the cat', first: 'Coco', tries: 'Coco purred a soft song' },
    bunny: { name: 'Benny the bunny', first: 'Benny', tries: 'Benny hopped in circles' },
    owl: { name: 'Olive the owl', first: 'Olive', tries: 'Olive gave a wise little hoot' },
    fox: { name: 'Rusty the fox', first: 'Rusty', tries: 'Rusty did a cartwheel' },
    turtle: { name: 'Tilly the turtle', first: 'Tilly', tries: 'Tilly thought about it very, very slowly' },
    monkey: { name: 'Momo the monkey', first: 'Momo', tries: 'Momo made a funny face' },
    penguin: { name: 'Pogo the penguin', first: 'Pogo', tries: 'Pogo did a wobbly dance' }
  };
  const VISITORS = {
    dragon: { name: 'a baby dragon', short: 'Dragon' }, robot: { name: 'a little robot', short: 'Robot' },
    dinosaur: { name: 'a baby dinosaur', short: 'Dinosaur' }, unicorn: { name: 'a little unicorn', short: 'Unicorn' },
    monster: { name: 'a fuzzy monster', short: 'Monster' }, alien: { name: 'a little alien', short: 'Alien' },
    yeti: { name: 'a baby yeti', short: 'Yeti' }, wizard: { name: 'a little wizard', short: 'Wizard' }
  };
  const TIMES = {
    sun: { name: 'A sunny day', say: 'Once upon a time, the sun came up on a brand new day.' },
    snow: { name: 'A snowy morning', say: 'One snowy morning, the whole town was sparkly and white.' },
    rain: { name: 'A rainy day', say: 'One rainy day, the drops went pitter, patter on the roof.' },
    night: { name: 'A starry night', say: 'One starry night, the moon was big and bright.' }
  };
  const PLACES = {
    beach: { name: 'The beach', go: 'So off you went to the sandy beach!', look: 'The sand was warm, and the waves went swish, swish, swish.', title: 'A Beach Adventure' },
    ship: { name: 'A pirate ship', go: 'So off you went to a pirate ship!', look: 'The sails flapped, and the deck went creak, creak, creak.', title: 'The Pirate Ship Adventure' },
    castle: { name: 'A castle', go: 'So off you went to a tall castle!', look: 'The flags waved, and the stone stairs went round and round.', title: 'The Castle Adventure' },
    forest: { name: 'A magic forest', go: 'So off you went to a magic forest!', look: 'The mushrooms glowed, and the tall trees whispered.', title: 'The Magic Forest Adventure' },
    moon: { name: 'The moon', go: 'So off you went, all the way to the moon!', look: 'The ground was dusty, and every step was a great big bounce.', title: 'The Moon Adventure' },
    mountain: { name: 'A snowy mountain', go: 'So off you went to the top of a snowy mountain!', look: 'The snow was deep, and the air was as cold as ice cream.', title: 'The Snowy Mountain Adventure' },
    reef: { name: 'Under the sea', go: 'So off you went to the bottom of the sea!', look: 'The seaweed danced, and shiny bubbles floated by.', title: 'The Undersea Adventure' },
    candy: { name: 'A candy land', go: 'So off you went to a land made of candy!', look: 'The trees were lollipops, and the river was made of chocolate.', title: 'The Sweetest Adventure' }
  };
  /* what: the problem, more: a second line for older children, title: how a book about it is called */
  const PROBLEMS = {
    hiccups: { name: 'Hiccups', what: 'But your new friend had the hiccups. Hic! Hic! Hic!', more: 'It is hard to talk when you have the hiccups!', title: 'Who Had the Hiccups', fixes: {
      water: { name: 'A glass of water', say: 'So you shared a glass of water. Sip, sip, sip, and the hiccups stopped!' },
      feather: { name: 'A tickly feather', say: 'So you tickled your new friend with a feather. Ah-choo! The hiccups flew away!' },
      ukulele: { name: 'A quiet song', say: 'So you all sang a slow, quiet song. By the last note, the hiccups were gone!' } } },
    lost: { name: 'Lost', what: 'But your new friend was lost and wanted to go home.', more: 'Everything looked strange, and home felt far away.', title: 'Who Lost the Way', fixes: {
      map: { name: 'A map', say: 'So you opened a map and followed the dotted line. It led right to your new friend’s front door!' },
      balloon: { name: 'A hot air balloon', say: 'So you all floated up in a hot air balloon. From up high, you could see the way home!' },
      telescope: { name: 'A telescope', say: 'So you looked through a telescope. There was home, not far away at all!' } } },
    teddy: { name: 'A missing teddy bear', what: 'But your new friend had lost a favourite teddy bear.', more: 'It is hard to be happy when your teddy bear is missing.', title: 'and the Missing Teddy Bear', fixes: {
      flashlight: { name: 'A flashlight', say: 'So you shone a flashlight into every corner. There was the teddy bear, safe and sound!' },
      magnifier: { name: 'A magnifying glass', say: 'So you followed tiny clues with a magnifying glass. They led right to the teddy bear!' },
      poster: { name: 'A poster', say: 'So you painted a poster of the teddy bear. Soon, somebody brought it back!' } } },
    sleepy: { name: 'Can’t fall asleep', what: 'But your new friend was very tired and could not fall asleep.', more: 'Even counting sheep did not work.', title: 'Who Could Not Sleep', fixes: {
      blanket: { name: 'A cozy blanket', say: 'So you tucked in your new friend with a cozy blanket. One long nap later, your new friend felt great!' },
      book: { name: 'A bedtime story', say: 'So you read a bedtime story out loud. Your new friend was asleep before the last page, and woke up feeling great!' },
      musicbox: { name: 'A music box', say: 'So you wound up a little music box. Your new friend dozed off, and woke up feeling great!' } } },
    hungry: { name: 'A rumbly tummy', what: 'But your new friend had a very hungry, rumbly tummy.', more: 'Rumble, grumble! It sounded like a little thunderstorm.', title: 'with the Rumbly Tummy', fixes: {
      sandwich: { name: 'A giant sandwich', say: 'So you made a giant sandwich and shared it. Munch, munch, munch! No more rumbly tummy!' },
      soup: { name: 'A pot of soup', say: 'So you cooked a big pot of soup. Slurp, slurp, slurp! No more rumbly tummy!' },
      pancakes: { name: 'A stack of pancakes', say: 'So you flipped a tall stack of pancakes. Yum, yum, yum! No more rumbly tummy!' } } },
    lonely: { name: 'Nobody to play with', what: 'But your new friend felt lonely and had nobody to play with.', more: 'Some games are just no fun alone.', title: 'Who Wanted a Friend', fixes: {
      ball: { name: 'A bouncy ball', say: 'So you bounced a ball back and forth. Soon everyone was laughing!' },
      kite: { name: 'A kite', say: 'So you flew a kite together. Up went the kite, and up went everyone’s smile!' },
      blocks: { name: 'Building blocks', say: 'So you built a tall tower of blocks together. Making friends was easy after all!' } } },
    wagon: { name: 'A broken wagon', what: 'But your new friend’s little red wagon had lost a wheel.', more: 'A wagon can’t roll very well on three wheels!', title: 'and the Wobbly Wagon', fixes: {
      toolbox: { name: 'A toolbox', say: 'So you opened a toolbox and put on a new wheel. Squeak, squeak, and the wagon rolled again!' },
      cookie: { name: 'A giant cookie', say: 'So you used a big round cookie for a wheel. It was a little crumbly, but it worked!' },
      rope: { name: 'A strong rope', say: 'So you tied on a rope, and everyone pulled together. The wagon slid along just fine!' } } },
    dark: { name: 'Afraid of the dark', what: 'Then it got very dark, and your new friend felt afraid.', more: 'In the dark, even a tiny noise sounds big.', title: 'Who Was Afraid of the Dark', fixes: {
      lantern: { name: 'A lantern', say: 'So you turned on a warm, glowing lantern. Now everyone could see that there was nothing scary there.' },
      fireflies: { name: 'Fireflies', say: 'So you asked the fireflies for help. They glowed like a hundred tiny stars!' },
      puppets: { name: 'Shadow puppets', say: 'So you made funny shadow puppets with a flashlight. The dark was fun after all!' } } }
  };
  const ENDINGS = {
    picnic: { name: 'A picnic', say: 'Then everyone sat down for a picnic, with cake for dessert.' },
    dance: { name: 'A dance party', say: 'Then everyone danced until their toes were tired.' },
    hug: { name: 'A big group hug', say: 'Then came the biggest group hug in the whole wide world.' },
    fireworks: { name: 'Fireworks', say: 'Then there were fireworks in every colour. Boom! Crackle! Hooray!' },
    parade: { name: 'A parade', say: 'Then you all marched in a parade, with drums and flags.' },
    treasure: { name: 'A treasure chest', say: 'Then your new friend gave you a thank-you present. It was a chest full of treasure!' }
  };
  const PIECES = { time: TIMES, friend: FRIENDS, place: PLACES, visitor: VISITORS, problem: PROBLEMS, ending: ENDINGS };

  const HOME = 'And when you got home, you couldn’t wait for the next adventure.', END = 'The end!';
  const NOISE = 'Rustle, rustle! What was that noise?';
  const meet = v => `Suddenly, someone peeked out. It was ${VISITORS[v].name}!`;
  const together = f => `You and ${FRIENDS[f].name} were looking for an adventure.`;
  const tryOut = f => `First, ${FRIENDS[f].tries}, but that didn’t help.`;
  const TITLES = {
    problem: s => `The ${VISITORS[s.visitor].short} ${PROBLEMS[s.problem].title}`,
    place: s => PLACES[s.place].title,
    friend: s => `${FRIENDS[s.friend].first} and the Big Surprise`
  };
  /* A made story as pages. Ages 5-6 get six short pages, 6-8 seven, 8-9 seven with a little more to read. */
  function pages(s) {
    const older = s.band !== 'band_1', oldest = s.band === 'band_3', p = PROBLEMS[s.problem], list = (...t) => t.filter(Boolean);
    return [
      { id: 'start', lines: [TIMES[s.time].say, together(s.friend)] },
      { id: 'place', lines: list(PLACES[s.place].go, older && PLACES[s.place].look) },
      { id: 'meet', lines: list(oldest && NOISE, meet(s.visitor)) },
      { id: 'problem', lines: list(p.what, older && p.more) },
      older && { id: 'try', lines: [tryOut(s.friend)] },
      { id: 'fix', lines: [p.fixes[s.fix].say] },
      { id: 'end', lines: list(ENDINGS[s.ending].say, older && HOME, END) }
    ].filter(Boolean);
  }

  /* Mixed-Up Stories, already in the right order. Pictures: assets/story-shell/tales/<id>-<page>.webp */
  const TALES = [
    { id: 'snowman', band: 'band_1', title: 'Bunny’s Snowman', pages: ['First, Bunny rolled a great big snowball.', 'Next, Bunny put another snowball on top, with a carrot for a nose.', 'Last, Bunny gave the snowman a warm hat and a hug.'] },
    { id: 'egg', band: 'band_1', title: 'The Quiet Egg', pages: ['An egg sat in a nest. It was very, very quiet.', 'Crack! The egg began to wiggle.', 'Peep! Out popped a fluffy chick.'] },
    { id: 'muddy', band: 'band_1', title: 'The Muddy Puppy', pages: ['Puppy saw a big puddle and jumped right in. Splash!', 'Puppy came home covered in mud.', 'Puppy had a bubble bath and was clean again.'] },
    { id: 'cake', band: 'band_1', title: 'Bear’s Birthday Cake', pages: ['First, Bear mixed the flour, the milk and the eggs.', 'Next, the cake went into the oven.', 'Happy birthday! Bear blew out the candles.'] },
    { id: 'race', band: 'band_2', title: 'The Tortoise and the Hare', pages: ['Tortoise and Hare lined up for a race. Ready, set, go!', 'Hare zoomed ahead and left Tortoise far behind.', 'Hare was so sure he would win that he took a nap.', 'Tortoise kept going, step by step, and won the race!'] },
    { id: 'kite', band: 'band_2', title: 'The Kite in the Tree', pages: ['Monkey’s new kite flew high in the sky.', 'Whoosh! The wind blew the kite into a tall tree.', 'Giraffe stretched her long neck and got the kite down.', 'Monkey said thank you, and they flew the kite together.'] },
    { id: 'bears', band: 'band_2', title: 'Goldilocks and the Three Bears', pages: ['While the three bears were out for a walk, Goldilocks went into their house.', 'She was hungry, so she ate up Baby Bear’s porridge.', 'Then she felt sleepy, so she took a nap in Baby Bear’s bed.', 'The bears came home! Goldilocks woke up and said sorry.'] },
    { id: 'lion', band: 'band_2', title: 'The Lion and the Mouse', pages: ['Lion caught a tiny mouse, but he was kind and let her go.', 'The next day, Lion got stuck in a net.', 'Mouse heard him roar, and she chewed through the ropes.', 'Lion was free, and the two became best friends.'] },
    { id: 'pigs', band: 'band_3', title: 'The Three Little Pigs', pages: ['Three little pigs built three houses. One was straw, one was sticks, and one was bricks.', 'The wolf huffed and puffed, and he blew down the house of straw.', 'Next, the wolf blew down the house of sticks.', 'The pigs ran as fast as they could to the house of bricks.', 'The wolf huffed and puffed again, but the brick house did not move.', 'The tired wolf went home, and the three pigs had supper together.'] },
    { id: 'soup', band: 'band_3', title: 'Stone Soup', pages: ['A hungry traveller came to a village with only a pot and a stone.', 'She put the stone in the pot. “I am making stone soup,” she said.', 'First, a curious farmer added some carrots.', 'Then a baker wanted to help too, and he added potatoes.', 'Soon the soup began to bubble, and it smelled wonderful.', 'At last, everyone in the village sat down and shared the soup.'] },
    { id: 'swan', band: 'band_3', title: 'The Ugly Duckling', pages: ['Mother Duck’s eggs hatched, and the last duckling was big and grey.', 'The others said he looked different, so he wandered off, feeling sad.', 'All winter long, he was cold and alone.', 'When spring came, he looked into the water and got a surprise.', 'He was not a duckling at all. He had grown into a beautiful swan!', 'The other swans swam over, and he was never lonely again.'] },
    { id: 'star', band: 'band_3', title: 'The Lost Star', pages: ['One night, a little star fell out of the sky and landed in Fox’s garden.', 'The star was sad, because it wanted to go home.', 'First, Fox jumped as high as she could, but the sky was too far away.', 'Next, Fox climbed the tallest tree, but the sky was still too far away.', 'Then an owl flew by and carried the star up on her back.', 'Now the star twinkles at Fox every night to say thank you.'] }
  ];

  /* What Comes Next? next[0] is right. clue helps after a wrong try, why explains the answer. */
  const NEXT = [
    { id: 'rain', band: 'band_1', start: 'Bear went for a walk. Dark clouds came, and it began to rain.', next: ['Bear opened a big umbrella.', 'Bear put on sunglasses.', 'Bear watered the flowers.'], clue: 'What keeps you dry in the rain?', why: 'An umbrella keeps Bear dry!' },
    { id: 'bed', band: 'band_1', start: 'The moon was out. Bunny put on pyjamas and gave a big yawn.', next: ['Bunny went to bed.', 'Bunny ate breakfast.', 'Bunny went swimming.'], clue: 'What do you do when you are sleepy?', why: 'A big yawn means Bunny is sleepy!' },
    { id: 'tower', band: 'band_1', start: 'Penguin built a tall, tall tower of blocks. It began to wobble.', next: ['Crash! The tower fell down.', 'The tower turned into a cake.', 'The tower flew to the moon.'], clue: 'What happens when a tower wobbles too much?', why: 'Wobbly towers fall down!' },
    { id: 'candles', band: 'band_1', start: 'It was Monkey’s birthday. The candles glowed on the cake, and everyone sang.', next: ['Monkey blew out the candles.', 'Monkey wore the cake as a hat.', 'Monkey planted the cake in the garden.'], clue: 'What do you do with birthday candles?', why: 'First you sing, and then you blow out the candles!' },
    { id: 'icecream', band: 'band_1', start: 'It was a very hot day. Kitten left an ice cream cone in the sun.', next: ['The ice cream melted.', 'The ice cream grew flowers.', 'The ice cream turned into a snowman.'], clue: 'What does the hot sun do to ice cream?', why: 'Ice cream melts when it gets warm!' },
    { id: 'acorns', band: 'band_2', start: 'Leaves were falling, and winter was coming. Squirrel had a big pile of acorns.', next: ['Squirrel hid the acorns to eat in winter.', 'Squirrel threw the acorns into the pond.', 'Squirrel painted the acorns blue.'], clue: 'Food is hard to find in winter. What would help Squirrel?', why: 'Now Squirrel has food for the winter!' },
    { id: 'library', band: 'band_2', start: 'Owl finished reading her library book. It was due back today.', next: ['Owl took the book back to the library.', 'Owl hid the book under her bed.', 'Owl wore the book as a hat.'], clue: 'What does due back mean?', why: 'Now somebody else can read the book!' },
    { id: 'boot', band: 'band_2', start: 'Penguin had a hole in his boot, but he stepped into a deep puddle anyway.', next: ['His sock got soaking wet.', 'His boot began to sing.', 'His hat blew away.'], clue: 'Where will the water go if the boot has a hole?', why: 'The water came in through the hole!' },
    { id: 'sneeze', band: 'band_2', start: 'Elephant smelled the fluffy dandelions. Her trunk began to tickle. Ah! Ah!', next: ['Achoo! The fluff flew everywhere.', 'She fell fast asleep.', 'She painted a picture.'], clue: 'What happens when your nose tickles?', why: 'A tickly trunk makes a great big sneeze!' },
    { id: 'cookies', band: 'band_2', start: 'Bear put cookies in the oven. Then he read his book and forgot all about them.', next: ['The cookies burned, so he baked some more.', 'The cookies froze into ice.', 'The cookies hopped out and danced.'], clue: 'What happens to cookies that stay in a hot oven too long?', why: 'He forgot them, so they baked for too long!' },
    { id: 'concert', band: 'band_3', start: 'Mouse had practised her song every day. On concert night, her knees were shaking.', next: ['She took a deep breath and sang her best.', 'She went ice skating instead.', 'She fell asleep on the stage.'], clue: 'She worked hard for this. What could help her feel calm?', why: 'She was nervous, but all that practice helped her!' },
    { id: 'treasure', band: 'band_3', start: 'Raccoon followed the map to a big X in the sand. Her shovel hit something. Clunk!', next: ['She dug up a treasure chest.', 'She planted a tree in the hole.', 'She lay down and read a book.'], clue: 'What does an X on a treasure map show?', why: 'The X and the clunk were both clues!' },
    { id: 'bridge', band: 'band_3', start: 'The bridge was broken, and Goat could not cross the river. Beaver had a pile of logs.', next: ['They built a new bridge together.', 'Goat ate the logs for lunch.', 'Beaver used the logs as drumsticks.'], clue: 'Goat has a problem, and Beaver has logs. How could the logs help?', why: 'The logs were just what they needed to solve the problem!' },
    { id: 'hug', band: 'band_3', start: 'Hedgehog wanted to hug Bunny, but his prickles were too sharp.', next: ['He put on a thick, fluffy sweater, and they hugged.', 'He gave Bunny a prickly cactus.', 'He painted his prickles green.'], clue: 'What could cover up his sharp prickles?', why: 'The sweater covered his prickles, so nobody got poked!' },
    { id: 'crow', band: 'band_3', start: 'Crow was thirsty. There was water at the bottom of a jar, but her beak could not reach it.', next: ['She dropped in pebbles until the water rose.', 'She put a lid on the jar.', 'She put a flower in the jar.'], clue: 'How could she make the water come up higher?', why: 'Each pebble pushed the water up a little higher!' }
  ];

  const LINES = {
    // choosing the pieces
    time: 'When does your story start?', friend: 'Who is coming with you?', place: 'Where will you go?', visitor: 'Who will you meet there?',
    problem: 'Uh oh! What goes wrong?', fix: 'How will you fix it?', ending: 'How does your story end?', title: 'What is your story called?',
    dice: 'Let’s mix it up!', ready: 'Your story is ready! Let’s read it together.', bravo: 'What a wonderful story!', kept: 'I put it on your bookshelf!',
    // Mixed-Up Stories
    pick: 'Which story shall we fix?', mixed: 'Oh no, the pages are all mixed up! Put them in order.', check: 'Let’s see if it makes sense!', stay: 'Some pages are in the right place. Try the other ones again.',
    none: 'Hmm, that sounds mixed up. What happens first?', clues: 'Listen for clue words, like first, next and last.', fixed: 'You fixed the story! Let’s read it.',
    // What Comes Next?
    next: 'What comes next?', silly: 'That would be silly! Try another one.', nope: 'Hmm, that doesn’t fit the story.',
    // the bookshelf and the end
    shelf: 'Here are all your stories. Which one shall we read?', empty: 'Your bookshelf is empty. Let’s make a story!', show: 'Well done, storyteller!', threestars: 'Three stars! Wow!', badge: 'You earned a new badge!',
    a_make: 'Make a Story!', a_order: 'Mixed-Up Stories!', a_next: 'What Comes Next?', a_shelf: 'My Bookshelf!'
  };
  const FACTS = [
    'The people and animals in a story are called the characters.', 'The setting is the time and the place where a story happens.', 'Many stories have a problem. The way it gets fixed is called the solution.',
    'A person who writes stories is called an author.', 'A person who makes the pictures for a book is called an illustrator.', 'Words like first, next and last tell us the order of a story.',
    'When you guess what comes next, you are making a prediction. Good readers do it all the time.', 'A story that teaches a lesson is called a fable. Many fables have animals that talk.',
    'People told stories out loud long before there were any books.', 'Every story has a beginning, a middle and an end.'
  ];
  const CAPTAIN = { hello: 'Welcome to the Story Shell! Let’s tell a tale!', silly: ['Do you like my storyteller hat? It has a golden star!', 'Once upon a crab! That’s how all the best stories start.', 'I love books. I just have to turn the pages with my claws!'] };

  /* Every text that needs a recording */
  function all() {
    const out = [CAPTAIN.hello, ...CAPTAIN.silly, ...Object.values(LINES), HOME, END, NOISE], v = Object.values;
    v(PIECES).forEach(set => v(set).forEach(p => out.push(p.name[0].toUpperCase() + p.name.slice(1) + '!')));
    v(TIMES).forEach(t => out.push(t.say));
    Object.keys(FRIENDS).forEach(f => out.push(together(f), tryOut(f), TITLES.friend({ friend: f }) + '!'));
    v(PLACES).forEach(p => out.push(p.go, p.look, p.title + '!'));
    Object.keys(VISITORS).forEach(x => { out.push(meet(x)); Object.keys(PROBLEMS).forEach(p => out.push(TITLES.problem({ visitor: x, problem: p }) + '!')); });
    v(PROBLEMS).forEach(p => { out.push(p.what, p.more); v(p.fixes).forEach(f => out.push(f.name + '!', f.say)); });
    v(ENDINGS).forEach(e => out.push(e.say));
    TALES.forEach(t => out.push(t.title + '!', ...t.pages));
    NEXT.forEach(n => out.push(n.start, ...n.next, n.clue, n.why));
    return { crab: [...new Set(out)], finley: FACTS };
  }
  return { FRIENDS, VISITORS, TIMES, PLACES, PROBLEMS, ENDINGS, PIECES, TITLES, TALES, NEXT, LINES, FACTS, CAPTAIN, pages, all };
})();
if (typeof module !== 'undefined') module.exports = ShellWords;
