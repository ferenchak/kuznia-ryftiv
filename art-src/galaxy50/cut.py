# v50: worlds, stars and the galaxy for the star map. python3 -I cut.py <originals> <public/img/v50>
# A sheet holds six bodies on black: the star first, then its five worlds. Each is found by its light, cut on a square and
# keeps its glow: alpha comes from the brightest channel outside the disc, the disc itself is solid.
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
IDS = ['reach', 'lantern', 'ember', 'salt', 'verge', 'first']
def disc(cell):
    """centre and radius of the solid body: rows and columns that hold light, without the thin corona"""
    v = cell.max(2).astype(np.float32); m = np.asarray(Image.fromarray(v.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) > 26
    ys, xs = np.where(m); x0, x1 = np.percentile(xs, [.6, 99.4]); y0, y1 = np.percentile(ys, [.6, 99.4])
    return (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 2
def ball(m):
    """The circle most of the lit edge lies on: a world stays round when its night side is black."""
    n = m.shape[0]; c = np.argwhere(m).mean(0); pts = []
    for t in np.linspace(0, 2 * np.pi, 240, endpoint=False):
        for r in range(int(n * .52), 20, -1):
            y, x = int(c[0] + r * np.sin(t)), int(c[1] + r * np.cos(t))
            if 0 <= y < n and 0 <= x < n and m[y, x]: pts.append((x, y)); break
    P = np.array(pts, float); rng = np.random.default_rng(1); best = (0, n / 2, n / 2, n * .45)
    for _ in range(3000):
        q = P[rng.choice(len(P), 3, replace=False)]; A = np.c_[2 * q, np.ones(3)]
        if abs(np.linalg.det(A)) < 1e3: continue
        x, y, k = np.linalg.solve(A, (q ** 2).sum(1)); r = np.sqrt(max(0, k + x * x + y * y))
        if not n * .3 < r < n * .5: continue
        hit = (np.abs(np.hypot(P[:, 0] - x, P[:, 1] - y) - r) < 3).sum()
        if hit > best[0]: best = (hit, x, y, r)
    return best[1:]


for k, sid in enumerate(IDS):
    p = f'{src}/rf50-map-{k + 1}.png'
    if not os.path.exists(p): print('no', p); continue
    im = np.asarray(Image.open(p).convert('RGB')); H, W = im.shape[:2]
    for i in range(6):
        c, r = i % 3, i // 3; cell = im[r * H // 2:(r + 1) * H // 2, c * W // 3:(c + 1) * W // 3]
        cx, cy, R = disc(cell); star = i == 0
        S = int(R * (1.3 if star else 1.12)); pad = np.zeros((cell.shape[0] + 2 * S, cell.shape[1] + 2 * S, 3), np.uint8); pad[S:-S, S:-S] = cell
        q = pad[int(cy):int(cy) + 2 * S, int(cx):int(cx) + 2 * S].astype(np.float32); n = q.shape[0]
        yy, xx = np.mgrid[0:n, 0:n]; d = np.hypot(xx - n / 2, yy - n / 2); v = q.max(2)
        a = np.clip((v - 6) / 60, 0, 1)
        if not star:  # a world is solid: everything between its lit edges, in rows and in columns
            cx1, cy1, r1 = ball(np.asarray(Image.fromarray(v.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) > 16)
            yy, xx = np.mgrid[0:n, 0:n]; dd = np.hypot(xx - cx1, yy - cy1)
            a = np.maximum(a * np.clip((r1 * 1.22 - dd) / (r1 * .1), 0, 1), np.clip((r1 * .985 - dd) / 2.5, 0, 1))
        elif sid != 'verge': a = np.maximum(a, np.clip((R * .975 - d) / 3, 0, 1))
        else: a = np.maximum(a, np.clip((R * .56 - d) / 3, 0, 1))  # the hole itself hides what is behind it
        a *= np.clip((n / 2 - d) / (n * .04), 0, 1)
        rgb = np.where(a[..., None] > .02, np.clip(q / np.maximum(a[..., None], .02), 0, 255), 0) if star else q
        o = Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8), 'RGBA'); s = 512 if star else 360
        o = o.resize((s, s), Image.LANCZOS)
        o.save(f'{out}/{sid}-{"star" if star else i}.webp', quality=86, method=6); print(sid, i, round(cx), round(cy), round(R))
for sid, a in [('reach', 1), ('lantern', 6), ('ember', 11), ('salt', 16), ('verge', 21), ('first', 26)]:
    for i in range(5):
        p = f'{src}/rf50-{sid}-{i + 1}.png'
        if os.path.exists(p): Image.open(p).convert('RGB').save(f'{out}/world-{a + i}.webp', quality=82, method=6)
p = f'{src}/rf50-map-7.png'
if os.path.exists(p):
    g = Image.open(p).convert('RGB').point([min(255, round(max(0, v - 9) * 1.75)) for v in range(256)] * 3)  # the picture is very dark: true black sky, brighter arms
    g.save(f'{out}/galaxy.webp', quality=80, method=6); g.rotate(90, expand=True).save(f'{out}/galaxy-wide.webp', quality=80, method=6)
