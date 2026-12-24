"""tops2.py : cuts the second sheet of toppings, which has a navy background, into the game's pictures. Run from this folder."""
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
ART, OUT = '/mnt/project-files/pizza-pier/art/', '../../assets/clay/pizza/top-'
NAMES = 'blueberry heart broccoli - marshmallow star - strawberry chili'.split()
sheet = Image.open(ART + 'tops3b.webp').convert('RGB')
for i, name in enumerate(NAMES):
    if name == '-': continue
    x, y = i % 3 * 341 + (0 if i % 3 else 20), i // 3 * 300 + 40
    cell = sheet.crop((x, y, min(1024, x + 341), y + 300))
    a = np.asarray(cell).astype(int)
    edge = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
    mask = (a - edge).max(2) > 24  # brighter than the background; shadows are darker
    mask = nd.binary_fill_holes(nd.binary_closing(np.pad(mask, 9), iterations=9 if name == 'broccoli' else 1)[9:-9, 9:-9])
    if name == 'blueberry':  # its shaded side is as dark as the background, but it is round
        yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
        mask = (xx + x - 191) ** 2 + (yy + y - 181) ** 2 < 91 ** 2
    parts, n = nd.label(mask)
    mask = parts == 1 + np.argmax(nd.sum(mask, parts, range(1, n + 1)))
    mask = nd.binary_erosion(nd.binary_opening(mask, iterations=1), iterations=2)
    alpha = Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1))
    cell.putalpha(alpha)
    p = cell.crop(alpha.getbbox()); s = max(p.size)
    q = Image.new('RGBA', (s, s)); q.paste(p, ((s - p.width) // 2, (s - p.height) // 2))
    q.resize((128, 128), Image.LANCZOS).save(OUT + name + '.webp', quality=88, method=6)
    print(name, p.size)
