# four sharp paintings of the quarters -> one picture that lies on the render; where the painter left sky over a shape, the shape's own colour is drawn out to its rim
import cv2, numpy as np, subprocess, sys, os
S, N = 1440, int(sys.argv[2]) if len(sys.argv) > 2 else 4096; k = N / S; T = 800; r = cv2.imread('/tmp/w/kA2.png'); base = cv2.resize(cv2.imread('/tmp/w/aA2.png'), (N, N), interpolation=cv2.INTER_CUBIC).astype(np.float32)
acc = np.zeros((N, N, 3), np.float32); wt = np.zeros((N, N, 1), np.float32); t = round(T * k)
for i, (x, y) in enumerate(((0, 0), (640, 0), (0, 640), (640, 640))):
    f = f'/tmp/w/q{i}.png'
    if not os.path.exists(f): continue
    cv2.imwrite('/tmp/w/_r.png', cv2.resize(r[y:y+T, x:x+T], (1280, 1280), interpolation=cv2.INTER_CUBIC)); print(i, subprocess.run(['python3', '/tmp/w/align.py', '/tmp/w/_r.png', f, '/tmp/w/_o.png'], capture_output=True, text=True).stdout.split('\n')[-2]); cv2.imwrite(f'/tmp/w/over{i}.jpg', cv2.imread('/tmp/w/over.png'))
    o = cv2.resize(cv2.imread('/tmp/w/_o.png'), (t, t), interpolation=cv2.INTER_AREA).astype(np.float32); X, Y = round(x * k), round(y * k); b = base[Y:Y+t, X:X+t]; h, w = b.shape[:2]; o = o[:h, :w]
    lo = lambda q: cv2.GaussianBlur(cv2.resize(q, (256, 256), interpolation=cv2.INTER_AREA), (0, 0), 14); g = cv2.resize(lo(b) / np.maximum(lo(o), 6), (w, h), interpolation=cv2.INTER_CUBIC); o = o * np.clip(g, .6, 1.6)      # one light over all four
    ramp = lambda n, far: np.clip((np.arange(n) / k - 12) / 40, 0, 1) if far else np.clip((T - 160 + 52 - np.arange(n) / k) / 40, 0, 1); wx, wy = ramp(w, x > 0), ramp(h, y > 0)      # a narrow seam, away from the Keep's middle
    m = (wx[None] * wy[:, None])[..., None].astype(np.float32) + 1e-4; acc[Y:Y+h, X:X+w] += o * m; wt[Y:Y+h, X:X+w] += m
out = np.where(wt > 1e-3, acc / np.maximum(wt, 1e-6), base).clip(0, 255).astype(np.uint8)
# the land nobody has touched is ash: less green, less sun
q = out.astype(np.float32); m = np.zeros((1440, 1440), np.uint8)
for P in ([(0, 470), (180, 440), (330, 540), (318, 650), (300, 760), (305, 890), (250, 930), (0, 960)], [(20, 1040), (690, 1050), (715, 1330), (0, 1330)], [(900, 1090), (1090, 1070), (1240, 1050), (1440, 1100), (1440, 1330), (900, 1330)]): cv2.fillPoly(m, [np.array(P)], 255)
m = cv2.resize(cv2.GaussianBlur(m, (0, 0), 16), (N, N)).astype(np.float32)[..., None] / 255; grey = q @ np.float32([.114, .587, .299]); cyan = np.clip((q[..., 0] - q[..., 2]) / 60, 0, 1)[..., None]
ash = grey[..., None] * np.float32([.93, .92, .97]) * .9; out = (q * (1 - .62 * m * (1 - cyan)) + ash * .62 * m * (1 - cyan)).clip(0, 255).astype(np.uint8)
cv2.imwrite(sys.argv[1], out); cv2.imwrite('/tmp/w/t.jpg', cv2.resize(out, (1440, 1440), interpolation=cv2.INTER_AREA))
