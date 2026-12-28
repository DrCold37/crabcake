# Printable activity pages

`/learn/printables` lists 23 activities for grown-ups to print: colouring, tracing and math. Each is a PDF in `printables/`, with a small picture for the web page in `printables/small/`.

- **Titles, descriptions and Ontario codes:** `docs/printables-source/sheets.json`. Add a code only after reading it on the Ministry's site (see `learn-pages.md`), and only if the page really practises it.
- **What is on each page:** `docs/printables-source/build.js`. The look is in `sheets.css`. Answers are worked out by the script, never typed in, except the examples of two ways to pay in Beach Shop Money.
- **After any change,** run both, in this order, from the repository root:
  1. `node docs/printables-source/build.js` (needs Playwright; it says DOES NOT FIT if something runs off a page)
  2. `python3 docs/learn-source/build.py` (gives changed files a new `?v=`, so nobody gets an old copy)
  Then print or look at the changed pages.
- **A new activity:** add it to `sheets.json` and, unless it is a colouring page, a function with the same id to `DRAW` in `build.js`.
- **Letter shapes:** `strokes.json` is a copy of the shapes in the tracing game. If the game's shapes change, copy them again.
- **Pictures:** `trace.py` turns a black and white drawing into clean outlines in `art/`. The drawings came from Ludo's `editImage`: put the clay characters on a white 1080 × 1440 page and ask for a "children's printable colouring book page: pure black outlines on pure white paper, thick clean even lines, no solid black areas except the pupils". Check each one for odd shapes. `RUB_OUT` in `trace.py` removes small ones.
- Pages are Letter size, black and white, with the text at 13 points or larger apart from the bottom line.
- **Colouring on screen:** My Scrapbook uses the same colouring pictures. After adding or changing one, run `python3 docs/scrapbook-source/pages.py` too (see `scrapbook.md`).
