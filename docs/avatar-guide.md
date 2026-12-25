# Show a child's avatar in a page or game

One file draws every avatar: `/crabcake-avatar.js`. Children make theirs on `/avatar.html`. It is saved on their device as `crabcake_avatar_v1`, and avatars from the old creator are carried over when they are read.

```html
<script src="/crabcake-avatar.js?v=15" defer></script>
```

Use the same `?v=` as `avatar.html`, because the service worker keeps old copies. Everything works before a child has made an avatar: they get the starter kid.

## The avatar plays along (every game)

Jim's rule: children bring their avatar with them into every game. The avatar **is the player**.

1. **Does someone in the game move or act?** Then that someone is the avatar: the diver, the train driver, the detective on the map. Lend it what the job needs with `gear`.
2. **Is it a quiet game of questions?** Then the avatar stands beside the play area and reacts: it cheers for a right answer, and after a wrong one it says "oops" and nods to try again. It is never sad and never blamed.
3. **It keeps one spot of its own**, away from anything a child has to tap. Captain Crabcake and Finley take turns in another spot; they stay off the avatar because it has `data-crab-clear`.
4. **On phones** it can be small (90 to 120px tall) but it is not left out. It shrinks by itself while the Captain or Finley talks.
5. **No avatar yet?** A friendly guest plays, and the start screen invites the child to make their own.

```html
<script src="/crabcake-avatar.js?v=15"></script>
<script src="/js/crab.js?v=4"></script>
<script src="/js/buddy.js?v=1"></script>
```

```js
Buddy.setup({
  at: '#buddy',                     // your own element with a width and height; or place: 'br' / 'bl' for a screen corner
  gear: { hat: 'chefhat' },         // optional loan: hat, held, face, feet. A child's own hat stays on
  start: '#startBtn'                // optional: puts the "You're playing!" card after this element
});
```

If the game calls `Crab.right()`, `Crab.wrong()`, `Crab.win()` and `Crab.hello()`, the avatar reacts by itself. If it speaks its own feedback, call `Buddy.right()`, `Buddy.wrong()`, `Buddy.win()` and `Buddy.hello()`. Do not do both.

For results and end screens, put `<div class="ck-buddy-end" id="buddyEnd"></div>` in the screen, call `Buddy.at('#buddyEnd')` when it opens and `Buddy.at()` when play goes on. `.ck-buddy-row` around it and a picture stands them side by side.

Things to lend that fit every child: hats `chefhat`, `witch`, `traincap`, `detectivecap`, `firehelmet`, `helmet`, `hardhat`, `piratehat` and the rest of the creator's hats; face `goggles`, `snorkel`; feet `flippers`; held `wand`, `paintbrush`, `magnifier`, `icecream`, `balloon`.

`Buddy.play('stir', 3)` plays any move below, then goes back to idle. `Buddy.gear({ held: 'wand' })` changes the loan during play. `Buddy.show(false)` hides it, for example on menus (or pass `hidden: true` to start hidden). `Buddy.card('#startBtn')` adds only the card. With `place`, set `--buddy-h`, `--buddy-bottom`, `--buddy-side` and `--buddy-z` in CSS. Tapping the avatar makes it do a trick.

In Phaser and canvas games, draw the avatar with the calls further down (they take `gear` too) and use `Buddy.card()` for the start screen.

## Moving avatar on a page

```js
const kid = CrabcakeAvatar.mount(document.getElementById('kid'));   // element needs a width and height
kid.play('cheer', 2);          // 2 seconds, then back to idle
kid.play('walk');              // until the next play()
kid.destroy();                 // when the screen closes
```

Options: `{ pet: false, action: 'idle', flip: true, view: 'head', gear: { hat: 'chefhat' } }`. The pet is shown unless you turn it off. The feet stand on the bottom edge of the element. It pauses off screen, and stays still for children who ask for reduced motion.

## Moves

| Move | Use it for |
| --- | --- |
| `idle` | Waiting |
| `cheer` | Right answer, level finished |
| `oops` | Wrong answer: a gentle shrug, never crying |
| `think` | A question is on screen |
| `talk` | Reading out instructions |
| `wave` | Hello and goodbye |
| `walk`, `jump`, `dance` | Moving about, celebrating |
| `swim`, `stir`, `toss`, `nod` | Under water, cooking, throwing something in, "try again" |

## Phaser games

```js
await CrabcakeAvatar.addToPhaser(this, 'kid', { height: 192, actions: ['idle', 'walk', 'cheer', 'oops'] });
const kid = this.add.sprite(x, floorY, 'kid').setOrigin(0.505, 0.941).play('kid-idle');
kid.play('kid-cheer');
```

The result is `null` if the scene closed while the art was loading. Pets are not in the sheet.

## Canvas games

```js
const s = await CrabcakeAvatar.sheet({ height: 192, actions: ['idle', 'cheer'] });
const a = s.animations.cheer, i = a.start + Math.floor(seconds * a.fps) % a.frames;
ctx.drawImage(s.canvas, i % s.columns * s.frameWidth, Math.floor(i / s.columns) * s.frameHeight, s.frameWidth, s.frameHeight,
  x - s.frameWidth * s.originX, floorY - s.frameHeight * s.originY, s.frameWidth, s.frameHeight);
```

`await CrabcakeAvatar.still({ view: 'head', height: 96 })` gives one still picture as a canvas. Views: `body`, `pet`, `head`, `face`, `top`, `bottom`, `hand`, `back`, `stage`.

## Small round avatar in a game bar

```html
<div id="mygame-avatar-hud" data-hud-size="48"></div>
<script>CrabcakeAvatar.injectHUD(document.getElementById('mygame-avatar-hud'))</script>
```

This is the call the games already use. It draws once and keeps a small copy, so it loads no art after that. In game bars it is at most 38px on phones.

## Adding art

Each part is a WebP in `assets/avatar/` on the same 768 x 1024 stage, named `hair-`, `top-`, `bottom-`, `costume-`, `hat-`, `glasses-`, `back-`, `held-` or `pet-` plus its id, and listed in `CATALOG`. Make new parts in Ludo with `editImage` on `docs/avatar-source/base.webp` ("Give the child ... Keep everything else exactly the same: same size, same position, same pose"), then cut them out with the scripts in `docs/avatar-source` (`items.py` has a helper for each kind of part, `set*.py` show every part made so far). Clothes and hair that change colour are made in white. Raise `ART_VERSION` when a picture changes, and never rename an id: children have them saved.

## Boy or girl, and skin tones

- The maker's first tab sets `look` (`boy` or `girl`), `gender` and `lashes`, and swaps hair, bottoms and shoes that are typical of the other one. Nothing is locked: every item stays open to every child. The ready-made looks are in `READY` in `js/avatar-creator.js`.
- `skin` is saved as a number, so never reorder or remove a tone in `SKINS`. The order of the buttons is `skinOrder` in the maker (light to dark), and their colour is `colours.skinSeen`, the tone as it looks on the clay.
- Tinted parts are kept and shared between avatars. Never draw on what `part()` returns; copy it first.

## Dark mode tools

Some phones recolour light pages when dark mode is on. They change styles but leave pictures alone. Every page has `<meta name="color-scheme" content="only light">` and `<meta name="darkreader-lock">` to ask them not to. Where a colour carries meaning (a skin tone, a ball to sort, a colour word), draw it as a picture or on a canvas, never as a CSS background.
