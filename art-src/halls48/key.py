"""Takes the flat grey background out of a photographed sheet: key(picture) -> RGBA array."""
import cv2
import numpy as np


def key(im, glow=None):
    H, W = im.shape[:2]
    # the grey is not quite even: fit a smooth surface to what is surely background
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); y = y / H - .5; x = x / W - .5; A = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    edge = np.zeros((H, W), bool); m = H // 40; edge[:m] = edge[-m:] = True; edge[:, :m] = edge[:, -m:] = True
    sure = edge
    for _ in range(3):
        c = np.linalg.lstsq(A[sure][::17], im[sure][::17], rcond=None)[0]; d = np.abs(im - A @ c).max(-1); sure = d < 7
    d = cv2.GaussianBlur(d, (0, 0), 1.2)
    near = (d < 13).astype(np.uint8); n, lab = cv2.connectedComponents(near, connectivity=4); ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); ids = ids[ids > 0]
    back = np.isin(lab, ids)
    # holes that are flat background seen through the object (handles, legs)
    st = cv2.connectedComponentsWithStats(near, connectivity=4)[2]
    for i in range(1, n):
        if i not in ids and st[i, 4] > H * W * 2e-4 and np.median(d[lab == i]) < 4: back |= lab == i
    if glow: back = glow(im, back)
    a = cv2.GaussianBlur(cv2.erode((~back).astype(np.uint8), np.ones((3, 3))).astype(np.float32), (0, 0), 1.1)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8)); keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > H * W * 4e-4]); a *= cv2.dilate(keep.astype(np.uint8), np.ones((7, 7)))
    # take the grey out of the soft rim
    bg = A @ c; col = np.clip((im - bg * (1 - a[..., None])) / np.maximum(a[..., None], .05), 0, 255)
    return np.dstack([col, a * 255]).astype(np.uint8)
