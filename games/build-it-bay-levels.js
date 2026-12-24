/* Build-It Bay: every level and every word. After a change run: node docs/build-it-bay-source/check.js
   New or changed words need a new recording, see docs/build-it-bay.md.

   Bridges: gap squares wide; pegs up/down rows; anchors never move; sol is one way to solve it (shown as the
   last hint); par is the number of pieces for three stars. Machines: see games/build-it-bay-engine.js. */
(function (root) {
'use strict';
const AREAS = [
  { id: 'bridge', name: 'Bridge Bay', idea: 'Build strong bridges', grade: 'Grade 3', intro: 'Tap two dots to build a piece. Make a bridge that won’t break!', levels: [
    { name: 'Plank path', gap: 2, down: 1, no: [[1, 1]], anchors: [[1, 0]], walk: 4, kinds: ['road'], par: 2, sol: '',
      say: 'Tap two dots to lay a road. Can you get across?', hint: 'Lay a road from each side to the post in the middle.',
      fact: 'Posts hold a bridge up from below. Builders call them piers.' },
    { name: 'The wobbly middle', gap: 2, down: 1, anchors: [[0, 1], [2, 1]], load: 10, thing: 'crate', kinds: ['road', 'beam'], par: 3, sol: 'b 1,0 0,1',
      say: 'There’s no post here! Lay the road, then hold up the middle with a beam.', hint: 'Join the middle of the road to a dot on the cliff.',
      fact: 'That slanted beam is called a strut. The road squeezes it, and it pushes back.' },
    { name: 'A longer gap', gap: 3, down: 1, anchors: [[0, 1], [3, 1]], load: 10, thing: 'pumpkin', kinds: ['road', 'beam'], par: 5, sol: 'b 1,0 0,1/b 2,0 3,1',
      say: 'This gap is longer. The road needs help in two places!', hint: 'Use one beam from each cliff.',
      fact: 'Triangles are strong! You can push a square out of shape, but a triangle keeps its shape.' },
    { name: 'Boats below', gap: 2, up: 1, load: 10, thing: 'crate', kinds: ['road', 'beam'], par: 5, boat: true, sol: 'b 0,0 1,-1/b 1,-1 2,0/b 1,-1 1,0',
      say: 'Boats need to sail under this bridge. Build on top of the road!', hint: 'Make a big triangle on top. Then join its tip to the road.',
      fact: 'The beam in the middle gets stretched, because the road hangs from it. Builders call it a tie.' },
    { name: 'Rope bridge', gap: 4, up: 2, anchors: [[0, -2], [4, -2]], towers: true, boat: true, load: 10, thing: 'chest', kinds: ['road', 'rope'], par: 7, sol: 'r 0,-2 1,0/r 0,-2 2,0/r 4,-2 3,0',
      say: 'Here are two tall towers. Hang the road from them with ropes!', hint: 'Join each road dot to the top of a tower.',
      fact: 'In Peru, people weave a rope bridge out of grass. They make a new one every year!' },
    { name: 'The hanging triangle', gap: 4, down: 1, anchors: [[0, 1], [4, 1]], load: 10, thing: 'boulder', kinds: ['road', 'beam'], par: 9, sol: 'b 1,0 0,1/b 1,0 2,1/b 2,0 2,1/b 3,0 2,1/b 3,0 4,1',
      say: 'Now the cliffs are too far away to reach the middle. Try more triangles!', hint: 'Join the beams at the dot under the middle of the road.',
      fact: 'Lots of triangles joined together make a truss. Many train bridges are trusses.' },
    { name: 'Rock in the bay', gap: 6, down: 1, anchors: [[0, 1], [6, 1], [3, 1]], load: 12, thing: 'piano', kinds: ['road', 'beam'], par: 11, sol: 'b 1,0 0,1/b 5,0 6,1/b 2,0 3,1/b 3,0 3,1/b 4,0 3,1',
      say: 'A piano! And a very long gap. Can that rock help you?', hint: 'Spread three beams out from the rock, like a fan.',
      fact: 'The Confederation Bridge in Canada stands on piers in the sea. It’s almost thirteen kilometres long!' },
    { name: 'The great truss', gap: 5, up: 1, boat: true, load: 8, thing: 'chest', kinds: ['road', 'beam'], par: 17, sol: 'b 1,-1 2,-1/b 1,-1 0,0/b 1,-1 1,0/b 2,-1 3,-1/b 2,-1 1,0/b 2,-1 2,0/b 2,-1 3,0/b 3,-1 4,-1/b 3,-1 2,0/b 4,-1 3,0/b 4,-1 4,0/b 4,-1 5,0',
      say: 'Your biggest bridge yet! Build a row of triangles, all the way across.', hint: 'Start with a triangle at each end. Then fill in the middle.',
      fact: 'In India, people grow bridges out of living tree roots. They get stronger as the roots grow!' }
  ] },
  { id: 'ramp', name: 'Ramp Rock', idea: 'Push things up a slope', grade: 'Grade 2', intro: 'A ramp helps you move heavy things up. Pick a ramp and give it a push!', levels: [
    { name: 'Up we go', high: 2, weight: 6, power: 3, lens: [3, 4, 6], thing: 'crate',
      say: 'This crate has to go up on the dock. Find a ramp you can push it up!', hint: 'A long ramp isn’t as steep, so it’s easier.',
      fact: 'A ramp is a simple machine. A longer ramp needs a smaller push.' },
    { name: 'The heavy piano', high: 2, weight: 12, power: 4, lens: [3, 4, 6, 8], thing: 'piano',
      say: 'Pianos are heavy! Which ramp is long enough?', hint: 'Look at the push bar. It has to fit under your strength.',
      fact: 'A road that zigzags up a mountain is like one long, gentle ramp.' },
    { name: 'Bumpy or smooth', high: 2, weight: 12, power: 5, lens: [6], grounds: ['rough', 'wood', 'rollers'], thing: 'boulder',
      say: 'This ramp is bumpy, and the rock gets stuck. Change the top of the ramp!', hint: 'Smooth things slide more easily than bumpy things.',
      fact: 'When two things rub together, that’s friction. Rollers have very little friction.' },
    { name: 'Not much room', high: 2, weight: 12, power: 5, lens: [3, 4, 6, 8], room: 6, grounds: ['rough', 'wood', 'rollers'], thing: 'chest',
      say: 'That rock is in the way, so a very long ramp won’t fit. What else can you change?', hint: 'Use the longest ramp that fits. Then make it smoother.',
      fact: 'Wheelchair ramps are long and gentle, so they’re easier to roll up.' },
    { name: 'Careful with the eggs', high: 2, weight: 12, down: true, power: 4, lens: [3, 4, 6, 8], grounds: ['rough', 'wood', 'rollers'], thing: 'eggs',
      say: 'These eggs have to come down slowly. Don’t let them zoom!', hint: 'A bumpy ramp slows things down. But not too bumpy, or they get stuck!',
      fact: 'Friction can be a big help! It works like a brake and slows things down.' },
    { name: 'The giant pumpkin', high: 2, weight: 18, power: 7, lens: [3, 4, 6, 8], room: 6, grounds: ['rough', 'wood', 'rollers'], thing: 'pumpkin',
      say: 'This is the heaviest one of all! Pick the best ramp and the best top.', hint: 'Try the ramp with the six. Which top gives you a small enough push?',
      fact: 'A screw is really a ramp that winds around a pole!' }
  ] },
  { id: 'lever', name: 'Lever Landing', idea: 'Lift with a seesaw', grade: 'Grade 2', intro: 'A lever is like a seesaw. Slide the wedge, then jump on the other end!', levels: [
    { name: 'Slide the wedge', weight: 3, power: 2, thing: 'crate',
      say: 'Slide the wedge under the plank. Then jump, and lift the crate!', hint: 'Slide the wedge closer to the crate.',
      fact: 'The spot where a lever tips is called the fulcrum.' },
    { name: 'A big boulder', weight: 6, power: 2, thing: 'boulder',
      say: 'This boulder is much heavier than you. Can you still lift it?', hint: 'The wedge has to be very close to the boulder.',
      fact: 'A small push can lift a big load, if you push far away from the fulcrum.' },
    { name: 'Balance the plank', weight: 6, at: 2, balance: true, sacks: [4], thing: 'pumpkin',
      say: 'Now make the plank balance! Where should the sandbag go?', hint: 'The sandbag is lighter, so it has to sit farther from the middle.',
      fact: 'On a seesaw, a light friend can balance a heavy friend by sitting farther from the middle.' },
    { name: 'Up to the shelf', weight: 4, power: 2, reach: 1.3, thing: 'chest',
      say: 'This chest has to go up to the shelf. Not too low!', hint: 'If the wedge is too close, the chest only goes up a little.',
      fact: 'Levers make a trade. To lift a load higher, you need a stronger push.' },
    { name: 'Which sandbag?', weight: 8, at: 2, balance: true, sacks: [3, 4, 5], thing: 'boulder',
      say: 'Pick a sandbag and a spot. Can you make it balance?', hint: 'The boulder is eight, two steps from the middle. Eight times two is sixteen. Make sixteen on your side!',
      fact: 'Scissors are two levers joined together.' },
    { name: 'High and heavy', weight: 5, power: 2, reach: 1.55, bags: 4, thing: 'piano',
      say: 'The shelf is high, and the piano is heavy. Sandbags can help you push!', hint: 'Lift it high enough first. Then add sandbags until it goes up.',
      fact: 'Your arm is a lever too! Your elbow is the fulcrum.' }
  ] },
  { id: 'pulley', name: 'Pulley Pier', idea: 'Lift with rope and wheels', grade: 'Grade 2', intro: 'A pulley is a wheel with a rope. Add wheels, then pull!', levels: [
    { name: 'One wheel', weight: 3, power: 3, high: 2, thing: 'crate',
      say: 'Lift this crate up to the ledge. Add a wheel for the rope!', hint: 'Tap plus to add one wheel.',
      fact: 'One wheel doesn’t make the load lighter. But it lets you pull down to lift something up!' },
    { name: 'Share the load', weight: 6, power: 3, high: 2, thing: 'pumpkin',
      say: 'This pumpkin is too heavy for one wheel. Try more!', hint: 'Two wheels share the load, so you pull half as hard.',
      fact: 'With two wheels, two parts of the rope share the load. So you only pull half as hard!' },
    { name: 'The heavy chest', weight: 12, power: 4, high: 2, thing: 'chest',
      say: 'What’s in this chest? It’s so heavy! How many wheels do you need?', hint: 'Look at the pull bar. It gets smaller with every wheel.',
      fact: 'There’s a trade! An easier pull means you have to pull more rope.' },
    { name: 'A short rope', weight: 12, power: 3, high: 3, rope: 6, pals: 2, thing: 'boulder',
      say: 'Oh no, this rope is short! You can’t use many wheels. Who can help you pull?', hint: 'Use two wheels. Then ask a friend to pull with you.',
      fact: 'Flagpoles have a pulley at the top. That’s how the flag goes up!' },
    { name: 'Wheels or friends?', weight: 18, power: 3, high: 2, rope: 6, pals: 2, thing: 'piano',
      say: 'The piano is back! Use wheels and friends together.', hint: 'Use as many wheels as the rope can reach.',
      fact: 'Big cranes use many pulley wheels to lift very heavy things.' },
    { name: 'The biggest lift', weight: 24, power: 3, high: 3, rope: 9, pals: 2, thing: 'boulder',
      say: 'This is the biggest lift in the whole bay. Get everybody ready!', hint: 'You need three wheels and all your friends.',
      fact: 'Real pulleys need a bit more pull than ours, because the wheels rub.' }
  ] },
  { id: 'jobs', name: 'Big Jobs Harbour', idea: 'Choose the right machine', grade: 'Grades 2 and 3', intro: 'You’re the boss now! For each step, choose what to use. Then build it!', levels: [
    { name: 'Piano for the lighthouse', say: 'The lighthouse keeper wants a piano! Let’s bring it there, step by step.',
      fact: 'Long ago, builders in Egypt pulled huge stones up ramps.', steps: [
      { type: 'ramp', like: 'The heavy piano', ask: 'First, the piano has to roll up onto the dock. What will you use?', high: 2, weight: 12, power: 6, lens: [3, 4, 6], thing: 'piano' },
      { type: 'bridge', like: 'A longer gap', ask: 'Now there’s water in the way. What will you use?', gap: 3, down: 1, anchors: [[0, 1], [3, 1]], load: 11, thing: 'piano', kinds: ['road', 'beam'], par: 5, sol: 'b 1,0 0,1/b 2,0 3,1' },
      { type: 'pulley', like: 'The heavy chest', ask: 'The piano has to go straight up the lighthouse. What will you use?', weight: 12, power: 4, high: 3, thing: 'piano' }
    ] },
    { name: 'Treasure under the rock', say: 'There’s a treasure chest behind a big rock. Let’s get it!',
      fact: 'Many elevators have a heavy weight that goes down when you go up.', steps: [
      { type: 'lever', like: 'A big boulder', ask: 'A boulder is in the way. We only need to tip it up a little. What will you use?', weight: 6, power: 2, thing: 'boulder' },
      { type: 'pulley', like: 'The heavy chest', ask: 'The chest is down in a hole. It has to come straight up. What will you use?', weight: 9, power: 3, high: 2, thing: 'chest' },
      { type: 'bridge', like: 'Boats below', ask: 'Now carry the chest home across the water. What will you use?', gap: 2, up: 1, boat: true, load: 11, thing: 'chest', kinds: ['road', 'beam'], par: 5, sol: 'b 0,0 1,-1/b 1,-1 2,0/b 1,-1 1,0' }
    ] },
    { name: 'Eggs for the bakery', say: 'The bakery needs eggs and a giant pumpkin. Let’s deliver them!',
      fact: 'There are six simple machines: the lever, the ramp, the pulley, the wedge, the screw, and the wheel and axle.', steps: [
      { type: 'ramp', like: 'Careful with the eggs', ask: 'The eggs have to come down from the dock, nice and slowly. What will you use?', high: 2, weight: 12, down: true, power: 4, lens: [3, 4, 6, 8], grounds: ['rough', 'wood', 'rollers'], thing: 'eggs' },
      { type: 'bridge', like: 'Rope bridge', ask: 'The bakery is on the other side of the water. What will you use?', gap: 4, up: 2, anchors: [[0, -2], [4, -2]], towers: true, boat: true, load: 10, thing: 'eggs', kinds: ['road', 'rope'], par: 7, sol: 'r 0,-2 1,0/r 0,-2 2,0/r 4,-2 3,0' },
      { type: 'lever', like: 'Up to the shelf', ask: 'The pumpkin has to tip up onto a low shelf. What will you use?', weight: 4, power: 2, reach: 1.3, thing: 'pumpkin' }
    ] },
    { name: 'The harbour party', say: 'It’s party day in the harbour! Let’s get everything ready.',
      fact: 'The Romans built bridges out of stone arches. One in Rome is more than two thousand years old!', steps: [
      { type: 'pulley', like: 'A short rope', ask: 'The boulder has to go straight up, out of the way. The rope is short! What will you use?', weight: 12, power: 3, high: 2, rope: 4, pals: 2, thing: 'boulder' },
      { type: 'ramp', like: 'Not much room', ask: 'The treasure has to roll up to the stage. What will you use?', high: 2, weight: 12, power: 5, lens: [3, 4, 6, 8], room: 6, grounds: ['rough', 'wood', 'rollers'], thing: 'chest' },
      { type: 'bridge', like: 'The hanging triangle', ask: 'The piano is on the wrong side of the water! What will you use?', gap: 4, down: 1, anchors: [[0, 1], [4, 1]], load: 10, thing: 'piano', kinds: ['road', 'beam'], par: 9, sol: 'b 1,0 0,1/b 1,0 2,1/b 2,0 2,1/b 3,0 2,1/b 3,0 4,1' }
    ] }
  ] }
];

/* What the Captain says while you build */
const SAY = {
  pick: 'Where do you want to build today?',
  empty: 'There’s nothing here yet. Build something first!',
  hole: 'Splash! There’s a hole in the road.',
  bare: 'Snap! Nothing was holding up the road. Try adding a triangle!',
  snap: 'Snap! That piece had to hold too much. Add more pieces to share the load.',
  sag: 'Whoa! The road got too wobbly. It needs more support.',
  noropes: 'Snap! Nothing was holding up the road. Hang it from the towers!',
  far: 'Those two dots are too far apart. Try two that are closer.',
  roadonly: 'The road goes straight across, from dot to dot.',
  show: 'Follow the dotted lines! They show one way to build it.',
  steep: 'Phew! That push is too hard. The ramp needs to be easier.',
  room: 'Bonk! That ramp is too long. It doesn’t fit!',
  fast: 'Whoa, too fast! The eggs need to go slower.',
  stuck: 'Hmm, the eggs are stuck. The ramp needs to be more slippery.',
  low: 'So close! It has to go up higher. Slide the wedge toward you.',
  tooheavy: 'Oof! The other end is too heavy. Slide the wedge closer to the load.',
  morebags: 'Oof! It’s too heavy. Add a sandbag, or slide the wedge.',
  farright: 'Too much on your side! Move the sandbag closer to the middle.',
  farleft: 'Not enough on your side! Move the sandbag farther out.',
  right: 'Too much on your side! Move the sandbag closer, or try a lighter one.',
  left: 'Not enough on your side! Move the sandbag farther out, or try a heavier one.',
  nowheel: 'The rope needs a wheel! Tap plus to add one.',
  rope: 'The rope is too short for that many wheels!',
  pull: 'Heave, ho! It’s too heavy. Add more wheels!',
  pullpals: 'Heave, ho! It’s too heavy. You need more wheels, or more friends.',
  fewer: 'You did it! For more stars, try to use less.',
  area: 'You finished everything here! You’re a real builder!',
  step: 'Great work! What’s next?',
  doramp: 'That’s it, a ramp! Now pick a good one.',
  dolever: 'That’s it, a lever! Now set it up.',
  dopulley: 'That’s it, a pulley! Now set it up.',
  dobridge: 'That’s it, a bridge! Now make it strong.',
  notramp: 'Not quite. We need to roll it along a slope!',
  notlever: 'Not quite. We need something that tips, like a seesaw!',
  notpulley: 'Not quite. It has to go straight up. We need a rope and a wheel!',
  notbridge: 'Not quite. We need a way to get across the water!'
};
const HELLO = 'Hard hats on! Welcome to Build-It Bay!';
const SILLY = ['Do I look good in this hard hat?', 'I tried to build a sandwich once. It fell over!', 'Measure twice, snip once!', 'My claws are great tools. Snip, snip!'];

AREAS.forEach(a => a.levels.forEach(l => { if (!l.steps) l.type = a.id; }));
/* A step of a big job is like a level the child has met, and has the same hint */
AREAS[4].levels.forEach(j => j.steps.forEach(s => { s.hint = AREAS.find(a => a.id === s.type).levels.find(l => l.name === s.like).hint; }));
/* 'b 1,0 0,1/r …' as pieces, with the road all the way across */
function solution(l) {
  const out = [];
  for (let x = 0; x < l.gap; x++) out.push({ kind: 'road', a: [x, 0], b: [x + 1, 0] });
  (l.sol || '').split('/').filter(Boolean).forEach(s => {
    const [k, a, b] = s.split(' ');
    out.push({ kind: k === 'b' ? 'beam' : 'rope', a: a.split(',').map(Number), b: b.split(',').map(Number) });
  });
  return out;
}
root.BuildLevels = { AREAS, SAY, HELLO, SILLY, solution };
if (typeof module !== 'undefined') module.exports = root.BuildLevels;
})(typeof window !== 'undefined' ? window : globalThis);
