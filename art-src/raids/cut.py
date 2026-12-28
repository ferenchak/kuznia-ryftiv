"""Raid event pictures: cuts scenes out of a 2x2 sheet and writes the game's files.
  python3 art-src/raids/cut.py SOURCE NAME                 one picture
  python3 art-src/raids/cut.py SHEET N1 N2 N3 N4           a 2x2 sheet, left to right, top to bottom
"""
import sys
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'public/img/raids'
SIZE, LIMIT = (1040, 585), 90_000

def save(im, name):
    w, h = im.size
    # The seam between the scenes of a sheet can wander a few pixels: a small margin keeps it out.
    m = round(w * .012)
    im = im.crop((m, m * h // w, w - m, h - m * h // w)).resize(SIZE, Image.LANCZOS)
    for q in range(84, 40, -4):
        f = OUT / f'{name}.webp'
        im.save(f, quality=q, method=6)
        if f.stat().st_size <= LIMIT: break
    print(name, f'q{q}', f.stat().st_size)

src, names = Image.open(sys.argv[1]).convert('RGB'), sys.argv[2:]
if len(names) == 1: save(src, names[0])
else:
    w, h = src.size[0] // 2, src.size[1] // 2
    for i, n in enumerate(names):
        if n != '-': save(src.crop((i % 2 * w, i // 2 * h, i % 2 * w + w, i // 2 * h + h)), n)
