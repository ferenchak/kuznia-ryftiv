"""Cuts the black openings out of the Rift Gate hall, so the tunnels show through the real arches.
gate.py <picture.png> <out.webp> <width>   prints each opening's box in percent of the picture"""
import sys, cv2, numpy as np
from PIL import Image
src, out, w = sys.argv[1:4]; w = int(w)
im = Image.open(src).convert('RGB')
if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
a = np.asarray(im); H, W = a.shape[:2]; dark = (a.max(-1) < 14).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((5, 5))), connectivity=4)
hole = np.zeros((H, W), np.uint8)
for i in range(1, n):
    x, y, ww, hh, area = st[i]
    if area < H * W * .008: continue
    m = (lab == i).astype(np.uint8); m = cv2.morphologyEx(np.pad(m, 40), cv2.MORPH_CLOSE, np.ones((31, 31)))[40:-40, 40:-40]; hole |= m
    print([round(v, 2) for v in (x / W * 100, y / H * 100, ww / W * 100, hh / H * 100)])
al = 1 - cv2.GaussianBlur(cv2.erode(hole, np.ones((3, 3))).astype(np.float32), (0, 0), 1.0)
Image.fromarray(np.dstack([a, (al * 255).astype(np.uint8)])).save(out, quality=84, alpha_quality=90, method=6)
