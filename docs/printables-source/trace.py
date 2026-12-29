"""Turns the drawn colouring pictures into clean vector outlines (art/*.svg), so they print sharp at any size.

Run from anywhere: python3 docs/printables-source/trace.py <folder with the drawings>
Needs Pillow, numpy, opencv-python-headless and the potrace program. Only needed when a drawing changes.
"""
import pathlib, re, subprocess, sys, tempfile
import cv2, numpy as np
from PIL import Image

SRC, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent / 'art'

# name: (drawing, part of it to keep as left, top, right, bottom)
PAGES = {
    'beach': ('beach1', (.052, .042, .952, .962)), 'reef': ('reef4', (0, 0, 1, 1)), 'puppies': ('puppies2', (0, 0, 1, 1)),
    'kittens': ('kittens3', (.02, .004, .982, .985)), 'garden': ('garden2', (0, 0, 1, 1)), 'fairytale': ('castle1', (0, 0, 1, 1)),
    'space': ('space2', (.042, .025, .962, .97)), 'snow': ('snow2', (0, 0, 1, 1)),
    # second batch: None finds the drawn frame by itself and keeps what is inside
    'heroes': ('heroes', None), 'superpets': ('superpets', None), 'toys': ('toys', None), 'pizza': ('pizza', (.085, .003, .952, .983)), 'puffin': ('puffin', None), 'forest': ('forest', None),
    'ocean': ('ocean', None), 'train': ('train', (.008, .008, .985, .955)), 'rescue': ('rescue', None), 'camping': ('camping', None), 'birthday': ('birthday', None), 'hockey': ('hockey', None),
    'plant': ('plant', (0, 0, 1, 1)),
}
# drawing: (columns, rows, names in reading order; None is left out)
GRIDS = {
    'icons1': (3, 4, ['shell', 'boat', 'bucket', 'ball', 'kite', 'icecream', 'star', 'watermelon', None, 'umbrella', 'castle', None]),
    'friends1': (2, 3, ['crab', 'finley', 'dog', 'cat', None, None]),
    'abcA1': (3, 3, ['apple', None, None, None, None, 'fish', 'goat', 'hat', 'igloo']),
    'abcA2': (3, 3, [None, None, None, None, 'egg', None, None, None, None]),
    'abcB1': (3, 3, ['jellyfish', None, 'leaf', 'moon', 'nest', 'octopus', 'pig', 'queen', 'rainbow']),
    'abcC1': (3, 3, ['sun', 'turtle', None, 'van', 'whale', None, None, None, 'starfish']),
    'abcC2': (3, 3, [None, None, None, None, None, 'fox', None, 'zebra', None]),
    'season2': (3, 4, [None, 'boots', None, None, None, None, None, None, None, 'shovel', None, None]),
    'season1': (3, 4, [None, None, None, 'coat', None, 'sandals', 'raincoat', 'rainboots', 'tshirt', None, 'skates', 'shorts']),
    'chain1': (3, 4, ['clover', 'hare', 'wolf', 'kelp', 'urchin', 'otter', 'caterpillar', 'chickadee', 'hawk', 'minnow', 'heron', 'mushroom']),
    'stuff1': (3, 4, ['milk', 'juice', 'water', 'soup', 'cube', 'rock', 'spoon', 'button', 'popsicle', 'pail', None, 'toboggan']),
}
# Parts of a page to leave out, as parts of the kept picture (a stray scribble, a tangled toy mouse, an odd comet, a letter on a balloon)
RUB_OUT = {'reef': [(.362, .846, .43, .895), (.33, .86, .43, .895), (.3, .878, .36, .895)], 'kittens': [(.5, .9, .985, .99)], 'space': [(.82, .5, 1, .665)],
           'birthday': [(.845, .298, .885, .33), (.86, .315, .885, .342)], 'heroes': [(.31, .03, .35, .06)]}
COLOURED = {'pizza', 'train', 'season1'}  # drawings with a coloured patch
SCALE = 3


def inside_frame(a):
    """The part of a page inside its drawn frame: past the last long straight line near each edge."""
    h, w = a.shape
    def edge(lines):
        long = [i for i, l in enumerate(lines[:len(lines) // 14]) if (l < 150).mean() > .6]
        return max(long) + 5 if long else 4
    return edge(a.T) / w, edge(a) / h, 1 - edge(a.T[::-1]) / w, 1 - edge(a[::-1]) / h


def ink(name, box=(0, 0, 1, 1)):
    im = Image.open(SRC / f'{name}.webp').convert('RGBA')
    page = Image.new('RGBA', im.size, 'white'); page.alpha_composite(im)
    w, h = im.size
    if name in COLOURED or box is None:  # these may have a coloured patch, which has to turn white: use the brightest channel
        page = Image.fromarray(np.array(page.convert('RGB')).max(axis=2))
        box = box or inside_frame(np.array(page))
    page = page.convert('L').crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    page = page.resize((page.width * SCALE, page.height * SCALE), Image.LANCZOS)
    a = cv2.GaussianBlur(np.array(page), (0, 0), 1.6)
    return (a < 150).astype('uint8')


def drop_specks(a, least):
    n, lab, st, _ = cv2.connectedComponentsWithStats(a, connectivity=8)
    keep = np.zeros(n, 'uint8'); keep[1:] = st[1:, 4] >= least
    return keep[lab]


def svg(a, name, tidy=.6):
    with tempfile.TemporaryDirectory() as t:
        bmp = f'{t}/a.bmp'
        Image.fromarray(((1 - a) * 255).astype('uint8')).convert('1').save(bmp)
        subprocess.run(['potrace', bmp, '-s', '-o', f'{t}/a.svg', '-t', '12', '-O', str(tidy), '-u', '1'], check=True)
        s = open(f'{t}/a.svg').read()
    g = re.search(r'<g transform="([^"]+)"', s)[1]
    d = ' '.join(re.sub(r'\s+', ' ', p) for p in re.findall(r' d="([^"]+)"', s))
    h, w = a.shape
    (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><path transform="{g}" d="{d}"/></svg>\n')
    print(name, w, h, (OUT / f'{name}.svg').stat().st_size // 1024, 'KB')


for name, (src, box) in PAGES.items():
    if (SRC / f'{src}.webp').exists():
        a = ink(src, box)
        for l, t, r, b in RUB_OUT.get(name, []):
            a[int(t * a.shape[0]):int(b * a.shape[0]), int(l * a.shape[1]):int(r * a.shape[1])] = 0
        svg(drop_specks(a, 90), name)

for src, (cols, rows, names) in GRIDS.items():
    if not (SRC / f'{src}.webp').exists():
        continue
    a = drop_specks(ink(src), 60)
    H, W = a.shape
    # Join the lines of one drawing, then give each drawing to the cell its middle is in
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    n, lab, st, mid = cv2.connectedComponentsWithStats(cv2.dilate(a, k), connectivity=8)
    for i, name in enumerate(names):
        if not name:
            continue
        mine = [c for c in range(1, n) if int(mid[c][0] * cols / W) == i % cols and int(mid[c][1] * rows / H) == i // cols]
        big = max(mine, key=lambda c: st[c][4])
        x, y, w, h = st[big][:4]
        near = mine if not src.startswith(('icons', 'friends')) else [c for c in mine if c == big or (st[c][0] < x + w and st[c][0] + st[c][2] > x and st[c][1] < y + h and st[c][1] + st[c][3] > y)]
        m = a * np.isin(lab, near)
        ys, xs = np.nonzero(m)
        svg(np.pad(m[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 6), name, .8)
