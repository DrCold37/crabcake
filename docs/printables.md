# Printable activity pages

`/learn/printables` lists 53 activities for grown-ups to print: colouring, tracing, math, reading and writing with French, and science with Canada. Each is a PDF in `printables/`, with a small picture for the web page in `printables/small/`.

- **Titles, descriptions and Ontario codes:** `docs/printables-source/sheets.json`. Add a code only after reading it on the Ministry's site (see `learn-pages.md`), and only if the page really practises it.
- **What is on each page:** `docs/printables-source/build.js`. The look is in `sheets.css`. Answers are worked out by the script, never typed in, except the examples of two ways to pay in Beach Shop Money.
- **After any change,** run both, in this order, from the repository root:
  1. `node docs/printables-source/build.js` (needs Playwright; it says DOES NOT FIT if something runs off a page)
  2. `python3 docs/learn-source/build.py` (gives changed files a new `?v=`, so nobody gets an old copy)
  Then print or look at the changed pages.
- **A new activity:** add it to `sheets.json` and, unless it is a colouring page, a function with the same id to `DRAW` in `build.js`.
- **A new group:** add it to `SHEET_GROUPS` in `docs/learn-source/build.py`, and to the two lists at the end of `build.js` (all pages, and answers).
- **Map of Canada:** the outlines and capitals come from `data/canada-map.json`, the same data as Canada Quest.
- **Letter shapes:** `strokes.json` is a copy of the shapes in the tracing game. If the game's shapes change, copy them again.
- **Pictures:** `trace.py` turns a black and white drawing into clean outlines in `art/`. The drawings came from Ludo's `editImage`: put the clay characters on a white 1080 × 1440 page and ask for a "children's printable colouring book page: pure black outlines on pure white paper, thick clean even lines, no solid black areas except the pupils". Check each one for odd shapes. `RUB_OUT` in `trace.py` removes small ones. The drawings themselves are not in the repository. A page with a coloured patch goes in `COLOURED`, which turns the colour white. `pattern.py` draws the Seashell Pattern with code.
- Pages are Letter size, black and white, with the text at 13 points or larger apart from the bottom line.
- **Colouring on screen:** My Scrapbook uses the same colouring pictures. After adding or changing one, run `python3 docs/scrapbook-source/pages.py` too (see `scrapbook.md`).
