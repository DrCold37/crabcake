/* Treasure Code: the part that understands code. It knows nothing about the screen, so
   docs/treasure-code-check.js can run it too.

   Programs are written as text in data/treasure-code.json:
     R L U D      one step right, left, up, down
     dig wait     dig here, wait one turn
     3(R U)       repeat 3 times
     ?o(dig)      if there is a sand pile here
     ?*(U|R)      if there is a starfish here, else

   Maps, one letter for each square:
     .  sand       C  the explorer starts here    T  treasure chest
     #  rock       o  sand pile with a gem        *  starfish
     ~  sea        F  Finley starts here          P  Finley's pearl
     r  sea rock   b  sea button, opens g         B  land button, opens w
     g  land gate  w  sea gate */
(function (root) {
'use strict';
const MOVES = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
const SEA = '~FPrbw';
const MAX_STEPS = 200;
let ids = 0;
const node = (op, more) => Object.assign({ op, id: ++ids }, more);

function parse(text) {
  const words = (text || '').match(/\d+\(|\?.\(|\)|\||[A-Za-z]+/g) || [];
  let at = 0;
  function list() {
    const out = [];
    while (at < words.length && words[at] !== ')' && words[at] !== '|') {
      const w = words[at++];
      if (w[0] === '?') {
        const n = node('if', { when: w[1], body: list() });
        if (words[at] === '|') { at++; n.other = list(); }
        at++;
        out.push(n);
      } else if (w.endsWith('(')) {
        out.push(node('rep', { n: parseInt(w, 10), body: list() }));
        at++;
      } else out.push(node(w));
    }
    return out;
  }
  return list();
}
const count = list => list.reduce((n, b) => n + 1 + count(b.body || []) + count(b.other || []), 0);

function readMap(rows) {
  const w = Math.max(...rows.map(r => r.length)), cells = rows.map(r => r.padEnd(w, '~').split(''));
  const find = c => { for (let y = 0; y < cells.length; y++) for (let x = 0; x < w; x++) if (cells[y][x] === c) return { x, y }; return null; };
  return { w, h: rows.length, cells, me: find('C'), fin: find('F'), chest: find('T'), pearl: find('P'), at: (x, y) => (cells[y] || [])[x] || '' };
}

/* Hands out the blocks to run, one at a time. look(what) answers an "if". */
function* walk(list, look) {
  for (const b of list) {
    if (b.op === 'rep') for (let i = 0; i < b.n; i++) { yield { block: b, turn: i + 1 }; yield* walk(b.body, look); }
    else if (b.op === 'if') {
      const yes = look(b.when);
      yield { block: b, yes };
      yield* walk(yes ? b.body : b.other || [], look);
    } else yield { block: b, act: b.op };
  }
}

/* Runs the code on one map. Returns { turns, ok, why, who, block }.
   A turn is { me, fin, open }: what each of them did, and the gates that opened after it.
   why is '' or: rock sea land searock gate seagate nodig short past gem pearl endless */
function run(map, mine, his) {
  const me = Object.assign({}, map.me), fin = map.fin && Object.assign({}, map.fin);
  const dug = new Set(), open = {}, turns = [], key = p => p.x + ',' + p.y;
  let bad = null, passed = false, steps = 0;
  const look = what => map.at(me.x, me.y) === what && !(what === 'o' && dug.has(key(me)));
  const lanes = [{ who: 'me', pos: me, code: walk(mine, look) }];
  if (fin) lanes.push({ who: 'fin', pos: fin, code: walk(his || [], () => false) });

  while (!bad) {
    const turn = { open: [] };
    for (const lane of lanes) {
      const seen = [];
      let next;
      while (!(next = lane.code.next()).done) {
        if (++steps > MAX_STEPS * 4) break;
        seen.push(next.value);
        if (next.value.act) break;
      }
      const last = seen[seen.length - 1];
      if (!last) continue;
      const did = turn[lane.who] = { seen, block: last.block, act: last.act, from: Object.assign({}, lane.pos) };
      if (!last.act) continue;
      const p = lane.pos, m = MOVES[last.act];
      if (m) {
        const x = p.x + m[0], y = p.y + m[1], c = map.at(x, y), sea = !c || SEA.includes(c);
        did.to = { x, y };
        if (lane.who === 'me') did.bonk = c === '#' ? 'rock' : sea ? 'sea' : c === 'g' && !open.g ? 'gate' : '';
        else did.bonk = !c || c === 'r' ? 'searock' : !sea ? 'land' : c === 'w' && !open.w ? 'seagate' : '';
        if (!did.bonk) { p.x = x; p.y = y; if (lane.who === 'me' && c === 'T') passed = true; }
      } else if (last.act === 'dig') {
        if (map.at(p.x, p.y) === 'o' && !dug.has(key(p))) { dug.add(key(p)); did.gem = true; } else did.bonk = 'nodig';
      }
      if (did.bonk && !bad) bad = { why: did.bonk, who: lane.who, block: last.block };
    }
    if (!turn.me && !turn.fin) break;
    // a gate opens at the end of the turn, so nobody can go through it before the next one
    if (!open.w && map.at(me.x, me.y) === 'B') { open.w = true; turn.open.push('w'); }
    if (fin && !open.g && map.at(fin.x, fin.y) === 'b') { open.g = true; turn.open.push('g'); }
    turns.push(turn);
    if (turns.length > MAX_STEPS) bad = { why: 'endless', who: 'me' };
  }
  if (!bad) {
    const gems = map.cells.flat().filter(c => c === 'o').length;
    if (map.chest && !(me.x === map.chest.x && me.y === map.chest.y)) bad = { why: passed ? 'past' : 'short', who: 'me' };
    else if (map.chest && dug.size < gems) bad = { why: 'gem', who: 'me' };
    else if (map.pearl && !(fin.x === map.pearl.x && fin.y === map.pearl.y)) bad = { why: 'pearl', who: 'fin' };
  }
  return Object.assign({ turns, me, fin, ok: !bad, why: '', who: 'me' }, bad);
}

const Engine = { parse, count, readMap, run, node, MOVES, SEA };
if (typeof module !== 'undefined') module.exports = Engine; else root.TreasureEngine = Engine;
})(this);
