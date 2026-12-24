# cheer.py name=url:seconds ... : turn a Ludo sheet (frames of 640 by 860) into assets/clay/shop/who-<name>-cheer.webp
import io, os, sys, urllib.request
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/clay/shop/')
for arg in sys.argv[1:]:
    name, rest = arg.split('=', 1)
    url, seconds = rest.rsplit(':', 1)
    sheet = Image.open(io.BytesIO(urllib.request.urlopen(url).read())).convert('RGBA')
    w, h = 640, 860
    cols = sheet.width // w
    frames = [sheet.crop((i % cols * w, i // cols * h, i % cols * w + w, i // cols * h + h)) for i in range(cols * (sheet.height // h))]
    frames = [f.resize((400, 538), 3) for f in frames if f.getbbox()]
    path = OUT + f'who-{name}-cheer.webp'
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=int(float(seconds) * 1000 / len(frames)), loop=0, quality=76, method=3)
    print(name, len(frames), frames[0].getbbox(), min(f.getbbox()[1] for f in frames), os.path.getsize(path) // 1024, 'KB')
    strip = Image.new('RGB', (9 * 150, 202), (120, 190, 230))
    for c in range(9):
        f = frames[min(c * 3, len(frames) - 1)].resize((150, 202))
        strip.paste(f, (c * 150, 0), f)
    strip.save(f'/tmp/cheer-{name}.png')
