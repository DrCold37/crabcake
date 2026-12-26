# Playing offline

Families save single games on `/offline`. Without internet, any page that can't load shows `offline.html` with only the saved games. Nothing big is downloaded until somebody taps Save.

## After changing a game or a shared file

Run `node docs/offline-source/build.js` and commit `data/offline/`. It lists every file each game needs, with a fingerprint. **If you skip it, saved games keep the old version**, and new files are missing without internet. It needs Playwright, because it collects each game's lines with `docs/crab-lines.js`. `REPORT=1` shows which files of a folder were left out.

A new game is picked up from its card in `index.html`. If its lines are in the shared voice folder, add it to `SHARED_VOICE` in the script. If other games borrow from its picture folder, add it to `WHOLE`.

## How it works

- `js/offline-store.js`: saving, removing and updating, used by the page and by `sw.js`. Shared files are stored once.
- `js/offline.js`, `css/offline.css`, `offline.html`: the page. The service worker shows it under other addresses, so its links start with a slash.
- `sw.js`: a saved game always runs from its saved copy, also with internet. Changes come in quietly for the next time it opens, if they are under 3 MB; bigger ones wait for the Update button. Other pages come from the internet; after 6 seconds of silence the offline page opens (never on the shop and code pages).
- Safari asks for sound in pieces, so `sw.js` answers with status 206 and the piece it wants. A whole file stays silent.
- Requests with `?save=` skip the service worker.
- Keep the cache names. A new `CACHE_NAME` reloads open pages in the middle of a game; new `crabcake-saved-*` names lose everybody's saved games.
- On an iPhone, the home screen icon and Safari can keep separate storage, so the page asks families to save inside the icon version.
