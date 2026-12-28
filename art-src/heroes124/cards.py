"""v124: the card pictures of the seven whose weapon needs two hands, repainted in Canva from the old card and the 3D pose, with both hands on it.
cards.py <dir of <hid>.png> [hid ...]   the painter's files, any flat background; the feet stand on one line
Cuts the figure out (heroes47/key), writes public/img/v47/h/<hid>.webp and -sm.webp, and moves the hero's
face place in src/castpaint.ts and heroes47/faces.py. The small face pictures f-<hid>.webp
stay as they were: the head is the same and the old ones are sharper; only
yevka, who turned her head, got a new one (cut the square F out of her picture). Then: python3 art-src/avif/make.py v47/h/ , and raise ?v=3 in
src/cards.ts and src/cast.ts.
F: the face in the painter's file: centre x, centre y, side of the square, in pixels."""
import os, re, sys, cv2, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../icons44')
from key import key
P = HERE + '/../../'; D = P + 'public/img/v47/h/'
F = dict(hnat=(554, 172, 258), ostap=(556, 352, 250), zoryana=(526, 218, 255), sava=(545, 292, 262), ivo=(540, 146, 258), taras=(538, 226, 230), yevka=(511, 156, 262))
# the small machine that flies beside three of them (mate-<hid>.webp, from the old cards): its middle in the painter's file, and its size
MATE = dict(sava=(255, 250, .95), ivo=(250, 170, 1.05), taras=(300, 190, 1.35))


def cut(im):
    """RGBA. Besides the ground around the figure, the ground seen through it: under an arm, inside a loop of hose."""
    a = key(im); bg = np.median(im[a[..., 3] == 0], 0); d = cv2.GaussianBlur(np.abs(im - bg).max(-1), (0, 0), .8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(((d < 9) & (a[..., 3] > 0)).astype(np.uint8), connectivity=4); hole = np.zeros(d.shape, np.uint8)
    for i in range(1, n):
        if st[i, 4] > 60 and np.std(im[lab == i].mean(-1)) < 4: hole[lab == i] = 1
    soft = cv2.GaussianBlur(cv2.dilate(hole, np.ones((5, 5))).astype(np.float32), (0, 0), .9); a[..., 3] = (a[..., 3] * (1 - soft)).astype(np.uint8); return a


def put(k, src):
    im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); a = cut(im)
    if k in MATE:
        x, y, z = MATE[k]; m = Image.open(f'{HERE}/mate-{k}.webp').convert('RGBA'); m = m.resize((round(m.width * z), round(m.height * z)), Image.LANCZOS); t = Image.fromarray(a); t.alpha_composite(m, (x - m.width // 2, y - m.height // 2)); a = np.asarray(t)
    ys, xs = np.where(a[..., 3] > 40); y0, y1 = ys.min(), ys.max() + 1; H = y1 - y0
    foot = np.where((a[y1 - int(H * .12):y1, :, 3] > 40).any(0))[0]; cx = int(round((foot.min() + foot.max()) / 2)); half = max(cx - xs.min(), xs.max() + 1 - cx) + 2
    pic = Image.fromarray(a); big = pic.crop((cx - half, y0, cx + half, y1)); q = 1180 / H; big = big.resize((round(big.width * q), round(H * q)), Image.LANCZOS)
    b = pic.crop((xs.min(), y0, xs.max() + 1, y1)); fw = max(b.width, round(H * .75)); off = (fw - b.width) // 2; t = Image.new('RGBA', (fw, H)); t.paste(b, (off, 0)); sm = t.resize((round(fw * 560 / H), 560), Image.LANCZOS)
    big.save(f'{D}{k}.webp', quality=90, alpha_quality=92, method=6); sm.save(f'{D}{k}-sm.webp', quality=86, alpha_quality=90, method=6)
    x, y, s = F[k]
    v = [(x - cx + half) / (2 * half), (y - y0) / H, s / H, (x - xs.min() + off) / fw, (y - y0) / H, s / H]
    swap(P + 'src/castpaint.ts', r'\b%s: \[[^\]]+\]' % k, f"{k}: [{', '.join(str(round(float(n), 3)) for n in v)}]"); z = 320 / fw
    swap(HERE + '/../heroes47/faces.py', r'\b%s=\([^)]+\)' % k, f'{k}=({round((x - xs.min() + off) * z)},{round((y - y0) * z)},{round(s * z)})'); print(k, big.size, sm.size, [round(float(n), 3) for n in v])


def swap(f, was, now):
    t = open(f).read(); t, n = re.subn(was, now, t, count=1); assert n; open(f, 'w').write(t)


if __name__ == '__main__':
    for k in sys.argv[2:] or F: put(k, f'{sys.argv[1]}/{k}.png')
