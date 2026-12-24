/* Sprout Garden: every plant, what happens while it grows, and every sentence the game can say.
   No page code in here, so docs/sprout-source/check.js can run it in Node.
   A changed sentence needs a new recording, see docs/crab-voice.md. */
const SproutPlants = (() => {
'use strict';

/* What a plant can need on a day. tool: what helps. clue: what a child can see. why: said after the right choice. */
const NEEDS = {
  dry:    { tool: 'water',   clue: 'The leaves are droopy and the soil looks dry.', why: 'Roots drink the water from the soil.' },
  rain:   { tool: 'wait',    clue: 'It is raining, and the soil is already wet.', why: 'Roots need air, too. Too much water can drown them.' },
  happy:  { tool: 'wait',    clue: 'The soil is damp and the leaves look healthy.', why: 'Some days a plant just needs time to grow.' },
  shade:  { tool: 'light',   clue: 'A beach umbrella is blocking the sun.', why: 'Leaves need light to make food for the plant.' },
  weeds:  { tool: 'weed',    clue: 'Weeds are crowding your plant.', why: 'Now your plant has space to grow.' },
  hungry: { tool: 'compost', clue: 'The leaves are turning pale and yellow.', why: 'Compost puts nutrients back into the soil.' },
  cold:   { tool: 'blanket', clue: 'Brr! A frosty night is coming.', why: 'The blanket keeps your plant warm.' },
  bugs:   { tool: 'ladybug', clue: 'Tiny green bugs are drinking from the stem.', why: 'Ladybugs eat those tiny green aphids.' },
  wind:   { tool: 'stake',   clue: 'The wind is bending the stem.', why: 'The stake helps the stem stand tall.' },
  guest:  { tool: 'wait',    clue: 'A monarch caterpillar is munching on a leaf.', why: 'Let it eat! It will turn into a butterfly.' }
};
const TOOLS = {
  water:   'Water', light: 'Let in the light', weed: 'Pull the weeds', wait: 'Just wait',
  compost: 'Add compost', blanket: 'Cozy blanket', ladybug: 'Call a ladybug', stake: 'Tie to a stake'
};
const TOOLBOX = {
  grade_1: ['water', 'light', 'weed', 'wait'],
  grade_2: ['water', 'light', 'weed', 'wait', 'compost', 'blanket'],
  grade_3: ['water', 'light', 'weed', 'wait', 'compost', 'blanket', 'ladybug', 'stake']
};

/* Parts of a plant: ask for the job, answer with the part */
const PARTS = {
  root:   { name: 'roots', ask: 'Which part drinks water from the soil?', is: 'Those are the roots.' },
  stem:   { name: 'stem', ask: 'Which part holds the plant up?', is: 'That is the stem.' },
  leaf:   { name: 'leaf', ask: 'Which part makes food from sunlight?', is: 'That is a leaf.' },
  flower: { name: 'flower', ask: 'Which part do the bees visit?', is: 'That is the flower.' },
  fruit:  { name: 'fruit', ask: 'Which part holds the new seeds?', is: 'That is the fruit.' },
  pod:    { name: 'pod', ask: 'Which part holds the new seeds?', is: 'That is the pod.' },
  carrot: { name: 'root', ask: 'Which part of the carrot plant do we eat most?', is: 'That is the root.' },
  trunk:  { name: 'trunk', ask: 'Which part holds the tree up?', is: 'That is the trunk.' },
  needle: { name: 'needles', ask: 'Which part makes food from sunlight?', is: 'Those are the needles. They are thin leaves.' },
  cone:   { name: 'cone', ask: 'Which part holds the new seeds?', is: 'That is the cone.' },
  petal:  { name: 'petal', ask: 'Which bright part tells bees to come over?', is: 'That is a petal.' },
  stamen: { name: 'stamen', ask: 'Which part makes the yellow pollen?', is: 'That is a stamen.' },
  pistil: { name: 'pistil', ask: 'Which part in the middle catches pollen to make seeds?', is: 'That is the pistil.' }
};

const TEXT = {
  need: 'What does your plant need today?',
  look: 'Look closely for clues.',
  pour: 'Hold the button to pour. Stop in the green part!', more: 'Your plant is still thirsty. Pour a little more.', flood: 'Whoa, too much! Let some water drain away.',
  pull: 'Tap every weed to pull it out.',
  sow: 'Move the seed to the right depth.', deeper: 'Your seed needs to go deeper.', higher: 'That is too deep. The sprout could not reach the light.',
  tucked: 'Tuck it in and give it some water.', sprout: 'First a root grows down. Then a shoot grows up!',
  bee: 'Be the bee! Carry pollen from flower to flower.', beeDone: 'The flowers have pollen. Now they can make seeds!',
  gust: 'Be the wind! Blow the pollen to every cone.', gustDone: 'The cones have pollen. Now they can make seeds!',
  unripe: 'That one is not ripe yet. Let it grow.', picked: 'Yum! What a harvest!',
  tug: 'Hold on to the leaves and pull up the carrots!', tugged: 'Pop! Crunchy carrots!',
  order: 'Put the life cycle in order. Start with the seed.', orderHint: 'Not yet. Think about what comes just before.', orderDone: 'New seeds can grow into new plants. It goes around and around!',
  carrotDone: 'Next year this carrot can make flowers and new seeds.',
  ruler: 'How tall is your plant? Read the ruler.', rulerHint: 'Look at the top leaf. Which number is beside it?'
};
const DEPTH = { 0: 'This seed needs light to wake up. Leave it on top of the soil.', 1: 'Plant this seed 1 centimetre deep.', 3: 'Plant this seed 3 centimetres deep.' };
const tall = n => n + ' centimetres tall!';

/* Picture answers: q, options [picture, label], option 0 is always right and the game shuffles them */
const pick = (q, options, yes, hint, more) => Object.assign({ type: 'pick', q, options, yes, hint }, more);
const care = (day, need) => ({ type: 'care', day, need });

/* look: how the plant looks at the start of each job and at the end. 0 is a seed in the soil, 1 to 4 are its pictures,
   and 1.5 is picture 1, half as big again on the way to picture 2. */
const PLANTS = {
  bean: {
    grade: 'grade_1', name: 'Bean', title: 'Bean plant', shape: 'bush', friend: 'worm',
    look: [0, 1, 1.4, 2, 3, 3, 4, 4],
    jobs: [{ type: 'sow', depth: 3 }, care('Day 10', 'dry'), care('Day 16', 'rain'), care('Day 24', 'shade'), { type: 'parts', ask: ['root', 'stem', 'leaf'] }, care('Day 40', 'dry'), { type: 'order', steps: ['seed', 1, 3, 4] }],
    fact: 'A bean seed has a packed lunch inside. The baby plant eats it until it can make its own food.'
  },
  sunflower: {
    grade: 'grade_1', name: 'Sunflower', title: 'Sunflower', shape: 'tall', friend: 'goldfinch',
    look: [0, 1, 1.5, 2, 3, 4, 4, 4],
    jobs: [{ type: 'sow', depth: 3 }, care('Day 12', 'shade'), care('Day 20', 'weeds'), care('Day 35', 'happy'), care('Day 50', 'dry'), { type: 'bee', art: 'sunflower' }, { type: 'order', steps: ['seed', 1, 2, 3, 4] }],
    fact: 'A sunflower is really made of hundreds of tiny flowers. Each tiny flower can grow one seed.'
  },
  pumpkin: {
    grade: 'grade_1', name: 'Pumpkin', title: 'Pumpkin plant', shape: 'bush', friend: 'toad',
    look: [0, 1, 2, 3, 3, 4, 4],
    jobs: [{ type: 'sow', depth: 3 }, care('Day 12', 'weeds'), care('Day 25', 'dry'), { type: 'bee', art: 'pumpkin' }, care('Day 60', 'rain'), { type: 'harvest', ripe: 'pumpkin', raw: 'pumpkin-green', say: 'Pick the orange pumpkins. Leave the green ones to grow.' }],
    fact: 'A pumpkin is a fruit! In science, a fruit is the part of a plant that holds the seeds.'
  },
  carrot: {
    grade: 'grade_2', name: 'Carrot', title: 'Carrot plant', shape: 'bush', friend: 'rabbit',
    look: [0, 1, 1.5, 2, 3, 4, 4, 4, 4],
    jobs: [{ type: 'sow', depth: 1 }, care('Day 20', 'weeds'), care('Day 30', 'hungry'), care('Day 40', 'rain'), care('Day 60', 'dry'), { type: 'parts', ask: ['leaf', 'carrot'] }, { type: 'pull' }, { type: 'order', steps: ['seed', 1, 2, 4], done: 'carrotDone' }],
    fact: 'A carrot is a root. The plant stores food in it to use the next year.'
  },
  tomato: {
    grade: 'grade_2', name: 'Tomato', title: 'Tomato plant', shape: 'tall', friend: 'bumblebee',
    look: [0, 0, 1, 1.5, 2, 3, 3, 4, 4],
    jobs: [
      pick('Tomatoes love light and warmth. Where should we plant them?', [['spot-sun', 'In the sun'], ['spot-tree', 'Under a tree'], ['spot-shed', 'In the shed']], 'Yes, a sunny spot!', 'It is too dark there. Tomatoes need lots of sun.'),
      { type: 'sow', depth: 1 }, care('Day 15', 'cold'), { type: 'ruler', cm: 14 }, care('Day 30', 'hungry'), { type: 'bee', art: 'tomato' }, care('Day 55', 'dry'), { type: 'harvest', ripe: 'tomato', raw: 'tomato-green', say: 'Pick the red tomatoes. Leave the green ones to grow.' }],
    fact: 'A bumblebee holds on to a tomato flower and buzzes. The buzz shakes the pollen loose!'
  },
  strawberry: {
    grade: 'grade_2', name: 'Strawberry', title: 'Strawberry plant', shape: 'bush', friend: 'robin',
    look: [0, 1, 2, 3, 3, 4, 4, 4],
    jobs: [{ type: 'sow', depth: 0 }, care('Day 25', 'dry'), care('Day 40', 'cold'), { type: 'bee', art: 'strawberry' }, care('Year 2', 'happy'), { type: 'harvest', ripe: 'strawberry', raw: 'strawberry-green', say: 'Pick the red strawberries. Leave the pale ones to grow.' },
      pick('How can wild strawberry seeds travel to a new place?', [['way-animal', 'Animals eat the berries'], ['way-wind', 'The wind blows them'], ['way-water', 'They float on water']], 'Yes! Animals eat the berries and drop the seeds far away.', 'Think about who loves sweet, juicy berries.')],
    fact: 'Those dots on a strawberry are not just seeds. Each one is a tiny fruit with a seed inside.'
  },
  milkweed: {
    grade: 'grade_3', name: 'Milkweed', title: 'Milkweed', shape: 'tall', friend: 'monarch',
    look: [0, 1, 2, 2.5, 3, 3, 4, 4],
    jobs: [
      pick('Milkweed seeds need a long, cold winter before they wake up. When should we plant them?', [['autumn', 'Fall'], ['spring', 'Spring'], ['summer', 'Summer']], 'Yes! Then they sleep in the cold and sprout in spring.', 'The cold winter has to come after planting.', { sows: true }),
      care('Spring', 'weeds'), care('Summer', 'guest'), { type: 'parts', lab: true, ask: ['petal', 'stamen', 'pistil'] }, care('Year 2', 'dry'), { type: 'bee', art: 'milkweed' },
      pick('Each milkweed seed has fluffy white hairs. How does it travel?', [['way-wind', 'The wind blows it'], ['way-animal', 'Animals eat it'], ['way-water', 'It floats on water']], 'Yes! The fluff works like a tiny parachute.', 'Think how light and fluffy the hairs are.')],
    fact: 'Milkweed is the only food that monarch caterpillars eat. More milkweed can mean more monarchs!'
  },
  pine: {
    grade: 'grade_3', name: 'White pine', title: 'White pine tree', shape: 'tall', friend: 'squirrel',
    look: [0, 1, 1.4, 2, 3, 4, 4, 4, 4],
    jobs: [
      pick('This tree will grow taller than a house. Where should we plant it?', [['spot-sun', 'An open, sunny spot'], ['spot-tree', 'Under a big tree'], ['spot-shed', 'In the shed']], 'Yes! Now it has light and lots of space.', 'It needs more light and space than that.', { sows: true }),
      care('Year 1', 'dry'), { type: 'ruler', cm: 8 }, care('Year 3', 'weeds'), care('Year 5', 'wind'),
      pick('Pines have cones, not flowers. How does pine pollen travel?', [['way-wind', 'The wind blows it'], ['way-bee', 'Bees carry it'], ['way-animal', 'Birds eat it']], 'Yes! In spring, clouds of pollen blow from tree to tree.', 'Cones have no bright petals to call the bees.', { day: 'Year 15' }),
      { type: 'bee', art: 'pine', wind: true }, { type: 'parts', ask: ['trunk', 'needle', 'cone'] }],
    fact: 'The eastern white pine is Ontario’s official tree. Its needles grow in little bunches of five.'
  },
  sisters: {
    grade: 'grade_3', name: 'Three Sisters', title: 'Three Sisters garden', shape: 'bush', friend: 'ladybug',
    look: [0, 1, 1.4, 2, 2.4, 3, 3.4, 4, 4],
    jobs: [
      pick('Corn, beans and squash grow best together. Which one do we plant first, to make a tall pole?', [['corn', 'Corn'], ['beans', 'Beans'], ['squash', 'Squash']], 'Yes! Corn grows straight and tall.', 'Which plant has a strong, tall stem?', { sows: true }),
      care('Day 14', 'dry'),
      pick('Who can climb up the corn and feed the soil?', [['beans', 'Beans'], ['squash', 'Squash'], ['corn', 'More corn']], 'Yes! Beans climb up and add nutrients to the soil.', 'Look for a plant that likes to climb.', { grows: true }),
      care('Day 30', 'bugs'),
      pick('Who can shade the soil with big leaves?', [['squash', 'Squash'], ['corn', 'More corn'], ['beans', 'More beans']], 'Yes! Squash keeps the soil damp and stops weeds.', 'Look for the biggest leaves.', { grows: true }),
      care('Day 50', 'wind'), care('Day 70', 'happy'), { type: 'harvest', ripe: ['corn', 'beans', 'squash'], say: 'The Three Sisters are ready! Pick the corn, beans and squash.' }],
    fact: 'First Nations farmers, such as the Haudenosaunee, have grown the Three Sisters together for hundreds of years.'
  }
};

/* A new friend moves into the garden when a plant is fully grown. Finley says what it does there. */
const FRIENDS = {
  worm:      ['Earthworm', 'Worms dig little tunnels. The tunnels let air and water into the soil.'],
  goldfinch: ['Goldfinch', 'Goldfinches love seeds. They even feed seeds to their chicks!'],
  toad:      ['Toad', 'A toad is a gardener’s friend. At night it eats insects and slugs.'],
  rabbit:    ['Rabbit', 'Rabbits eat plants. Many gardeners build a fence to share the space.'],
  bumblebee: ['Bumblebee', 'Bumblebees are fuzzy. The pollen sticks to their hairs and rides along.'],
  robin:     ['Robin', 'Robins eat berries and worms. They can drop berry seeds in new places.'],
  monarch:   ['Monarch', 'Monarch butterflies lay their eggs on milkweed, so the caterpillars have food.'],
  squirrel:  ['Red squirrel', 'Red squirrels pick pine cones and store them to eat in winter.'],
  ladybug:   ['Ladybug', 'One hungry ladybug can eat dozens of aphids in a day.']
};
const list = g => Object.keys(PLANTS).filter(k => PLANTS[k].grade === g);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* three rulers' answers: the right one and two close ones */
const rulerOptions = cm => [cm, cm - 3, cm + 2];
return { NEEDS, TOOLS, TOOLBOX, PARTS, TEXT, DEPTH, PLANTS, FRIENDS, tall, list, shuffle, rulerOptions };
})();
if (typeof module !== 'undefined') module.exports = SproutPlants;
