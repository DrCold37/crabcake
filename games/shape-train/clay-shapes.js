/* Draws modelling-clay shapes on a canvas.
   The geometry is exact (a square really is square), which generated pictures can't promise.
   ClayShapes.piece({shape, w, h, color, rot, flip, dent}) returns a canvas, cached by its settings.
   Instead of a shape name you can pass points (0..1 box) or parts (several outlines as one).
   dent: true draws it pressed into the clay, for empty places. */
const ClayShapes = (() => {
  const COLORS = {
    red: '#ee5a52', yellow: '#ffd040', blue: '#4a9fe6', green: '#58c07f',
    purple: '#a077e2', orange: '#ff9540', pink: '#ff9db6', mint: '#8fdcc0',
    cream: '#fff3d6', sand: '#eccb8e', plum: '#5b3d6e', white: '#fffaf0', brown: '#b97a50',
    lilac: '#cdb4f5'
  };

  const regular = (n, turn = 0) => Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + turn + i * 2 * Math.PI / n;
    return [Math.cos(a), Math.sin(a)];
  });
  // Stretch a list of points so it exactly fills the box -0.5..0.5
  const fit = pts => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return pts.map(([x, y]) => [(x - x0) / (x1 - x0) - 0.5, (y - y0) / (y1 - y0) - 0.5]);
  };
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.5 : 1;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

  const POLYS = {
    square: [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]],
    rectangle: [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]],
    triangle: [[0, -.5], [.5, .5], [-.5, .5]],
    rtriangle: [[-.5, -.5], [.5, .5], [-.5, .5]],
    trapezoid: [[-.25, -.5], [.25, -.5], [.5, .5], [-.5, .5]],
    rhombus: [[0, -.5], [.5, 0], [0, .5], [-.5, 0]],
    parallelogram: [[-.17, -.5], [.5, -.5], [.17, .5], [-.5, .5]],
    kite: [[0, -.5], [.5, -.15], [0, .5], [-.5, -.15]],
    lhexagon: [[-.5, -.5], [0, -.5], [0, 0], [.5, 0], [.5, .5], [-.5, .5]],
    house5: [[0, -.5], [.5, -.05], [.5, .5], [-.5, .5], [-.5, -.05]],
    pentagon: fit(regular(5)),
    hexagon: fit(regular(6, Math.PI / 6)),
    star: fit(star)
  };
  // width / height of the true shape
  const RATIO = {
    rectangle: 1.6, triangle: 2 / Math.sqrt(3), trapezoid: 4 / Math.sqrt(3), rhombus: 1 / Math.sqrt(3),
    hexagon: 2 / Math.sqrt(3), semicircle: 2, oval: 1.5, pentagon: 1.051, star: 1.051, heart: 1.08,
    kite: .8, parallelogram: 1.6
  };
  const CURVES = {
    circle(c, w, h) { c.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); },
    oval(c, w, h) { c.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); },
    semicircle(c, w, h) { c.ellipse(0, h / 2, w / 2, h, 0, Math.PI, 2 * Math.PI); c.closePath(); },
    heart(c, w, h) {
      c.moveTo(0, h * .5);
      c.bezierCurveTo(-w * .2, h * .3, -w * .5, h * .1, -w * .5, -h * .2);
      c.bezierCurveTo(-w * .5, -h * .58, -w * .1, -h * .62, 0, -h * .26);
      c.bezierCurveTo(w * .1, -h * .62, w * .5, -h * .58, w * .5, -h * .2);
      c.bezierCurveTo(w * .5, h * .1, w * .2, h * .3, 0, h * .5);
      c.closePath();
    },
    splat(c, w, h) {
      for (let i = 0; i <= 60; i++) {
        const a = i / 60 * 2 * Math.PI, r = .41 + .06 * Math.sin(a * 5 + 1) + .03 * Math.sin(a * 3);
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * w, Math.sin(a) * r * h);
      }
      c.closePath();
    },
    // Bodies for the mirror station: both halves come from the same curve
    butterfly(c, w, h) {
      const Y = v => (v - .5) * h;
      const side = X => {
        c.moveTo(X(0), Y(.3));
        c.bezierCurveTo(X(.25), Y(-.02), X(.95), Y(-.08), X(1), Y(.2));
        c.bezierCurveTo(X(1.03), Y(.42), X(.8), Y(.53), X(.62), Y(.54));
        c.bezierCurveTo(X(.95), Y(.6), X(.92), Y(.98), X(.62), Y(1));
        c.bezierCurveTo(X(.32), Y(1.02), X(.1), Y(.8), X(0), Y(.66));
        c.closePath();
      };
      side(u => -u * w / 2); side(u => u * w / 2);
    },
    leaf(c, w, h) {
      const side = X => {
        c.moveTo(0, -h / 2);
        c.bezierCurveTo(X(.5), -h * .36, X(1.12), -h * .1, X(.96), h * .14);
        c.bezierCurveTo(X(.84), h * .36, X(.4), h * .44, 0, h / 2);
        c.closePath();
      };
      side(u => -u * w / 2); side(u => u * w / 2);
    }
  };

  function trace(c, o, w, h) {
    c.beginPath();
    if (o.parts) { // several outlines that read as one, in a 0..100 box
      o.parts.forEach(p => {
        p.points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((p.x + (x - .5) * p.w - 50) / 100 * w, (p.y + (y - .5) * p.h - 50) / 100 * h));
        c.closePath();
      });
    } else if (o.points) { // points in a 0..1 box
      o.points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x - .5) * w, (y - .5) * h));
      c.closePath();
    } else if (POLYS[o.shape]) {
      POLYS[o.shape].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * w, y * h));
      c.closePath();
    } else CURVES[o.shape](c, w, h);
  }

  // Distance from each pixel to the outside of the shape (Felzenszwalb and Huttenlocher)
  function edt1d(f, n, d, v, z) {
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s;
      do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; }
  }
  function distance(alpha, W, H) {
    const g = new Float32Array(W * H), m = Math.max(W, H);
    for (let i = 0; i < g.length; i++) g[i] = alpha[i] > 127 ? 1e12 : 0;
    const f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) f[y] = g[y * W + x];
      edt1d(f, H, d, v, z);
      for (let y = 0; y < H; y++) g[y * W + x] = d[y];
    }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) f[x] = g[y * W + x];
      edt1d(f, W, d, v, z);
      for (let x = 0; x < W; x++) g[y * W + x] = Math.sqrt(d[x]);
    }
    return g;
  }
  function blur(a, W, H, r) {
    if (r < 1) return a;
    const t = new Float32Array(a.length), n = 2 * r + 1;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < H; y++) {
        let s = 0; const o = y * W;
        for (let x = -r; x <= r; x++) s += a[o + Math.min(W - 1, Math.max(0, x))];
        for (let x = 0; x < W; x++) { t[o + x] = s / n; s += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
      }
      for (let x = 0; x < W; x++) {
        let s = 0;
        for (let y = -r; y <= r; y++) s += t[Math.min(H - 1, Math.max(0, y)) * W + x];
        for (let y = 0; y < H; y++) { a[y * W + x] = s / n; s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; }
      }
    }
    return a;
  }

  // Lumps and thumbprints, shared by every piece
  const TEX = 256; let texture;
  function makeTexture() {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const t = new Float32Array(TEX * TEX);
    [[8, 1], [16, .5], [32, .22]].forEach(([cells, amp]) => {
      const g = Array.from({ length: cells * cells }, () => rnd() * 2 - 1);
      const at = (x, y) => g[(y % cells) * cells + x % cells], sm = u => u * u * (3 - 2 * u);
      for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
        const u = x / TEX * cells, v = y / TEX * cells, i = u | 0, j = v | 0, a = sm(u - i), b = sm(v - j);
        t[y * TEX + x] += amp * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
      }
    });
    for (let k = 0; k < 5; k++) {
      const cx = rnd() * TEX, cy = rnd() * TEX, r = 24 + rnd() * 14, tilt = rnd() * 3;
      for (let y = -r | 0; y < r; y++) for (let x = -r | 0; x < r; x++) {
        const X = x * Math.cos(tilt) + y * Math.sin(tilt), Y = (y * Math.cos(tilt) - x * Math.sin(tilt)) * 1.35;
        const d = Math.hypot(X, Y + 5), fade = Math.max(0, 1 - Math.hypot(X, Y) / r);
        const i = ((cy + y + TEX) % TEX | 0) * TEX + ((cx + x + TEX) % TEX | 0);
        t[i] += Math.sin(d * 1.25) * .2 * Math.min(1, fade * 2);
      }
    }
    return t;
  }
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const cache = new Map();

  function piece(o) {
    const w = o.w, h = o.h || w / (RATIO[o.shape] || 1), dpr = Math.min(2, window.devicePixelRatio || 1);
    const rot = (o.rot || 0) * Math.PI / 180;
    const key = JSON.stringify([o.shape, o.points, o.parts && o.parts.length + ':' + o.parts[0].points, Math.round(w), Math.round(h), o.color, o.rot, o.flip, o.dent, dpr]);
    let src = cache.get(key);
    if (!src) {
      const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot)), pad = Math.max(5, Math.min(w, h) * .13);
      const bw = w * c + h * s + pad * 2, bh = w * s + h * c + pad * 2;
      src = render(o, w, h, bw, bh, rot, dpr);
      src.cssW = bw; src.cssH = bh; src.pad = pad;
      if (cache.size > 500) cache.clear();
      cache.set(key, src);
    }
    const out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    out.getContext('2d').drawImage(src, 0, 0);
    out.style.width = src.cssW + 'px'; out.style.height = src.cssH + 'px';
    out.style.margin = -src.pad + 'px';
    out.className = 'clay-piece';
    return out;
  }

  function render(o, w, h, bw, bh, rot, dpr) {
    texture = texture || makeTexture();
    const W = Math.ceil(bw * dpr), H = Math.ceil(bh * dpr), small = Math.min(w, h) * dpr;
    const mask = document.createElement('canvas'); mask.width = W; mask.height = H;
    const m = mask.getContext('2d', { willReadFrequently: true });
    m.translate(W / 2, H / 2); m.rotate(rot); m.scale(o.flip ? -dpr : dpr, dpr);
    // Shrink a little, then stroke with round joins: soft clay corners, true outline
    const soft = o.parts ? 4 : Math.min(w, h) * (o.points ? .1 : .13);
    if (o.parts) trace(m, o, w, h); else trace(m, o, w - soft, h - soft);
    m.fillStyle = m.strokeStyle = '#000'; m.lineJoin = 'round'; m.lineWidth = soft;
    m.fill(); m.stroke();
    const img = m.getImageData(0, 0, W, H), px = img.data, n = W * H, a = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) a[i] = px[i * 4 + 3];

    const R = o.parts ? 6 * dpr : Math.max(3, small * (o.dent ? .07 : .2)), ht = distance(a, W, H);
    for (let i = 0; i < n; i++) { const t = 1 - Math.min(ht[i] / R, 1); ht[i] = R * Math.sqrt(1 - t * t); }
    blur(ht, W, H, Math.max(1, Math.round(R * .16)));
    const lump = o.dent ? .5 : Math.min(1.5, .5 + small / 160), step = TEX / Math.max(150 * dpr, small * 1.1);
    const ox = (w * 13 + h * 7) % TEX | 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      ht[y * W + x] += texture[((y * step | 0) % TEX) * TEX + ((x * step + ox | 0) % TEX)] * lump * dpr * .8;

    const [r0, g0, b0] = hex(COLORS[o.color] || o.color || COLORS.sand), sign = o.dent ? -1 : 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!a[i]) continue;
      const nx = sign * (ht[y * W + Math.max(0, x - 1)] - ht[y * W + Math.min(W - 1, x + 1)]) / 2;
      const ny = sign * (ht[Math.max(0, y - 1) * W + x] - ht[Math.min(H - 1, y + 1) * W + x]) / 2;
      const l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const dif = Math.max(0, (-.42 * nx - .62 * ny + .66) * l);        // light from the top left
      const spec = Math.pow(Math.max(0, (-.24 * nx - .36 * ny + .9) * l), 26) * (o.dent ? 0 : .13);
      const lit = o.dent ? .5 + .6 * dif : .52 + .72 * dif, dark = Math.max(0, 1 - lit);
      const j = i * 4;
      px[j] = r0 * lit + 70 * dark + 255 * spec;
      px[j + 1] = g0 * lit + 26 * dark + 255 * spec;
      px[j + 2] = b0 * lit + 82 * dark + 255 * spec;
    }
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, W, H); m.putImageData(img, 0, 0);
    if (o.dent) return mask;
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const g = out.getContext('2d');
    g.shadowColor = 'rgba(64,38,79,.34)'; g.shadowBlur = small * .07; g.shadowOffsetY = small * .045;
    g.drawImage(mask, 0, 0);
    return out;
  }

  return { piece, COLORS, ratio: s => RATIO[s] || 1 };
})();
