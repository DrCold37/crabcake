# Crabcake's voice and pop-ups

One voice reads every game: Crabcake the crab. `js/crab.js` does all of it; its header lists the calls.

- **Recordings** are in `assets/crab-voice/<id>.mp3`. `lines.json` says which text each one belongs to. Texts are matched in lower case, without emoji, and with straight quotes.
- **New or changed text needs a new recording.** Without one the line is silent; the device's own voice is never used. In the browser console, `Crab.missing` lists the texts that had no recording.
- **Every line:** `node docs/crab-lines.js` (see its header) collects them from the games. When a game gets a new kind of line, add it there too.
- After changing `lines.json`, raise the `?v=` in `LINES_URL` in `js/crab.js`, and the `?v=` of `crab.js` in every game.
- **Pictures** are in `assets/clay/crab/<game>-{still,talk,cheer,silly}.webp`, made from `docs/crab-source/<game>-crab.png`. Children who ask for less motion get the still picture.
- He speaks up by himself after about 22 quiet seconds, and drops by with something silly about once a minute, only when nothing else is being said.

## The sidekick

Fun facts and explanations are read by a small, brainy sidekick with a voice of its own. Pass
them to the crab's player as an object: `Crab.say(['Correct!', name, { fact: text }])`. The
sidekick then pops up in a free corner, thinks for a moment, reads the fact and leaves.

- Lines: `assets/sidekick-voice/lines.json` (text to file name) and `assets/sidekick-voice/<id>.mp3`.
- Pictures: `assets/clay/sidekick/still.webp`, `talk.webp` and `think.webp`, 360 by 360.
- `docs/crab-lines.js` lists the facts apart, under `facts-<game>`.
- `crabtalk` fires when the crab starts or stops talking. `voicetalk` does the same for both of
  them; the games use it to turn the music down.
