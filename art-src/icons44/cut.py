"""Cuts a sheet of props photographed on one flat grey into square icons with a clear background.

usage: python3 cut.py <sheet.jpg> <cols>x<rows> <out folder> <size> <name name name ...>   ('-' skips a cell, 'name*' has a glow to take off)
"""
import sys

import cv2
import numpy as np
from PIL import Image

from key import key

src, grid, out, size = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]); names = sys.argv[5:]; cols, rows = map(int, grid.split('x'))
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); H, W = im.shape[:2]
def unglow(im, back):
    # a glow photographed on grey: what is brighter and bluer than the grey, thin, is light and not the object
    halo = (im[..., 2] - im[..., 0] < 42) & (im.min(-1) > 172) & ~back; n2, l2 = cv2.connectedComponents((halo | back).astype(np.uint8), connectivity=4); halo &= np.isin(l2, np.unique(l2[back]))
    for k, name in enumerate(names):
        if name.endswith('*'):
            c0 = np.s_[k // cols * H // rows:(k // cols + 1) * H // rows, k % cols * W // cols:(k % cols + 1) * W // cols]; b = back[c0] | halo[c0]
            back[c0] = cv2.morphologyEx((~b).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))) == 0
    return back


rgba = key(im, unglow)
for k, name in enumerate(names):
    if name == '-': continue
    i, j = k % cols, k // cols; cell = rgba[j * H // rows:(j + 1) * H // rows, i * W // cols:(i + 1) * W // cols]; ys, xs = np.where(cell[..., 3] > 40); cell = Image.fromarray(cell[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    k2 = size * .96 / max(cell.size); cell = cell.resize((round(cell.width * k2), round(cell.height * k2)), Image.LANCZOS); o = Image.new('RGBA', (size, size)); o.alpha_composite(cell, ((size - cell.width) // 2, (size - cell.height) // 2)); o.save(f'{out}/{name.strip('*')}.webp', quality=90, method=6)
