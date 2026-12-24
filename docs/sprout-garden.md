# Sprout Garden

`/games/sprout-garden.html`, for ages 6 to 9 (Grades 1 to 3). The child's own avatar is the gardener. Nine plants grow from seed to fruit: the child plants them, works out from clues what they need each day, helps with pollen, reads a ruler, picks the harvest and puts the life cycle in order. Captain Crabcake reads everything aloud and Finley reads the fun facts.

Each finished plant stands in the garden on the start screen and brings an animal friend with a fact of its own.

## Curriculum (Ontario Science and Technology 2022)

| Expectation | What it asks for | Where |
| --- | --- | --- |
| Grade 1, B2.2 | Basic needs of living things: air, water, food, heat, shelter, space | Every care day |
| Grade 3, B2.1 | Basic needs of plants: air, water, light, heat, nutrients, space | Every care day |
| Grade 3, B2.2 | Parts of plants and what they do: root, stem, flower, stamen, pistil, leaf, seed, cone | Tap the part |
| Grade 3, B2.3 | Changes in the life cycles of plants | Growing, life cycle order |
| Grade 3, B2.4 | How plants react and adapt to their environment | Leaning to the light, milkweed's cold winter, how seeds travel |
| Grade 3, B2.7 | How people, including Indigenous peoples, grow and use plants for food | Harvest, Three Sisters |
| Grade 3, B2.8 | How plants and animals depend on each other | Bees, ladybugs, monarchs, garden friends |
| Grade 3, E2.6 | Composting and its benefits | Compost for pale plants |

Plants are a Grade 3 topic. The Grade 1 and 2 plants practise the needs of living things and are an early start on it. Reading a ruler is practice in measuring in centimetres. The match is our own reading of the public documents; it has not been reviewed by a teacher or the Ministry.

## Where the facts come from

- Seed depths and strawberry seeds that need light: spearheadspade.com planting depth guide, homefortheharvest.com/strawberry-seeds
- Milkweed: Toronto Master Gardeners, "Growing Milkweed for Monarchs" (fall planting, flowers from the second year, the only food of monarch caterpillars)
- White pine: ontario.ca/page/eastern-white-pine
- Three Sisters: Parks Canada (planting order), U.S. National Agricultural Library (what each plant does, who grew them)
- Strawberry dots are fruits: livescience.com. Sunflower heads: UC Davis

## Files

- `games/sprout-garden/plants.js`: plants, the jobs of each plant and every sentence. Change content here.
- `games/sprout-garden/game.js`: screens, the bending plant (one picture drawn in slices on a canvas), sounds, progress and badges.
- `games/sprout-garden/art.js`: sizes of the plant pictures and the places of the parts on them, written by `docs/sprout-source/make-art.py`.
- `docs/sprout-source/cut.py`, `art-config.json`, `art-spots.json`: used by `make-art.py`. The big Ludo sheets are in the project files under `sprout-garden/art`.
- `docs/sprout-source/check.js`: checks every job, answer and picture. Run it after changing `plants.js`. With a file name after it, it also writes every line the game can say; this game uses that instead of `docs/crab-lines.js`.
- `docs/sprout-source/play.js`: a bot grows all nine plants in a browser: `node docs/sprout-source/play.js http://localhost:8124 390 800`.
- `assets/crab-voice/sprout/` and `assets/sidekick-voice/sprout/`: the recordings, looked up by their text. A changed or new sentence needs a new recording, see `docs/crab-voice.md`.
- Raise the `?v=` numbers when a file changes, because the service worker keeps old copies.

## Saved on the device

- `crabcake_sg_progress_v1` (stars, counters), `crabcake_sg_sound_v1`, `crabcake_sg_grade_v1`.
- Shared keys: `ck_band`, `crabcake_badges_v1`, `crabcake_plays_v1` (under `sproutgarden`) and `crabcake_days_v1`.

## Badges, for the home page list

```js
sg_first:{game:'sproutgarden',em:'🌱',name:'First Sprout',desc:'Grow your first plant in Sprout Garden',hint:'Grow any plant'},
sg_perfect:{game:'sproutgarden',em:'👍',name:'Green Thumb',desc:'Grow a plant with no mistakes',hint:'A plant with no mistakes'},
sg_water:{game:'sproutgarden',em:'💧',name:'Water Wizard',desc:'Pour just the right amount of water 10 times',hint:'Water just right 10 times'},
sg_bee:{game:'sproutgarden',em:'🐝',name:'Busy Bee',desc:'Help 5 plants get their pollen',hint:'Pollen for 5 plants'},
sg_friends:{game:'sproutgarden',em:'🐞',name:'Garden Friends',desc:'Bring 6 animal friends to your garden',hint:'6 garden friends'},
sg_band_2:{game:'sproutgarden',em:'🥈',name:'Ages 6–8 Gardener',desc:'Grow every plant in Grade 1 and Grade 2',hint:'All Grade 1 and 2 plants'},
sg_band_3:{game:'sproutgarden',em:'🥇',name:'Ages 8–9 Gardener',desc:'Grow every plant in Grade 3',hint:'All Grade 3 plants'},
```

## The home page card

- Address `/games/sprout-garden.html`, cover `/assets/clay/game-sprout-garden.webp`, plays key `sproutgarden`, category Science, ages 6 to 9.
- Text: "Plant seeds, give them what they need and watch them grow."
- CA curriculum logo: yes. Line for "What each game teaches": "Grade 3 Science (growth and changes in plants), with an early start for Grades 1 and 2: what plants need, their parts, life cycles, pollination and growing food."
