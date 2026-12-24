"""base.py : makes the four pizza bases and the two scenes from the Ludo pictures, and centres the pizza so that slices are exact.
   Run from this folder. ART is where the full-size pictures are kept."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ART, OUT = '/mnt/project-files/pizza-pier/art/', '../../assets/clay/pizza/'
p = Image.open(ART + 'base2.webp').convert('RGBA')
box = p.getchannel('A').point(lambda a: 255 if a > 128 else 0).getbbox()
p = p.crop(box).resize((720, 720), Image.LANCZOS)  # the crust now touches all four sides
a = np.asarray(p).astype(np.float32)
y, x = np.mgrid[0:720, 0:720]
r = np.hypot(x - 359.5, y - 359.5) / 360
# fill the little gaps at the rim with crust, so that the edge is one clean circle
solid = np.asarray(p.filter(ImageFilter.GaussianBlur(1)).getchannel('A')) > 200
rim = a.copy()
ang = np.arctan2(y - 359.5, x - 359.5)
inner_x = np.clip(359.5 + np.cos(ang) * 360 * np.minimum(r, .93 - np.maximum(r - .93, 0)), 0, 719).astype(int)
inner_y = np.clip(359.5 + np.sin(ang) * 360 * np.minimum(r, .93 - np.maximum(r - .93, 0)), 0, 719).astype(int)
hole = ~solid & (r > .8)
rim[hole] = a[inner_y[hole], inner_x[hole]]
rim[..., 3] = 255
rim[r > 1.0, 3] = 0
# cheese is the yellow part inside the sauce
R, G, B = rim[..., 0], rim[..., 1], rim[..., 2]
cheese = ((r < .86) & (G > 175) & (R > 200)).astype(np.uint8) * 255
mask = Image.fromarray(cheese).filter(ImageFilter.MedianFilter(5))
ImageDraw.floodfill(mask, (360, 360), 128)  # only the part that hangs together with the middle
mask = mask.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(5))
cheese = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)[..., None] / 255
light = (rim[..., :3].mean(-1) / rim[..., :3][cheese[..., 0] > .9].mean())[..., None]
for name, colour in {'cheese': None, 'red': (226, 84, 62), 'green': (150, 196, 92), 'blue': (112, 186, 226)}.items():
    out = rim.copy()
    if colour: out[..., :3] = rim[..., :3] * (1 - cheese) + np.clip(np.array(colour) * light ** 1.6, 0, 255) * cheese
    Image.fromarray(out.clip(0, 255).astype(np.uint8)).resize((560, 560), Image.LANCZOS).save(f'{OUT}base-{name}.webp', quality=88, method=6)
for src, name in (('in2', 'bg-stand'), ('pier1', 'bg-pier')):
    Image.open(ART + src + '.webp').convert('RGB').resize((1800, 1035), Image.LANCZOS).save(f'{OUT}{name}.webp', quality=82, method=6)
