# Space Crab

A solar system game for ages 6 to 10, at `/games/space-crab.html`. The child's avatar flies a clay rocket to ten places (the Sun, the eight planets and the Moon), tries something out at each one, answers a question and gets a sticker.

## The files
- `games/space-crab.js`: the map, visits, stickers, planet order, mystery planet, badges and saving.
- `games/space-crab-play.js`: the flight and the ten things to try, drawn on a canvas. Each one also has big buttons, so it works without dragging, and with a keyboard.
- `data/space-crab.json`: every word. Option 0 is always the right answer; the game shuffles them.
- `assets/clay/space/`: art and sounds. `docs/space-source/` has the scripts that made the Earth map, the small sounds and the cover.

## What to try at each place
Sun: find strong and weak sunlight. Mercury: race Earth around the Sun and count. Venus: wipe the clouds away. Earth: turn it to make day and night in Canada. Moon: jump high. Mars: drive a rover to find ice. Jupiter: fit 11 Earths across. Saturn: build the rings. Uranus: tip it over. Neptune: make the wind blow.

## Changing words
A changed line needs a new recording, or it stays silent. See `docs/crab-voice.md`. The Captain reads everything except `story`, `done`, `why` and `extra`, which Finley reads. "Uranus" was recorded from the spelling "Yoorunus". After a change to the JSON, raise its `?v=` in `space-crab.js`.

## Saved on the device
`crabcake_sx_progress_v1` (stickers, stars, rocket trail), `crabcake_sx_sound_v1`, and the shared badges and plays (`spacecrab`).

Badges: `sx_first` Blast Off, `sx_moon` Moon Jumper, `sx_all` Solar System Star, `sx_order` Planet Parade, `sx_mystery` Planet Detective, `sx_dust` Star Catcher.

## Curriculum
No curriculum logo. In Ontario the solar system is a Grade 6 topic, which is older than this site. Two parts touch younger grades: day and night (Grade 1, daily and seasonal changes) and the Moon reflecting light (Grade 4, light and sound). That was matched from public summaries, not from the Ministry's own pages.

## Pictures that must stay true
- The Earth is a real map (Natural Earth, public domain), shaped as clay by `make-earth.py`. Never swap it for a generated one.
- Sizes and distances are not to scale, except where a game is about size: 11 Earths across Jupiter.
- Uranus's rings really go around its middle, so they stand up when it lies on its side.

## Where the facts come from
Checked on 2026-12-24 with NASA Space Place (spaceplace.nasa.gov), NASA Science (science.nasa.gov/solar-system), the Canadian Space Agency (asc-csa.gc.ca) and the Natural History Museum (nhm.ac.uk). These can change, so look again each year: Saturn's number of moons (274 in 2025; the game says "more than 200"), "only one spacecraft has visited Uranus", "no person has been to Mars yet".
