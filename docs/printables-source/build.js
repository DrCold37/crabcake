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
};
const draw = s => s.group === 'colouring' ? page(s, art(s.art), { cls: 'colour' }) : DRAW[s.id](s);
function answerPages() {
  answers = true;
  const minis = SHEETS.filter(s => s.answers).map(s => `<div class="mini">${draw(s)}</div>`);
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
  if (!only || only === 'answers') await pdf('math-answers', 'Answers to the math pages | Crabcake', answerPages());
  if (!only) for (const [g, t] of [['colouring', 'All the colouring pages'], ['tracing', 'All the tracing pages'], ['math', 'All the math pages, with answers']])
    await pdf('all-' + g, `${t} | Crabcake`, SHEETS.filter(s => s.group === g).map(draw).join('') + (g === 'math' ? answerPages() : ''));
  await browser.close(); server.close();
})();
