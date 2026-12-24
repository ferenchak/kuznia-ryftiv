# v51: the thirty worlds as shards of rock for the star map. python3 -I cut.py <originals> <public/img/v51>
# A sheet holds two shards on black. The black that touches the frame is taken away; dark cracks inside the rock stay solid.
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
src, out = sys.argv[1], sys.argv[2]
IDS = ['reach', 'lantern', 'ember', 'salt', 'verge', 'first']
SHEETS = [f'rf51-a{i}' for i in range(8)] + [f'rf51-b{i}' for i in range(7)]
N = 640
d = 0
for s in SHEETS:
    im = np.asarray(Image.open(f'{src}/{s}.png').convert('RGB')); v = im.max(2)
    soft = nd.gaussian_filter(v.astype(np.float32), 1.0); W = v.shape[1]
    # the seam: the column near the middle with the least light
    col = nd.uniform_filter1d((soft > 14).sum(0).astype(np.float32), 9); mid = int(np.argmin(col[W // 2 - 130:W // 2 + 130])) + W // 2 - 130
    for a, b in ((0, mid), (mid, W)):
        d += 1; c, m = im[:, a:b], soft[:, a:b] > 13
        m = nd.binary_closing(np.pad(m, 12), iterations=7)[12:-12, 12:-12]; m = nd.binary_fill_holes(m)
        lab, n = nd.label(m); size = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i, q in enumerate(size) if q > 60])
        m = nd.binary_erosion(m, iterations=1); al = np.clip(nd.gaussian_filter(m.astype(np.float32), 1.1) * 1.25 - .12, 0, 1)
        ys, xs = np.where(al > .1); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        rgba = np.dstack([c, (al * 255).astype(np.uint8)])[y0:y1, x0:x1]; h, w = rgba.shape[:2]; k = max(h, w) + 8
        sq = Image.new('RGBA', (k, k)); sq.paste(Image.fromarray(rgba), ((k - w) // 2, (k - h) // 2))
        name = f'{IDS[(d - 1) // 5]}-{(d - 1) % 5 + 1}'; sq.resize((N, N), Image.LANCZOS).save(f'{out}/{name}.webp', quality=86, method=6)
        sq.resize((256, 256), Image.LANCZOS).save(f'{out}/{name}-s.webp', quality=84, method=6)
        print(d, name, w, h, f'cover {al.mean():.2f}')
