# cells.py sheet.webp cols rows name,name,... : cut a Ludo sheet into assets/snow-day/<name>.webp ("-" skips one)
import os, sys
import cv2, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/snow-day/')
f, cols, rows, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
im = Image.open(f).convert('RGBA'); a = np.array(im)
n, lab, st, mid = cv2.connectedComponentsWithStats((a[..., 3] > 60).astype(np.uint8), connectivity=8)
big = [i for i in range(1, n) if st[i, 4] > 60]
x0 = min(st[i, 0] for i in big); x1 = max(st[i, 0] + st[i, 2] for i in big); y0 = min(st[i, 1] for i in big); y1 = max(st[i, 1] + st[i, 3] for i in big)
cell = {}
for i in big:
    c = min(cols - 1, int((st[i, 0] + st[i, 2] / 2 - x0) / (x1 - x0) * cols)); r = min(rows - 1, int((st[i, 1] + st[i, 3] / 2 - y0) / (y1 - y0) * rows))
    cell.setdefault(r * cols + c, []).append(i)
for k, name in enumerate(names):
    if name == '-': continue
    keep = cv2.dilate(np.isin(lab, cell[k]).astype(np.uint8), np.ones((5, 5), np.uint8)); b = a.copy(); b[..., 3] = b[..., 3] * keep
    p = Image.fromarray(b); p = p.crop(p.getbbox()); s = max(p.size); q = Image.new('RGBA', (s + 8, s + 8)); q.paste(p, ((s + 8 - p.width) // 2, (s + 8 - p.height) // 2))
    q.save(OUT + name + '.webp', quality=88, method=5); print(name, p.size)
