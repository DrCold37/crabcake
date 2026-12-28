# crab.py name=sheet-url:seconds:columns ... : turn a Ludo sheet (1024 by 928 frames) into assets/clay/crab/lookout-<name>.webp, 360 by 360
import io, os, sys, urllib.request
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../')
W, H = 1024, 928
def square(f):  # the crab keeps his place at the bottom, and the empty room goes above him
    s = Image.new('RGBA', (W, W)); s.paste(f, (0, W - H)); return s.resize((360, 360), 3)
square(Image.open(ROOT + 'docs/crab-source/lookout-crab.png').convert('RGBA')).save(ROOT + 'assets/clay/crab/lookout-still.webp', quality=88, method=6)
for arg in sys.argv[1:]:
    name, rest = arg.split('=', 1)
    url, seconds, cols = rest.rsplit(':', 2); cols = int(cols)
    sheet = Image.open(io.BytesIO(urllib.request.urlopen(url).read())).convert('RGBA')
    frames = [sheet.crop((c * W, r * H, c * W + W, r * H + H)) for r in range(sheet.height // H) for c in range(cols)]
    frames = [square(f) for f in frames if f.getbbox()]
    path = ROOT + f'assets/clay/crab/lookout-{name}.webp'
    for q in (78, 68, 58, 48):
        frames[0].save(path, save_all=True, append_images=frames[1:], duration=int(float(seconds) * 1000 / len(frames)), loop=0, quality=q, method=3)
        if os.path.getsize(path) < 380000: break
    boxes = [f.getbbox() for f in frames]
    print(name, len(frames), 'box', min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes), 'quality', q, os.path.getsize(path) // 1024, 'KB')
    strip = Image.new('RGB', (9 * 200, 200), (120, 190, 230))
    for c in range(9): f = frames[min(c * len(frames) // 9, len(frames) - 1)].resize((200, 200)); strip.paste(f, (c * 200, 0), f)
    strip.save(f'/tmp/crab-{name}.png')
