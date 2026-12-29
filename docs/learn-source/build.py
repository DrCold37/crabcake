"""Builds the grown-ups' pages in /learn/, sitemap.xml, and the search titles inside each game page.

Run from anywhere: python3 docs/learn-source/build.py
Change the words in games.py, never in learn/*.html. Needs nothing but Python.
"""
import datetime, hashlib, html, json, pathlib, re, subprocess
from games import GAMES, K, G1, G2, G3, G4

ROOT = pathlib.Path(__file__).resolve().parents[2]
SITE = 'https://crabcake.kids'
# The host sends /page.html on to /page, so search engines should be given the short address.
e = html.escape

GRADES = {K: ('Kindergarten', 'JK and SK', '4 to 6'), G1: ('Grade 1', 'Grade 1', '6 to 7'), G2: ('Grade 2', 'Grade 2', '7 to 8'),
          G3: ('Grade 3', 'Grade 3', '8 to 9'), G4: ('Grade 4', 'Grade 4', '9 to 10')}
SUBJECTS = ['Math', 'Language', 'French', 'Science', 'Social Studies', 'Music', 'Art', 'Puzzles']
OFFICIAL = {
    'Math': ('Mathematics, 2020', 'elementary-mathematics'), 'Language': ('Language, 2023', 'elementary-language'),
    'Science': ('Science and Technology, 2022', 'science-technology'), 'Social Studies': ('Social Studies', 'elementary-sshg'),
    'Core French': ('French as a Second Language, 2013', 'elementary-fsl'), 'Music': ('The Arts, 2009', 'elementary-arts'),
    'Kindergarten': ('Kindergarten, 2026', 'kindergarten')}
NOTE = ('<div class="cc-note"><p>We matched the games to the curriculum ourselves, using the expectation codes on the Ministry of Education\'s website. '
        'The Ministry has not reviewed them. The descriptions are in our own words, and a game practises only part of each expectation.</p></div>')

for g in GAMES:
    g.setdefault('file', g['slug'])
    g['play'] = f"/games/{g['file']}.html"
    g['cover'] = f"/assets/clay/game-{g['slug']}.webp"
    g['guide'] = f"/learn/{g['slug']}"


# The printable activity pages. Their words are in docs/printables-source/sheets.json, and build.js there makes the files.
SHEETS = json.loads((ROOT / 'docs/printables-source/sheets.json').read_text())
SHEET_GROUPS = [('colouring', 'Colouring pages', 'The Captain, Finley and the pets. Good for crayons, pencils or markers, or colour them on screen in My Scrapbook.'),
                ('tracing', 'Letters, numbers and lines', 'Each letter and number shows where to start and which way to go.'),
                ('math', 'Math pages', 'Three for each grade, from Kindergarten to Grade 4. The answers are on their own pages.'),
                ('words', 'Reading, writing and French', 'Sounds, sentences and stories, and first French words for Grade 4.'),
                ('science', 'Science and Canada', 'Living things, seasons, solids and liquids, plants, food chains and a map of Canada.')]


def file_at(path):
    """The address of a file that may change later. The part after ? makes browsers fetch the new one."""
    return f"{path}?v={hashlib.sha1((ROOT / path.strip('/')).read_bytes()).hexdigest()[:8]}"


def official(subject, grade):
    name, path = OFFICIAL['Kindergarten' if grade == K else subject]
    return f'<a href="https://www.dcp.edu.gov.on.ca/en/curriculum/{path}">{e(name)}</a>'


def page(path, title, desc, body, image='/images/og-image.png?v=2', data=None, here=None):
    url = SITE + path
    graph = json.dumps({'@context': 'https://schema.org', '@graph': data or []}, ensure_ascii=False, indent=1).replace('</', '<\\/')
    out = f'''<!DOCTYPE html>
<html lang="en-CA">
<head>
<!-- Made by docs/learn-source/build.py. Change the words in docs/learn-source/games.py. -->
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="only light">
<meta name="darkreader-lock">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE}{image}">
<meta property="og:site_name" content="Crabcake">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico">
<link rel="apple-touch-icon" href="/icons/icon-192.png">
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#78c3ea">
<link rel="preload" href="/fonts/Fredoka-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/TitanOne-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/clay.css?v=8">
<script src="/js/turn.js?v=1" defer></script>
<link rel="stylesheet" href="/css/learn.css?v=3">
<script type="application/ld+json">
{graph}
</script>
</head>
<body class="cc">
<header class="cc-nav">
  <nav class="cc-wrap" aria-label="Main">
    <a href="/" class="cc-logo"><img src="/assets/clay/crab.webp" width="52" height="52" alt=""><span>Cr<b>a</b><b>b</b><b>c</b>ake</span></a>
    <ul class="cc-menu" id="nav-menu">
      <li><a href="/#games">Games</a></li>
      <li><a href="/learn/"{' aria-current="page"' if here == 'index' else ''}>For Grown-Ups</a></li>
      <li><a href="/offline">Play Offline</a></li>
      <li><a href="/packs">Avatar Packs</a></li>
      <li><a href="/support">Support Crabcake</a></li>
      <li><a href="/about">About</a></li>
      <li><a href="/privacy">Privacy</a></li>
    </ul>
    <button type="button" class="cc-menu-btn" id="hamburger" aria-label="Menu" aria-controls="nav-menu" aria-expanded="false"><span></span></button>
  </nav>
</header>
<main>
{body}
</main>
<footer class="cc-band cc-edge cc-foot">
  <div class="cc-wrap cc-foot-row">
    <a href="/" class="cc-logo"><img src="/assets/clay/crab.webp" width="52" height="52" alt=""><span>Cr<b>a</b><b>b</b><b>c</b>ake</span></a>
    <a href="/learn/">For Grown-Ups</a><a href="/offline">Play Offline</a><a href="/packs">Avatar Packs</a><a href="/unlock">Have a Code?</a><a href="/support">Support Crabcake</a><a href="/about">About</a><a href="/privacy">Privacy</a>
    <span>© 2026 Crabcake. Safe and fun learning for kids ages 4–10.</span>
  </div>
</footer>
<script src="/js/clay-nav.js?v=1" defer></script>
</body>
</html>
'''
    file = ROOT / (path.strip('/') + ('/index.html' if path.endswith('/') else '.html'))
    file.parent.mkdir(exist_ok=True)
    file.write_text(out)


def crumbs(*items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + p} for i, (n, p) in enumerate(items)]}


def ul(items):
    return '<ul>' + ''.join(f'<li>{e(x)}</li>' for x in items) + '</ul>'


def grade_range(g):
    names = [GRADES[k][0] for k in GRADES if k in g['codes']]
    return names[0] if len(names) == 1 else f'{names[0]} to {names[-1]}' if names else ''


def codes_table(g):
    out = ''
    for k, rows in g['codes'].items():
        subj = rows[0][0]
        out += (f'<h3><a href="/learn/{k}">{GRADES[k][0]}</a></h3><table class="codes"><caption>{official(subj, k)}</caption>'
                '<thead><tr><th scope="col">Code</th><th scope="col">What your child practises</th></tr></thead><tbody>'
                + ''.join(f'<tr><th scope="row">{c}</th><td>{e(t)}</td></tr>' for _, c, t in rows) + '</tbody></table>')
    return out


def card(g):
    return (f'<a class="cc-card cc-pop mini" href="{g["guide"]}"><img src="{g["cover"]}" width="800" height="600" alt="" loading="lazy">'
            f'<span class="mini-name">{e(g["name"])}</span><span>{e(g["topic"][0].upper() + g["topic"][1:])}, ages {g["ages"]}</span></a>')


def game_page(g):
    grades = grade_range(g)
    codes = sorted({c for rows in g['codes'].values() for _, c, _ in rows})
    subject = 'Core French' if g['subject'] == 'French' else g['subject']
    if g['codes']:
        title = f"{g['name']} for Parents and Teachers: {grades} {subject}"
        desc = f"What {g['name']} teaches in {grades} {subject}, by Ontario curriculum code. A free {g['topic']} for ages {g['ages']}."
        learn = f'<h2>What it teaches, by Ontario grade</h2>{codes_table(g)}{NOTE}'
    else:
        title = f"{g['name']} for Parents: Free {g['topic'][0].upper() + g['topic'][1:]}, Ages {g['ages']}"
        desc = f"What your child does in {g['name']}, a free {g['topic']} for ages {g['ages']}, and ideas to try together away from the screen."
        learn = f'<h2>Is it part of the curriculum?</h2><p>{e(g["plain"])}</p>'
    if g.get('note'):
        learn += f'<p>{e(g["note"])}</p>'
    same = [x for x in GAMES if x is not g and x['subject'] == g['subject']]
    near = [x for x in GAMES if x is not g and x not in same and set(x['codes']) & set(g['codes'])]
    more = (same + near)[:3] or [x for x in GAMES if x is not g][:3]
    body = f'''<section class="cc-hero">
  <div class="cc-wrap">
    <h1 class="cc-sign">{e(g['name'])}</h1>
    <p>A free {e(g['topic'])} for ages {g['ages']}</p>
  </div>
</section>
<section class="cc-band cc-edge" style="--ground:var(--clay-sand)">
  <div class="cc-read">
    <div class="cc-card">
      <img class="cover" src="{g['cover']}" width="800" height="600" alt="A picture from {e(g['name'])}">
      <p class="lead">{e(g['lead'])}</p>
      <p><a class="cc-btn cc-pop" href="{g['play']}">Play {e(g['name'])}</a></p>
      <h2>What your child does</h2>
      {ul(g['does'])}
    </div>
    <div class="cc-card">{learn}</div>
    <div class="cc-card">
      <h2>Try it together, away from the screen</h2>
      {ul(g['home'])}
      <h2>Good to know</h2>
      <p>It is free, with no ads and no accounts. It runs in the browser on a phone, tablet or computer. Captain Crabcake reads aloud what to do. Badges and progress stay on your own device. Our <a href="/privacy">privacy policy</a> explains the rest.</p>
    </div>
  </div>
</section>
<section class="cc-band cc-edge" style="--ground:var(--clay-mint)">
  <div class="cc-wrap">
    <h2 class="cc-title">More games to try</h2>
    <div class="cc-grid" style="--min:230px">{''.join(card(x) for x in more)}</div>
    <p class="all"><a class="cc-btn is-second cc-pop" href="/learn/">See every game by grade</a></p>
  </div>
</section>'''
    a, b = g['ages'].split('–')
    res = {'@type': 'LearningResource', 'name': g['name'], 'url': SITE + g['play'][:-5], 'description': g['desc'], 'image': SITE + g['cover'],
           'learningResourceType': 'Educational game', 'typicalAgeRange': f'{a}-{b}', 'isAccessibleForFree': True, 'inLanguage': ['en-CA', 'fr-CA'] if g['subject'] == 'French' else 'en-CA',
           'publisher': {'@id': SITE + '/#org'}}
    if g['codes']:
        res['educationalLevel'] = [GRADES[k][0] for k in g['codes']]
        res['teaches'] = [f'Ontario {GRADES[k][0]} {s} {c}: {t}' for k, rows in g['codes'].items() for s, c, t in rows]
    page(g['guide'], title, desc, body, g['cover'], [crumbs(('Crabcake', '/'), ('For grown-ups', '/learn/'), (g['name'], g['guide'])), res])


def sheet_card(s):
    rows = [(k, *r) for k, v in s.get('codes', {}).items() for r in v]
    pdf, small = file_at(f"/printables/{s['id']}.pdf"), file_at(f"/printables/small/{s['id']}.webp")
    fits = f"{GRADES[rows[0][0]][0]} {rows[0][1]}, {' and '.join(c for _, _, c, _ in rows)}" if rows else f"Ages {s.get('ages', '4 to 10').replace(' to ', '–')}"
    mark = '<img class="ca" src="/images/ca-logo.webp" width="64" height="64" alt="Matches the Ontario curriculum" title="Matches the Ontario curriculum" loading="lazy">' if rows else ''
    return (f'<article class="cc-card sheet" id="{s["id"]}"><a class="paper" href="{pdf}" target="_blank" rel="noopener" aria-label="Open {e(s["title"])} to print">'
            f'<img src="{small}" width="510" height="660" alt="" loading="lazy">{mark}</a>'
            f'<h3>{e(s["title"])}</h3><p>{e(s["about"])}</p><p class="fits">{e(fits)}</p>'
            f'<a class="cc-btn is-second cc-pop" href="{pdf}" target="_blank" rel="noopener" aria-label="Print {e(s["title"])}">Print</a>'
            + (f'<a class="on-screen" href="/games/scrapbook?page={s["id"]}" aria-label="Colour {e(s["title"])} on screen">Colour on screen</a>' if s['group'] == 'colouring' else '') + '</article>')


def printables_page():
    title = f'{len(SHEETS)} Free Printable Activities for Kids: Colouring, Math and More'
    desc = 'Free printable colouring pages, tracing, math, reading, French and science, matched to Ontario Kindergarten to Grade 4. No sign-up. Just open and print.'
    blocks = ''
    for i, (g, name, about) in enumerate(SHEET_GROUPS):
        sheets = [s for s in SHEETS if s['group'] == g]
        whole, extra = file_at(f"/printables/all-{g}.pdf"), ''
        if any(s.get('answers') for s in sheets):
            extra = f'<a class="cc-btn is-plain cc-pop" href="{file_at(f"/printables/{g}-answers.pdf")}" target="_blank" rel="noopener" aria-label="Answers to the {name}">Answers</a>'
        blocks += (f'<section class="cc-band cc-edge" style="--ground:var(--clay-{["mint", "pink", "butter", "sky", "mint"][i]})" id="{g}"><div class="cc-wrap"><h2 class="cc-title">{name}</h2><p class="cc-lead">{about}</p>'
                   f'<p class="picks"><a class="cc-btn cc-pop" href="{whole}" target="_blank" rel="noopener">Print all {len(sheets)}</a>{extra}</p>'
                   f'<div class="cc-grid list" style="--min:230px">{"".join(sheet_card(s) for s in sheets)}</div></div></section>\n')
    jump = ''.join(f'<a class="cc-btn is-second cc-pop" href="#{g}">{name}</a>' for g, name, _ in SHEET_GROUPS)
    body = f'''<section class="cc-hero">
  <div class="cc-wrap">
    <h1 class="cc-sign">Printable activities</h1>
    <p>Free pages to colour, trace, read and solve, at home or in class</p>
  </div>
</section>
<section class="cc-band cc-edge" style="--ground:var(--clay-sand)">
  <div class="cc-read">
    <div class="cc-card">
      <p class="lead">Choose a page and press Print. It opens as a PDF that you can print or save.</p>
      <div class="picks">{jump}</div>
      <p class="gap">The pages are black and white to save ink, and fit Letter paper. On other paper, choose "Fit to page".</p>
      <p>Pages with the CA mark practise something from the Ontario curriculum, and the code is under the title. We matched them ourselves, in our own words. The Ministry of Education has not reviewed them.</p>
    </div>
  </div>
</section>
{blocks}'''
    items = {'@type': 'ItemList', 'name': 'Printable activities', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'item': {
        '@type': 'LearningResource', 'name': s['title'], 'description': s['about'], 'url': f"{SITE}/learn/printables#{s['id']}", 'learningResourceType': 'Worksheet' if s['group'] != 'colouring' else 'Colouring page',
        'isAccessibleForFree': True, 'inLanguage': 'en-CA', **({'educationalLevel': [GRADES[k][0] for k in s['codes']]} if 'codes' in s else {})}} for i, s in enumerate(SHEETS)]}
    page('/learn/printables', title, desc, body, data=[crumbs(('Crabcake', '/'), ('For grown-ups', '/learn/'), ('Printable activities', '/learn/printables')), items], here='printables')


def grade_page(k):
    name, short, ages = GRADES[k]
    rows = {}
    for g in GAMES:
        for s, c, t in g['codes'].get(k, []):
            rows.setdefault(s, []).append((c, t, g))
    order = [s for s in ['Math', 'Language', 'Core French', 'Science', 'Social Studies', 'Music'] if s in rows]
    playing = [g for g in GAMES if k in g['codes']]
    tables = ''
    for s in order:
        tables += (f'<div class="cc-card"><h2>{name} {s}</h2><table class="codes three"><caption>{official(s, k)}</caption><thead><tr><th scope="col">Code</th><th scope="col">What your child practises</th><th scope="col">Game</th></tr></thead><tbody>'
                   + ''.join(f'<tr><th scope="row">{c}</th><td>{e(t)}</td><td><a href="{g["guide"]}">{e(g["name"])}</a></td></tr>'
                             for c, t, g in sorted(rows[s], key=lambda r: [int(x) if x.isdigit() else x for x in re.findall(r'[A-Z]|\d+', r[0])])) + '</tbody></table></div>')
    subjects = ', '.join(order[:-1]) + ' and ' + order[-1]
    extra = '<p>These are the codes of the new Kindergarten curriculum, which started in September 2026. It has one set of expectations for JK and SK together.</p>' if k == K else ''
    prints = ''.join(f'<li><a href="/learn/printables#{s["id"]}">{e(s["title"])}</a> ({" and ".join(r[1] for r in s["codes"][k])}): {e(s["about"])}</li>' for s in SHEETS if k in s.get('codes', {}))
    others = ''.join(f'<a class="cc-btn is-plain cc-pop" href="/learn/{x}">{GRADES[x][0]}</a>' for x in GRADES if x != k)
    title = f'Free {name} Learning Games, Matched to the Ontario Curriculum'
    desc = f'{len(playing)} free games for Ontario {short}: {subjects}. See which expectation codes each game practises. No ads and no accounts.'
    body = f'''<section class="cc-hero">
  <div class="cc-wrap">
    <h1 class="cc-sign">{name} learning games</h1>
    <p>Free games for ages {ages}, matched to the Ontario curriculum</p>
  </div>
</section>
<section class="cc-band cc-edge" style="--ground:var(--clay-sand)">
  <div class="cc-read">
    <div class="cc-card">
      <p class="lead">{len(playing)} Crabcake games practise {name} skills in {subjects}. Find a code or a topic below, and open the game's page to read more or play.</p>
      {extra}{NOTE}
    </div>
    {tables}
    <div class="cc-card"><h2>{name} pages to print</h2><ul>{prints}</ul><p><a class="cc-btn is-second cc-pop" href="/learn/printables">See all the printable activities</a></p></div>
    <div class="cc-card"><h2>Other grades</h2><div class="picks">{others}</div></div>
  </div>
</section>'''
    items = {'@type': 'ItemList', 'name': title, 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': g['name'], 'url': SITE + g['guide']} for i, g in enumerate(playing)]}
    page(f'/learn/{k}', title, desc, body, data=[crumbs(('Crabcake', '/'), ('For grown-ups', '/learn/'), (name, f'/learn/{k}')), items])


def index_page():
    title = 'Free Ontario Curriculum Games for Kids, Kindergarten to Grade 4'
    desc = 'Free learning games by grade, subject and Ontario expectation code: math, language, French, science, social studies and music. No ads, no accounts.'
    picks = ''.join(f'<a class="cc-btn is-second cc-pop" href="/learn/{k}">{v[0]}</a>' for k, v in GRADES.items())
    blocks = ''
    for s in SUBJECTS:
        gs = [g for g in GAMES if g['subject'] == s]
        blocks += f'<h2 class="cc-title" id="{s.lower().replace(" ", "-")}">{s}</h2><div class="cc-grid list" style="--min:230px">{"".join(card(g) for g in gs)}</div>'
    body = f'''<section class="cc-hero">
  <div class="cc-wrap">
    <h1 class="cc-sign">For parents and teachers</h1>
    <p>What each free game teaches, by grade and Ontario curriculum code</p>
  </div>
</section>
<section class="cc-band cc-edge" style="--ground:var(--clay-sand)">
  <div class="cc-read">
    <div class="cc-card">
      <h2>Choose a grade</h2>
      <p>Each grade has a list of expectation codes, such as {G2.replace('-', ' ').capitalize()} Math F1.1, with the game that practises each one.</p>
      <div class="picks">{picks}</div>
      <h2 class="gap">Print something to do</h2>
      <p>There are {len(SHEETS)} free activities to print: colouring pages, letters and numbers to trace, and math, reading, French and science pages for Kindergarten to Grade 4.</p>
      <p><a class="cc-btn cc-pop" href="/learn/printables">See the printable activities</a></p>
      <h2 class="gap">How the matching works</h2>
      {NOTE}
      <p>Crabcake is made by a parent in Ontario. All the games are free, with no ads and no accounts, and they work in the browser at home or in class.</p>
      <p>Want more outfits for your child's avatar? <a href="/packs">See the avatar packs</a>. Have a code already? <a href="/unlock">Open it here</a>.</p>
      <p>Would you like to help keep the games free? <a href="/support">Support Crabcake</a>.</p>
    </div>
  </div>
</section>
<section class="cc-band cc-edge" style="--ground:var(--clay-mint)">
  <div class="cc-wrap">{blocks}</div>
</section>'''
    page('/learn/', title, desc, body, data=[crumbs(('Crabcake', '/'), ('For grown-ups', '/learn/'))], here='index')


def heads():
    """Search title, description and address inside each game page. Touches nothing else there."""
    for g in GAMES:
        f = ROOT / 'games' / (g['file'] + '.html')
        s, url = f.read_text(), f"{SITE}/games/{g['file']}"
        t, d = e(g['title'], quote=False), e(g['desc'])
        rules = [(r'(<title>).*?(</title>)', t), (r'(<meta name="description" content=").*?("\s*/?>)', d), (r'(<link rel="canonical" href=").*?(")', url),
                 (r'(<meta property="og:url" content=").*?(")', url), (r'(<meta property="og:title" content=").*?("\s*/?>)', e(g['title'])),
                 (r'(<meta property="og:description" content=").*?("\s*/?>)', d), (r'(<meta name="twitter:title" content=").*?("\s*/?>)', e(g['title'])),
                 (r'(<meta name="twitter:description" content=").*?("\s*/?>)', d)]
        for i, (pat, new) in enumerate(rules):
            s, n = re.subn(pat, lambda m: m[1] + new + m[2], s, count=1, flags=re.S)
            assert n or i > 5, (f.name, pat)
        f.write_text(s)


# Where the note for grown-ups goes in each game. "inside" is a start screen that scrolls by itself,
# "while" is something that is on the page only when the start screen shows. Neither: the game has no start screen.
NOTE_PLACE = {
    **{f: 'data-inside="#startScreen"' for f in ['maths-dive', 'jungle-words', 'kitchen-lab', 'community-helpers']},
    **{f: 'data-inside="#home"' for f in ['bandstand-bop', 'captains-lookout', 'pet-star-rides', 'scrapbook', 'shape-train', 'snow-day', 'story-shell', 'trace-sand']},
    'town-rescue': 'data-inside="#start"', 'town-mysteries': 'data-inside="#board"',
    **{f: f'data-while="#app>.{c}-home"' for f, c in {'build-it-bay': 'bb', 'treasure-code': 'tc', 'habitat-heroes': 'hh', 'pizza-pier': 'pp',
                                                     'sand-dollar-shop': 'sd', 'sprout-garden': 'sg'}.items()},
    **{f: 'data-while="#gameName:not([hidden])"' for f in ['bonjour-crabcake', 'canada-quest', 'space-crab']},
    'potion-game': '', 'color-sort-game': ''}


def few_codes(g, most=4):
    """One code from each grade first, then more until there are enough."""
    rows = [(k, i, *r) for k, v in g['codes'].items() for i, r in enumerate(v)]
    picked = sorted(rows, key=lambda r: r[1])[:max(most, len(g['codes']))]
    return [r for r in rows if r in picked]


def grown_ups_note(g):
    if g['codes']:
        subject = 'Core French' if g['subject'] == 'French' else g['subject']
        fits = f"{grade_range(g)} {subject}, ages {g['ages']}"
        if m := re.match(r'Grade (\d) to Grade (\d)', fits):
            fits = f"Grades {m[1]} {'and' if int(m[2]) == int(m[1]) + 1 else 'to'} {m[2]}{fits[m.end():]}"
        body = ('<ul>' + ''.join(f'<li><b>{GRADES[k][0]}, {c}</b> {e(t)}</li>' for k, _, _, c, t in few_codes(g)) + '</ul>\n'
                '  <small>These are expectation codes from the Ontario curriculum. We matched them ourselves, in our own words, and the Ministry has not reviewed them.</small>')
        link = "All the codes, and ideas to try at home"
    else:
        fits, body, link = f"ages {g['ages']}", f'<p>{e(g["plain"])}</p>', 'More about this game, and ideas to try at home'
    return f'''<!-- grown-ups: made by docs/learn-source/build.py -->
<link rel="stylesheet" href="/css/grown-ups.css?v=1">
<aside class="grown-ups" id="grownUps" aria-labelledby="grownUpsTitle" {NOTE_PLACE[g['file']]}>
  <h2 id="grownUpsTitle">For grown-ups: {f"what {e(g['name'])} teaches" if g['codes'] else f"about {e(g['name'])}"}</h2>
  <p>{e(g['lead'])}</p>
  <p><b>Good for</b> {e(fits)}. Free, with no ads and no accounts.</p>
  {body}
  <a href="{g['guide']}">{link}</a>
</aside>
<script src="/js/grown-ups.js?v=1"></script>
<!-- /grown-ups -->
'''


def notes():
    """The note for grown-ups at the end of each game page. Replaces the one from the last run."""
    for g in GAMES:
        f = ROOT / 'games' / (g['file'] + '.html')
        s = re.sub(r'<!-- grown-ups:.*?<!-- /grown-ups -->\n', '', f.read_text(), flags=re.S)
        at = s.rindex('</body>')
        f.write_text(s[:at] + grown_ups_note(g) + s[at:])


def sitemap():
    today = datetime.date.today().isoformat()
    def changed(path):
        def git(*a):
            return subprocess.run(['git', '-C', str(ROOT), *a, '--', path], capture_output=True, text=True).stdout.strip()
        return today if git('status', '--porcelain') else git('log', '-1', '--format=%cs') or today
    pages = [('/', 'index.html'), ('/learn/', 'learn/index.html'), ('/learn/printables', 'learn/printables.html')]
    pages += [(f'/learn/{k}', f'learn/{k}.html') for k in GRADES]
    for g in GAMES:
        pages += [(f"/games/{g['file']}", f"games/{g['file']}.html"), (g['guide'], g['guide'][1:] + '.html')]
    pages += [('/avatar', 'avatar.html'), ('/offline', 'offline.html'), ('/about', 'about.html'), ('/privacy', 'privacy.html')]
    pages += [(f'/blog/{p.stem}', f'blog/{p.name}') for p in sorted((ROOT / 'blog').glob('*.html'))]
    (ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<!-- Made by docs/learn-source/build.py -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + ''.join(f'  <url><loc>{SITE}{p}</loc><lastmod>{changed(f)}</lastmod></url>\n' for p, f in pages) + '</urlset>\n')


for g in GAMES:
    game_page(g)
for k in GRADES:
    grade_page(k)
index_page()
printables_page()
heads()
notes()
sitemap()
print('Built', len(GAMES) + len(GRADES) + 2, 'pages, the game titles and sitemap.xml')
