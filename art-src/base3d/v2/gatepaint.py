# the two new gates from a fine render laid into the painted picture: gatepaint.py painted old_render crop_render out x0 y0   (the crop is CROP of gates8.py's render at 1620x3240)
import cv2, numpy as np, sys
p, a = cv2.imread(sys.argv[1]), cv2.imread(sys.argv[2]); n = cv2.imread(sys.argv[3]); H, W = p.shape[:2]; h, w = n.shape[:2]; x0, y1 = round(float(sys.argv[5]) * W), H - round(float(sys.argv[6]) * H); y0 = y1 - h
a = cv2.resize(a, (W, H), interpolation=cv2.INTER_CUBIC)[y0:y1, x0:x0 + w]; q = p[y0:y1, x0:x0 + w]
d = cv2.GaussianBlur(cv2.absdiff(cv2.GaussianBlur(a, (0, 0), 2), cv2.GaussianBlur(n, (0, 0), 2)).max(2).astype(np.float32), (0, 0), 4); m = (d > 13).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((11, 11), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((45, 45), np.uint8)); m = cv2.dilate(m, np.ones((9, 9), np.uint8))
e = np.zeros_like(m); e[14:-14, 14:-14] = 1;
if len(sys.argv) > 7: e[:, :int(float(sys.argv[7]) * W) - x0] = 0; e[:, int(float(sys.argv[8]) * W) - x0:] = 0      # a neighbour that only caught another light keeps its paint
m = cv2.GaussianBlur((m * e).astype(np.float32), (0, 0), 5)
lab = lambda i: cv2.cvtColor(i.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); L, Q = lab(n), lab(q); r = (m < .01) & (cv2.cvtColor(n, cv2.COLOR_BGR2GRAY) > 25)
L[..., 0] = np.clip((L[..., 0] - L[..., 0][r].mean()) * np.clip(Q[..., 0][r].std() / L[..., 0][r].std(), .8, 1.06) + Q[..., 0][r].mean() + 1.5, 0, 100)
for c in (1, 2): L[..., c] = L[..., c] + (Q[..., c][r].mean() - L[..., c][r].mean()) * .8
L[..., 0] = np.clip(L[..., 0] + .6 * (L[..., 0] - cv2.GaussianBlur(L[..., 0], (0, 0), 1.6)) + .1 * (L[..., 0] - cv2.GaussianBlur(L[..., 0], (0, 0), 9)), 0, 100)
fine = Q[..., 0] - cv2.GaussianBlur(Q[..., 0], (0, 0), 2.5); g = np.random.default_rng(3).permutation(fine[r])[:10]      # only its size is of interest: how much fine grain the painting has
k = np.random.default_rng(5).normal(0, 1, (h, w)).astype(np.float32); k = cv2.GaussianBlur(k, (0, 0), 1.1); L[..., 0] = np.clip(L[..., 0] + k / k.std() * fine[r].std() * .35, 0, 100)
f = np.clip((22 - L[..., 0]) / 22, 0, 1); L[..., 0] += 15 * f * (1 - f * .4); L[..., 1:] *= (1 - .45 * f)[..., None]      # the painting has no black holes and no blue ones
o = cv2.cvtColor(L, cv2.COLOR_LAB2BGR).clip(0, 1) * 255; p[y0:y1, x0:x0 + w] = (o * m[..., None] + q * (1 - m[..., None])).astype(np.uint8); cv2.imwrite(sys.argv[4], p); print('laid', round(float(m.mean()), 2)); cv2.imwrite('/tmp/w/v6/gp.png', p[y0:y1, x0:x0 + w])
