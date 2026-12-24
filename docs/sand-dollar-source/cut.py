"""cut.py : cuts the Ludo sheets (clear background) into the game's pictures. Run from this folder.
   ART is where the full-size sheets are kept."""
import os
from PIL import Image
ART = '/mnt/project-files/beach-shop/art/'
OUT = '../../assets/clay/shop/'
SHEETS = {
    'items1x': (3, 2, 260, 'item-', 'ball bucket sunglasses necklace icecream lemonade'),
    'items2x': (3, 2, 260, 'item-', 'kite hat towel sailboat flipflops watermelon'),
    'items3x': (3, 2, 260, 'item-', 'seashell popsicle pinwheel cookie bubbles ring'),
    'decor1x': (3, 2, 420, 'decor-', 'palm umbrella surfboard castle flamingo chair'),
    'decor2x': (3, 2, 420, 'decor-', 'lighthouse chest wheel parrot boat flowers'),
    'people1x': (4, 1, 640, 'who-', 'girl grandpa boy woman'),
    'people2x': (4, 1, 640, 'who-', 'man grandma redhead teen'),
}
def spans(alpha, axis, n):
    """n objects along one axis, split at the emptiest gaps"""
    im = alpha.resize((alpha.width, 1) if axis == 0 else (1, alpha.height), Image.BOX)
    v = list(im.get_flattened_data()); runs = []; start = None
    for i, x in enumerate(v + [0]):
        if x > 0 and start is None: start = i
        if x == 0 and start is not None: runs.append([start, i]); start = None
    while len(runs) > n:
        k = min(range(len(runs) - 1), key=lambda i: runs[i + 1][0] - runs[i][1]); runs[k][1] = runs[k + 1][1]; del runs[k + 1]
    return runs
for sheet, (cols, rows, size, prefix, names) in SHEETS.items():
    if not os.path.exists(ART + sheet + '.webp'): print('missing', sheet); continue
    im = Image.open(ART + sheet + '.webp').convert('RGBA'); names = names.split()
    solid = im.getchannel('A').point(lambda a: 255 if a > 24 else 0)
    ys = spans(solid, 1, rows); assert len(ys) == rows, (sheet, ys)
    for r, (y0, y1) in enumerate(ys):
        xs = spans(solid.crop((0, y0, im.width, y1)), 0, cols); assert len(xs) == cols, (sheet, xs)
        for c, (x0, x1) in enumerate(xs):
            box = solid.crop((x0, y0, x1, y1)).getbbox()
            p = im.crop((x0 + box[0], y0 + box[1], x0 + box[2], y0 + box[3])); p.thumbnail((size, size), Image.LANCZOS)
            p.save(f'{OUT}{prefix}{names[r * cols + c]}.webp', quality=86, method=6); print(names[r * cols + c], p.size, end=' ')
print()
