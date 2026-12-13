import numpy as np, random
from PIL import Image, ImageDraw, ImageFilter
src = Image.open('/tmp/nb/grow-2.png'); W, H = src.size
random.seed(7)
# pieces: (cx, cy, w, h) boxes over the rim + cliff of the big island, in px of grow-2 (600x927)
boxes = [(70, 560, 150, 230), (520, 520, 140, 260), (300, 760, 170, 160), (110, 300, 120, 200), (480, 300, 120, 220), (230, 640, 120, 170)]
out = []
for i, (cx, cy, w, h) in enumerate(boxes):
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    n = 9; pts = []
    for k in range(n):  # a ragged top edge, then a sharp bottom tip
        a = math = None
    top = [(cx - w/2 + w * k / 6 + random.uniform(-8, 8), cy - h/2 + random.uniform(-14, 14)) for k in range(7)]
    right = [(cx + w/2 + random.uniform(-10, 6), cy - h/2 + h * .35)]
    tip = [(cx + random.uniform(-w*.15, w*.15), cy + h/2)]
    left = [(cx - w/2 + random.uniform(-6, 10), cy - h/2 + h * .4)]
    d.polygon(top + right + tip + left, fill=255)
    a = np.array(src); mm = np.array(m) / 255.0
    a[:, :, 3] = (a[:, :, 3] * mm).astype(np.uint8)
    im = Image.fromarray(a); bb = im.getbbox()
    if not bb: continue
    im = im.crop(bb)
    # a darker cut face along the ragged edge reads as broken rock
    out.append(im); im.save(f'/tmp/nb/frag-{i}.png')
o = Image.new('RGBA', (1300, 300), (20, 22, 40, 255)); x = 0
for im in out: o.alpha_composite(im, (x, 0)); x += im.width + 20
o.save('/tmp/nb/frags.png')
