"""Copies the printable colouring pages into the scrapbook, so that children can colour them on a screen.

Run from anywhere after adding or changing a colouring page in docs/printables-source:
    python3 docs/scrapbook-source/pages.py
Then give the new page a line for the Captain in games/scrapbook/words.js (PAGES), and record it.
Writes assets/scrapbook/pages/*.svg and games/scrapbook/pages.js.
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
HIGH = 1600  # how tall a page is in the scrapbook, in pixels
pages = []
for s in json.loads((ROOT / 'docs/printables-source/sheets.json').read_text()):
    if s['group'] != 'colouring':
        continue
    svg = (ROOT / f"docs/printables-source/art/{s['art']}.svg").read_text()
    w, h = map(float, re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).groups())
    wide = round(HIGH * w / h)
    # Firefox only draws a picture on a canvas when it says how big it is
    (ROOT / f"assets/scrapbook/pages/{s['id']}.svg").write_text(svg.replace('<svg ', f'<svg width="{wide}" height="{HIGH}" ', 1))
    pages.append(f"  {{ id: '{s['id']}', name: {json.dumps(s['title'])}, w: {wide}, h: {HIGH}, src: '/assets/scrapbook/pages/{s['id']}.svg' }}")
(ROOT / 'games/scrapbook/pages.js').write_text('/* Made by docs/scrapbook-source/pages.py from the printable colouring pages */\nconst ScrapPages = [\n' + ',\n'.join(pages) + '\n];\n')
print(len(pages), 'colouring pages')
