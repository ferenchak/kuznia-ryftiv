"""v52 Pyre art. In: hall-tall, hall-wide, flame, ash, plate (.png, originals in the project folder). Out: public/img/v52.
usage: python3 cut.py <folder with originals>"""
import sys, os
import cv2
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'icons44'))
from key import key
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'img', 'v52'); os.makedirs(out, exist_ok=True)
rd = lambda n: np.asarray(Image.open(f'{src}/{n}.png').convert('RGB')).astype(np.float32)
sv = lambda a, n, q=88: Image.fromarray(a).save(f'{out}/{n}.webp', quality=q, method=6)
for n in ('tall', 'wide'):
    # hall-*-x2.png is the original doubled with Real-ESRGAN (art-src/story38); 75% of the plain picture keeps the stone's grain
    i = Image.open(f'{src}/hall-{n}.png').convert('RGB'); x = Image.open(f'{src}/hall-{n}-x2.png').convert('RGB')
    size = (1580, 2246) if n == 'tall' else (2500, 1407)
    Image.blend(x, i.resize(x.size, Image.LANCZOS), .75).resize(size, Image.LANCZOS).save(f'{out}/pyre-{n}.webp', quality=80, method=6)
# the flame: light on grey, so its alpha is how much brighter than the grey it is; the cup is left out, the hall has its own bowls
f = rd('flame'); bg = np.median(np.concatenate([f[:40].reshape(-1, 3), f[-40:].reshape(-1, 3)]), 0)
d = np.abs(f - bg).max(-1); a = np.clip((d - 10) / 90, 0, 1); a = cv2.GaussianBlur(a, (0, 0), .7)
col = np.clip((f - bg * (1 - a[..., None])) / np.maximum(a[..., None], .06), 0, 255)
H = f.shape[0]; cut = int(H * .795); fade = np.clip((cut - np.arange(H)) / (H * .02), 0, 1)[:, None]; a = a * fade
ys, xs = np.where(a > .05); x0, x1, y0 = xs.min(), xs.max(), ys.min(); im = np.dstack([col, a * 255]).astype(np.uint8)[y0:cut, x0:x1 + 1]
Image.fromarray(im).resize((round(im.shape[1] * 560 / im.shape[0]), 560), Image.LANCZOS).save(f'{out}/flame.webp', quality=90, method=6)
k = key(rd('ash')); ys, xs = np.where(k[..., 3] > 12); k = k[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
Image.fromarray(k).resize((560, round(k.shape[0] * 560 / k.shape[1])), Image.LANCZOS).save(f'{out}/ash.webp', quality=90, method=6)
Image.open(f'{src}/plate.png').convert('RGB').save(f'{out}/plate.webp', quality=90, method=6)
Image.open(f'{out}/plate.webp').resize((132, 165), Image.LANCZOS).save(f'{out}/plate-s.webp', quality=88)
