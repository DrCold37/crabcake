/* Makes the printable activity pages: one PDF per activity, one per group, the answers, and the small pictures for the web page.
   Run from the repository root:  node docs/printables-source/build.js        (needs Playwright with Chromium)
   One activity only:             node docs/printables-source/build.js make-ten
   Titles and Ontario codes are in sheets.json, the look is in sheets.css. See docs/printables.md. */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const HERE = __dirname, ROOT = path.join(HERE, '..', '..'), OUT = path.join(ROOT, 'printables');
const SHEETS = JSON.parse(fs.readFileSync(path.join(HERE, 'sheets.json'), 'utf8'));
const STROKES = JSON.parse(fs.readFileSync(path.join(HERE, 'strokes.json'), 'utf8'));
const art = n => fs.readFileSync(path.join(HERE, 'art', n + '.svg'), 'utf8').replace('<svg ', '<svg class="art" ');
const GRADE = { kindergarten: 'Kindergarten', 'grade-1': 'Grade 1', 'grade-2': 'Grade 2', 'grade-3': 'Grade 3', 'grade-4': 'Grade 4' };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

/* ---------- one page of paper ---------- */
function page(s, body, { how = '', cls = '', part = '' } = {}) {
  const codes = Object.entries(s.codes || {}).map(([g, rows]) => `${GRADE[g]} ${rows[0][0]}, Ontario ${rows.map(r => r[1]).join(' and ')}`).join('; ');
  return `<section class="page ${cls}"><header>${art('crab')}<h1>${part ? s.title.replace(/ \S+ to \S+$/, '') + part : s.title}</h1>${cls === 'colour' ? '' : '<span class="name">Name<i></i></span>'}</header>
${how ? `<p class="how">${how}</p>` : ''}<main>${body}</main><footer><span>Free to print for home and school, from crabcake.kids</span><span>${codes}</span></footer></section>`;
}

/* ---------- tracing ---------- */
const WORDS = { a: 'apple', b: 'ball', c: 'crab', d: 'dog', e: 'egg', f: 'fish', g: 'goat', h: 'hat', i: 'igloo', j: 'jellyfish', k: 'kite', l: 'leaf', m: 'moon', n: 'nest', o: 'octopus', p: 'pig',
  q: 'queen', r: 'rainbow', s: 'sun', t: 'turtle', u: 'umbrella', v: 'van', w: 'whale', x: 'fox', y: 'yo-yo', z: 'zebra' };
const YOYO = '<svg viewBox="0 0 100 100"><g fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"><circle cx="45" cy="64" r="31"/><circle cx="45" cy="64" r="13"/><circle cx="80" cy="12" r="6"/><path d="M77 18C70 30 76 42 74 54"/></g></svg>';
const WIDE = 760; // the writing lines, in the units of the letters: a capital is 100 high

function letterLine(ch, copies) {
  const g = Object.assign({}, STROKES.big, STROKES.small, STROKES.number)[ch];
  if (g.w > 95) copies = 4;
  const step = WIDE / (copies + 1);
  const at = i => i * step + (step - g.w) / 2;
  const strokes = cls => g.strokes.map(k => `<path class="${cls}" d="${k.d}"/>`).join('');
  return `<svg class="lines" viewBox="-4 -7 ${WIDE + 8} 150"><path class="guide" d="M0 0H${WIDE}M0 100H${WIDE}"/><path class="guide mid" d="M0 50H${WIDE}"/>
<g class="letter" transform="translate(${at(0)} 0)">${strokes('model')}</g>
${range(copies, i => `<g transform="translate(${at(i + 1)} 0)">${strokes('trace')}<circle class="dot" cx="${g.strokes[0].d.match(/M(-?[\d.]+) (-?[\d.]+)/)[1]}" cy="${g.strokes[0].d.match(/M(-?[\d.]+) (-?[\d.]+)/)[2]}" r="4.5"/></g>`)}</svg>`;
}
// Runs in the page, where the length of a line can be measured: numbers each stroke and shows which way it goes
function numberStrokes() {
  for (const letter of document.querySelectorAll('.letter')) {
    const strokes = [...letter.querySelectorAll('.model')], taken = []; let out = '';
    const far = (p, d) => taken.every(t => Math.hypot(t.x - p.x, t.y - p.y) >= d);
    const starts = strokes.map(p => {
      const L = p.getTotalLength(); let at = 0;
      while (at < L && !far(p.getPointAtLength(at), 19)) at++;
      const spot = p.getPointAtLength(at); taken.push(spot); return spot;
    });
    strokes.forEach((p, i) => {
      const L = p.getTotalLength();
      const part = L > 30 && [.6, .7, .5, .8, .4, .88, .3].find(f => far(p.getPointAtLength(L * f), 15));
      if (part) {
        const a = p.getPointAtLength(L * part), b = p.getPointAtLength(L * part + 1), t = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        taken.push(a); out += `<path class="arrow" transform="translate(${a.x} ${a.y}) rotate(${t})" d="M-4 -6L4 0L-4 6"/>`;
      }
      out += `<circle class="dot" cx="${starts[i].x}" cy="${starts[i].y}" r="8.4"/><text class="num" x="${starts[i].x}" y="${starts[i].y + 4}">${i + 1}</text>`;
    });
    letter.insertAdjacentHTML('beforeend', out);
  }
}
const letters = (s, up) => [[0, 7], [7, 14], [14, 20], [20, 26]].map(([a, b]) => {
  const abc = 'abcdefghijklmnopqrstuvwxyz'.slice(a, b), show = c => up ? c.toUpperCase() : c;
  return page(s, [...abc].map(c => `<div class="row"><div class="pic">${c === 'y' ? YOYO : art(WORDS[c])}${WORDS[c].replace(c, `<b><u>${c}</u></b>`)}</div>${letterLine(show(c), 6)}</div>`).join(''),
    { how: 'Say the word. Follow the numbers with a finger, then trace. Start at the dot.', part: ` ${show(abc[0])} to ${show(abc.at(-1))}` });
}).join('');

const NUMBER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const WAYS = [['crab', 'shell', 'M8 50H592'], ['dog', 'ball', 'M8 50C60 -5 110 -5 154 50S250 105 300 50S396 -5 446 50S540 105 592 50'], ['cat', 'fish', 'M8 85L81 15L154 85L227 15L300 85L373 15L446 85L519 15L592 85'],
  ['whale', 'boat', 'M8 85C30 15 60 15 81 85C103 15 133 15 154 85C176 15 206 15 227 85C249 15 279 15 300 85C322 15 352 15 373 85C395 15 425 15 446 85C468 15 498 15 519 85C541 15 571 15 592 85'],
  ['queen', 'castle', 'M8 85H60V15H125V85H190V15H255V85H320V15H385V85H450V15H515V85H592'],
  ['turtle', 'starfish', 'M8 80C90 80 120 60 120 38C120 10 75 10 75 38C75 66 120 80 180 80C250 80 270 60 270 38C270 10 225 10 225 38C225 66 270 80 330 80C400 80 420 60 420 38C420 10 375 10 375 38C375 66 420 80 480 80C530 80 560 78 592 78'],
  ['fox', 'kite', 'M8 88C120 88 120 60 190 60S270 35 340 35S420 12 480 12S560 12 592 12']];

/* ---------- math ---------- */
let answers = false; // true while the answer pages are made
const ans = v => answers ? `<span class="a">${v}</span>` : '';
const sum = (left, v, right = '') => `<div class="sum">${left} = <b>${ans(v)}</b>${right}</div>`;
const say = f => f.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/([+×÷−])/g, ' $1 ');
const work = f => Function('return ' + f)(); // only ever given the sums written in this file

const COIN = { 5: ['nickel', .75], 10: ['dime', .64], 25: ['quarter', .84], 100: ['loonie', .95], 200: ['toonie', 1] };
const coin = v => `<span class="coin${v === 200 ? ' two' : ''}" style="width:${COIN[v][1] * .82}in;height:${COIN[v][1] * .82}in">${v < 100 ? v + '¢' : '$' + v / 100}</span>`;
const money = c => c < 100 ? c + '¢' : '$' + (c / 100).toFixed(2);

function clock(h, m, hands) {
  const at = (deg, r) => `${(100 + r * Math.sin(deg * Math.PI / 180)).toFixed(1)} ${(100 - r * Math.cos(deg * Math.PI / 180)).toFixed(1)}`;
  return `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="95" fill="none" stroke="#111" stroke-width="5"/>
${range(60, i => `<path d="M${at(i * 6, 90)}L${at(i * 6, i % 5 ? 86 : 82)}" stroke="#111" stroke-width="${i % 5 ? 1.2 : 3}"/>`)}
${range(12, i => { const [x, y] = at((i + 1) * 30, 68).split(' '); return `<text x="${x}" y="${+y + 7}" text-anchor="middle" font-size="20" font-weight="600">${i + 1}</text>`; })}
${hands ? `<g stroke="${hands === 'a' ? '#c22' : '#111'}" stroke-linecap="round"><path d="M100 100L${at(h * 30 + m / 2, 40)}" stroke-width="8"/><path d="M100 100L${at(m * 6, 62)}" stroke-width="4.5"/></g>` : ''}<circle cx="100" cy="100" r="5"/></svg>`;
}
function pie(n, d) {
  const p = i => `${(100 + 90 * Math.sin(2 * Math.PI * i / d)).toFixed(2)} ${(100 - 90 * Math.cos(2 * Math.PI * i / d)).toFixed(2)}`;
  return `<svg viewBox="0 0 200 200">${range(d, i => `<path d="M100 100L${p(i)}A90 90 0 0 1 ${p(i + 1)}Z" fill="${i < n ? '#b5b5b5' : '#fff'}" stroke="#111" stroke-width="4" stroke-linejoin="round"/>`)}</svg>`;
}
const bar = (n, d, on = answers) => `<svg viewBox="-2 -2 604 54" preserveAspectRatio="none">${range(d, i => `<rect x="${i * 600 / d}" width="${600 / d}" height="50" fill="${on && i < n ? '#e99' : '#fff'}" stroke="#111" stroke-width="3" vector-effect="non-scaling-stroke"/>`)}</svg>`;
const frac = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;

const DRAW = {
  'trace-lines': s => page(s, WAYS.map(([a, b, d]) => `<div class="path">${art(a)}<svg class="way" viewBox="0 -4 600 108"><path d="${d}"/></svg>${art(b)}</div>`).join(''), { how: 'Help each friend get there. Trace the path from left to right.' }),
  'trace-capital-letters': s => letters(s, true),
  'trace-small-letters': s => letters(s, false),
  'trace-numbers': s => [[0, 6], [6, 11]].map(([a, b]) => page(s, range(b - a, i => { const n = a + i;
    return `<div class="row"><div class="pic"><div class="few">${art('starfish').repeat(n)}</div>${NUMBER[n]}</div>${letterLine(String(n), 6)}</div>`; }),
    { how: 'Count the starfish. Follow the numbers with a finger, then trace. Start at the dot.', part: ` ${a} to ${b - 1}` })).join(''),
  'write-my-name': s => page(s, `<div class="selfie">This is me!</div>${range(4, () => `<svg class="lines" viewBox="-4 -10 768 135" style="margin-bottom:.06in"><path class="guide" d="M0 0H760M0 100H760"/><path class="guide mid" d="M0 50H760"/></svg>`)}`,
    { how: 'Draw yourself. Then write your name on the lines. A grown-up can write it first.' }).replace(/<span class="name">.*?<\/span>/, ''),

  'count-and-write': s => page(s, `<div class="grid2">${[[3, 'crab'], [5, 'shell'], [2, 'whale'], [7, 'fish'], [4, 'boat'], [8, 'star'], [6, 'bucket'], [10, 'ball']].map(([n, a]) =>
    `<div class="count"><div class="things" style="grid-template-columns:repeat(${{ 2: 2, 4: 2, 10: 5 }[n] || Math.ceil(n / 2) + (n < 4)},1fr)">${art(a).repeat(n)}</div><span class="box">${ans(n)}</span></div>`).join('')}</div>`, { how: 'How many? Count, then write the number in the box.' }),
  'finish-the-pattern': s => page(s, [['star ball star ball star ball star ball', [7]], ['fish shell fish shell fish shell fish shell', [4]], ['crab boat boat crab boat boat crab boat', [6]], ['kite kite bucket kite kite bucket kite kite', [5]],
    ['ball star shell ball star shell ball star', [7]], ['whale fish hat whale fish hat whale fish', [3, 7]]].map(([row, gaps]) =>
    `<div class="pattern">${row.split(' ').map((a, i) => gaps.includes(i) ? `<span class="gap">${answers ? art(a).replace('class="art"', 'style="fill:#c22"') : ''}</span>` : art(a)).join('')}</div>`).join(''), { how: 'Say each pattern out loud. What is missing? Draw it in the box.' }),
  'make-ten': s => page(s, `<div class="frames">${[6, 8, 3, 5, 9, 2].map(n => `<div><div class="frame">${range(10, i => `<i class="${i < n ? 'on' : answers ? 'new' : ''}"></i>`)}</div><div class="sum" style="margin-top:.08in">${n} + <b>${ans(10 - n)}</b> = 10</div></div>`).join('')}</div>
    <h2>Now add and subtract</h2><div class="facts">${['4+3', '7+2', '5+5', '6+3', '8+1', '3+3', '10-4', '9-5', '7-3', '8-6', '10-1', '6-6'].map(f => sum(say(f), work(f))).join('')}</div>`, { how: 'Draw more dots to fill each ten frame. How many did you add?' }),
  'skip-count-fish': s => {
    const P = [[118, 150], [140, 108], [178, 74], [228, 52], [284, 42], [340, 48], [392, 66], [436, 96], [470, 132], [520, 96], [574, 66], [562, 118], [556, 172], [564, 226], [578, 280], [522, 250], [470, 214], [434, 250], [390, 278], [338, 296], [282, 302], [226, 292], [178, 270], [140, 236], [118, 194]];
    const cx = 330, cy = 172, out = P.map(([x, y], i) => { const a = Math.atan2(y - cy, x - cx); return `<circle cx="${x}" cy="${y}" r="4"/><text x="${x + 17 * Math.cos(a)}" y="${y + 17 * Math.sin(a) + 5}" text-anchor="middle" font-size="15" font-weight="600">${(i + 1) * 2}</text>`; }).join('');
    const jump = (a, step, gaps) => `<div class="jump">${range(10, i => `<span>${gaps.includes(i) ? ans(a + i * step) : a + i * step}</span>`)}</div>`;
    return page(s, `<svg class="dots" viewBox="84 14 530 316">${answers ? `<path d="M${P.map(p => p.join(' ')).join('L')}Z" fill="none" stroke="#c22" stroke-width="3"/>` : ''}${out}
<g fill="none" stroke="#111" stroke-width="3.5" stroke-linecap="round"><circle cx="186" cy="140" r="17"/><circle cx="182" cy="142" r="6" fill="#111"/><path d="M150 200Q176 224 206 208M262 96Q292 172 262 248M330 150Q374 172 330 200"/></g></svg>
<h2>Fill in the missing numbers</h2>${jump(5, 5, [2, 4, 5, 8])}${jump(10, 10, []).replace(/<span>(60|70|80|90|100)<\/span>/g, '').replace(/<span>(30|50)<\/span>/g, (_, n) => `<span>${ans(n)}</span>`)}${jump(2, 2, [3, 5, 6, 9])}`, { how: 'Start at 2. Count by 2s and join the dots. Who is it?' });
  },
  'colour-by-sum': s => {
    // r red, o orange, w yellow, . blue. One letter for each square.
    const MAP = ['o......o', 'oo.rr.oo', 'o.wrrw.o', '.orrrro.', '.rrrrrr.', '..rrrr..', '.o....o.'];
    const FACTS = { r: ['7+8', '9+6', '6+9', '8+7', '20-5', '18-3', '10+5', '19-4', '5+10', '16-1', '17-2'], o: ['6+6', '7+5', '9+3', '8+4', '4+8', '20-8', '5+7', '15-3', '3+9', '18-6', '10+2'], w: ['9+9', '20-2'],
      '.': ['4+5', '3+6', '7+2', '12-3', '11-2', '15-6', '17-8', '18-9', '10-1', '14-5', '16-7', '13-4', '8+1'] };
    const TINT = { r: '#f28b82', o: '#fbbc7a', w: '#fff2a8', '.': '#a9d8f5' }, n = {};
    return page(s, `<div class="key"><span>9 blue</span><span>12 orange</span><span>15 red</span><span>18 yellow</span></div>
<div class="mosaic" style="grid-template-columns:repeat(8,.92in);grid-auto-rows:1.02in">${MAP.join('').split('').map(c => { n[c] = (n[c] ?? -1) + 1; const f = FACTS[c][n[c] % FACTS[c].length];
      if (work(f) !== { r: 15, o: 12, w: 18, '.': 9 }[c]) throw new Error('Wrong sum ' + f);
      return `<span style="${answers ? 'background:' + TINT[c] : ''}">${say(f)}</span>`; }).join('')}</div>`, { how: 'Work out each square, then colour it to match the key. Who is hiding?' });
  },
  'beach-shop-money': s => page(s, `<div class="coinkey">${[5, 10, 25, 100, 200].map(v => `<div>${coin(v)}<span>${COIN[v][0]}</span></div>`).join('')}</div>
<h2>How much money?</h2>${[[25, 25, 10], [100, 25, 10, 5], [25, 25, 25, 10, 10], [100, 25, 25, 10, 10]].map(c => `<div class="purse">${c.map(coin).join('')}${sum('', money(c.reduce((a, b) => a + b)))}</div>`).join('')}
<h2>Find two ways to pay. Draw the coins.</h2>${[['icecream', 75, '25 + 25 + 25', '25 + 25 + 10 + 10 + 5'], ['ball', 130, '$1 + 25 + 5', '$1 + 10 + 10 + 10'], ['bucket', 200, '$2', '$1 + $1']].map(([a, c, w1, w2]) =>
    `<div class="buy"><div class="item">${art(a)}${money(c)}</div><div class="box">Way 1${ans(w1)}</div><div class="box">Way 2${ans(w2)}</div></div>`).join('')}`, { how: 'Look at the coins at the top. Then help the Captain run the shop.' }),
  'times-table-riddle': s => {
    const L = { H: '6*5', E: '7*2', W: '9*10', A: '8*5', S: '45/5', L: '6*2', F: '70/10', I: '16/2' }, v = c => work(L[c]);
    if (new Set(Object.keys(L).map(v)).size !== 8) throw new Error('Two letters share a number');
    return page(s, `<div class="letters">${Object.entries(L).map(([c, f]) => `<div style="display:flex;align-items:center;gap:.14in"><div class="sum"><em>${c}</em><span>${say(f)} = </span><b>${ans(work(f))}</b></div></div>`).join('')}</div>
<div class="joke"><p>Why did the crab never share his toys?</p><div class="code">${'HE WAS SHELLFISH'.split('').map(c => c === ' ' ? '<i></i>' : `<span data-l="${answers ? c : ''}">${v(c)}</span>`).join('')}</div></div>
<h2>More to try</h2><div class="facts">${['4*5', '8*2', '3*10', '9*5', '10*10', '5*2', '18/2', '25/5', '60/10', '40/5', '14/2', '90/10'].map(f => sum(say(f), work(f))).join('')}</div>`, { how: 'Solve each one. Then write its letter above the matching number.' });
  },
  'what-time-is-it': s => {
    const t = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
    return page(s, `<div class="clocks">${[[3, 0], [7, 30], [10, 15], [1, 45], [5, 20], [8, 55]].map(([h, m]) => `<div>${clock(h, m, 'h')}<b class="blank">${ans(t(h, m))}</b></div>`).join('')}</div>
<h2>Draw the hands</h2><div class="clocks" style="flex:none">${[[6, 30], [11, 10], [2, 35]].map(([h, m]) => `<div>${clock(h, m, answers && 'a')}<b>${t(h, m)}</b></div>`).join('')}</div>`, { how: 'Write the time under each clock. The short hand shows the hour.' });
  },
  'treasure-times-tables': s => {
    const gap = (r, c) => (r * 7 + c * 3) % 5 < 2 && r > 1 && c > 1;
    return page(s, `<table><tr><th>×</th>${range(10, i => `<th>${i + 1}</th>`)}</tr>${range(10, r => `<tr><th>${r + 1}</th>${range(10, c => `<td>${gap(r + 1, c + 1) ? ans((r + 1) * (c + 1)) : (r + 1) * (c + 1)}</td>`)}</tr>`)}</table>
<h2>Use the map to divide</h2><div class="facts">${['42/6', '56/8', '27/3', '48/6', '81/9', '36/4', '63/7', '32/8', '54/9'].map(f => sum(say(f), work(f))).join('')}</div>`, { how: 'Part of the map washed away. Write the missing numbers.' });
  },
  'fractions-and-tenths': s => page(s, `<h2>What fraction is shaded?</h2><div class="pies">${[[1, 4], [2, 3], [3, 5], [5, 8]].map(([n, d]) => `<div>${pie(n, d)}<br>${frac(ans(n), ans(d))}</div>`).join('')}</div>
<h2>Colour the fraction</h2>${[[3, 4], [5, 6], [2, 5], [7, 10]].map(([n, d]) => `<div class="bar">${frac(n, d)}${bar(n, d)}</div>`).join('')}
<h2>Write the matching decimal</h2><div class="tenths">${[[3, 10], [9, 10], [1, 2], [4, 5]].map(([n, d]) => `<div>${frac(n, d)} ${sum('', (n / d).toFixed(1))}</div>`).join('')}</div>`, { how: 'The bottom number tells how many equal parts there are.' }),
  'shape-hunt': s => {
    // c circle, s square, t triangle, r rectangle; each with its size and turn
    const S = 'c1 t2 s2 r1 c2 t1 r2 s1 t2 c1 r2 t1 s1 c2 t2 r1 c1 s2 t1 c2'.split(' '), turn = [0, 8, -6, 90, 0, 180, 4, 12, -14, 0, -10, 20, -8, 0, 175, 6, 0, 10, -20, 0];
    const D = { c: '<circle r="44"/>', s: '<rect x="-39" y="-39" width="78" height="78"/>', t: '<path d="M0 -46L50 40H-50Z"/>', r: '<rect x="-58" y="-29" width="116" height="58"/>' };
    const TINT = { c: '#f6b0aa', s: '#a9d8f5', t: '#b9e3b0', r: '#fff2a8' }, KEY = [['c', 'circles', 'red'], ['s', 'squares', 'blue'], ['t', 'triangles', 'green'], ['r', 'rectangles', 'yellow']];
    return page(s, `<div class="key">${KEY.map(([, n, c]) => `<span>${n} ${c}</span>`).join('')}</div>
<svg class="dots" viewBox="0 0 750 690"><g stroke="#111" stroke-width="4" stroke-linejoin="round">${S.map((k, i) => `<g fill="${answers ? TINT[k[0]] : '#fff'}" transform="translate(${75 + i % 5 * 150} ${88 + (i / 5 | 0) * 172}) rotate(${turn[i]}) scale(${k[1] === '1' ? .85 : 1.12})">${D[k[0]]}</g>`).join('')}</g></svg>
<h2>How many did you find?</h2><div class="tally">${KEY.map(([k]) => `<div><svg viewBox="-62 -50 124 100"><g fill="none" stroke="#111" stroke-width="5">${D[k]}</g></svg><span class="box">${ans(S.filter(x => x[0] === k).length)}</span></div>`).join('')}</div>`, { how: 'Colour the shapes to match the words. Some are turned around!' });
  },
  'numbers-to-50': s => {
    const gap = [3, 6, 9, 12, 15, 18, 20, 21, 24, 27, 30, 33, 35, 39, 40, 42, 46, 48, 50];
    const group = n => `<div class="tens">${range(n / 10 | 0, () => `<div class="frame">${range(10, () => '<i class="on"></i>')}</div>`)}<div class="ones">${range(n % 10, () => '<i></i>')}</div><span class="box">${ans(n)}</span></div>`;
    return page(s, `<div class="chart">${range(50, i => `<span>${gap.includes(i + 1) ? ans(i + 1) : i + 1}</span>`)}</div><h2>How many dots? Each full frame is 10.</h2>${[14, 23, 31, 45].map(group).join('')}`, { how: 'Some numbers are missing. Write them in.' });
  },
  'odd-or-even': s => {
    const N = [4, 7, 12, 15, 18, 21, 9, 30, 16, 33, 28, 45];
    return page(s, `<h2 style="margin-top:0">Circle the shells in pairs. Is one left over?</h2><div class="pairs">${[6, 9, 11, 14].map(n => `<div><div class="things">${art('shell').repeat(n)}</div><p>${n} is <b>${ans(n % 2 ? 'odd' : 'even')}</b></p></div>`).join('')}</div>
<h2>Colour the even fish blue and the odd fish orange</h2><div class="school">${N.map(n => `<svg viewBox="-112 -62 224 124"><path d="M-104 0C-62 -72 42 -72 74 0C42 72 -62 72 -104 0ZM74 0L108 -44C100 -16 100 16 108 44Z" fill="${answers ? (n % 2 ? '#fbbc7a' : '#a9d8f5') : '#fff'}" stroke="#111" stroke-width="4" stroke-linejoin="round"/><circle cx="-68" cy="-12" r="6"/><text x="6" y="14" text-anchor="middle" font-size="42" font-weight="600">${n}</text></svg>`).join('')}</div>`, { how: 'Even numbers make pairs. Odd numbers have one left over.' });
  },
  'rounding-hops': s => {
    const near = (n, to) => Math.round(n / to) * to;
    const line = (n, to) => { const a = Math.floor(n / to) * to, x = v => 40 + (v - a) / to * 620, up = near(n, to);
      return `<div class="hop"><b>${n}</b><svg viewBox="0 0 700 82"><path d="M30 46H670" stroke="#111" stroke-width="3"/>${range(11, i => `<path d="M${40 + i * 62} ${i % 10 ? 38 : 30}V${i % 10 ? 54 : 62}" stroke="#111" stroke-width="${i % 10 ? 2 : 4}"/>`)}
<circle cx="${x(n)}" cy="46" r="9"/><text x="40" y="80" text-anchor="middle" font-size="20" font-weight="600">${a}</text><text x="660" y="80" text-anchor="middle" font-size="20" font-weight="600">${a + to}</text>${answers ? `<path d="M${x(n)} 34Q${(x(n) + x(up)) / 2} 0 ${x(up)} 26" fill="none" stroke="#c22" stroke-width="4"/>` : ''}</svg><span class="box">${ans(up)}</span></div>`; };
    return page(s, `<h2 style="margin-top:0">Which ten is closest? Draw the hop.</h2>${[23, 48, 65, 131].map(n => line(n, 10)).join('')}<h2>Which hundred is closest?</h2>${[270, 420, 650].map(n => line(n, 100)).join('')}
<h2>Now without a line</h2><div class="facts" style="flex:.5;grid-template-columns:1fr 1fr">${[[87, 10], [360, 100], [594, 10], [815, 100]].map(([n, to]) => `<div class="sum" style="font-size:16pt">${n} to the nearest ${to}: <b>${ans(near(n, to))}</b></div>`).join('')}</div>`, { how: 'A number right in the middle hops up.' });
  },
  'times-table-picture': s => {
    // a sailboat: . sky, s sail, h hull, w waves
    const MAP = ['....s...', '...ss...', '..sss...', '.ssss...', 'sssss...', 'hhhhhhhh', '.hhhhhh.', 'wwwwwwww'];
    const FACTS = { '.': ['3*8', '4*6', '6*4', '8*3'], s: ['4*9', '6*6', '9*4'], h: ['6*7', '7*6'], w: ['7*8', '8*7'] }, V = { '.': 24, s: 36, h: 42, w: 56 }, TINT = { '.': '#d5edfb', s: '#fff2a8', h: '#f28b82', w: '#7fbbe6' }, n = {};
    return page(s, `<div class="key"><span>24 light blue</span><span>36 yellow</span><span>42 red</span><span>56 dark blue</span></div>
<div class="mosaic" style="grid-template-columns:repeat(8,.92in);grid-auto-rows:.79in">${MAP.join('').split('').map(c => { n[c] = (n[c] ?? -1) + 1; const f = FACTS[c][n[c] % FACTS[c].length];
      if (work(f) !== V[c]) throw new Error('Wrong sum ' + f);
      return `<span style="${answers ? 'background:' + TINT[c] : ''}">${say(f)}</span>`; }).join('')}</div><h2>Now divide</h2><div class="facts" style="flex:1">${['24/6', '36/9', '42/7', '56/8', '36/6', '24/3'].map(f => sum(say(f), work(f))).join('')}</div>`, { how: 'Multiply, then colour each square to match the key. What is it?' });
  },

  'first-sounds': s => page(s, `<div class="sounds">${[['sun', 's m t'], ['ball', 'd b f'], ['dog', 'd g p'], ['fish', 'v s f'], ['goat', 'g t c'], ['hat', 'n h r'], ['kite', 't k l'], ['moon', 'm n w'], ['pig', 'b g p'], ['nest', 'm n s'], ['turtle', 'k t d'], ['van', 'f w v']].map(([w, l]) => {
    if (!l.split(' ').includes(w[0])) throw new Error('No right letter for ' + w);
    return `<div>${art(w)}<p>${l.split(' ').map(c => `<span class="${answers && c === w[0] ? 'ring' : ''}">${c}</span>`).join('')}</p></div>`; }).join('')}</div>`, { how: 'Say the word out loud. Circle the letter that makes the first sound.' }),
  'fix-the-sentence': s => page(s, `<p class="note"><b>Start</b> with a capital letter. Names need one too. <b>End</b> with . or ? or !</p>${[['the crab has a hat', 'The crab has a hat.'], ['can you see the moon', 'Can you see the moon?'], ['my cat likes to nap', 'My cat likes to nap.'], ['where is finley', 'Where is Finley?'], ['we went to the beach with sam', 'We went to the beach with Sam.'], ['look out for that wave', 'Look out for that wave!']].map(([a, b]) => {
    if (a !== b.toLowerCase().replace(/[.?!]$/, '')) throw new Error('The sentences differ: ' + a);
    return `<div class="fix"><p>${a}</p><i>${ans(b)}</i></div>`; }).join('')}`, { how: 'Something is missing! Write each sentence the right way.' }),
  'story-in-three-parts': s => page(s, `<div class="heroes3"><span>Need an idea? Put one of these in your story.</span>${['castle', 'boat', 'dog', 'octopus', 'umbrella'].map(art).join('')}</div>
${['Beginning: Who is in the story? Where are they?', 'Middle: What goes wrong?', 'End: How does it work out?'].map(t => `<div class="part"><div></div><div><b>${t}</b>${'<i></i>'.repeat(4)}</div></div>`).join('')}`, { how: 'Draw a picture for each part. Then write what happens.' }),
  'word-builder': s => page(s, `<h2 style="margin-top:0">un- means not, or do the opposite</h2><div class="build">${['happy', 'lock', 'kind', 'pack', 'fair', 'tie'].map(w => `<div>un + ${w} = <b>${ans('un' + w)}</b></div>`).join('')}</div>
<h2>-ing means it is happening now</h2><div class="build">${['jump', 'read', 'splash', 'play', 'dig', 'swim'].map(w => `<div>${w} + ing = <b>${ans({ dig: 'digging', swim: 'swimming' }[w] || w + 'ing')}</b></div>`).join('')}</div><p class="note">Short words like dig and swim double their last letter first.</p>
<h2>Finish each sentence with one of your new words</h2>${[['The door is locked. Please ', ' it.', 'unlock'], ['The fish are ', ' in the sea.', 'swimming'], ['She got more than me. That is ', '!', 'unfair'], ['Finley is ', ' a book.', 'reading'], ['The crab is ', ' a hole in the sand.', 'digging']].map(([a, b, w]) => `<p class="gapped">${a}<b>${ans(w)}</b>${b}</p>`).join('')}`, { how: 'Small parts can change a word. Write each new word.' }),
  'because-when-although': s => {
    const A = ['We stayed inside', 'The little fish hide', 'The Captain kept smiling', 'Our snowman melted', 'I brush my teeth'], B = ['although he had lost his hat.', 'when it is time for bed.', 'because it was pouring rain.', 'because the sun was warm.', 'when a shark swims by.'], TO = [2, 4, 0, 3, 1];
    return page(s, `<div class="joinup"><div>${A.map(t => `<p>${t}</p>`).join('')}</div><svg viewBox="0 0 100 500" preserveAspectRatio="none">${range(5, i => `<circle cx="6" cy="${50 + i * 100}" r="0"/>${answers ? `<path d="M4 ${50 + i * 100}L96 ${50 + TO[i] * 100}" stroke="#c22" stroke-width="3" vector-effect="non-scaling-stroke"/>` : ''}`)}</svg><div>${B.map(t => `<p>${t.replace(/^\w+/, '<b>$&</b>')}</p>`).join('')}</div></div>
<h2>Write because, when or although</h2>${[['The puppy barks ', ' the doorbell rings.', 'when'], ['I wore my boots ', ' the snow was deep.', 'because'], ['', ' it was cold, we still played outside.', 'Although']].map(([a, b, w]) => `<p class="gapped">${a}<b>${ans(w)}</b>${b}</p>`).join('')}
<h2>Your turn: finish these</h2><div class="fix"><p>I was proud because</p><i></i></div><div class="fix"><p>Although it was late,</p><i></i></div>`, { how: 'Draw a line to join the two parts that belong together.' });
  },
  'mots-en-francais': s => {
    const P = [['cat', 'le chat'], ['dog', 'le chien'], ['hare', 'le lapin'], ['chickadee', 'l’oiseau'], ['coat', 'le manteau'], ['boots', 'les bottes']], order = [3, 5, 0, 2, 4, 1];
    return page(s, `<div class="joinup fr6"><div>${P.map(([a]) => `<p>${art(a)}</p>`).join('')}</div><svg viewBox="0 0 100 600" preserveAspectRatio="none">${answers ? range(6, i => `<path d="M4 ${50 + i * 100}L96 ${50 + order.indexOf(i) * 100}" stroke="#c22" stroke-width="3" vector-effect="non-scaling-stroke"/>`) : ''}</svg><div>${order.map(i => `<p>${P[i][1]}</p>`).join('')}</div></div>
<h2>Colorie les images (colour the pictures)</h2><div class="paint">${[['apple', 'La pomme est rouge.', 'red'], ['fish', 'Le poisson est bleu.', 'blue'], ['turtle', 'La tortue est verte.', 'green'], ['sun', 'Le soleil est jaune.', 'yellow']].map(([a, t, c]) => `<div>${art(a)}<p>${t}</p>${answers ? ans(c) : ''}</div>`).join('')}</div>`, { how: 'Draw a line from each picture to its French word.' });
  },

  'living-or-not': s => page(s, `<div class="sounds">${[['dog', 1], ['boat', 0], ['caterpillar', 1], ['hat', 0], ['clover', 1, 'plant'], ['van', 0], ['minnow', 1, 'fish'], ['kite', 0], ['rock', 0], ['owl', 1], ['ball', 0], ['turtle', 1]].map(([a, live, name]) => { if (a === 'owl') a = 'hawk'; return `<div class="${answers ? (live ? 'live' : 'not') : ''}">${art(a)}<p class="word">${name || (a === 'hawk' ? 'bird' : a)}</p></div>`; }).join('')}</div>`,
    { how: 'Living things grow, and need food and water. Circle them. Put an X on things that are not living.' }),
  'dress-for-the-weather': s => page(s, `<div class="key"><span>W = winter</span><span>S = summer</span><span>R = rainy spring day</span></div><div class="sounds wear">${[['coat', 'warm coat', 'W'], ['sandals', 'sandals', 'S'], ['raincoat', 'raincoat', 'R'], ['shorts', 'shorts', 'S'], ['boots', 'snow boots', 'W'], ['umbrella', 'umbrella', 'R'], ['rainboots', 'rain boots', 'R'], ['skates', 'skates', 'W'], ['tshirt', 'T-shirt', 'S']].map(([a, n, v]) => `<div>${art(a)}<p class="word">${n} <span class="box">${ans(v)}</span></p></div>`).join('')}</div>
<div class="selfie" style="flex:.62;margin:.1in 0 0">Draw yourself dressed for a cool, windy fall day.</div>`, { how: 'When would you use it? Write the letter in the box.' }),
  'solid-or-liquid': s => page(s, `<p class="note">A <b>solid</b> keeps its own shape. A <b>liquid</b> pours, and takes the shape of its container.</p><div class="sounds wear">${[['juice', 'juice', 'L'], ['rock', 'rock', 'S'], ['spoon', 'spoon', 'S'], ['cube', 'ice cube', 'S'], ['water', 'water', 'L'], ['button', 'button', 'S'], ['milk', 'milk', 'L'], ['toboggan', 'toboggan', 'S'], ['popsicle', 'frozen popsicle', 'S']].map(([a, n, v]) => `<div>${art(a)}<p class="word">${n} <span class="box">${ans(v)}</span></p></div>`).join('')}</div>
<h2>Think about ice</h2>${[['An ice cube sits in the sun. What happens, and why?', 'It melts into water, because it warms up.'], ['How can you turn the water back into ice?', 'Make it very cold, for example in the freezer.']].map(([q, a]) => `<div class="fix"><p>${q}</p><i>${ans(a)}</i></div>`).join('')}`, { how: 'Write S for solid or L for liquid. For a glass, think about what is inside.' }),
  'parts-of-a-plant': s => {
    const at = [['flower', 255, 130], ['leaf', 262, 470], ['stem', 213, 620], ['roots', 262, 935]];
    return page(s, `<p class="words4">roots &nbsp; &nbsp; flower &nbsp; &nbsp; stem &nbsp; &nbsp; leaf</p><div class="plant"><svg viewBox="0 0 750 700"><g transform="translate(-20 -40) scale(.66)">${art('plant').replace('<svg ', '<svg x="0" y="0" width="860" height="1147" ')}</g>
${[[330, 125, 105], [355, 330, 300], [262, 420, 425], [330, 590, 590]].map(([x, y, y2], i) => `<path d="M${x} ${y}L500 ${y2}" stroke="#111" stroke-width="3"/><circle cx="${x}" cy="${y}" r="6"/><rect x="500" y="${y2 - 30}" width="230" height="60" rx="10" fill="#fff" stroke="#111" stroke-width="3"/>${answers ? `<text x="615" y="${y2 + 11}" text-anchor="middle" font-size="32" font-weight="700" fill="#c22">${at[i][0]}</text>` : ''}`).join('')}</svg></div>
<h2>Which part does this job?</h2>${[['takes in water from the soil, and holds the plant in place', 'roots'], ['uses sunlight to make food for the plant', 'leaf'], ['holds the plant up, and carries water to the leaves', 'stem'], ['makes the seeds', 'flower']].map(([j, a]) => `<div class="job"><span>${j}</span><b>${ans(a)}</b></div>`).join('')}`, { how: 'Write the name of each part in its box.' });
  },
  'food-chains': s => {
    const C = [[['clover', 'clover', 'P'], ['hare', 'hare', 'C'], ['wolf', 'wolf', 'C']], [['kelp', 'kelp', 'P'], ['urchin', 'sea urchin', 'C'], ['otter', 'sea otter', 'C']], [['leaf', 'maple leaf', 'P'], ['caterpillar', 'caterpillar', 'C'], ['chickadee', 'chickadee', 'C'], ['hawk', 'hawk', 'C']]];
    return page(s, `<div class="key"><span>P = producer, makes its own food</span><span>C = consumer, eats other living things</span></div>
${C.map(c => `<div class="chain">${c.map(([a, n, v], i) => `${i ? `<span class="to">${answers ? '<svg viewBox="0 0 60 30"><path d="M4 15H50M38 4L52 15L38 26" fill="none" stroke="#c22" stroke-width="4"/></svg>' : ''}</span>` : ''}<div>${art(a)}<p class="word">${n}</p><span class="box">${ans(v)}</span></div>`).join('')}</div>`).join('')}
<div class="chain rot"><div>${art('mushroom')}</div><p>Mushrooms break down dead plants and animals. The nutrients go back into the soil. What do we call living things like this?<b>${ans('decomposers')}</b></p></div>
<div class="fix"><p>What might happen to the hares if there were no wolves?</p><i>${ans('There could be many more hares, and less clover.')}</i></div>`, { how: 'Draw arrows from the food to the animal that eats it. Then write P or C in each box.' });
  },
  'map-of-canada': s => {
    const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'canada-map.json'), 'utf8')).places, NAME = { BC: 'British Columbia', AB: 'Alberta', SK: 'Saskatchewan', MB: 'Manitoba', ON: 'Ontario', QC: 'Quebec', NB: 'New Brunswick', NS: 'Nova Scotia', PE: 'Prince Edward Island', NL: 'Newfoundland and Labrador', YT: 'Yukon', NT: 'Northwest Territories', NU: 'Nunavut' };
    const ids = Object.keys(NAME), spot = { NB: [735, 800], NS: [905, 765], PE: [850, 598], NU: [420, 395], QC: [700, 580], NL: [880, 430], ON: [545, 672] };
    const list = [...ids].sort((a, b) => NAME[a].localeCompare(NAME[b])), cap = ids.map(i => M[i].cities[0][0]).sort((a, b) => a.localeCompare(b));
    return page(s, `<svg class="map" viewBox="30 25 950 815"><g fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round">${ids.map(i => `<path d="${M[i].path}"/>`).join('')}</g>
${ids.map((i, k) => { const [mx, my] = M[i].mid, [x, y] = spot[i] || [mx, my], far = ['NB', 'NS', 'PE', 'NL'].includes(i); return `${far ? `<path d="M${mx} ${my}L${x} ${y}" stroke="#111" stroke-width="2"/>` : ''}<circle cx="${x}" cy="${y}" r="17" fill="#111"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${k + 1}</text>`; }).join('')}</svg>
<div class="bank"><p><b>Provinces and territories:</b> ${list.map(i => NAME[i]).join(', ')}</p><p><b>Capital cities:</b> ${cap.join(', ').replace('St. ', 'St.\u00a0')}</p></div>
<div class="names">${ids.map((i, k) => `<div>${k + 1}<i>${ans(`${NAME[i]}, ${M[i].cities[0][0]}`)}</i></div>`).join('')}</div>`, { how: 'Find each number. Write the place, then its capital city.' });
  },
};
const draw = s => s.group === 'colouring' ? page(s, art(s.art), { cls: 'colour' }) : DRAW[s.id](s);
function answerPages(group) {
  answers = true;
  const minis = SHEETS.filter(s => s.answers && s.group === group).map(s => `<div class="mini">${draw(s)}</div>`);
  answers = false;
  return range(Math.ceil(minis.length / 4), i => page({ title: 'Answers' }, minis.slice(i * 4, i * 4 + 4).join(''), { cls: 'answers' }).replace('<span class="name">Name<i></i></span>', ''));
}

(async () => {
  const only = process.argv[2], TYPES = { '.css': 'text/css', '.woff2': 'font/woff2' };
  let html = '';
  const server = http.createServer((q, r) => {
    if (q.url === '/page') { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(html); }
    const f = path.join(ROOT, path.normalize(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1');
  await new Promise(ok => server.once('listening', ok));
  const browser = await chromium.launch(), tab = await browser.newPage({ viewport: { width: 816, height: 1056 } });
  fs.mkdirSync(path.join(OUT, 'small'), { recursive: true });
  const show = async (title, body) => {
    html = `<!DOCTYPE html><html lang="en-CA"><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="/docs/printables-source/sheets.css"><body>${body}</body></html>`;
    await tab.goto(`http://127.0.0.1:${server.address().port}/page`); await tab.evaluate(numberStrokes); await tab.evaluate(() => document.fonts.ready);
    const wide = await tab.evaluate(() => [...document.querySelectorAll('.page')].filter(p => !p.closest('.mini')).filter(p => { const m = p.querySelector('main'); return m.scrollHeight > m.clientHeight + 2 || m.scrollWidth > m.clientWidth + 2; }).length);
    if (wide) console.log('  DOES NOT FIT:', title, wide, 'pages');
  };
  const pdf = async (name, title, body) => {
    await show(title, body);
    await tab.pdf({ path: path.join(OUT, name + '.pdf'), preferCSSPageSize: true, printBackground: true, tagged: true });
    console.log(name, Math.round(fs.statSync(path.join(OUT, name + '.pdf')).size / 1024), 'KB');
  };
  for (const s of SHEETS) {
    if (only && only !== s.id) continue;
    await pdf(s.id, `${s.title} | Crabcake`, draw(s));
    const shot = (await tab.locator('.page').first().screenshot({ type: 'png' })).toString('base64');
    const small = await tab.evaluate(async png => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode();
      const c = document.createElement('canvas'); c.width = 510; c.height = 660; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 510, 660); return c.toDataURL('image/webp', .8).split(',')[1]; }, shot);
    fs.writeFileSync(path.join(OUT, 'small', s.id + '.webp'), Buffer.from(small, 'base64'));
  }
  for (const [g, t] of [['math', 'math'], ['words', 'reading, writing and French'], ['science', 'science and Canada']])
    if (!only || only === 'answers') await pdf(g + '-answers', `Answers to the ${t} pages | Crabcake`, answerPages(g));
  if (!only) for (const [g, t] of [['colouring', 'All the colouring pages'], ['tracing', 'All the tracing pages'], ['math', 'All the math pages, with answers'],
    ['words', 'All the reading, writing and French pages, with answers'], ['science', 'All the science and Canada pages, with answers']])
    await pdf('all-' + g, `${t} | Crabcake`, SHEETS.filter(s => s.group === g).map(draw).join('') + answerPages(g));
  await browser.close(); server.close();
})();
