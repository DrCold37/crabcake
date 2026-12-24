# Bonjour, Crabcake!

`/games/bonjour-crabcake.html`, a first French game for ages 8 to 10. In Ontario, Core French starts in Grade 4. The child visits a French-speaking village with Margot, a puffin who speaks only French. Captain Crabcake reads the English and Finley reads the facts.

## What the child does

Eight places, in any order: **le quai** (greetings), **les bateaux** (numbers 1 to 20), **l'atelier** (colours), **la ferme** (animals), **le marché** (food), **l'école** (school things), **la colline** (winter and weather), **la maison** (family). Each has five short parts:

1. Tap cards to hear the words.
2. Hear a word and tap what it means. A missed word comes back once.
3. Match words to pictures.
4. Put a sentence together.
5. Margot asks something; pick the answer that fits.

Up to two mistakes gives three stars, up to six gives two. **Le café** is open from the start: Margot orders ("Deux pommes, s'il te plaît.") and the child fills the plate. **My French words** keeps every word met so far. "Slowly" plays any French again at 70% speed. With the sound off, Margot's words are shown instead, so every part still works.

*Le* is blue and *la* is pink everywhere, so gender is learned with the word. Words are Canadian: tuque, mitaines, foulard, bleuet, gomme à effacer.

## Curriculum

Ontario Core French, Grade 4: Listening (A), Speaking (B, as listen and repeat) and Reading (C), with these topics: greetings, age and numbers, classroom things, family, animals, food, weather. We matched the topics ourselves from public outlines of *The Ontario Curriculum: French as a Second Language* (2013). The exact expectation wording has not been checked line by line, and no teacher or the Ministry has reviewed the game.

## Changing words

Everything is in `data/bonjour.json`. In `talk`, the first answer is always the right one; the game shuffles them. Captain lines are in `talk`, `intro` and the English of `build` and `talk`.

**A changed line needs a new recording**, or it is silent. In the console, `BonjourMissing` lists French without one and `Crab.missing` lists English without one. Both should stay empty.

- Margot: `assets/bonjour/voice/`, looked up by text in `voice.json`. `docs/bonjour-source/voice.py` packs new lines, cuts the recordings and checks them. The voice is cloned with Ludo createSpeech from `docs/bonjour-source/voice-sample.mp3`, with the delivery "clear, friendly, reading a word list slowly".
- Captain and Finley: `assets/crab-voice/bonjour/` and `assets/sidekick-voice/bonjour/`. See `crab-voice.md`.
- Raise the `?v=` numbers when a file changes, because the service worker keeps old copies.

## What is not checked

Every recording was compared with its text by two speech recognizers. That shows the right words can be understood. It says nothing about the accent or how natural it sounds. **A French speaker, best a Canadian one, should listen to all of Margot's lines** before the game is called finished.

## Pictures

`docs/bonjour-source/margot.png` is Margot; `cut.py` cuts a sheet of clay objects into pictures. Made with Ludo in the Clay Town style.

## Saved on the device

- `crabcake_bj_progress_v1`: stars for each place and the café. `crabcake_bj_sound_v1`: sound on or off.
- Shared keys: `crabcake_badges_v1`, `crabcake_plays_v1` (under `bonjour`), `crabcake_days_v1`.

## Badges, for the home page list

```js
bj_first:{game:'bonjour',em:'👋',name:'Bonjour!',desc:'Finish your first French place',hint:'Finish any place'},
bj_perfect:{game:'bonjour',em:'👂',name:'Sharp Listener',desc:'Finish a French place with no mistakes',hint:'No mistakes in one place'},
bj_cafe:{game:'bonjour',em:'🍪',name:'Café Star',desc:'Get three stars in the French café',hint:'3 stars at the café'},
bj_all:{game:'bonjour',em:'⚜️',name:'French Explorer',desc:'Visit all eight places in the French village',hint:'Visit all 8 places'},
```
