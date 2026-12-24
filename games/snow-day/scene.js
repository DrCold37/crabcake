/* What Snow Day draws by code: the weather, the thermometer, the snowflakes, the snow friend and the avatar's clothes. */
const SnowScene = (() => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ART = '/assets/snow-day/';
  const make = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.append(e); return e; };

  /* ---------- pictures: most are ours, some animals are shared with Habitat Heroes ---------- */
  const SHARED = { bear: 1, hare: 1, squirrel: 1, turtle: 1, fox: 1, chickadee: 1, deer: 1, sun: 1 };
  const src = name => (SHARED[name] ? '/assets/clay/habitat/' : ART) + name + '.webp?v=1';
  function img(name, parent, cls = '') { const i = make('img', cls, parent); i.src = src(name); i.alt = ''; i.draggable = false; return i; }

  /* ---------- the weather, in front of the background ---------- */
  const sky = document.getElementById('sky'), x = sky.getContext('2d');
  let kind = 'snow', bits = [], w = 0, h = 0, last = 0, mine = [];
  function size() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight; sky.width = w * d; sky.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); fill(); draw(0);
  }
  const bit = top => ({ x: Math.random() * w, y: top ? -30 : Math.random() * h, r: kind === 'rain' ? 10 + Math.random() * 10 : 2.5 + Math.random() * 5, v: (kind === 'rain' ? 620 + Math.random() * 260 : 24 + Math.random() * 40) * (calm ? .3 : 1), s: Math.random() * 6.28, f: mine.length && Math.random() < .3 ? Math.floor(Math.random() * mine.length) : -1 });
  function fill() { bits = kind === 'none' ? [] : Array.from({ length: Math.round(Math.min(kind === 'rain' ? 90 : 70, w * h / 11000)) }, () => bit(false)); }
  function draw(dt) {
    x.clearRect(0, 0, w, h);
    if (kind === 'rain') { x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2.5; x.lineCap = 'round'; x.beginPath(); }
    bits.forEach((b, i) => {
      b.y += b.v * dt; b.s += dt;
      if (b.y > h + 40) Object.assign(b, bit(true));
      if (kind === 'rain') { x.moveTo(b.x, b.y); x.lineTo(b.x - 2, b.y + b.r); return; }
      const bx = b.x + Math.sin(b.s) * 14;
      if (b.f >= 0 && mine[b.f]) { const s = 26 + b.r * 4; x.save(); x.translate(bx, b.y); x.rotate(b.s * .4); x.drawImage(mine[b.f], -s / 2, -s / 2, s, s); x.restore(); }
      else { x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(bx, b.y, b.r, 0, 7); x.fill(); }
    });
    if (kind === 'rain') x.stroke();
  }
  function tick(t) {
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (bits.length && !document.hidden) draw(dt);
    requestAnimationFrame(tick);
  }
  addEventListener('resize', size);
  function weather(k) { if (k === kind) return; kind = k; fill(); draw(0); }
  function flakes(list) { mine = list.map(a => { const c = make('canvas'); c.width = c.height = 128; flake(c, a, { plain: true }); return c; }); fill(); }
  // The place behind the game: 'winter', 'spring' or 'beach', and what falls from the sky
  function place(name, falling) {
    document.querySelectorAll('.scene').forEach(s => s.classList.toggle('on', s.classList.contains('s-' + name)));
    weather(falling);
  }
  const byTemp = t => place(t >= 25 ? 'beach' : t > 0 ? 'spring' : 'winter', t < 0 ? 'snow' : 'none');

  /* ---------- the thermometer: -25 to 35 degrees ---------- */
  const LOW = -25, HIGH = 35, TOP = 26, FOOT = 326, yOf = t => FOOT - (t - LOW) / (HIGH - LOW) * (FOOT - TOP);
  const label = t => (t < 0 ? '−' : '') + Math.abs(t) + '°';
  function thermometer(parent, t, { numbers = true, zero = true } = {}) {
    const box = make('div', 'thermo', parent), marks = [];
    for (let k = -20; k <= 30; k += 5) {
      const big = k % 10 === 0;
      marks.push(`<path d="M86 ${yOf(k)}h${big ? 20 : 11}" class="mk${k === 0 ? ' zero' : ''}"/>`);
      if (big && numbers) marks.push(`<text x="112" y="${yOf(k) + 7}"${k === 0 ? ' class="zero"' : ''}>${label(k)}</text>`);
    }
    box.innerHTML = `<svg viewBox="0 0 170 420" aria-hidden="true"><rect x="6" y="4" width="158" height="412" rx="44" class="board"/><rect x="6" y="${yOf(0)}" width="158" height="${416 - yOf(0)}" class="cold"/><rect x="6" y="4" width="158" height="412" rx="44" class="edge"/>
      ${zero ? `<path d="M22 ${yOf(0)}H80" class="mk zero"/>` : ''}${marks.join('')}
      <path d="M58 ${TOP - 4}V350" class="glass"/><circle cx="58" cy="368" r="31" class="glass-ball"/><circle cx="58" cy="368" r="23" class="red"/><path class="line" d="M58 360V${yOf(t)}"/><path d="M50 ${TOP + 4}V330" class="shine"/><circle cx="50" cy="360" r="6" class="shine-dot"/></svg>`;
    const line = box.querySelector('.line');
    let at = t;
    return {
      box, get value() { return at; },
      set(v) { at = v; line.setAttribute('d', `M58 360V${yOf(v)}`); },
      from(clientY) { const r = box.querySelector('svg').getBoundingClientRect(), y = (clientY - r.top) / r.height * 420; return Math.max(-20, Math.min(30, Math.round((LOW + (FOOT - y) / (FOOT - TOP) * (HIGH - LOW)) / 5) * 5)); }
    };
  }

  /* ---------- snowflakes: one arm, six times ---------- */
  function piece(c, k, s) { // around 0,0 with the arm going up; s is the arm's length
    const u = s * .11;
    c.beginPath();
    if (k === 'dot') { c.arc(0, 0, u * 1.05, 0, 7); c.fill(); }
    else if (k === 'diamond') { c.moveTo(0, -u * 1.7); c.lineTo(u * 1.15, 0); c.lineTo(0, u * 1.7); c.lineTo(-u * 1.15, 0); c.closePath(); c.fill(); c.stroke(); }
    else if (k === 'ring') { c.save(); c.lineWidth = u * .7; c.arc(0, 0, u * 1.25, 0, 7); c.stroke(); c.restore(); c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, u * .86, 0, 7); c.fill(); c.restore(); }
    else if (k === 'bar') { c.save(); c.lineWidth = u * .95; c.moveTo(-u * 2.2, 0); c.lineTo(u * 2.2, 0); c.stroke(); c.restore(); }
    else if (k === 'twig') { c.save(); c.lineWidth = u * .8; c.moveTo(-u * 2.3, -u * 1.9); c.lineTo(0, u * .4); c.lineTo(u * 2.3, -u * 1.9); c.stroke(); c.restore(); }
    else if (k === 'leaf') { [-1, 1].forEach(m => { c.beginPath(); c.ellipse(m * u * 1.35, -u * .5, u * 1.35, u * .68, m * -.62, 0, 7); c.fill(); }); }
  }
  function armPath(c, arm, s) {
    c.lineCap = c.lineJoin = 'round'; c.lineWidth = s * .075;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * .97); c.stroke();
    arm.forEach(p => { c.save(); c.translate(0, -s * p.p); c.lineWidth = s * .04; piece(c, p.k, s); c.restore(); });
  }
  const PAINT = { ice: '#ffffff', sky: '#bfe9ff', lilac: '#e0ccff', pink: '#ffd3e2' };
  /* o.miss: this arm is left out.  o.lit: this arm is yellow.  o.alone: only one arm, standing up.  o.plain: no shadow */
  function flake(cv, f, o = {}) {
    const arm = f.arm || f, colour = PAINT[f.c] || PAINT.ice, n = cv.width, layer = make('canvas'), c = layer.getContext('2d');
    layer.width = layer.height = n;
    const s = o.alone ? n * .84 : n * .455;
    const one = (i, col) => { c.save(); c.translate(n / 2, o.alone ? n * .93 : n / 2); c.rotate(i * Math.PI / 3); c.strokeStyle = c.fillStyle = col; armPath(c, arm, s); c.restore(); };
    if (o.alone) one(0, colour);
    else {
      for (let i = 0; i < 6; i++) if (i !== o.miss) one(i, i === o.lit ? '#ffd040' : colour);
      c.fillStyle = colour; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(n / 2 + Math.sin(a) * s * .17, n / 2 - Math.cos(a) * s * .17); } c.closePath(); c.fill();
    }
    const out = cv.getContext('2d'); out.clearRect(0, 0, n, n);
    if (!o.plain) { // a clay edge and a soft shadow, so white shows on snow
      const edge = make('canvas'), e = edge.getContext('2d'); edge.width = edge.height = n;
      e.drawImage(layer, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#4a93c4'; e.fillRect(0, 0, n, n);
      const d = n * .008; out.save(); out.shadowColor = 'rgba(40,70,120,.45)'; out.shadowBlur = n * .02; out.shadowOffsetY = n * .012;
      out.drawImage(edge, 0, d * 1.4); out.restore();
      [[d, 0], [-d, 0], [0, -d], [0, d * 1.9], [d, d], [-d, d]].forEach(p => out.drawImage(edge, p[0], p[1]));
    }
    out.drawImage(layer, 0, 0);
    if (o.miss >= 0) { out.save(); out.translate(n / 2, n / 2); out.rotate(o.miss * Math.PI / 3); out.strokeStyle = '#ff7f73'; out.lineWidth = n * .012; out.setLineDash([n * .025, n * .022]); out.lineCap = 'round'; out.beginPath(); out.roundRect(-s * .27, -s * 1.02, s * .54, s * .84, s * .2); out.stroke(); out.restore(); }
  }
  const flakeBox = (parent, f, o, px = 640) => { const c = make('canvas', 'flake', parent); c.width = c.height = px; flake(c, f, o); return c; };

  /* ---------- the snow friend: what each choice looks like ---------- */
  const PARTS = {
    nose: ['f-carrot', 'f-strawberry', 'f-button'], hat: ['f-tophat', 'f-toque', 'f-cowboy'], scarf: ['f-scarf', 'f-rainbow', 'f-bowtie'],
    arms: ['f-twig', 'f-pine', 'f-spoon'], buttons: ['circle plum', 'star yellow', 'heart red'], pal: ['chickadee', 'squirrel', 'harewhite']
  };
  const CATS = Object.keys(PARTS);
  function partIcon(cat, i, parent) {
    if (cat !== 'buttons') return img(PARTS[cat][i], parent);
    const [shape, color] = PARTS[cat][i].split(' '), p = ClayShapes.piece({ shape, w: 64, color }); p.style.cssText = ''; p.className = 'btn-ico'; parent.append(p); return p;
  }
  function friend(parent, f) {
    parent.innerHTML = '';
    const b = make('div', 'friend', parent);
    if (f.arms >= 0) ['l', 'r'].forEach(s => img(PARTS.arms[f.arms], b, `fa fa-${s} a${f.arms}`));
    img('f-body', b, 'f-body');
    if (f.buttons >= 0) for (let i = 0; i < 3; i++) partIcon('buttons', f.buttons, b).classList.add('fb', 'fb' + i);
    ['scarf', 'nose', 'hat', 'pal'].forEach(k => { if (f[k] >= 0) img(PARTS[k][f[k]], b, `f-${k} ${k[0]}${f[k]}`); });
    return b;
  }

  /* ---------- the avatar's clothes for the weather ----------
     A few winter pieces live beside the site's own (assets/avatar/*-sd-*), only for this game. */
  if (typeof CrabcakeAvatar !== 'undefined') {
    const C = CrabcakeAvatar.catalog;
    ['m', 's', 'ms'].forEach(k => { C.tops['sd-' + k] = { long: 1, c: 1 }; });
    C.tops['sd-tees'] = { c: 1 }; C.tops['sd-raincoat'] = { long: 1 };
    C.hats['sd-straw'] = { ...C.hats.safari };
    C.bottoms['sd-snowpants'] = { long: 1 }; C.bottoms['sd-tucked'] = { long: 1 };
  }
  // on: a list of what the child has put on; hot: it is a summer day, so the child starts in long sleeves
  function outfit(on, hot) {
    const s = { ...CrabcakeAvatar.load(), costume: 'none', hat: 'none', held: 'none', back: 'none', shoeStyle: 'plain' }, has = k => on.includes(k);
    s.topStyle = hot ? (has('tee') ? 'tee' : 'sweater') : has('coat') ? (has('mitts') ? (has('scarf') ? 'sd-ms' : 'sd-m') : has('scarf') ? 'sd-s' : 'puffer') : has('raincoat') ? 'sd-raincoat' : has('scarf') ? 'sd-tees' : 'tee';
    const boots = has('boots') || has('rainboots');
    s.bottomStyle = hot ? (has('shorts') ? 'shorts' : 'trousers') : has('pants') ? 'sd-snowpants' : boots ? 'sd-tucked' : 'trousers';
    if (boots) { s.shoeStyle = 'boots'; s.shoeColour = has('rainboots') ? '#27ae60' : '#8e44ad'; }
    if (has('tee')) s.top = 'orange'; else if (has('coat')) s.top = 'red';
    if (has('pants') || has('shorts')) s.bottom = 'blue';
    if (has('hat')) s.hat = 'beanie';
    if (has('sunhat')) s.hat = 'sd-straw';
    return s;
  }
  const ALL = ['pants', 'boots', 'coat', 'hat', 'scarf', 'mitts'];
  function warm() { const own = CrabcakeAvatar.load(), s = outfit(ALL); if (own.hat && own.hat !== 'none') s.hat = own.hat; return s; } // their own hat stays on
  function kid(parent, state) {
    if (typeof CrabcakeAvatar === 'undefined') return { play() {}, setState() {} };
    return CrabcakeAvatar.mount(parent, { pet: false, state });
  }

  size(); requestAnimationFrame(tick);
  return { calm, make, img, src, place, byTemp, weather, flakes, thermometer, label, flake, flakeBox, PAINT, CATS, PARTS, partIcon, friend, outfit, warm, kid };
})();
