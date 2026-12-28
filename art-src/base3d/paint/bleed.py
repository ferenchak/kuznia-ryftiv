# where the painter saw sky and the shape has stone, the shape's own colours are drawn out to its rim; the Keep's stone goes darker and colder
import cv2, numpy as np, sys
p = cv2.imread(sys.argv[1]); r = cv2.imread(sys.argv[2]); N = p.shape[0]; S = 1536; s = cv2.resize(p, (S, S), interpolation=cv2.INTER_AREA).astype(np.float32); q = cv2.resize(r, (S, S), interpolation=cv2.INTER_AREA).astype(np.float32); g = cv2.dilate((cv2.resize(cv2.imread('/tmp/w/mask.png', 0), (S, S)) > 100).astype(np.uint8), np.ones((3, 3)))
blue = lambda i: i[..., 0] - i[..., 2]
rim = g - cv2.erode(g, np.ones((121, 121)), borderValue=1); bad = ((blue(s) > 6) & (blue(q) < 48) & (q[..., 1] - q[..., 2] < 14) & (s[..., 2] < 110) & (rim > 0)).astype(np.uint8); bad = cv2.dilate(cv2.morphologyEx(bad, cv2.MORPH_OPEN, np.ones((3, 3))), np.ones((5, 5))) & g; print('repaired', bad.mean())
ok = ((g > 0) & (bad == 0) & ~((blue(s) > 6) & (rim > 0))).astype(np.float32); out = s.copy(); left = bad.astype(bool)
for sg in (3, 7, 16, 40):
    w = cv2.GaussianBlur(ok, (0, 0), sg); c = cv2.GaussianBlur(s * ok[..., None], (0, 0), sg) / np.maximum(w, 1e-4)[..., None]; m = left & (w > .06); lum = q.mean(2) / np.maximum(cv2.GaussianBlur(q.mean(2), (0, 0), sg), 4); out[m] = (c * np.clip(lum, .6, 1.5)[..., None])[m]; left &= ~m
a = cv2.resize(cv2.GaussianBlur(bad.astype(np.float32), (0, 0), 1), (N, N))[..., None]; f = p * (1 - a) + cv2.resize(out, (N, N), interpolation=cv2.INTER_CUBIC) * a
if len(sys.argv) > 4:
    k = N / 1440; m = np.zeros((1440, 1440), np.uint8); cv2.fillPoly(m, [np.array([(600, 420), (600, 40), (960, 40), (960, 420), (900, 425), (800, 395), (760, 395), (690, 430)])], 255); m = cv2.resize(cv2.GaussianBlur(m, (0, 0), 9), (N, N)).astype(np.float32)[..., None] / 255
    warm = np.clip((f[..., 2] - f[..., 0] - 95) / 50, 0, 1)[..., None]; m = m * (1 - warm); d = f.clip(0, 255) * np.float32([.86, .76, .72]); d = 128 * (d / 128) ** 1.12; f = f * (1 - m) + d * m
cv2.imwrite(sys.argv[3], f.clip(0, 255).astype(np.uint8))
