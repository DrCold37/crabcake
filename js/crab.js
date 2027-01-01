/* Captain Crabcake the crab: the voice of every game, and the friend who pops up while you play.
   His small, brainy sidekick Finley the fish swims in to read the fun facts and calls him Captain.

   Crab.setup({ game, muted, playing, seat })   once per page, before anything else.
                                       seat: where the page shows him already: his <img>, a function
                                       that finds it, or a function returning true when the page
                                       animates him itself (it can listen for 'crabtalk')
              { lines, voice, v }      for a game with its own things to say: lines { hello, silly: [] },
                                       and voice, the name of its own folder in /assets/crab-voice/ and
                                       /assets/sidekick-voice/, each with a lines.json and the clips.
                                       Raise v when a lines.json changes
   Crab.say(text | [texts], opts)      read it aloud. Resolves true at the end, false if cut off
   { fact: text }                      a text in say(): the sidekick pops up and reads this one
   Crab.quick(text | [texts])          a short cheer that the next say() waits for
   Crab.right() .wrong() .win() .hello()   what just happened; he decides how to react
   Crab.visit(move, text)              pop up: 'cheer', 'silly' or 'talk'
   Crab.line(name, own)                one of his lines, for a page that shows or says it itself: 'right', 'wrong',
                                       'no' (short, before a hint), 'win' ... or a game's own text plus its
                                       variations in MORE. Nothing comes back until the whole list was said
   Crab.hush()                         stop talking
   'crabreact' on document             detail 'right', 'wrong', 'win' or 'hello', also when the sound is off

   Lines are looked up by their text in /assets/crab-voice/lines.json. A line without a
   recording stays silent: he never borrows the device's voice. The sidekick's lines and
   recordings are in /assets/sidekick-voice/. New text needs a new
   recording, see docs/crab-voice.md. */
const Crab = (() => {
  'use strict';
  const VOICE = '/assets/crab-voice/', ART = '/assets/clay/crab/';
  const FACTS = '/assets/sidekick-voice/', PAL_ART = '/assets/clay/sidekick/';
  const LINES_URL = VOICE + 'lines.json?v=7', FACTS_URL = FACTS + 'lines.json?v=2';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Things he says in every game. line() goes through a whole list before it says one again. */
  const TALK = {
    right: ['Great job!', 'You got it!', 'Awesome!', 'That’s right!', 'Way to go!', 'Super!', 'Claw-some!', 'High claw!', 'Woo-hoo!', 'Great thinking!', 'Clever claws!', 'Snip snap, perfect!',
      'Shiver me shells, you’re good!', 'That was fin-tastic!', 'Right on the money!', 'Your brain is on fire today!', 'I knew you could do it!', 'Hip hip, hooray!', 'You make it look easy!', 'My shell is shaking with joy!', 'Wowza! Nice one!',
      'That’s the one! Well done!', 'Captain’s orders: one high claw!', 'Ooh, you’re on a roll!', 'Smart cookie! Can I have a cookie too?', 'You’re sharper than my claws!', 'Yes, yes, yes! Snip, snip, snip!', 'Brilliant! I’m telling Finley!',
      'That deserves a wiggle dance!', 'Look at you go!', 'Splash-tastic!', 'Hooray for you!', 'You cracked it!', 'Right you are, sailor!', 'Gold star from the Captain!', 'That was smooth sailing!'],
    wrong: ['Nice try! Have another go.', 'Oops! That’s okay.', 'So close! Try again.', 'Hmm, not that one.', 'Even crabs make mistakes.', 'Keep going, you can do it!',
      'Good try! Let’s take another look.', 'Whoopsie! Happens to me all the time.', 'Not quite, sailor. Try another one!', 'That’s how we learn! Try again.', 'Ooh, almost! One more try.', 'No worries! Take your time.',
      'Wobbly waves! Let’s try that again.', 'Shake it off! Wiggle, wiggle. Now try again.', 'Good guess! It’s a different one.', 'Hmm, my claws say try again.', 'Don’t give up! Captains never do.', 'Oops-a-daisy! Have another go.'],
    /* short ones, for right before a hint */
    no: ['Not quite.', 'Hmm, not that one.', 'Ooh, so close!', 'Oopsie-daisy!', 'Good try, sailor!', 'Hmm, let’s look again.', 'Not this time.', 'Close, but not quite.', 'Whoops! That’s okay.', 'Nearly there!', 'Barnacles! Not that one.', 'Good guess! Here’s a hint.'],
    win: ['You did it! Happy crab dance!', 'Hooray! You are a superstar!', 'Wow! That was amazing!', 'High claws all around!',
      'Ring the ship’s bell! You did it!', 'Three cheers for my best sailor!', 'I’m so proud, my shell might pop!', 'You did it! Somebody bring the confetti!', 'That was incredible! Take a bow!', 'Hooray! I’m dancing on all ten legs!',
      'What a champion! Can I have your autograph?', 'You finished it! I’m doing cartwheels. Sideways ones!', 'Amazing work, first mate!', 'That was the best thing I’ve seen all day!', 'You’re a legend of the seven seas!'],
    idle: ['Psst! I’m right here if you need me.', 'Take your time. No rush!', 'Hmm, what should we do next?', 'I believe in you!', 'You’ve got this, friend!', 'Tickle tickle! Oh, that’s just my own claw.', 'Captain Crabcake, at your service!', 'Captain’s orders: have fun!', 'I’m the captain. I’m in charge. I think!',
      'I’ll just polish my claws while you think.', 'Thinking is hard work. I’m getting hungry!', 'Ready when you are, sailor!', 'La la la. Oh! Were you waiting for me?', 'Did I leave my other hat at home?', 'I’m not sleeping. I’m just resting my eyes!',
      'Take a big, deep breath. Ahh! Now let’s go.', 'You’re doing great, you know.', 'One claw, two claws. Yep, still got both!', 'I could stand here all day. I have lots of legs!', 'Is it snack time yet?', 'If you get stuck, just try something!'],
    ahoy: ['Ahoy! I’m Captain Crabcake!', 'Ahoy there! Captain Crabcake here!', 'Ahoy, sailor! It’s me, Captain Crabcake!', 'Hooray, you’re here! Captain Crabcake, ready for fun!', 'Snip snap, hello! Captain Crabcake is on deck!', 'Look who it is! Your old pal, Captain Crabcake!'],
    over: ['Over to you, Finley!', 'What do you think, Finley?', 'Finley knows all about this one!', 'Finley, tell us something clever!', 'Time for the fish with the facts!', 'I bet Finley has read a book about this!', 'Finley, this one is for you!', 'My ears are open, Finley. Wait, do crabs have ears?'],
    joke: ['Why don’t crabs like to share? Because we’re shellfish!', 'What do you call a crab who plays baseball? A pinch hitter!', 'How does the ocean say hello? It waves!', 'Why are fish so smart? They live in schools!', 'What did one wall say to the other wall? Meet you at the corner!',
      'What has hands but can’t clap? A clock!', 'Why did the banana go to the doctor? It wasn’t peeling well!', 'What do you call a sleeping dinosaur? A dino-snore!', 'What do you call cheese that isn’t yours? Nacho cheese!', 'Why did the cookie go to the nurse? It felt crummy!',
      'What do elves learn in school? The elf-abet!', 'Why was six afraid of seven? Because seven eight nine!', 'What do you get when you cross a snowman and a dog? Frostbite!', 'What kind of tree fits in your hand? A palm tree!', 'What is a cat’s favourite colour? Purr-ple!',
      'How do bees get to school? On the school buzz!', 'What goes up when the rain comes down? An umbrella!', 'What do you call a bear with no teeth? A gummy bear!', 'Why did the teddy bear skip dessert? It was already stuffed!', 'What did the zero say to the eight? Nice belt!',
      'Where do sheep go for a haircut? The baa-baa shop!', 'What has four wheels and flies? A garbage truck!', 'How do you make an octopus laugh? With ten tickles!', 'Why do cows wear bells? Because their horns don’t work!',
      'What gets wetter the more it dries? A towel!', 'Knock, knock! Who’s there? Boo. Boo who? Don’t cry, it’s only a joke!', 'Knock, knock! Who’s there? Lettuce. Lettuce who? Lettuce in, it’s cold out here!', 'What is a snake’s favourite subject? Hiss-tory!',
      'What did the big flower say to the little flower? Hi there, bud!', 'Why did the bicycle fall over? It was two-tired!']
  };
  /* What Finley says before a fact, and when the captain hands over */
  const FINLEY = { lead: ['Listen to this, Captain!', 'Here’s something neat, Captain!', 'Guess what, Captain!', 'I read about this one, Captain!', 'This is my favourite part, Captain!'], aye: 'Aye aye, Captain!' };
  /* And what he says in each game: hello when it starts, silly when he drops by */
  const GAMES = {
    math: { hello: 'Snorkel on! Let’s dive for numbers!', silly: ['Glub glub! Numbers are fun!', 'I can count to ten. I have ten legs!', 'Did a fish just wink at me?'] },
    tubes: { hello: 'Let’s sort some colours!', silly: ['Red is the best colour. I’m not biased!', 'Ooh, so squishy!', 'One colour in each tube. Easy peasy!'] },
    jungle: { hello: 'Welcome to the jungle! Let’s build some words!', silly: ['Do you like my jungle hat?', 'Was that a monkey? Or my tummy?', 'Words, words, wonderful words!'] },
    kitchen: { hello: 'Aprons on! Let’s do some science!', silly: ['Something smells yummy! Is it me?', 'Science is like cooking. But don’t lick it!', 'Stir, stir, stir!'] },
    witch: { hello: 'Hocus pocus! Let’s brew something strange!', silly: ['Bubble, bubble, wiggle and giggle!', 'Abra-crab-dabra!', 'I hope nobody turns me into a frog.'] },
    town: { hello: 'Hello, neighbour! Let’s explore the town!', silly: ['What a lovely day in town!', 'Everybody here has a job. Mine is being a crab!', 'Do you like my mayor hat?'] },
    train: { hello: 'All aboard the Shape Train!', silly: ['Choo choo! I love trains!', 'Tickets, please! Just kidding.', 'What shape am I? Crab shape!'] },
    habitat: { hello: 'Hello, explorer! Let’s help some animals!', silly: ['Shh! I think I heard something.', 'Every animal needs a home. Mine is right here with you!', 'I look very wild in this hat.'] },
    mystery: { hello: 'Detective Captain Crabcake here. Let’s crack this case!', silly: ['I smell a clue. Or is that cheese?', 'Hmm, very suspicious!', 'Nothing gets past these claws.'] },
    rescue: { hello: 'Rescue team, ready! Let’s help the town!', silly: ['Crab to base! All clear!', 'Heroes help each other.', 'I’m listening for the next call.'] }
  };

  /* More of his lines for each game, on top of GAMES and of what the game itself passes to line().
     hello, silly and right work by themselves; the other names are used by that game only. */
  const MORE = {
    math: { hello: ['Flippers on! Let’s find some numbers!', 'Deep breath! Down we go!', 'The numbers are swimming today. Let’s catch some!'],
      silly: ['I counted all my bubbles. Then I sneezed!', 'Why are numbers so wet? They live in the sea!', 'One fish, two fish, hey, come back fish!', 'Blub blub! That’s fish for hello.', 'I think a seahorse just waved at me. With no hands!', 'My snorkel makes me sound funny. Hoo, hoo!', 'I do my best counting underwater.', 'That octopus can count to eight on its arms!'],
      right: ['You’re a deep sea genius!', 'Number caught! Nice diving!', 'Bubbles of joy! Well done!', 'You dive like a dolphin!'] },
    tubes: { hello: ['Colours, colours everywhere! Let’s tidy them up!', 'Lab coat on! Time to sort!', 'Pour, pour, pour! Let’s make them match!'],
      silly: ['I poured my juice on my toast once. Don’t do that!', 'If I mix them all, do I get a rainbow?', 'Careful! I have butter claws today.', 'My favourite colour is all of them!', 'I tried to fit inside a tube. Too many legs!', 'Shh! The blue one is napping.', 'This is how I organize my socks. All ten of them!', 'Pouring is my superpower. Spilling is my other one!'],
      sorted: ['What a match!', 'Nice and neat!', 'That’s one full tube!', 'So tidy!', 'Perfect pouring!'],
      full: ['Oops! No more room in there.', 'That one is full to the top!', 'It won’t fit. Try another tube!'] },
    jungle: { hello: ['Grab your backpack! We’re off to find some words!', 'The jungle is full of words today. Let’s go!', 'Swing on in! It’s word time!'],
      silly: ['I tried to swing on a vine. I let go too soon!', 'Hello, parrot! Hello, parrot! It keeps copying me.', 'Is that a stick, or a very long bug?', 'I packed ten boots. One for every leg!', 'A monkey borrowed my hat. It looked better on the monkey!', 'I can spell my name. It takes me all day!', 'Watch out for the tickle leaves!', 'Somewhere out there, a tiger is reading a book.'],
      right: ['Wild work, explorer!', 'You rule the word jungle!', 'The monkeys are clapping for you!', 'Roar! That was great!'],
      yay: ['Wild work, explorer!', 'The monkeys are clapping for you!', 'Tree-mendous!', 'You read like a pro!', 'Swinging good job!', 'The parrots are cheering!', 'What a word wizard!', 'Hooray, word explorer!'],
      ouch: ['Oopsie! Try another word!', 'Not that one, explorer!', 'So close! Look again!', 'Tangled vines! Try again!', 'Hmm, a different word!', 'Whoops! Slipped on a banana!'] },
    kitchen: { hello: ['Wash your claws! It’s science time!', 'Welcome back to my lab! What shall we make?', 'Goggles on! Let’s mix something up!'],
      silly: ['I once made a cake that bounced!', 'Is my moustache made of flour?', 'I lost my spoon. Oh, it’s behind my ear!', 'The secret ingredient is always science!', 'Whatever you do, don’t sneeze on the flour!', 'I asked the egg for a joke. It cracked up!', 'Something is bubbling. I hope that’s the pot!', 'My apron has more pockets than I have snacks.'],
      right: ['You’re cooking now!', 'Science superstar!', 'That was a recipe for success!', 'Chef’s kiss! Mwah!'] },
    witch: { hello: ['Wands up! Let’s make some magic!', 'The cauldron is hungry. What shall we feed it?', 'Creak! Come in, come in! Potion time!'],
      silly: ['I rode a broom once. Sideways, of course!', 'My cat is asleep in the spell book again.', 'I turned my sandwich into a hat. Now I’m hungry!', 'Is it supposed to be that green?', 'One pinch of this, two pinches of that. I’m good at pinching!', 'I said the magic word. It was please!', 'The cauldron burped! Excuse you!', 'My spell to find my socks found a frog.'],
      stir: ['Wiggle, giggle, pop!', 'Round and round it goes!', 'Ooh, it’s starting to glow!', 'Swirly, whirly, magic!', 'It tickles my nose!', 'Gurgle, gurgle, gloop!'],
      flop: ['Oh dear, it just went plop!', 'That one fizzled out!', 'Even wizards get it wrong!', 'The cauldron says no thank you!', 'Oops! Hold your nose!'] },
    town: { hello: ['Good morning, town! Who can we meet today?', 'The Mayor is in! Let’s take a walk!', 'Let’s see who is working today!'],
      silly: ['I waved at everyone. It took all my claws!', 'I tried to drive the bus. I can only turn sideways!', 'The bakery smells so good today!', 'I have a library card. I keep it in my shell!', 'If I were a mail carrier, I’d deliver ten letters at once!', 'I cut a big ribbon today. Snip snap!', 'Excuse me, is this the line for ice cream?', 'I got my teeth checked. I don’t have any!'],
      right: ['You know this town so well!', 'The whole town is clapping!', 'You should be the mayor!', 'Good neighbour, great answer!'],
      no: ['Hmm, somebody else can help!', 'Not that one, neighbour!', 'Ooh, good guess, but not that one!', 'Hmm, let’s keep looking around town!', 'Oops, wrong door!'] },
    train: { hello: ['Hop on! The Shape Train is leaving!', 'Toot toot! Who’s ready for shapes?', 'Next up, Shape Town!'],
      silly: ['I’d like a window seat, please!', 'This train runs on triangles!', 'Chugga chugga, crab crab!', 'A circle rolled away. Come back!', 'I asked for a round trip. Get it? Round!', 'Mind the gap! My legs got stuck in it once.', 'My sandwich is a triangle. Now it’s a smaller triangle!', 'Squares are so polite. They always have good corners.'],
      right: ['Full steam ahead!', 'You’re right on track!', 'Toot toot! That’s it!', 'First class work!'],
      done: ['Last stop! You finished the station!', 'Toot toot! Station complete!', 'End of the line! What great work!'],
      no: ['Hmm, try another one.', 'Not that one, conductor!', 'Wrong track! Try again.', 'Ooh, close! Look again.'] },
    habitat: { hello: ['Binoculars up! Let’s look for animals!', 'Boots on! The animals are waiting!', 'Quiet feet, everybody! Let’s explore!'],
      silly: ['A bird landed on my hat. I think it lives there now!', 'I tried to hide like a chameleon. I’m still red!', 'That frog just stole my snack!', 'I howled at the moon. The moon said nothing.', 'Do I look like a leaf? I’m trying to be a leaf.', 'I followed some footprints. They were mine!', 'The bear said I could stay for lunch. I ran!', 'Ants are so strong. I can’t even lift my own lunch!'],
      right: ['You’re a real nature expert!', 'The animals say thank you!', 'Wild! You got it!', 'Great tracking, explorer!'] },
    mystery: { hello: ['Captain Crabcake, detective, on the case! Follow me!', 'Captain Crabcake here. I smell a mystery!', 'Magnifying glass? Check! Captain Crabcake is ready to solve!'],
      silly: ['I followed the footprints. They went sideways. They were mine!', 'My magnifying glass makes my nose look huge!', 'Everyone is a suspect. Even that lamp!', 'I’m in disguise. Can you tell it’s me?', 'Shh! Detectives walk on tiptoe. I have a lot of toes!', 'I found a clue! No, wait. It’s a raisin.', 'The case of the missing sandwich is still open. I ate it.', 'Aha! Oh, never mind. I was just saying aha.'],
      fit: ['Yes! That fits every clue.', 'Case cracked! That fits every clue.', 'Brilliant, Detective! Every clue fits!', 'Aha! That’s exactly what happened!'],
      no: ['Hmm, that doesn’t fit.', 'Hold on, Detective. That doesn’t add up.', 'Good thinking, but the clues say no.', 'Hmm, one clue doesn’t match.'] },
    rescue: { hello: ['The phone is ringing! Let’s go help!', 'Helmets on, rescuers! The town needs us!', 'Captain to the rescue team! Are you ready?'],
      silly: ['I slid down the pole. Then I climbed back up to do it again!', 'Wee-oo, wee-oo! That’s my siren impression.', 'My rescue boots come in packs of ten!', 'I once rescued a cookie. From a plate!', 'Radio check! Can you hear me? I can hear me!', 'Heroes eat their vegetables. Even the green ones!', 'I practised my hero pose all morning.', 'All quiet. Too quiet! Oh, that’s good.'],
      right: ['You saved the day!', 'That’s what heroes do!', 'Super rescue, team!', 'The whole town says thank you!'] },
    canada: { hello: ['Seat belts on! Canada, here we come!', 'Propellers spinning! Where shall we fly today?', 'Map? Check! Snacks? Check! Let’s go!'],
      silly: ['I packed mittens for every claw. Just in case!', 'I said sorry to a moose. It said sorry back!', 'This country is so big, I need more snacks!', 'Maple syrup goes on everything. Even my map!', 'Look down there! Everything is so tiny!', 'I’m folding the map. Oh no, now I’m in the map!', 'I flew through a cloud. It tasted like nothing!', 'A goose is flying next to us. Honk honk!'],
      right: ['You know your way around!', 'Top marks, co-pilot!', 'You could draw this map yourself!', 'Happy landing! That’s it!'] },
    code: { hello: ['Beep beep! Robo-Captain is switched on!', 'Gears turning! Let’s find some treasure!', 'Robo-Captain reporting for duty! Beep!'],
      silly: ['Beep! I need more batteries. I mean, a snack!', 'I told my robot to clean up. It hid the mess!', 'Repeat after me. Repeat after me. Oh no, I’m in a loop!', 'My robot legs squeak. Squeak, squeak, squeak!', 'Error! Error! Just kidding. I’m fine!', 'If hungry, then eat sandwich. That’s my best code!', 'I dig for treasure every day. Mostly I find sand!', 'Does not compute! Oh wait, yes it does.'],
      right: ['Beep boop, brilliant!', 'Your code works like a charm!', 'Treasure for the coder!', 'You speak robot really well!'] },
    shop: { hello: ['Flip the sign! We’re open!', 'Good morning, shopkeeper! Let’s get to work!', 'Ding ding! Here come the customers!'],
      silly: ['I put a price tag on my hat. Nobody bought it!', 'The beach ball rolled away again. Stop that ball!', 'I counted my coins twice. Still two!', 'Do we sell shells? I’m already wearing one!', 'The seagull wants to pay with a french fry.', 'I swept up the sand. Then I saw the beach!', 'That clock keeps waving its hands at me. Hello, clock!', 'High claws are free today!'],
      right: ['Ka-ching! That’s right!', 'You’re the best shopkeeper on the beach!', 'Sold! Great work!', 'The customers love you!'] },
    band: { hello: ['Tap your feet! The band is ready!', 'A one, a two, a one two three four!', 'Instruments out! Let’s put on a show!'],
      silly: ['I tried to play the flute. My claws got stuck!', 'Boom, tap, crash! That’s my favourite sound.', 'I sing in the bathtub. The bubbles love it!', 'The triangle has three sides and one great ding!', 'Is this thing on? La la la!', 'My shell makes a great drum. Ow! Not so hard.', 'I dance to the left. I dance to the right. That’s all I can do!', 'Somebody is humming. Oh! It’s me.'],
      right: ['Music to my ears!', 'You’ve got rhythm!', 'The crowd goes wild!', 'You rock! And roll!'],
      show: ['Encore! Encore! What a show!', 'Take a bow, superstar!', 'The crowd is on its feet! Well played!'],
      bravo: ['Wow! I want to dance to that!', 'That tune is stuck in my head now. I love it!', 'You wrote a hit song!'] },
    sprout: { hello: ['Gloves on! The garden is calling!', 'Good morning, little plants! We’re back!', 'Time to get our claws dirty!'],
      silly: ['I told the carrots a joke. They were all ears! No, wait, that’s corn.', 'A bee just said buzz to me. How polite!', 'I water my plants, and then I water my toes!', 'If I stand still, will I grow taller?', 'That snail is winning the race. I think!', 'I talk to my tomatoes. They turn red!', 'Who’s eating my lettuce? Show yourself, bunny!', 'I’m not dirty. I’m just wearing some garden!'],
      right: ['You have green claws!', 'Blooming brilliant!', 'You’re growing so clever!', 'The flowers are smiling at you!'] },
    build: { hello: ['Tools ready! What shall we build today?', 'Good morning, builder! Let’s get to work!', 'Grab your hard hat! There’s a job to do!'],
      silly: ['I wear a hard hat over my hard shell. Double safe!', 'I hammered all day. Then I found the nails!', 'This bridge is so good, I crossed it ten times!', 'Who needs a wrench? I’ve got two!', 'I built a sandcastle with an elevator. Then the tide came in!', 'Beep, beep, beep! That’s me walking backwards.', 'Lunch break! Oh, it’s only morning.', 'I’d lift that for you, but I just had a big breakfast.'],
      right: ['Solid work, builder!', 'Strong as a rock!', 'You nailed it!', 'That’s first class building!'] },
    snow: { hello: ['Brrr! It’s a perfect snow day!', 'Mittens on! Let’s go play in the snow!', 'Wake up, sleepyhead! It snowed!'],
      silly: ['I made a snow crab. It looks just like me!', 'I caught a snowflake on my tongue. Delicious!', 'My claws are cold. I need very pointy mittens!', 'Hot chocolate break? Extra marshmallows, please!', 'I made a snow angel with way too many legs!', 'I dropped my scarf. Now the snowman is wearing it!', 'Skating sideways is my specialty!', 'Is my nose red? It’s always red!'],
      right: ['Snow much fun! You got it!', 'Ice work! I mean, nice work!', 'Cool as an icicle!', 'You’re snow clever!'],
      done: ['What a perfect snow day! You did it!', 'Snow day champion! Hot chocolate for everyone!', 'You did it! That was snow much fun!'],
      got: ['Gotcha!', 'Nice catch!', 'You caught it!', 'That’s the one!', 'Good steering!'],
      oops: ['Whoa! Not that one. Try again!', 'Oops, slippery! Have another go.', 'Brr! Let’s try that again.'],
      ride: ['Woo-hoo! Let’s go again!', 'What a slide! My hat almost flew off!', 'Whoosh! That was fast!'] },
    space: { hello: ['Three, two, one, blast off!', 'Strap in, space sailor! Here we go!', 'The stars are waiting! Let’s fly!'],
      silly: ['I dropped my sandwich. It floated away!', 'Hello, aliens! We come with snacks!', 'In space, nobody can see me walk sideways!', 'I sneezed in my helmet. Oh dear!', 'Which way is up? There isn’t one!', 'That star just winked at me!', 'I did ten somersaults and I’m still going!', 'I waved at the Moon. It’s a bit shy.'],
      right: ['Out of this world!', 'You’re a shooting star!', 'Mission control is cheering!', 'That was stellar!'] },
    bonjour: { hello: ['Bags packed! Margot is waiting for us!', 'Back to the village! I missed it!', 'Let’s go and say hello to Margot!'],
      silly: ['I practised my French with a seagull. It just said squawk!', 'I smell fresh bread. I’m following my nose!', 'Margot walks with a waddle. I walk with a wiggle!', 'I ordered a croissant. Then I ordered five more!', 'Puffins have such fancy beaks. I’m a little jealous!', 'I wrote a postcard to Finley. It says, send snacks!', 'My phrase book got wet. Now it speaks fish!', 'Do I look good in this hat? Say yes in any language!'],
      right: ['Margot is so proud of you!', 'You sound like you live here!', 'Two languages, one smart kid!', 'You’re a word traveller!'] },
    pizza: { hello: ['Aprons on, chef! The pier is hungry!', 'Roll that dough! We have orders!', 'Smell that? It’s pizza time!'],
      silly: ['I tossed the dough. It’s still up there!', 'My hat is not a pizza box. I checked!', 'I asked for a small slice. I got a tiny triangle!', 'A seagull ordered fish pizza. Again!', 'Is it okay to eat the whole pier menu?', 'I dropped an olive. Roll, olive, roll!', 'Cut it in six pieces. I can’t eat eight!', 'This is my happy place. It smells like cheese!'],
      right: ['That’s a slice of genius!', 'That was pizza perfection!', 'Hot out of the oven and just right!', 'Order up, superstar chef!'] },
    story: { hello: ['Open the book! Let’s see what happens!', 'Snuggle up! It’s story time!', 'I smell a new story. Shall we?'],
      silly: ['I read a book about glue. I couldn’t put it down!', 'In my story, the crab always wins!', 'The end! Oops, too early.', 'I turned two pages at once. Now the dragon is a baker!', 'I do all the voices. Even the teapot!', 'My bookmark is a piece of seaweed.', 'Once I read so long, I forgot my snack. Just once!', 'Shh! The book is about to say something.'],
      no: ['Hmm, that would be a very different story!', 'Silly story! Try another one.', 'Plot twist! But not the right one.', 'Hmm, listen to the clue.'],
      bravo: ['I loved every page of that story!', 'That story gave me goosebumps. On a shell!', 'Read it again! Read it again!'],
      show: ['Bravo, storyteller!', 'You know your stories inside out!', 'What a clever reader you are!'] },
    trace: { hello: ['The sand is smooth. Let’s make some marks!', 'Fingers ready! Let’s write!', 'Welcome back to my sandy classroom!'],
      silly: ['I have sand in my shell again!', 'A seagull walked on my homework!', 'I drew a circle. It looks like a potato!', 'The tide is my eraser!', 'I can write with ten legs at once. It’s very messy!', 'Somebody left tiny footprints. Oh, hello, snail!', 'This is the best page in the world. It’s a beach!', 'I wrote a letter to the sea. It waved back!'],
      five: ['Five in a row! You write so well!', 'You did it! Look at all your writing!', 'Wow! That’s five! Your writing is beautiful!'],
      watch: ['My turn first! Watch my claw.', 'Look how I do it!', 'Watch closely!', 'Here’s how it goes!'] },
    rides: { hello: ['Who’s ready to ride? I am! I am!', 'Your pet can’t wait! Let’s go for a ride!', 'Step right up! The best rides in town!'],
      silly: ['I’m not scared. My claws are just shaky!', 'I rode it nine times. Now I walk in circles!', 'My cotton candy blew away. Come back, pink cloud!', 'You must be this tall to ride. I’m on my tiptoes!', 'Somebody’s pet licked my shell. It tickles!', 'Again! Again! Oh, did I say that out loud?', 'I won a giant teddy bear. It won’t fit in my shell!', 'The best seat is the front one!'],
      top: ['Zoom! You’re super fast!', 'Woo-hoo! Top speed!', 'Hold on to your hat! So fast!'] },
    scrap: { hello: ['A new page! What will you make today?', 'Crayons ready! Let’s get creative!', 'Welcome to the art room! Mind the glitter!'],
      silly: ['There’s glitter in my shell. It’s there forever!', 'I drew a horse. Everyone says it’s a nice table!', 'I used ten crayons at once. It’s a rainbow crab!', 'My stickers stuck to me. Now I’m the picture!', 'Art is never wrong. That’s the best part!', 'I painted a picture of nothing. I ran out of paint!', 'Is that paint on my nose, or is it just my nose?', 'I’m saving this spot for your next masterpiece!'],
      done: ['I want to hang that on my ship!', 'You’re a real artist!', 'That’s the best page I’ve ever seen!', 'Ooh la la! How beautiful!', 'I love it! Every single bit!'] },
    lookout: { hello: ['Spyglass ready? Let’s look around!', 'Eyes wide open, lookout!', 'I see something! Oh, it’s you! Let’s play!'],
      silly: ['I looked through the wrong end. Everything is tiny!', 'My eyes are on stalks. Best lookout ever!', 'I spy something red. Oh, it’s me!', 'Did that thing just move? Nope. I did.', 'I’m great at hide and seek. Nobody has found my lunch!', 'Land ahoy! Oh, that’s just my foot.', 'I have looked everywhere. Except over there!', 'Finley hides so well. He’s such a sneaky fish!'],
      good: ['Eagle eyes!', 'Nothing hides from you!', 'You spied it!', 'Super spotting!', 'Ahoy! You found it!', 'Your eyes are better than my spyglass!'],
      keep: ['Hmm, look a little more!', 'It’s hiding somewhere else!', 'Keep those eyes open!'],
      end: ['You found it all, lookout!', 'Best lookout on the seven seas!', 'Nothing can hide from you!'] }
  };

  let game = 'math', muted = () => false, seat = () => null;
  let clips = null, facts = null, loading = null, own = '';
  const missing = new Set();

  /* ---------- words ---------- */
  const key = t => String(t).replace(/<[^>]*>/g, ' ').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200D\uFE0F]/gu, ' ')
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
  /* The recordings for a text, as [{ pal, src }]: the whole text if it was recorded in one go,
     otherwise its sentences */
  function find(text) {
    const pal = !!text.fact, k = key(pal ? text.fact : text), book = pal ? facts : clips;
    const file = t => ({ pal, src: book[t] });
    if (!/[\p{L}\d]/u.test(k)) return []; // nothing to say in a full stop
    if (book[k]) return [file(k)];
    const parts = k.match(/.+?[.!?…]+["')]*(?=\s|$)|.+$/g).map(s => s.trim()).filter(Boolean), out = [];
    for (let i = 0; i < parts.length;) {
      let n = parts.length;
      while (n > i && !book[parts.slice(i, n).join(' ')]) n--;
      if (n === i) { missing.add(parts[i]); i++; } else { out.push(file(parts.slice(i, n).join(' '))); i = n; }
    }
    return out;
  }
  /* A list of recordings as { text: address }. A game's own list goes on top of the shared one. */
  const book = async (shared, extra) => {
    const all = {};
    for (const url of [shared, extra].filter(Boolean)) {
      const r = await fetch(url);
      if (!r.ok) { if (url === extra) continue; throw new Error(r.status); }
      const dir = url.slice(0, url.lastIndexOf('/') + 1);
      Object.entries(await r.json()).forEach(([k, id]) => { all[k] = dir + id + '.mp3'; });
    }
    return all;
  };
  function load() {
    return loading = loading || Promise.all([
      book(LINES_URL, own && VOICE + own).then(d => { clips = d; }).catch(() => { clips = {}; loading = null; }),
      book(FACTS_URL, own && FACTS + own).then(d => { facts = d; }).catch(() => { facts = {}; loading = null; })
    ]);
  }

  /* ---------- voice ---------- */
  /* One player for every clip, because phones only trust a player that a tap has started */
  const player = new Audio();
  player.preload = 'auto';
  let turn = 0, stopClip = null, quickly = null, waiting = null, talking = false;

  function playFile(src) {
    return new Promise(done => {
      const end = how => { if (stopClip !== end) return; stopClip = null; player.onended = player.onerror = null; done(how); };
      stopClip = end;
      player.onended = () => end('ended');
      player.onerror = () => end('error');
      player.src = src;
      player.play().catch(e => {
        if (stopClip !== end) return;
        if (e.name === 'NotAllowedError') end('blocked'); else if (e.name !== 'AbortError') end('error');
      });
    });
  }
  function hush() {
    turn++; waiting = null; quickly = null;
    player.pause();
    if (stopClip) stopClip('cut');
    setTalking(false);
    palTalks(false);
  }
  async function speak(texts, opts) {
    const me = ++turn;
    waiting = null;
    player.pause();
    if (stopClip) stopClip('cut');
    if (muted()) {
      setTalking(false);
      palTalks(false);
      if (texts.some(t => t.fact)) palLooksIn();
      return true;
    }
    if (!clips || !facts) await load();
    if (me !== turn) return false;
    const files = chat(texts).flatMap(find);
    if (!files.length) { setTalking(false); palTalks(false); return true; }
    if (opts.start) opts.start();
    let who = null;
    for (const { pal, src } of files) {
      if (pal !== who) { // the other one takes over
        who = pal;
        if (pal) {
          setTalking(false);
          palThinks();
          await new Promise(r => setTimeout(r, 550));
          if (me !== turn) return false;
          palTalks(true);
        } else {
          palTalks(false);
          setTalking(true, opts);
        }
      }
      const how = await playFile(src);
      if (me !== turn) return false;
      if (how === 'blocked') { // no tap yet: say it at the first one
        setTalking(false);
        palTalks(false);
        return new Promise(done => { waiting = () => speak(texts, opts).then(done); });
      }
    }
    setTalking(false);
    palTalks(false);
    return true;
  }
  /* Now and then the two of them have a word before the fact */
  let nextChat = 0;
  function chat(texts) {
    const at = texts.findIndex(t => t.fact), now = Date.now();
    if (at < 0 || now < nextChat) return texts;
    nextChat = now + 60000 + Math.random() * 60000;
    const words = Math.random() < .5 ? [pick('over'), { fact: FINLEY.aye }] : [{ fact: pick('lead', FINLEY.lead) }];
    return [...texts.slice(0, at), ...words, ...texts.slice(at)];
  }
  const list = t => (Array.isArray(t) ? t : [t]).filter(Boolean);
  function say(text, opts = {}) {
    lastTalk = Date.now();
    if (!quickly) return speak(list(text), opts);
    // let a short cheer finish first; only the newest line waits
    const cheer = quickly, me = ++queued;
    return cheer.then(() => me === queued ? speak(list(text), opts) : false);
  }
  let queued = 0, lastTalk = 0;
  function quick(text, opts = {}) {
    queued++;
    const p = speak(list(text), opts).then(ok => { if (quickly === p) quickly = null; return ok; });
    quickly = p;
    return p;
  }
  function onTap() {
    lastTouch = Date.now();
    if (waiting) { const w = waiting; waiting = null; w(); }
  }
  ['pointerup', 'keydown'].forEach(t => addEventListener(t, onTap, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); leave(); palLeaves(); } });

  /* ---------- the crab himself ---------- */
  let mate = null, matePic = null, mateGone = null, mateTalking = false;
  let pal = null, pic = null, bubble = null, gone = null, busyMove = null, seated = null, away = null, guard = 0;
  const art = move => ART + game + '-' + (calm.matches ? 'still' : move) + '.webp';

  function build() {
    if (pal) return;
    const css = document.createElement('style');
    css.textContent = `
.crab-pal{position:fixed;z-index:9000;width:clamp(104px,19vmin,190px);aspect-ratio:1;pointer-events:none;visibility:hidden;transition:transform .45s cubic-bezier(.3,1.5,.5,1),visibility 0s .45s}
.crab-pal[data-at=bl]{left:max(2px,env(safe-area-inset-left));bottom:-1.2vmin;transform:translateY(115%)}
.crab-pal[data-at=br]{right:max(2px,env(safe-area-inset-right));bottom:-1.2vmin;transform:translateY(115%)}
.crab-pal[data-at=ml]{left:-3%;top:var(--y,45%);transform:translateX(-115%) rotate(20deg)}
.crab-pal[data-at=mr]{right:-3%;top:var(--y,45%);transform:translateX(115%) rotate(-20deg)}
.crab-pal.is-in{visibility:visible;transform:none;transition-delay:0s}
.crab-pal[data-at=ml].is-in{transform:translateX(-14%) rotate(14deg)}
.crab-pal[data-at=mr].is-in{transform:translateX(14%) rotate(-14deg)}
.crab-pal img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 5px 6px rgba(74,45,86,.28))}
.crab-pal p{position:absolute;bottom:76%;margin:0;width:max-content;max-width:min(230px,56vw);padding:10px 14px;border-radius:18px;background:#fff;color:#3d2a4a;font-family:inherit;font-weight:700;font-size:clamp(15px,2.3vmin,19px);line-height:1.25;box-shadow:0 5px 0 rgba(74,45,86,.16),0 8px 18px rgba(74,45,86,.2);opacity:0;scale:.7;transition:opacity .2s,scale .3s cubic-bezier(.3,1.6,.5,1)}
.crab-pal[data-at=bl] p,.crab-pal[data-at=ml] p{left:14px;transform-origin:20% 100%}
.crab-pal[data-at=br] p,.crab-pal[data-at=mr] p{right:14px;transform-origin:80% 100%}
.crab-pal[data-at=ml] p{left:38%;rotate:-14deg}.crab-pal[data-at=mr] p{right:38%;rotate:14deg}
.crab-pal.has-words p{opacity:1;scale:1}
.crab-pal.is-small{width:clamp(84px,14vmin,140px);z-index:9001}
@media (max-width:600px),(max-height:480px){.crab-pal{width:88px}.crab-pal.is-small{width:74px}.crab-pal p{max-width:min(190px,50vw);padding:7px 11px;font-size:14px}}
@media (prefers-reduced-motion:reduce){.crab-pal,.crab-pal p{transition:none}}`;
    document.head.append(css);
    [pal, pic] = actor('crab-pal', 'bl', art('still'));
    bubble = document.createElement('p');
    pal.append(bubble);
    [mate, matePic] = actor('crab-pal is-small', 'br', palArt('still'));
  }

  function actor(cls, at, src) {
    const box = document.createElement('div'), img = document.createElement('img');
    box.className = cls;
    box.dataset.at = at;
    box.setAttribute('aria-hidden', 'true');
    img.alt = '';
    img.src = src;
    box.append(img);
    document.body.append(box);
    return [box, img];
  }

  /* What a box would cover, measured at a grid of points: controls weigh most, then words, then pictures */
  const CONTROLS = 'button,a,input,select,[onclick],[role=button],[draggable=true],[data-crab-clear]';
  function covers(x, y, w, h, cols, rows) {
    let cost = 0, controls = 0;
    for (let i = 1; i <= cols; i++) for (let j = 1; j <= rows; j++) {
      const px = x + w * i / (cols + 1), py = y + h * j / (rows + 1);
      if (px < 0 || px >= innerWidth || py < 0 || py >= innerHeight) continue;
      const n = document.elementFromPoint(px, py);
      if (!n) continue;
      if (n.closest(CONTROLS)) { cost += 3; controls++; }
      else if ([...n.childNodes].some(c => c.nodeType === 3 && c.data.trim())) cost += 1;
      else if (n.tagName === 'IMG') cost += .3;
    }
    return { cost, controls };
  }
  /* His words must not hide a control, or more than a little of the page's own words */
  const inTheWay = c => c.controls > 0 || c.cost > 10;
  /* Where the bubble is when he stands at x, y with size s (see .crab-pal p) */
  function bubbleBox(at, x, y, s) {
    const w = bubble.offsetWidth, h = bubble.offsetHeight, side = at[0] === 'm';
    const left = at[1] === 'l' ? x + (side ? s * .38 : 14) : x + s - w - (side ? s * .38 : 14);
    return [left, y + s * .24 - h, w, h];
  }

  /* Pick the place where he covers the least, with room for his words if there is any */
  const SPOTS = ['bl', 'br', 'ml', 'mr'];
  function settle(pal, other, words) {
    const o = other.classList.contains('is-in') && other.getBoundingClientRect();
    const s = pal.offsetWidth, W = innerWidth, H = innerHeight, ys = [.55, .48, .4, .32, .25, .18, .62, .7, .78];
    let best = null;
    const tries = [['bl', 0, H - s], ['br', W - s, H - s]];
    ys.forEach(y => tries.push(['ml', -s * .15, H * y], ['mr', W - s * .85, H * y]));
    tries.forEach(([at, x, y], order) => {
      if (y + s > H + 2) return;
      let cost = covers(x, y, s, s, 5, 5).cost + order * .2 + (at === pal.dataset.at ? -.5 : 0);
      if (o && x < o.right && x + s > o.left && y < o.bottom && y + s > o.top) cost += 40;
      let room = false;
      if (words) {
        const box = bubbleBox(at, x, y, s), c = covers(...box, 11, 5);
        room = box[1] > 0 && !inTheWay(c);
        cost += room ? c.cost / 3 : 8;
      }
      if (!best || cost < best.cost) best = { cost, at, y, room };
    });
    if (!best) return false;
    pal.dataset.at = best.at;
    pal.style.setProperty('--y', best.y + 'px');
    pal.style.transition = 'none'; void pal.offsetWidth; pal.style.transition = '';
    return best.room;
  }
  let notBefore = 0, entering = null;
  function come(move, words) {
    build();
    clearTimeout(gone);
    // the page is still being drawn: look for a free place when it is there
    clearTimeout(entering);
    const wait = notBefore - Date.now();
    if (wait > 0) { entering = setTimeout(() => come(move, words), wait); return; }
    if (words) bubble.textContent = words;
    let room = !!words && pal.classList.contains('has-words');
    if (!pal.classList.contains('is-in')) room = settle(pal, mate, !!words);
    else if (words && !room) room = !inTheWay(covers(...wordsAt(), 11, 5));
    // there is only one Crabcake, so his place on the page is empty while he is here
    emptySeat();
    clearInterval(guard);
    // the page may draw a new seat meanwhile, or put something under his words
    guard = setInterval(() => {
      emptySeat();
      if (pal.classList.contains('has-words') && inTheWay(covers(...wordsAt(), 11, 5))) pal.classList.remove('has-words');
    }, 150);
    const src = art(move);
    if (!pic.src.endsWith(src)) pic.src = src;
    pal.classList.toggle('has-words', !!words && room);
    pal.classList.add('is-in');
  }
  const wordsAt = () => {
    const at = pal.dataset.at, s = pal.offsetWidth, side = at[0] === 'm';
    const x = at[1] === 'l' ? (side ? -s * .15 : 0) : innerWidth - s * (side ? .85 : 1);
    return bubbleBox(at, x, side ? parseFloat(pal.style.getPropertyValue('--y')) : innerHeight - s, s);
  };
  function emptySeat() {
    const s = seat();
    if (!s || s === true || s === away) return;
    if (away) away.style.visibility = '';
    s.style.visibility = 'hidden';
    away = s;
  }
  function leave() {
    clearTimeout(gone);
    clearTimeout(entering);
    clearInterval(guard);
    if (pal) pal.classList.remove('is-in', 'has-words');
    if (away) { away.style.visibility = ''; away = null; }
  }
  const leaveIn = ms => { clearTimeout(gone); gone = setTimeout(leave, ms); };

  /* ---------- the sidekick ---------- */
  const palArt = move => PAL_ART + (calm.matches ? 'still' : move) + '.webp';
  function palComes(move) {
    build();
    clearTimeout(mateGone);
    if (!mate.classList.contains('is-in')) settle(mate, pal);
    if (!matePic.src.endsWith(palArt(move))) matePic.src = palArt(move);
    mate.classList.add('is-in');
  }
  function palLeaves() {
    clearTimeout(mateGone);
    if (mate) mate.classList.remove('is-in');
  }
  /* 'voicetalk' tells the page that somebody is talking, for example to turn the music down */
  const voiceOn = () => document.dispatchEvent(new CustomEvent('voicetalk', { detail: talking || mateTalking }));
  const palThinks = () => { mateTalking = true; voiceOn(); palComes('think'); };
  const palLooksIn = () => { palComes('think'); mateGone = setTimeout(palLeaves, 3200); }; // when the sound is off
  function palTalks(on) {
    if (on) { mateTalking = true; palComes('talk'); return; }
    if (!mateTalking) return;
    mateTalking = false;
    voiceOn();
    palComes('still');
    mateGone = setTimeout(palLeaves, 900);
  }

  /* While he talks: the crab already on the page moves his mouth, or he pops up in a corner */
  function setTalking(on, opts = {}) {
    if (on === talking && !on) return;
    talking = on;
    if (seated) { if (seated.src.endsWith(art('talk'))) seated.src = art('still'); seated = null; }
    document.dispatchEvent(new CustomEvent('crabtalk', { detail: on }));
    voiceOn();
    if (!on) { if (!busyMove) leaveIn(900); return; }
    const s = !opts.move && seat();
    if (s === true) return;
    if (s && s.isConnected && s.offsetWidth) {
      if (s.src.endsWith('-still.webp')) { s.src = art('talk'); seated = s; }
      if (!busyMove) leaveIn(300);
    } else come(opts.move || 'talk', opts.words);
  }

  /* Pop up with a move and maybe a line. He still comes when the sound is off. */
  function visit(move = 'silly', text, opts = {}) {
    if (document.hidden) return Promise.resolve(false);
    if (seat() === true) return text ? (opts.quick ? quick : say)(text) : Promise.resolve(true);
    const me = busyMove = {};
    const least = new Promise(r => setTimeout(r, calm.matches ? 1800 : 2600));
    const words = list(text).join(' ');
    come(move, words);
    const spoken = text ? (opts.quick ? quick : say)(text, { move, words }) : Promise.resolve(true);
    return Promise.all([spoken, least]).then(() => {
      if (busyMove === me) { busyMove = null; if (!talking) leaveIn(200); }
    });
  }

  /* ---------- when he comes ---------- */
  /* He goes through a whole list before he says anything from it again, also when the child comes
     back another day: the lines he has said are kept on the device, as short numbers. */
  const SAID = 'crabcake_said_v1';
  let said = {};
  try { said = JSON.parse(localStorage.getItem(SAID)) || {}; } catch (e) { /* private mode */ }
  const mark = t => { let h = 7; for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0; return h.toString(36); };
  function fromBag(name, all, first = []) {
    const gone = Array.isArray(said[name]) ? said[name] : [], here = all.map(mark);
    let fresh = all.filter((t, i) => !gone.includes(here[i]));
    let kept = gone;
    if (!fresh.length) { // all said: start over, but not with the one he said last
      const newest = gone.filter(m => here.includes(m)).pop();
      kept = gone.filter(m => !here.includes(m)).concat(newest);
      fresh = all.length > 1 ? all.filter((t, i) => here[i] !== newest) : all;
    }
    // now and then a fresh line that is about this game goes first
    const mine = fresh.filter(t => first.includes(t)), from = mine.length && Math.random() < .35 ? mine : fresh;
    const t = from[Math.floor(Math.random() * from.length)];
    said[name] = kept.filter(m => m !== mark(t)).concat(mark(t));
    try { localStorage.setItem(SAID, JSON.stringify(said)); } catch (e) { /* private mode */ }
    return t;
  }
  /* A line to say: Crab.line('right') from his own, or Crab.line('show', W.LINES.show) for the
     game's own text (or list of texts) plus what MORE has for this game under that name. */
  function line(name, own) {
    const mine = (MORE[game] || {})[name] || [], g = GAMES[game] || {};
    const base = [].concat(own || (name === 'hello' || name === 'silly' ? g[name] : TALK[name]) || []);
    return fromBag(own || !TALK[name] ? game + '-' + name : name, [...new Set([...base, ...mine])], mine);
  }
  const pick = (name, from) => from ? fromBag(name, from) : line(name);
  let rights = 0, wrongs = 0, hushed = false, lastTouch = Date.now(), nextDrop = 0, nudges = 0;

  /* Most right answers get a cheer, and every third one brings him up dancing. Now and then he lets
     one go by without a word, never two in a row, so that he does not get tiring. */
  const tellPage = what => document.dispatchEvent(new CustomEvent('crabreact', { detail: what }));
  function right() {
    tellPage('right');
    nudges = 0;
    const dance = ++rights % 3 === 1;
    hushed = !dance && !hushed && Math.random() < .3;
    if (hushed) { hush(); return Promise.resolve(true); }
    const t = line('right');
    return dance ? visit('cheer', t, { quick: true }) : quick(t);
  }
  function wrong(text) {
    tellPage('wrong');
    nudges = 0;
    return quick(text || line('wrong'), ++wrongs % 2 ? { words: null } : {});
  }
  function win(text) {
    tellPage('win');
    return visit('cheer', text || line('win'), { quick: true }); // what the page says next waits for it
  }
  /* He gives his name in the first game of a visit. In the detective game it is part of the hello. */
  function hello() {
    tellPage('hello');
    let met = game === 'mystery';
    try { met = met || !!sessionStorage.crab_met; sessionStorage.crab_met = 1; } catch (e) { /* private mode */ }
    const hi = line('hello');
    notBefore = Date.now() + 500; // most games draw their first screen right after this
    return visit('cheer', met ? hi : [pick('ahoy'), hi], { quick: true });
  }

  /* Now and then: a nudge when nothing happens, or a silly visit between things */
  let playing = () => true;
  function tick() {
    const now = Date.now(), quiet = now - Math.max(lastTouch, lastTalk);
    if (document.hidden || talking || mateTalking || busyMove || waiting || !playing()) return;
    if (!nextDrop) nextDrop = now + 40000;
    if (now > nextDrop && quiet > 3500) {
      nextDrop = now + 55000 + Math.random() * 35000;
      visit('silly', line(Math.random() < .35 ? 'joke' : 'silly'));
    } else if (quiet > 22000 * (nudges + 1) && nudges < 3) {
      nudges++;
      visit(nudges % 2 ? 'talk' : 'silly', pick('idle'));
    }
  }

  function setup(o) {
    game = o.game;
    if (o.lines) GAMES[game] = o.lines;
    if (o.voice) own = o.voice + '/lines.json?v=' + (o.v || 1);
    if (o.muted) muted = o.muted;
    if (o.playing) playing = o.playing;
    if (o.seat) seat = typeof o.seat === 'string' ? () => document.querySelector(o.seat) : o.seat;
    load();
    const ready = () => {
      build();
      setInterval(tick, 1000);
      // fetch his moves once the game itself has loaded
      if (!calm.matches) setTimeout(() => [...['talk', 'cheer', 'silly'].map(art), palArt('think'), palArt('talk')].forEach(u => { new Image().src = u; }), 1500);
    };
    if (document.body) ready(); else addEventListener('DOMContentLoaded', ready);
  }

  return { art, setup, say, quick, hush, visit, line, right, wrong, win, hello, key, missing, TALK, GAMES, MORE, FINLEY, SPOTS, get talking() { return talking || mateTalking; } };
})();
window.Crab = Crab;
