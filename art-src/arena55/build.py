"""Arena pictures (v55): halls, icons and the three arena frames of the hero plate.

usage: python3 build.py <folder with rf55-*.png> <empty work folder>
The icons are cut from their sheets by ../icons44/cut.py first; the frames are the plate of v52 in another metal, with the crest and
corner leaves of the shop sheet on it, so every frame fits the place of the hero exactly.
"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

src, work = Path(sys.argv[1]), Path(sys.argv[2]); here = Path(__file__).resolve().parent; root = here.parents[1]; out = root / 'public/img/v55'; out.mkdir(parents=True, exist_ok=True)
cut = lambda sheet, to, size, *names: subprocess.run([sys.executable, 'cut.py', str(src / sheet), '3x2', str(to), str(size), *names], cwd=here.parent / 'icons44', check=True)
cut('rf55-icons.png', out, 256, 'laurel', 'medal-lit', 'medal-spent', 'medal-won', 'dock-arena', 'seal')
cut('rf55-shop.png', work, 900, 'crest-1', 'crest-2', 'crest-3', 'sword', 'crown', 'corner')
for n in ('sword', 'crown'): Image.open(work / f'{n}.webp').resize((320, 320), Image.LANCZOS).save(out / f'{n}.webp', quality=88, method=6)
Image.open(src / 'rf55-hall-wide.png').convert('RGB').resize((1920, 1280), Image.LANCZOS).save(out / 'arena-wide.webp', quality=82, method=6)
Image.open(src / 'rf55-hall-tall.png').convert('RGB').save(out / 'arena-tall.webp', quality=84, method=6)

plate = np.asarray(Image.open(root / 'public/img/v52/plate.webp').convert('RGB')).astype(np.float32) / 255
hsv = cv2.cvtColor(plate, cv2.COLOR_RGB2HSV); lum = plate @ np.array([.3, .59, .11], np.float32)
window = np.zeros(lum.shape, np.float32); cv2.rectangle(window, (92, 94), (1030, 1122), 1, -1); cv2.rectangle(window, (92, 1184), (1030, 1300), 1, -1); window = cv2.GaussianBlur(window, (0, 0), 6)
violet = cv2.GaussianBlur((((hsv[..., 0] > 245) & (hsv[..., 0] < 320) & (hsv[..., 1] > .35)).astype(np.float32)), (0, 0), 2)[..., None]
warm = cv2.GaussianBlur((((hsv[..., 0] < 60) & (hsv[..., 1] > .28)).astype(np.float32)), (0, 0), 2)[..., None]
hexes = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
# iron, trim, stones, the field under the number
LOOK = {1: ('#8a5a3c', '#d08a55', '#9fc36a', '#17130f'), 2: ('#8b9bb0', '#cfdcec', '#3fe6ff', '#0b1420'), 3: ('#b98d3e', '#ffd98a', '#fff0b8', '#17130a')}
for n, (iron, trim, stone, field) in LOOK.items():
    l = lum[..., None]; body = np.clip(l * 2.1 * hexes(iron) + np.clip(l - .55, 0, 1) * .5, 0, 1); tr = np.clip(l * 1.7 * hexes(trim) + np.clip(l - .6, 0, 1) * .6, 0, 1); st = np.clip(l * 2.6 * hexes(stone) + np.clip(l - .4, 0, 1) * .5, 0, 1)
    a = body * (1 - warm) + tr * warm; a = a * (1 - violet) + st * violet; f = np.clip(hexes(field) * (.7 + 2.2 * l), 0, 1); w = window[..., None]; a = a * (1 - w) + f * w
    base = Image.fromarray((a * 255).astype(np.uint8)); base.save(out / f'plate-{n}.webp', quality=86, method=6)
    orn = Image.new('RGBA', base.size); c = Image.open(work / f'crest-{n}.webp').convert('RGBA'); c = c.crop(c.getbbox()); w0 = {1: 290, 2: 290, 3: 300}[n]; c = c.resize((w0, round(c.height * w0 / c.width)), Image.LANCZOS)
    if n == 3:
        k = Image.open(work / 'corner.webp').convert('RGBA'); k = k.crop(k.getbbox()).resize((230, 230), Image.LANCZOS); W, H = base.size; up = k.transpose(Image.FLIP_TOP_BOTTOM)
        for im, x, y in ((k, 8, H - 238), (k.transpose(Image.FLIP_LEFT_RIGHT), W - 238, H - 238), (up, 8, 8), (up.transpose(Image.FLIP_LEFT_RIGHT), W - 238, 8)): orn.alpha_composite(im, (x, y))
    orn.alpha_composite(c, ((base.width - w0) // 2, 4)); orn.save(out / f'orn-{n}.webp', quality=88, method=6)
    s = base.convert('RGBA'); s.alpha_composite(orn); s.resize((256, 320), Image.LANCZOS).convert('RGB').save(out / f'frame-{n}.webp', quality=84, method=6)
