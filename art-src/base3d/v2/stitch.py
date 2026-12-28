# the painted pieces -> one picture that lies exactly on the render: stitch.py render.png out.png piece1 piece2 piece3
import cv2, numpy as np, sys
r = cv2.resize(cv2.imread(sys.argv[1]), (1080, 2160), interpolation=cv2.INTER_CUBIC); K = 1.5
c = np.zeros((2160, 1216, 3), np.uint8); c[:, :68] = r[:, :68][:, ::-1]; c[:, 1148:] = r[:, 1012:][:, ::-1]; c[:, 68:1148] = r
g = lambda i: cv2.createCLAHE(3, (12, 12)).apply(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY)); s = cv2.SIFT_create(12000, contrastThreshold=.01)
def lay(p, y):      # one affine fit, then a smooth local flow
    a = c[y:y + 972]; h, w = a.shape[:2]; ps = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA); ga, gb = g(a), g(ps); ka, da = s.detectAndCompute(ga, None); kb, db = s.detectAndCompute(gb, None)
    m = [x for x, q in cv2.BFMatcher().knnMatch(da, db, k=2) if x.distance < .85 * q.distance]; A = np.float32([ka[x.queryIdx].pt for x in m]); B = np.float32([kb[x.trainIdx].pt for x in m]); ok = np.linalg.norm(A - B, axis=1) < 70
    M, inl = cv2.estimateAffine2D(A[ok], B[ok], ransacReprojThreshold=5); b2 = cv2.warpAffine(gb, M, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
    d = cv2.DISOpticalFlow_create(2); d.setFinestScale(2); d.setPatchSize(16); f = cv2.medianBlur(d.calc(ga, b2, None).astype(np.float32), 5); L = np.linalg.norm(f, axis=2); k = (L < 14).astype(np.float32)
    f = cv2.GaussianBlur(f * k[..., None], (0, 0), 9) / np.maximum(cv2.GaussianBlur(k, (0, 0), 9), .35)[..., None]; print(int(ok.sum()), int(inl.sum()), M.round(3).tolist(), 'flow', np.percentile(np.linalg.norm(f, axis=2), [50, 95, 100]).round(1))
    W, H = int(w * K), int(h * K); F = cv2.resize(f, (W, H)); X, Y = np.meshgrid(np.arange(W, dtype=np.float32) / K, np.arange(H, dtype=np.float32) / K); x, z = X + F[..., 0], Y + F[..., 1]; kx, ky = p.shape[1] / w, p.shape[0] / h
    return cv2.remap(p, ((M[0, 0] * x + M[0, 1] * z + M[0, 2]) * kx).astype(np.float32), ((M[1, 0] * x + M[1, 1] * z + M[1, 2]) * ky).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
out = None
for i, f in enumerate(sys.argv[3:]):
    q = lay(cv2.imread(f), 594 * i); y0 = int(594 * i * K)
    if out is None: out = np.zeros((int(2160 * K), q.shape[1], 3), np.float32); out[:q.shape[0]] = q; continue
    ov = int(378 * K); a, b = out[y0:y0 + ov], q[:ov]      # the same light in both, then a wide soft seam low in the overlap
    lab = lambda v: cv2.cvtColor((v / 255).clip(0, 1), cv2.COLOR_BGR2LAB); la, lb = lab(a), lab(b); m = la[..., 0] > 6; q_ = lab(q); fade = np.linspace(1, .45, q.shape[0])[:, None, None]
    q2 = (q_ - lb[m].mean(0)) * (la[m].std(0) / lb[m].std(0)).clip(.8, 1.25) + la[m].mean(0); q = cv2.cvtColor((q_ * (1 - fade) + q2 * fade).astype(np.float32), cv2.COLOR_LAB2BGR).clip(0, 1) * 255
    w = np.clip((np.arange(ov) / ov - .62) / .22, 0, 1)[:, None, None]; n = q.shape[0]; e = min(n, out.shape[0] - y0); out[y0:y0 + ov] = a * (1 - w) + q[:ov] * w; out[y0 + ov:y0 + e] = q[ov:e]
o = out[:, int(68 * K):int(1148 * K)].clip(0, 255).astype(np.uint8); cv2.imwrite(sys.argv[2], o); print(o.shape)
