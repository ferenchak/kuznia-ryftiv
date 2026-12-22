# Height maps for the chest's surfaces (v38): oak boards, worn metal, cut stone. Tileable, 1024 x 1024, grey.
# Run: python3 art-src/chest38/tex.py   (needs numpy and Pillow). src/foes3d.ts turns the slopes into light.
import os, numpy as np
from PIL import Image
N = 1024; out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'tex', 'chest'); os.makedirs(out, exist_ok=True)
q = np.random.default_rng(38); Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
FY, FX = np.fft.fftfreq(N).astype(np.float32)[:, None], np.fft.rfftfreq(N).astype(np.float32)[None]
def soft(a, sx, sy): return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * np.pi ** 2 * ((FX * sx) ** 2 + (FY * sy) ** 2)), (N, N)).astype(np.float32)
def noise(sx, sy): a = soft(q.standard_normal((N, N)).astype(np.float32), sx, sy); return a / a.std()
def warp(a, dx, dy): y, x = Y + dy, X + dx; j, i = np.floor(y).astype(int), np.floor(x).astype(int); v, u = y - j, x - i; g = lambda b, c: a[(j + b) % N, (i + c) % N]; return (g(0, 0) * (1 - u) + g(0, 1) * u) * (1 - v) + (g(1, 0) * (1 - u) + g(1, 1) * u) * v
def save(a, name):
    lo, hi = np.percentile(a, .3), np.percentile(a, 99.7); im = Image.fromarray((np.clip((a - lo) / (hi - lo), 0, 1) * 255).astype(np.uint8)); im.save(os.path.join(out, name + '.webp'), quality=84, method=6); print(name, os.path.getsize(os.path.join(out, name + '.webp')) // 1024, 'KB')

# oak: six boards, each with its own run of grain, growth rings that bend round knots, open pores, splits and a worn edge
B = 6; h = N / B; row = np.floor(Y / h); inb = (Y % h) / h; wood = np.zeros((N, N), np.float32); shade = np.zeros_like(wood)
fine, pores, wav = noise(60, .8), noise(14, .7), noise(170, 26); streak = noise(240, 3)
for b in range(B):
    m = row == b; ox, oy = q.integers(0, N, 2); kx, ky = q.uniform(.1, .9) * N, (b + q.uniform(.3, .7)) * h
    dx = np.minimum(abs(X - kx), N - abs(X - kx)); r = np.hypot(dx / 3.2, Y - ky); bend = 26 * np.exp(-(r / 26) ** 2) * np.sign(Y - ky)
    v = Y - bend + 7 * np.roll(wav, (oy, ox), (0, 1)); rings = np.sin(v * .42 + 2.2 * np.roll(wav, (ox, oy), (0, 1))) * .5 + np.sin(v * .17 + b) * .4
    k = np.exp(-(r / 9) ** 2); a = .55 * rings + .42 * np.roll(fine, (oy, ox), (0, 1)) + .35 * np.roll(streak, (ox, oy), (0, 1)) - .55 * np.clip(np.roll(pores, (oy, ox), (0, 1)) - 1.1, 0, 2) - 1.6 * k
    wood[m] = a[m]; shade[m] = q.uniform(-.55, .55)
crack = np.clip(np.roll(noise(90, 1.1), 77, 0) - 2.5, 0, 1) * 5
edge = np.minimum(inb, 1 - inb) * h; ragged = 2.2 + .9 * noise(20, 6)
wood = wood + shade - crack - 5.2 * np.exp(-(edge / np.clip(ragged, 1.2, 5)) ** 2) + .5 * np.exp(-((edge - 9) / 6) ** 2)
save(wood, 'wood')

# metal: hammer marks, a fine brushed skin, scratches in every direction, small pits of rust
P = 260; px, py, pr = q.uniform(0, N, P), q.uniform(0, N, P), q.uniform(34, 66, P); ham = np.full((N, N), 9e9, np.float32)
for x, y, r in zip(px, py, pr): dx = np.minimum(abs(X - x), N - abs(X - x)); dy = np.minimum(abs(Y - y), N - abs(Y - y)); ham = np.minimum(ham, (dx * dx + dy * dy) / (r * r))
met = .9 * np.clip(ham, 0, 1.4) + .10 * noise(1.1, 1.1) + .13 * noise(16, .8)
scr = Image.new('F', (N, N)); from PIL import ImageDraw; d = ImageDraw.Draw(scr)
for i in range(420):
    x, y, a, L = *q.uniform(0, N, 2), q.normal(.5, .7), q.exponential(70) + 12; v = float(-q.uniform(.2, 1.1))
    for ox in (-N, 0, N):
        for oy in (-N, 0, N): d.line((x + ox, y + oy, x + ox + np.cos(a) * L, y + oy + np.sin(a) * L), fill=v, width=1 if i % 7 else 2)
met += .75 * soft(np.asarray(scr), .6, .6); pit = np.clip(noise(3.2, 3.2) - 2.1, 0, 1) * np.clip(noise(70, 70) + .4, 0, 1.5); met -= 1.6 * pit
save(met, 'metal')

# stone: chisel strokes, grain, chips and a few hairline cracks
st = .55 * noise(1.3, 1.3) + .7 * noise(5, 5) + .9 * noise(34, 34) + .55 * warp(noise(22, 2.4), Y * 0, 14 * noise(60, 60)); st -= 2.4 * np.clip(noise(7, 7) - 1.9, 0, 1.2); f = abs(noise(46, 46)); st -= 2.2 * np.exp(-(f / .022) ** 2) * (noise(90, 90) > .3)
save(st, 'stone')
