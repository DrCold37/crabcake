# Story Shell

`/games/story-shell.html`, a storytelling game for ages 5 to 9 (Senior Kindergarten to Grade 3). Everything is read aloud, and the child's own avatar is in every story they make.

| Activity | What the child does | Ontario curriculum |
| --- | --- | --- |
| Make a Story | Choose a beginning, a friend, a place, a visitor, a problem, a solution, an ending and a title. The Captain reads the finished picture book aloud. | Language D1.2 (developing ideas), D1.4 (organizing content), Grades 1 to 3 |
| Mixed-Up Stories | Put 3, 4 or 6 picture pages in order | Language C3.3 (sequencing information in texts), Grades 1 to 3 |
| What Comes Next? | Choose the page that fits, with a clue after a wrong try | Language C2.3 (making and checking predictions), Grades 1 to 3; Kindergarten A3.5 (predicting) |
| My Bookshelf | Hear any saved story again | |

Language codes are from *The Ontario Curriculum, Grades 1-8: Language* (2023); the Kindergarten code is from the 2026 Kindergarten curriculum. We matched these ourselves from summaries by other organizations, because the official pages could not be opened. No teacher or the Ministry has reviewed them.

## Ages

| | 5-6 (`band_1`) | 6-8 (`band_2`) | 8-9 (`band_3`) |
| --- | --- | --- | --- |
| Make a Story | 6 choices, 6 short pages | 8 choices, 7 pages, more words | the same, with one more sentence |
| Mixed-Up Stories | 3 pages | 4 pages, well-known tales | 6 pages |
| What Comes Next? | everyday things | reasons | feelings and solving problems |

## Stories are built from whole sentences

`words.js` holds every piece. A page is made of complete recorded sentences, so nothing is ever glued together in the middle of a sentence, and there is no typing: a story can't contain a name or anything unsuitable. Two rules for a new piece:

1. It must make a kind, sensible story with **every** other piece. The visitor is therefore called "your new friend" after the first page, and never "he" or "she".
2. Solutions belong to one problem (`fixes`), so each one really solves it.

A new or changed text needs a new recording (see `crab-voice.md`). `ShellWords.all()` lists every text; recordings are in `assets/crab-voice/story/` and `assets/sidekick-voice/story/`.

## Files

- `words.js`: all texts, the tales and the puzzles. `scene.js`: draws the page of a made story from separate pictures. `game.js`: the activities. `progress.js`: saved stories, stars and badges. `sound.js`: short sounds and music.
- Pictures are in `assets/story-shell/`: `places`, `friends`, `visitors` (with `-sad` and moving `-move` versions), `things`, `tales/<story>-<page>` and `next/<puzzle>-<0 to 3>` (0 is the start, 1 is the right answer).
- It borrows `games/shape-train/clay-shapes.js` for its clay stars and hearts.
- Raise the `?v=` numbers when a file changes, because the service worker keeps old copies.

## Saved on the device

- `ck_storyshell_progress`: sound switch, up to 24 made stories (only the ids of the pieces), stars. Add it to `TRANSFER_KEYS` in `index.html`.
- Shared keys: `ck_band`, `crabcake_badges_v1`, `crabcake_plays_v1` (under `storyshell`) and `crabcake_days_v1`.

## Badges, for the home page list

```js
ss_first:{game:'storyshell',em:'📖',name:'First Story',desc:'Make your first story in the Story Shell',hint:'Make a story'},
ss_author:{game:'storyshell',em:'✍️',name:'Author',desc:'Make 5 stories',hint:'Make 5 stories'},
ss_cast:{game:'storyshell',em:'🐾',name:'Friends of the Shell',desc:'Tell a story with each of the 8 friends',hint:'Use all 8 friends'},
ss_places:{game:'storyshell',em:'🗺️',name:'Story Traveller',desc:'Set a story in each of the 8 places',hint:'Visit all 8 places'},
ss_order:{game:'storyshell',em:'🧩',name:'Story Fixer',desc:'Put 4 mixed-up stories in order',hint:'Fix 4 stories'},
ss_perfect:{game:'storyshell',em:'💎',name:'Perfect Pages',desc:'Put a story in order on the first try',hint:'No mistakes in a mixed-up story'},
ss_next:{game:'storyshell',em:'🔮',name:'Good Guesser',desc:'Get 3 stars at What Comes Next?',hint:'3 stars at What Comes Next?'},
ss_band_1:{game:'storyshell',em:'🥉',name:'Ages 5–6 Storyteller',desc:'Finish everything for Ages 5–6 in the Story Shell',hint:'A story, all 4 mixed-up stories and 3 stars'},
ss_band_2:{game:'storyshell',em:'🥈',name:'Ages 6–8 Storyteller',desc:'Finish everything for Ages 6–8 in the Story Shell',hint:'A story, all 4 mixed-up stories and 3 stars'},
ss_band_3:{game:'storyshell',em:'🥇',name:'Ages 8–9 Storyteller',desc:'Finish everything for Ages 8–9 in the Story Shell',hint:'A story, all 4 mixed-up stories and 3 stars'},
```
