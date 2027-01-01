# Captain Crabcake's voice and pop-ups

One voice reads every game: Captain Crabcake the crab. `js/crab.js` does all of it; its header lists the calls.

- **Recordings** are in `assets/crab-voice/<id>.mp3`. `lines.json` says which text each one belongs to. Texts are matched in lower case, without emoji, and with straight quotes.
- **New or changed text needs a new recording.** Without one the line is silent; the device's own voice is never used. In the browser console, `Crab.missing` lists the texts that had no recording.
- **Every line:** `node docs/crab-lines.js` (see its header) collects them from the games. When a game gets a new kind of line, add it there too.
- After changing `lines.json`, raise the `?v=` in `LINES_URL` in `js/crab.js`, and the `?v=` of `crab.js` in every game.
- **Pictures** are in `assets/clay/crab/<game>-{still,talk,cheer,silly}.webp`, made from `docs/crab-source/<game>-crab.png`. Children who ask for less motion get the still picture.
- He speaks up by himself after about 22 quiet seconds, and drops by with something silly or a joke about once a minute, only when nothing else is being said.

## Not saying the same thing twice

`Crab.line(name)` gives one of his lines and goes through the whole list before it repeats one. What he said is
remembered on the device (`crabcake_said_v1`, short numbers only), so a child who comes back tomorrow hears new ones first.

- `TALK` in `js/crab.js` has the lines for every game: `right`, `wrong`, `no` (short, right before a hint), `win`, `idle`, `joke` and more.
- `MORE` has the variations of each game. `hello`, `silly` and `right` work by themselves. Other names belong to that game:
  `Crab.line('show', W.LINES.show)` picks from the game's own text plus `MORE.band.show`. Show and say the same picked line.
- About one right answer in five goes by without a cheer, never two in a row, so that he does not get tiring.
- Instructions, questions and Finley's facts stay the same every time, because hearing them the same way helps children learn.
- To add a line: put it in `TALK` or `MORE`, record it into `assets/crab-voice/` and `lines.json`, raise `LINES_URL`, and run the offline build.

## Finley, the sidekick

Fun facts and explanations are read by Finley the fish, a small, brainy sidekick with his own voice, who calls the crab Captain. Pass
them to the crab's player as an object: `Crab.say(['Correct!', name, { fact: text }])`. The
sidekick then pops up in a free corner, thinks for a moment, reads the fact and leaves.

- Lines: `assets/sidekick-voice/lines.json` (text to file name) and `assets/sidekick-voice/<id>.mp3`.
- Pictures: `assets/clay/sidekick/still.webp`, `talk.webp` and `think.webp`, 360 by 360.
- `docs/crab-lines.js` lists the facts apart, under `facts-<game>`.
- `crabtalk` fires when the crab starts or stops talking. `voicetalk` does the same for both of
  them; the games use it to turn the music down.

Now and then, at most once a minute, the two have a word before a fact: the captain hands over
("Over to you, Finley!") or Finley starts with "Listen to this, Captain!". `Crab` does this by itself.

## Adding a game

1. Load `/js/crab.js` before the game's own script and call, once:

       Crab.setup({
         game: 'beach', muted: () => !soundOn, playing: () => screen === 'play', seat: '.crab-seat img',
         lines: { hello: 'Welcome to the beach shop!', silly: ['...', '...', '...'] },
         voice: 'beach' // its recordings: assets/crab-voice/beach/ and assets/sidekick-voice/beach/
       });

   The game keeps its recordings in its own two folders, each with a `lines.json` (`{"text": "file name"}`)
   and the clips, so two games never change the same list. After changing a list, add `v: 2` and so on.
   Leave `seat` out when the page does not show the crab itself.
   He looks for a free place himself, and his words stay hidden when they would cover a button. Put
   `data-crab-clear` on anything else he must keep off, such as a pot or a play area.
2. Call `Crab.hello()` at the start, `Crab.say(question)` for what is on the screen, `Crab.right()`,
   `Crab.wrong()` and `Crab.win()` for what happens, and `Crab.say([..., { fact: text }])` for
   explanations. The cheers and the silly talk of every game are already recorded.
3. Pictures: dress the crab for the game with Ludo editImage, starting from `docs/crab-source/crab-base.png`,
   and keep his eyes free. Save it as `docs/crab-source/<game>-crab.png`, at most 1024 by 1024 with a third
   of the height empty above him. Animate it three times with animateSprite (`frame_size` -9, `frames` 25,
   3 seconds): talking to you, cheering with a jump, and something silly. Save them, 360 by 360, as
   `assets/clay/crab/<game>-{still,talk,cheer,silly}.webp`.
4. Recordings: full sentences can go about 20 to a recording, with an empty line between them, and are
   then cut at the pauses. Single words run together in the captain's cheeky delivery, so read those with
   the delivery "raspy, cheerful, clear, reading a list slowly" and a full stop after each word. Check
   every clip with speech recognition; a short word can come out as a rude one (Sock did).
5. Add the game to `docs/crab-lines.js` and open it with `Crab.missing` in the console: it should stay empty.
