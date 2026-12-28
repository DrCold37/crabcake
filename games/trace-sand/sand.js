/* The sand tray: draws a letter or number, shows how it is written, and follows a finger along it.

   const tray = SandTray(element, { on(what, stroke) })
   tray.open(set, ch)            smooth sand with the faint letter in it
   tray.demo(eachStroke)         the captain walks the letter; resolves true, or false when a finger cuts in
   tray.trace(own)               now the child. own: without arrows, and the child's own line stays in the sand
   tray.finish(colour)           the letter turns into clay
   on('start' | 'stroke' | 'done' | 'lost' | 'missed', number of the stroke)
   SandTray.glyph(set, ch, colour)   a small picture of a letter, for buttons and the end screen */
const SandTray = (() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', STEP = 1.5;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); if (parent) parent.append(e); return e; };
  const COLOURS = [['#ff7f73', '#c94d45'], ['#ffc83d', '#c98a10'], ['#58c493', '#2d8a62'], ['#4fb3ea', '#2577ab'], ['#b18cf0', '#7650b8'], ['#ff9dbb', '#cc5f83']];
  const LOW = { g: 1, j: 1, p: 1, q: 1, y: 1 }, TALL = { b: 1, d: 1, f: 1, h: 1, i: 1, j: 1, k: 1, l: 1, t: 1 };
  /* The part of the page a letter needs: small ones without a stem or a tail are shown bigger */
  function frame(set, ch, pad) {
    const g = Strokes[set][ch], small = set === 'small', top = small && !TALL[ch] ? 50 : ch === 'i' && small ? 28 : 0, end = small && LOW[ch] ? 140 : 100;
    return { x: -pad, y: top - pad, w: g.w + pad * 2, h: end - top + pad * 2 };
  }
  const clay = (parent, strokes, [face, edge], w) => {
    strokes.forEach(s => make('path', { d: s.d, class: 'ink', stroke: edge, 'stroke-width': w, transform: 'translate(0 2.4)' }, parent));
    strokes.forEach(s => make('path', { d: s.d, class: 'ink', stroke: face, 'stroke-width': w }, parent));
    strokes.forEach(s => make('path', { d: s.d, class: 'ink', stroke: '#fff', 'stroke-opacity': .42, 'stroke-width': w * .22, transform: `translate(${-w * .14} ${-w * .2})` }, parent));
  };
  function glyph(set, ch, colour) {
    const small = set === 'small', g = Strokes[set][ch], svg = make('svg', { viewBox: `${(g.w - 100) / 2 - 12} ${small ? -6 : -14} 124 ${small ? 156 : 130}`, 'aria-hidden': 'true' });
    if (colour === undefined) g.strokes.forEach(s => make('path', { d: s.d, class: 'ink', stroke: '#8a6a4a', 'stroke-width': 11 }, svg));
    else clay(svg, g.strokes, COLOURS[colour % COLOURS.length], 16);
    return svg;
  }

  function tray(box, { on }) {
    let G = null, svg = null, layers = {}, S = [], at = 0, own = false, open = false, grip = null, last = null, off = 0, line = null, run = 0, view = null, missT = 0, lastMove = 0;
    const px = () => { const r = svg.getBoundingClientRect(); return Math.min(r.width / view.w, r.height / view.h) || 1; };
    // a finger is about as wide as this, in letter units: small screens are more forgiving
    const reach = () => Math.min(25, Math.max(15, 27 / px()));

    function open_(set, ch) {
      run++; open = false; grip = null; at = 0; G = Strokes[set][ch]; box.innerHTML = ''; box.classList.remove('is-clay');
      view = frame(set, ch, 19);
      svg = make('svg', { viewBox: `${view.x} ${view.y} ${view.w} ${view.h}`, class: 'letter' }, box);
      const lines = make('g', { class: 'lines' }, svg), far = 900;
      [[0, ''], [50, 'mid'], [100, '']].forEach(([y, c]) => { if (y >= view.y) make('path', { d: `M${-far} ${y}H${far}`, class: c }, lines); });
      ['ghost', 'edge', 'shine', 'water', 'glint', 'mark', 'guide', 'dot', 'walker'].forEach(k => { layers[k] = make('g', { class: k }, svg); });
      S = G.strokes.map((s, n) => {
        make('path', { d: s.d, class: 'ink' }, layers.ghost);
        const parts = ['edge', 'shine', 'water', 'glint'].map(k => make('path', { d: s.d, class: 'ink' }, layers[k])), len = parts[0].getTotalLength(), pts = [], count = Math.max(1, Math.ceil(len / STEP));
        for (let i = 0; i <= count; i++) { const p = parts[0].getPointAtLength(len * i / count); pts.push([p.x, p.y]); }
        if (!len) { const m = s.d.match(/M([\d.-]+) ([\d.-]+)/); pts.length = 0; pts.push([+m[1], +m[2]]); }
        const st = { n, len, pts, parts, i: 0 }; fill(st, 0); return st;
      });
    }
    /* How much of a stroke is dug out, from 0 to 1 */
    function fill(s, part) {
      s.parts.forEach(p => { p.style.display = part > 0 ? '' : 'none'; if (s.len) p.setAttribute('stroke-dasharray', part >= 1 ? 'none' : `${s.len * part} ${s.len * 2}`); });
    }
    const wipe = () => { S.forEach(s => { s.i = 0; fill(s, 0); }); ['mark', 'guide', 'dot', 'walker'].forEach(k => { layers[k].innerHTML = ''; }); };

    /* ---------- the captain shows the way ---------- */
    async function demo(each) {
      const me = ++run; wipe(); open = false; at = 0;
      const crab = make('image', { href: '/assets/clay/crab/trace-still.webp', width: 46, height: 46 }, layers.walker);
      const put = ([x, y], hop) => crab.setAttribute('transform', `translate(${x - 23} ${y - 40 - hop})`);
      put(S[0].pts[0], 0);
      const go = (ms, f) => new Promise(done => { let t0 = 0; const step = t => { t0 = t0 || t; if (me !== run) return done(false); const p = Math.min(1, (t - t0) / ms); f(p); if (p < 1) requestAnimationFrame(step); else done(true); }; requestAnimationFrame(step); });
      for (const s of S) {
        if (each) each(s.n);
        const from = s.n ? S[s.n - 1].pts.at(-1) : s.pts[0], to = s.pts[0];
        if (s.n && !await go(420, p => put([from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p], calm ? 0 : Math.sin(p * Math.PI) * 14))) return false;
        if (!await go(Math.max(260, s.len * 13), p => { fill(s, s.len ? p : 1); put(s.pts[Math.round((s.pts.length - 1) * p)], calm ? 0 : Math.abs(Math.sin(p * s.len / 7)) * 2.5); })) return false;
      }
      return go(700, () => {});
    }

    /* ---------- the child writes ---------- */
    function trace(alone) { run++; own = alone; wipe(); at = 0; open = true; grip = null; box.classList.toggle('is-own', own); aim(); }
    /* The glowing dot where the finger goes, and arrows for the way */
    function aim() {
      const s = S[at], [x, y] = s.pts[s.i], g = layers.dot; g.innerHTML = ''; layers.guide.innerHTML = '';
      const c = make('g', { transform: `translate(${x} ${y})` }, g);
      make('circle', { r: 9, class: 'halo' }, c); make('circle', { r: 7.5, class: 'spot' }, c);
      make('text', { y: 3.6, 'text-anchor': 'middle' }, c).textContent = s.n + 1;
      if (own) return;
      const gap = Math.round(17 / STEP);
      for (let i = s.i + gap; i < s.pts.length - 3; i += gap) {
        const a = s.pts[Math.max(0, i - 2)], b = s.pts[Math.min(s.pts.length - 1, i + 2)], deg = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
        const m = make('path', { d: 'M-2.6 -3.6L2 0L-2.6 3.6', transform: `translate(${s.pts[i][0]} ${s.pts[i][1]}) rotate(${deg})` }, layers.guide); m.style.setProperty('--i', (i / gap) % 6);
      }
    }
    const where = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const missed = () => { clearTimeout(missT); missT = setTimeout(() => { if (open && !grip) { on('missed', at); pulse(); } }, 350); };
    const pulse = () => { const d = layers.dot.firstChild; if (d) { d.classList.remove('look'); void d.getBoundingClientRect(); d.classList.add('look'); } };

    function take(e, p) { // the finger is at the dot
      clearTimeout(missT); grip = e.pointerId; last = p; off = 0; layers.dot.innerHTML = '';
      if (own) line = { d: [p], node: ['edge', 'shine', 'water', 'glint'].map(k => make('path', { class: 'ink own' }, layers[k])) };
      const s = S[at]; if (!s.i) on('start', at);
      if (!s.len) { fill(s, 1); s.i = 0; next(); } else step(p);
    }
    function down(e) {
      if (!svg) return;
      if (e.cancelable) e.preventDefault();
      if (!open) { on('early'); if (!open) return; }
      if (grip !== null) return;
      const p = where(e), s = S[at];
      try { box.setPointerCapture(e.pointerId); } catch (x) { /* a made-up pointer in a test */ }
      if (far(p, s.pts[s.i]) <= Math.max(reach(), s.len ? 0 : 20)) take(e, p); else missed();
    }
    function step(p) {
      const s = S[at], tol = reach(), ahead = Math.round(26 / STEP), d = last ? far(last, p) : 0, n = Math.max(1, Math.ceil(d / 3)), from = last || p;
      for (let k = 1; k <= n; k++) { // a quick finger skips: look at the points in between too
        const q = [from[0] + (p[0] - from[0]) * k / n, from[1] + (p[1] - from[1]) * k / n];
        let best = 1e9, j = s.i;
        for (let i = s.i; i <= Math.min(s.pts.length - 1, s.i + ahead); i++) { const f = far(q, s.pts[i]); if (f < best) { best = f; j = i; } }
        if (best <= tol) { s.i = j; off = 0; if (line) line.d.push(q); } else { off += d / n; if (off > 34 || best > tol * 2.4) { last = p; return lose(); } }
        if (s.i >= s.pts.length - 1 - 5 / STEP) { last = p; s.i = s.pts.length - 1; if (own) ink(); else fill(s, 1); return next(); }
      }
      last = p; if (own) ink(); else fill(s, s.i / (s.pts.length - 1));
    }
    function ink() { // the child's own line, a little smoothed
      const a = line.d; let d = `M${a[0][0]} ${a[0][1]}`;
      for (let i = 1; i < a.length - 1; i++) d += `Q${a[i][0]} ${a[i][1]} ${(a[i][0] + a[i + 1][0]) / 2} ${(a[i][1] + a[i + 1][1]) / 2}`;
      const e = a[a.length - 1]; d += `L${e[0]} ${e[1]}`; line.node.forEach(n => n.setAttribute('d', d));
    }
    function lose() { grip = null; line = null; TraceSound.scrape(0); aim(); pulse(); on('lost', at); }
    function next() {
      grip = null; line = null; TraceSound.scrape(0); at++;
      if (at < S.length) { aim(); on('stroke', at); } else { open = false; layers.dot.innerHTML = layers.guide.innerHTML = ''; on('done', at); }
    }
    function moved(e) {
      if (!open || !svg) return;
      if (grip === null) { // still on the sand after a stroke: go on when the finger reaches the next dot
        if (e.pointerType === 'mouse' && !e.buttons) return;
        const p = where(e); if (S[at].len && far(p, S[at].pts[S[at].i]) < 8) take(e, p);
        return;
      }
      if (e.pointerId !== grip) return;
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [], now = performance.now(), was = last;
      for (const c of list.length ? list : [e]) { if (grip === null) return; step(where(c)); }
      if (grip !== null && was) TraceSound.scrape(.35 + far(was, last) / Math.max(8, now - lastMove) * 2.5);
      lastMove = now; clearTimeout(moved.t); moved.t = setTimeout(() => TraceSound.scrape(0), 110);
    }
    function up(e) { if (e.pointerId !== grip) return; grip = null; line = null; TraceSound.scrape(0); if (open) aim(); }
    box.addEventListener('pointerdown', down); box.addEventListener('pointermove', moved);
    ['pointerup', 'pointercancel'].forEach(t => box.addEventListener(t, up));
    box.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // no magnifier, no scrolling

    function finish(colour) {
      run++; open = false; ['edge', 'shine', 'water', 'glint', 'guide', 'dot', 'walker'].forEach(k => { layers[k].innerHTML = ''; });
      box.classList.add('is-clay'); clay(layers.mark, G.strokes, COLOURS[colour % COLOURS.length], 15);
    }
    const stop = () => { run++; open = false; grip = null; clearTimeout(missT); TraceSound.scrape(0); };
    return { open: open_, demo, trace, finish, stop, get busy() { return grip !== null; }, get strokes() { return S; }, get at() { return at; }, get svg() { return svg; }, get writing() { return open; } };
  }
  tray.glyph = glyph; tray.COLOURS = COLOURS; tray.calm = calm;
  return tray;
})();
