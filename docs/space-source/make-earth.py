# make-earth.py land.json ice.json out.webp : the Earth as a clay map (equirectangular), from Natural Earth outlines.
# land.json and ice.json (Greenland and Antarctica) are GeoJSON made from the npm package world-atlas, countries-50m.
# games/space-crab.js wraps this picture around a ball, so the shapes stay true.
import sys, json
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur
W, H, K = 1536, 768, 2

def mask(path):
    im = Image.new('L', (W * K, H * K)); d = ImageDraw.Draw(im)
    data = json.load(open(path))
    for f in (data['features'] if isinstance(data, dict) else data):
        g = f['geometry']
        for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
            for i, ring in enumerate(poly):
                xs = np.unwrap([p[0] for p in ring], period=360); pts = list(zip(xs, [p[1] for p in ring]))
                if abs(xs[-1] - xs[0]) > 300: pts += [(xs[-1], -90), (xs[0], -90)]      # Antarctica goes all the way round
                for turn in (-360, 0, 360):
                    d.polygon([((x + turn + 180) / 360 * W * K, (90 - y) / 180 * H * K) for x, y in pts], fill=0 if i else 255)
    return np.asarray(im.resize((W, H), Image.LANCZOS), float) / 255

soft = lambda m, s: blur(m, s, mode=['nearest', 'wrap'])
edge = lambda m: np.clip((soft(m, 2.2) - .42) / .16, 0, 1)      # rounded, thumb-pressed coastlines
land, ice = edge(mask(sys.argv[1])), edge(mask(sys.argv[2]))
ice = np.maximum(ice, np.clip((-58 - np.linspace(90, -90, H)[:, None]) / 3, 0, 1))      # Antarctica
rng = np.random.default_rng(7)
noise = lambda s: (lambda n: n / n.std())(soft(rng.standard_normal((H, W)), s))
lat = np.linspace(90, -90, H)[:, None]; lon = np.linspace(-180, 180, W)[None, :]
spot = lambda y, x, ry, rx: np.exp(-((lat - y) / ry) ** 2 - ((lon - x) / rx) ** 2)
dry = np.clip(1.5 * (spot(23, 8, 9, 27) + spot(24, 46, 9, 13) + spot(-25, 132, 9, 15) + spot(41, 95, 7, 22) + spot(-23, 20, 6, 7) + spot(35, -111, 6, 7)) + .07 * noise(9), 0, 1)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
mix = lambda a, b, m: a * (1 - m[..., None]) + b * m[..., None]
sea = mix(np.ones((H, W, 3)) * rgb('4fa9e0'), rgb('3f93d2'), np.clip(.5 + .3 * noise(26), 0, 1))
ground = mix(mix(np.ones((H, W, 3)) * rgb('6fbf62'), rgb('58a957'), np.clip(.5 + .35 * noise(14), 0, 1)), rgb('edc987'), dry)
ground = mix(ground, rgb('fbfaf4'), ice)
out = mix(sea, ground, land)
height = 5 * soft(land, 2.4) + .16 * noise(3) + .3 * noise(12) + soft(land * ice, 3) * 1.5
gy, gx = np.gradient(height)
out = np.clip(out * (1 + np.clip((gx + gy) * .3, -.24, .24))[..., None], 0, 255)   # light from the top left
Image.fromarray(out.astype('uint8')).save(sys.argv[3], quality=86, method=6)
