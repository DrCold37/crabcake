# Snow Day (winter science, ages 4 to 8)

`/games/snow-day.html`. Two age groups, `band_1` (4–6) and `band_2` (6–8), with four levels in each activity. No lives and no countdown. A second mistake in a row lights up the right answer.

| Activity | What children do | Ontario curriculum, Science and Technology 2022 |
| --- | --- | --- |
| Bundle Up | Dress their avatar for snow, wind, rain or heat | Grade 1, E2.6 (how people get ready for the seasons), E2.4 |
| Sled Run | Steer the toboggan into the right thing, or the coldest number | Grade 1, E2.4 and E2.6 |
| Freeze or Melt | Use cold and heat, tell solids from liquids, predict from a thermometer | Grade 2, C2.1 to C2.4 (solids and liquids, water changing state) |
| Winter Animals | Rest, fly south or stay awake: what 14 animals do | Grade 1, E2.5 (how living things change with the seasons) |
| How Cold Is It? | Compare, set and read a thermometer, −20 to 30 °C | Grade 1, E2.4 |
| Snowflake Maker | Six matching arms: finish the pattern, then make one | Early practice with symmetry; no science expectation claimed |

Ages 4–5 (Kindergarten) is early practice. This is our own matching, not reviewed by the Ministry.

## Files

- `games/snow-day/words.js`: every line Captain Crabcake says and every fact Finley reads. **A changed text needs a new recording** (`docs/crab-voice.md`; the game's voice folder is `snow`).
- `levels.js`: what each round asks. `node docs/snow-day-source/check.js lines.json` tests 1,500 rounds of every level and writes out all the lines.
- `scene.js`: weather, thermometer, snowflakes, snow friend and the avatar's clothes. `game.js`: the six activities. `progress.js`: levels and badges. `sound.js`: sounds and music.
- `docs/snow-day-source/play.js` plays all the levels in a real browser. `cells.py` cuts a picture sheet into single pictures. `clothes.py` cut the winter clothes for the avatar.
- `assets/avatar/*-sd-*.webp` are clothes only this game uses. `scene.js` adds them to the avatar's catalogue while the game is open; they are not in the avatar creator.
- Some animals come from `assets/clay/habitat/`, and the spring and beach backgrounds from Habitat Heroes and Sand Dollar Shop.

## Saved on the device

`ck_snowday_progress`: finished levels, sound, the snow friend's parts (`stage`, `friend`) and the last eight snowflakes (`flakes`), which fall on the start screen. Play counts go in `crabcake_plays_v1` as `snowday`.

Badges: `snow_first`, `snow_bundle`, `snow_sled`, `snow_melt`, `snow_animals`, `snow_thermo`, `snow_flake`, `snow_friend`, `snow_perfect`, `snow_band_1`, `snow_band_2`. Names and emoji are in `progress.js`.
