# Stylized tiling textures for the run (room floor and walls) and the weapon kit, from Poly Haven CC0 scans
# (see CREDITS.md). Every map keeps its tiling (only resized, never cropped); albedo is turned to a tintable grey
# (the material colour gives the palette), contrast is flattened, the scan's AO is multiplied in and the result is
# softly posterised, so the surfaces read as painted stone and worn metal rather than photos.
#   python3 art-src/weapons/textures.py [/path/to/polyhaven/tex]   ->  public/tex/run/*.webp
import os, sys
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/polyhaven/art-src/polyhaven/tex'
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'tex', 'run')
os.makedirs(OUT, exist_ok=True)


def load(tid, kind, size):
    im = Image.open(os.path.join(SRC, tid, kind + '.jpg')).convert('RGB')
    return np.asarray(im.resize((size, size), Image.LANCZOS)).astype(np.float32) / 255


def save(a, name, q=82):
    a = np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)
    p = os.path.join(OUT, name)
    Image.fromarray(a).save(p, 'WEBP', quality=q, method=6)
    print(name, os.path.getsize(p), 'bytes')


def lum(c):
    return c[..., 0] * 0.3 + c[..., 1] * 0.59 + c[..., 2] * 0.11


def levels(x, lo_pct, hi_pct, out_lo, out_hi):
    lo, hi = np.percentile(x, lo_pct), np.percentile(x, hi_pct)
    return out_lo + (out_hi - out_lo) * np.clip((x - lo) / max(1e-4, hi - lo), 0, 1)


def soften(x, radius=1.2):
    """A light edge-keeping smooth (median then gaussian), the 'painted' look."""
    im = Image.fromarray(np.clip(x * 255, 0, 255).astype(np.uint8))
    im = im.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(radius))
    return np.asarray(im).astype(np.float32) / 255


def posterise(x, steps, k=0.45):
    """Blend toward a stepped version: big shapes stay, photo noise goes."""
    return x * (1 - k) + np.round(x * steps) / steps * k


def normal(tid, size, strength=1.0, blur=0.0):
    n = load(tid, 'nor', size) * 2 - 1
    if blur:
        n = np.stack([soften(n[..., i] * 0.5 + 0.5, blur) * 2 - 1 for i in range(3)], -1)
    n[..., 0] *= strength
    n[..., 1] *= strength
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6
    return n * 0.5 + 0.5


def grey(tid, size, lo, hi, ao_k=0.8, steps=6, extra=None, top=98, blur=0.8, pk=0.45):
    d, arm = load(tid, 'diff', size), load(tid, 'arm', size)
    L = levels(lum(d), 2, top, lo, hi)  # top < 98 flattens the brightest veins into the stone's face
    if extra is not None:
        L = extra(L, d, arm)
    L = L * (1 - ao_k + ao_k * arm[..., 0])
    L = posterise(soften(L, blur), steps, pk)
    return np.repeat(L[..., None], 3, -1)


# ---- room (512 px). v17b: the deck is poured stone with river pebbles set in it (embedded_rock_floor): grey, flattened,
# low contrast so the HUD and the foes stay on top; the walls are lime plaster with field stones (plaster_stone_wall_01),
# the same grey, with moss (#6c8458 relative to its grey) creeping into the hollows the scan's AO finds.
def deck(size=512):
    d, arm = load('embedded_rock_floor', 'diff', size), load('embedded_rock_floor', 'arm', size)
    L = levels(soften(lum(d), 1.6), 3, 97, 0.78, 0.94) * (0.8 + 0.2 * arm[..., 0])
    L = posterise(L, 6, 0.22)
    return np.repeat(L[..., None], 3, -1)


save(deck(), 'floor_d.webp')
save(normal('embedded_rock_floor', 512, 1.2, blur=0.8), 'floor_n.webp', 86)


def wall_col(size=512):
    d, arm = load('plaster_stone_wall_01', 'diff', size), load('plaster_stone_wall_01', 'arm', size)
    L = levels(soften(lum(d), 1.2), 2, 99, 0.66, 0.9)
    ao = levels(arm[..., 0], 1, 99, 0, 1)
    L = L * (0.72 + 0.28 * ao)
    L = posterise(L, 6, 0.2)
    # moss where the plaster is hollow (low AO), soft-edged and faint
    m = np.clip(soften(np.clip((0.85 - ao) * 2.5, 0, 1), 3.0), 0, 1) * 0.3
    return np.stack([L * (1 - 0.3 * m), L * (1 - 0.04 * m), L * (1 - 0.4 * m)], -1)


save(wall_col(), 'wall_d.webp')
save(normal('plaster_stone_wall_01', 512, 1.6, blur=0.5), 'wall_n.webp', 86)

# ---- weapon kit (256 px tiling): wear normal and roughness for gunmetal and steel, brushed roughness for brass,
# grain for leather.
wn = load('rusty_metal_02', 'nor', 256) * 2 - 1
wn[..., :2] *= 2.2  # the scan is very flat; the pitting is lifted to read at weapon scale
wn /= np.linalg.norm(wn, axis=-1, keepdims=True)
save(wn * 0.5 + 0.5, 'metal_n.webp', 88)
arm = load('rusty_metal_02', 'arm', 256)
r = levels(soften(arm[..., 1], 0.6), 3, 97, 0.55, 1.0)  # multiplies the material roughness: 0.55..1
save(np.repeat(r[..., None], 3, -1), 'metal_r.webp', 85)
rng = np.random.default_rng(7)
noise = rng.random((256, 256)).astype(np.float32)
# Brushed: noise smeared along U (the turned brass parts run their U around the axis), a few stronger streaks.
br = np.asarray(Image.fromarray((noise * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(0))).astype(np.float32) / 255
k = np.ones(41, np.float32) / 41
br = np.stack([np.convolve(np.concatenate([row[-20:], row, row[:20]]), k, 'valid') for row in br])
br = levels(br, 1, 99, 0.7, 1.0)
save(np.repeat(br[..., None], 3, -1), 'brass_r.webp', 85)
save(normal('brown_leather', 256, 2.0), 'leather_n.webp', 88)

# v17b: albedo detail multiplied into the tier colour (so it survives the tier swap): pitted grime for gunmetal and
# steel (the rust scan's luminance, flattened to 0.7..1), and the leather's grain (0.68..1).
g = levels(soften(lum(load('rusty_metal_02', 'diff', 256)), 0.7), 2, 98, 0.7, 1.0)
save(np.repeat(g[..., None], 3, -1), 'metal_d.webp', 84)
g = levels(soften(lum(load('brown_leather', 'diff', 256)), 0.5), 2, 98, 0.68, 1.0)
save(np.repeat(g[..., None], 3, -1), 'leather_d.webp', 84)
