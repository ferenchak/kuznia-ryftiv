"""python3 portrait3d.py <black.png> <white.png> <art> <name>: a guardian's picture taken from its own figure, not from a painted sheet (v147).
portrait3d.cjs shoots the three-quarter look on black and on white with the dev server running; the two give the exact edge."""
import os, sys; import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/img'); B, W = (np.asarray(Image.open(p).convert('RGB')).astype(float) for p in sys.argv[1:3]); art, name = sys.argv[3:5]
a = np.clip(1 - (W - B).max(2) / 255, 0, 1); c = np.where(a[..., None] > .02, B / np.maximum(a[..., None], .02), 0); im = Image.fromarray(np.dstack([255 * np.clip(c / 255, 0, 1) ** 1.08, a * 255]).astype(np.uint8)); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox())
for side, path in ((900, f'v57/guard-{name}'), (300, f'v128/foe-{art}')): k = side / max(im.size); im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(f'{ROOT}/{path}.webp', quality=88)
