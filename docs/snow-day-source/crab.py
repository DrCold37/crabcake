# crab.py name=sheet-url:seconds:columns[:first-last frame to leave out] ... : turn a Ludo sheet (1000 by 1000 frames) into assets/clay/crab/snow-<name>.webp
import io, os, sys, urllib.request
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/clay/crab/')
for arg in sys.argv[1:]:
    name, rest = arg.split('=', 1)
    scheme, path_, seconds, cols, *skip = rest.split(':'); url = scheme + ':' + path_; cols = int(cols)
    sheet = Image.open(io.BytesIO(urllib.request.urlopen(url).read())).convert('RGBA')
    w = sheet.width // cols
    frames = [sheet.crop((c * w, r * w, c * w + w, r * w + w)) for r in range(sheet.height // w) for c in range(cols)]
    frames = [f.resize((360, 360), 3) for f in frames if f.getbbox()]
    step = float(seconds) * 1000 / len(frames)
    if skip: a, b = map(int, skip[0].split('-')); frames = frames[:a] + frames[b + 1:]
    path = OUT + f'snow-{name}.webp'
    for q in (78, 68, 58, 48):
        frames[0].save(path, save_all=True, append_images=frames[1:], duration=int(step), loop=0, quality=q, method=3)
        if os.path.getsize(path) < 380000: break
    boxes = [f.getbbox() for f in frames]
    print(name, len(frames), 'box', min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes), 'quality', q, os.path.getsize(path) // 1024, 'KB')
    strip = Image.new('RGB', (9 * 200, 200), (120, 190, 230))
    for c in range(9):
        f = frames[min(c * 3, len(frames) - 1)].resize((200, 200)); strip.paste(f, (c * 200, 0), f)
    strip.save(f'/tmp/crab-{name}.png')
