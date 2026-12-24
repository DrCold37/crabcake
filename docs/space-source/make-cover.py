# Puts the home page cover together from the game's own pictures, so the Earth on it is a true map.
# Run from the repository root:  python3 docs/space-source/make-cover.py   (needs pillow)
from PIL import Image, ImageFilter
A = 'assets/clay/space/'
W, H = 1600, 1200
im = Image.open(A + 'bg-space.webp').convert('RGBA')
im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS).crop((0, 0, W, H))
def put(pic, cx, cy, w, turn=0, crop=True):
    p = pic if isinstance(pic, Image.Image) else Image.open(pic).convert('RGBA')
    if crop: p = p.crop(p.getbbox())
    p = p.resize((w, round(w * p.height / p.width)), Image.LANCZOS).rotate(turn, Image.BICUBIC, expand=True)
    pad = 60
    shade = Image.new('L', (p.width + 2 * pad, p.height + 2 * pad))
    shade.paste(p.getchannel('A').point(lambda a: a * .5), (pad, pad))
    shade = shade.filter(ImageFilter.GaussianBlur(20))
    x, y = round(cx - p.width / 2), round(cy - p.height / 2)
    im.paste((25, 10, 40), (x - pad, y - pad + 24), shade)
    im.paste(p, (x, y), p)
put(A + 'sun.webp', 60, 90, 560)
put(A + 'jupiter.webp', 1420, 1010, 620)
put(A + 'saturn.webp', 1290, 250, 470)
put(A + 'mars.webp', 760, 190, 170)
put(A + 'earth.webp', 250, 980, 560)
put(A + 'moon.webp', 610, 1060, 130)
put(A + 'rocket.webp', 560, 500, 640, 24)
put('docs/crab-source/space-crab.png', 1010, 700, 640)
for x, y, w, turn in ((900, 330, 90, 12), (1075, 110, 70, -14), (1480, 560, 80, 18), (330, 640, 64, -10), (690, 860, 76, 20)):
    put(A + 'star.webp', x, y, w, turn)
im.convert('RGB').resize((800, 600), Image.LANCZOS).save('assets/clay/game-space-crab.webp', quality=86, method=6)
