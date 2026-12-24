/* Build-It Bay: how bridges and machines behave. No drawing here, so docs/build-it-bay-source/check.js can
   run the same rules in Node and prove that every level can be solved.

   Bridges are springs between pegs. Positions are in squares: x to the right, y DOWN, the road is y = 0.
   Machines use whole numbers that a child can compare: how hard the job pulls, how strong the helpers are. */
(function (root) {
'use strict';

/* ---------- bridges ---------- */
const KINDS = {
  road: { stiff: 5200, strong: 20 },
  beam: { stiff: 5200, strong: 20 },
  rope: { stiff: 3600, strong: 24, pullOnly: true }
};
const STEP = 1 / 60, PARTS = 24, SPEED = 1.15, GAP = 1.15; // GAP: the wagon rolls this far behind the child
const id = (x, y) => x + ',' + y;

/* A level's pegs: { fixed: { 'x,y': true }, free: [...] } */
function pegs(l) {
  const fixed = {}, all = [];
  [[0, 0], [l.gap, 0]].concat(l.anchors || []).forEach(p => { fixed[id(p[0], p[1])] = true; });
  for (let y = -(l.up || 0); y <= (l.down || 0); y++) for (let x = 0; x <= l.gap; x++) {
    if ((x === 0 || x === l.gap) && !fixed[id(x, y)]) continue; // inside the cliffs, or the air above them
    if ((l.no || []).some(p => p[0] === x && p[1] === y)) continue;
    all.push([x, y]);
  }
  (l.anchors || []).forEach(p => { if (!all.some(q => q[0] === p[0] && q[1] === p[1])) all.push([p[0], p[1]]); });
  return { all, fixed };
}
/* Which piece fits between two pegs? '' when none does */
function canJoin(kind, a, b, fixed) {
  const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]);
  if (!dx && !dy) return false;
  if (fixed && fixed[id(a[0], a[1])] && fixed[id(b[0], b[1])] && kind !== 'road') return false;
  if (kind === 'road') return a[1] === 0 && b[1] === 0 && dx === 1;
  if (a[1] === 0 && b[1] === 0) return false; // that is where the road goes
  if (kind === 'beam') return dx <= 1 && dy <= 1;
  return Math.hypot(dx, dy) <= 4.5;
}
const sameSpot = (p, a, b) => (id(...p.a) === id(...a) && id(...p.b) === id(...b)) || (id(...p.a) === id(...b) && id(...p.b) === id(...a));

/* A bridge being tested. step() moves time on by 1/60 second. */
function Bridge(l, pieces) {
  const nodes = {}, fixed = pegs(l).fixed;
  const node = p => nodes[id(p[0], p[1])] || (nodes[id(p[0], p[1])] = { x: p[0], y: p[1], x0: p[0], y0: p[1], vx: 0, vy: 0, fixed: !!fixed[id(p[0], p[1])], m: 1 });
  const links = pieces.map(p => {
    const a = node(p.a), b = node(p.b), len = Math.hypot(a.x - b.x, a.y - b.y);
    a.m += .25 * len; b.m += .25 * len;
    return { kind: p.kind, a, b, len, k: KINDS[p.kind].stiff / len, strong: KINDS[p.kind].strong, pull: 0, stress: 0, broken: false, piece: p };
  });
  const list = Object.values(nodes);
  const weights = l.walk ? [[0, l.walk]] : [[0, 3], [GAP, l.load]];
  const T = { nodes: list, links, x: -1.2, time: 0, state: 'rest', broken: [], worst: 0, fall: null };
  const goal = l.gap + 1.2 + (l.walk ? 0 : GAP);

  /* The road under x: its height, and the two ends that carry the weight */
  T.road = x => {
    if (x <= 0 || x >= l.gap) return { y: 0 };
    const q = links.find(s => s.kind === 'road' && !s.broken && x >= Math.min(s.a.x0, s.b.x0) && x <= Math.max(s.a.x0, s.b.x0));
    if (!q) return null;
    const [a, b] = q.a.x0 < q.b.x0 ? [q.a, q.b] : [q.b, q.a], t = x - a.x0;
    return { y: a.y + (b.y - a.y) * t, x: a.x + (b.x - a.x) * t, a, b, t };
  };
  T.step = () => {
    T.time += STEP;
    if (T.state === 'rest' && T.time > .7) T.state = 'go';
    if (T.state === 'go') T.x += SPEED * STEP;
    const loads = [];
    if (T.state !== 'fell') weights.forEach(([behind, w]) => {
      const x = T.x - behind, r = T.road(x);
      if (!r) { T.state = 'fell'; T.fall = { x, first: !T.broken.length }; } else if (r.a) loads.push([r.a, w * (1 - r.t)], [r.b, w * r.t]);
    });
    const h = STEP / PARTS;
    for (let n = 0; n < PARTS; n++) {
      list.forEach(q => { q.fx = 0; q.fy = q.m * .35; });
      loads.forEach(([q, w]) => { q.fy += w; });
      links.forEach(s => {
        if (s.broken) return;
        const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, d = Math.hypot(dx, dy) || 1e-6;
        let f = s.k * (d - s.len);
        if (f < 0 && KINDS[s.kind].pullOnly) f = 0;
        s.pull += (f - s.pull) * .02;
        const v = ((s.b.vx - s.a.vx) * dx + (s.b.vy - s.a.vy) * dy) / d;
        if (f || !KINDS[s.kind].pullOnly) f += v * 26;
        s.a.fx += f * dx / d; s.a.fy += f * dy / d; s.b.fx -= f * dx / d; s.b.fy -= f * dy / d;
      });
      list.forEach(q => {
        if (q.fixed) return;
        q.vx = (q.vx + q.fx / q.m * h) * (1 - 1.1 * h); q.vy = (q.vy + q.fy / q.m * h) * (1 - 1.1 * h);
        q.x += q.vx * h; q.y += q.vy * h;
      });
    }
    links.forEach(s => {
      if (s.broken) return;
      s.stress = Math.abs(s.pull) / s.strong;
      T.worst = Math.max(T.worst, s.stress);
      if (s.stress > 1) { s.broken = true; T.broken.push(s); }
    });
    // a road that hangs too low can't be walked on
    if (T.state === 'go' && loads.some(([q]) => q.y - q.y0 > .75)) { T.state = 'fell'; T.fall = { x: T.x, sag: true }; }
    if (T.state === 'go' && T.x > goal) T.state = 'done';
    return T.state;
  };
  return T;
}
function testBridge(l, pieces) {
  const t = Bridge(l, pieces);
  for (let i = 0; i < 60 * 30 && t.state !== 'done' && t.state !== 'fell'; i++) t.step();
  return { ok: t.state === 'done', worst: t.worst, fall: t.fall, broken: t.broken.map(s => s.piece) };
}

/* ---------- ramps ---------- */
const GROUND = {
  rough: { name: 'Bumpy', grip: 3, cost: 0 },
  wood: { name: 'Smooth', grip: 1, cost: 1 },
  rollers: { name: 'Rollers', grip: 0, cost: 2 }
};
/* c: { len, ground }. push: how hard the job is */
function ramp(l, c) {
  const grip = l.grounds ? GROUND[c.ground].grip : 0, slope = l.weight * l.high / c.len;
  const cost = c.len + (l.grounds ? GROUND[c.ground].cost : 0);
  const foot = Math.sqrt(Math.max(0, c.len * c.len - l.high * l.high));
  if (l.room && c.len > l.room) return { ok: false, why: 'room', cost, foot, push: Math.ceil(slope + grip) };
  if (l.down) {
    const speed = slope - grip;
    return { ok: speed >= 1 && speed <= 3, why: speed > 3 ? 'fast' : 'stuck', cost, foot, speed };
  }
  const push = slope + grip;
  return { ok: push <= l.power, why: 'steep', cost, foot, push };
}

/* ---------- levers: the plank is 8 long, the load sits on the left end ---------- */
const PLANK = 8;
/* lift: { pivot, bags }. balance: { sack, at } */
function lever(l, c) {
  if (l.balance) {
    const left = l.weight * l.at, right = c.sack * c.at;
    return { ok: left === right, why: right < left ? 'light' : 'heavy', left, right, cost: 0, tip: Math.sign(right - left) };
  }
  const power = l.power + c.bags * 2, left = l.weight * c.pivot, right = power * (PLANK - c.pivot);
  const rise = PLANK / (PLANK - c.pivot), up = right > left;
  return { ok: up && rise >= (l.reach || 0), why: up ? 'low' : 'heavy', left, right, power, rise, cost: c.bags, tip: up ? 1 : -1 };
}

/* ---------- pulleys: every wheel shares the load, but needs more rope ---------- */
function pulley(l, c) {
  const power = l.power + c.pals * 3, pull = c.wheels ? l.weight / c.wheels : l.weight, rope = c.wheels * l.high, cost = c.wheels + c.pals;
  const r = { power, pull, rope, cost };
  if (!c.wheels) return Object.assign(r, { ok: false, why: 'nowheel' });
  if (l.rope && rope > l.rope) return Object.assign(r, { ok: false, why: 'rope' });
  return Object.assign(r, { ok: pull <= power, why: 'heavy' });
}

/* Every choice a child can make on a machine level */
function choices(l) {
  const out = [];
  if (l.type === 'ramp') l.lens.forEach(len => (l.grounds || ['']).forEach(ground => out.push({ len, ground })));
  if (l.type === 'lever' && l.balance) l.sacks.forEach(sack => { for (let at = 1; at <= 4; at++) out.push({ sack, at }); });
  if (l.type === 'lever' && !l.balance) for (let pivot = 1; pivot <= 7; pivot++) for (let bags = 0; bags <= (l.bags || 0); bags++) out.push({ pivot, bags });
  if (l.type === 'pulley') for (let wheels = 0; wheels <= 4; wheels++) for (let pals = 0; pals <= (l.pals || 0); pals++) out.push({ wheels, pals });
  return out;
}
const RUN = { ramp, lever, pulley };
/* The smallest build that works: it earns three stars */
function best(l) {
  if (l.type === 'bridge') return l.par;
  return Math.min(...choices(l).map(c => RUN[l.type](l, c)).filter(r => r.ok).map(r => r.cost));
}
function stars(l, cost) {
  const over = cost - best(l);
  return over <= 0 ? 3 : over <= (l.type === 'bridge' ? 3 : 1) ? 2 : 1;
}

root.BuildEngine = { KINDS, GROUND, PLANK, STEP, GAP, id, pegs, canJoin, sameSpot, Bridge, testBridge, ramp, lever, pulley, choices, RUN, best, stars };
if (typeof module !== 'undefined') module.exports = root.BuildEngine;
})(typeof window !== 'undefined' ? window : globalThis);
