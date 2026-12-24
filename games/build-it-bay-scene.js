/* Build-It Bay: draws the harbour, the bridges and the machines on one canvas.
   Positions are in squares, y DOWN. On bridge levels the road is y = 0; on machine levels the ground is.

   const S = BuildScene(canvas);  S.show(level);  S.view = {...what to draw};  S.frame(seconds)
   S.at(clientX, clientY) gives the place under a finger, in squares. */
window.BuildScene = (function () {
'use strict';
const ART = '/assets/clay/build/', E = window.BuildEngine;
const pics = {};
const pic = name => {
  if (!pics[name]) { pics[name] = new Image(); pics[name].src = name[0] === '/' ? name : ART + name + '.webp'; }
  return pics[name];
};
const ready = i => i.complete && i.naturalWidth > 0;
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const H = .55;          // how high the lever's wedge is
const LOOK = { road: ['#b9773c', '#dda163', .24], beam: ['#e09a14', '#ffd257', .2], rope: ['#a8793f', '#e9c78d', .085] };
const SIZE = { crate: [1, 1], pumpkin: [1.25, 1.05], chest: [1.2, 1], boulder: [1.25, 1.05], piano: [1.35, 1.3], eggs: [1.15, .95], bag: [.62, .62] };

return function (canvas) {
  const c = canvas.getContext('2d');
  let l = null, W = 0, HH = 0, dpr = 1, s = 50, ox = 0, oy = 0, still = null, box = null, kid = null, t = 0;
  const S = { view: {}, bits: [], kidHeight: 1.75 };

  /* ---------- where things are ---------- */
  /* What must fit on the screen: [left, right, top, bottom] */
  function frameOf(l) {
    if (l.type === 'bridge') return [-1.75, l.gap + 1.75, -Math.max((l.up || 0) + .5, 2), (l.down || 0) + 1.05];
    if (l.type === 'ramp') return [-Math.sqrt(Math.max(...l.lens) ** 2 - l.high ** 2) - 2.3, 3, -l.high - 2.2, .9];
    if (l.type === 'lever') return l.balance ? [-1, 10.4, -3.4, .9] : [l.reach ? -2.6 : -1.2, 10.4, -5.2, .9];
    return [-1.7, 5.3 + (l.pals || 0) * 1.5, -l.high - 3.3, .9];
  }
  S.show = level => { l = level; box = frameOf(l); S.bits = []; S.resize(); };
  S.resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !l) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; HH = r.height;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(HH * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(HH * dpr); }
    const w = box[1] - box[0], h = box[3] - box[2];
    s = Math.min(W / w, HH / h, 118);
    ox = W / 2 - (box[0] + box[1]) / 2 * s;
    oy = HH - box[3] * s - Math.max(0, HH - h * s) * .3; // spare room: most of it goes to the sky
    still = null;
  };
  S.at = (x, y) => { const r = canvas.getBoundingClientRect(); return { x: (x - r.left - ox) / s, y: (y - r.top - oy) / s }; };
  S.px = (x, y) => { const r = canvas.getBoundingClientRect(); return { x: r.left + ox + x * s, y: r.top + oy + y * s }; };
  S.setKid = sheet => { kid = sheet; };
  const left = () => -ox / s - .2, right = () => (W - ox) / s + .2, under = () => (HH - oy) / s + .2;

  /* ---------- small drawing helpers ---------- */
  function img(name, x, y, w, h, turn, alpha) { // x, y: the middle of the bottom edge
    const i = pic(name);
    if (!ready(i)) return;
    // keep the picture's own shape inside w by h
    const k = Math.min(w / i.naturalWidth, h / i.naturalHeight), iw = i.naturalWidth * k, ih = i.naturalHeight * k;
    c.save();
    c.translate(x, y);
    if (turn) c.rotate(turn);
    if (alpha != null) c.globalAlpha *= alpha;
    c.drawImage(i, -iw / 2, -ih, iw, ih);
    c.restore();
  }
  const load = (thing, x, y, turn, alpha) => img(thing, x, y, SIZE[thing][0], SIZE[thing][1], turn, alpha);
  function stroke(ax, ay, bx, by, color, w) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
  function ball(x, y, r, color, shine) {
    c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = shine || 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(x - r * .28, y - r * .36, r * .36, r * .24, -.6, 0, TAU); c.fill();
  }
  function shade(color, to, k) {
    const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = n(color), b = n(to);
    return 'rgb(' + a.map((v, i) => Math.round(mix(v, b[i], k))).join(',') + ')';
  }
  /* One clay beam, plank or rope. stress 0 to 1 turns it red and makes it shiver */
  function piece(kind, ax, ay, bx, by, stress) {
    const [dark, light, w] = LOOK[kind], hot = clamp((stress - .55) / .4, 0, 1), calm = S.calm;
    if (hot && !calm) { const j = hot * .022; ax += Math.sin(t * 71 + ax) * j; by += Math.cos(t * 83 + by) * j; }
    c.lineCap = 'round';
    stroke(ax, ay + .05, bx, by + .05, 'rgba(64,38,79,.22)', w);
    stroke(ax, ay, bx, by, shade(dark, '#b3261e', hot), w);
    const d = Math.hypot(bx - ax, by - ay) || 1, up = bx >= ax ? 1 : -1, nx = (by - ay) / d * w * .16 * up, ny = -(bx - ax) / d * w * .16 * up;
    stroke(ax + nx, ay + ny, bx + nx, by + ny, shade(light, '#ff6a55', hot), w * .56);
    if (kind === 'rope') {
      c.setLineDash([.07, .09]); c.lineCap = 'butt';
      stroke(ax, ay, bx, by, 'rgba(110,70,25,.5)', w * .7);
      c.setLineDash([]);
    }
    if (kind === 'road') for (let k = 1; k < 4; k++) {
      const x = mix(ax, bx, k / 4), y = mix(ay, by, k / 4);
      stroke(x, y - .09, x, y + .09, 'rgba(94,52,20,.42)', .03);
    }
    if (hot > .55) {
      const x = (ax + bx) / 2, y = (ay + by) / 2;
      ball(x, y, .15, '#fff', 'rgba(0,0,0,0)');
      stroke(x, y - .07, x, y + .015, '#b3261e', .045); stroke(x, y + .075, x, y + .076, '#b3261e', .05);
    }
  }

  /* The ground is one clay picture, repeated in a mirror so that no seam shows */
  function ground(g, x0, x1, top) {
    const i = pic('cliff'), bottom = under(), tile = 3;
    if (!ready(i)) return false;
    const w = i.naturalWidth, h = i.naturalHeight, k = w / 100; // the picture was cut to the edge of the clay
    g.save();
    g.beginPath(); g.roundRect(x0, top, x1 - x0, bottom - top + 1, .16); g.clip();
    for (let a = 0, x = x1 < 3 && x0 < -1 ? x1 : x0, dir = x === x1 ? -1 : 1; a < 14; a++, x += tile * dir) {
      if (x > x1 + tile || x < x0 - tile) break;
      for (let b = 0, y = top; y < bottom; b++, y += tile * .82) {
        g.save();
        g.translate(dir < 0 ? x - tile / 2 : x + tile / 2, y);
        if (a % 2) g.scale(-1, 1);
        if (b % 2) { g.translate(0, tile * .82); g.scale(1, -1); }
        g.drawImage(i, 6 * k, 14 * k, w - 12 * k, h - 20 * k, -tile / 2 - .01, -.01, tile + .02, tile * .82 + .02);
        g.restore();
      }
      g.save();
      g.translate(dir < 0 ? x - tile / 2 : x + tile / 2, 0);
      if (a % 2) g.scale(-1, 1);
      g.drawImage(i, 6 * k, 0, w - 12 * k, 9.5 * k, -tile / 2 - .01, top, tile + .02, .3);
      g.restore();
    }
    // soft edges, so it reads as one thick slab
    [[x0, 1], [x1, -1]].forEach(([x, d]) => {
      const e = g.createLinearGradient(x, 0, x + d * .3, 0);
      e.addColorStop(0, 'rgba(120,52,20,.34)'); e.addColorStop(1, 'rgba(120,52,20,0)');
      g.fillStyle = e; g.fillRect(Math.min(x, x + d * .3), top, .3, bottom - top);
    });
    g.restore();
    return true;
  }
  /* What doesn't move is drawn once */
  function drawStill() {
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = canvas.width; cv.height = canvas.height;
    g.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    let ok = true;
    const slab = (a, b, y) => { ok = ground(g, a, b, y) && ok; };
    if (l.type === 'bridge') {
      slab(left() - 1, -.02, .1); slab(l.gap + .02, right() + 1, .1);
      if (l.towers) [[-.28], [l.gap + .28]].forEach(([x]) => {
        g.lineCap = 'round';
        [['rgba(64,38,79,.2)', .42, .05], ['#c96a3a', .42, 0], ['#f08f5a', .24, -.06]].forEach(([color, w, d]) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x + d, 0); g.lineTo(x + d, -2.15); g.stroke(); });
      });
      (l.anchors || []).filter(p => p[0] > 0 && p[0] < l.gap).forEach(p => {
        const i = pic('rock');
        if (!ready(i)) { ok = false; return; }
        const h = under() - p[1], w = Math.max(1.1, h * .62);
        g.drawImage(i, p[0] - w / 2, p[1] - .12, w, h + .5);
      });
    } else {
      slab(left() - 1, right() + 1, 0);
      if (l.type === 'ramp') slab(0, right() + 1, -l.high);
      if (l.type === 'lever' && l.reach) slab(left() - 1, -.75, -l.reach * H);
      if (l.type === 'pulley') slab(left() - 1, .55, -l.high);
      if (l.room) {
        const i = pic('rock');
        if (ready(i)) g.drawImage(i, -Math.sqrt(l.room ** 2 - l.high ** 2) - 1.4, -1.15, 1.25, 1.25); else ok = false;
      }
    }
    if (ok) still = cv;
    return cv;
  }
  function water(y, front) {
    const a = left(), b = right(), wob = S.calm ? 0 : t;
    c.beginPath(); c.moveTo(a, under());
    for (let x = a; x <= b + .2; x += .2) c.lineTo(x, y + Math.sin(x * 2.1 + wob * 1.3 + (front ? 0 : 2)) * .055);
    c.lineTo(b, under()); c.closePath();
    const deep = c.createLinearGradient(0, y, 0, y + 3.5);
    deep.addColorStop(0, front ? '#3fbac6' : '#52c4cd'); deep.addColorStop(1, front ? '#2690a6' : '#3fb0c0');
    c.fillStyle = deep; c.fill();
    if (front) { // rolls of clay further down, so that deep water is not one flat color
      c.lineCap = 'round';
      for (let row = 1; y + row * .42 < under(); row++) for (let x = Math.floor(a) - 1 + (row % 2) * .8; x < b; x += 1.6) {
        const yy = y + row * .42, drift = Math.sin(wob * .6 + row) * .08;
        c.beginPath(); c.moveTo(x + drift, yy); c.quadraticCurveTo(x + .28 + drift, yy - .13, x + .56 + drift, yy);
        c.strokeStyle = 'rgba(160,235,230,.38)'; c.lineWidth = .06; c.stroke();
      }
      c.beginPath(); c.moveTo(a, y);
      for (let x = a; x <= b + .2; x += .2) c.lineTo(x, y + Math.sin(x * 2.1 + wob * 1.3) * .055);
    }
    c.strokeStyle = front ? '#8ee0df' : '#a5ebe6'; c.lineWidth = .07; c.stroke();
  }

  /* ---------- people ---------- */
  /* The child's own avatar, feet at x, y */
  function child(x, y, move, turn) {
    if (!kid) return;
    const a = kid.animations[move] || kid.animations.idle, i = a.start + (S.calm ? 0 : Math.floor(t * a.fps) % a.frames), h = S.kidHeight * 1024 / 830, k = h / kid.frameHeight;
    c.save();
    c.translate(x, y);
    if (turn) c.rotate(turn);
    c.drawImage(kid.canvas, i % kid.columns * kid.frameWidth, Math.floor(i / kid.columns) * kid.frameHeight, kid.frameWidth, kid.frameHeight,
      -kid.frameWidth * k * kid.originX, -h * kid.originY, kid.frameWidth * k, h);
    c.restore();
  }
  function wheel(x, y, r, turn) {
    const i = pic('wheel');
    if (!ready(i)) return ball(x, y, r, '#ffc83d');
    c.save(); c.translate(x, y); c.rotate(turn || 0); c.drawImage(i, -r, -r, r * 2, r * 2); c.restore();
  }

  /* ---------- bridges ---------- */
  function drawBridge(v) {
    const T = v.test, seaY = (l.down || 0) + .62;
    water(seaY - .22, false);
    if (l.boat) img('boat', l.gap / 2 + (S.calm ? 0 : Math.sin(t * .35) * l.gap * .14), seaY + .02, 1.5, 1.05, S.calm ? 0 : Math.sin(t * 1.4) * .04);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(still || drawStill(), 0, 0); c.restore();
    if (v.ghost) {
      c.save(); c.globalAlpha = .85; c.setLineDash([.1, .16]); c.lineCap = 'round';
      v.ghost.forEach(p => { stroke(p.a[0], p.a[1], p.b[0], p.b[1], '#fff', .12); stroke(p.a[0], p.a[1], p.b[0], p.b[1], '#7c4bd0', .07); });
      c.restore();
    }
    const parts = T ? T.links.filter(q => !q.broken).map(q => [q.kind, q.a.x, q.a.y, q.b.x, q.b.y, q.stress]) : v.pieces.map(p => [p.kind, ...p.a, ...p.b, 0]);
    ['rope', 'beam', 'road'].forEach(k => parts.filter(p => p[0] === k).forEach(p => piece(...p)));
    if (!T) {
      const from = v.from, joins = from && v.joins;
      v.pegs.forEach(p => {
        const on = from && from[0] === p[0] && from[1] === p[1], can = joins && joins.some(q => q[0] === p[0] && q[1] === p[1]);
        const fixed = v.fixed[E.id(p[0], p[1])], r = (on ? .2 : can ? .17 + (S.calm ? 0 : Math.sin(t * 5) * .02) : .135) * Math.max(1, 46 / s);
        c.fillStyle = 'rgba(64,38,79,.28)'; c.beginPath(); c.arc(p[0], p[1] + .045, r, 0, TAU); c.fill();
        ball(p[0], p[1], r, on ? '#7c4bd0' : can ? '#4fce9b' : fixed ? '#ff7f73' : '#fff8ea');
        if (v.cursor && v.cursor[0] === p[0] && v.cursor[1] === p[1]) { c.strokeStyle = '#6a2bd9'; c.lineWidth = .06; c.beginPath(); c.arc(p[0], p[1], r + .09, 0, TAU); c.stroke(); }
      });
      if (from && v.finger) { c.globalAlpha = .6; piece('beam', from[0], from[1], v.finger.x, v.finger.y, 0); c.globalAlpha = 1; }
      if (l.walk) child(-1.05, .02, v.kid || 'idle'); else cart(-1.45, 0, 0, () => child(-.62, .02, v.kid || 'idle'));
    } else {
      T.links.forEach(q => { if (!q.broken) { ball(q.a.x, q.a.y, .085, '#fff8ea'); ball(q.b.x, q.b.y, .085, '#fff8ea'); } });
      if (v.sink == null) {
        const spot = x => { const r = T.road(x); return r && r.y != null ? { x: r.x == null ? x : r.x, y: r.y, turn: r.a ? Math.atan2(r.b.y - r.a.y, r.b.x - r.a.x) : 0 } : { x, y: 0, turn: 0 }; };
        const me = spot(T.x), w = spot(T.x - E.GAP);
        const move = T.state === 'go' ? 'walk' : T.state === 'done' ? 'cheer' : 'idle';
        if (l.walk) child(me.x, me.y - .08, move); else cart(w.x, w.y - .1, w.turn, () => child(me.x, me.y - .08, move), me);
      } else {
        const k = v.sink, y = Math.min(T.fallY + k * k * 5, seaY + .45), bob = S.calm ? 0 : Math.sin(t * 3) * .05;
        if (!l.walk) { load(l.thing, T.fallX - 1.1, Math.min(T.fallY - .3 + k * k * 6, seaY + .35) + bob, -.25); }
        child(T.fallX, y + .4 + bob, k > .5 ? 'swim' : 'oops', k > .5 ? 0 : k * .4);
      }
    }
    water(seaY, true);
  }
  function cart(x, y, turn, person, me) {
    const hand = me ? { x: me.x - .18, y: me.y - .72 } : { x: x + .72, y: y - .72 };
    c.lineCap = 'round';
    stroke(x + .5, y - .32, hand.x, hand.y, '#8a4b2a', .06);
    c.save(); c.translate(x, y); c.rotate(turn);
    load(l.thing, 0, -.37, 0);
    img('wagon', 0, .02, 1.25, .62);
    c.restore();
    person();
  }

  /* ---------- ramps ---------- */
  function drawRamp(v) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(still || drawStill(), 0, 0); c.restore();
    const { len, ground: top } = v.set, foot = Math.sqrt(Math.max(.01, len * len - l.high * l.high)), turn = -Math.atan2(l.high, foot);
    const u = v.u == null ? (l.down ? 1.12 : -.1) : v.u, spot = q => q <= 0 ? { x: -foot + q * len, y: 0, turn: 0 } : q >= 1 ? { x: (q - 1) * len, y: -l.high, turn: 0 } : { x: mix(-foot, 0, q), y: -q * l.high, turn };
    const shove = v.bonk ? Math.sin(t * 40) * .04 : 0;
    if (v.hide) { // the child still has to choose a machine
      load(l.thing, l.down ? .8 : -2, l.down ? -l.high : 0);
      return child(l.down ? 2 : -3.4, l.down ? -l.high : 0, v.kid || 'think');
    }
    c.save(); c.translate(shove, 0);
    c.lineCap = 'round';
    for (let k = 1; k <= Math.floor(foot / 1.6); k++) { const q = k / (Math.floor(foot / 1.6) + 1), p = spot(q); stroke(p.x, p.y + .1, p.x, 0, '#c96a3a', .16); stroke(p.x - .03, p.y + .1, p.x - .03, 0, '#f08f5a', .07); }
    piece('road', -foot, -.06, .05, -l.high - .04, 0);
    if (top === 'rough') for (let k = .5; k < len * 3; k++) { const p = spot(k / (len * 3)); ball(p.x, p.y - .14, .09, k % 1 && Math.floor(k) % 2 ? '#a9713c' : '#c08a52', 'rgba(255,255,255,.2)'); }
    if (top === 'rollers') for (let k = .5; k < len * 2.4; k++) { const p = spot(k / (len * 2.4)); wheel(p.x, p.y - .15, .15, u * 20); }
    c.restore();
    const lift = top === 'rollers' ? .3 : top ? .18 : .14, p = spot(u), half = SIZE[l.thing][0] / 2;
    const onRamp = u > 0 && u < 1;
    c.save(); c.translate(p.x, p.y - (onRamp ? lift : u >= 1 ? .02 : 0)); c.rotate(p.turn + (v.tumble || 0));
    load(l.thing, l.down ? half * .2 : half * .2, 0);
    c.restore();
    if (l.down) child(2.1, -l.high, v.kid || 'idle');
    else { const q = u - (half + .55) / len, m = spot(q); child(m.x, m.y - (q > 0 && q < 1 ? lift - .06 : 0), v.kid || 'idle'); }
  }

  /* ---------- levers ---------- */
  function drawLever(v) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(still || drawStill(), 0, 0); c.restore();
    const bal = l.balance, p = bal ? 4 : v.set.pivot, high = bal ? .95 : H;
    if (v.hide) { load(l.thing, 1.2, 0); return child(4.4, 0, v.kid || 'think'); }
    // tip: -1 the load is down, 1 it is up
    const downL = Math.atan(high / p), downR = Math.atan(high / (8 - p)), tip = v.tip == null ? (bal ? 0 : -1) : v.tip;
    const turn = tip < 0 ? tip * downL : tip * downR, on = x => ({ x: p + (x - p) * Math.cos(turn), y: -high + (x - p) * Math.sin(turn) });
    if (l.reach) { c.setLineDash([.16, .16]); stroke(-.75, -l.reach * H, 2.6, -l.reach * H, 'rgba(255,255,255,.9)', .06); c.setLineDash([]); }
    const a = on(0), b = on(8);
    img('wedge', p, .04, bal ? 1.3 : 1.05, high + .02);
    if (!bal) img('wedge', p, .04, 1.05, high + .02);
    piece('road', a.x, a.y, b.x, b.y, 0);
    for (let k = 1; k < 8; k++) if (!bal || k !== 4) { const q = on(k); ball(q.x, q.y, k === v.set.pivot && !bal ? .001 : .055, '#fff8ea'); }
    const at = bal ? 4 - l.at : .45, q = on(at), slide = v.slide || 0;
    if (slide) load(l.thing, mix(q.x, -1.5, ease(slide)), Math.min(q.y - .12, -l.reach * H), 0);
    else { c.save(); c.translate(q.x, q.y - .1); c.rotate(turn); load(l.thing, 0, 0); if (bal) label(l.weight, 0, -SIZE[l.thing][1] * .45); c.restore(); }
    if (bal) {
      const r = on(4 + v.set.at);
      c.save(); c.translate(r.x, r.y - .1); c.rotate(turn); const z = .62 + v.set.sack * .09; img('bag', 0, 0, z, z); label(v.set.sack, 0, -z * .36); c.restore();
      child(9.5, 0, v.kid || 'idle');
      return;
    }
    // the child, with the sandbags, jumps from the ground onto the end of the plank
    const j = v.jump || 0, end = on(7.55), bx = mix(9.4, end.x, j), by = mix(0, end.y - .1, j) - Math.sin(j * Math.PI) * (j < 1 ? 1.1 : 0);
    for (let n = 0; n < v.set.bags; n++) img('bag', bx - .55 - (n % 2) * .5 + (j ? 0 : 1.6), by - Math.floor(n / 2) * .42 - (j ? (bx - .55 - n % 2 * .5 - end.x) * Math.sin(turn) * -1 : 0), .55, .55);
    child(bx, by, v.kid || 'idle');
  }
  function label(n, x, y) {
    ball(x, y, .24, '#fffdf8', 'rgba(0,0,0,0)');
    c.fillStyle = '#40264f'; c.font = '400 .32px "Titan One",Fredoka,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    // tiny font sizes are rounded by some browsers, so draw the number big and scale it down
    c.save(); c.translate(x, y + .015); c.scale(.01, .01); c.font = '400 32px "Titan One",Fredoka,sans-serif'; c.fillText(n, 0, 0); c.restore();
  }

  /* ---------- pulleys ---------- */
  function drawPulley(v) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(still || drawStill(), 0, 0); c.restore();
    const n = v.set.wheels, topY = -l.high - 2.75, x = 1.95, up = (v.up || 0) * (l.high + .25), side = v.slide ? ease(v.slide) : 0, size = SIZE[l.thing];
    const lx = mix(x, -.45, side), ly = -up + side * .25, hx = 4.05, move = v.kid || (v.pulling ? 'swim' : 'idle');
    if (v.hide) { load(l.thing, x, 0); return child(4, 0, v.kid || 'think'); }
    c.lineCap = 'round';
    [[1.0, 0], [3.3, 0]].forEach(([px]) => { if (px < 2) return; stroke(px, 0, px, topY, '#c96a3a', .26); stroke(px - .05, 0, px - .05, topY, '#f08f5a', .12); });
    stroke(-1.05, topY, 3.55, topY, '#e09a14', .3); stroke(-1.05, topY - .05, 3.55, topY - .05, '#ffd257', .15);
    stroke(3.3, topY + 1, 2.45, topY + .05, '#e09a14', .17);
    const hook = { x: lx, y: ly - size[1] - .12 }, R = .27, spin = up * n * 2.5;
    const tops = Math.ceil(n / 2), lows = Math.floor(n / 2), ty = topY + .62, by = Math.min(hook.y - .42, ly - size[1] - .5);
    if (n) {
      const topX = k => lx + (k - (tops - 1) / 2) * .66 + .12, lowX = k => lx + (k - (lows - 1) / 2) * .66 - .12;
      const rope = (a, b, d, e) => piece('rope', a, b, d, e, 0);
      for (let k = 0; k < tops; k++) stroke(topX(k), topY, topX(k), ty, '#8a5a2a', .07);
      if (lows) stroke(lx, by, lx, hook.y + .14, '#8a5a2a', .09);
      for (let k = 0; k < n; k++) { // one part of the rope for every wheel
        const spread = (k - (n - 1) / 2) * .3;
        rope(lx + spread * 1.15, ty, lx + spread, lows ? by : hook.y + .1);
      }
      const last = topX(tops - 1);
      rope(last + R, ty - .04, hx - .3, -1.0);
      for (let k = 0; k < lows; k++) wheel(lowX(k), by, R, -spin);
      for (let k = 0; k < tops; k++) wheel(topX(k), ty, R, spin);
      for (let k = 0; k < Math.min(8, Math.round(up * n)); k++) { c.strokeStyle = k % 2 ? '#e9c78d' : '#b98a4d'; c.lineWidth = .08; c.beginPath(); c.ellipse(hx - .95, -.06 - k * .055, .34, .1, 0, 0, TAU); c.stroke(); }
    }
    load(l.thing, lx, ly);
    c.lineCap = 'round'; c.strokeStyle = '#8a5a2a'; c.lineWidth = .05; c.beginPath(); c.moveTo(lx - size[0] * .36, ly - size[1] * .8); c.lineTo(hook.x, hook.y + .06); c.lineTo(lx + size[0] * .36, ly - size[1] * .8); c.stroke();
    const tug = v.pulling && !S.calm ? Math.sin(t * 7) * .07 : 0;
    const pals = v.set.pals;
    if (pals && n) piece('rope', hx - .3, -1.0, hx + 1.35 * pals + .1, -.72, 0);
    if (pals > 1) img('seal', hx + 3.0 + tug, .02, 1.6, 1.75, tug * .6);
    if (pals) img('/assets/clay/crab/build-still.webp', hx + 1.5 - tug, .2, 1.9, 1.9, -tug * .6);
    child(hx + tug, 0, move, tug * .5);
  }

  /* ---------- bits that fly about ---------- */
  S.splash = (x, y) => { for (let k = 0; k < 16; k++) S.bits.push({ x, y, vx: (Math.random() - .5) * 4, vy: -2 - Math.random() * 3.4, r: .06 + Math.random() * .09, color: k % 3 ? '#8ee0df' : '#fff', life: 1 }); };
  S.snap = q => {
    const mx = (q.a.x + q.b.x) / 2, my = (q.a.y + q.b.y) / 2;
    [q.a, q.b].forEach((n, k) => S.bits.push({ x: (n.x + mx) / 2, y: (n.y + my) / 2, vx: k ? 1 : -1, vy: -1.4, turn: Math.atan2(q.b.y - q.a.y, q.b.x - q.a.x), spin: k ? 3 : -3, len: q.len / 2, kind: q.kind, life: 1.6 }));
  };
  S.party = () => {
    if (S.calm) return;
    const colors = ['#ffd84a', '#ff7f73', '#7fdcb0', '#b99cf0', '#6cc5f2'], mid = (box[0] + box[1]) / 2;
    for (let k = 0; k < 46; k++) S.bits.push({ x: mid + (Math.random() - .5) * (box[1] - box[0]) * .8, y: box[2] - Math.random(), vx: (Math.random() - .5) * 2, vy: Math.random() * 1.5, r: .07 + Math.random() * .07, color: colors[k % 5], life: 2.6, light: true });
  };
  function drawBits(dt) {
    S.bits = S.bits.filter(b => (b.life -= dt) > 0);
    S.bits.forEach(b => {
      b.vy += (b.light ? 2.2 : 9) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      c.globalAlpha = clamp(b.life * 3, 0, 1);
      if (b.kind) { b.turn += b.spin * dt; const dx = Math.cos(b.turn) * b.len / 2, dy = Math.sin(b.turn) * b.len / 2; piece(b.kind, b.x - dx, b.y - dy, b.x + dx, b.y + dy, 0); } else ball(b.x, b.y, b.r, b.color);
      c.globalAlpha = 1;
    });
  }

  S.frame = dt => {
    if (!l || !W) return;
    t += dt;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    ({ bridge: drawBridge, ramp: drawRamp, lever: drawLever, pulley: drawPulley })[l.type](S.view);
    drawBits(dt);
  };
  S.wedge = H;
  ['cliff', 'rock', 'wheel', 'wedge', 'wagon', 'boat', 'seal', ...Object.keys(SIZE)].forEach(pic);
  return S;
};
})();
