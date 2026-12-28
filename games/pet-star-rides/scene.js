/* Draws a ride on a canvas: the far scenery, the track, the stars, and the pet and the child in their seats.
   Everything with a meaning is drawn here and not in CSS, because dark mode tools on some phones recolour CSS.
   One "span" is the way from the right edge of the screen to the front of the ride; it takes equally long on every screen. */
const RideScene = (() => {
  'use strict';
  const ART = '/assets/pet-star-rides/', V = '.webp?v=1', TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* In the picture's own pixels: rim is the top edge of the front wall (riders are hidden below it),
     base is where the wheels touch, seats are the middles of the two seats, kid and pet are their sizes */
  const RIDES = {
    coaster: { w: 720, h: 361, rim: 168, base: 352, seats: [212, 470], kid: 520, pet: 268, size: 1 },
    plane: { w: 720, h: 368, rim: 152, base: 250, seats: [330, 480], kid: 400, pet: 196, size: 1.2, prop: [672, 154, 134] },
    train: { w: 720, h: 265, rim: 136, base: 258, seats: [92, 262], kid: 400, pet: 196, size: 1.28, smoke: [650, 8] },
    car: { w: 720, h: 272, rim: 94, base: 268, seats: [214, 372], kid: 430, pet: 212, size: 1.14 }
  };
  const pictures = {};
  const picture = src => pictures[src] = pictures[src] || new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => { delete pictures[src]; done(null); }; i.src = src; });

  /* ---------- who rides ---------- */
  const riders = { sheet: null, pet: null, petId: '' };
  let sheetSize = 0;
  async function seatKid(height) {
    const h = Math.min(360, Math.ceil(height / 60) * 60);
    if (h <= sheetSize) return;
    sheetSize = h;
    riders.sheet = await CrabcakeAvatar.sheet({ height: h, fps: 10, actions: ['idle', 'cheer', 'oops', 'wave'] });
  }
  async function seatPet(id) { riders.petId = id; const p = await picture(CrabcakeAvatar.petImage(id)); if (riders.petId === id) riders.pet = p; }

  /* The ride with both riders. x, y: where the wheels touch, w: its width on the screen.
     o: { tilt, t, kid: 'idle', since: seconds in this move, hop: 0..1 for the pet, bounce } */
  function drawRide(c, ride, art, x, y, w, o) {
    const r = RIDES[ride], k = w / r.w, sheet = riders.sheet, pet = riders.pet;
    c.save(); c.translate(x, y); c.rotate(o.tilt || 0); c.scale(k, k); c.translate(-r.w / 2, -r.base + (o.bounce || 0) / k);
    if (art) c.drawImage(art, 0, 0, r.w, r.h);
    c.save(); c.beginPath(); c.rect(-400, -900, 1600, 900 + r.rim); c.clip();
    if (pet) {
      const s = r.pet, hop = (o.hop || 0) * 46, sway = calm ? 0 : Math.sin(o.t * 5) * .035;
      c.save(); c.translate(r.seats[0], r.rim + s * .3 - hop); c.rotate(sway - (o.tilt || 0) * .35); c.scale(1 + hop / 1500, 1 - hop / 1500 + (calm ? 0 : Math.sin(o.t * 7) * .012));
      c.drawImage(pet, -s / 2, -s, s, s); c.restore();
    }
    if (sheet) {
      const a = sheet.animations[o.kid] || sheet.animations.idle, i = a.start + Math.floor((calm ? .3 : o.since || 0) * a.fps) % a.frames;
      const h = r.kid, f = h / sheet.frameHeight, fw = sheet.frameWidth * f;
      c.save(); c.translate(r.seats[1], r.rim + h * .3); c.rotate(-(o.tilt || 0) * .35);
      c.drawImage(sheet.canvas, i % sheet.columns * sheet.frameWidth, Math.floor(i / sheet.columns) * sheet.frameHeight, sheet.frameWidth, sheet.frameHeight, -fw * sheet.originX, -h * sheet.originY, fw, h);
      c.restore();
    }
    c.restore();
    if (r.prop && o.spin) { // the propeller turns too fast to see
      const [px, py, pr] = r.prop, g = c.createRadialGradient(px, py, 4, px, py, pr);
      g.addColorStop(0, 'rgba(238,90,82,.0)'); g.addColorStop(.7, 'rgba(238,90,82,.34)'); g.addColorStop(1, 'rgba(255,240,230,.55)');
      c.fillStyle = g; c.beginPath(); c.ellipse(px, py, 26, pr, 0, 0, TAU); c.fill();
    }
    c.restore();
  }

  /* ---------- stars ---------- */
  const PLUMP = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .34 : .5; return [.5 + Math.cos(a) * r, .53 + Math.sin(a) * r]; });
  const HEX = { black: '#3b3444', white: '#ffffff', brown: '#9a5f3c' }, LABEL_COLOURS = ['yellow', 'pink', 'mint', 'orange', 'lilac'];
  let made = new Map();
  /* A star of radius r. what: a colour name, or the number or letter written on it. */
  function star(kind, what, colour, r) {
    const key = [kind, what, colour, r].join();
    if (made.has(key)) return made.get(key);
    const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), size = r * 2.5;
    c.width = c.height = Math.ceil(size * dpr);
    const x = c.getContext('2d'), put = (col, d) => { const p = ClayShapes.piece({ points: PLUMP, w: d, h: d, color: HEX[col] || col }), w = parseFloat(p.style.width); x.drawImage(p, (size - w) / 2, (size - w) / 2, w, w); };
    x.scale(dpr, dpr);
    put(colour === 'white' ? '#cdb4f5' : '#fffaf0', r * 2.24); put(colour, r * 1.96); // a rim, so it shows on any sky
    if (kind !== 'colour') {
      const small = String(what).length > 1;
      x.font = `700 ${r * (small ? .92 : 1.12)}px Fredoka, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#40264f';
      // centre what is really drawn; letters that hang down keep their place on the line
      const m = x.measureText(kind === 'letter' && /[a-z]/.test(what) ? 'x' : String(what));
      x.fillText(what, size / 2, size / 2 + r * .06 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    }
    made.set(key, c);
    return c;
  }

  /* ---------- the world ---------- */
  function create(canvas) {
    const c = canvas.getContext('2d');
    let W = 1, H = 1, dpr = 1, art = {}, ride = 'coaster', kind = 'colour', stars = [], bits = [], puffs = [], F = {}, clouds = [];
    const me = { t: 0, d: 0, speed: .3, stars: () => stars };
    const pose = { kid: 'idle', since: 0, till: 0, hop: 0, jolt: 0 };

    function size() {
      const w = innerWidth, h = innerHeight, k = Math.min(2, devicePixelRatio || 1);
      if (w === W && h === H && k === dpr) return;
      W = w; H = h; dpr = k; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); plan();
    }
    /* Where everything goes on this screen */
    function plan() {
      const tall = H > W, R = RIDES[ride], w = Math.min(W * (tall ? .5 : .27), H * (tall ? .3 : .5), 380) * R.size;
      const front = Math.max(8, W * .02) + w, x = front - w / 2, high = w / R.w * R.kid * .78 + w / R.w * R.rim;
      const pass = tall ? x + w * .1 : front, r = Math.round(Math.max(34, Math.min(58, Math.min(W, H) * .098)));
      const top = tall ? 176 : H < 480 ? 74 : 132;
      const amp = { coaster: H * (tall ? .055 : .1), plane: H * .05, train: H * .012, car: H * .02 }[ride];
      const base = { coaster: H * (tall ? .84 : .82), plane: H * (tall ? .8 : .78), train: H * (tall ? .88 : .87), car: H * (tall ? .88 : .87) }[ride];
      const low = tall ? base - amp - high * .72 : Math.min(H - r * 1.3, base + H * .02);
      F = { tall, w, x, front, pass, r, top: top + r, low: Math.max(low, top + r * 6), amp, base, span: W + r * 1.3 - pass };
      made = new Map();
      seatKid(w / R.w * R.kid * dpr);
    }
    const wave = wx => { const u = wx / F.span; return { coaster: Math.sin(u * 2.6) * .8 + Math.sin(u * 5.7 + 1) * .32, plane: Math.sin(me.t * .9) * .7 + Math.sin(me.t * 1.7) * .3, train: Math.sin(u * 1.7), car: Math.sin(u * 2.3) * .7 + Math.sin(u * 4.9) * .3 }[ride]; };
    const ground = x => F.base + F.amp * wave(me.d * F.span + x);

    /* ---------- things to draw ---------- */
    function sky() {
      const b = art.bg;
      if (!b) { c.fillStyle = '#8fd0f2'; c.fillRect(0, 0, W, H); return; }
      const h = Math.max(H, W * .575), w = h * b.width / b.height, off = me.d * F.span * .14 + w * .1;
      for (let i = Math.floor(off / w); i * w - off < W; i++) { // every second picture is mirrored, so the edges always meet
        const x = i * w - off;
        c.save(); if (i % 2) { c.translate(x + w, 0); c.scale(-1, 1); } else c.translate(x, 0);
        c.drawImage(b, 0, H - h, w + 1, h); c.restore();
      }
    }
    function line(dy, width, colour) {
      c.beginPath();
      for (let x = -20; x <= W + 20; x += 12) c[x < -19 ? 'moveTo' : 'lineTo'](x, ground(x) + dy);
      c.lineWidth = width; c.strokeStyle = colour; c.stroke();
    }
    /* Things that stand at even steps along the way */
    function every(step, draw) {
      const s = step * F.span, from = Math.floor((me.d * F.span - 60) / s);
      for (let i = from; i * s - me.d * F.span < W + 60; i++) draw(i * s - me.d * F.span, i);
    }
    const slope = x => Math.atan2(ground(x + 8) - ground(x - 8), 16);
    function fill(dy, colour) {
      c.beginPath(); c.moveTo(-20, H + 20);
      for (let x = -20; x <= W + 20; x += 14) c.lineTo(x, ground(x) + dy);
      c.lineTo(W + 20, H + 20); c.closePath(); c.fillStyle = colour; c.fill();
    }
    function track() {
      const k = Math.max(.7, F.w / 230); // the track is as chunky as the ride
      c.lineCap = c.lineJoin = 'round';
      if (ride === 'coaster') {
        every(.3, x => { // legs
          const y = ground(x);
          [[0, 13, '#c98a4c'], [-2.5, 6, '#f0c083']].forEach(([dx, w, col]) => { c.beginPath(); c.moveTo(x + dx * k, y + 8 * k); c.lineTo(x + dx * k, H + 20); c.lineWidth = w * k; c.strokeStyle = col; c.stroke(); });
        });
        line(16 * k, 13 * k, '#7d4fc0'); line(14 * k, 8 * k, '#a077e2');
        every(.075, x => { const y = ground(x); c.beginPath(); c.moveTo(x, y + 2 * k); c.lineTo(x, y + 16 * k); c.lineWidth = 7 * k; c.strokeStyle = '#ffd040'; c.stroke(); });
        line(3 * k, 12 * k, '#7d4fc0'); line(1 * k, 9 * k, '#b48cf0'); line(-1.500 * k, 3 * k, 'rgba(255,255,255,.55)');
      } else if (ride === 'train') {
        fill(15 * k, '#a8774d'); fill(24 * k, '#c4935f'); fill(44 * k, '#7fbf6a'); line(46 * k, 5 * k, 'rgba(255,255,255,.28)');
        every(.085, x => { c.save(); c.translate(x, ground(x)); c.rotate(slope(x)); c.beginPath(); c.moveTo(-8 * k, 12 * k); c.lineTo(8 * k, 12 * k); c.lineWidth = 13 * k; c.strokeStyle = '#6d4630'; c.stroke(); c.restore(); });
        line(4 * k, 9 * k, '#77708a'); line(2 * k, 5 * k, '#b9b3ca');
      } else if (ride === 'car') {
        fill(-4 * k, '#6b6079'); line(-4 * k, 6 * k, '#fff3d6'); fill(52 * k, '#e0a04a'); line(52 * k, 7 * k, '#f6c675');
        every(.17, x => { c.save(); c.translate(x, ground(x) + 24 * k); c.rotate(slope(x)); c.beginPath(); c.moveTo(-15 * k, 0); c.lineTo(15 * k, 0); c.lineWidth = 7 * k; c.strokeStyle = '#ffe27a'; c.stroke(); c.restore(); });
      }
    }
    function cloud(x, y, s, a) {
      c.globalAlpha = a; c.fillStyle = '#d6cdea'; blob(x, y + s * .09, s); c.fillStyle = '#fffaf6'; blob(x, y, s); c.globalAlpha = 1;
    }
    function blob(x, y, s) { c.beginPath(); [[-.5, .08, .24], [-.18, -.1, .34], [.2, -.04, .3], [.5, .1, .2], [0, .14, .3]].forEach(([dx, dy, r]) => { c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); }); c.fill(); }
    /* Clouds float by closer than the scenery, below the stars on the plane ride */
    function drift(front) {
      if (ride !== 'plane') return;
      clouds.forEach(q => {
        if (q.front !== front) return;
        const step = W + q.s * 3, x = ((q.x * step - me.d * F.span * q.v) % step + step) % step - q.s * 1.5;
        cloud(x, q.y * H, q.s, front ? .96 : .8);
      });
    }
    function wind() { // the faster, the more wind
      const n = calm ? 0 : Math.round(Math.max(0, (me.speed - .3) * 34));
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineCap = 'round'; c.lineWidth = 4;
      for (let i = 0; i < n; i++) { const p = (i * .618 + me.t * (1.1 + i % 3 * .3)) % 1, x = W * (1.15 - p * 1.4), y = H * (.16 + (i * .37 % 1) * .6); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40 + me.speed * 90, y); c.stroke(); }
    }
    function finishGate() {
      if (me.end === undefined) return;
      const x = F.x + (me.end - me.d) * F.span, k = Math.max(.7, F.w / 230);
      if (x > W + 200 || x < -200) return;
      const y = ride === 'plane' ? F.base + F.w * .2 : ground(x), top = y - F.w * 1.22, half = F.w * .3;
      [-half, half].forEach(dx => { [[0, 16, '#d5533f'], [-3, 7, '#ff8f7e']].forEach(([o, w, col]) => { c.beginPath(); c.moveTo(x + dx + o * k, y + 10); c.lineTo(x + dx + o * k, top); c.lineCap = 'round'; c.lineWidth = w * k; c.strokeStyle = col; c.stroke(); }); });
      const cell = half / 2.5, bw = half * 2 + cell; c.save(); c.translate(x - bw / 2, top - cell);
      c.fillStyle = '#fffaf0'; c.beginPath(); if (c.roundRect) c.roundRect(-5, -5, bw + 10, cell * 2 + 10, 12); else c.rect(-5, -5, bw + 10, cell * 2 + 10); c.fill();
      c.fillStyle = '#5b3d6e'; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) c.fillRect(i * cell, j * cell, cell, cell);
      c.restore();
    }
    const starX = s => F.pass + (s.at - me.d) * F.span, starY = s => F.top + (F.low - F.top) * s.y + (calm ? 0 : Math.sin(me.t * 2.2 + s.n) * 5);
    function drawStars() {
      stars.forEach(s => {
        if (s.gone) return;
        const x = starX(s), y = starY(s);
        if (x > W + F.r * 2) return;
        let a = 1, k = 1, dx = 0;
        if (s.hit) { // a wrong one shakes its head and shrinks away
          const u = me.t - s.hit; if (u > .6) { s.gone = true; return; }
          dx = Math.sin(u * 40) * 9 * (1 - u); a = 1 - Math.max(0, u - .25) / .35; k = 1 - u * .5;
        } else if (x < F.pass) { a = Math.max(0, 1 - (F.pass - x) / (F.r * 1.6)); k = .7 + a * .3; if (!a) { s.gone = true; return; } }
        const size = F.r * 2.5 * k * (s.glow ? 1 + Math.sin(me.t * 8) * .06 : 1);
        c.save(); c.globalAlpha = a; c.translate(x + dx, y); if (!calm) c.rotate(Math.sin(me.t * 1.8 + s.n * 2) * .09);
        c.drawImage(star(kind, s.what, s.colour, F.r), -size / 2, -size / 2, size, size); c.restore();
      });
    }
    function drawBits(dt) {
      bits = bits.filter(b => (b.age += dt) < b.life);
      bits.forEach(b => {
        const u = b.age / b.life;
        if (b.text) { // points float up
          c.globalAlpha = 1 - u * u * u; c.font = `700 ${b.r}px Fredoka, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = '#fffaf0'; c.fillStyle = b.colour;
          c.strokeText(b.text, b.x, b.y - (calm ? 0 : u * 46)); c.fillText(b.text, b.x, b.y - (calm ? 0 : u * 46)); c.globalAlpha = 1; return;
        }
        if (b.home) { // the caught star flies to the riders
          const e = u * u, x = b.x + (F.x - b.x) * e, y = b.y + (rideY - F.w * .55 - b.y) * e - Math.sin(u * Math.PI) * 60, s = F.r * 2.5 * (1 - u * .72);
          c.save(); c.translate(x, y); c.rotate(u * 5); c.drawImage(b.pic, -s / 2, -s / 2, s, s); c.restore(); return;
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.fall * dt;
        c.globalAlpha = 1 - u * u; c.fillStyle = b.colour; c.beginPath(); c.arc(b.x, b.y, b.r * (1 - u * .5), 0, TAU); c.fill(); c.globalAlpha = 1;
      });
    }
    let rideY = 0;
    function drawVehicle(dt) {
      const R = RIDES[ride], half = F.w * .32;
      let y = ground(F.x), tilt = ride === 'plane' ? Math.cos(me.t * .9) * -.05 : Math.atan2(ground(F.x + half) - ground(F.x - half), half * 2);
      if (ride !== 'plane') y = (ground(F.x - half) + ground(F.x + half)) / 2;
      if (calm) tilt *= .4;
      if (ride === 'coaster') y += 1; if (ride === 'car') y += 6 * Math.max(.7, F.w / 230);
      const buzz = calm || ride === 'plane' ? 0 : Math.sin(me.t * 31) * me.speed * 1.4;
      if (pose.jolt > 0) { pose.jolt = Math.max(0, pose.jolt - dt * 2.5); tilt += Math.sin(me.t * 34) * pose.jolt * .05; }
      rideY = y;
      if (pose.till && me.t > pose.till) { pose.kid = 'idle'; pose.since = me.t; pose.till = 0; }
      const hop = pose.kid === 'cheer' || pose.kid === 'wave' ? Math.abs(Math.sin((me.t - pose.since) * 7)) : 0;
      if (R.smoke && me.speed > 0) {
        if (!calm && Math.random() < dt * (2 + me.speed * 14)) puffs.push({ x: F.x + (R.smoke[0] - R.w / 2) * F.w / R.w, y: y + (R.smoke[1] - R.base) * F.w / R.w, age: 0 });
        puffs = puffs.filter(p => (p.age += dt) < 1.5);
        puffs.forEach(p => { p.x -= (me.speed * F.span * .8 + 14) * dt; p.y -= 34 * dt; c.globalAlpha = .85 * (1 - p.age / 1.5); c.fillStyle = '#fffaf6'; c.beginPath(); c.arc(p.x, p.y, F.w * (.035 + p.age * .045), 0, TAU); c.fill(); c.globalAlpha = 1; });
      }
      drawRide(c, ride, art.ride, F.x, y, F.w, { tilt, t: me.t, kid: pose.kid, since: me.t - pose.since, hop, bounce: buzz, spin: me.speed > 0 });
    }

    return Object.assign(me, {
      pose, plan: () => F,
      async load(which) {
        ride = which; clouds = [[.1, .3, 90, .5], [.45, .62, 120, .6], [.8, .44, 80, .5], [.2, 1.03, 260, 1.15, 1], [.62, 1.07, 300, 1.15, 1], [.95, 1.05, 240, 1.15, 1]].map(([x, y, s, v, f]) => ({ x, y, s: s * Math.min(1.2, Math.max(.7, innerHeight / 700)), v, front: !!f }));
        art = {}; W = 0; size();
        const [bg, r] = await Promise.all([picture(ART + 'bg-' + which + V), picture(ART + which + V)]);
        if (ride === which) art = { bg, ride: r };
      },
      begin(k, list, end) {
        kind = k; me.d = 0; me.t = 0; me.end = end; bits = []; puffs = []; pose.kid = 'idle'; pose.since = 0; pose.till = 0; pose.jolt = 0;
        let last = '';
        stars = list.map((s, n) => { // numbers and letters come in any colour, so the colour gives nothing away
          let colour = s.what;
          if (k !== 'colour') { do colour = LABEL_COLOURS[Math.floor(Math.random() * 5)]; while (colour === last); last = colour; }
          return { ...s, n, colour };
        });
      },
      /* The star under a finger: a little room around it, and the nearest one when two are close */
      at(x, y) {
        let best = null, near = F.r * 1.28;
        stars.forEach(s => { if (s.hit || s.gone || s.caught) return; const d = Math.hypot(starX(s) - x, starY(s) - y); if (starX(s) < F.pass - F.r * .8) return; if (d < near) { near = d; best = s; } });
        return best;
      },
      where: s => [starX(s), starY(s)],
      catchStar(s) {
        const [x, y] = [starX(s), starY(s)]; s.caught = s.gone = true;
        bits.push({ home: true, x, y, pic: star(kind, s.what, s.colour, F.r), age: 0, life: .55 });
        if (!calm) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, v = 130 + Math.random() * 130; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fall: 240, r: 4 + Math.random() * 5, colour: ['#ffe27a', '#fffaf0', '#ff9db6', '#8fdcc0'][i % 4], age: 0, life: .7 }); }
        pose.kid = 'cheer'; pose.since = me.t; pose.till = me.t + 1;
      },
      missTap(s) { s.hit = me.t; pose.kid = 'oops'; pose.since = me.t; pose.till = me.t + 1.2; pose.jolt = 1; },
      points(s, text, good) { bits.push({ text, x: Math.min(W - 40, starX(s)), y: starY(s) - F.r * .5, r: Math.round(F.r * .8), colour: good ? '#6a2bd9' : '#c0392f', age: 0, life: 1 }); },
      /* A right star nobody tapped is out of reach now */
      passed: s => starX(s) < F.pass - F.r * .8,
      act(move, seconds) { pose.kid = move; pose.since = me.t; pose.till = seconds ? me.t + seconds : 0; },
      confetti() { if (!calm) for (let i = 0; i < 70; i++) bits.push({ x: Math.random() * W, y: -20 - Math.random() * H * .4, vx: (Math.random() - .5) * 60, vy: 120 + Math.random() * 120, fall: 60, r: 5 + Math.random() * 6, colour: ['#ee5a52', '#ffd040', '#4a9fe6', '#58c07f', '#a077e2', '#ff9db6'][i % 6], age: 0, life: 3 }); },
      draw(dt) {
        size(); me.t += dt;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        sky(); drift(false); track(); finishGate(); drawVehicle(dt); drift(true); wind(); drawStars(); drawBits(dt);
      }
    });
  }

  /* The ride on the start screen and at the end: a small canvas that keeps moving while it can be seen */
  function show(box) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.setAttribute('aria-hidden', 'true'); box.append(cv);
    let ride = 'coaster', art = null, kid = 'idle', since = 0, till = 0, frame = 0;
    const loop = now => {
      frame = 0;
      if (!box.isConnected || !box.offsetWidth) return;
      const w = box.offsetWidth, h = box.offsetHeight, d = Math.min(2, devicePixelRatio || 1), t = now / 1000;
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      const R = RIDES[ride], above = R.kid * .8 - R.rim, tallness = above + R.h, k = Math.min(w * .94 / R.w, h * .97 / tallness);
      if (till && t > till) { kid = 'idle'; since = t; till = 0; }
      seatKid(R.kid * k * d);
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
      const hop = kid === 'idle' ? 0 : Math.abs(Math.sin((t - since) * 6)), lift = calm ? 0 : ride === 'plane' ? Math.sin(t * 1.6) * 5 - 5 : -Math.abs(Math.sin(t * 9)) * 1.5;
      drawRide(c, ride, art, w / 2, h - (R.h - R.base) * k - 3 + lift, R.w * k, { t, kid, since: t - since, hop, spin: true });
      frame = requestAnimationFrame(loop);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(loop); };
    new ResizeObserver(wake).observe(box);
    return {
      wake, async ride(id) { ride = id; const p = await picture(ART + id + V); if (ride === id) art = p; wake(); },
      act(move, seconds) { kid = move; since = performance.now() / 1000; till = seconds ? since + seconds : 0; wake(); }
    };
  }
  return { RIDES, create, show, star, seatPet, calm, preload: id => { picture(ART + 'bg-' + id + V); picture(ART + id + V); } };
})();
