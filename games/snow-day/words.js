/* Everything Captain Crabcake says in Snow Day, and the facts Finley reads.
   Every text needs a recording: see docs/crab-voice.md. */
const SnowWords = (() => {
  const LINES = {
    // Bundle Up
    b_snow: 'Brr! It’s snowing, and it’s very cold. Let’s get dressed to play outside!', b_wind: 'It’s sunny, but it’s freezing cold! What should we wear?',
    b_rain: 'It’s a rainy spring day. What should we wear?', b_hot: 'Phew! It’s a hot summer day. What should we wear?', b_check: 'Check the thermometer. What should we wear today?',
    b_ready: 'All dressed! Let’s go outside!', b_cold: 'That’s for a warm day. You would be too cold!', b_toohot: 'That’s for a cold day. You would be too hot!',
    b_wet: 'Hmm, that would get all wet in the rain.', b_last: 'Put your coat on first. Mittens make zippers tricky!', b_rainhot: 'That’s for a rainy day. It’s dry and sunny today!',
    b_dry: 'That one is for the rain. We need something warmer!',
    w_pants: 'Snow pants keep your legs warm and dry.', w_boots: 'Boots keep the snow away from your toes.', w_coat: 'A thick coat keeps your body warm.', w_hat: 'A woolly hat keeps your head and ears warm.',
    w_scarf: 'A scarf keeps your neck cozy.', w_mitts: 'Mittens keep your fingers warm.', w_raincoat: 'A raincoat keeps you dry.', w_rainboots: 'Rubber boots are great for puddles!',
    w_tee: 'A T-shirt keeps you cool.', w_shorts: 'Shorts are nice and cool.', w_sunhat: 'A sun hat keeps the sun off your face.',
    // Sled Run
    d_start: 'Slide left and right to steer. Let’s go!', d_wear: 'Catch something warm to wear!', d_ice: 'Catch something made of snow or ice!', d_play: 'Catch something for playing in the snow!',
    d_summer: 'Catch something for a hot summer day!', d_coldest: 'Catch the coldest number!', d_warmest: 'Catch the warmest number!', d_got: 'Got it!', d_oops: 'Oops! Let’s try that one again.', d_end: 'Wheee! What a ride!',
    // Freeze or Melt
    m_pondF: 'Can you make the pond freeze?', m_pondM: 'Can you make the icy pond melt?', m_manM: 'Can you make the snowman melt?', m_cubeF: 'Can you turn the water into ice?', m_cubeM: 'Can you make the ice cubes melt?',
    m_popF: 'Can you turn the juice into a popsicle?', m_popM: 'Can you make the popsicle melt?',
    m_froze: 'The cold turned it into ice!', m_melted: 'The heat melted it!', m_needcold: 'That’s heat. We need cold to freeze it.', m_needheat: 'That’s cold. We need heat to melt it.',
    m_solid: 'Is it a solid or a liquid?', m_yesS: 'Solid! It keeps its own shape.', m_yesL: 'Liquid! It flows, and it takes the shape of its cup.', m_look: 'Look again. Does it keep its shape, or does it flow?',
    m_willmelt: 'Look at the thermometer. Will the ice melt, or stay frozen?', m_willfreeze: 'Look at the thermometer. Will the water freeze, or stay water?',
    m_below: 'It’s colder than zero, so water freezes.', m_above: 'It’s warmer than zero, so ice melts.', m_zero: 'Look closely. Is it colder than zero, or warmer than zero?',
    m_first: 'Where will a snowball melt the fastest?', m_keep: 'Where will a snowball stay frozen?', m_fast: 'Yes! The hot fire melts it fast.', m_stay: 'Yes! It stays frozen in the freezer.',
    m_notfast: 'Hmm. Look for the hottest place.', m_notstay: 'Hmm, it would melt there. Look for the coldest place.',
    // Winter Animals
    a_intro: 'Some animals sleep, some fly south, and some stay awake all winter.', a_sleep: 'Rest', a_fly: 'Fly south', a_stay: 'Stay awake',
    a_hsleep: 'Hmm. This one has a cozy place to rest all winter.', a_hfly: 'Hmm. This one has wings and a long trip to make.', a_hstay: 'Hmm. This one stays awake and finds food in the snow.', a_who: 'Listen to the clue again. Who could it be?',
    // How Cold Is It
    t_colder: 'Which day is colder?', t_warmer: 'Which day is warmer?', t_snow: 'Make it cold enough to snow!', t_thaw: 'Make it warm enough to melt the snow!', t_beach: 'Make it hot enough to swim at the beach!',
    t_read: 'What does the thermometer say?', t_zero: 'Set the thermometer to the spot where water freezes.', t_isnow: 'Let it snow! It’s below zero.', t_ithaw: 'Splash! The snow is melting.', t_ibeach: 'Hooray! It’s beach weather.', t_izero: 'Yes! Water freezes at zero degrees.',
    t_down: 'Too warm! Slide it down.', t_up: 'Too cold! Slide it up.', t_short: 'Look for the shorter red line.', t_tall: 'Look for the taller red line.', t_top: 'Look where the red line stops.', t_sign: 'Is it above zero, or below zero?',
    // Snowflake Maker
    f_count: 'How many arms does a snowflake have?', f_six: 'Six! Snowflakes have six arms.', f_again: 'Count the arms one by one.', f_miss: 'One arm is missing! Which one fits?', f_fits: 'Perfect! All six arms match.', f_not: 'Not that one. All the arms look the same.',
    f_make: 'Make your own snowflake! Tap the shapes, and all six arms grow together.', f_first: 'Tap a shape first!', f_done: 'Beautiful! Now watch it snow.',
    // Snow friend, and the end
    n_start: 'Look! You made a snow friend!', n_pick: 'Pick something new for your snow friend!', n_done: 'Your snow friend is finished. Hello, snow friend!', n_dress: 'Dress up your snow friend!',
    done: 'You did it! What a great snow day!', threestars: 'Three stars! Wow!', badge: 'You earned a new badge!', glowing: 'Look for the glowing one.',
    s_bundle: 'Bundle Up!', s_sled: 'Sled Run!', s_melt: 'Freeze or Melt!', s_animals: 'Winter Animals!', s_thermo: 'How Cold Is It?', s_flake: 'Snowflake Maker!'
  };
  /* name, where it spends the winter, Finley's fact, and the riddle for older children */
  const ANIMALS = {
    bear: ['black bear', 'sleep', 'A black bear rests in its den for months. It does not eat or drink all that time.', 'I nap in a den, and I don’t eat all winter. Who am I?'],
    groundhog: ['groundhog', 'sleep', 'A groundhog sleeps so deeply that its heart beats only about five times a minute.', 'I sleep in a deep burrow under the ground. Who am I?'],
    frog: ['wood frog', 'sleep', 'A wood frog freezes in winter, and even its heart stops. In spring, it thaws out and hops away!', 'I freeze in winter, and I thaw out in spring. Who am I?'],
    turtle: ['turtle', 'sleep', 'Many turtles spend the winter at the bottom of a pond, under the ice. They can take in oxygen through their skin.', 'I rest at the bottom of the pond, under the ice. Who am I?'],
    bat: ['little brown bat', 'sleep', 'Little brown bats spend the winter asleep in caves. Their hearts slow right down to save energy.', 'I sleep upside down in a cave all winter. Who am I?'],
    goose: ['Canada goose', 'fly', 'Many Canada geese fly south together in the shape of the letter V. It makes flying easier.', 'I fly south with my flock in the shape of a letter V. Who am I?'],
    monarch: ['monarch butterfly', 'fly', 'Monarch butterflies from Ontario fly all the way to Mexico for the winter.', 'I’m small and orange, and I fly all the way to Mexico. Who am I?'],
    hummingbird: ['hummingbird', 'fly', 'The tiny ruby-throated hummingbird flies as far as Mexico and Central America for the winter.', 'I’m a tiny bird with a long, thin beak, and I love warm weather. Who am I?'],
    loon: ['loon', 'fly', 'Loons leave their lakes before the ice comes. Many spend the winter on the ocean, where the water does not freeze.', 'I leave my lake before it freezes, and I spend the winter on the ocean. Who am I?'],
    hare: ['snowshoe hare', 'stay', 'A snowshoe hare is brown in summer and white in winter, so it is hard to spot in the snow.', 'I’m brown in summer and white in winter. Who am I?'],
    chickadee: ['chickadee', 'stay', 'Chickadees fluff up their feathers to stay warm, and they hide food to eat later.', 'I’m a little bird, and I fluff up my feathers to stay warm. Who am I?'],
    squirrel: ['red squirrel', 'stay', 'Red squirrels save up food for the winter. They keep big piles of cones.', 'I save up big piles of cones to eat all winter. Who am I?'],
    fox: ['red fox', 'stay', 'A red fox can hear a mouse moving under the snow.', 'I listen for mice moving under the snow. Who am I?'],
    deer: ['deer', 'stay', 'A deer grows a thick winter coat. Its hairs are hollow, and they help to keep the warmth in.', 'I have long legs, and I grow a thick winter coat. Who am I?']
  };
  Object.entries(ANIMALS).forEach(([k, a]) => { LINES['q_' + k] = `What does the ${a[0]} do in winter?`; LINES['r_' + k] = a[3]; LINES['y_' + k] = `Yes, the ${a[0]}!`; });
  const TEMPS = [-20, -15, -10, -5, 0, 5, 10, 15, 20, 25, 30];
  const NUM = { 0: 'zero', 5: 'five', 10: 'ten', 15: 'fifteen', 20: 'twenty', 25: 'twenty-five', 30: 'thirty' };
  const degrees = t => (t < 0 ? 'minus ' : '') + NUM[Math.abs(t)] + ' degrees';
  TEMPS.forEach(t => { const d = degrees(t); LINES['set_' + t] = `Set the thermometer to ${d}.`; LINES['is_' + t] = `Yes, ${d}!`; });

  const ENDS = { // Finley reads one at the end
    bundle: ['Wearing layers keeps you warm, because warm air gets trapped between them.', 'In mittens, your fingers share their heat. That is why mittens are warmer than gloves.'],
    sled: ['The word toboggan comes from Indigenous languages of eastern Canada.', 'A sled is smooth on the bottom, so it slides easily over slippery snow.'],
    melt: ['Ice floats on water. That is why a pond freezes at the top first.', 'Water takes up more space when it turns into ice.'],
    animals: ['Snow works like a blanket. Under deep snow, it is much warmer than up in the wind.'],
    thermo: ['The coldest day ever measured in Canada was in Snag, Yukon. It was minus sixty-three degrees!', 'Winter days are shorter, so the Sun has less time to warm us up.'],
    flake: ['A snowflake is an ice crystal. Ice crystals grow with six sides.', 'Every snowflake falls along its own path, so each one turns out a little different.']
  };
  const CAPTAIN = { hello: 'It’s a snow day! Grab your mittens and let’s play!', silly: ['I caught a snowflake on my tongue! It tasted like water.', 'Do you know how hard it is to find mittens for claws?', 'Brr! My shell is chilly!'] };
  return { LINES, ANIMALS, TEMPS, degrees, ENDS, CAPTAIN };
})();
if (typeof module !== 'undefined') module.exports = SnowWords;
