# The grown-ups' pages and search

`/learn/` lists every game for parents and teachers. Each game has a page (`/learn/pizza-pier`), and so does each grade (`/learn/grade-2`), with the Ontario expectation codes. Children never pass through them: the games open straight away.

- All the words are in `docs/learn-source/games.py`. Then run `python3 docs/learn-source/build.py`. It writes `learn/*.html`, `sitemap.xml`, and the title, description and address at the top of each game page. Don't edit those by hand.
- **The note under each game:** `build.py` also writes a short "For grown-ups" note at the end of each game page (what it teaches, a few codes, a link to its `/learn/` page). `css/grown-ups.css` and `js/grown-ups.js` put it right below the start screen, so nothing in the game moves, and hide it during play. Where it goes is in `NOTE_PLACE` in `build.py`. After running it, also run `node docs/offline-source/build.js`.
- Each game page has one `<h1>`, the name of the game. Later screens use `<h2>`.
- **A new game** needs an entry in `games.py`, a place for its note in `NOTE_PLACE` in `build.py`, a cover at `assets/clay/game-<slug>.webp`, and a link in the "What each game teaches" list in `index.html`.
- **Codes:** each one was read on the Ministry's site (dcp.edu.gov.on.ca) on 2026-12-24. Add one only after reading it there, and only if the game really has children do it. The site needs a real browser; simple page readers get an empty page. The wording is ours, not the official text.
- The printable activities (`/learn/printables`) are explained in `docs/printables.md`.
- Kindergarten codes are from the 2026 curriculum. `data/ontario-*.json` still holds the 2016 ones and a few Grade 1 to 4 codes that don't match their text (science C2.3 in Grade 1, C2.2 in Grade 3, and C2.1 and C2.2 in Grade 4). Children never see those.
- The host sends `/page.html` to `/page`, so canonical addresses and the sitemap use the short form.
