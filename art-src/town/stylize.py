"""Riftforge town: push Poly Haven (CC0) photo textures toward the world palette, so props read as stylized PBR
next to the painted building art and the Meshy heroes: less saturation, a tint toward one palette colour, softer
micro-detail (a wrap-around blur mixed back in) and a little less contrast. Used by build_tex.py and build_props.py."""
import numpy as np
from PIL import Image

def hexrgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float32)

def _blur(a, r):
    # box blur that wraps at the edges, so tiling textures stay seamless
    out = a.copy()
    for ax in (0, 1):
        acc = np.zeros_like(out)
        for k in range(-r, r + 1): acc += np.roll(out, k, axis=ax)
        out = acc / (2 * r + 1)
    return out

def stylize(src, dst, tint, size=512, sat=0.4, amt=0.5, soft=0.35, contrast=0.85, gain=1.0, alpha=False, blur=2, lum_alpha=False):
    im = Image.open(src).convert('RGBA' if alpha else 'RGB').resize((size, size), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    if lum_alpha:
        # the source atlas has no alpha (a JPG with blades on black): cut the blades out by brightness
        l = a[..., :3].mean(-1)
        a[..., 3] = np.clip((l - 0.025) / 0.05, 0, 1)
    if alpha:
        # bleed: transparent texels take the mean opaque colour, so filtering never pulls black into the edges
        m = a[..., 3] > 0.5
        if m.any(): a[~m, :3] = a[m, :3].mean(0)
        soft = 0
    rgb = a[..., :3]
    lum = (rgb @ np.array([0.3, 0.59, 0.11], dtype=np.float32))[..., None]
    t = hexrgb(tint); tl = float(t @ np.array([0.3, 0.59, 0.11]))
    x = lum + (rgb - lum) * sat
    x = x * (1 - amt) + lum * (t / max(tl, 1e-3)) * amt
    if soft > 0: x = x * (1 - soft) + _blur(x, blur) * soft
    m = x.reshape(-1, 3).mean(0)
    x = np.clip((m + (x - m) * contrast) * gain, 0, 1)
    out = np.concatenate([x, a[..., 3:4]], -1) if alpha else x
    Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA' if alpha else 'RGB').save(dst)
    return dst

def resize_normal(src, dst, size=512, flat=0.0):
    """Normal map at the target size; flat > 0 eases it toward a flat normal (a softer, painted relief)."""
    a = np.asarray(Image.open(src).convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
    if flat > 0: a = a * (1 - flat) + np.array([0.5, 0.5, 1.0], dtype=np.float32) * flat
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB').save(dst)
    return dst
