"""Town v45: takes the photographed buildings off their flat grey and measures the plaza each stands on.
   python3 cut.py <folder with the originals> [name…]   ->  public/img/v45/<name>.webp and the numbers for src/photos.json"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, os.path.join(HERE, '..', 'icons44'))
from key import key  # noqa: E402
from colour import dye  # noqa: E402

# the Keep's shards fly round it: clear sides, and a little above
WIDE = {'keep1': 1.36, 'keep2': 1.5, 'keep3': 1.9}
# room above things that rise
LIFT = {'vault': 36, 'relics': 36, 'keep1': 30, 'keep2': 34, 'keep3': 34, 'market': 14}
OUT = os.path.join(ROOT, 'public', 'img', 'v45'); META = os.path.join(ROOT, 'src', 'photos.json')


def disc(a):
    """the plaza: the widest rows of the picture's lower part"""
    m = a > 128; H = a.shape[0]; w = np.zeros(H, int); l = np.zeros(H, int)
    for y in range(H):
        x = np.flatnonzero(m[y])
        if len(x): l[y] = x[0]; w[y] = x[-1] - x[0] + 1
    top = w[H // 3:].max(); rows = np.flatnonzero(w >= top * .992); rows = rows[rows >= H // 3]
    y = int(np.median(rows)); return l[y] + w[y] / 2, y, w[y]


# the background seen through rings and railings, which the key takes for part of the thing: how far down the picture it may lie
GAPS = {'keep1': .30, 'keep2': .22, 'keep3': .16, 'beacon': .34}


def gaps(im, a, low):
    bg = np.median(im[:12].reshape(-1, 3), 0); g = im.mean(2); m = cv2.blur(g, (5, 5)); sd = np.sqrt(np.maximum(0, cv2.blur(g * g, (5, 5)) - m * m))
    flat = ((np.abs(im - bg).max(2) < 26) & (np.ptp(im, axis=2) < 14) & (sd < 5) & (a > 20)).astype(np.uint8); ys = np.where(a > 20)[0]; flat[int(ys.min() + (ys.max() - ys.min()) * low):] = 0
    k, lab, st, _ = cv2.connectedComponentsWithStats(flat); hole = np.isin(lab, [i for i in range(1, k) if st[i, 4] > 60]).astype(np.uint8)
    hole = cv2.GaussianBlur(cv2.dilate(hole, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), .8); return (a * (1 - hole)).astype(np.uint8)


def main():
    src, names = sys.argv[1], sys.argv[2:]
    os.makedirs(OUT, exist_ok=True); meta = json.load(open(META)) if os.path.exists(META) else {}
    for n in names:
        im = np.asarray(Image.open(os.path.join(src, n + '.png')).convert('RGB')).astype(np.float32)
        o = key(im)
        if n in GAPS: o[..., 3] = gaps(im, o[..., 3], GAPS[n])
        o = dye(o, n)  # v46: its own roof, stone and cloth
        a = o[..., 3]; ys, xs = np.where(a > 20); p = 10
        y0, y1, x0, x1 = max(0, ys.min() - p), min(a.shape[0], ys.max() + p), max(0, xs.min() - p), min(a.shape[1], xs.max() + p)
        o = np.pad(o[y0:y1, x0:x1], ((LIFT.get(n, 0), 0), (0, 0), (0, 0))); H, W = o.shape[:2]; cx, cy, dw = disc(o[..., 3])
        # the plaza's middle stays in the middle of the picture
        half = int(np.ceil(max(cx, W - cx) * WIDE.get(n, 1))); pad = np.zeros((H, half * 2, 4), np.uint8); at = int(round(half - cx)); pad[:, at:at + W] = o[:, :min(W, half * 2 - at)]
        W2 = half * 2; m = meta.setdefault(n, {}); m.update(k=round(float(W2 / dw), 4), ar=round(H / W2, 4), foot=round(float(cy / H), 4), lift=LIFT.get(n, 0) / H)
        # nothing hidden in the clear part: the shader reads neighbours
        rgb = pad[..., :3]; clear = pad[..., 3] < 8; rgb[clear] = 0
        Image.fromarray(pad).save(os.path.join(OUT, n + '.webp'), quality=88, method=6, alpha_quality=92)
        small = Image.fromarray(pad); small = small.resize((640, round(640 * H / W2)), Image.LANCZOS); small.save(os.path.join(OUT, n + '-s.webp'), quality=84, method=6, alpha_quality=90)
        print(n, W2, H, m, os.path.getsize(os.path.join(OUT, n + '.webp')) // 1024, 'KB')
    json.dump(meta, open(META, 'w'), indent=1)


main()
