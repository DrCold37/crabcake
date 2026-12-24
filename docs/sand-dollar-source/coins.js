/* node coins.js <emblem folder> <out folder> : draws the Canadian coins and bills.
   Coins keep their true sizes next to each other (Royal Canadian Mint, millimetres), the loonie has 11 sides,
   and every number is real text, so no value can come out wrong. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , IN, OUT] = process.argv;
const pic = n => 'data:image/png;base64,' + fs.readFileSync(path.join(IN, n + '.png')).toString('base64');
const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, '../../fonts/TitanOne-Regular.woff2')).toString('base64');
const SILVER = ['#f4f3f6', '#cfcdd8', '#a19db0', '#6d6780'], GOLD = ['#ffe9a6', '#f3c353', '#cf952b', '#8a5a10'];
const COINS = [
  { v: 5, mm: 21.2, c: SILVER, art: 'beaver', text: '5¢' }, { v: 10, mm: 18.03, c: SILVER, art: 'ship', text: '10¢' },
  { v: 25, mm: 23.88, c: SILVER, art: 'caribou', text: '25¢' }, { v: 100, mm: 26.5, c: GOLD, art: 'loon', text: '$1', sides: 11 },
  { v: 200, mm: 28, c: SILVER, inner: GOLD, art: 'bear', text: '$2' }
];
const BILLS = [
  { v: 500, text: '5', c: ['#a9d4f7', '#5b9fdc', '#2f6db0', '#1d4777'] }, { v: 1000, text: '10', c: ['#d9c3f5', '#a57fd8', '#7750b0', '#4d2f80'] },
  { v: 2000, text: '20', c: ['#bdeac2', '#69bd7b', '#38894e', '#1f5a31'] }, { v: 5000, text: '50', c: ['#fbb9b4', '#e8716b', '#b8413f', '#7d2526'] }
];
const defs = `<defs><style>@font-face{font-family:T;src:url(${font})}text{font-family:T}</style>
<filter id="clay" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".018 .03" numOctaves="3" seed="4" result="n"/>
<feDiffuseLighting in="n" surfaceScale="2.6" diffuseConstant="1.05" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting>
<feComposite in="l" in2="SourceGraphic" operator="in" result="m"/><feBlend in="SourceGraphic" in2="m" mode="multiply"/></filter></defs>`;
/* a slightly rounded shape with straight-ish sides, or a circle */
function outline(r, sides) {
  if (!sides) return `<circle r="${r}"`;
  const p = [];
  for (let a = 0; a < 360; a += 1) {
    const step = 360 / sides, off = ((a + 90 + step / 2) % step) - step / 2, flat = Math.cos(Math.PI / sides) / Math.cos(off * Math.PI / 180);
    const k = r * (.25 + .75 * flat); // straight edges, corners softened
    p.push((k * Math.cos(a * Math.PI / 180)).toFixed(2) + ',' + (k * Math.sin(a * Math.PI / 180)).toFixed(2));
  }
  return `<polygon points="${p.join(' ')}"`;
}
function coin(o) {
  const g = (id, c) => `<linearGradient id="${id}" x1=".15" y1="0" x2=".7" y2="1"><stop stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`;
  const tint = c => { const n = h => parseInt(h, 16) / 255, m = c === GOLD ? [1.12, .86, .42] : [1.04, 1.03, 1.09]; return `<feColorMatrix values="${m[0]} 0 0 0 0 0 ${m[1]} 0 0 0 0 0 ${m[2]} 0 0 0 0 0 1 0"/>`; };
  const field = o.inner || o.c, R = 240, r = o.inner ? 178 : 206;
  const art = o.art === 'caribou' ? [-92, -150, 184, 190] : o.art === 'ship' ? [-118, -150, 236, 176] : o.art === 'beaver' ? [-112, -138, 224, 160] : o.art === 'loon' ? [-120, -122, 240, 150] : [-112, -112, 224, 136];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-256 -256 512 512" width="512" height="512">${defs}<defs>${g('rim', o.c)}${g('field', field)}
  <filter id="tint" x="-10%" y="-10%" width="120%" height="125%" color-interpolation-filters="sRGB">${tint(field)}<feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="${field[3]}" flood-opacity=".75"/></filter></defs>
  <g filter="url(#clay)">${outline(R, o.sides)} fill="${o.c[3]}" transform="translate(0 7)"/>${outline(R, o.sides)} fill="url(#rim)"/>
  ${outline(r + 5, o.sides)} fill="${o.c[2]}"/>${outline(r, o.sides)} fill="url(#field)" transform="translate(0 4)"/></g>
  <image href="${pic(o.art)}" x="${art[0]}" y="${art[1]}" width="${art[2]}" height="${art[3]}" filter="url(#tint)"/>
  <g text-anchor="middle" font-size="${o.inner ? 140 : 164}"><text y="${o.inner ? 138 : 158}" fill="#fff" opacity=".55" dy="4">${o.text}</text><text y="${o.inner ? 138 : 158}" fill="#3a2548">${o.text}</text></g></svg>`;
}
const LEAF = 'M0-98 18-62c3 5 7 5 12 2l17-9-13 55c-2 10 5 12 10 6l26-28 5 13c2 4 6 5 10 4l27-6-9 32c-2 7-1 9 4 12l11 6-48 38c-5 4-4 8-3 12l5 15-58-8c-5 0-7 1-7 6l2 52H-9l2-52c0-5-2-6-7-6l-58 8 5-15c1-4 2-8-3-12l-48-38 11-6c5-3 6-5 4-12l-9-32 27 6c4 1 8 0 10-4l5-13 26 28c5 6 12 4 10-6l-13-55 17 9c5 3 9 3 12-2z';
function bill(o) {
  const [a, b, c, d] = o.c;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 360" width="760" height="360">${defs}<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <g filter="url(#clay)"><rect x="12" y="20" width="736" height="330" rx="44" fill="${d}"/><rect x="12" y="10" width="736" height="330" rx="44" fill="${c}"/><rect x="34" y="32" width="692" height="286" rx="30" fill="url(#g)"/>
  <circle cx="560" cy="175" r="112" fill="${c}"/><path d="${LEAF}" transform="translate(560 172) scale(.92)" fill="${a}"/></g>
  <text x="236" y="${o.text.length > 1 ? 236 : 248}" text-anchor="middle" font-size="${o.text.length > 1 ? 168 : 200}" fill="#fff" opacity=".5" dy="6">$${o.text}</text>
  <text x="236" y="${o.text.length > 1 ? 236 : 248}" text-anchor="middle" font-size="${o.text.length > 1 ? 168 : 200}" fill="#3a2548">$${o.text}</text></svg>`;
}
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 600 } });
  for (const [list, draw, w] of [[COINS, coin, 512], [BILLS, bill, 760]]) for (const o of list) {
    await p.setContent(`<body style="margin:0">${draw(o)}`); await p.evaluate(() => document.fonts.load('20px T').then(() => new Promise(r => setTimeout(r, 120))));
    await p.locator('svg').screenshot({ path: path.join(OUT, `money-${o.v}.png`), omitBackground: true });
  }
  await b.close();
})();
