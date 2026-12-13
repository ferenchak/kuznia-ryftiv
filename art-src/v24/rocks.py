import numpy as np, random, math
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
src = Image.open('/tmp/nb/grow-2.png').convert('RGBA')
cc = np.array(src.crop((160, 795, 400, 870))); al = cc[:, :, 3:4] / 255.0; mean = (cc[:, :, :3] * al).sum((0, 1)) / al.sum((0, 1)); cc = (cc[:, :, :3] * al + mean * (1 - al)).astype(np.uint8); cliff = Image.fromarray(cc)  # painted cliff faces with a cyan crack
cliff = cliff.resize((cliff.width * 2, cliff.height * 2))
grass = src.crop((440, 690, 560, 730)).convert('RGB')
def tex(base, w, h, k=1.0):
    t = Image.new('RGB', (w, h)); bw, bh = base.size
    for y in range(0, h, bh):
        for x in range(0, w, bw): t.paste(base, (x, y))
    return ImageEnhance.Brightness(t).enhance(k)
def rock(seed, w, h, moss):
    random.seed(seed); n = random.randint(6, 9); cx, top = w / 2, h * 0.28
    rim = [(cx + math.cos(a) * w * 0.46 * random.uniform(.8, 1), top + math.sin(a) * h * 0.16 * random.uniform(.75, 1)) for a in [i * 2 * math.pi / n for i in range(n)]]
    tip = (cx + random.uniform(-w * .12, w * .12), h * random.uniform(.88, .98))
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    # side faces: from each front rim edge down to the tip, lit from the left
    front = sorted(rim, key=lambda p: p[0]); front = [p for p in rim if p[1] >= top - 2]
    order = sorted(rim, key=lambda p: math.atan2(p[1] - top, p[0] - cx))
    for i in range(len(order)):
        a, b = order[i], order[(i + 1) % len(order)]
        if (a[1] + b[1]) / 2 < top: continue
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).polygon([a, b, tip], fill=255)
        lit = 0.55 + 0.5 * (1 - ((a[0] + b[0]) / 2) / w)
        img.paste(tex(cliff, w, h, lit), (0, 0), m)
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).polygon(order, fill=255)
    img.paste(tex(grass if moss else cliff, w, h, 1.0 if moss else 1.35), (0, 0), m)
    if moss:  # a darker lip where the grass meets the rock
        e = Image.new('L', (w, h), 0); ImageDraw.Draw(e).line(order + [order[0]], fill=255, width=3)
        img.paste((40, 60, 20, 255), (0, 0), e)
    return img
specs = [(1, 200, 240, False), (2, 150, 200, False), (3, 240, 230, False), (4, 120, 150, False), (5, 170, 220, False), (6, 100, 130, False)]
row = Image.new('RGBA', (1200, 320), (20, 22, 40, 255)); x = 0
for i, (s, w, h, mo) in enumerate(specs):
    r = rock(s, w, h, mo); r.save(f'/tmp/nb/rock-{i}.png'); row.alpha_composite(r, (x, 0)); x += w + 10
row.save('/tmp/nb/rocks.png')
