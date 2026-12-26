# Clay Town style note

Crabcake's look: a soft, chunky modelling-clay world in candy colours. Everything looks hand-made, as if from a stop-motion film. Jim chose it on 2026-12-24.

## Use it

```html
<link rel="stylesheet" href="/css/clay.css?v=1">
<body class="cc">
```

`docs/clay-kit.html` shows every component. Raise `?v=` on every page when `css/clay.css` changes: the service worker keeps old copies of CSS and images. For the same reason, give a changed image a new file name.

| Need | Use |
| --- | --- |
| Text | `--clay-ink`, `--clay-ink-soft` on light grounds, white on `--clay-plum`. No black. |
| Page bands | `.cc-band` with `--ground`; add `.cc-edge` for the scalloped top. Neighbouring bands take different grounds: sky, sand, pink, mint, butter, plum. |
| Titles | Titan One: `.cc-title`, `.cc-heading`. White `.cc-sign` lettering only over sky art. |
| Body text | Fredoka 500, 16px or larger |
| Buttons | `.cc-btn` (coral) for the main action, `.is-second` (yellow), `.is-plain` (paper) |
| Pictures of games | `.cc-card`, 4:3 images |
| Feedback | `.cc-squish` for right, `.cc-shake` for wrong, plus a word or icon. Never colour alone. |

Tap targets are at least 56px for kids. Corners are always round, there are no outlines, and shadows are plum rather than grey. Any new animation needs a `prefers-reduced-motion` fallback.

## Make new art in Ludo

Always start from a reference image, never from text alone. The repository is public, so Ludo can read these links:

`https://raw.githubusercontent.com/DrCold37/crabcake/claude/project-thread-f7bqjj/docs/clay-reference/<file>`

| File | Use it as the style reference for |
| --- | --- |
| `town.webp` | Backgrounds, props and game scenes (made every scene here) |
| `kids.webp` | People and avatar parts |
| `scene-with-people.webp`, `scene-with-animal.webp` | Scenes with characters |
| `crab.webp` | The crab: animate or edit this image, don't describe a new crab |

Settings that worked:

- **Scenes and game covers:** `generateWithStyle`, `image_type: art`, `ar_4_3`. "Children's game cover made of modelling clay: *subject and action*. No text."
- **Backgrounds:** `generateWithStyle`, `image_type: fixed_background`, `ar_16_9`, and a separate `ar_9_16` for phones. "…made entirely of modelling clay with fingerprints… Large calm open blue sky in the centre for text. No characters, no text."
- **Characters and props:** `generateWithStyle`, `image_type: sprite`. "Modelling clay stop-motion character: *who*, full body." These come back with a transparent background.
- **Fixing one detail:** `editImage`. "Change X. Keep everything else exactly the same."
- **Animation:** `animateSprite`, model `hydra`, `duration: 3`, `frames: 25`, `frame_size: 384`. Name the action in one phrase: "happily waving hello with one claw and bouncing gently, feet planted". This gives a 5 by 5 sheet with a clean loop.

Check every number and letter in a picture. One cover came back with bubbles reading 1, 3, 1.

Ludo links expire after 7 days, so save files straight away. Web copies go in `assets/clay/` as WebP: scenes 800px wide at quality 80, backgrounds 1800px at 82, sprites at 86. Animated WebP suits a page. Use the sprite sheet inside a canvas or Phaser game (`crab-wave-sheet.webp` has 25 frames of 501 by 369).

## Keep working

- Saved data lives in each child's browser. Don't rename or repurpose `crabcake_*_v1` or `ck_*` keys, or badge ids.
- `crabcake_avatar_v1` holds a child's current avatar. A new creator must read it and carry the choices over.
- Keep page addresses the same.

## Games

`css/clay-game.css` (load after `clay.css`) styles what the games share: `.scene` background (`--scene`, `--scene-phone`), `.screen`, `.game-title`, `.hud-btn`, age and grade pickers, progress ring, end screen, badges and the badge toast. `js/clay-game.js` runs the "Report a Bug" and "Suggest a Game" buttons; it needs `_award()` and `_toast()` from the game. See `games/kitchen-lab.html` for a full example.

Raise `?v=` on a changed CSS, JS or JSON file, because the service worker keeps old copies.

## Phones on their side

Test every page and game at 750x340 and 667x331 as well as upright: an iPhone in Safari leaves only about 340px of height. Put the picture and the controls side by side with `@media (max-height:480px) and (orientation:landscape)`, so the main button needs no scrolling. Load `/js/turn.js` in the head: it keeps games from being pinched bigger and tries to undo zoom left over after turning the phone.
