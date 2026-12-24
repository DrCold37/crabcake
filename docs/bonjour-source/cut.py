"""cut.py sheet.webp out_dir name name ... : cuts a sheet of things on a clear background into one picture each.
Names go row by row, left to right. '-' skips one. Needs pillow, numpy and scipy."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sheet, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
im = Image.open(sheet).convert('RGBA')
solid = np.asarray(im)[..., 3] > 40
near, _ = nd.label(nd.binary_dilation(solid, iterations=int(im.width * .012)))   # raindrops belong to their cloud
things = []
for i, box in enumerate(nd.find_objects(near), 1):
    mine = (near[box] == i) & solid[box]
    if mine.sum() > solid.size * .002:
        things.append((box, near[box] == i))
if len(things) != len(names):
    sys.exit(f'found {len(things)} things, got {len(names)} names')
# into rows by the middle of each thing
things.sort(key=lambda t: t[0][0].start + t[0][0].stop)
rows, last = [], None
for t in things:
    mid = (t[0][0].start + t[0][0].stop) / 2
    if last is None or mid - last > im.height * .18:
        rows.append([])
    rows[-1].append(t)
    last = mid
order = [t for r in rows for t in sorted(r, key=lambda t: t[0][1].start)]
for (box, mine), name in zip(order, names):
    if name == '-':
        continue
    a = np.asarray(im)[box].copy()
    a[..., 3] = np.where(mine, a[..., 3], 0)
    p = Image.fromarray(a)
    p = p.crop(p.getbbox())
    p.thumbnail((300, 300), Image.LANCZOS)
    p.save(f'{out}/{name}.webp', quality=86, method=6)
    print(name, p.size)
