# v29 painted Town: makes the backdrops, their glow maps and the extra rune pad from the owner's key art.
# Run: python3 art-src/v29/prep.py   (needs Pillow and numpy)
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
import colorsys, os
here = os.path.dirname(__file__); out = os.path.join(here, '..', '..', 'public', 'img', 'v29'); os.makedirs(out, exist_ok=True)

def glow_map(im):
    """R = cyan light, G = violet light: bright, saturated pixels of the painting, softened a little."""
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1); sat = (mx - mn) / (mx + 1e-4)
    cyan = np.clip((np.minimum(g, b) - r - 0.10) * 3.2, 0, 1) * np.clip((mx - 0.42) * 2.4, 0, 1)
    vio = np.clip((np.minimum(r, b) - g - 0.05) * 4.5, 0, 1) * np.clip((b - 0.34) * 2.8, 0, 1) * (sat > 0.22)
    m = np.zeros(a.shape, np.uint8); m[..., 0] = (cyan * 255).astype(np.uint8); m[..., 1] = (vio * 255).astype(np.uint8)
    halo = Image.fromarray((np.maximum(cyan, vio) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))
    h = np.asarray(halo).astype(np.float32); m[..., 2] = np.clip(h * 2.2, 0, 255).astype(np.uint8)
    g2 = Image.fromarray(m).filter(ImageFilter.GaussianBlur(1.2))
    return g2  # B = a wide soft halo round every light

def finish(im, size, name):
    big = im.resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 60, 2))
    big.convert('RGB').save(os.path.join(out, f'{name}.webp'), quality=86, method=6)
    gm = glow_map(im).resize((size[0] // 2, size[1] // 2), Image.LANCZOS)
    gm.save(os.path.join(out, f'{name}-glow.webp'), quality=82, method=6)
    return big

key = Image.open(os.path.join(here, 'keyart.jpg')).convert('RGB')     # 1442 x 825, the owner's painting
wide = key.crop((61, 0, 61 + 1320, 825))                             # 16:10
finish(wide, (1600, 1000), 'town-wide')
tall = Image.open(os.path.join(here, 'tall-src.png')).convert('RGB')   # 768 x 1376, recomposed 9:16 from it
finish(tall, (1080, 1935), 'town-tall')

# the rune pad for land that opens later: plot 'a' of the wide painting, cut out with a soft ellipse
cx, cy, rx, ry = 519, 170, 100, 56
pad = wide.crop((cx - rx, cy - ry, cx + rx, cy + ry)).resize((400, 224), Image.LANCZOS)
mask = Image.new('L', (400 * 4, 224 * 4), 0); ImageDraw.Draw(mask).ellipse((10, 10, 1590, 886), fill=255)
mask = mask.resize((400, 224), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
pad.putalpha(mask); pad.save(os.path.join(out, 'pad.webp'), quality=88, method=6)
print('ok')
