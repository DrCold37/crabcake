"""anim.py : turns the animation sheets from Ludo into the game's moving pictures.
Run from this folder: anim.py crab talk:2.1 cheer:1.4 ...   or   anim.py who otter:1.5 ...  (name:seconds)"""
import os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
SHEETS = '/mnt/project-files/pizza-pier/art/sheet-'
KIND = {'crab': ((1000, 1000), (360, 360), '../../assets/clay/crab/pizza-%s.webp', 74), 'who': ((640, 860), (400, 538), '../../assets/clay/pizza/who-%s-cheer.webp', 68)}
def make(job):
    kind, name = job
    name, seconds = name.split(':')
    (w, h), size, out, quality = KIND[kind]
    sheet = Image.open(SHEETS + kind + '-' + name + '.webp').convert('RGBA')
    cols, rows = sheet.width // w, sheet.height // h
    frames = [sheet.crop((x * w, y * h, x * w + w, y * h + h)) for y in range(rows) for x in range(cols)]
    frames = [f.resize(size, Image.LANCZOS) for f in frames if f.getbbox()]
    path = out % name
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=round(float(seconds) * 1000 / len(frames)), loop=0, quality=quality, method=4)
    strip = Image.new('RGB', (9 * 150, 150 * size[1] // size[0]), (120, 190, 230))
    for c in range(9):
        f = frames[min(c * 3, len(frames) - 1)].resize((150, strip.height)); strip.paste(f, (c * 150, 0), f)
    strip.save('/tmp/anim-' + name + '.png')
    return name, sheet.size, len(frames), 'top', min(f.getbbox()[1] for f in frames), os.path.getsize(path) // 1024, 'KB'
if __name__ == '__main__':
    with ProcessPoolExecutor(3) as pool:
        for line in pool.map(make, [(sys.argv[1], n) for n in sys.argv[2:]]): print(*line)
