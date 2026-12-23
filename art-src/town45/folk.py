"""Town v45: the people on the roads. python3 folk.py <folder with folk0.png … folk4.png>  ->  public/img/v45/folk.webp
   Each original shows one person eight times (4 x 2), turning left an eighth each time from facing right, caught in mid step.
   The step itself is made here: the legs close and open, the feet take turns to rise, the body rises as the legs pass."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'icons44'))
from key import key  # noqa: E402

SRC, OUT = sys.argv[1], os.path.join(HERE, '..', '..', 'public', 'img', 'v45', 'folk.webp')
S, FR, N, TALL = 128, 8, 5, [104, 92, 106, 100, 102]  # px of the cell each person stands high (with the pole, spear or load)
BIG = 4  # worked at four times the size


def people(n):
    o = key(np.asarray(Image.open(os.path.join(SRC, f'folk{n}.png')).convert('RGB')).astype(np.float32)); H, W = o.shape[:2]
    # each person is the biggest solid shape in its cell; loose bits of other cells stay out
    k, lab, st, cen = cv2.connectedComponentsWithStats((o[..., 3] > 60).astype(np.uint8)); big = sorted(range(1, k), key=lambda i: -st[i, 4])[:8]
    big.sort(key=lambda i: (cen[i][1] > H / 2, cen[i][0])); out = []
    for i in big:
        x, y, w, h, _ = st[i]; p = 6; y0, x0 = max(0, y - p), max(0, x - p); c = o[y0:y + h + p, x0:x + w + p].copy(); m = lab[y0:y + h + p, x0:x + w + p]
        c[(m != i) & (m != 0)] = 0; out.append((c, h))
    return out


def shaded(im, open_):
    """a soft contact shadow under the feet"""
    y, x = np.mgrid[0:S, 0:S].astype(np.float32); d = ((x - S / 2) / (S * (.13 + .04 * open_))) ** 2 + ((y - S * .838) / (S * .045)) ** 2
    sh = np.exp(-d * 1.2) * .62; a = im[..., 3:] / 255
    rim = np.clip(cv2.GaussianBlur(im[..., 3].astype(np.float32) / 255, (0, 0), 1.9) * 1.9, 0, .85)  # a thin dark edge: it parts them from the busy ground
    out = a + (1 - a) * np.maximum(sh, rim)[..., None]
    return np.dstack([im[..., :3] * a / np.maximum(out, 1e-4), out * 255])


def frames(c, scale, hd):
    q = S * BIG; h, w = c.shape[:2]; f = c.astype(np.float32); f[..., :3] *= f[..., 3:] / 255
    a = f[..., 3]; ys = np.flatnonzero(a.max(1) > 60); top, foot = ys[0], ys[-1]; tall = foot - top
    mid = a[top + int(tall * .35):top + int(tall * .65)].sum(0); cx = float((mid * np.arange(w)).sum() / mid.sum())  # the body's own middle, not the pole's
    side = abs(np.cos(hd * np.pi / 4)); front = abs(np.sin(hd * np.pi / 4)); gx, gy = np.meshgrid(np.arange(q, dtype=np.float32), np.arange(q, dtype=np.float32)); res = []
    for n in range(FR):
        t = n / FR * 2 * np.pi; open_ = abs(np.cos(t)); bob = (1 - open_) * .018 * tall
        x = (gx - q / 2) / scale; y = (gy - q * .86) / scale  # from the feet, in the original's pixels
        leg = np.clip((y / tall + .40) / .40, 0, 1); leg = leg * leg * (3 - 2 * leg)  # 0 at the hip, 1 at the ground
        close = 1 - side * (1 - open_) * .55 * leg
        sx = x / close; lift = front * np.sin(t) * .045 * tall * leg * np.tanh(x / (tall * .05)); rise = side * abs(np.sin(t)) * .02 * tall * leg
        sway = np.sin(t) * .008 * tall * (1 - leg)
        sy = y + bob * (1 - leg) + lift * .5 + abs(lift) * .5 * np.sign(1) + rise
        im = cv2.remap(f, (sx + sway + cx).astype(np.float32), (sy + foot).astype(np.float32), cv2.INTER_CUBIC, borderValue=0)
        im = cv2.resize(im, (S, S), interpolation=cv2.INTER_AREA).clip(0, 255); al = im[..., 3:].copy(); c = np.where(al > 0, im[..., :3] / np.maximum(al, 1), 0).clip(0, 1); g = c.mean(2, keepdims=True); c = (g + (c - g) * 1.6).clip(0, 1); c = (c * 1.5 - .06 * (1 - c)); im[..., :3] = c.clip(0, 1) * 255  # stronger colours: they read at 30 px
        im = shaded(im.clip(0, 255), abs(np.cos(t))); res.append(im.clip(0, 255).astype(np.uint8))
    return res


sheet = np.zeros((S * 8 * N, S * FR, 4), np.uint8)
for n in range(N):
    ps = people(n); scale = TALL[n] * BIG / float(np.median([h for _, h in ps]))
    for hd, (c, _) in enumerate(ps):
        for i, im in enumerate(frames(c, scale, hd)): sheet[(n * 8 + hd) * S:(n * 8 + hd + 1) * S, i * S:(i + 1) * S] = im
Image.fromarray(sheet).save(OUT, quality=76, method=6, alpha_quality=80); print(sheet.shape, os.path.getsize(OUT) // 1024, 'KB')
