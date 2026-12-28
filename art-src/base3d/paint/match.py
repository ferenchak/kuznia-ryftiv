# a render that has not been painted yet borrows from the painting of the same place: where both renders are the same it IS the painting,
# elsewhere its colours are led the way the painter led them (a colour table learned from the pair render -> painting)
# python3 match.py renderA paintingA renderX out.png
import cv2, numpy as np, sys
from scipy.ndimage import gaussian_filter, map_coordinates
a, p, x = (cv2.imread(f) for f in sys.argv[1:4]); N = p.shape[0]; S = 1440
lab = lambda i: cv2.cvtColor(i.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
rs = lambda i, n: cv2.resize(i, (n, n), interpolation=cv2.INTER_AREA if n < i.shape[0] else cv2.INTER_CUBIC)
A, P = lab(cv2.GaussianBlur(rs(a, S), (0, 0), 3)), lab(cv2.GaussianBlur(rs(p, S), (0, 0), 3)); G = 24
def grid(L): return np.stack([L[..., 0] / 100, (L[..., 1] + 60) / 120, (L[..., 2] + 60) / 120]).clip(0, 1) * (G - 1)
q = np.rint(grid(A)).astype(int).reshape(3, -1); k = np.ravel_multi_index(q, (G,) * 3); d = (P - A).reshape(-1, 3)
w = np.bincount(k, minlength=G ** 3).reshape((G,) * 3).astype(np.float32); t = [np.bincount(k, d[:, c], G ** 3).reshape((G,) * 3) for c in range(3)]
W = sum(gaussian_filter(w, s) * m for s, m in ((.8, 1), (2, .05), (6, .002))) + 1e-9
T = [sum(gaussian_filter(v.astype(np.float32), s) * m for s, m in ((.8, 1), (2, .05), (6, .002))) / W for v in t]
X = lab(rs(x, N)); g = grid(cv2.GaussianBlur(X, (0, 0), 2)); O = X + np.stack([map_coordinates(v, g.reshape(3, -1), order=1).reshape(N, N) for v in T], -1)
O = (cv2.cvtColor(O.astype(np.float32), cv2.COLOR_LAB2BGR) * 255).clip(0, 255)
df = np.abs(rs(a, S).astype(np.float32) - rs(x, S)).max(2); df = cv2.GaussianBlur(df, (0, 0), 1.5); m = (df > 9).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3))); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((13, 13)))
m = cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9))).astype(np.float32), (0, 0), 4); m = rs(m, N)[..., None].clip(0, 1); print('new share', m.mean())
cv2.imwrite(sys.argv[4], (O * m + p * (1 - m)).clip(0, 255).astype(np.uint8))
