# Pizza Pier

`/games/pizza-pier.html`, for ages 6 to 9 (Grades 1 to 3). The child's own avatar is the chef at a pizza stand on a pier. Customers order part of a pizza, and the child cuts, tops, serves and shares pizzas to learn fractions. Captain Crabcake reads everything aloud and Finley reads the fun facts.

Each grade has five shifts with six jobs a shift. Finishing a shift earns stars and unlocks a topping or a sauce for the "Make your own pizza" corner. There is no timer.

## Curriculum (Ontario Mathematics 2020)

| Expectation | What it asks for | Jobs |
| --- | --- | --- |
| Grade 1, B1.6 | Fair shares for 2 and 4 people, with remainders of 1 or 2 | Share the pizzas |
| Grade 1, B1.7 | One half and two fourths are the same amount | Match the same amount |
| Grade 1, B1.8 | Compare and order unit fractions | Which slice is bigger, smallest to biggest |
| Grade 2, B1.6 | Fair shares of up to 10 things for 2, 3, 4 and 6 people | Share the pizzas |
| Grade 2, B1.7 | One third and two sixths are the same amount | Match the same amount |
| Grade 3, B1.6 | Fair shares of up to 20 things for 2, 3, 4, 5, 6, 8 and 10 people | Share the pizzas |
| Grade 3, B1.7 | Equivalent halves, fourths and eighths, thirds and sixths, fifths and tenths | Match the same amount |
| Grade 3, B2.8 | A fraction is a number of equal unit fractions | Serve and top part of a pizza |

Fractions are said and shown in words, because writing them as numbers (B1.4) is a Grade 4 expectation. Grade 3 shows the numbers beside the words as a first look. The match is our own reading of the public documents, not a review by the Ministry.

## What stays exact

- Pizzas are cut in code (`games/pizza-pier/pizza.js`), so every slice has exactly the right angle. Ludo only made the look of the dough, sauce and toppings.
- Wrong pizzas in "Which is cut into equal pieces" are clearly uneven, never a close call.

## Files

- `games/pizza-pier/tasks.js`: sentences, fun facts, toppings and the plan for every shift. Change content here.
- `games/pizza-pier/pizza.js`: draws a pizza from its cuts and toppings.
- `games/pizza-pier/game.js`: screens, sounds, progress and badges.
- `docs/pizza-pier-source/check.js`: makes thousands of jobs and checks every answer. Run `node docs/pizza-pier-source/check.js` after changing `tasks.js`. With a file name after it, it also writes every line the game can say to that file.
- `docs/pizza-pier-source/play.js`: plays all 15 shifts in a browser. Run `node docs/pizza-pier-source/play.js http://localhost:8124 390 800`. With `SOUND=1` in front, it lists lines that have no recording.
- The `.py` files there cut the art. `people/` and `pizza-crab.png` are the pictures the animations were made from.
- `assets/crab-voice/pizza/` and `assets/sidekick-voice/pizza/`: the recordings, looked up by their text. A changed or new sentence needs a new recording, see `docs/crab-voice.md`.
- `assets/clay/pizza/audio/music-quiet.mp3` is quiet in the file itself (-34 LUFS), because iPhones ignore the volume a page sets. Don't replace it with a louder one, and give a new version a new name.
- Raise the `?v=` numbers when a file changes, because the service worker keeps old copies.

## Saved on the device

- `crabcake_pp_progress_v1` (stars, counters, the child's last pizza), `crabcake_pp_sound_v1`, `crabcake_pp_grade_v1`.
- Shared keys: `ck_band`, `crabcake_badges_v1`, `crabcake_plays_v1` (under `pizzapier`, and `_total`) and `crabcake_days_v1`.

## Badges, for the home page list

```js
pp_first:{game:'pizzapier',em:'🍕',name:'Pizza Chef',desc:'Finish your first shift at Pizza Pier',hint:'Finish any shift'},
pp_perfect:{game:'pizzapier',em:'🌟',name:'Perfect Shift',desc:'Finish a shift with no mistakes',hint:'A shift with no mistakes'},
pp_cut:{game:'pizzapier',em:'📐',name:'Equal Pieces',desc:'Cut 10 pizzas into equal pieces',hint:'Cut 10 pizzas equally'},
pp_share:{game:'pizzapier',em:'🤝',name:'Fair Share',desc:'Share pizzas fairly 10 times',hint:'10 fair shares'},
pp_maker:{game:'pizzapier',em:'👩‍🍳',name:'Pizza Artist',desc:'Bake 3 pizzas of your own',hint:'Bake 3 of your own pizzas'},
pp_band_2:{game:'pizzapier',em:'🥈',name:'Ages 6–8 Pizza Star',desc:'Finish every shift in Grade 1 and Grade 2',hint:'All Grade 1 and 2 shifts'},
pp_band_3:{game:'pizzapier',em:'🥇',name:'Ages 8–9 Pizza Star',desc:'Finish every shift in Grade 3',hint:'All Grade 3 shifts'},
```
