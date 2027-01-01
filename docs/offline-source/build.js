/* Lists every file a saved game needs, for playing without internet. See docs/offline.md.
   Run from the repository root after ANY change to a game, its pictures, its voice or a shared file:
       node docs/offline-source/build.js
   Writes data/offline/index.json and one list per game. REPORT=1 prints what was left out of each folder. */
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const { execFile } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'data', 'offline');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), exists = f => fs.existsSync(path.join(ROOT, f));
const json = f => JSON.parse(read(f));

/* Pages whose lines are kept together in the shared voice folders: their name in docs/crab-lines.js */
const SHARED_VOICE = { 'maths-dive': 'math', 'jungle-words': 'jungle', 'kitchen-lab': 'kitchen', 'potion-game': 'witch', 'color-sort-game': 'tubes', 'community-helpers': 'town',
  'shape-train': 'train', 'habitat-heroes': 'habitat', 'town-mysteries': 'mystery', 'town-rescue': 'rescue' };
/* A folder that several games borrow from is only kept whole for these games. The others keep the files they name. */
const WHOLE = { 'assets/clay/town': ['community-helpers', 'town-rescue'], 'assets/clay/habitat': ['habitat-heroes'], 'assets/clay/shop': ['sand-dollar-shop'] };
/* What every game uses: the child's avatar, whatever it wears, and Finley */
const EVERY_GAME = ['assets/avatar', 'assets/clay/sidekick'];
/* The page that opens without internet */
const SHELL = ['offline.html', 'css/clay.css', 'css/offline.css', 'js/offline-store.js', 'js/offline.js', 'js/clay-nav.js', 'js/turn.js', 'fonts/TitanOne-Regular.woff2', 'fonts/Fredoka-Variable.woff2',
  'assets/clay/crab.webp', 'assets/clay/crab-captain.webp', 'icons/icon-192.png', 'manifest.json'];

const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(dir + '/' + e.name) : [dir + '/' + e.name]);
const local = u => u.replace(/[?#].*$/, '').replace(/^\//, '');

/* The recordings for a text: the same rules as find() in js/crab.js */
const key = t => String(t).replace(/<[^>]*>/g, ' ').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200D\uFE0F]/gu, ' ')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
function clips(text, book) {
  const k = key(text);
  if (!/[\p{L}\d]/u.test(k)) return [];
  if (book[k]) return [book[k]];
  const parts = k.match(/.+?[.!?…]+["')]*(?=\s|$)|.+$/g).map(s => s.trim()).filter(Boolean), out = [];
  for (let i = 0; i < parts.length;) {
    let n = parts.length;
    while (n > i && !book[parts.slice(i, n).join(' ')]) n--;
    if (n === i) i++; else { out.push(book[parts.slice(i, n).join(' ')]); i = n; }
  }
  return out;
}

/* Everything a page mentions: its scripts, styles and data, then the pictures and sounds named in those */
function filesOf(page) {
  const files = new Set([page]), queue = [page], folders = new Set();
  let words = '';
  while (queue.length) {
    const f = queue.pop(), text = read(f);
    // the engine names every game's pictures, so it doesn't count
    if (f !== 'js/crab.js' && f !== 'crabcake-avatar.js' && !f.includes('vendor')) words += text;
    for (const [, u] of text.matchAll(/["'`(](\/(?:assets|css|js|games|data|fonts|images|crabcake-avatar)[^"'`)\s]*)/g)) {
      const cut = u.indexOf('${'), p = local(cut < 0 ? u : u.slice(0, cut));
      if (/\.\w+$/.test(p) && cut < 0) {
        if (!exists(p) || /^games\/[^/]*\.html$/.test(p)) continue;
        if (!files.has(p)) { files.add(p); if (/\.(js|css|json)$/.test(p)) queue.push(p); }
      } else if (/^assets\//.test(p) && !/-voice/.test(p)) folders.add(p.slice(0, p.lastIndexOf('/')));
    }
  }
  return { files, folders, words };
}

(async () => {
  const site = http.createServer((q, r) => fs.readFile(path.join(ROOT, decodeURIComponent(local(q.url))), (e, b) => {
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(local(q.url))];
    r.writeHead(e ? 404 : 200, type ? { 'Content-Type': type } : {});
    r.end(b);
  }));
  await new Promise(r => site.listen(0, r));
  const lines = await new Promise((ok, no) => execFile('node', [path.join(__dirname, '..', 'crab-lines.js')],
    { env: { ...process.env, BASE: `http://localhost:${site.address().port}/games/` }, maxBuffer: 1e8 }, (e, out) => e ? no(e) : ok(JSON.parse(out))));
  site.close();

  const crabJs = read('js/crab.js'), crabBook = json('assets/crab-voice/lines.json'), palBook = json('assets/sidekick-voice/lines.json');
  const used = new Set();
  const voice = (texts, facts) => [...texts.flatMap(t => clips(t, crabBook)).map(id => `assets/crab-voice/${id}.mp3`), ...facts.flatMap(t => clips(t, palBook)).map(id => `assets/sidekick-voice/${id}.mp3`)];
  // What the captain and Finley say everywhere
  const strings = s => [...s.matchAll(/'([^'\n]*)'/g)].map(m => m[1]);
  const chat = voice(strings(crabJs.match(/const TALK = \{[\s\S]*?\n  \};/)[0]), strings(crabJs.match(/const FINLEY = .*/)[0]));
  const everywhere = [...EVERY_GAME.flatMap(walk), 'assets/clay/crab/math-still.webp', // crab.js shows this one until a game says which it is
    'assets/crab-voice/lines.json', 'assets/sidekick-voice/lines.json', ...chat];

  const hash = f => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
  const entry = f => ['/' + f.replace(/\.html$/, ''), fs.statSync(path.join(ROOT, f)).size, hash(f)];
  const version = list => crypto.createHash('sha1').update(JSON.stringify(list)).digest('hex').slice(0, 10);
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const index = {};
  const write = (id, files, more) => {
    const list = [...new Set(files)].sort().map(entry);
    index[id] = { ...more, version: version(list), size: list.reduce((n, f) => n + f[1], 0) };
    fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify({ version: index[id].version, files: list }));
  };
  write('shell', SHELL);
  const common = [...new Set(everywhere)].reduce((n, f) => n + entry(f)[1], 0);

  const home = read('index.html');
  for (const [, card] of home.matchAll(/<article class="game-card([\s\S]*?)<\/article>/g)) {
    const page = card.match(/data-file="\/(games\/[^"]+)"/)[1], id = path.basename(page, '.html');
    const { files, folders, words } = filesOf(page);
    const setup = words.match(/Crab\.setup\(\{[\s\S]{0,200}?game:\s*'(\w+)'/);
    if (!setup) throw new Error('No Crab.setup in ' + page);
    const crab = setup[1], own = (words.match(/Crab\.setup\(\{[\s\S]{0,900}?voice:\s*'(\w+)'/) || [])[1];
    walk('assets/clay/crab').filter(f => path.basename(f).startsWith(crab + '-')).forEach(f => files.add(f));
    const cover = local(card.match(/class="cover" src="([^"]+)"/)[1]);
    files.add(cover);
    everywhere.forEach(f => files.add(f));
    if (own) for (const dir of ['assets/crab-voice/' + own, 'assets/sidekick-voice/' + own]) if (exists(dir)) {
      files.add(dir + '/lines.json');
      Object.values(json(dir + '/lines.json')).forEach(n => files.add(`${dir}/${n}.mp3`));
    }
    // Games with their own voice folder still borrow a few lines from the shared one
    if (own) {
      const text = key(words.replace(/\\u([0-9a-f]{4})/gi, (_, c) => String.fromCharCode(parseInt(c, 16))).replace(/\\'/g, "'"));
      for (const [book, dir] of [[crabBook, 'crab-voice'], [palBook, 'sidekick-voice']]) for (const t in book) if (/[.!?…]$/.test(t) && text.includes(t)) files.add(`assets/${dir}/${book[t]}.mp3`);
    }
    if (SHARED_VOICE[id]) { const g = SHARED_VOICE[id], v = voice(lines[g], lines['facts-' + g] || []); v.forEach(f => { files.add(f); used.add(f); }); }
    voice(lines['more-' + crab], []).forEach(f => { files.add(f); used.add(f); });
    const named = f => new RegExp('(^|[^\\w-])' + path.basename(f).replace(/\.\w+$/, '') + '($|[^\\w-])').test(words), skipped = [];
    for (const dir of folders) if (!/clay\/(crab|sidekick)$|assets\/avatar$/.test(dir)) for (const f of walk(dir)) {
      const shared = Object.keys(WHOLE).find(d => f.startsWith(d + '/')), whole = shared ? WHOLE[shared].includes(id) : true;
      // old recordings from before the captain's voice are still in some folders
      const old = /\/voice\//.test(f) && !/['"`/]voice\//.test(words);
      if (!old && (whole || named(f))) files.add(f); else if (!files.has(f)) skipped.push(path.relative('assets', f));
    }
    const name = card.match(/<h3><a[^>]*>([^<]+)/)[1], ages = card.match(/>(Ages [^<]+)</)[1];
    if (process.env.REPORT) console.log(id + ' leaves out', skipped.join(' ') || 'nothing');
    write(id, [...files], { name, ages, cover: '/' + cover });
    index[id].own = index[id].size - common; // what it adds once another game is saved
    console.log(id, files.size, 'files', (index[id].size / 1e6).toFixed(1) + ' MB,', (index[id].own / 1e6).toFixed(1) + ' MB of its own');
  }
  chat.forEach(f => used.add(f));
  for (const [dir, book] of [['crab-voice', crabBook], ['sidekick-voice', palBook]]) {
    const spare = Object.entries(book).filter(([, n]) => !used.has(`assets/${dir}/${n}.mp3`)).map(([t]) => t);
    console.log(dir, 'recordings no game asks for:', spare.length, spare.slice(0, 20));
  }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
})().catch(e => { console.error(e); process.exit(1); });
