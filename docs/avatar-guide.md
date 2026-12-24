# Show a child's avatar in a page or game

One file draws every avatar: `/crabcake-avatar.js`. Children make theirs on `/avatar.html`. It is saved on their device as `crabcake_avatar_v1`, and avatars from the old creator are carried over when they are read.

```html
<script src="/crabcake-avatar.js?v=11" defer></script>
```

Use the same `?v=` as `avatar.html`, because the service worker keeps old copies. Everything works before a child has made an avatar: they get the starter kid.

## Moving avatar on a page

```js
const kid = CrabcakeAvatar.mount(document.getElementById('kid'));   // element needs a width and height
kid.play('cheer', 2);          // 2 seconds, then back to idle
kid.play('walk');              // until the next play()
kid.destroy();                 // when the screen closes
```

Options: `{ pet: false, action: 'idle', flip: true, view: 'head' }`. The pet is shown unless you turn it off. The feet stand on the bottom edge of the element. It pauses off screen, and stays still for children who ask for reduced motion.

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
