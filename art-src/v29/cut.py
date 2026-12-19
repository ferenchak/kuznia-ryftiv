# v29: cut the repainted buildings (ElevenLabs gemini-3-pro-image, white background) to WebP sprites with alpha.
import glob, os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '../../public/img/v29')
for f in sorted(glob.glob(os.path.join(here, 'bld/*.png'))):
    name = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f).convert('RGB'); a = np.asarray(im).astype(np.int16)
    white = (a.min(axis=2) > 222) & (a.max(axis=2) - a.min(axis=2) < 22)
    lab, _ = ndimage.label(white)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    # big white pockets inside the art (the gate's arch) are background too
    sizes = ndimage.sum(white, lab, range(1, lab.max() + 1))
    bg |= np.isin(lab, [i + 1 for i, z in enumerate(sizes) if z > 1500])
    bg = ndimage.binary_opening(bg, iterations=1)
    fg = ~bg
    # keep the largest piece only (stray specks)
    l2, n = ndimage.label(fg)
    if n > 1:
        sizes = ndimage.sum(fg, l2, range(1, n + 1)); fg = l2 == (1 + int(np.argmax(sizes)))
    alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
    rgba = im.copy(); rgba.putalpha(alpha)
    # pull the white fringe toward the dark ink line
    arr = np.asarray(rgba).copy(); edge = (arr[..., 3] > 0) & (arr[..., 3] < 250)
    arr[edge, :3] = (arr[edge, :3] * 0.55).astype(np.uint8)
    rgba = Image.fromarray(arr)
    bb = rgba.getbbox(); rgba = rgba.crop(bb)
    w = 560; rgba = rgba.resize((w, round(rgba.height * w / rgba.width)), Image.LANCZOS)
    rgba.save(os.path.join(out, f'b-{name}.webp'), 'WEBP', quality=86, method=5)
    print(name, rgba.size, os.path.getsize(os.path.join(out, f'b-{name}.webp')))
