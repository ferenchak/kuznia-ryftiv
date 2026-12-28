# an older painting carried over to a new render of the same place: python3 carry.py oldRender oldPainting newRender out.png [render out.png ...]
# the two renders show the same buildings, so they are matched to each other; the painting then moves with its render. What is new in the
# new render takes only the painter's tone.
import cv2, numpy as np, sys
a, p, x = (cv2.imread(f) for f in sys.argv[1:4]); S = 1440; N = 2560
g = lambda i: cv2.createCLAHE(3, (12, 12)).apply(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY)); ga, gx = g(a), g(x)
s = cv2.SIFT_create(40000, contrastThreshold=.006); kx, dx = s.detectAndCompute(gx, None); ka, da = s.detectAndCompute(ga, None)
m = [q for q, r in cv2.BFMatcher().knnMatch(dx, da, k=2) if q.distance < .78 * r.distance]; X = np.float32([kx[q.queryIdx].pt for q in m]); A = np.float32([ka[q.trainIdx].pt for q in m]); D = A - X
H, inl = cv2.findHomography(X, A, cv2.RANSAC, 60); P = cv2.perspectiveTransform(X[None], H)[0]; ok = np.linalg.norm(P - A, axis=1) < 90; X, A, P = X[ok], A[ok], P[ok]
from scipy.spatial import cKDTree
t = cKDTree(X); d = A - P; _, nb = t.query(X, 14); med = np.median(d[nb], 1); ok = np.linalg.norm(d - med, axis=1) < 5; X, d = X[ok], d[ok]; print('matches', len(X))
W = 180; gy, gxx = np.mgrid[0:W, 0:W]; Q = np.float32(np.stack([gxx, gy], -1).reshape(-1, 2) * (S / W) + S / W / 2); t = cKDTree(X); ds, nb = t.query(Q, 24); w = np.exp(-(ds / 22) ** 2) + 1e-4 / (1 + ds) ** 2; w /= w.sum(1, keepdims=True)
f = cv2.resize((d[nb] * w[..., None]).sum(1).reshape(W, W, 2).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); base = cv2.perspectiveTransform(np.stack([xx, yy], -1).reshape(1, -1, 2), H).reshape(S, S, 2) + f
w1 = cv2.remap(ga, base[..., 0], base[..., 1], cv2.INTER_LINEAR); dis = cv2.DISOpticalFlow_create(2); dis.setFinestScale(1); dis.setPatchSize(12); u = dis.calc(gx, w1, None); u[np.linalg.norm(u, axis=2) > 14] = 0; u = cv2.medianBlur(u.astype(np.float32), 5)
mp = np.stack([cv2.remap(base[..., i], xx + u[..., 0], yy + u[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for i in (0, 1)], -1)
ra = cv2.remap(a, mp[..., 0], mp[..., 1], cv2.INTER_LINEAR); cv2.imwrite('/tmp/w/carry-render.png', ra)
big = cv2.resize(mp, (N, N), interpolation=cv2.INTER_LINEAR) * (p.shape[0] / S); q = cv2.remap(p, big[..., 0], big[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT); cv2.imwrite('/tmp/w/carry-paint.png', q)
# how sure: the renders agree here, in colour and in detail
b = lambda i, sg: cv2.GaussianBlur(i.astype(np.float32), (0, 0), sg); da_ = b(np.abs(b(ra, 1) - b(x, 1)).max(2), 4); n1, n2 = b(gx, 5), b(cv2.cvtColor(ra, cv2.COLOR_BGR2GRAY), 5)
gr = cv2.cvtColor(ra, cv2.COLOR_BGR2GRAY).astype(np.float32); gq = cv2.cvtColor(x, cv2.COLOR_BGR2GRAY).astype(np.float32); hp = lambda i: i - b(i, 5); c = b(hp(gr) * hp(gq), 5) / np.sqrt(b(hp(gr) ** 2, 5) * b(hp(gq) ** 2, 5) + 4)
sure = (np.clip((c - .3) / .3, 0, 1) * np.clip((34 - da_) / 14, 0, 1)); inside = ((mp > 4) & (mp < S - 5)).all(2); sure = (sure > .5) & inside
sure = cv2.morphologyEx(sure.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9))); sure = cv2.morphologyEx(sure, cv2.MORPH_CLOSE, np.ones((9, 9))); cv2.imwrite('/tmp/w/carry-sure.png', sure * 255); print('sure', sure.mean())
# the painter's hand, learned where both pictures show the same thing: how far the lights and darks are pulled apart and which way the colour leans
lab = lambda i: cv2.cvtColor((i.astype(np.float32) / 255).clip(0, 1), cv2.COLOR_BGR2LAB); st = sure.copy(); st[:260] = 0; st[:, 1040:] = 0; st = st > 0
P1, X1 = lab(cv2.resize(q, (S, S), interpolation=cv2.INTER_AREA)), lab(x); mu = lambda i: (i[st].mean(0), i[st].std(0)); (pm, ps), (xm, xs) = mu(P1), mu(X1); print('painter', pm, ps, 'render', xm, xs)
# the land outside the walls stays back: darker and with less colour, so that the town is what one looks at
out_ = np.zeros((S, S), np.uint8); cv2.fillPoly(out_, [np.array(P_) for P_ in ([(0, 0), (360, 0), (345, 470), (372, 700), (385, 940), (520, 1040), (735, 1050), (740, 1250), (850, 1250), (870, 1060), (1130, 1010), (1190, 1000), (1440, 960), (1440, 1440), (0, 1440)],)], 1); out_ = cv2.resize(cv2.GaussianBlur(out_.astype(np.float32), (0, 0), 14), (N, N))
def tone(r, far=1.):      # far: how much the outer land stays back; land that is cleared stands in the light
    c = lab(cv2.resize(r, (N, N), interpolation=cv2.INTER_CUBIC)); hz = cv2.resize(cv2.GaussianBlur(cv2.resize(c[..., 0], (S // 4, S // 4), interpolation=cv2.INTER_AREA), (0, 0), 10), (N, N)); L = pm[0] + (c[..., 0] - xm[0]) * .84 - .18 * np.clip(hz - 38, 0, 40)
    a_, b_ = pm[1] + (c[..., 1] - xm[1]) * .9, pm[2] + (c[..., 2] - xm[2]) * .9; cy = np.clip((-c[..., 2] - c[..., 1] * .5 - 8) / 14, 0, 1) * np.clip((c[..., 0] - 45) / 15, 0, 1)      # cyan light keeps its strength
    a_ = a_ * (1 - cy) + c[..., 1] * 1.15 * cy; b_ = b_ * (1 - cy) + (c[..., 2] * 1.25 - 3) * cy; L = L * (1 - cy) + np.minimum(c[..., 0], 78) * cy
    lime = np.clip((b_ - 18) / 14, 0, 1) * np.clip((6 - a_) / 8, 0, 1); L -= 9 * lime; b_ -= 13 * lime; a_ += 3 * lime
    k = out_ * (1 - cy) * far; glow = np.clip((c[..., 0] - 52) / 14, 0, 1) * np.clip((c[..., 1] - 14) / 10, 0, 1) * np.clip((c[..., 2] - 16) / 10, 0, 1); a_ = a_ * (1 - glow) + 30 * glow; b_ = b_ * (1 - glow) + 62 * glow; L += 4 * glow; k = k * (1 - glow); L = L * (1 - .36 * k) ; L = L + k * .22 * (L - L.mean()); a_ = a_ * (1 - .35 * k); b_ = b_ * (1 - .55 * k) - 1.5 * k; f = cv2.cvtColor(np.stack([L.clip(1, 100), a_, b_], -1).astype(np.float32), cv2.COLOR_LAB2BGR).clip(0, 1) * 255; return f + .7 * (f - cv2.GaussianBlur(f, (0, 0), 2.4))
q = q.astype(np.float32); sure[:200, :620] = 0; sure[380:560, 1010:1240] = 0; sure[720:860, 1090:1260] = 0; sure[cv2.resize(out_, (S, S)) > .4] = 0      # the planet, and ships that would bring their sky along
m = cv2.resize(cv2.GaussianBlur(cv2.erode(sure, np.ones((3, 3))).astype(np.float32), (0, 0), 3), (N, N))[..., None]; o = (q * m + tone(x) * (1 - m)).clip(0, 255); cv2.imwrite(sys.argv[4], o.astype(np.uint8))
for r_, to_ in zip(sys.argv[5::2], sys.argv[6::2]):      # the same place with its lands cleared or built on
    r = cv2.imread(r_); df = b(np.abs(r.astype(np.float32) - x).max(2), 1.5); d1 = cv2.morphologyEx((df > 9).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))); d1 = cv2.dilate(cv2.morphologyEx(d1, cv2.MORPH_CLOSE, np.ones((13, 13))), np.ones((9, 9))); k = cv2.resize(b(d1, 4), (N, N)).clip(0, 1)[..., None]
    cv2.imwrite(to_, (tone(r, .3) * k + o * (1 - k)).clip(0, 255).astype(np.uint8))
