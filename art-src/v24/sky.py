import numpy as np, random
from PIL import Image, ImageFilter, ImageEnhance
rng = np.random.default_rng(11)
def fbm(w, h, oct=5):
    out = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(oct):
        s = 2 ** (o + 2); n = rng.random((max(2, int(s * h / w)), max(2, int(s)))).astype(np.float32) if w >= h else rng.random((max(2, int(s)), max(2, int(s * w / h)))).astype(np.float32)
        n = np.array(Image.fromarray((n * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
        out += n * amp; tot += amp; amp *= 0.55
    return out / tot
def sky(W, H, name, seed):
    global rng; rng = np.random.default_rng(seed)
    w, h = W // 4, H // 4
    y = np.linspace(0, 1, h)[:, None]; x = np.linspace(0, 1, w)[None, :]
    base = np.zeros((h, w, 3), np.float32)
    base[:] = np.array([12, 14, 30], np.float32)
    n1 = fbm(w, h); n2 = fbm(w, h); n3 = fbm(w, h, 6)
    # a violet cloud band and a teal one, lit toward the centre where the player's shard floats
    glow = np.exp(-(((x - .5) / .45) ** 2 + ((y - .52) / .38) ** 2))
    vio = np.clip((n1 - .42) * 2.4, 0, 1) * (.35 + .65 * glow)
    tea = np.clip((n2 - .5) * 2.6, 0, 1) * (.25 + .5 * (1 - glow))
    base += vio[..., None] * np.array([95, 55, 150]) + tea[..., None] * np.array([20, 80, 95])
    base += (np.clip(n3 - .55, 0, 1) * 2)[..., None] * np.array([60, 40, 90])
    base += glow[..., None] * np.array([28, 22, 52])
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    a = np.array(img).astype(np.float32)
    # stars: many faint, a few bright with a soft halo
    for k in range(int(W * H / 2600)):
        sx, sy = rng.integers(0, W), rng.integers(0, H); b = rng.random() ** 3
        a[sy, sx] = np.minimum(255, a[sy, sx] + 120 + 135 * b)
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    halo = Image.new('RGB', (W, H)); ha = np.zeros((H, W, 3), np.float32)
    for k in range(int(W * H / 60000)):
        sx, sy = rng.integers(0, W), rng.integers(0, H); ha[sy, sx] = (255, 240, 255)
    halo = Image.fromarray(ha.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))
    img = Image.fromarray(np.clip(np.array(img, np.float32) + np.array(halo, np.float32) * 6, 0, 255).astype(np.uint8))
    # far broken land: dim, blurred silhouettes of island pieces drifting in the haze
    base = img.convert('RGBA')
    for k, f in enumerate(['grow-0', 'rift-0', 'grow-1', 'rift-0', 'grow-0']):
        isl = Image.open(f'/tmp/nb/{f}.png').convert('RGBA'); s = rng.uniform(.05, .1) * min(W, H) / isl.width
        isl = isl.resize((int(isl.width * s), int(isl.height * s)))
        if rng.random() < .5: isl = isl.transpose(Image.FLIP_LEFT_RIGHT)
        r, g, b, al = isl.split(); dark = Image.merge('RGBA', (r.point(lambda v: v * .12 + 22), g.point(lambda v: v * .1 + 18), b.point(lambda v: v * .16 + 44), al.point(lambda v: v * .7)))
        dark = dark.filter(ImageFilter.GaussianBlur(1.6))
        px, py = int(rng.uniform(.02, .85) * W), int(rng.uniform(.05, .85) * H)
        base.alpha_composite(dark, (px, py))
    base.convert('RGB').save(f'/tmp/nb/{name}.webp', quality=86)
sky(1080, 1920, 'astral-tall', 3); sky(1920, 1080, 'astral-wide', 5)
