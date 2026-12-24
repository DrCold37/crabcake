# Bandstand Bop

`/games/bandstand-bop.html`, a music game for ages 4 to 8 (JK to Grade 2). Nothing has to be read: every question is spoken, and every sound can also be seen.

| Activity | What the child does | Ontario curriculum |
| --- | --- | --- |
| Drum Echo | Copy a rhythm of beats, half beats and rests on a drum | Music C1.2, C1.4, C1.5 (Grades 1 and 2); Kindergarten D25.1 |
| Mystery Music | Hear an instrument behind a curtain and name it; put two or three in order; hear two at once | Music C1.2 (timbre, Grades 1 and 2); Kindergarten D25.1 |
| High and Low | High like a bird or low like a bear; which is higher; match a tune to the picture of its shape | Music C1.2 (pitch and melodic contour), C1.5 (Grades 1 and 2); Kindergarten D25.1 |
| Fast and Slow | Turtle, dog or rabbit speed; is it speeding up or slowing down; fastest and slowest drum | Music C1.2 (tempo, Grades 1 and 2); Kindergarten D25.1 |
| Song Time | Play eight well-known songs on the coloured bars, one line at a time, then hear the whole song | Music C1.1, C1.5 (Grades 1 and 2); Kindergarten D25.4 |
| Tune Maker | Place notes and drum beats on a grid, then watch the tune played on stage | Music C1.3 (Grades 1 and 2, five-note scale); Kindergarten D25.3, D25.4 |

Music is strand C of *The Ontario Curriculum, Grades 1-8: The Arts* (2009). Kindergarten codes are from the 2026 Kindergarten curriculum: D25.1 explore the elements of music, D25.3 use imagination to create forms of art, D25.4 communicate ideas through music. We matched these ourselves, from school board copies of the documents; no teacher or the Ministry has reviewed them.

Each activity has levels 1-4 for ages 4-6 and 5-8 for ages 6-8. Two stars move the child up a level. After two wrong tries the answer glows. Tune Maker has no wrong answers.

## The child, the Captain and Finley

The child's own avatar is the musician: it hits the drum, plays, dances on the beat and stands on stage for its own tune. Captain Crabcake leads the band and asks the questions. Finley tells a fact after some answers in Mystery Music and at the end of every show. Words are in `words.js`; recordings are in `assets/crab-voice/band/` and `assets/sidekick-voice/band/`. A changed line needs a new recording (see `crab-voice.md`).

## In time and in tune

- Everything runs on the page clock (`performance.now()`). `sound.js` gives each note to the browser's audio clock ahead of time and takes off the output delay the browser reports, so a note is heard when its ball lights up.
- Taps use the time the finger touched the screen, not the time the page noticed.
- A copied rhythm is judged by the spaces between taps. Starting late or playing it a little fast or slow is fine, and ages 4-6 get more room. The usual delay of the child's device is learned and saved, which helps with Bluetooth speakers.
- Each instrument is one recording, sped up or slowed down for other notes. `SAMPLES` in `sound.js` holds the measured pitch of each file (MIDI number). **If a file is replaced, measure it again**, or the game is out of tune. If a file cannot load, a built-in tone plays instead.
- The xylophone, and the sounds for right and wrong, are made in code.

## Seeing the music

The eye button shows shadows behind the curtain and the height of each note. It turns itself on when the sound is off, so a child who can't hear can play every activity. Beats always show as rings, bounces and lit squares.

## Files

- `games/bandstand-bop/levels.js`: every question and song. Change content here. All songs are in the public domain.
- `games/bandstand-bop/words.js`: everything that is said.
- `games/bandstand-bop/sound.js`: instruments and timing. `player.js`: the avatar as musician. `game.js`: the activities. `progress.js`: saved progress and badges.
- It borrows `games/shape-train/clay-shapes.js` for its clay stars.
- Raise the `?v=` numbers when a file changes, because the service worker keeps old copies.

## Saved on the device

- `ck_bandstandbop_progress`: levels finished in each age group, sound and eye switches, learned tap delay, saved tunes.
- Shared keys: `ck_band`, `crabcake_badges_v1`, `crabcake_plays_v1` (under `bandstandbop`) and `crabcake_days_v1`.

## Badges, for the home page list

```js
bb_first:{game:'bandstandbop',em:'🥁',name:'First Beat',desc:'Finish your first show at the Bandstand',hint:'Finish any show'},
bb_echo:{game:'bandstandbop',em:'👏',name:'Rhythm Star',desc:'Get 3 stars at Drum Echo',hint:'3 stars at Drum Echo'},
bb_who:{game:'bandstandbop',em:'👂',name:'Super Ears',desc:'Get 3 stars at Mystery Music',hint:'3 stars at Mystery Music'},
bb_high:{game:'bandstandbop',em:'🐦',name:'High and Low Hero',desc:'Get 3 stars at High and Low',hint:'3 stars at High and Low'},
bb_fast:{game:'bandstandbop',em:'🐢',name:'Tempo Champ',desc:'Get 3 stars at Fast and Slow',hint:'3 stars at Fast and Slow'},
bb_song:{game:'bandstandbop',em:'🎹',name:'Song Star',desc:'Get 3 stars at Song Time',hint:'3 stars at Song Time'},
bb_tune:{game:'bandstandbop',em:'🎼',name:'Composer',desc:'Play your own tune for the crowd',hint:'Play a tune you made'},
bb_perfect:{game:'bandstandbop',em:'💎',name:'Perfect Show',desc:'Finish a show with no mistakes',hint:'No mistakes in a show'},
bb_repeat:{game:'bandstandbop',em:'🎫',name:'Encore',desc:'Finish 10 shows',hint:'Finish 10 shows'},
bb_band_1:{game:'bandstandbop',em:'🥉',name:'Ages 4–6 Musician',desc:'Finish every level for Ages 4–6 at the Bandstand',hint:'All 4–6 levels'},
bb_band_2:{game:'bandstandbop',em:'🥈',name:'Ages 6–8 Musician',desc:'Finish every level for Ages 6–8 at the Bandstand',hint:'All 6–8 levels'},
```
