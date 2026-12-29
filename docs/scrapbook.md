# My Scrapbook (drawing and colouring, ages 4 to 10)

`/games/scrapbook.html`. A blank page, a story page with lines, or one of the 21 colouring pages from the printables. No score, and nothing counts as wrong. It isn't matched to the curriculum, so it has no CA mark.

`/games/scrapbook?page=three-kittens` opens that colouring page. The printables page links here with "Colour on screen".

## Files (`games/scrapbook/`)

- `paper.js`: the drawing page. Four layers: paint, printed lines (also those of a story page), stickers and words, and `flat`, a hidden half-size copy with one plain number per colour. The paint bucket reads `flat`, so the grain of a crayon never stops the paint. Paint goes a little way under the printed lines, so no white edge shows.
- `game.js`: the shelf, the tools and the windows. `style.css` has three layouts: wide, upright, and phones on their side.
- `store.js`: keeps the pages in the browser (IndexedDB `crabcake_scrapbook`).
- `progress.js`: badges and settings. `sound.js`: sounds and quiet music. `stickers.js`: which pictures are stickers; all of them come from other games. The child's own avatar and pet are added in `game.js`.
- `words.js`: every line the Captain says and every fact Finley reads. **A changed text needs a new recording** (`docs/crab-voice.md`; the voice folder is `scrap`).
- `pages.js` is made by `docs/scrapbook-source/pages.py`.

## A new colouring page

1. Add it to the printables first (`docs/printables.md`).
2. Run `python3 docs/scrapbook-source/pages.py`.
3. Add its spoken line to `PAGES` in `words.js`, and record it.
4. Raise the `?v=` of `pages.js` and `words.js`, and run `docs/learn-source/build.py`, then `docs/offline-source/build.js`.
5. Try the paint bucket on it. A gap in a line lets the paint run out.

## Saved on the device

- The pictures and typed words are in IndexedDB, only in this browser. They are never sent anywhere. They are too big for the badge transfer code, so they do not move to another device. Safari may clear them when the site isn't visited for a week, unless it is on the home screen, so children can also print a page or save it as a picture.
- `ck_scrapbook_progress`: which tools, stickers and colouring pages were used, and sound. A page finished for the first time counts as one play, `scrapbook` in `crabcake_plays_v1`.

Badges: `scrap_first`, `scrap_five`, `scrap_blank`, `scrap_colour`, `scrap_sticker`, `scrap_tools`. Names and emoji are in `progress.js` and `index.html`.
