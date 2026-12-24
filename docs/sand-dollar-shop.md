# Sand Dollar Shop

`/games/sand-dollar-shop.html`, for ages 6 to 9 (Grades 1 to 3). The child's own avatar is the shopkeeper. Customers want things from a beach shop, and the child counts Canadian coins and bills, gives change and reads the clock. Captain Crabcake reads everything aloud and Finley reads the fun facts.

Each grade has five shop days, Monday to Friday, with six jobs a day. Finishing a day earns stars and shells, and shells buy decorations for the beach around the shop.

## Curriculum (Ontario Mathematics 2020)

| Expectation | What it asks for | Jobs |
| --- | --- | --- |
| Grade 1, F1.1 | Identify coins up to 50¢ and coins and bills up to $50, and compare their values | Find the coin, which is worth more, count, pay |
| Grade 2, F1.1 | Show the same amount in different ways, up to 200¢ in coins and $200 in bills | Two ways to pay, count, pay |
| Grade 2, E2.4 | Units of time and how long things take | How long does it take |
| Grade 3, F1.1 | Work out change for simple cash purchases | Give the change |
| Grade 3, E2.6 | Read analog and digital clocks | Set the clock, read the clock |

Two job types go a little further: the total of two things and its change is close to Grade 4 F1.2, and "what time will it be" is close to Grade 4 E2.3. Clock reading in the Grade 1 and 2 days is early practice. It is not an expectation until Grade 3. The match is our own reading of the public documents.

## What stays exact

- Coins and bills are drawn from `docs/sand-dollar-source/coins.js`: value, metal, relative size (21.2, 18.03, 23.88, 26.5 and 28 mm) and the eleven-sided loonie are right. The bills are plain, coloured play bills with their value and do not copy real ones.
- Clocks are drawn in code, and the hour hand moves between the numbers as the minutes pass.
- There are no pennies, because they are no longer given out, and no 50¢ coins, because they are rarely seen.

## Files

- `games/sand-dollar-shop/tasks.js`: prices, sentences, fun facts and the plan for every day. Change content here.
- `games/sand-dollar-shop/game.js`: screens, sounds, progress and badges.
- `docs/sand-dollar-source/check.js`: makes thousands of jobs and checks every answer. Run `node docs/sand-dollar-source/check.js` after changing `tasks.js`. With a file name after it, it also writes every line the game can say to that file; this game uses that instead of `docs/crab-lines.js`.
- `docs/sand-dollar-source/play.js`: plays all 15 days in a browser. Run `node docs/sand-dollar-source/play.js http://localhost:8124 390 800`.
- `assets/crab-voice/shop/` and `assets/sidekick-voice/shop/`: the recordings, looked up by their text. A changed or new sentence needs a new recording, see `docs/crab-voice.md`.
- Raise the `?v=` numbers when a file changes, because the service worker keeps old copies.

## Saved on the device

- `crabcake_sd_progress_v1` (stars, shells, decorations, counters), `crabcake_sd_sound_v1`, `crabcake_sd_grade_v1`.
- Shared keys: `ck_band`, `crabcake_badges_v1`, `crabcake_plays_v1` (under `sanddollarshop`) and `crabcake_days_v1`.

## Badges, for the home page list

```js
sd_first:{game:'sanddollarshop',em:'🐚',name:'Shop Is Open',desc:'Finish your first day at the Sand Dollar Shop',hint:'Finish any shop day'},
sd_perfect:{game:'sanddollarshop',em:'💎',name:'Super Shopkeeper',desc:'Finish a shop day with no mistakes',hint:'A day with no mistakes'},
sd_change:{game:'sanddollarshop',em:'🪙',name:'Change Champion',desc:'Give the right change 10 times',hint:'Right change 10 times'},
sd_clock:{game:'sanddollarshop',em:'🕰️',name:'Clock Captain',desc:'Get 15 clocks right',hint:'15 clocks right'},
sd_decor:{game:'sanddollarshop',em:'🌴',name:'Beach Decorator',desc:'Put 6 decorations around your shop',hint:'Buy 6 decorations'},
sd_band_2:{game:'sanddollarshop',em:'🥈',name:'Ages 6–8 Shopkeeper',desc:'Finish every shop day in Grade 1 and Grade 2',hint:'All Grade 1 and 2 days'},
sd_band_3:{game:'sanddollarshop',em:'🥇',name:'Ages 8–9 Shopkeeper',desc:'Finish every shop day in Grade 3',hint:'All Grade 3 days'},
```
