"""Four square views of a chest -> the two files the game lays on the model.

usage: python3 atlas.py <folder with front|side|back|top.png|jpg and depth-*.png> <art number> <public/tex/chest>
Writes paint-<art>.webp (the views, 2 x 2: front, side / back, top) and depth-<art>.webp (the same order, lossless).
"""
import os
import sys

from PIL import Image

src, art, dst = sys.argv[1:4]
SIZE, VIEWS = 1536, ('front', 'side', 'back', 'top')


def sheet(size, prefix, mode):
    out = Image.new(mode, (size * 2, size * 2))
    for i, v in enumerate(VIEWS):
        path = next(p for p in (os.path.join(src, f'{prefix}{v}{e}') for e in ('.png', '.jpg')) if os.path.exists(p))
        out.paste(Image.open(path).convert(mode).resize((size, size), Image.LANCZOS if not prefix else Image.NEAREST), (i % 2 * size, i // 2 * size))
    return out


full = sheet(SIZE, '', 'RGB')
full.save(os.path.join(dst, f'paint-{art}.webp'), quality=88, method=6)
full.resize((2048, 2048), Image.LANCZOS).save(os.path.join(dst, f'paint-{art}-s.webp'), quality=88, method=6)   # for phones
sheet(512, 'depth-', 'L').save(os.path.join(dst, f'depth-{art}.webp'), lossless=True, method=6)
