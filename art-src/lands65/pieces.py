# v65: forty pieces of a broken land around the Centre. Prints PIECES for src/lands65.ts: the corners of each piece, whole numbers, in a circle of 100.
import numpy as np
from scipy.spatial import Voronoi
rng = np.random.default_rng(65); N = 40; CORE = 17
def spread(p):
    ang = np.linspace(0, 2 * np.pi, 72, endpoint=False); rim = np.c_[np.cos(ang), np.sin(ang)] * 122
    core = np.c_[np.cos(ang[::9]), np.sin(ang[::9])] * 8
    return Voronoi(np.vstack([p, rim, core]))
def clip(poly, inside, cut):
    out = []
    for a, b in zip(poly, np.roll(poly, -1, 0)):
        if inside(a): out.append(a)
        if inside(a) != inside(b): out.append(cut(a, b))
    return np.array(out)
def bis(a, b, r):  # where the edge meets the circle of radius r
    lo, hi = 0., 1.; s = np.hypot(*a) < r
    for _ in range(40):
        m = (lo + hi) / 2; lo, hi = (m, hi) if (np.hypot(*(a + (b - a) * m)) < r) == s else (lo, m)
    return a + (b - a) * lo
t = np.sqrt(rng.uniform((CORE / 100) ** 2, 1, N)) * 92; a = rng.uniform(0, 2 * np.pi, N); p = np.c_[t * np.cos(a), t * np.sin(a)]
def cells(p):
    v = spread(p); out = []
    for i in range(N):
        q = v.vertices[v.regions[v.point_region[i]]]; c = q.mean(0); q = q[np.argsort(np.arctan2(*(q - c).T[::-1]))]
        q = clip(q, lambda x: np.hypot(*x) < 98, lambda a, b: bis(a, b, 98)); q = clip(q, lambda x: np.hypot(*x) > CORE, lambda a, b: bis(a, b, CORE)); out.append(q)
    return out
for k in range(30): p = np.array([c.mean(0) for c in cells(p)]) * .8 + p * .2
C = cells(p); order = np.argsort([np.hypot(*c.mean(0)) for c in C])  # the nearest to the Centre first
print("export const PIECES = '" + ' '.join(','.join(str(int(round(x))) for x in C[i].ravel()) for i in order) + "'")
