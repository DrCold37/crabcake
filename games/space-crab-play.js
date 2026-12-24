/* Space Crab: everything that is drawn and played with on a canvas.
   SpacePlay.stage(view)     a canvas that fills the view; show(scene) puts a scene on it
   SpacePlay.portrait(...)   a scene that only shows a planet
   SpacePlay.plays[name](g)  the activity of a stop. g is the game around it (see tryIt in space-crab.js):
                             g.step() when a part is done, g.pads([...]) for big buttons that do the same
   SpacePlay.flight(view, o) the rocket flight
   A scene is { draw(c, S, dt, t), down(x, y), move(x, y, dx, dy), up() }; S.W and S.H are the size in CSS pixels. */
const SpacePlay = (() => {
'use strict';

const ART = '/assets/clay/space/', TAU = Math.PI * 2;
const INK = '#40264f', PAPER = '#fffdf8', YELLOW = '#ffe27a';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = d => ((d + 180) % 360 + 360) % 360 - 180;
const ease = k => k * k * (3 - 2 * k);
const rnd = (a, b) => a + Math.random() * (b - a);

const pictures = {};
function picture(name) {
  if (!pictures[name]) { pictures[name] = new Image(); pictures[name].src = ART + name + '.webp'; }
  return pictures[name];
}
/* a picture with its centre at x, y and a width of w; angle in radians */
function put(c, name, x, y, w, angle, flip) {
  const p = typeof name === 'string' ? picture(name) : name;
  if (!p.width || p.complete === false) return;
  const h = w * p.height / p.width;
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (flip) c.scale(-1, 1);
  c.drawImage(p, -w / 2, -h / 2, w, h);
  c.restore();
}
function words(c, text, x, y, size, colour, align) {
  c.font = '600 ' + size + 'px Fredoka, system-ui, sans-serif';
  c.textAlign = align || 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size / 3.2;
  c.strokeStyle = colour === INK ? PAPER : INK;
  c.strokeText(text, x, y);
  c.fillStyle = colour || PAPER;
  c.fillText(text, x, y);
}
/* a rounded name tag */
function tag(c, text, x, y, size) {
  c.font = '600 ' + size + 'px Fredoka, system-ui, sans-serif';
  const w = c.measureText(text).width + size * 1.2, h = size * 1.7;
  c.fillStyle = PAPER;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  c.fill();
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + 1);
}

/* ---------- the canvas ---------- */
function stage(view) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  canvas.className = 'sx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  view.prepend(canvas);
  const S = { W: 1, H: 1, c, canvas, held: [], down: false, show(s) { S.held.length = 0; S.down = false; scene = s; if (s.start) s.start(S); } };
  let scene = null, then = 0, began = 0, lastX = 0, lastY = 0;
  function size() {
    const r = view.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    S.W = Math.max(1, r.width);
    S.H = Math.max(1, r.height);
    canvas.width = Math.round(S.W * d);
    canvas.height = Math.round(S.H * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    if (scene && scene.resize) scene.resize(S);
  }
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => {
    if (!scene) return;
    [lastX, lastY] = at(e);
    S.down = true;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    if (scene.down) scene.down(lastX, lastY, S);
  });
  canvas.addEventListener('pointermove', e => {
    if (!scene || !scene.move || (!S.down && !scene.hover)) return;
    const [x, y] = at(e);
    scene.move(x, y, x - lastX, y - lastY, S);
    lastX = x; lastY = y;
  });
  ['pointerup', 'pointercancel'].forEach(k => canvas.addEventListener(k, () => { if (!S.down) return; S.down = false; if (scene && scene.up) scene.up(S); }));
  function frame(now) {
    if (!canvas.isConnected) { ro.disconnect(); return; }
    const dt = Math.min(.05, (now - then) / 1000 || 0);
    then = now;
    began = began || now;
    S.held.forEach(fn => fn(dt));
    c.clearRect(0, 0, S.W, S.H);
    if (scene) scene.draw(c, S, dt, (now - began) / 1000);
    requestAnimationFrame(frame);
  }
  const ro = new ResizeObserver(size);
  ro.observe(view);
  size();
  requestAnimationFrame(frame);
  return S;
}

/* ---------- the Earth: a real map wrapped around a ball ---------- */
const PITCH = 14 * Math.PI / 180;                      // we look down on it a little, so Canada shows well
const LIGHT = [-Math.sin(Math.PI / 3), 0, Math.cos(Math.PI / 3)];   // the Sun: to the left, and a bit in front
let mapData = null;
function earthMap() {
  if (mapData) return mapData;
  const p = picture('earth-map');
  if (!p.complete || !p.naturalWidth) return null;
  const k = document.createElement('canvas');
  k.width = 1024; k.height = 512;
  const x = k.getContext('2d', { willReadFrequently: true });
  x.drawImage(p, 0, 0, 1024, 512);
  return mapData = x.getImageData(0, 0, 1024, 512).data;
}
/* globe(size).draw(c, x, y, r, lon, sunlit): lon is the longitude in the middle */
function globe(n) {
  const k = document.createElement('canvas'), x = k.getContext('2d'), out = x.createImageData(n, n), px = new Uint32Array(out.data.buffer);
  k.width = k.height = n;
  const row = new Int32Array(n * n), turn = new Float32Array(n * n), sun = new Float32Array(n * n), shade = new Float32Array(n * n), edge = new Uint8Array(n * n);
  for (let j = 0, i = 0; j < n; j++) for (let l = 0; l < n; l++, i++) {
    const a = (l + .5) / n * 2 - 1, b = 1 - (j + .5) / n * 2, d = a * a + b * b;
    if (d >= 1) continue;
    const z = Math.sqrt(1 - d);
    edge[i] = Math.min(255, (1 - Math.sqrt(d)) * n / 2 * 255);
    const up = b * Math.cos(PITCH) + z * Math.sin(PITCH), out2 = z * Math.cos(PITCH) - b * Math.sin(PITCH);
    row[i] = clamp(Math.floor((.5 - Math.asin(up) / Math.PI) * 512), 0, 511) * 1024;
    turn[i] = Math.atan2(a, out2) / TAU;
    const lit = clamp((a * LIGHT[0] + z * LIGHT[2] + .07) / .16, 0, 1);
    sun[i] = .2 + .85 * ease(lit);
    shade[i] = .72 + .34 * clamp(-a * .45 + b * .5 + z * .75, 0, 1);
  }
  let drawn = null;
  return {
    draw(c, cx, cy, r, lon, sunlit) {
      const map = earthMap(), id = Math.round(lon * 3) + (sunlit ? 's' : '');
      if (!map) return;
      if (drawn !== id) {
        drawn = id;
        const from = lon / 360 + .5 + 2;
        for (let i = 0; i < px.length; i++) {
          if (!edge[i]) continue;
          const u = from + turn[i], q = (row[i] + Math.floor((u - Math.floor(u)) * 1024)) * 4, f = sunlit ? sun[i] : shade[i];
          const cold = sunlit ? 1 + (1 - Math.min(1, f)) * .5 : 1;
          px[i] = edge[i] << 24 | Math.min(255, map[q + 2] * f * cold) << 16 | Math.min(255, map[q + 1] * f) << 8 | Math.min(255, map[q] * f);
        }
        x.putImageData(out, 0, 0);
      }
      c.drawImage(k, cx - r, cy - r, r * 2, r * 2);
    }
  };
}
/* where a place is on the ball: [x, y, facing us, sunlight], x and y from -1 to 1 */
function spot(lat, lon, mid) {
  const a = lat * Math.PI / 180, b = (lon - mid) * Math.PI / 180;
  const x = Math.cos(a) * Math.sin(b), y = Math.sin(a), z = Math.cos(a) * Math.cos(b);
  const y2 = y * Math.cos(PITCH) - z * Math.sin(PITCH), z2 = z * Math.cos(PITCH) + y * Math.sin(PITCH);
  return [x, -y2, z2, x * LIGHT[0] + z2 * LIGHT[2]];
}

/* ---------- parts that several scenes share ---------- */
const RING = .3;      // how flat the rings look
function ringHalf(c, x, y, r, front, alpha, angle) {
  const p = picture('rings');
  if (!p.complete || !p.naturalWidth) return;
  c.save();
  c.globalAlpha = alpha == null ? 1 : alpha;
  c.translate(x, y);
  if (angle) c.rotate(angle);
  c.beginPath();
  c.rect(-r * 3, front ? 0 : -r * 3, r * 6, r * 3);
  c.clip();
  c.scale(1, RING);
  c.drawImage(p, -r * 2.3, -r * 2.3, r * 4.6, r * 4.6);
  c.restore();
}
function planet(c, id, x, y, r, t, ball) {
  if (id === 'saturn') {
    ringHalf(c, x, y, r, false, 1, -.2);
    put(c, 'saturn-ball', x, y, r * 2, -.2);
    ringHalf(c, x, y, r, true, 1, -.2);
  } else if (id === 'earth' && ball) ball.draw(c, x, y, r, -95 - t * 9);
  else put(c, id, x, y, r * (id === 'sun' ? 2.5 : 2), id === 'sun' ? t * .05 : 0);
}
/* true once a thing has been right for a moment, so passing by does not count */
function hold(seconds) {
  let time = 0;
  return (right, dt) => { time = right ? time + dt : 0; return time > seconds; };
}
/* a puff of little stars for something that worked */
function sparkle() {
  const bits = [];
  return {
    add(x, y, n) { for (let i = 0; i < (n || 10); i++) { const a = rnd(0, TAU), v = rnd(60, 190); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, s: rnd(9, 20), a: rnd(0, 6) }); } },
    draw(c, dt) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.life -= dt * 1.5;
        if (b.life <= 0) { bits.splice(i, 1); continue; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        c.globalAlpha = b.life;
        put(c, 'star', b.x, b.y, b.s, b.a + b.life * 3);
      }
      c.globalAlpha = 1;
    }
  };
}
/* the rocket, with the child in its window; faces right */
const WINDOW = { x: .017, y: -.003, r: .146 };        // of the picture's width, from its centre
function rocket(c, x, y, w, face, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle || 0);
  put(c, 'rocket', 0, 0, w);
  if (face) {
    const r = WINDOW.r * w;
    c.beginPath();
    c.arc(WINDOW.x * w, WINDOW.y * w, r, 0, TAU);
    c.clip();
    const s = r * 2.05, h = s * face.height / face.width;
    c.drawImage(face, WINDOW.x * w - s / 2, WINDOW.y * w + r * 1.02 - h, s, h);
  }
  c.restore();
}

function portrait({ id }) {
  const ball = id === 'earth' ? globe(320) : null;
  return {
    draw(c, S, dt, t) {
      const r = Math.min(S.W, S.H) * (id === 'saturn' ? .21 : .34);
      planet(c, id, S.W / 2, S.H * .53 + Math.sin(t * .9) * r * .035, r, t, ball);
    }
  };
}

/* ---------- the flight ---------- */
function flight(view, o) {
  const S = stage(view), stars = [], rocks = [], puffs = [], trail = [], glitter = sparkle();
  const me = { stars: 0, face: null };
  let x = 0, y = 0, tx = null, ty = null, time = 0, hit = 0, nextStar = 1, nextRock = 4, wave = 0, told = false, over = false, tilt = 0;
  const keys = new Set(), ball = o.to === 'earth' ? globe(260) : null;
  const key = e => {
    if (!S.canvas.isConnected) { removeEventListener('keydown', key); removeEventListener('keyup', key); return; }
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    if (e.type === 'keydown') keys.add(e.key); else keys.delete(e.key);
  };
  addEventListener('keydown', key);
  addEventListener('keyup', key);
  const steer = (px, py) => { tx = px; ty = py; };
  S.show({
    hover: true,
    start() { x = -S.W * .2; y = S.H * .5; },
    down: steer, move: steer,
    draw(c, S, dt) {
      const { W, H } = S, w = clamp(Math.min(W * .3, H * .32), 96, 210), speed = Math.max(W * .3, 210);
      time += dt;
      const left = o.seconds - time, landing = left < 0;
      /* steering */
      if (keys.size) {
        tx = x + ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * 130;
        ty = y + ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * 130;
      }
      const goalX = landing ? W * .74 : clamp(tx == null ? W * .28 : tx, w * .5, W * .72), goalY = landing ? H * .5 : clamp(ty == null ? H * .5 : ty, w * .3 + 60, H - w * .3);
      const pull = 1 - Math.exp(-dt * (landing ? 2.2 : 5)), oldY = y;
      x += (goalX - x) * pull;
      y += (goalY - y) * pull;
      tilt += (clamp((y - oldY) / Math.max(dt, .001) / 900, -.4, .4) - tilt) * Math.min(1, dt * 8);
      hit = Math.max(0, hit - dt);

      /* the place we are going to slides in at the end */
      if (left < 5) {
        const k = ease(clamp((5 - left) / 5, 0, 1)), r = Math.min(W, H) * (o.to === 'saturn' ? .2 : .3);
        planet(c, o.to, W * 1.35 - W * .57 * k, H * .5, r, time, ball);
        if (!told) { told = true; o.nearly(); }
      }

      /* stars come in waves, rocks one by one */
      if (time > nextStar && left > 3.5) {
        const n = 5, mid = rnd(.28, .72), size = rnd(-.16, .16);
        for (let i = 0; i < n; i++) stars.push({ x: W + 40 + i * 78, y: H * clamp(mid + size * Math.sin(i * 1.1 + wave), .16, .9), a: rnd(0, 6) });
        wave++;
        nextStar = time + rnd(1.9, 2.5);
      }
      if (time > nextRock && left > 4) {
        rocks.push({ x: W + 90, y: H * rnd(.18, .88), v: rnd(1, 1.5), s: rnd(.36, .62) * w, a: rnd(0, 6), spin: rnd(-1.4, 1.4), kind: Math.random() < .5 ? 'rock1' : 'rock2', vy: 0 });
        nextRock = time + rnd(1.3, 2.2) / o.rocks;
      }
      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.x -= speed * dt;
        put(c, 'star', s.x, s.y, 46 + Math.sin(time * 5 + s.a) * 4, Math.sin(time * 2 + s.a) * .3);
        if (Math.abs(s.x - x) < w * .5 + 12 && Math.abs(s.y - y) < w * .27 + 16) {
          stars.splice(i, 1);
          glitter.add(s.x, s.y, 6);
          me.stars++;
          o.caught(me.stars);
        } else if (s.x < -50) stars.splice(i, 1);
      }
      for (let i = rocks.length - 1; i >= 0; i--) {
        const r = rocks[i];
        r.x -= speed * r.v * dt; r.y += r.vy * dt; r.a += r.spin * dt;
        put(c, r.kind, r.x, r.y, r.s, r.a);
        if (!hit && !landing && !r.vy && Math.hypot((r.x - x) / (w * .43 + r.s * .4), (r.y - y) / (w * .22 + r.s * .4)) < 1) {
          hit = 1;                                   // a bump: a wobble, never the end of the flight
          r.vy = r.y > y ? 260 : -260;
          r.spin = 7;
          o.sfx('bump');
        }
        if (r.x < -120 || r.y < -120 || r.y > H + 120) rocks.splice(i, 1);
      }

      /* the trail behind the rocket */
      const shrink = landing ? Math.max(.25, 1 + left * .42) : 1, tail = x - w * .46 * shrink;
      if (o.trail === 'rainbow') {
        trail.unshift([tail, y]);
        if (trail.length > 46) trail.pop();
        ['#ff7f73', '#ffb35c', '#ffe27a', '#8fdca8', '#7cc8f5', '#b794f6'].forEach((colour, i) => {
          c.strokeStyle = colour;
          c.lineWidth = w * .05 * shrink;
          c.lineCap = 'round';
          c.beginPath();
          trail.forEach(([, py], n) => c[n ? 'lineTo' : 'moveTo'](tail - n * 7, py + (i - 2.5) * w * .046 * shrink + Math.sin(time * 6 - n * .3) * 3));
          c.stroke();
        });
      } else if (Math.random() < dt * 34) puffs.push({ x: tail, y: y + rnd(-.07, .07) * w, life: 1, s: rnd(.1, .2) * w * shrink, vy: rnd(-26, 26) });
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.life -= dt * (o.trail === 'fire' ? 1.7 : .9);
        if (p.life <= 0) { puffs.splice(i, 1); continue; }
        p.x -= speed * .8 * dt; p.y += p.vy * dt;
        c.globalAlpha = Math.min(1, p.life * 1.6);
        c.beginPath();
        if (o.trail === 'bubbles') {
          c.arc(p.x, p.y, p.s * .7, 0, TAU);
          c.fillStyle = 'rgba(154,216,247,.45)'; c.fill();
          c.strokeStyle = '#d8f2ff'; c.lineWidth = 3; c.stroke();
        } else if (o.trail === 'hearts') {
          const s = p.s * .8;
          c.moveTo(p.x, p.y + s);
          c.bezierCurveTo(p.x - s * 1.8, p.y - s * .4, p.x - s * .7, p.y - s * 1.4, p.x, p.y - s * .4);
          c.bezierCurveTo(p.x + s * .7, p.y - s * 1.4, p.x + s * 1.8, p.y - s * .4, p.x, p.y + s);
          c.fillStyle = '#ff8fb0'; c.fill();
        } else {
          c.arc(p.x, p.y, p.s * (.45 + p.life * .75), 0, TAU);
          c.fillStyle = p.life > .72 ? '#fff0a8' : p.life > .4 ? '#ffb347' : '#ff7f5c'; c.fill();
        }
      }
      c.globalAlpha = 1;
      rocket(c, x, y, w * shrink, me.face, tilt + (hit ? Math.sin(hit * 26) * hit * .35 : 0));
      glitter.draw(c, dt);
      if (left < -1.7 && !over) { over = true; o.done(); }
    }
  });
  return me;
}

/* ---------- the activities ---------- */
const plays = {
  /* The Sun: fly near and far, and see how much light arrives */
  light(g) {
    const ids = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'], at = [.24, .31, .385, .46, .575, .71, .84, .94], size = [.35, .5, .55, .42, 1.05, .72, .7, .7];
    const rays = [], glitter = sparkle(), still = hold(.7);
    let x = .5, part = 0, wait = 0, locked = false, face = null;
    if (g.suit) CrabcakeAvatar.still({ view: 'head', height: 200 }).then(k => { face = k; }).catch(() => {});
    const go = d => { x = clamp(x + d, .19, .96); };
    g.pads([['◀', 'Closer to the Sun', true, dt => go(-dt * .3)], ['▶', 'Farther from the Sun', true, dt => go(dt * .3)]]);
    const power = p => clamp(1.12 - Math.pow((p - .19) / .77, .55) * 1.05, .06, 1);
    return {
      down(px, py, S) { x = clamp(px / S.W, .19, .96); },
      move(px, py, dx, dy, S) { x = clamp(px / S.W, .19, .96); },
      draw(c, S, dt, t) {
        const { W, H } = S, u = Math.min(H * .1, W * .05), py = H * .4, sy = H * .68;
        const glow = c.createRadialGradient(0, H * .5, H * .1, 0, H * .5, W);
        glow.addColorStop(0, 'rgba(255,226,122,.75)'); glow.addColorStop(.3, 'rgba(255,205,110,.28)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
        c.fillStyle = glow;
        c.fillRect(0, 0, W, H);
        if (rays.length < 90 && Math.random() < dt * 60) rays.push({ a: rnd(-.75, .75), d: 0 });
        c.fillStyle = '#ffe9a0';
        for (let i = rays.length - 1; i >= 0; i--) {
          const r = rays[i];
          r.d += dt * W * .33;
          if (r.d > W) { rays.splice(i, 1); continue; }
          c.globalAlpha = clamp(1.1 - r.d / W, .1, 1);
          c.beginPath();
          c.arc(Math.cos(r.a) * r.d, H * .5 + Math.sin(r.a) * r.d, 3.4, 0, TAU);
          c.fill();
        }
        c.globalAlpha = 1;
        put(c, 'sun', -W * .02, H * .5, Math.min(H * .95, W * .32), t * .05);
        const near = at.reduce((b, p, i) => Math.abs(p - x) < Math.abs(at[b] - x) ? i : b, 0);
        ids.forEach((id, i) => planet(c, id, W * at[i], py, u * size[i] * (i === near ? 1.15 : 1), 0));
        const label = ids[near][0].toUpperCase() + ids[near].slice(1);
        tag(c, label, clamp(W * at[near], 50, W - 55), py - u * size[near] - clamp(H * .07, 24, 36), clamp(H * .045, 14, 20));
        rocket(c, W * x, sy + Math.sin(t * 2) * 4, clamp(W * .15, 80, 150), face);
        const p = power(x), n = Math.round(p * 5), s = clamp(H * .075, 24, 42);
        c.fillStyle = 'rgba(64,38,79,.75)';
        c.beginPath();
        c.roundRect(W * .58 - s * 3.4, H - s * 1.75, s * 6.8, s * 1.5, s * .75);
        c.fill();
        for (let i = 0; i < 5; i++) { c.globalAlpha = i < n ? 1 : .22; put(c, 'sun', W * .58 + (i - 2) * s * 1.25, H - s, s * (i < n ? 1.1 : .9)); }
        c.globalAlpha = 1;
        glitter.draw(c, dt);
        wait -= dt;
        const ok = [x < at[0] + .02, x > at[7] - .035, Math.abs(x - at[2]) < .035][part];
        if (!locked && wait < 0 && still(ok, dt)) {
          glitter.add(W * x, sy, 16);
          wait = 1.2;
          part++;
          if (!g.step()) locked = true;
        }
      }
    };
  },

  /* Mercury: one trip around the Sun for Earth, and four for Mercury */
  race(g) {
    let turn = 0, laps = 0, over = false;
    const go = dt => { if (!over) turn += dt / 13; }, ball = globe(120), glitter = sparkle();
    let pressing = false;
    g.pads([['Go!', '', true, go]]);
    return {
      down() { pressing = true; }, up() { pressing = false; },
      draw(c, S, dt, t) {
        const { W, H } = S;
        if (pressing) go(dt);
        turn = Math.min(1, turn);
        const x = W / 2, y = H * .58, big = [Math.min(W * .42, H * .85), H * .33], small = [big[0] * .44, big[1] * .44], u = Math.min(W, H);
        [big, small].forEach(o => {
          c.beginPath(); c.ellipse(x, y, o[0], o[1], 0, 0, TAU);
          c.strokeStyle = 'rgba(255,253,248,.35)'; c.lineWidth = 5; c.setLineDash([2, 14]); c.lineCap = 'round'; c.stroke(); c.setLineDash([]);
        });
        c.strokeStyle = PAPER; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y - small[1] + 12); c.lineTo(x, y - big[1] - u * .11); c.stroke();
        c.fillStyle = '#ff7f73'; c.beginPath(); c.moveTo(x + 2, y - big[1] - u * .115); c.lineTo(x + u * .1, y - big[1] - u * .08); c.lineTo(x + 2, y - big[1] - u * .045); c.fill();
        const place = (o, k) => { const a = -Math.PI / 2 - k * TAU; return [x + Math.cos(a) * o[0], y + Math.sin(a) * o[1]]; };
        const m = place(small, turn * 4.15), e = place(big, turn);
        put(c, 'sun', x, y, u * .19, t * .1);
        put(c, 'mercury', m[0], m[1], u * .1);
        ball.draw(c, e[0], e[1], u * .075, -95 - t * 30);
        const now = Math.floor(turn * 4.15);
        if (now > laps) { laps = now; g.count(laps); g.sfx('star'); glitter.add(m[0], m[1], 10); }
        for (let i = 0; i < laps; i++) put(c, 'mercury', 34 + i * 44, H - 34, 36);
        glitter.draw(c, dt);
        if (turn >= 1 && !over) { over = true; g.cheer(); glitter.add(e[0], e[1], 24); setTimeout(() => { if (S.canvas.isConnected) g.step(); }, 1300); }
      }
    };
  },

  /* Venus: wipe away the clouds */
  clouds(g) {
    const N = 480, cover = document.createElement('canvas'), k = cover.getContext('2d'), CELLS = 14, wiped = new Set(), inside = [];
    cover.width = cover.height = N;
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) if (Math.hypot(i + .5 - CELLS / 2, j + .5 - CELLS / 2) < CELLS * .46) inside.push([i, j]);
    let made = false, over = false, fade = 1, S0 = null, tick = 0;
    const geo = S => ({ x: S.W / 2, y: S.H * .53, r: Math.min(S.W, S.H) * .38 });
    function wipe(px, py, size) {                      // in units of the cover picture
      if (!made || over) return;
      const r = N * (size || .13), f = k.createRadialGradient(px, py, r * .4, px, py, r);
      f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent');
      k.globalCompositeOperation = 'destination-out';
      k.fillStyle = f;
      k.fillRect(px - r, py - r, r * 2, r * 2);
      inside.forEach(([i, j], n) => { if (Math.hypot((i + .5) / CELLS * N - px, (j + .5) / CELLS * N - py) < r * .8) wiped.add(n); });
      if (Date.now() - tick > 260) { tick = Date.now(); g.sfx('pop'); }
      if (wiped.size > inside.length * .8) { over = true; g.step(); }
    }
    const from = (x, y) => { const o = geo(S0); wipe((x - o.x + o.r) / (o.r * 2) * N, (y - o.y + o.r) / (o.r * 2) * N); };
    g.pads([['Wipe!', '', false, () => {
      const next = inside.findIndex((_, n) => !wiped.has(n));
      if (next >= 0) wipe((inside[next][0] + .5) / CELLS * N, (inside[next][1] + .5) / CELLS * N, .22);
    }]]);
    return {
      start(S) { S0 = S; },
      down: from,
      move(x, y, dx, dy) { const n = Math.ceil(Math.hypot(dx, dy) / 14) || 1; for (let i = 1; i <= n; i++) from(x - dx + dx * i / n, y - dy + dy * i / n); },
      draw(c, S, dt, t) {
        const o = geo(S), p = picture('venus');
        if (!made && p.complete && p.naturalWidth) { made = true; k.drawImage(p, 0, 0, N, N); }
        put(c, 'venus-ground', o.x, o.y, o.r * 1.84);
        if (over) fade = Math.max(0, fade - dt);
        c.globalAlpha = fade;
        if (fade) c.drawImage(cover, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
        c.globalAlpha = 1;
      }
    };
  },

  /* Earth: turn it, and see where it is day and where it is night */
  spin(g) {
    const ball = globe(420), still = hold(.65), glitter = sparkle();
    const HERE = [52, -95], THERE = [-25, 134];
    let lon = 165, part = 0, over = false, wait = 0, r = 100, when = '';
    const turn = d => { lon = wrap(lon + d); };
    g.pads([['◀', 'Turn left', true, dt => turn(dt * 70)], ['▶', 'Turn right', true, dt => turn(-dt * 70)]]);
    function pin(c, x, y, [lat, l], name, colour) {
      const [a, b, front] = spot(lat, l, lon);
      if (front < .04) return;
      const px = x + a * r, py = y + b * r, s = clamp(r * .1, 14, 24);
      c.fillStyle = colour;
      c.beginPath(); c.arc(px, py, s * .42, 0, TAU); c.fill();
      c.strokeStyle = PAPER; c.lineWidth = 3; c.stroke();
      tag(c, name, px, py - s * 1.6, s);
    }
    return {
      move(x, y, dx) { turn(-dx / r * 57); },
      draw(c, S, dt, t) {
        const { W, H } = S, x = W * .56, y = H * .53;
        r = Math.min(W * .4, H * .4);
        const glow = c.createRadialGradient(0, y, 10, 0, y, W * .62);
        glow.addColorStop(0, 'rgba(255,226,122,.85)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
        c.fillStyle = glow;
        c.fillRect(0, 0, W, H);
        put(c, 'sun', -W * .015, y, Math.min(W * .3, H * .5), t * .05);
        ball.draw(c, x, y, r, lon, true);
        pin(c, x, y, HERE, 'Canada', '#ff5a4f');
        pin(c, x, y, THERE, 'Australia', '#ffb02e');
        glitter.draw(c, dt);
        const here = wrap(HERE[1] - lon), light = spot(HERE[0], HERE[1], lon)[3], there = wrap(THERE[1] - lon);
        const now = light > .02 ? 'day' : 'night';
        if (now !== when) {                           // the child at home in Canada wakes up or gets sleepy
          when = now;
          g.corner.dataset.when = now;
          g.act(now === 'day' ? 'wave' : 'idle', now === 'day' ? 2.5 : 0);
        }
        wait -= dt;
        const ok = [here > -80 && here < 6, light < -.12, Math.abs(there + 55) < 26][part];
        if (!over && wait < 0 && still(ok, dt)) {
          glitter.add(x, y, 18);
          wait = 1.2;
          part++;
          if (!g.step()) over = true;
        }
      }
    };
  },

  /* The Moon: jump for stars, slowly and very high */
  jump(g) {
    const STARS = [[.14, .34], [.33, .17], [.52, .36], [.71, .2], [.88, .33]].map(([x, y]) => ({ x, y, got: false }));
    const FLY = 2.5, glitter = sparkle();
    let sheet = null, x = .5, from = .5, to = .5, air = -1, got = 0, happy = 0, left = false;
    if (g.suit) CrabcakeAvatar.sheet({ height: 256, actions: ['idle', 'cheer', 'jump'], state: g.suit }).then(s => { sheet = s; }).catch(() => {});
    function jump(target) {
      if (air >= 0) return;
      from = x; to = clamp(target, .07, .93); air = 0; left = to < from;
      g.sfx('boing');
    }
    g.pads([['◀', 'Jump left', false, () => jump(x - .19)], ['Jump!', '', false, () => jump(x)], ['▶', 'Jump right', false, () => jump(x + .19)]]);
    return {
      down(px, py, S) { jump(px / S.W); },
      draw(c, S, dt, t) {
        const { W, H } = S, floor = H * .9, tall = clamp(H * .34, 90, 230), high = H * .5;
        let up = 0;
        if (air >= 0) {
          air += dt / FLY;
          if (air >= 1) { air = -1; x = to; } else { x = from + (to - from) * air; up = 4 * high * air * (1 - air); }
        }
        const line = floor - tall * .86 - high / 6;      // about a sixth of the height, as on Earth
        c.setLineDash([10, 10]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,253,248,.7)';
        c.beginPath(); c.moveTo(0, line); c.lineTo(W, line); c.stroke(); c.setLineDash([]);
        words(c, 'A jump on Earth', 12, line - 16, clamp(H * .04, 14, 19), PAPER, 'left');
        STARS.forEach((s, i) => { if (!s.got) put(c, 'star', s.x * W, s.y * H + Math.sin(t * 2 + i) * 5, clamp(H * .13, 44, 76), Math.sin(t * 1.4 + i) * .2); });
        const px = x * W, py = floor - up;
        c.fillStyle = 'rgba(64,38,79,.28)';
        c.beginPath(); c.ellipse(px, floor + 2, tall * .24 * (1 - up / high * .5), tall * .05, 0, 0, TAU); c.fill();
        if (sheet) {
          happy = Math.max(0, happy - dt);
          const a = sheet.animations[happy && !up ? 'cheer' : up ? 'jump' : 'idle'], k = tall / sheet.frameHeight * 1.05;
          const f = up ? a.start + Math.floor(a.frames * .5) : a.start + Math.floor(t * a.fps) % a.frames;    // held in mid-air
          c.save();
          c.translate(px, py + (up ? tall * .13 : 0));
          if (left) c.scale(-1, 1);
          c.drawImage(sheet.canvas, f % sheet.columns * sheet.frameWidth, Math.floor(f / sheet.columns) * sheet.frameHeight, sheet.frameWidth, sheet.frameHeight,
            -sheet.frameWidth * sheet.originX * k, -sheet.frameHeight * sheet.originY * k, sheet.frameWidth * k, sheet.frameHeight * k);
          c.restore();
        } else put(c, 'rocket', px, py - tall * .4, tall, -Math.PI / 2);
        STARS.forEach(s => {
          if (s.got || Math.abs(s.x * W - px) > tall * .42 || Math.abs(s.y * H - (py - tall * .55)) > tall * .6) return;
          s.got = true;
          got++;
          happy = 1.5;
          glitter.add(s.x * W, s.y * H, 14);
          g.sfx('star');
          g.count(got);
          if (got === 5) setTimeout(() => { if (S.canvas.isConnected) g.step(); }, 1500);
        });
        glitter.draw(c, dt);
      }
    };
  },

  /* Mars: drive the rover and find the ice */
  rover(g) {
    const SPOTS = [[.14, .28], [.4, .24], [.66, .28], [.88, .3], [.13, .72], [.38, .8], [.64, .78], [.88, .74]].sort(() => Math.random() - .5).slice(0, 3).map(([x, y]) => ({ x, y, got: 0 }));
    const glitter = sparkle(), marks = [];
    let x = .5, y = .52, tx = .5, ty = .52, left = false, next = 0, beep = 0, dug = 0, S0 = null;
    const drive = (dx, dy) => dt => { tx = clamp(x + dx * .12, .06, .94); ty = clamp(y + dy * .12, .18, .92); if (dt > .1) { x = tx; y = ty; } };
    g.pads([['◀', 'Drive left', true, drive(-1, 0)], ['▲', 'Drive up', true, drive(0, -1)], ['▼', 'Drive down', true, drive(0, 1)], ['▶', 'Drive right', true, drive(1, 0)]]);
    const aim = (px, py, S) => { tx = clamp(px / S.W, .06, .94); ty = clamp(py / S.H, .18, .92); };
    return {
      start(S) { S0 = S; },
      down: (px, py) => aim(px, py, S0), move: (px, py) => aim(px, py, S0),
      draw(c, S, dt, t) {
        const { W, H } = S, dx = (tx - x) * W, dy = (ty - y) * H, far = Math.hypot(dx, dy), go = Math.min(far, clamp(W * .34, 130, 330) * dt), size = clamp(Math.min(W * .24, H * .32), 84, 190);
        if (far > 1 && !dug) {
          x += dx / far * go / W; y += dy / far * go / H;
          if (Math.abs(dx) > 4) left = dx < 0;
          const m = marks[marks.length - 1];
          if (!m || Math.hypot(m[0] - x * W, m[1] - y * H) > 16) { marks.push([x * W, y * H]); if (marks.length > 90) marks.shift(); }
        }
        marks.forEach(([a, b]) => { c.fillStyle = 'rgba(110,40,25,.32)'; [-1, 1].forEach(k => { c.beginPath(); c.ellipse(a, b + size * .3 + k * 5, 6, 3, 0, 0, TAU); c.fill(); }); });
        SPOTS.forEach(s => {
          if (!s.got) return;
          s.got = Math.min(1, s.got + dt * 2);
          c.fillStyle = 'rgba(110,40,25,.55)';
          c.beginPath(); c.ellipse(s.x * W, s.y * H + size * .2, size * .42 * s.got, size * .19 * s.got, 0, 0, TAU); c.fill();
          put(c, 'ice', s.x * W, s.y * H + size * .08, size * .5 * ease(s.got));
        });
        const s = SPOTS[next], d = s ? Math.hypot((s.x - x) * W, (s.y - y) * H) : 1e9, near = s ? clamp(1.05 - d / (Math.hypot(W, H) * .5), 0, 1) : 0;
        const bob = far > 4 && !dug ? Math.sin(t * 22) * 1.6 : 0;
        put(c, 'rover', x * W, y * H + bob, size, 0, left);
        const n = Math.round(near * 5), u = size * .13;
        c.fillStyle = 'rgba(64,38,79,.85)';
        c.beginPath(); c.roundRect(x * W - u * 3.3, y * H - size * .66 - u * .75, u * 6.6, u * 1.5, u * .75); c.fill();
        for (let i = 0; i < 5; i++) {
          c.fillStyle = i < n ? (n > 3 ? '#8ff0ff' : YELLOW) : 'rgba(255,255,255,.2)';
          c.beginPath(); c.arc(x * W + (i - 2) * u * 1.2, y * H - size * .66, u * (i < n ? .46 : .36), 0, TAU); c.fill();
        }
        beep -= dt;
        if (s && !dug && n > 2 && far > 4 && beep < 0) { beep = 1.15 - near; g.sfx('beep'); }
        if (dug) dug = Math.max(0, dug - dt);
        if (s && !dug && d < size * .34) {
          s.got = .01;
          next++;
          dug = 1.1;
          tx = x; ty = y;
          glitter.add(s.x * W, s.y * H, 16);
          g.sfx('star');
          g.count(next);
          if (next === 3) setTimeout(() => { if (S.canvas.isConnected) g.step(); }, 1600);
        }
        for (let i = 0; i < 3; i++) { c.globalAlpha = i < next ? 1 : .35; put(c, 'ice', 36 + i * 50, 38, 42); }
        c.globalAlpha = 1;
        glitter.draw(c, dt);
      }
    };
  },

  /* Jupiter: how many Earths wide is it? */
  fit(g) {
    const drops = [], glitter = sparkle();
    let ready = 0;
    const add = () => {
      if (drops.length >= 11 || Date.now() < ready) return;
      ready = Date.now() + 450;
      drops.push(0);
      g.sfx('pop');
      g.count(drops.length);
      if (drops.length === 11) setTimeout(() => g.step(), 1700);
    };
    g.pads([['Add an Earth', '', false, add]]);
    return {
      down: add,
      draw(c, S, dt, t) {
        const { W, H } = S, r = Math.min(W * .47, H * .42), x = W / 2, y = H * .54, e = r / 11;
        put(c, 'jupiter', x, y, r * 2);
        c.strokeStyle = 'rgba(64,38,79,.5)'; c.lineWidth = 3; c.setLineDash([7, 8]);
        c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke(); c.setLineDash([]);
        drops.forEach((k, i) => {
          drops[i] = Math.min(1, k + dt * 2.6);
          const px = x - r + e * (2 * i + 1), k2 = ease(drops[i]), all = drops.length === 11 ? Math.sin(t * 6 + i * .6) * e * .25 : 0;
          put(c, 'earth', px, y - (1 - k2) * r + all, e * 2);
          if (k < 1 && drops[i] === 1 && i === 10) glitter.add(x, y, 30);
        });
        if (drops.length) words(c, drops.length + '', x, y - r * .45, clamp(r * .36, 40, 90), PAPER);
        glitter.draw(c, dt);
      }
    };
  },

  /* Saturn: put its rings back */
  rings(g) {
    const NEED = 90, bits = [], glitter = sparkle();
    let S0 = null, over = false, whole = 0, ready = 0;
    const geo = S => ({ x: S.W / 2, y: S.H * .53, r: Math.min(S.W / 5.1, S.H * .24) });
    const COLOURS = ['#f3e3c0', '#d9b98a', '#c8e9f7', '#fffaf0', '#e8cfa0'];
    function toss(px, py) {
      if (over || Date.now() < ready) return;
      ready = Date.now() + 180;
      const o = geo(S0), dx = (px - o.x) / o.r, dy = (py - o.y) / o.r / RING, d = clamp(Math.hypot(dx, dy), 1.4, 2.2), a = Math.atan2(dy, dx);
      for (let i = 0; i < 9; i++) bits.push({ d: clamp(d + rnd(-.16, .16), 1.32, 2.28), a: a + rnd(-.45, .45), s: rnd(.035, .095), k: rnd(-.6, 0), colour: COLOURS[i % 5], turn: rnd(0, 6), ice: i === 0 });
      g.sfx('pop');
      if (bits.length >= NEED) { over = true; glitter.add(o.x, o.y, 26); setTimeout(() => { if (S0.canvas.isConnected) g.step(); }, 1500); }
    }
    g.pads([['Throw!', '', false, () => { const o = geo(S0), a = rnd(0, TAU), d = rnd(1.4, 2.2) * o.r; toss(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * RING); }]]);
    return {
      start(S) { S0 = S; },
      down: toss,
      draw(c, S, dt, t) {
        const o = geo(S);
        if (over) whole = Math.min(1, whole + dt * .8);
        const pieces = front => bits.forEach(b => {
          const s = Math.sin(b.a);
          if ((s > 0) !== front || b.k <= 0) return;
          const x = o.x + Math.cos(b.a) * b.d * o.r, y = o.y + s * b.d * o.r * RING, size = b.s * o.r * b.k;
          if (b.ice) { put(c, 'ice', x, y, size * 3.2, b.turn); return; }
          c.fillStyle = b.colour;
          c.beginPath(); c.ellipse(x, y, size, size * .78, b.turn, 0, TAU); c.fill();
        });
        bits.forEach(b => { b.k = Math.min(1, b.k + dt * 3); b.a += dt * 1.5 * Math.pow(b.d, -1.5); });     // inner pieces go faster
        c.strokeStyle = 'rgba(255,253,248,.3)'; c.lineWidth = 3; c.setLineDash([3, 12]); c.lineCap = 'round';
        if (!over) [1.4, 2.2].forEach(d => { c.beginPath(); c.ellipse(o.x, o.y, d * o.r, d * o.r * RING, 0, 0, TAU); c.stroke(); });
        c.setLineDash([]);
        ringHalf(c, o.x, o.y, o.r, false, whole);
        pieces(false);
        put(c, 'saturn-ball', o.x, o.y, o.r * 2);
        ringHalf(c, o.x, o.y, o.r, true, whole);
        pieces(true);
        const w = Math.min(S.W * .6, 320), k = Math.min(1, bits.length / NEED);
        c.fillStyle = 'rgba(255,253,248,.25)'; c.beginPath(); c.roundRect(S.W / 2 - w / 2, S.H - 34, w, 16, 8); c.fill();
        if (k) { c.fillStyle = YELLOW; c.beginPath(); c.roundRect(S.W / 2 - w / 2, S.H - 34, Math.max(16, w * k), 16, 8); c.fill(); }
        glitter.draw(c, dt);
      }
    };
  },

  /* Uranus: tip the planets over */
  tilt(g) {
    const RAD = Math.PI / 180, GOALS = [23.4, 97.8], ball = globe(360), still = hold(.45), glitter = sparkle();
    let part = 0, angle = 0, over = false, swap = 0, S0 = null, wait = 0;
    const geo = S => ({ x: S.W / 2, y: S.H * .53, r: Math.min(S.W * .3, S.H * .29) });
    const tip = d => { if (!over && wait <= 0) angle = clamp(angle + d, -60, 150); };
    g.pads([['↺', 'Tip left', true, dt => tip(-dt * 45)], ['↻', 'Tip right', true, dt => tip(dt * 45)]]);
    return {
      start(S) { S0 = S; },
      move(x, y, dx, dy) {
        const o = geo(S0), a = Math.atan2(y - o.y, x - o.x), b = Math.atan2(y - dy - o.y, x - dx - o.x);
        tip(wrap((a - b) / RAD));
      },
      draw(c, S, dt, t) {
        const o = geo(S), goal = GOALS[part], near = Math.abs(angle - goal) < 7;
        const pole = (a, colour, dash) => {
          c.save();
          c.translate(o.x, o.y); c.rotate(a * RAD);
          c.strokeStyle = colour; c.lineWidth = dash ? 7 : 12; c.lineCap = 'round';
          c.setLineDash(dash ? [2, 15] : []);
          c.beginPath(); c.moveTo(0, -o.r * 1.42); c.lineTo(0, -o.r * .9); c.moveTo(0, o.r * .9); c.lineTo(0, o.r * 1.42); c.stroke();
          c.setLineDash([]);
          c.fillStyle = colour; c.beginPath(); c.arc(0, -o.r * 1.42, dash ? 13 : 16, 0, TAU); c.fill();
          c.restore();
        };
        if (!over) pole(goal, near ? '#9ff0c4' : PAPER, true);
        if (near && !S.down) angle += (goal - angle) * Math.min(1, dt * 9);
        c.save();
        c.translate(o.x, o.y);
        c.rotate(angle * RAD);
        const pop = 1 - Math.sin(clamp(swap, 0, 1) * Math.PI) * .3;
        c.scale(pop, pop);
        if (!part) ball.draw(c, 0, 0, o.r, -95 - t * 40);
        else {
          ringHalf(c, 0, 0, o.r * .8, false, .35);
          put(c, 'uranus', 0, 0, o.r * 2);
          c.save();                                    // pale bands show which way it spins
          c.beginPath(); c.arc(0, 0, o.r * .97, 0, TAU); c.clip();
          c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineCap = 'round'; c.lineWidth = o.r * .05;
          for (let i = 0; i < 6; i++) {
            const p = ((i * .37 + t * .22) % 1) * 2 - 1, y = o.r * (-.55 + i * .22), half = Math.sqrt(1 - (y / o.r) ** 2) * o.r, x = Math.sin(p * Math.PI / 2) * half;
            c.beginPath(); c.moveTo(x - half * .16 * Math.cos(p * 1.5), y); c.lineTo(x + half * .16 * Math.cos(p * 1.5), y); c.stroke();
          }
          c.restore();
          ringHalf(c, 0, 0, o.r * .8, true, .35);
        }
        c.restore();
        pole(angle, YELLOW);
        tag(c, part ? 'Uranus' : 'Earth', o.x, S.H - 28, 20);
        swap = Math.max(0, swap - dt * 1.6);
        wait -= dt;
        glitter.draw(c, dt);
        if (!over && wait < 0 && still(near, dt)) {
          glitter.add(o.x, o.y, 20);
          if (g.step()) { wait = 1; swap = 1; setTimeout(() => { part = 1; angle = 0; }, 320); } else over = true;
        }
      }
    };
  },

  /* Neptune: make the fastest wind */
  wind(g) {
    const MARKS = [[.32, 'car', '300'], [.64, 'jet', '900'], [.96, 'neptune', '2000']], glitter = sparkle();
    const streaks = Array.from({ length: 16 }, (_, i) => ({ y: -.82 + i * .11, p: rnd(0, 1), l: rnd(.12, .3) }));
    let v = 0, part = 0, turn = 0, over = false, whoosh = 0, S0 = null, wait = 0;
    const blow = d => {
      if (over || wait > 0) return;
      v = Math.min(1, v + d);
      if (Date.now() - whoosh > 700) { whoosh = Date.now(); g.sfx('wind'); }
    };
    g.pads([['Blow!', '', false, () => blow(.075)]]);
    return {
      start(S) { S0 = S; },
      move(x, y, dx) { blow(Math.min(.06, Math.abs(dx) / Math.min(S0.W, S0.H) * .1)); },
      draw(c, S, dt, t) {
        const { W, H } = S, r = Math.min(W * .32, H * .33), x = W / 2, y = H * .43;
        if (!over) v = Math.max(part ? MARKS[part - 1][0] - .06 : 0, v - dt * .055);
        turn += dt * (.05 + v * 1.5);
        put(c, 'neptune', x + (over ? Math.sin(t * 40) * 1.5 : 0), y, r * 2);
        c.save();
        c.beginPath(); c.arc(x, y, r * .985, 0, TAU); c.clip();
        c.lineCap = 'round';
        streaks.forEach((s, i) => {
          const half = Math.sqrt(1 - s.y * s.y) * r, p = ((s.p + turn * (i % 2 ? 1 : .8)) % 1) * 2 - 1, a = p * Math.PI / 2, long = (s.l + v * .5) * Math.cos(a);
          c.strokeStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(190,226,255,.8)';
          c.lineWidth = r * .045;
          c.beginPath(); c.moveTo(x + Math.sin(a) * half - half * long, y + s.y * r); c.lineTo(x + Math.sin(a) * half, y + s.y * r); c.stroke();
        });
        c.restore();
        /* the speed track */
        const w = Math.min(W * .84, 560), x0 = x - w / 2, ty = H - clamp(H * .1, 30, 50), u = clamp(Math.min(H * .1, W * .1), 34, 64);
        c.fillStyle = 'rgba(64,38,79,.75)'; c.beginPath(); c.roundRect(x0 - 8, ty - 13, w + 16, 26, 13); c.fill();
        c.fillStyle = over ? '#9ff0c4' : YELLOW; c.beginPath(); c.roundRect(x0, ty - 7, Math.max(14, w * v), 14, 7); c.fill();
        MARKS.forEach(([k, id, speed], i) => {
          c.globalAlpha = i <= part || over ? 1 : .5;
          put(c, id, x0 + w * k, ty - 13 - u * .5, id === 'neptune' ? u * .8 : u * 1.25);
          c.globalAlpha = 1;
          words(c, speed + ' km/h', clamp(x0 + w * k, 46, W - 50), ty + 24, 15, PAPER);
        });
        glitter.draw(c, dt);
        wait -= dt;
        if (!over && v >= MARKS[part][0]) {
          glitter.add(x0 + w * MARKS[part][0], ty - u * .6, 14);
          wait = 1;
          part++;
          if (!g.step()) { over = true; v = 1; }
        }
      }
    };
  }
};

return { stage, portrait, flight, plays };
})();
