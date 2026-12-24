"""Town v45: the small photographed things. python3 props.py <folder with the originals>"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'icons44'))
from key import key  # noqa: E402
from colour import dye  # noqa: E402

SRC, OUT = sys.argv[1], os.path.join(HERE, '..', '..', 'public', 'img', 'v45')
rd = lambda n: key(np.asarray(Image.open(os.path.join(SRC, n + '.png')).convert('RGB')).astype(np.float32))  # noqa: E731


def crop(o, p=4):
    ys, xs = np.where(o[..., 3] > 20); y0, y1, x0, x1 = max(0, ys.min() - p), ys.max() + p, max(0, xs.min() - p), xs.max() + p
    return o[y0:y1, x0:x1], x0, y0


def save(im, n, w, q=88):
    im = im if isinstance(im, Image.Image) else Image.fromarray(im)
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    p = os.path.join(OUT, n + '.webp'); im.save(p, quality=q, method=6, alpha_quality=90); print(n, im.size, os.path.getsize(p) // 1024, 'KB')


# floating land: where the middle between its two plazas lies, and how far apart they are
for n, W, pads in (('land-south', 1536, ((458, 377), (998, 377))), ('land-far', 1024, ((519, 434), (507, 817)))):
    o, x0, y0 = crop(dye(rd(n), n)); h, w = o.shape[:2]; (ax, ay), (bx, by) = pads
    print(n, 'mid', [round(((ax + bx) / 2 - x0) / w, 4), round(((ay + by) / 2 - y0) / h, 4)], 'ar', round(h / w, 4), 'dist', round(float(np.hypot(ax - bx, ay - by)) / w, 4)); save(o, n, 1200)
o, x0, y0 = crop(rd('scaffold')); print('scaffold ar', o.shape[0] / o.shape[1], 'foot', (752 - y0) / o.shape[0]); save(o, 'scaffold', 900)
o, _, _ = crop(dye(rd('pad'), 'pad')); print('pad ar', o.shape[0] / o.shape[1]); save(o, 'pad', 420)


def strip(n, cells, size, fill):
    """each thing in the middle of its own square"""
    o = rd(n); out = Image.new('RGBA', (size * len(cells), size)); H, W = o.shape[:2]; one = None
    for i, (x, y, w, h) in enumerate(cells):
        c, _, _ = crop(o[int(y * H):int((y + h) * H), int(x * W):int((x + w) * W)], 1); im = Image.fromarray(c)
        k = size * fill / max(im.size) if one is None or n == 'parts' else one
        if n == 'barges' and one is None: one = k
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS); out.paste(im, (i * size + (size - im.width) // 2, (size - im.height) // 2))
    return out


save(strip('parts', [(c / 3, r * .305, 1 / 3, .305) for r in range(2) for c in range(3)], 160, .96), 'shards', 9999, 86)
# the boat, turned an eighth more each time, from facing right by way of facing away
X = [(0, .305), (.305, .245), (.55, .195), (.76, .24)]
b = np.asarray(strip('barges', [(x, r * .5, w, .5) for r in range(2) for x, w in X], 200, .94)).astype(np.float32); a = b[..., 3:] / 255
c = b[..., :3] / 255; g = c.mean(2, keepdims=True); c = (g + (c - g) * 1.5).clip(0, 1) * 1.45 - .07  # stronger than the photo, with a dark edge: it reads on the busy ground
rim = np.clip(cv2.GaussianBlur(b[..., 3] / 255, (0, 0), 2) * 1.8, 0, .85)[..., None]; out = a + (1 - a) * rim
save(np.dstack([c.clip(0, 1) * 255 * a / np.maximum(out, 1e-4), out * 255]).astype(np.uint8), 'barge', 9999, 86)

# small stills for the lists: the picture without its clear edges, on a 320 px square
for n in 'furnace vault gate hall market tower sluice relics armory shrine workshop beacon tap keep1 keep2 keep3'.split():
    f = os.path.join(OUT, n + '.webp')
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()); im.thumbnail((312, 312), Image.LANCZOS)
    o = Image.new('RGBA', (320, 320)); o.paste(im, ((320 - im.width) // 2, 316 - im.height)); o.save(os.path.join(OUT, f'thumb-{n}.webp'), quality=84, method=6)
