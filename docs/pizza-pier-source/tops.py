"""tops.py : cuts the sheets of toppings (clear background, 3 by 3) into the game's pictures. Run from this folder."""
import sys
from PIL import Image
ART, OUT = '/mnt/project-files/pizza-pier/art/', '../../assets/clay/pizza/top-'
SHEETS = {'tops1b': 'corn tomato onion basil pepperoni pineapple olive pepper mushroom'}
def runs(alpha, axis, n):
    line = alpha.resize((alpha.width, 1) if axis == 0 else (1, alpha.height), Image.BOX)
    v, out, start = list(line.tobytes()), [], None
    for i, x in enumerate(v + [0]):
        if x > 0 and start is None: start = i
        if x == 0 and start is not None: out.append([start, i]); start = None
    while len(out) > n:  # close the smallest gap, such as the one between corn kernels
        k = min(range(len(out) - 1), key=lambda i: out[i + 1][0] - out[i][1]); out[k][1] = out[k + 1][1]; del out[k + 1]
    return out
if __name__ == '__main__':
    for sheet, names in SHEETS.items():
        im = Image.open(ART + sheet + '.webp').convert('RGBA'); names = names.split()
        solid = im.getchannel('A').point(lambda a: 255 if a > 60 else 0)
        for r, (y0, y1) in enumerate(runs(solid, 1, 3)):
            for c, (x0, x1) in enumerate(runs(solid.crop((0, y0, im.width, y1)), 0, 3)):
                box = solid.crop((x0, y0, x1, y1)).getbbox()
                p = im.crop((x0 + box[0], y0 + box[1], x0 + box[2], y0 + box[3])); s = max(p.size)
                q = Image.new('RGBA', (s, s)); q.paste(p, ((s - p.width) // 2, (s - p.height) // 2))
                q.resize((128, 128), Image.LANCZOS).save(OUT + names[r * 3 + c] + '.webp', quality=88, method=6)
