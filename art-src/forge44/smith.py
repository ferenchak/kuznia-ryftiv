"""The smith of the Forge, cut into the parts forge3d.ts moves: body, shoulder guard, upper arm, forearm, hand with hammer.

usage: python3 smith.py <smith.png> <public/img/v44/forge>      prints each part's place in the sheet (px)
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../icons44'))
from key import key  # noqa: E402

sheet = np.asarray(Image.open(sys.argv[1]).convert('RGB')); rgba = key(sheet.astype(np.float32)); H, W = rgba.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
holes = np.zeros((H + 2, W + 2), np.uint8)
for seed in [(597, 542), (135, 765), (630, 765)]:  # the sheet seen through the elbow and the two belt rings
    cv2.floodFill(sheet.copy(), holes, seed, 0, (9,) * 3, (9,) * 3, 4 | (1 << 8) | cv2.FLOODFILL_MASK_ONLY)
print('holes', int(holes[1:-1, 1:-1].sum()), 'px'); rgba[..., 3][cv2.dilate(holes[1:-1, 1:-1], np.ones((5, 5))) > 0] = 0
soft = lambda m: cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.0)
poly = lambda pts: cv2.fillPoly(np.zeros((H, W), np.uint8), [np.array(pts, np.int32)], 1) > 0
disc = lambda x, y, r: np.hypot(X - x, Y - y) < r
arm = X > 770; ELBOW = (922, 552)
wrist = np.interp(X[0], [860, 885, 940, 1000, 1010], [812, 806, 788, 764, 760])  # the lower edge of the bracer
GUARD = [(25, 380), (28, 340), (37, 320), (53, 287), (87, 253), (133, 233), (147, 221), (167, 221), (187, 247), (200, 287), (203, 323), (197, 360), (180, 390), (157, 413), (137, 432), (127, 427), (100, 397), (67, 377), (40, 375), (37, 382)]
PARTS = {
    'body': ~arm,
    'guard': poly(GUARD),
    'upper': arm & ((Y < ELBOW[1] - 6) | disc(*ELBOW, 66)) & (Y < 640),
    'fore': arm & (((Y > ELBOW[1]) & (Y < wrist)) | disc(*ELBOW, 66)) & (Y > 470),
    'hand': arm & (Y > wrist - 10),
}
rgba[..., 3] = cv2.erode(rgba[..., 3], np.ones((3, 3), np.uint8), iterations=2)  # the pale rim the grey sheet leaves
for name, m in PARTS.items():
    p = rgba.copy(); p[..., 3] = (p[..., 3] * soft(m)).astype(np.uint8); ys, xs = np.where(p[..., 3] > 4); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    Image.fromarray(p[y0:y1, x0:x1]).save(f'{sys.argv[2]}/{name}.webp', quality=90, method=6); print(f"{name}: [{x0}, {y0}, {x1 - x0}, {y1 - y0}],")
