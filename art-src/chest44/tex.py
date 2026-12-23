# v44: the surfaces of the realistic chest, from the Gemini photos and height maps.  python3 tex.py <pictures> <mask.png> <out folder>
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, mask, out = sys.argv[1:4]
def load(n, s, m='L'): return np.asarray(Image.open(f'{src}/{n}.jpg').convert(m).resize((s, s), Image.LANCZOS)).astype(np.float32) / 255
def save(a, n, q=88): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{out}/{n}.webp', quality=q, method=6)
def normal(h, k, wrap=True):
    m = 'wrap' if wrap else 'nearest'; dx, dy = nd.sobel(h, 1, mode=m) / 8 * k, nd.sobel(h, 0, mode=m) / 8 * k; n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5
def tile(a, w=96):  # blend the far edge into the near one, so the picture repeats without a line
    r = np.linspace(0, 1, w)
    for ax in (0, 1):
        a = np.moveaxis(a, ax, 0).copy(); q = r.reshape((-1,) + (1,) * (a.ndim - 1)); a[:w] = a[:w] * q + a[-w:] * (1 - q); a = a[: a.shape[0]]; a = np.moveaxis(a, 0, ax)
    return a
S = 1024
o = load('oak', S, 'RGB'); lum = o.mean(2); save(np.clip((o - .02) * [1.25, 1.12, 1.02], 0, 1), 'oak'); fine = lum - nd.gaussian_filter(lum, 14); save(normal(nd.gaussian_filter(fine, .7), 9), 'oak-n', 90)
i = tile(load('iron', S, 'RGB')); g = i.mean(2); fine = i - nd.gaussian_filter(i, (7, 7, 0)); broad = (nd.gaussian_filter(g, 7) - nd.gaussian_filter(g, 60))[..., None]; save(np.array([.36, .365, .385]) + fine * 1.0 + broad * .35, 'iron'); save(normal(nd.gaussian_filter(g - nd.gaussian_filter(g, 40), 2.2), 10), 'iron-n', 90)
for n, k in (('corner', 9), ('dial', 9)):
    h = load(f'h-{n}', S); s = nd.gaussian_filter(h, .8); save(normal(s, k, False), f'{n}-n', 91)
    cav = np.clip((h - nd.gaussian_filter(h, 9)) * 2.2 + .5, 0, 1); t = np.clip(h * .75 + cav * .55 - .22, 0, 1)[..., None]; dark, gold, hi = np.array([.20, .135, .07]), np.array([.80, .59, .29]), np.array([1., .86, .56])
    save(np.where(t < .62, dark + (gold - dark) * (t / .62) ** 1.15, gold + (hi - gold) * ((t - .62) / .38)), n)
# The step under the chest: cut stones laid in rings (top, seen from above, 2.8 units across) and a course of blocks (side).
st = tile(np.asarray(Image.open('public/tex/chest/stone.webp').convert('L').resize((S, S), Image.LANCZOS)).astype(np.float32) / 255); st = st - nd.gaussian_filter(st, 40, mode='wrap')
rng = np.random.default_rng(5); yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); px = (xx + .5) / S * 2.8 - 1.4; py = (yy + .5) / S * 2.8 - 1.4; R = np.hypot(px, py); A = np.arctan2(py, px) / (2 * np.pi) + .5
wob = nd.gaussian_filter(rng.standard_normal((S, S)), 14, mode='wrap'); wob /= wob.std(); rough = nd.gaussian_filter(rng.standard_normal((S, S)), 2.2, mode='wrap'); rough /= rough.std()
RINGS = [(0, .34, 6), (.34, .80, 13), (.80, 1.13, 1), (1.13, 1.5, 26)]; gap = np.full((S, S), 1., np.float32); tone = np.zeros((S, S), np.float32)
for r0, r1, n in RINGS:
    inn = (R >= r0) & (R < r1); q = A * n + r0 * 3.1; f = q - np.floor(q); d = np.minimum(R - r0 if r0 else 9, r1 - R); 
    if n > 1: d = np.minimum(d, np.minimum(f, 1 - f) / n * 2 * np.pi * R)
    gap[inn] = d[inn]; tone[inn] = rng.uniform(-1, 1, n + 1)[(np.floor(q).astype(int) % n)][inn]
def stones(gap, tone, name):
    e = np.clip((gap + wob * .0022) / .020, 0, 1); e = e * e * (3 - 2 * e); chip = np.clip(1 - gap / .06, 0, 1) * np.clip(rough, 0, 2) * .16
    h = e * .9 - chip + st * .9 + rough * .02 + tone * .05; c = (.300 + st * .62 + tone * .035 + wob * .012 - chip * .06)[..., None] * np.array([.94, .97, 1.10]) * (.28 + .72 * e)[..., None]
    save(np.clip(c, 0, 1), name, 86); save(normal(nd.gaussian_filter(h, .9), 9), name + '-n', 88)
stones(gap, tone, 'dais')
u, w = xx / S * 7, yy / S; f = u - np.floor(u); stones(np.minimum(np.minimum(f, 1 - f) * .42, .5), rng.uniform(-1, 1, 7)[np.floor(u).astype(int)], 'block')
m = np.asarray(Image.open(mask).convert('RGB')).astype(np.float32) / 255; m[..., 0] = nd.gaussian_filter(m[..., 0], 1.1); m[..., 1] = nd.gaussian_filter(m[..., 1], .7); m[..., 2] = 0; save(m, 'mask', 86); save(np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)) / 255, 'mask-s', 86)
