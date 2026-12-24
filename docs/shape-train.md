# Shape Train

`/games/shape-train.html`, for ages 4 to 8 (JK to Grade 2). Nothing has to be read: every instruction and every shape is spoken.

| Station | What the child does | Ontario Mathematics 2020 |
| --- | --- | --- |
| Pattern Train | Finish or repair a pattern, copy it with new shapes, grow and shrink towers | C1.1, C1.2, C1.3 |
| Cargo Sort | Sort by colour, size, shape, number of sides, and solids | E1.1 |
| Shape Builder | Build pictures from shapes, then fill whole outlines | E1.2 (Grade 2) |
| Mirror Match | Copy one half onto the other | E1.3 (Grade 1), E1.1 (Grade 2) |

Each station has levels 1-4 for ages 4-6 and 5-8 for ages 6-8, with five puzzles a level. Two stars move the child up a level. After two wrong tries the answer glows.

## Files

- `games/shape-train/levels.js`: every puzzle. Change content here.
- `games/shape-train/clay-shapes.js`: draws exact clay shapes in any colour, size and turn. It has no other dependencies, so other games can use it.
- `games/shape-train/audio.js`: `assets/shape-train/sounds.mp3` holds all the voice and sound clips one after another. `TIMES` gives start and length in seconds.
- `games/shape-train/progress.js`: saved progress and badges.
- Raise the `?v=` numbers when a file changes, because the service worker keeps old copies.

## Saved on the device

- `ck_shapetrain_progress`: levels finished in each age group, and the sound and music switches.
- Shared keys: `ck_band`, `crabcake_badges_v1`, `crabcake_plays_v1` (under `shapetrain`) and `crabcake_days_v1`.

## Badges, for the home page list

```js
st_first:{game:'shapetrain',em:'🚂',name:'All Aboard',desc:'Finish your first station on the Shape Train',hint:'Finish any station'},
st_pattern:{game:'shapetrain',em:'🔁',name:'Pattern Pro',desc:'Get 3 stars at Pattern Train',hint:'3 stars at Pattern Train'},
st_sort:{game:'shapetrain',em:'📦',name:'Super Sorter',desc:'Get 3 stars at Cargo Sort',hint:'3 stars at Cargo Sort'},
st_build:{game:'shapetrain',em:'🧱',name:'Shape Builder',desc:'Get 3 stars at Shape Builder',hint:'3 stars at Shape Builder'},
st_mirror:{game:'shapetrain',em:'🦋',name:'Mirror Master',desc:'Get 3 stars at Mirror Match',hint:'3 stars at Mirror Match'},
st_perfect:{game:'shapetrain',em:'💎',name:'Perfect Trip',desc:'Finish a station with no mistakes',hint:'No mistakes at a station'},
st_repeat:{game:'shapetrain',em:'🎟️',name:'Season Ticket',desc:'Finish 10 stations',hint:'Finish 10 stations'},
st_band_1:{game:'shapetrain',em:'🥉',name:'Ages 4–6 Conductor',desc:'Finish every level for Ages 4–6 on the Shape Train',hint:'All 4–6 levels'},
st_band_2:{game:'shapetrain',em:'🥈',name:'Ages 6–8 Conductor',desc:'Finish every level for Ages 6–8 on the Shape Train',hint:'All 6–8 levels'},
```
