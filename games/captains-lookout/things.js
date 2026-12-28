/* Everything that can be hidden in Captain's Lookout, and the six scenes. See docs/captains-lookout.md

   A thing: id: [picture, word, colour, { more }]
     colour  the one colour a child would name, or '' when it has several
     x       other colours in it. It never lies in a scene where that colour is asked for
     is      wear, eat, animal, music            not   groups a child could argue about; same rule as x
     alt     first letters of other names for it, or of a sound that doesn't fit the letter; same rule
     r       rhyme family (see RHYMES)           many  the word is a plural
     size    1 is a cup
     riddle  the older children's clue      near  things that its riddle could mean too; they never lie in a scene with that riddle */
const LookThings = (() => {
  const W = '/assets/clay/words/', THINGS = {
    // food
    apple: ['/assets/trace-sand/apple.webp', 'apple', 'red', { is: 'eat', x: 'green', near: 'cherries', riddle: 'I am a red fruit. I grow on a tree and I go crunch!' }],
    banana: ['/assets/captains-lookout/banana.webp', 'banana', 'yellow', { is: 'eat', riddle: 'I am a yellow fruit. Peel me before you eat me!' }],
    bread: ['/assets/clay/kitchen/bread.webp', 'bread', '', { is: 'eat', x: 'brown orange yellow', alt: 'l', riddle: 'Slice me, toast me, or make a sandwich with me!' }],
    broccoli: ['/assets/clay/pizza/top-broccoli.webp', 'broccoli', 'green', { is: 'eat', alt: 't', riddle: 'I am a green vegetable, and I look like a tiny tree!' }],
    butter: ['/assets/clay/kitchen/butter.webp', 'butter', 'yellow', { is: 'eat', alt: 'c', size: .9 }],
    cabbage: ['/assets/clay/kitchen/cabbage.webp', 'cabbage', 'purple', { is: 'eat', alt: 'l' }],
    cake: [W + 'cake.webp', 'cake', '', { is: 'eat', x: 'pink red yellow', r: 'ake', size: 1.15, riddle: 'I have candles on top. Blow them out and make a wish!' }],
    carrot: ['/assets/snow-day/f-carrot.webp', 'carrot', 'orange', { is: 'eat', riddle: 'I am long and orange, and rabbits love me!' }],
    cherries: ['/assets/captains-lookout/cherries.webp', 'cherries', 'red', { many: 1, is: 'eat', x: 'green', alt: 'c', size: .9 }],
    chili: ['/assets/clay/pizza/top-chili.webp', 'hot pepper', 'red', { is: 'eat', x: 'green', alt: 'c p r', riddle: 'I am small and red, and I taste very, very spicy!' }],
    cookie: ['/assets/story-shell/things/cookie.webp', 'cookie', '', { is: 'eat', x: 'brown orange yellow', riddle: 'I am round and sweet, with chocolate chips in me!' }],
    corn: [W + 'corn.webp', 'corn', 'yellow', { is: 'eat', x: 'green', alt: 'k', riddle: 'I am yellow, and I can pop into a snack for movie night!' }],
    cupcake: ['/assets/captains-lookout/cupcake.webp', 'cupcake', 'pink', { is: 'eat', alt: 'm', r: 'ake' }],
    egg: ['/assets/trace-sand/egg.webp', 'egg', '', { is: 'eat', size: .85, riddle: 'A hen lays me. Crack me open to eat me!' }],
    grapes: ['/assets/captains-lookout/grapes.webp', 'grapes', 'purple', { many: 1, is: 'eat', x: 'green brown', riddle: 'We are small, round and purple, and we grow in a bunch!' }],
    icecream: ['/assets/clay/shop/item-icecream.webp', 'ice cream', 'pink', { is: 'eat', x: 'orange red brown', alt: 'c', riddle: 'I am cold and sweet in a cone. Lick me before I melt!' }],
    jam: [W + 'jam.webp', 'jam', 'red', { is: 'eat', alt: 's', riddle: 'I am made of fruit. Spread me on your toast!' }],
    juice: ['/assets/snow-day/juice.webp', 'juice', 'orange', { not: 'eat', alt: 'o d', r: 'oose' }],
    lemon: ['/assets/clay/kitchen/lemon.webp', 'lemon', 'yellow', { is: 'eat', size: .9, riddle: 'I am a yellow fruit, and I taste very sour!' }],
    lemonade: ['/assets/clay/shop/item-lemonade.webp', 'lemonade', 'yellow', { not: 'eat', alt: 'j d', riddle: 'I am a cold drink made with lemons!' }],
    milk: ['/assets/snow-day/milk.webp', 'milk', '', { not: 'eat', alt: 'g', riddle: 'I am a white drink, and I come from a cow!' }],
    mushroom: ['/assets/clay/habitat/mushroom.webp', 'mushrooms', 'brown', { many: 1, not: 'eat', riddle: 'We look like tiny umbrellas growing on the ground!' }],
    onion: ['/assets/clay/pizza/top-onion.webp', 'onion', 'purple', { is: 'eat', x: 'pink' }],
    pancakes: ['/assets/story-shell/things/pancakes.webp', 'pancakes', '', { many: 1, is: 'eat', x: 'brown orange red yellow', riddle: 'We are flat and round. Stack us up for breakfast!' }],
    pear: ['/assets/captains-lookout/pear.webp', 'pear', 'green', { is: 'eat', x: 'brown', r: 'air' }],
    beans: ['/assets/clay/sprout/fruit-beans.webp', 'beans', 'green', { many: 1, is: 'eat', alt: 'p' }],
    popsicle: ['/assets/snow-day/popsicle.webp', 'popsicle', 'orange', { is: 'eat', alt: 'i', riddle: 'I am frozen juice on a stick!' }],
    pumpkin: ['/assets/clay/sprout/fruit-pumpkin.webp', 'pumpkin', 'orange', { is: 'eat', x: 'green', size: 1.2, riddle: 'I am big and orange. Carve a face in me for Halloween!' }],
    strawberry: ['/assets/clay/sprout/fruit-strawberry.webp', 'strawberry', 'red', { is: 'eat', x: 'green', alt: 'b', size: .9, riddle: 'I am a red berry with tiny seeds on the outside!' }],
    tomato: ['/assets/clay/sprout/fruit-tomato.webp', 'tomato', 'red', { is: 'eat', x: 'green', alt: 'a', size: .9 }],
    watermelon: ['/assets/snow-day/melon.webp', 'watermelon', 'red', { is: 'eat', x: 'green', alt: 'm', riddle: 'I am green outside and red inside, with black seeds!' }],
    // the kitchen
    basket: ['/assets/clay/sprout/basket.webp', 'basket', 'brown', { x: 'orange yellow', size: 1.15, riddle: 'I have a handle. Take me on a picnic!' }],
    bowl: ['/assets/captains-lookout/bowl.webp', 'bowl', 'blue', { size: 1.1, riddle: 'Pour your soup or your cereal into me!' }],
    clock: ['/assets/clay/sprout/tool-wait.webp', 'clock', '', { x: 'brown orange', r: 'ock', riddle: 'I have two hands, and I tell you the time!' }],
    cup: [W + 'cup.webp', 'cup', 'yellow', { alt: 'm', r: 'up', riddle: 'I have one handle. Drink from me!' }],
    lamp: [W + 'lamp.webp', 'lamp', 'yellow', { x: 'brown orange', size: 1.2, r: 'amp', riddle: 'I have a shade on top. Turn me on to read in bed!' }],
    mop: [W + 'mop.webp', 'mop', '', { x: 'orange brown', alt: 'b', r: 'op', size: 1.4, riddle: 'Get me wet, and I will clean your floor!' }],
    pan: [W + 'pan.webp', 'frying pan', '', { alt: 'p', r: 'an', size: 1.2 }],
    spoon: ['/assets/snow-day/f-spoon.webp', 'spoon', 'brown', { x: 'orange', r: 'oon', riddle: 'Stir with me, or eat your soup with me!' }],
    teapot: ['/assets/captains-lookout/teapot.webp', 'teapot', 'blue', { alt: 'k p', size: 1.15, riddle: 'I have a spout and a lid. Pour hot tea out of me!' }],
    // clothes
    boots: ['/assets/snow-day/boots.webp', 'boots', 'purple', { many: 1, is: 'wear', x: 'pink', alt: 's', size: 1.1, riddle: 'We come in twos and keep your feet warm in the snow!' }],
    coat: ['/assets/snow-day/coat.webp', 'coat', 'red', { is: 'wear', alt: 'j', r: 'oat', size: 1.2, riddle: 'I have long, puffy sleeves. Put me on when it is cold!' }],
    crown: ['/assets/captains-lookout/crown.webp', 'crown', 'yellow', { is: 'wear', alt: 'h', riddle: 'A king or a queen puts me on!' }],
    earmuffs: ['/assets/captains-lookout/earmuffs.webp', 'earmuffs', 'pink', { many: 1, is: 'wear', alt: 'h', riddle: 'We are fluffy, and we keep your ears warm!' }],
    flipflops: ['/assets/clay/shop/item-flipflops.webp', 'flip-flops', 'orange', { many: 1, is: 'wear', alt: 's', riddle: 'Wear us on your feet at the beach. Flip, flop!' }],
    gloves: ['/assets/clay/sprout/tool-weed.webp', 'gloves', 'yellow', { many: 1, is: 'wear', riddle: 'We each have five fingers, and we keep your hands clean!' }],
    hat: [W + 'hat.webp', 'hat', 'green', { is: 'wear', alt: 'c', r: 'at' }],
    mittens: ['/assets/snow-day/mitts.webp', 'mittens', 'red', { many: 1, is: 'wear', x: 'pink', alt: 'g', riddle: 'We keep your hands warm, but we have no fingers!' }],
    raincoat: ['/assets/snow-day/raincoat.webp', 'raincoat', 'yellow', { is: 'wear', alt: 'c j', r: 'oat', size: 1.2, riddle: 'I am yellow, and I keep you dry in the rain!' }],
    rainboots: ['/assets/snow-day/rainboots.webp', 'rain boots', 'green', { many: 1, is: 'wear', alt: 'b', size: 1.1, riddle: 'Put us on and jump in a puddle!' }],
    scarf: ['/assets/snow-day/scarf.webp', 'scarf', '', { is: 'wear', x: 'red pink', size: 1.1, riddle: 'I am long and soft. Wrap me around your neck!' }],
    shorts: ['/assets/snow-day/shorts.webp', 'shorts', 'blue', { many: 1, is: 'wear', alt: 's p', size: 1.1 }],
    skates: ['/assets/snow-day/skates.webp', 'skates', '', { many: 1, is: 'wear', x: 'brown', alt: 'b', size: 1.15, riddle: 'We have sharp blades, and we glide on the ice!' }],
    snowpants: ['/assets/snow-day/pants.webp', 'snow pants', 'blue', { many: 1, is: 'wear', alt: 'p', size: 1.2 }],
    sock: [W + 'sock.webp', 'sock', '', { is: 'wear', x: 'pink orange yellow green blue', r: 'ock', riddle: 'I go on your foot before your shoe!' }],
    sunglasses: ['/assets/clay/shop/item-sunglasses.webp', 'sunglasses', 'pink', { many: 1, is: 'wear', alt: 'g', riddle: 'Wear us when the sun is too bright for your eyes!' }],
    sunhat: ['/assets/clay/shop/item-hat.webp', 'sun hat', '', { is: 'wear', x: 'blue yellow orange', alt: 'h', r: 'at', size: 1.15 }],
    sweater: ['/assets/captains-lookout/sweater.webp', 'sweater', 'green', { is: 'wear', alt: 's j', size: 1.2 }],
    tophat: ['/assets/snow-day/f-tophat.webp', 'top hat', '', { is: 'wear', x: 'red', alt: 'h', r: 'at', riddle: 'I am tall and black. A magician pulls a rabbit out of me!' }],
    tshirt: ['/assets/snow-day/tee.webp', 'T-shirt', 'orange', { is: 'wear', alt: 's', size: 1.1 }],
    woollyhat: ['/assets/snow-day/hat.webp', 'woolly hat', 'blue', { is: 'wear', alt: 'h t', r: 'at', riddle: 'I am soft and blue, and I keep your head warm!' }],
    ring: [W + 'ring.webp', 'ring', '', { is: 'wear', x: 'red yellow orange', r: 'ing', size: .9, riddle: 'I am small and shiny. Wear me on your finger!' }],
    // animals
    bat: [W + 'bat.webp', 'bat', 'purple', { is: 'animal', r: 'at', size: 1.1, riddle: 'I sleep upside down, and I fly at night!' }],
    bee: ['/assets/clay/sprout/bee.webp', 'bee', '', { is: 'animal', x: 'yellow', r: 'ee', riddle: 'I buzz around the flowers, and I make honey!' }],
    bluejay: ['/assets/clay/canada/symbol-bluejay.webp', 'blue jay', 'blue', { is: 'animal', alt: 'j', riddle: 'I am a blue bird, and I have a pointy crest!' }],
    butterfly: ['/assets/clay/sprout/friend-monarch.webp', 'butterfly', 'orange', { is: 'animal', alt: 'm', size: 1.1, riddle: 'I was a caterpillar once. Now I have wings!' }],
    cardinal: ['/assets/captains-lookout/cardinal.webp', 'cardinal', 'red', { is: 'animal', alt: 'b r', riddle: 'I am a bright red bird!' }],
    cat: [W + 'cat.webp', 'cat', 'orange', { is: 'animal', alt: 'k', r: 'at', size: 1.15, riddle: 'I say meow, and I love to chase mice!' }],
    caterpillar: ['/assets/clay/habitat/caterpillar.webp', 'caterpillar', 'green', { is: 'animal', x: 'orange', riddle: 'I eat lots of leaves. One day I will be a butterfly!' }],
    chickadee: ['/assets/clay/canada/symbol-chickadee.webp', 'chickadee', '', { is: 'animal', alt: 'b c' }],
    dog: [W + 'dog.webp', 'dog', 'brown', { is: 'animal', alt: 'p', r: 'og', size: 1.15, riddle: 'I bark and wag my tail!' }],
    dragonfly: ['/assets/clay/habitat/dragonfly.webp', 'dragonfly', 'blue', { is: 'animal', x: 'green' }],
    duck: [W + 'duck.webp', 'duck', 'yellow', { is: 'animal', x: 'orange', r: 'uck', riddle: 'I say quack, and I love to swim!' }],
    fish: [W + 'fish.webp', 'fish', 'orange', { is: 'animal', alt: 'g', r: 'ish', riddle: 'I have fins, and I breathe under water!' }],
    flamingo: ['/assets/clay/shop/decor-flamingo.webp', 'flamingo', 'pink', { is: 'animal', alt: 'b', size: 1.5, riddle: 'I am a pink bird, and I like to stand on one leg!' }],
    fox: [W + 'fox.webp', 'fox', 'orange', { is: 'animal', r: 'ox', size: 1.3, riddle: 'I am orange, with a big, bushy tail with a white tip!' }],
    frog: [W + 'frog.webp', 'frog', 'green', { is: 'animal', alt: 't', r: 'og', riddle: 'I am green. I hop, and I say ribbit!' }],
    hen: [W + 'hen.webp', 'hen', '', { is: 'animal', x: 'red orange yellow', alt: 'c', r: 'en', size: 1.2, riddle: 'I say cluck, and I lay eggs!' }],
    jellyfish: ['/assets/clay/habitat/jellyfish.webp', 'jellyfish', 'pink', { is: 'animal', size: 1.1, r: 'ish' }],
    ladybug: ['/assets/clay/sprout/friend-ladybug.webp', 'ladybug', 'red', { is: 'animal', alt: 'b', size: .9, riddle: 'I am a little red bug with black spots!' }],
    monkey: ['/assets/story-shell/friends/monkey.webp', 'monkey', 'brown', { is: 'animal', size: 1.3, riddle: 'I swing from tree to tree with my long tail!' }],
    octopus: ['/assets/clay/pizza/who-octopus.webp', 'octopus', 'purple', { is: 'animal', x: 'orange', size: 1.35, riddle: 'I live in the sea, and I have eight arms!' }],
    owl: ['/assets/clay/habitat/snowyowl.webp', 'owl', '', { is: 'animal', x: 'yellow', alt: 's b', size: 1.15, riddle: 'I am a bird that says hoo, hoo!' }],
    parrot: ['/assets/clay/shop/decor-parrot.webp', 'parrot', 'green', { is: 'animal', x: 'red blue yellow orange', alt: 'b', size: 1.2, riddle: 'I am a colourful bird, and I can copy what you say!' }],
    puffin: ['/assets/clay/canada/symbol-puffin.webp', 'puffin', '', { is: 'animal', x: 'orange red', alt: 'b', size: 1.15 }],
    rabbit: ['/assets/clay/habitat/hare.webp', 'rabbit', 'brown', { is: 'animal', x: 'orange', alt: 'b h', size: 1.25, riddle: 'I have long ears, and I hop, hop, hop!' }],
    whiterabbit: ['/assets/snow-day/harewhite.webp', 'rabbit', '', { is: 'animal', alt: 'b h', size: 1.2 }],
    seal: ['/assets/clay/habitat/seal.webp', 'seal', '', { is: 'animal', size: 1.35 }],
    snail: ['/assets/clay/habitat/snail.webp', 'snail', 'brown', { is: 'animal', x: 'orange', riddle: 'I am very slow, and I carry my house on my back!' }],
    squirrel: ['/assets/clay/habitat/squirrel.webp', 'squirrel', 'brown', { is: 'animal', x: 'orange red', size: 1.15, riddle: 'I have a fluffy tail, and I hide nuts for the winter!' }],
    starfish: ['/assets/clay/treasure/starfish.webp', 'starfish', 'orange', { is: 'animal', r: 'ish', riddle: 'I live in the sea, and I have five arms!' }],
    turtle: ['/assets/bandstand-bop/turtle.webp', 'turtle', 'green', { is: 'animal', size: 1.2, riddle: 'I am slow and green, and I hide inside my shell!' }],
    whale: ['/assets/trace-sand/whale.webp', 'whale', 'blue', { is: 'animal', r: 'ail', size: 1.25, riddle: 'I am the biggest animal in the sea!' }],
    worm: ['/assets/clay/sprout/friend-worm.webp', 'worm', 'pink', { is: 'animal', size: .95, riddle: 'I have no legs. I wiggle in the soil!' }],
    // music
    bell: [W + 'bell.webp', 'bell', '', { is: 'music', x: 'yellow orange brown', r: 'ell', riddle: 'Shake me and I go ding, dong!' }],
    drum: ['/assets/story-shell/things/drum.webp', 'drum', 'red', { is: 'music', x: 'yellow', r: 'um', size: 1.15, riddle: 'Hit me with two sticks. Boom, boom, boom!' }],
    guitar: ['/assets/bandstand-bop/guitar.webp', 'guitar', '', { is: 'music', x: 'orange brown yellow', r: 'ar', size: 1.5, riddle: 'I have six strings. Strum me and sing along!' }],
    maracas: ['/assets/bandstand-bop/maracas.webp', 'maracas', '', { many: 1, is: 'music', x: 'yellow orange', alt: 's', riddle: 'Shake us! Shake us, shake us, shake!' }],
    tambourine: ['/assets/bandstand-bop/tambourine.webp', 'tambourine', 'purple', { is: 'music', alt: 'd', riddle: 'I am round, with little jingles. Tap me or shake me!' }],
    triangle: ['/assets/bandstand-bop/triangle.webp', 'triangle', '', { is: 'music', x: 'blue pink', riddle: 'I am a shape with three sides, and I go ting!' }],
    trumpet: ['/assets/bandstand-bop/trumpet.webp', 'trumpet', '', { is: 'music', x: 'yellow orange', alt: 'h', size: 1.2, riddle: 'Blow into me! Toot, toot, toot!' }],
    violin: ['/assets/bandstand-bop/violin.webp', 'violin', '', { is: 'music', x: 'red brown pink orange', alt: 'f', size: 1.2 }],
    xylophone: ['/assets/bandstand-bop/xylophone.webp', 'xylophone', '', { is: 'music', x: 'red orange yellow green blue purple', alt: 'z', size: 1.25, riddle: 'I am a rainbow of bars. Tap me to play a tune!' }],
    // toys and playing outside
    ball: ['/assets/clay/shop/item-ball.webp', 'beach ball', '', { x: 'red blue yellow green orange', alt: 'b', r: 'all', size: 1.1, riddle: 'I am round and full of air. Bounce me on the sand!' }],
    redball: ['/assets/story-shell/things/ball.webp', 'ball', 'red', { r: 'all', riddle: 'I am round. Throw me, catch me or kick me!' }],
    balloon: ['/assets/story-shell/things/balloon.webp', 'hot-air balloon', '', { x: 'red blue yellow green orange', alt: 'b', size: 1.5 }],
    blocks: ['/assets/story-shell/things/blocks.webp', 'blocks', '', { many: 1, x: 'red blue yellow green orange pink', alt: 'l t', size: 1.3, riddle: 'Stack us up high to build a tower!' }],
    book: [W + 'book.webp', 'book', 'red', { r: 'ook', riddle: 'I am full of pages. Open me and read a story!' }],
    bubbles: ['/assets/clay/shop/item-bubbles.webp', 'bubbles', 'blue', { many: 1, riddle: 'Blow us through a ring. We float, and then we pop!' }],
    bucket: ['/assets/clay/shop/item-bucket.webp', 'bucket', 'red', { x: 'yellow orange', alt: 'p', size: 1.1, riddle: 'Fill me with sand, and tip me over to make a castle!' }],
    car: ['/assets/clay/town/vehicles/teachercar.webp', 'car', 'yellow', { r: 'ar', size: 1.2, near: 'van firetruck', riddle: 'I have four wheels, and I drive on the road. Vroom!' }],
    dinosaur: ['/assets/clay/canada/souvenir-dinosaur.webp', 'dinosaur', 'green', { not: 'animal', size: 1.2, riddle: 'I lived long, long ago. Rawr!' }],
    dollhouse: ['/assets/story-shell/things/house.webp', 'dollhouse', 'pink', { x: 'yellow orange', alt: 'h', size: 1.35 }],
    dragon: ['/assets/story-shell/visitors/dragon.webp', 'dragon', 'green', { not: 'animal', x: 'yellow', size: 1.3, riddle: 'I am in fairy tales. I have wings, and I can breathe fire!' }],
    firetruck: ['/assets/clay/town/vehicles/firetruck.webp', 'fire truck', 'red', { alt: 't', r: 'uck', size: 1.35, riddle: 'I am a red truck with a ladder. Nee-naw, nee-naw!' }],
    hockeystick: ['/assets/captains-lookout/hockeystick.webp', 'hockey stick', '', { x: 'brown orange yellow', alt: 's', size: 1.4, riddle: 'Hit the puck with me and score a goal!' }],
    kite: ['/assets/story-shell/things/kite.webp', 'kite', '', { x: 'blue orange', r: 'ite', size: 1.35, riddle: 'I fly in the wind on a long string!' }],
    pinwheel: ['/assets/clay/shop/item-pinwheel.webp', 'pinwheel', '', { x: 'red blue yellow green orange', alt: 'w', size: 1.15, riddle: 'Blow on me, and I spin around and around!' }],
    plane: ['/assets/clay/canada/plane.webp', 'plane', 'red', { x: 'yellow', alt: 'a', size: 1.3, riddle: 'I have wings and a propeller, and people ride in me!' }],
    robot: ['/assets/story-shell/visitors/robot.webp', 'robot', 'blue', { size: 1.25, riddle: 'I am made of metal, and I say beep, boop!' }],
    rocket: ['/assets/clay/space/rocket.webp', 'rocket', '', { x: 'red pink yellow green', alt: 's', size: 1.25, riddle: 'Three, two, one, blast off! I fly to the moon!' }],
    sandcastle: ['/assets/clay/shop/decor-castle.webp', 'sandcastle', '', { x: 'brown orange yellow red', alt: 'c', size: 1.5, riddle: 'Build me at the beach. A big wave can wash me away!' }],
    shovel: ['/assets/snow-day/shovel.webp', 'shovel', 'red', { alt: 's', size: 1.2, riddle: 'Dig a big hole with me!' }],
    skis: ['/assets/snow-day/skis.webp', 'skis', 'purple', { many: 1, size: 1.3, not: 'wear', riddle: 'We are long and thin. Slide down a snowy hill on us!' }],
    surfboard: ['/assets/clay/shop/decor-surfboard.webp', 'surfboard', '', { x: 'blue green yellow', alt: 'b', size: 1.6, riddle: 'Stand on me and ride a wave!' }],
    swimring: ['/assets/clay/shop/item-ring.webp', 'swim ring', 'pink', { alt: 'd r f', r: 'ing', size: 1.15 }],
    teddy: ['/assets/story-shell/things/teddy.webp', 'teddy bear', 'brown', { not: 'animal', x: 'red orange', alt: 'b', r: 'air', size: 1.25, riddle: 'I am a soft bear. Hug me at bedtime!' }],
    toboggan: ['/assets/snow-day/toboggan.webp', 'toboggan', 'brown', { x: 'orange', alt: 's', size: 1.25, riddle: 'Sit on me and zoom down a snowy hill!' }],
    train: ['/assets/captains-lookout/train.webp', 'train', 'purple', { alt: 'c', size: 1.25, r: 'ain', riddle: 'I ride on tracks. Choo, choo!' }],
    treasure: ['/assets/clay/build/chest.webp', 'treasure chest', '', { x: 'brown', alt: 'c b', size: 1.35, riddle: 'I am locked. Pirates keep their gold in me!' }],
    van: [W + 'van.webp', 'van', 'orange', { alt: 't c', r: 'an', size: 1.25 }],
    wagon: ['/assets/story-shell/things/wagon.webp', 'wagon', 'red', { alt: 'c', size: 1.35, riddle: 'I have four wheels and a handle. Pull me along!' }],
    yoyo: ['/assets/trace-sand/yoyo.webp', 'yo-yo', 'red', { x: 'yellow', riddle: 'I go up and down, up and down, on a string!' }],
    // things
    anchor: ['/assets/captains-lookout/anchor.webp', 'anchor', '', { size: 1.3, riddle: 'I am very heavy. I stop a ship from floating away!' }],
    barrel: ['/assets/captains-lookout/barrel.webp', 'barrel', 'brown', { x: 'orange', size: 1.35 }],
    birdhouse: ['/assets/captains-lookout/birdhouse.webp', 'birdhouse', 'blue', { alt: 'h', size: 1.2, near: 'nest', riddle: 'I am a tiny home for a bird!' }],
    blanket: ['/assets/story-shell/things/blanket.webp', 'blanket', 'blue', { x: 'yellow', size: 1.2, riddle: 'I am soft, and I keep you warm in bed!' }],
    bluebucket: ['/assets/clay/canada/souvenir-bucket.webp', 'bucket', 'blue', { x: 'red pink', alt: 'p', size: 1.1 }],
    boat: ['/assets/clay/build/boat.webp', 'boat', 'blue', { alt: 's t', r: 'oat', size: 1.4, riddle: 'I float on the water, and people ride in me!' }],
    bottle: ['/assets/captains-lookout/bottle.webp', 'bottle', 'green', { x: 'brown', alt: 'm', size: 1.1, riddle: 'I have a secret message inside me!' }],
    box: [W + 'box.webp', 'box', 'brown', { x: 'orange', r: 'ox', size: 1.25, riddle: 'I am made of cardboard. Put your things in me!' }],
    feather: ['/assets/story-shell/things/feather.webp', 'feather', '', { riddle: 'I am very light, and I fell off a bird!' }],
    flashlight: ['/assets/story-shell/things/flashlight.webp', 'flashlight', 'blue', { alt: 'l t', r: 'ite', near: 'lantern lamp', riddle: 'Hold me in your hand to see in the dark!' }],
    flowerpot: ['/assets/clay/shop/decor-flowers.webp', 'flowers', 'orange', { many: 1, x: 'green', alt: 'p', size: 1.3, riddle: 'We smell lovely, and we live in a pot!' }],
    gem: ['/assets/clay/treasure/gem.webp', 'gem', 'blue', { alt: 'd j g', size: .85 }],
    key: ['/assets/captains-lookout/key.webp', 'key', 'yellow', { x: 'orange brown', r: 'ee', size: .95, riddle: 'I am small. Turn me to open a lock!' }],
    lantern: ['/assets/story-shell/things/lantern.webp', 'lantern', '', { x: 'yellow brown orange', size: 1.15, riddle: 'I have a handle on top, and a warm light behind glass!' }],
    leaf: [W + 'leaf.webp', 'leaf', 'green', { riddle: 'I grow on a tree, and I fall down in autumn!' }],
    log: [W + 'log.webp', 'log', 'brown', { x: 'orange', alt: 'w', r: 'og', size: 1.25, riddle: 'I am a piece of a tree trunk!' }],
    map: [W + 'map.webp', 'map', '', { x: 'red brown orange yellow', r: 'ap', size: 1.1, riddle: 'Follow the line on me to find the treasure!' }],
    musicbox: ['/assets/story-shell/things/musicbox.webp', 'music box', 'pink', { not: 'music', x: 'yellow', alt: 'b', r: 'ox' }],
    nest: [W + 'nest.webp', 'nest', '', { x: 'blue brown', alt: 'e', r: 'est', riddle: 'A bird made me for her eggs!' }],
    pillow: ['/assets/story-shell/things/pillow.webp', 'pillow', '', { x: 'yellow', alt: 'm', size: 1.15, riddle: 'I am soft. Rest your head on me when you sleep!' }],
    pinecone: ['/assets/snow-day/cone.webp', 'pine cone', 'brown', { alt: 'c', size: .95, riddle: 'I am brown and bumpy, and I fall from a pine tree!' }],
    rope: ['/assets/story-shell/things/rope.webp', 'rope', 'brown', { x: 'orange', size: 1.1, r: 'ope', riddle: 'I am long and strong. Tie a knot in me!' }],
    shell: ['/assets/clay/shop/item-seashell.webp', 'seashell', 'pink', { alt: 'c', r: 'ell', riddle: 'Find me on the sand. Hold me to your ear and listen!' }],
    snowman: ['/assets/snow-day/snowman.webp', 'snowman', '', { x: 'red orange brown', size: 1.5, r: 'an', riddle: 'I have a carrot nose, and I melt in the sun!' }],
    sunflower: ['/assets/clay/sprout/sunflower-4.webp', 'sunflower', 'yellow', { x: 'green brown orange', alt: 'f', size: 1.5, riddle: 'I am a tall yellow flower, and I am full of seeds!' }],
    telescope: ['/assets/story-shell/things/telescope.webp', 'telescope', '', { x: 'yellow brown orange', alt: 's', size: 1.35, riddle: 'Look through me to see the stars up close!' }],
    umbrella: ['/assets/clay/sprout/umbrella.webp', 'umbrella', '', { x: 'red pink brown', size: 1.5, riddle: 'Open me up, and sit in my shade!' }],
    wateringcan: ['/assets/clay/sprout/tool-water.webp', 'watering can', 'blue', { alt: 'c', size: 1.2, riddle: 'Fill me up and give your plants a drink!' }],
    wheel: ['/assets/clay/shop/decor-wheel.webp', 'ship’s wheel', 'brown', { x: 'yellow orange', alt: 'w s', size: 1.4, riddle: 'The captain turns me to steer the ship!' }],
    cocoa: ['/assets/snow-day/cocoa.webp', 'hot chocolate', '', { not: 'eat', x: 'red brown', alt: 'c d m', riddle: 'I am a warm, sweet, chocolatey drink!' }]
  };

  const things = {};
  Object.entries(THINGS).forEach(([id, [src, word, colour, o]]) => {
    const list = s => (s || '').split(' ').filter(Boolean);
    things[id] = { id, src: src + '?v=1', word, colour, many: !!o.many, x: list(o.x), is: list(o.is), not: list(o.not), alt: list(o.alt), r: o.r || '', size: o.size || 1, riddle: o.riddle || '', near: list(o.near), letter: word[0].toLowerCase() };
  });

  /* A scene is 100 wide and 75 tall. Each line of spots is one place where one thing may lie, and which things belong there:
       x, y      the middle of its foot, or of its top when it hangs
       size      how big a thing of size 1 looks there
       how       g it stands, h it hangs, s it is in the air, w it is in water
     colours: what may be asked here. Colours of the scene itself are left out, so a child never taps a green tree in vain.
     noLetters, noRhymes: left out because something in the drawing fits them, such as the table for T. */
  const SCENES = {
    beach: { name: 'The Beach', bg: '/assets/captains-lookout/scene-beach.webp?v=1', colours: ['pink', 'orange', 'red'], groups: ['animal', 'eat', 'wear'], noLetters: 'u c h t r s w p b g', noRhymes: 'ee ock ox ing ite',
      spots: `46 16.7 11 s kite balloon plane
        62 14.2 10 s kite plane
        46 26 8 w boat whale
        53 27.5 7 w duck seal boat
        75 17 6.5 g parrot puffin
        61 25.5 6 g puffin seal
        72 34 6 g icecream lemonade popsicle cherries
        78.5 34.6 6 g lemonade icecream cherries parrot sunglasses
        32 41.7 7 g lemonade popsicle watermelon banana icecream cherries
        23 48.6 7.5 g sunhat tshirt shorts sunglasses
        39 53.5 7.5 g sunglasses banana watermelon flipflops sunhat
        48.5 53 7.5 g cherries popsicle ball sunhat shorts
        24 60 8.5 g flipflops guitar tshirt watermelon
        38 62.5 8.5 g ball guitar sunglasses banana dog
        65 40.5 8.5 g surfboard
        46 39.5 7 g flamingo ball swimring pinwheel
        55 43 7.5 g sandcastle pinwheel bucket dog
        65 51 8.5 g sandcastle swimring turtle ball
        77 50.5 8 g bucket shovel pinwheel sandcastle
        62 60.5 8 g shell starfish turtle bucket shovel
        85.7 56 7 g puffin turtle shell seal
        74 67.3 6.5 g starfish shell
        86 67 8 w fish duck jellyfish
        50.5 68.5 8.5 g shell starfish flipflops
        12 70 9.5 g swimring turtle flamingo dog shovel` },
    playroom: { name: 'The Playroom', bg: '/assets/captains-lookout/scene-playroom.webp?v=1', colours: ['red', 'purple', 'blue', 'green', 'pink'], groups: ['music', 'wear'], noLetters: 's t b c l p w r h', noRhymes: 'ox est all amp ock ite',
      spots: `16.8 11 6 h hat tophat scarf
        28.8 11 6 h hat sweater tophat scarf
        9.5 18.2 7.5 g robot rocket dinosaur dollhouse clock
        46 18.2 7.5 g teddy dollhouse rocket musicbox clock dragon
        11.5 24.3 5.2 g bell musicbox yoyo tambourine
        18 24.3 5.2 g car robot maracas
        27 24.3 5.2 g train book triangle yoyo
        35 24.3 5.2 g dinosaur flashlight bell
        47.5 24.3 5.2 g trumpet xylophone van
        31 36.5 5.4 g firetruck blocks drum car
        71 44.3 8 g cat teddy violin blanket
        56 52 8 g blocks train cupcake book musicbox
        65.5 52 8 g xylophone cupcake car drum crown
        75 52 8 g trumpet tambourine blocks robot firetruck
        43.2 54 7.5 g drum teddy crown bell book
        18.5 55 7.5 g teddy redball dragon dinosaur robot
        31 54.5 10 g guitar violin
        43 63.5 9.5 g cat dog blanket teddy
        14 67.5 9 g redball sock wagon train boots
        28 63 8 g sock yoyo van car boots
        64 66 9 g firetruck dragon blocks train dog
        78 65.5 9 g xylophone maracas sock wagon redball
        87.5 59.5 8.5 g cat flashlight blanket dog lantern` },
    kitchen: { name: 'The Kitchen', bg: '/assets/captains-lookout/scene-kitchen.webp?v=1', colours: ['red', 'green', 'purple', 'yellow'], groups: [], noLetters: 't s w f r c p d h k j', noRhymes: 'air all ock up',
      spots: `60.5 17 6.5 g jam teapot bowl clock cake
        60 25 6 g jam cookie egg bowl
        95 24 8 h clock
        10.5 38.9 7.2 g bread cookie jam cake
        18.5 38.9 7.2 g milk juice bread pancakes teapot
        46.5 39 7.2 g tomato broccoli cabbage onion lemon
        52 39 6.5 g cup carrot chili beans egg
        71 37.9 7 g pan teapot
        76.5 38 7 g pan
        90.5 39 6.5 g butter mushroom onion lemon tomato corn
        66.5 50 7.8 g cup milk juice egg cookie
        73.5 50 7.8 g pancakes cake bowl cupcake butter
        81.5 50.5 7.8 g teapot grapes strawberry apple cherries watermelon
        89 50.5 7.8 g banana pear apple bread cabbage
        96 50 6.5 g cupcake cup lemon popsicle cherries
        33 61.5 10 g cat
        9.5 61 10 g mop
        51 66 9 g basket box pumpkin
        15 68.5 9 g box basket pumpkin` },
    garden: { name: 'The Garden', bg: '/assets/captains-lookout/scene-garden.webp?v=1', colours: ['red', 'orange'], groups: ['animal', 'wear'], noLetters: 's t f w b p g l r', noRhymes: 'ee ing og',
      spots: `42 16 11 s kite
        52 20 6 s butterfly bee dragonfly
        15.2 20.2 7 g bluejay cardinal
        47.5 28.2 6.5 g cardinal bluejay squirrel
        58.5 28.5 6.5 g bluejay squirrel cardinal
        70 21 5 s apple
        87 18.5 5 s apple
        88.3 27 7 g nest squirrel
        88 39 7.5 g birdhouse
        16 29.5 7.5 h raincoat
        22.7 41.8 8 g shovel
        36 34.5 6.5 g wateringcan flowerpot gloves basket
        27.8 36.3 6 g pumpkin
        37 39.7 5 g rainboots gloves basket
        75.5 36.3 5.5 g hat
        48.5 38 6 s bee ladybug butterfly
        58 42.5 6 g carrot strawberry tomato
        67.5 42.5 6.5 g tomato pumpkin corn strawberry
        77 42.5 6 g corn carrot rabbit
        9 48.3 7 g cardinal bluejay
        23.3 61.8 6 w frog
        18 63.5 7.5 w duck
        38 53 7 g snail frog ladybug
        43 61.5 8 g feather snail worm caterpillar
        78 57 7.8 g basket hat gloves pear
        86.5 58.5 7.8 g raincoat feather apple
        29 48.5 8 g wagon rabbit hen
        57 52 8.5 g hen fox rabbit
        67 64 8.5 g wagon rainboots wateringcan
        58 69.5 9.5 g log mushroom hen fox
        79 71 9 g mushroom ladybug caterpillar shovel
        94 44.5 8 g sunflower` },
    ship: { name: 'The Captain’s Ship', bg: '/assets/captains-lookout/scene-ship.webp?v=1', colours: ['yellow', 'green', 'red', 'purple'], groups: ['animal', 'music', 'eat'], noLetters: 's d t h w r c b l', noRhymes: 'ee ope ail ook all ox',
      spots: `89 19 10 s plane
        11 19 9 s bat
        38 18.2 7 g parrot monkey
        69 18.3 7 g parrot cat
        21 32.5 5.5 g cat bottle feather
        20.5 38.8 7 g lantern map telescope bell
        10.5 44 7.5 g bottle shell grapes flashlight crown
        32.4 30.5 6 h key lantern hat bell
        36.5 42 7.5 g monkey cat
        69.5 33.8 5.5 g gem shell bell crown
        77.5 33.8 5.5 g ring bottle key lemon
        69 43 7.5 g map apple banana lantern
        77.5 44.8 7.5 g map telescope grapes crown
        85.8 45.5 7 g banana apple lemon carrot flashlight
        67.3 50.5 7 g hat drum tambourine apple
        59 47 9.5 g guitar mop
        48 53.8 8.5 g octopus starfish
        9 66 10.5 g barrel treasure
        91 65 10.5 g treasure barrel anchor
        25.5 62 9 g boots bluebucket trumpet
        39 65 9 g drum trumpet octopus feather
        55 66.5 9 g bluebucket starfish tambourine shell
        71 66 9 g boots mop anchor guitar
        30 71.5 9.5 g telescope tambourine anchor` },
    snow: { name: 'The Snowy Yard', bg: '/assets/captains-lookout/scene-snow.webp?v=1', colours: ['red', 'blue', 'yellow'], groups: ['wear', 'animal'], noLetters: 'h t s f b p w l r', noRhymes: 'ee og ox amp an all ite',
      spots: `55 17.2 6.8 g cardinal owl chickadee bluejay
        70.5 18.6 6.8 g bluejay chickadee squirrel cardinal
        90.5 19.7 6.8 g chickadee cardinal squirrel owl
        37.5 20.5 7 h coat scarf sweater
        31.5 30 5.5 g cat blanket
        37 33.8 6 g boots
        8 30.8 6.8 g squirrel cat flashlight
        16 32 6.8 g basket lantern gloves
        25 36.5 9 g skis hockeystick shovel
        68 28.2 6.8 g cocoa lantern flashlight carrot
        77.5 30.8 7 g mittens scarf earmuffs woollyhat blanket
        86.5 32.3 7 g skates sweater snowpants basket gloves
        64 43 8 g duck skates
        77 45 8.5 g hockeystick skates duck
        9 45.5 9 g fox whiterabbit
        24 46.5 9 g toboggan snowman fox
        41 46 8 g whiterabbit redball pinecone
        16 55.2 6.8 g cocoa mittens earmuffs
        37 55.5 6.8 g woollyhat cocoa gloves
        10 69.5 10 g toboggan skis
        45 63 8.5 g pinecone redball carrot
        40 72 10 g snowman fox whiterabbit
        63.5 60.5 7.5 g owl redball woollyhat
        58 70.5 9 g shovel hockeystick
        92 71 10 g snowman toboggan boots` }
  };
  Object.entries(SCENES).forEach(([id, s]) => {
    s.id = id; s.noLetters = s.noLetters.split(' '); s.noRhymes = s.noRhymes.split(' ');
    s.spots = s.spots.split('\n').map(line => { const [x, y, size, how, ...who] = line.trim().split(' '); return { x: +x, y: +y, size: +size, how, who }; });
    s.things = [...new Set(s.spots.flatMap(p => p.who))];
  });

  /* A word that rhymes with the thing, and isn't in any scene itself */
  const RHYMES = { at: 'mat', ake: 'snake', oat: 'float', og: 'fog', ock: 'lock', ing: 'king', ell: 'well', uck: 'luck', ish: 'wish', ox: 'socks', ar: 'far', um: 'thumb', all: 'tall', ook: 'cook', ite: 'night', ee: 'three',
    en: 'ten', an: 'fan', op: 'stop', oon: 'moon', up: 'pup', amp: 'stamp', est: 'best', ap: 'clap', ope: 'soap', air: 'hair', ain: 'rain', ail: 'tail', oose: 'moose' };
  /* The letter with a word that has its usual sound */
  const LETTERS = { b: 'baby', c: 'cow', d: 'door', f: 'foot', g: 'goose', h: 'hand', j: 'jet', k: 'king', l: 'lion', m: 'mouse', n: 'nose', p: 'park', r: 'river', s: 'sun', t: 'tiger', w: 'window' };
  return { THINGS: things, SCENES, RHYMES, LETTERS };
})();
if (typeof module !== 'undefined') module.exports = LookThings;
