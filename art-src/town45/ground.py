"""Town v45: the photographed island. python3 ground.py <picture made larger with full.onnx> wide|tall  ->  town-<name>.webp and its glow map
   (R = cyan lamps and circuits, G = violet runes and the Rift, B = a soft halo round both; read by src/town2dglow.ts)"""
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'img', 'v45')
src, name = sys.argv[1:3]; W = {'wide': 3200, 'tall': 1800}[name]
im = Image.open(src).convert('RGB'); im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
im.save(os.path.join(OUT, f'town-{name}.webp'), quality=78, method=6)
a = np.asarray(im.resize((W // 4, im.height // 4), Image.BOX)).astype(np.float32) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]
sm = lambda lo, hi, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - lo) / (hi - lo), 0, 1))  # noqa: E731
cy = sm(.36, .75, (g + b) / 2) * sm(.12, .34, np.minimum(g, b) - r); vi = sm(.36, .75, b) * sm(.10, .30, b - g) * sm(-.25, .02, r - g)
sky = np.ones_like(r); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; u, v = x / a.shape[1], y / a.shape[0]
sky[(u < .19) & (v < (.30 if name == 'wide' else .16))] = .35  # the moon is lit by the sun, not by the runes
# v46: only where the first, darker picture had its lamps and runes; the coloured moss and crystals are not lights
old = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'lights-{name}.webp')).convert('RGB').resize((a.shape[1], a.shape[0]))).astype(np.float32) / 255
near = lambda c: np.clip(cv2.dilate(c, np.ones((9, 9))) * 2, 0, 1)  # noqa: E731
cy *= sky * near(old[..., 0]); vi *= sky * near(old[..., 1]);
halo = np.clip(cv2.GaussianBlur(np.maximum(cy, vi), (0, 0), W / 200) * 2.2, 0, 1)
m = np.dstack([cv2.GaussianBlur(cy, (0, 0), 1), cv2.GaussianBlur(vi, (0, 0), 1), halo]); Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(OUT, f'town-{name}-glow.webp'), quality=80, method=6)
for f in ('', '-glow'): p = os.path.join(OUT, f'town-{name}{f}.webp'); print(p[-24:], Image.open(p).size, os.path.getsize(p) // 1024, 'KB')
# the soft picture behind the map, seen past its edges
back = {'wide': (96, 64), 'tall': (64, 114)}[name]; p = os.path.join(OUT, f'back-{name}.webp')
im.resize(back, Image.BOX).filter(ImageFilter.GaussianBlur(3)).point(lambda v: int(v * .72)).save(p, quality=80, method=6)
