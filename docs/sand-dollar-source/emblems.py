"""emblems.py out_dir : cut the grey clay animals out of emblems.webp (blue background) for coins.js"""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open('emblems.webp').convert('RGB')).astype(np.float32)
boxes = {'beaver': (65, 165, 290, 350), 'ship': (308, 148, 552, 352), 'caribou': (612, 132, 780, 355), 'loon': (72, 398, 296, 552), 'bear': (308, 392, 574, 556), 'sanddollar': (610, 382, 784, 556)}
for name, (x0, y0, x1, y1) in boxes.items():
    a = im[y0:y1, x0:x1]
    blue = a[..., 2] - a[..., 0]                     # grey clay: 0 to 20, blue ground: 100 and up
    alpha = np.clip((75 - blue) / 45, 0, 1)
    grey = a[..., 0] / np.maximum(alpha, .4)
    grey = np.clip(grey, 0, 235)
    out = np.dstack([grey, grey, grey, alpha * 255]).astype(np.uint8)
    p = Image.fromarray(out, 'RGBA'); p = p.crop(p.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox())
    p.save(f'{sys.argv[1]}/{name}.png'); print(name, p.size)
