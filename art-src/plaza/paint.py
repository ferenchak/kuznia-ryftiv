"""The painter: bake layers in, one webp atlas out. Tones are flat with broken edges, creases are ink, worn edges catch ochre light."""
import sys, numpy as np
from PIL import Image, ImageFilter
D, NAME, OUT = sys.argv[1:4]; b = np.load(f'{D}/{NAME}_bake.npz'); g = lambda k: b[k].astype(np.float32)
ss = lambda a, c, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (c - a), 0, 1))
alb, fx, sun, pat = g('alb'), g('fx'), g('sun')[..., 0], g('pat')
def soft(a, r): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
ao, big, sun = soft(fx[..., 0], .7), soft(fx[..., 1], 1.2), soft(sun, .8); kind = fx[..., 2]
n1, n2, cell = pat[..., 0] - .5, pat[..., 1] - .5, pat[..., 2]
light = sun * .78 + big * .34 + n1 * .20 + n2 * .16
tone = .0 + .34 * ss(.27, .33, light) + .34 * ss(.56, .62, light) + .20 * ss(.86, .93, light) + .12 * light       # four flat tones
sh, li = np.array([.36, .34, .50]), np.array([1.12, 1.0, .85])
col = alb * (sh + (li - sh) * tone[..., None])
col *= (1 + n2 * np.where(kind > .3, .42, .26) + n1 * .34)[..., None]                                       # dry brush, wood grain
moss = ss(.08, .2, n1) * (kind > .9) * .30; col = col * (1 - moss[..., None]) + col * np.array([1.22, 1.02, .62]) * moss[..., None]   # ochre dust from the ground
crack = (kind > .9) * (1 - ss(.012, .030, cell)) * ss(.05, .11, n1); col *= (1 - .62 * crack)[..., None]
ink = 1 - ss(.30, .80, ao); col = col * (1 - .80 * ink[..., None]) + np.array([.075, .05, .085]) * .80 * ink[..., None]
col *= (.70 + .30 * ss(.1, .8, big))[..., None]
# the town's painting is muted: strong trim gives up a quarter of its colour, and stone leans grey instead of pink
lum = (col @ np.array([.30, .59, .11]))[..., None]; sat = (col.max(-1) - col.min(-1)) / (col.max(-1) + 1e-4)
col = lum + (col - lum) * (1 - .10 - .26 * ss(.45, .75, sat))[..., None]; col = col * (1 + (kind > .9)[..., None] * (np.array([.93, 1.0, .985]) - 1))
im = Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)); im.save(OUT, **({"quality": 88, "method": 6} if OUT.endswith("webp") else {})); print(OUT, im.size, col.mean())
