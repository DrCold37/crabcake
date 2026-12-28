/* The sheet of paper in the scrapbook: drawing, filling, stickers, undo and zoom. It knows nothing about the rest of the page.
   Layers, from the back: paper, paint, the printed lines (of a colouring page or a story page), and top. Stickers and words are stuck onto top; from then on
   crayons draw over them too. `flat` is a small hidden copy of the paint in plain marker colours, so that filling
   sees a crayon stroke as a wall and not as a thousand grains. */
const ScrapPaper = (() => {
  'use strict';
  /* Drawn on canvases only: phones that force a dark mode change CSS colours but not pictures */
  const COLOURS = [['Red', '#e8322f'], ['Orange', '#ff8a1f'], ['Yellow', '#ffd91f'], ['Lime', '#9bd62b'], ['Green', '#2ea84a'], ['Teal', '#18b5b0'], ['Light blue', '#5cc4f5'],
    ['Blue', '#2568e0'], ['Purple', '#8140d6'], ['Lilac', '#c79cf2'], ['Pink', '#ff6fb0'], ['Black', '#1f1f24'], ['Grey', '#9a9aa5'], ['White', '#ffffff'],
    ['Pale peach', '#fde0c8'], ['Peach', '#eebd94'], ['Tan', '#c98a5c'], ['Light brown', '#8d5a38'], ['Brown', '#7a4a26'], ['Dark brown', '#4d2f1e'], ['Rainbow', null]]
    .map(([name, hex]) => ({ name, hex }));
  const SIZES = { crayon: [16, 32, 60], brush: [16, 40, 84], rub: [40, 80, 150] };
  const EDGE = 32; // room for half a button at the edge
  const HALF = .5, STEPS = 40, ROOM = 14e6; // undo: at most this many steps, and this many pixels in all
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const drop = c => { c.width = c.height = 0; }; // Safari keeps the memory of a canvas until it is made small
  const hue = h => `hsl(${Math.round(h) % 360} 88% 56%)`;
  /* 21 colours that differ by at least 127 in some channel, for `flat` */
  const id = i => [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)].map(v => Math.min(255, v * 128));
  const idCss = i => `rgb(${id(i).join()})`;

  /* Wax on paper: tiny gaps, a little different in every stroke */
  const grain = (() => {
    const n = 160, a = new Uint8Array(n * n), r = Array.from({ length: n * n }, Math.random);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const at = (i, j) => r[(y + j + n) % n * n + (x + i + n) % n], v = (at(0, 0) * 2 + at(1, 0) + at(0, 1) + at(1, 1)) / 5;
      a[y * n + x] = v < .33 ? 0 : v < .4 ? 120 : 238;
    }
    return { n, a };
  })();
  const waxes = {};
  function wax(css) {
    if (waxes[css]) return waxes[css];
    const c = canvas(grain.n, grain.n), x = c.getContext('2d');
    x.fillStyle = css; x.fillRect(0, 0, grain.n, grain.n);
    const d = x.getImageData(0, 0, grain.n, grain.n);
    for (let i = 0; i < grain.a.length; i++) d.data[i * 4 + 3] = grain.a[i];
    x.putImageData(d, 0, 0);
    return waxes[css] = x.createPattern(c, 'repeat');
  }

  function paper(host, on) {
    const P = { tool: 'crayon', colour: 0, size: 1, w: 0, h: 0, item: null };
    const sheet = document.createElement('div'); sheet.className = 'sheet'; host.append(sheet);
    let L = null, ink = null, art = null, undos = [], redos = [], hasTop = false, before = {}, zoom = { z: 1, x: 0, y: 0 }, fit = { x: 0, y: 0, w: 1, h: 1 };
    const scaleOf = l => l === 'flat' ? HALF : 1;

    /* ---------- a page ---------- */
    /* o: { w, h, base: 'blank', 'lines' or 'art', art: picture of the lines for 'art', saved: { paint, top, flat } as pictures } */
    function open(o) {
      close();
      Object.assign(P, { w: o.w, h: o.h, base: o.base }); art = o.art || (o.base === 'lines' ? ruled() : null);
      L = { paper: canvas(o.w, o.h), paint: canvas(o.w, o.h), top: canvas(o.w, o.h), flat: canvas(o.w * HALF, o.h * HALF) };
      ['paint', 'top', 'flat'].forEach(l => { before[l] = canvas(L[l].width, L[l].height); });
      drawPaper(L.paper.getContext('2d'));
      sheet.append(L.paper, L.paint);
      if (art) { L.art = canvas(o.w, o.h); L.art.getContext('2d').drawImage(art, 0, 0, o.w, o.h); sheet.append(L.art); }
      sheet.append(L.top);
      ink = null; hasTop = false;
      if (art) {
        const c = canvas(o.w * HALF, o.h * HALF), x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(L.art, 0, 0, c.width, c.height);
        const d = x.getImageData(0, 0, c.width, c.height).data; ink = new Uint8Array(c.width * c.height);
        for (let i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3];
        drop(c);
      }
      const s = o.saved || {};
      ['paint', 'top', 'flat'].forEach(l => { if (s[l]) L[l].getContext('2d').drawImage(s[l], 0, 0, L[l].width, L[l].height); });
      hasTop = !!s.top; layout(true); tell();
    }
    function drawPaper(x) {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, P.w, P.h);
    }
    /* A story page: room for a picture, then lines to write on. They stay on top of the paint, like the lines of a colouring page. */
    function ruled() {
      const c = canvas(P.w, P.h), x = c.getContext('2d'), m = 70, top = P.h * .5;
      x.lineWidth = 5; x.strokeStyle = '#b9a6d9'; x.strokeRect(m, m, P.w - 2 * m, top - m - 20);
      for (let i = 0, y = top + 60; i < 4; i++, y += 178) [[0, '#6fb4dd', []], [55, '#9ccbe6', [18, 16]], [110, '#6fb4dd', []]].forEach(([d, c, dash]) => {
        x.strokeStyle = c; x.lineWidth = 4; x.setLineDash(dash); x.beginPath(); x.moveTo(m, y + d); x.lineTo(P.w - m, y + d); x.stroke();
      });
      return c;
    }
    function close() {
      if (P.item) take();
      stroke = null; fingers.clear(); mode = null;
      [...undos, ...redos].forEach(forget); undos = []; redos = [];
      if (L) Object.values(L).forEach(drop); Object.values(before).forEach(drop);
      L = null; before = {}; sheet.innerHTML = '';
    }

    /* ---------- undo ---------- */
    const forget = step => step.forEach(p => drop(p.c));
    function crop(from, r) { const c = canvas(r.w, r.h); c.getContext('2d').drawImage(from, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); return c; }
    const keep = l => { const x = before[l].getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(L[l], 0, 0); };
    function box(l, b) {
      const k = scaleOf(l), W = L[l].width, H = L[l].height, x = Math.max(0, Math.floor(b[0] * k) - 2), y = Math.max(0, Math.floor(b[1] * k) - 2);
      return { x, y, w: Math.min(W, Math.ceil(b[2] * k) + 2) - x, h: Math.min(H, Math.ceil(b[3] * k) + 2) - y };
    }
    /* Remember how a part of the page looked before this step */
    function step(layers, b) {
      const s = layers.map(l => ({ l, r: box(l, b) })).filter(p => p.r.w > 0 && p.r.h > 0).map(p => ({ ...p, c: crop(before[p.l], p.r) }));
      if (!s.length) return;
      redos.forEach(forget); redos = []; undos.push(s);
      const size = () => undos.reduce((n, u) => n + u.reduce((m, p) => m + p.r.w * p.r.h, 0), 0);
      while (undos.length > STEPS || (undos.length > 1 && size() > ROOM)) forget(undos.shift());
      tell(); on.change();
    }
    function swap(s) {
      s.forEach(p => {
        const now = crop(L[p.l], p.r), x = L[p.l].getContext('2d');
        x.globalCompositeOperation = 'source-over';
        x.clearRect(p.r.x, p.r.y, p.r.w, p.r.h); x.drawImage(p.c, p.r.x, p.r.y); drop(p.c); p.c = now;
      });
    }
    function undo() {
      if (P.item) { take(); return true; }
      if (stroke || !undos.length) return false;
      const s = undos.pop(); swap(s); redos.push(s); tell(); on.change(); return true;
    }
    function redo() {
      if (P.item) stick();
      if (stroke || !redos.length) return false;
      const s = redos.pop(); swap(s); undos.push(s); tell(); on.change(); return true;
    }
    const tell = () => on.steps(undos.length > 0 || !!P.item, redos.length > 0);

    /* ---------- crayon, brush and eraser ---------- */
    let stroke = null;
    function begin(p) {
      const wide = SIZES[P.tool][P.size], layers = ['paint', 'flat', ...(hasTop ? ['top'] : [])];
      layers.forEach(keep);
      stroke = { wide, layers, last: p, mid: p, far: 0, b: [p[0], p[1], p[0], p[1]], hue: Math.random() * 360, off: [Math.random() * 160, Math.random() * 160], at: performance.now() };
      line(p, p, [p[0] + .1, p[1]]);
    }
    function style(l) {
      const c = COLOURS[P.colour], css = c.hex || hue(Math.round((stroke.hue + stroke.far * .45) / 12) * 12);
      if (l === 'flat') return idCss(P.colour);
      if (P.tool !== 'crayon') return css;
      const w = wax(css);
      try { w.setTransform(new DOMMatrix([1, 0, 0, 1, ...stroke.off])); } catch (e) { /* the same grain in every stroke then */ }
      return w;
    }
    function line(a, via, b) {
      stroke.layers.forEach(l => {
        const x = L[l].getContext('2d'), k = scaleOf(l);
        x.save(); x.scale(k, k); x.lineCap = x.lineJoin = 'round'; x.lineWidth = stroke.wide;
        // on top, crayons only show where a sticker is: everywhere else the paint is already below
        x.globalCompositeOperation = P.tool === 'rub' ? 'destination-out' : l === 'top' ? 'source-atop' : 'source-over';
        x.strokeStyle = P.tool === 'rub' ? '#000' : style(l);
        x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...via, ...b); x.stroke(); x.restore();
      });
    }
    function move(p) {
      const s = stroke, d = Math.hypot(p[0] - s.last[0], p[1] - s.last[1]);
      if (d < 1.5) return;
      const mid = [(p[0] + s.last[0]) / 2, (p[1] + s.last[1]) / 2];
      line(s.mid, s.last, mid); s.far += d; s.mid = mid; s.last = p;
      s.b = [Math.min(s.b[0], p[0]), Math.min(s.b[1], p[1]), Math.max(s.b[2], p[0]), Math.max(s.b[3], p[1])];
    }
    function end() {
      const s = stroke, m = s.wide / 2 + 2; line(s.mid, s.last, s.last); stroke = null;
      step(s.layers, [s.b[0] - m, s.b[1] - m, s.b[2] + m, s.b[3] + m]); on.drew(P.tool);
    }
    function forgetStroke() {
      stroke.layers.forEach(l => { const x = L[l].getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(before[l], 0, 0); x.globalCompositeOperation = 'source-over'; });
      stroke = null;
    }

    /* ---------- the paint bucket ---------- */
    function fill(p) {
      const f = L.flat, W = f.width, H = f.height, d = f.getContext('2d').getImageData(0, 0, W, H).data;
      let sx = Math.min(W - 1, Math.max(0, Math.floor(p[0] * HALF))), sy = Math.min(H - 1, Math.max(0, Math.floor(p[1] * HALF)));
      if (ink && ink[sy * W + sx] > 100) { // on a line: take the nearest open spot
        let best = 1e9, bx = -1, by = -1;
        for (let y = Math.max(0, sy - 14); y <= Math.min(H - 1, sy + 14); y++) for (let x = Math.max(0, sx - 14); x <= Math.min(W - 1, sx + 14); x++) {
          const q = (x - sx) ** 2 + (y - sy) ** 2; if (q < best && ink[y * W + x] <= 100) { best = q; bx = x; by = y; }
        }
        if (bx < 0) return false;
        sx = bx; sy = by;
      }
      const s = (sy * W + sx) * 4, want = [d[s], d[s + 1], d[s + 2], d[s + 3]], bare = want[3] < 128;
      const same = i => { const a = d[i * 4 + 3]; if (bare) return a < 128; return a >= 128 && Math.abs(d[i * 4] - want[0]) < 64 && Math.abs(d[i * 4 + 1] - want[1]) < 64 && Math.abs(d[i * 4 + 2] - want[2]) < 64; };
      const hit = new Uint8Array(W * H), todo = new Int32Array(W * H); let n = 0, k = 0;
      const see = i => { if (!hit[i] && !(ink && ink[i] > 100) && same(i)) { hit[i] = 1; todo[n++] = i; } };
      see(sy * W + sx); let x0 = W, y0 = H, x1 = 0, y1 = 0;
      while (k < n) {
        const i = todo[k++], x = i % W, y = (i - x) / W;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x) see(i - 1); if (x < W - 1) see(i + 1); if (y) see(i - W); if (y < H - 1) see(i + W);
      }
      if (!n) return false;
      // The paint also runs under the crayon strokes that stand in it, so their little gaps are not white,
      // and a little way under the printed lines, so no white edge stays
      const rim = []; let ring = [];
      const under = (i, ok) => { const x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !hit[j] && ok(j)) { hit[j] = 2; ring.push(j); rim.push(j); } };
      const painted = j => d[j * 4 + 3] > 200 && !(ink && ink[j] > 20), printed = j => ink && ink[j] > 20;
      for (let i = 0; i < n; i++) under(todo[i], painted);
      for (let i = 0; i < ring.length; i++) under(ring[i], painted);
      ring = [...todo.subarray(0, n), ...rim];
      for (let r = 0; r < 3 && ink; r++) { const from = ring; ring = []; from.forEach(i => under(i, printed)); }
      for (const i of rim) { const x = i % W, y = (i - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const b = [(x0 - 4) / HALF, (y0 - 4) / HALF, (x1 + 5) / HALF, (y1 + 5) / HALF], w = x1 - x0 + 9, h = y1 - y0 + 9;
      const mask = list => { const c = canvas(w, h), x = c.getContext('2d'), m = x.createImageData(w, h); for (const i of list) { const q = i % W; m.data[((Math.floor(i / W) - y0 + 4) * w + q - x0 + 4) * 4 + 3] = 255; } x.putImageData(m, 0, 0); return c; };
      const core = mask(todo.subarray(0, n)), edge = mask(rim);
      ['paint', 'flat'].forEach(keep);
      const tint = (m, css, k) => { const x = m.getContext('2d'); x.globalCompositeOperation = 'source-in'; x.fillStyle = css || rainbow(x, -(x0 - 4), -(y0 - 4), W, H); x.fillRect(0, 0, w, h); };
      ['flat', 'paint'].forEach(l => {
        const x = L[l].getContext('2d'), k = l === 'flat' ? 1 : 1 / HALF, css = l === 'flat' ? idCss(P.colour) : COLOURS[P.colour].hex, at = [(x0 - 4) * k, (y0 - 4) * k, w * k, h * k];
        x.save(); x.imageSmoothingEnabled = l !== 'flat';
        x.globalCompositeOperation = 'destination-out'; x.drawImage(core, ...at);
        tint(core, css); tint(edge, css);
        x.globalCompositeOperation = 'source-over'; x.drawImage(core, ...at);
        x.globalCompositeOperation = 'destination-over'; x.drawImage(edge, ...at); if (l === 'paint') x.drawImage(core, ...at); x.restore();
      });
      drop(core); drop(edge);
      step(['paint', 'flat'], b); on.drew('fill');
      return true;
    }
    function rainbow(x, ox, oy, w, h) {
      const g = x.createLinearGradient(ox, oy, ox + w, oy + h);
      for (let i = 0; i <= 24; i++) g.addColorStop(i / 24, hue(i * 45));
      return g;
    }

    /* ---------- stickers and words: movable until they are stuck down ---------- */
    /* pic: a canvas. o: { at: [x, y], wide: how wide on the page, more: kept on the item } */
    function add(pic, o = {}) {
      if (P.item) stick();
      const el = document.createElement('div'); el.className = 'item'; el.innerHTML =
        '<button type="button" class="grab is-off" aria-label="Take it away"><svg class="ico"><use href="#i-x"/></svg></button><button type="button" class="grab is-ok" aria-label="Stick it down"><svg class="ico"><use href="#i-check"/></svg></button><i class="grab is-turn" role="img" aria-label="Drag to make it bigger, smaller or turn it"><svg class="ico"><use href="#i-turn"/></svg></i>';
      el.prepend(pic); host.append(el);
      P.item = { pic, el, x: P.w / 2, y: P.h / 2, k: (o.wide || P.w * .3) / pic.width, r: 0, ...o.more };
      if (o.at) [P.item.x, P.item.y] = o.at;
      el.querySelector('.is-off').addEventListener('click', () => { take(); on.took(); });
      el.querySelector('.is-ok').addEventListener('click', () => stick());
      hold(); tell(); return P.item;
    }
    /* Give the item another picture: other words, or another colour */
    function change(pic, more) { const i = P.item; if (!i) return; i.pic.replaceWith(pic); drop(i.pic); i.pic = pic; Object.assign(i, more); hold(); }
    function hold() {
      const i = P.item; if (!i) return;
      const least = 70 / Math.max(i.pic.width, i.pic.height), most = 1.5 * P.w / i.pic.width;
      i.k = Math.min(Math.max(i.k, least), most); i.x = Math.min(P.w, Math.max(0, i.x)); i.y = Math.min(P.h, Math.max(0, i.y));
      const s = fit.w * zoom.z / P.w, w = i.pic.width * i.k * s, h = i.pic.height * i.k * s;
      Object.assign(i.el.style, { width: w + 'px', height: h + 'px', transform: `translate(${fit.x + zoom.x + i.x * s - w / 2}px,${fit.y + zoom.y + i.y * s - h / 2}px) rotate(${i.r}rad)` });
      i.el.style.setProperty('--back', -i.r + 'rad');
      // its buttons sit at the corners, but never outside the window. If that would pile them up, they stand close together.
      const cx = fit.x + zoom.x + i.x * s, cy = fit.y + zoom.y + i.y * s, c = Math.cos(i.r), n = Math.sin(i.r), room = [host.clientWidth, host.clientHeight];
      const spots = [[-1, -1], [1, -1], [1, 1]].map(([a, b]) => { const u = a * (w / 2 + 11), v = b * (h / 2 + 11); return [cx + u * c - v * n, cy + u * n + v * c]; });
      let to = spots.map(p => p.map((v, d) => Math.min(room[d] - EDGE, Math.max(EDGE, v))));
      const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 48;
      if (near(to[0], to[1]) || near(to[1], to[2]) || near(to[0], to[2])) {
        const by = [cx, cy].map((v, d) => Math.min(room[d] - EDGE - 28, Math.max(EDGE + 28, v)));
        to = [[by[0] - 28, by[1] - 28], [by[0] + 28, by[1] - 28], [by[0] + 28, by[1] + 28]];
      }
      const moves = [0, 1].map(d => to.map((p, j) => p[d] - spots[j][d]));
      i.el.querySelectorAll('.grab').forEach((g, j) => { const x = moves[0][j], y = moves[1][j]; g.style.translate = `${x * c + y * n}px ${y * c - x * n}px`; });
    }
    function take() { const i = P.item; if (!i) return; P.item = null; i.el.remove(); drop(i.pic); if (L) tell(); }
    function stick() {
      const i = P.item; if (!i) return false;
      P.item = null; keep('top');
      const x = L.top.getContext('2d'); x.save(); x.imageSmoothingQuality = 'high'; x.translate(i.x, i.y); x.rotate(i.r); x.scale(i.k, i.k); x.drawImage(i.pic, -i.pic.width / 2, -i.pic.height / 2); x.restore();
      hasTop = true; i.el.remove();
      const r = Math.hypot(i.pic.width, i.pic.height) * i.k / 2 + 2; drop(i.pic);
      step(['top'], [i.x - r, i.y - r, i.x + r, i.y + r]); on.stuck(i); return true;
    }

    /* ---------- where things are ---------- */
    function layout(reset) {
      if (!L) return;
      const W = host.clientWidth, H = host.clientHeight, m = 8, k = Math.min((W - 2 * m) / P.w, (H - 2 * m) / P.h);
      fit = { w: P.w * k, h: P.h * k }; fit.x = (W - fit.w) / 2; fit.y = (H - fit.h) / 2;
      Object.assign(sheet.style, { left: fit.x + 'px', top: fit.y + 'px', width: fit.w + 'px', height: fit.h + 'px' });
      if (reset) zoom = { z: 1, x: 0, y: 0 };
      look();
    }
    function look() {
      const W = host.clientWidth, H = host.clientHeight; zoom.z = Math.min(5, Math.max(1, zoom.z));
      // the page can't be lost: it always fills the window it is in, or stands in the middle
      const clamp = (v, at, size, room) => { const s = size * zoom.z; return s <= room ? (room - s) / 2 - at : Math.min(8 - at, Math.max(room - 8 - s - at, v)); };
      zoom.x = clamp(zoom.x, fit.x, fit.w, W); zoom.y = clamp(zoom.y, fit.y, fit.h, H);
      sheet.style.transform = `translate(${zoom.x}px,${zoom.y}px) scale(${zoom.z})`; hold(); on.zoom(zoom.z > 1.02);
    }
    /* Zoom to z and keep the point under cx, cy where it is */
    function zoomTo(z, cx, cy) {
      const r = host.getBoundingClientRect(), x = (cx === undefined ? r.width / 2 : cx - r.left) - fit.x, y = (cy === undefined ? r.height / 2 : cy - r.top) - fit.y;
      z = Math.min(5, Math.max(1, z)); const f = z / zoom.z; zoom.x = x - (x - zoom.x) * f; zoom.y = y - (y - zoom.y) * f; zoom.z = z; look();
    }
    const place = e => { const r = sheet.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * P.w, (e.clientY - r.top) / r.height * P.h]; };

    /* ---------- fingers ---------- */
    const fingers = new Map(); let mode = null, lead = null, last = null, pinch = null, tap = null;
    const two = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), r: Math.atan2(b.y - a.y, b.x - a.x) }; };
    host.addEventListener('pointerdown', e => {
      if (!L || e.target.closest('button') || (e.pointerType === 'mouse' && e.button)) return;
      e.preventDefault(); try { host.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size > 1) {
        // a second finger soon after the first is a pinch; later on it is only a hand resting on the page
        if (fingers.size === 2 && (mode === 'move' || mode === 'turn')) { mode = 'both'; pinch = two(); }
        else if (fingers.size === 2 && (!stroke || (e.timeStamp - stroke.at < 260 && stroke.far < 90))) { if (stroke) forgetStroke(); on.lift(); mode = 'pinch'; pinch = two(); tap = null; }
        else fingers.delete(e.pointerId);
        return;
      }
      lead = e.pointerId; last = [e.clientX, e.clientY];
      if (P.item) {
        if (e.target.closest('.is-turn')) mode = 'turn'; else if (e.target.closest('.item')) { mode = 'move'; tap = last; } else { stick(); mode = 'wait'; }
        return;
      }
      if (SIZES[P.tool]) { mode = 'draw'; begin(place(e)); if (stroke) stroke.at = e.timeStamp; } else { mode = 'tap'; tap = last; }
    });
    host.addEventListener('pointermove', e => {
      const f = fingers.get(e.pointerId); if (!f || !L) return;
      e.preventDefault(); f.x = e.clientX; f.y = e.clientY;
      const s = fit.w * zoom.z / P.w, i = P.item;
      if (mode === 'pinch' || mode === 'both') {
        if (fingers.size < 2) return;
        const n = two();
        if (mode === 'both' && i) { i.x += (n.x - pinch.x) / s; i.y += (n.y - pinch.y) / s; i.k *= n.d / pinch.d; i.r += n.r - pinch.r; hold(); }
        else if (mode === 'pinch') { zoom.x += n.x - pinch.x; zoom.y += n.y - pinch.y; zoomTo(zoom.z * n.d / pinch.d, n.x, n.y); }
        pinch = n; return;
      }
      if (e.pointerId !== lead) return;
      if (mode === 'draw' && stroke) {
        const all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (all.length ? all : [e]).forEach(q => move(place(q)));
        on.moving(Math.hypot(e.clientX - last[0], e.clientY - last[1]));
      } else if (mode === 'move' && i) { i.x += (e.clientX - last[0]) / s; i.y += (e.clientY - last[1]) / s; hold(); }
      else if (mode === 'turn' && i) {
        const r = host.getBoundingClientRect(), cx = r.left + fit.x + zoom.x + i.x * s, cy = r.top + fit.y + zoom.y + i.y * s;
        const a = [last[0] - cx, last[1] - cy], b = [e.clientX - cx, e.clientY - cy];
        i.k *= Math.max(12, Math.hypot(...b)) / Math.max(12, Math.hypot(...a)); i.r += Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); hold();
      }
      if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 14) tap = null;
      last = [e.clientX, e.clientY];
    });
    const up = e => {
      if (!fingers.delete(e.pointerId) || !L) return;
      if (mode === 'pinch' || mode === 'both') { if (!fingers.size) mode = null; return; }
      if (e.pointerId !== lead) return;
      const was = mode; mode = null; on.lift();
      if (was === 'draw' && stroke) end();
      // a tap: a little slide is fine for the bucket, because small fingers slide
      else if (was === 'tap' && e.type === 'pointerup') { if (P.tool === 'fill') on.filled(fill(place(e))); else if (tap) on.tap(P.tool, place(e)); }
      else if (was === 'move' && tap && P.item) on.touched(P.item);
      tap = null;
    };
    ['pointerup', 'pointercancel'].forEach(t => host.addEventListener(t, up));
    host.addEventListener('wheel', e => {
      if (!L) return; e.preventDefault();
      if (e.ctrlKey || !e.shiftKey && zoom.z === 1) zoomTo(zoom.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002)), e.clientX, e.clientY);
      else { zoom.x -= e.deltaX; zoom.y -= e.deltaY; look(); }
    }, { passive: false });
    ['touchstart', 'touchmove', 'gesturestart'].forEach(t => host.addEventListener(t, e => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false }));
    new ResizeObserver(() => layout()).observe(host);

    /* ---------- the finished picture ---------- */
    function picture(wide = P.w) {
      const c = canvas(wide, wide * P.h / P.w), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
      ['paper', 'paint', 'art', 'top'].forEach(l => { if (L[l]) x.drawImage(L[l], 0, 0, c.width, c.height); });
      return c;
    }
    const layer = l => new Promise(r => l === 'top' && !hasTop ? r(null) : L[l].toBlob(r, 'image/png'));
    Object.defineProperties(P, { zoomed: { get: () => zoom.z > 1.02 }, drawing: { get: () => !!stroke }, layers: { get: () => L }, ink: { get: () => ink } });
    return Object.assign(P, { open, close, undo, redo, add, change, take, stick, picture, layer, zoomTo, fillAt: fill, rainbow });
  }
  return Object.assign(paper, { COLOURS, SIZES, canvas, hue });
})();
