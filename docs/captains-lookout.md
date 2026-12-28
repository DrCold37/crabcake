# Captain's Lookout

A find the items game for ages 4 to 8. The Captain reads a list, the child finds each thing in the scene, and then Finley hides too and tells a fact. There is no clock, no score and no lives. A wrong tap says the name of what was tapped.

| | Ages 4–6 (`band_1`) | Ages 6–8 (`band_2`) |
| --- | --- | --- |
| List | 5 clues, pictures with words | 6 clues, words without pictures |
| Clues | things, a colour, a first letter or things that go together | things, colours, first letters, groups, rhymes, riddles |
| Things in the scene | 10 | 12 |

Every list is new: the things, their places and the clues are drawn again each time.

## Files (`games/captains-lookout/`)

- `things.js`: every thing (picture, word, colour, group, rhyme, riddle, first letter), the six furnished scenes and their spots. A spot is a place in the picture (a shelf, a peg, the sky) with the things that belong there: `x y size how things`, where how is g stands, h hangs, s sky, w floats. Nothing is ever put anywhere else.
- `words.js`: everything that is said. `hunt.js`: makes a list and places the things. `progress.js`: saving and badges. `game.js`, `sound.js`, `style.css`: the game itself.
- After changing things, words or spots run `node docs/captains-lookout-source/check.js 400`. It makes 400 lists for each scene and age and checks that each can be finished, that no clue has a doubtful answer and that nothing is hidden behind something else.
- Opening (`dash` in `game.js`): the child's pet runs across the empty scene with the avatar after it, both jump to their own spot, and then the things appear. A child without a pet chases a butterfly. A tap skips it, and it is left out with reduced motion. The pet stays beside the avatar and hops at each find.
- Large scenes are wider than a phone: the child drags or uses the arrows.

## Saved on the device

`ck_lookout_progress`: `{sound, band, done: {'beach.band_1': times}, words: {id: 1}, finley}`. The shared badge, play and day keys are used as in every game (play key `lookout`).

Badges: `look_first`, `look_sharp`, `look_finley`, `look_words`, `look_book`, `look_band_1`, `look_band_2`.

## Ontario curriculum

- Kindergarten 2026 Language A2.3 (hearing the sounds in words) and A2.4 (letters and sounds): first letter and rhyme clues.
- Grade 1 Language B2.4 (phonics to read words): the word list.

## Where the facts come from

- Starfish pump sea water, port and starboard, how sand is made: NOAA (oceanservice.noaa.gov).
- Yo-yos on ancient Greek vases: The Strong museum (museumofplay.org).
- Apples are about a quarter air: tastecooking.com.
- Teddy bears and Theodore Roosevelt, snowshoe hares: US National Park Service. Snowflakes with six sides: NASA. Octopus hearts: Smithsonian Ocean. Pumpkins are fruit: Texas A&M AgriLife. Butterflies taste with their feet: National Geographic. For these, only the search result was read, not the whole page.
- Ladybugs eating aphids: university extension pages (search result read, not the whole page).

## Voices

The Captain's 533 recordings are in `assets/crab-voice/lookout/` and Finley's 12 in `assets/sidekick-voice/lookout/`. Each was compared with its text by speech recognition.
