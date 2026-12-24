/* The child's own avatar inside a game. Load after /crabcake-avatar.js and /js/crab.js.
   How to use it: docs/avatar-guide.md, "The avatar plays along".

   Buddy.setup({ at, place, gear, start })
       at      element or selector that the avatar fills. The game's CSS gives it a size and a spot.
       place   'bl' or 'br' instead: the avatar stands in that corner of the screen.
       gear    what the game lends the child: { hat, held, face, feet }
       start   element or selector on the start screen: a "this is you" card goes in after it.
   Buddy.right() .wrong() .win() .hello()    react. In games where the crab hears about answers
                                             ('crabreact' events) this happens by itself.
   Buddy.play(move, seconds, next)           any move of the avatar, then back to idle
   Buddy.rest(move)                          what it does in between: 'idle' (the default) or 'swim'
   Buddy.at(spot), Buddy.at()                stand somewhere else (an end screen), and come back
   Buddy.gear(gear), Buddy.show(yes), Buddy.card(after), Buddy.guest */
const Buddy = (() => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const TRICKS = ['wave', 'jump', 'dance', 'cheer'];
  const guest = !CrabcakeAvatar.isCustomised();
  const find = x => typeof x === 'string' ? document.querySelector(x) : x;
  let home = null, settled = false, box = null, kid = null, rights = 0, tricks = 0, busyTill = 0, timer = 0;

  function style() {
    if (document.getElementById('ck-buddy-style')) return;
    const s = document.createElement('style');
    s.id = 'ck-buddy-style';
    s.textContent = `
.ck-buddy{display:block;padding:0;border:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .35s cubic-bezier(.3,1.4,.5,1);transform-origin:50% 100%}
.ck-buddy[hidden]{display:none}
.ck-buddy canvas{pointer-events:none;filter:drop-shadow(0 5px 4px rgba(74,45,86,.24))}
.ck-buddy.is-in{width:100%;height:100%}
.ck-buddy.is-bl,.ck-buddy.is-br{position:fixed;z-index:var(--buddy-z,15);bottom:max(var(--buddy-bottom,4px),env(safe-area-inset-bottom));height:var(--buddy-h,clamp(120px,24vh,230px));aspect-ratio:.68}
.ck-buddy.is-bl{left:max(var(--buddy-side,8px),env(safe-area-inset-left));transform-origin:0 100%}
.ck-buddy.is-br{right:max(var(--buddy-side,8px),env(safe-area-inset-right));transform-origin:100% 100%}
@media (max-width:600px){.ck-buddy.is-shy{transform:scale(.72)}}
.ck-buddy-end{flex:none;height:clamp(130px,25vh,240px);aspect-ratio:.68}
@media (max-width:600px){.ck-buddy-end{height:min(18vh,140px)}}
.ck-buddy-row{display:flex;align-items:flex-end;justify-content:center;gap:clamp(6px,2vw,22px)}
.ck-me{display:inline-flex;align-items:center;gap:10px;margin:14px auto 0;padding:5px 20px 5px 6px;border-radius:99px;background:var(--clay-paper,#fffdf7);color:var(--clay-ink,#40264f);font:600 17px/1.2 var(--clay-body,inherit);text-decoration:none;text-align:left;box-shadow:var(--clay-press,0 4px 10px rgba(74,45,86,.25));transition:translate .16s ease-out}
.ck-me i{display:block;flex:none;width:58px;height:58px;border-radius:50%;overflow:hidden;background:#9ad8f7}
@media (hover:hover){.ck-me:hover{translate:0 -3px}}
@media (prefers-reduced-motion:reduce){.ck-buddy,.ck-me{transition:none}}`;
    document.head.append(s);
  }

  function setup(o) {
    style();
    const go = () => {
      settled = !!(o.at && find(o.at));
      home = settled ? find(o.at) : document.body;
      if (settled || o.place) {
        box = document.createElement('button');
        box.type = 'button';
        box.tabIndex = -1; // a treat for a tap, not a stop on the way for the keyboard
        box.className = 'ck-buddy ' + (settled ? 'is-in' : 'is-' + o.place);
        box.setAttribute('aria-label', 'Your avatar. Tap for a trick.');
        box.dataset.crabClear = ''; // Captain Crabcake and Finley choose another spot
        box.addEventListener('click', trick);
        home.append(box);
        kid = CrabcakeAvatar.mount(box, { pet: false, view: o.view || 'body', gear: o.gear, flip: o.flip });
        if (o.hidden) box.hidden = true;
      }
      if (o.start) card(o.start);
      clearInterval(timer);
      timer = setInterval(daydream, 1000);
    };
    if (document.body && (!o.at || find(o.at))) go(); else addEventListener('DOMContentLoaded', go);
  }

  /* The card on the start screen: who is playing, and the way to the avatar maker and back */
  function card(after) {
    const spot = find(after);
    if (!spot) return null;
    style();
    const a = document.createElement('a'), pic = document.createElement('i');
    a.className = 'ck-me';
    a.href = '/avatar.html?from=' + encodeURIComponent(location.pathname);
    a.append(pic, guest ? 'Make your own avatar to play as!' : 'You’re playing! Change your look');
    spot.after(a);
    CrabcakeAvatar.mount(pic, { pet: false, view: 'round', action: 'idle', label: '' }).play('wave', 2.4);
    return a;
  }

  function play(move, seconds, next) {
    if (!kid) return;
    busyTill = seconds ? Date.now() + seconds * 1000 : Infinity;
    if (move === 'idle') busyTill = 0;
    kid.play(move, seconds, next || base);
  }
  /* What the avatar does between reactions: 'idle', or 'swim' under water */
  let base = 'idle';
  function rest(move) { base = move || 'idle'; play(base); busyTill = 0; }
  let chain = 0;
  function right() { rights++; clearTimeout(chain); if (rights % 4 === 0) play('dance', 2.4); else play('cheer', 1.7); }
  /* A short "oops", then a nod: try again */
  function wrong() { clearTimeout(chain); play('oops', 1.3); chain = setTimeout(() => play('nod', 1.6), 1300); }
  function win() { clearTimeout(chain); play('dance', 5); }
  function hello() { play('wave', 2.4); }
  const trick = () => play(TRICKS[tricks++ % TRICKS.length], 2);

  /* After a quiet while: thinking along, or a little wave */
  let still = 0;
  function daydream() {
    if (!kid || calm.matches || document.hidden || Date.now() < busyTill) { still = 0; return; }
    if (++still > 9 + Math.random() * 6) { still = 0; play(Math.random() < .7 ? 'think' : 'wave', 2.6); }
  }

  document.addEventListener('crabreact', e => { const f = { right, wrong, win, hello }[e.detail]; if (f) f(); });
  // On a small phone the avatar makes room while the crab or the fish is talking
  document.addEventListener('voicetalk', e => { if (box) box.classList.toggle('is-shy', !!e.detail); });

  return {
    setup, card, play, rest, right, wrong, win, hello, guest,
    // walk over to another spot, such as the end screen; at() without a spot goes back
    at: spot => {
      const to = spot ? find(spot) : home;
      if (!box || !to) return;
      box.classList.toggle('is-in', !!spot || settled);
      to.append(box);
    },
    gear: g => kid && kid.setGear(g),
    show: yes => { if (box) box.hidden = !yes; },
    get kid() { return kid; }
  };
})();
window.Buddy = Buddy;
