"""people.py : cuts the customers out of the Ludo sheets (4 in a row, clear background). Run from this folder.
   Writes who-<name>.webp for the game, and people/<name>.png (640 by 860, with room to jump) to animate."""
import os
from PIL import Image
from tops import runs
ART, OUT = '/mnt/project-files/pizza-pier/art/', '../../assets/clay/pizza/who-'
PICK = {'otter': ('ppl1a', 0), 'seal': ('ppl1a', 1), 'turtle': ('ppl1a', 2), 'octopus': ('ppl1b', 3), 'pelican': ('ppl2b', 0), 'beaver': ('ppl2b', 1), 'moose': ('ppl2a', 2), 'walrus': ('ppl2a', 3)}
os.makedirs('people', exist_ok=True)
for name, (sheet, n) in PICK.items():
    im = Image.open(ART + sheet + '.webp').convert('RGBA')
    solid = im.getchannel('A').point(lambda a: 255 if a > 60 else 0)
    x0, x1 = runs(solid, 0, 4)[n]
    box = solid.crop((x0, 0, x1, im.height)).getbbox()
    p = im.crop((x0 + box[0], box[1], x0 + box[2], box[3]))
    k = min(640 / p.height, 560 / p.width); p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
    c = Image.new('RGBA', (640, 860)); c.paste(p, ((640 - p.width) // 2, 820 - p.height)); c.save(f'people/{name}.png')
    # same height for everyone, so the feet and the faces line up on the page
    s = Image.new('RGBA', (p.width, 640)); s.paste(p, (0, 640 - p.height)); s.save(OUT + name + '.webp', quality=86, method=6); print(name, p.size)
