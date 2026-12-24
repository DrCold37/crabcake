/* Draws a pizza from its cuts, so every slice is exactly the size it should be. Never use a picture of a cut pizza.

   const p = Pizza({ cuts, tops, gone, base, size, alone })
     cuts   angles in degrees, clockwise from the top. PizzaTasks.even(4) is a pizza in fourths
     tops   { slice number: [topping, ...] }
     gone   slice numbers that are not there. They leave a dashed outline
     base   'cheese' (the usual one), 'red', 'green' or 'blue'
     size   'small' leaves out the outlines and the depth, for plates and shelves
     tap    a function(slice number): makes every slice a button
   p.svg, p.slices (one <g> per slice), p.dress(i, toppings), p.pull(i, yes), p.lose(i, yes) */
const Pizza = (() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg', ART = '/assets/clay/pizza/', V = '?v=1';
let ids = 0;
const make = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.append(n);
  return n;
};
const at = (deg, r) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)];
const num = x => x.toFixed(2);
function wedge(from, to, r) {
  if (to - from >= 359.9) return 'M0 ' + -r + 'A' + r + ' ' + r + ' 0 1 1 0 ' + r + 'A' + r + ' ' + r + ' 0 1 1 0 ' + -r + 'Z';
  const [x1, y1] = at(from, r), [x2, y2] = at(to, r);
  return 'M0 0L' + num(x1) + ' ' + num(y1) + 'A' + r + ' ' + r + ' 0 ' + (to - from > 180 ? 1 : 0) + ' 1 ' + num(x2) + ' ' + num(y2) + 'Z';
}
/* Where toppings lie on a slice: rows from the middle to the crust, never over a cut */
function spots(from, to) {
  const span = to - from, size = span >= 85 ? 27 : span >= 58 ? 24 : span >= 44 ? 21 : 18, list = [];
  [30, 54, 74].forEach((r, row) => {
    const room = 2 * Math.PI * r * span / 360, n = span > 359 ? [5, 8, 11][row] : Math.floor(room / (size * 1.18));
    for (let i = 0; i < n; i++) {
      const [x, y] = at(from + span * (i + .5) / n, r);
      list.push([x, y, (i * 67 + row * 40) % 360]);
    }
  });
  if (!list.length) { const [x, y] = at((from + to) / 2, 66); list.push([x, y, 0]); }
  return { size, list };
}
return function (o) {
  const cuts = (o.cuts || []).slice().sort((a, b) => a - b), id = 'pz' + ++ids, small = o.size === 'small';
  const parts = cuts.length > 1 ? cuts.map((c, i) => [c, i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + 360]) : [[0, 360]];
  const svg = make('svg', { viewBox: small ? '-104 -104 208 210' : '-116 -116 232 236', class: 'pz' + (small ? ' is-small' : '') });
  const defs = make('defs', {}, svg), gone = new Set(o.gone || []);
  if (!small) {
    make('circle', { r: 113, cy: 5, fill: '#b9793f' }, svg);
    make('circle', { r: 113, fill: '#dda468' }, svg);
    make('circle', { r: 104, fill: '#e8b880' }, svg);
  }
  const outlines = make('g', { class: 'pz-lines' }, svg);
  const under = make('g', {}, svg); // the thickness of the slices, below all of them
  const slices = parts.map(([from, to], i) => {
    const shape = wedge(from, to, 99);
    make('path', { d: shape }, make('clipPath', { id: id + '-' + i }, defs));
    if (!small || gone.size) make('path', { d: wedge(from, to, 96), fill: small ? 'rgba(64,38,79,.1)' : 'rgba(255,253,247,.35)', stroke: 'rgba(64,38,79,.45)', 'stroke-width': small ? 3 : 2, 'stroke-dasharray': '7 6' }, outlines);
    const g = make('g', { class: 'pz-slice' }, svg), [dx, dy] = parts.length > 1 ? at((from + to) / 2, 1) : [0, 0];
    g.both = [g];
    if (!small) { const d = make('g', { class: 'pz-slice' }, under); make('path', { d: shape, fill: '#a9652c', transform: 'translate(0 6)' }, d); g.both.push(d); }
    g.both.forEach(n => { n.style.setProperty('--x', num(dx)); n.style.setProperty('--y', num(dy)); });
    const face = make('g', { 'clip-path': 'url(#' + id + '-' + i + ')' }, g);
    make('image', { href: ART + 'base-' + (o.base || 'cheese') + '.webp' + V, x: -101, y: -101, width: 202, height: 202 }, face);
    g.tops = make('g', { class: 'pz-tops' }, g);
    if (parts.length > 1) make('path', { d: shape, fill: 'none', stroke: '#fff3cf', 'stroke-width': small ? 5 : 2.6, 'stroke-linejoin': 'round' }, g);
    if (gone.has(i)) g.both.forEach(n => n.classList.add('is-gone'));
    if (o.tap) {
      g.setAttribute('role', 'button');
      g.setAttribute('tabindex', '0');
      g.setAttribute('aria-label', 'Slice ' + (i + 1) + ' of ' + parts.length);
      g.classList.add('is-live');
      g.addEventListener('click', () => o.tap(i));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.tap(i); } });
    }
    return g;
  });
  const api = {
    svg, slices, parts,
    dress(i, tops) {
      const g = slices[i].tops, { size, list } = spots(...parts[i]);
      g.replaceChildren();
      if (!tops || !tops.length) return;
      list.forEach(([x, y, turn], k) => make('image', { href: ART + 'top-' + tops[k % tops.length] + '.webp' + V, x: num(x - size / 2), y: num(y - size / 2), width: size, height: size, transform: 'rotate(' + turn + ' ' + num(x) + ' ' + num(y) + ')', style: '--i:' + k }, g));
    },
    pull(i, yes) { slices[i].both.forEach(n => n.classList.toggle('is-out', !!yes)); if (o.tap) slices[i].setAttribute('aria-pressed', !!yes); },
    lose(i, yes) { slices[i].both.forEach(n => n.classList.toggle('is-gone', !!yes)); }
  };
  for (const i in o.tops || {}) api.dress(+i, o.tops[i]);
  return api;
};
})();
