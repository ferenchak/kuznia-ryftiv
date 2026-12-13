# v24 r2: guild shards = one district of the concept town, torn out with a jagged rim, over a tapering rock root.
import numpy as np, random, math
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops
town = Image.open('/tmp/nb/town-0.png').convert('RGBA')
cc = np.array(town.crop((170, 1445, 590, 1560))); al = cc[:, :, 3:4] / 255.0
mean = (cc[:, :, :3] * al).sum((0, 1)) / al.sum((0, 1)); cliff = Image.fromarray((cc[:, :, :3] * al + mean * (1 - al)).astype(np.uint8))
def tex(w, h, k):
    t = Image.new('RGB', (w, h)); bw, bh = cliff.size
    for y in range(0, h, bh):
        for x in range(0, w, bw): t.paste(cliff if (x // bw + y // bh) % 2 == 0 else cliff.transpose(Image.FLIP_LEFT_RIGHT), (x, y))
    return ImageEnhance.Brightness(t).enhance(k)
DISTRICTS = {  # name: crop box in 01-Town cut (full res)
  'keep': (150, 70, 800, 560), 'temple': (60, 520, 560, 860), 'market': (470, 560, 910, 900),
  'relic': (330, 790, 900, 1110), 'armoury': (40, 870, 520, 1250), 'beacon': (430, 1060, 880, 1360)}
def shard(name, seed, out):
    random.seed(seed)
    top = town.crop(DISTRICTS[name]); w, h = top.size
    # the top: a jagged, wider-than-tall rim with one or two bites broken out
    n = random.randint(10, 13); cx, cy = w / 2, h / 2; bites = random.sample(range(n), 2)
    rim = []
    for i in range(n):
        a = i * 2 * math.pi / n + random.uniform(-.12, .12); r = random.uniform(.84, 1.0) * (random.uniform(.55, .66) if i in bites else 1)
        rim.append((cx + math.cos(a) * w * .5 * r, cy + math.sin(a) * h * .5 * r))
    pad = int(h * 1.05); W, H = w, h + pad
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    # the root: from each front rim point down to one or two tips, lit from the left, darker toward the tip
    front = [p for p in rim if p[1] >= cy - h * .05]; front.sort(key=lambda p: p[0])
    tips = [(cx + random.uniform(-w * .12, w * .08), h + pad * random.uniform(.82, .98))]
    if random.random() < .6: tips.append((cx + random.uniform(w * .12, w * .28), h + pad * random.uniform(.45, .6)))
    for i in range(len(front) - 1):
        a, b = front[i], front[i + 1]; t = min(tips, key=lambda q: abs(q[0] - (a[0] + b[0]) / 2) / (q[1] ** .3))
        m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([a, b, t], fill=255)
        lit = .5 + .55 * (1 - ((a[0] + b[0]) / 2) / w)
        canvas.paste(tex(W, H, lit), (0, 0), m)
    # darken toward the tip
    g = Image.linear_gradient('L').resize((W, H)); g = g.point(lambda v: int(max(0, (v - 90)) * .75))
    shade = Image.new('RGBA', (W, H), (12, 10, 26, 255)); shade.putalpha(ImageChops.multiply(g, canvas.split()[3]))
    canvas.alpha_composite(shade)
    # thin cyan cracks
    d = ImageDraw.Draw(canvas)
    for k in range(random.randint(1, 2)):
        x0 = random.uniform(w * .3, w * .7); y0 = h * .75; pts = [(x0, y0)]
        for j in range(5): x0 += random.uniform(-w * .05, w * .05); y0 += pad * random.uniform(.08, .14); pts.append((x0, y0))
        glow = Image.new('RGBA', (W, H)); ImageDraw.Draw(glow).line(pts, fill=(63, 230, 255, 170), width=5); glow = glow.filter(ImageFilter.GaussianBlur(4))
        canvas.alpha_composite(glow); d.line(pts, fill=(200, 250, 255, 230), width=2)
    # an earth lip under the rim, then the painted top
    lip = Image.new('L', (W, H), 0); ImageDraw.Draw(lip).polygon([(x, y + h * .045) for x, y in rim], fill=255)
    canvas.paste((58, 42, 46, 255), (0, 0), lip)
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).polygon(rim, fill=255)
    tm = ImageChops.multiply(m, top.split()[3]); top.putalpha(tm)
    canvas.alpha_composite(top)
    edge = Image.new('L', (W, H), 0); ImageDraw.Draw(edge).line(rim + [rim[0]], fill=255, width=3)
    canvas.paste((92, 120, 40, 255), (0, 0), ImageChops.multiply(edge, Image.new('L', (W, H), 255)).point(lambda v: v // 2))
    bb = canvas.getbbox(); canvas = canvas.crop(bb)
    canvas.thumbnail((360, 520), Image.LANCZOS); canvas.save(out)
    return canvas
# loose pieces of the broken world: small torn patches (a tree, a stone, a lamp) over the same rock root
for k, box in enumerate([(30, 330, 170, 420), (800, 400, 930, 480), (20, 1080, 150, 1160), (820, 1000, 930, 1080), (700, 250, 830, 330), (60, 700, 170, 770)]):
    DISTRICTS[f'rock{k}'] = box
row = []
for i, n in enumerate(DISTRICTS):
    row.append(shard(n, 10 + i, f'/tmp/nb/sh-{n}.png'))
o = Image.new('RGBA', (sum(r.width for r in row) + 20 * len(row), max(r.height for r in row)), (14, 16, 32, 255)); x = 0
for r in row: o.alpha_composite(r, (x, 0)); x += r.width + 20
o.save('/tmp/nb/shards.png')
