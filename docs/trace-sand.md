# Trace in the Sand (letters and numbers, ages 4 to 6)

`/games/trace-sand.html`. Big letters, small letters and the numbers 0 to 10. No lives, no clock and nothing counts as wrong.

1. The Captain says the letter and walks along it, stroke by stroke. A finger on the sand skips this.
2. The child traces it with arrows and a spoken word for each stroke ("Around the bump!"). The water stays neatly on the letter.
3. The child traces it again without arrows. This time their own line stays in the sand.
4. The letter turns into clay, with a word that starts with it, or shells to count. After five, Finley reads a fact.

| What children do | Ontario curriculum |
| --- | --- |
| Name big and small letters, in any order | Kindergarten 2026 A2.1; Grade 1 Language B2.2 |
| Write letters with the usual strokes | Kindergarten 2026 A2.2; Grade 1 Language B2.2 |
| Write numbers (0 to 10; the expectation goes to 20) | Kindergarten 2026 A6.3 |

The codes were read on dcp.edu.gov.on.ca on 2026-12-28. This is our own matching, not reviewed by the Ministry. Schools teach slightly different letter shapes and stroke orders; ours are plain printed letters, top to bottom.

## Files (`games/trace-sand/`)

- `strokes.js`: every letter as strokes in writing order, on a page where 0 is the top line, 50 the dashed line and 100 the bottom line. `say` picks the spoken words for that stroke. The printable pages use the same shapes.
- `words.js`: every line the Captain says and every fact Finley reads. **A changed text needs a new recording** (`docs/crab-voice.md`; the voice folder is `trace`).
- `sand.js`: the tray. Shows the way and follows the finger. Small screens are more forgiving (`reach`).
- `game.js`: the order of things. `progress.js`: saving and badges. `sound.js`: sounds and quiet music.
- `docs/trace-sand-source/play.js` traces every letter and number with a wobbly finger, in both rounds. Run it after any change to `strokes.js` or `sand.js`.
- `docs/trace-sand-source/crab.py` made the Captain's beach hat pictures from `docs/crab-source/trace-crab.png`.

## Saved on the device

`ck_trace_progress`: what is traced, the last chosen set and sound. Five letters or numbers count as one play, `tracesand` in `crabcake_plays_v1`.

Badges: `trace_first`, `trace_ten`, `trace_big`, `trace_small`, `trace_number`, `trace_all`. Names and emoji are in `progress.js` and `index.html`.
