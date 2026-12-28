# Pet Star Rides (colours, numbers and letters, ages 4 to 9)

`/games/pet-star-rides.html`. The child rides a roller coaster, plane, train or car with a pet and taps the star the Captain asks for. The score counts stars and speed together. No lives, no countdown, and every ride gets at least a bronze medal.

**Pets:** only pets this child has can ride: the free ones (puppy, orange cat), those in opened packs, and one the avatar already wears. This is Jim's rule, because it gives the paid pets something to do, so this is the one game that asks `AvatarPacks.has()`. It never shows locked pets or mentions packs, because games don't sell.

## What is asked

A ride has six parts, each with its own target. Kinds of stars:

| | Ages 4–6 (`band_1`) | Ages 6–9 (`band_2`) | Ontario curriculum |
| --- | --- | --- | --- |
| Colours | 7 colours, shown | 10 colours, the question shows the word | Practice, no expectation claimed |
| Numbers | 1 to 10 | 11 to 50, with 12 against 21 | Kindergarten A6.3 (numbers to 20), Grade 1 Math B1.1 (to 50) |
| Letters | Capitals | A capital is asked, small letters float by | Kindergarten A2.1 (names of capital and small letters) |

The codes were read on the Ministry's site on 28 December 2026. This is our own matching, not reviewed by the Ministry.

## The score

`tally()` in `levels.js`. A right star is worth 10 points in first gear and 50 in fifth, and moves the speed up one step (three steps to a gear). A right star that gets away moves it down one step. A wrong star costs 10 points and a step and a half. At the end every second under a ride that never speeds up adds 5 points. Silver starts at 400, gold at 750. Before 28 December a missed star cost nothing, and Jim's children got nearly the same time with half the stars as with almost all.

Averages for the younger group (the older one scores about the same, in less time):

| Catches | Points | Time | Medal |
| --- | --- | --- | --- |
| Every star | 1,049 | 40 s | gold |
| 9 in 10 | 875 | 42 s | gold |
| 3 in 4 | 625 | 46 s | silver |
| Half | 231 | 59 s | bronze |
| Everything, right or wrong | 20 | 89 s | bronze |

## Files

- `games/pet-star-rides/words.js`: every line the Captain says and every fact Finley reads. **A changed text needs a new recording** (`docs/crab-voice.md`; the voice folder is `rides`).
- `levels.js`: targets, stars and speeds. `scene.js`: the canvas with the scenery, track, riders and stars. Colours that matter are drawn there and never in CSS. `RIDES` in it holds each vehicle's seats. `game.js`: the screens and the ride. `progress.js`: best scores and badges. `sound.js`: music, which gets quicker with speed.
- `node docs/pet-star-rides-source/check.js` tests 18,000 rides. `play.js` plays every ride with every kind of star in a real browser. `crab.py` makes the Captain's pictures.

## Saved on the device

`ck_petrides_progress`: sound, the last choices, what the Captain has explained (`told`), and `best["band_1.coaster.colour"] = {score, ms, at, fast}`, the ride with the best score (`fast` is the quickest time ever). `at` holds the time at the end of each part; the lilac dot on the progress bar uses it to show where the best ride was. Changing the distance or the speeds makes old scores unfair, so start new ids if you do. Play counts go in `crabcake_plays_v1` as `petrides`.

Badges: `ride_first`, `ride_colour`, `ride_number`, `ride_letter`, `ride_record`, `ride_top`, `ride_perfect`, `ride_all`, `ride_band_1`, `ride_band_2`. Names and emoji are in `progress.js` and `index.html`.

## Where Finley's facts come from

- Chain lift, gravity and the Russian ice slides: [Smithsonian](https://www.smithsonianmag.com/innovation/14-fun-facts-about-roller-coasters-180972920/)
- Wings: [NASA, K-4](https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-aerodynamics-grades-k-4/)
- Four nights from Toronto to Vancouver: [Seat 61](https://www.seat61.com/train-from-toronto-to-vancouver.htm)
- Tillers: [Motor Authority](https://www.motorauthority.com/news/1128145_the-first-cars-didn-t-have-steering-wheels-now-steering-wheels-have-capacitive-touch-sensors)
