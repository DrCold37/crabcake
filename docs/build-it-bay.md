# Build-It Bay

`/games/build-it-bay.html`, for ages 7 to 10 (Grades 2 and 3). The child's own avatar is the builder, in a hard hat. They build bridges and use ramps, levers and pulleys to move things around a harbour, then test what they built. Captain Crabcake reads everything aloud and Finley reads the fun facts.

| Place | Levels | What the child does |
| --- | --- | --- |
| Bridge Bay | 8 | Joins dots to lay road, beams and ropes, then sends a load across |
| Ramp Rock | 6 | Picks how long the ramp is and what it is covered with |
| Lever Landing | 6 | Slides the wedge, adds sandbags, balances a plank |
| Pulley Pier | 6 | Picks how many wheels, and how many friends help to pull |
| Big Jobs Harbour | 4 | Three steps each: first choose the right machine, then build it |

Three stars means the smallest build that works. A build that fails shows why, and the Captain says what to try. After the second hint the answer is shown.

## Curriculum (Ontario Science and Technology 2022)

| Expectation | What it asks for | Where |
| --- | --- | --- |
| Grade 3, D2.1, D2.3, D2.4 | Structures hold loads; what makes them strong and stable | Bridge Bay |
| Grade 3, D2.6, D2.7 | Forces act on structures; struts and ties | Bridge Bay (a strut in level 2, a tie in level 4) |
| Grade 2, D2.2, D2.3, D2.4 | What simple machines are and where we use them | Ramp Rock, Lever Landing, Pulley Pier |
| Grade 2, D2.5 | Compare the force you need with and without a simple machine | The push and pull bars |

This is our own reading of public documents. No teacher has reviewed it.

## How true it is

- Bridges are worked out as a set of springs. Every beam and rope carries a real load, turns red as it gets close to its limit and snaps past it.
- Machines use whole numbers a child can compare. A longer ramp needs less push, two wheels halve the pull and need twice the rope, and a lever lifts when weight times distance is bigger on your side. Real pulleys need a bit more pull because of rubbing, and Finley says so.

## Files

- `games/build-it-bay-levels.js`: every level and every word. Change content here.
- `games/build-it-bay-engine.js`: how bridges and machines behave.
- `games/build-it-bay-scene.js`: drawing. `games/build-it-bay.js`: screens, controls, sounds, progress and badges.
- `docs/build-it-bay-source/check.js`: proves that every level can be solved and that the wrong builds fail. Run it after changing levels. With a file name after it, it also writes every line the game can say, so this game doesn't use `docs/crab-lines.js`.
- `docs/build-it-bay-source/play.js`: plays all 30 levels in a browser with a mouse, a finger or a keyboard.
- `assets/crab-voice/build/` and `assets/sidekick-voice/build/`: the recordings, looked up by their text. A changed sentence needs a new recording, see `docs/crab-voice.md`.
- The hard hat (`hardhat`) is a new hat in `crabcake-avatar.js`, made with `docs/avatar-source/setO.py`. Children can wear it anywhere.
- Raise the `?v=` numbers when a file changes, because the service worker keeps old copies.

## Saved on the device

- `crabcake_bb_progress_v1` (stars for each place, builds fixed after a miss), `crabcake_bb_sound_v1`.
- Shared keys: `crabcake_badges_v1` and `crabcake_plays_v1` (under `builditbay`, and `_total`).

## Badges, for the home page list

```js
build_first:{game:'builditbay',em:'🌉',name:'Bridge Builder',desc:'Build a bridge that holds',hint:'Finish any bridge'},
build_truss:{game:'builditbay',em:'🔺',name:'Triangle Power',desc:'Build the great truss',hint:'Finish the last bridge'},
build_fix:{game:'builditbay',em:'🔧',name:'Try, Try Again',desc:'Fix 5 builds that didn\'t work the first time',hint:'Keep trying until it works'},
build_machines:{game:'builditbay',em:'⚙️',name:'Machine Master',desc:'Finish every ramp, lever and pulley level',hint:'All ramps, levers and pulleys'},
build_perfect:{game:'builditbay',em:'💎',name:'Smart Builder',desc:'Get 3 stars on every level in one place',hint:'3 stars all over one place'},
build_boss:{game:'builditbay',em:'👷',name:'Harbour Boss',desc:'Finish every big job',hint:'All the big jobs'},
build_band_2:{game:'builditbay',em:'🥈',name:'Ages 7–8 Builder',desc:'Finish Ramp Rock and Lever Landing',hint:'All ramps and levers'},
build_band_3:{game:'builditbay',em:'🥇',name:'Ages 8–10 Builder',desc:'Finish Bridge Bay and Big Jobs Harbour',hint:'All bridges and big jobs'},
```
