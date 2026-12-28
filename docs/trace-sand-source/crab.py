# crab.py folder : turns the Ludo sheets talk/cheer/silly.webp (5 by 5 frames of 1024 by 928) and still.webp in a folder into assets/clay/crab/trace-<name>.webp
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/clay/crab/')
def fit(f): # same size and floor as the captain has in the other games
    q = Image.new('RGBA', (360, 360)); f = f.resize((358, 325), 3); q.paste(f, (1, 23)); return q
for name, seconds, skip in (('still', 0, ()), ('talk', 2.125, ()), ('cheer', 2.83, (19, 20)), ('silly', 2.125, ())):
    im = Image.open(f'{sys.argv[1]}/{name}.webp').convert('RGBA'); path = OUT + f'trace-{name}.webp'
    if name == 'still': fit(im).save(path, quality=88, method=5); continue
    frames = [fit(im.crop((c * 1024, r * 928, c * 1024 + 1024, r * 928 + 928))) for r in range(5) for c in range(5) if r * 5 + c not in skip]
    for q in (78, 68, 58, 48):
        frames[0].save(path, save_all=True, append_images=frames[1:], duration=int(seconds * 1000 / 25), loop=0, quality=q, method=3)
        if os.path.getsize(path) < 380000: break
    print(name, q, os.path.getsize(path) // 1024, 'KB')
