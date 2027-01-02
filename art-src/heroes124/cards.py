"""v124: the card pictures of the seven whose weapon needs two hands, repainted in Canva from the old card and the 3D pose, with both hands on it.
cards.py <dir of <hid>.png> [hid ...]   the painter's files, any flat background; the feet stand on one line
Cuts the figure out, writes public/img/v47/h/<hid>.webp and -sm.webp, and moves the hero's
face place in src/castpaint.ts and heroes47/faces.py. The small face pictures f-<hid>.webp
stay as they were: the head is the same and the old ones are sharper; only
yevka, who turned her head, got a new one (cut the square F out of her picture). Then: python3 art-src/avif/make.py v47/h/ , and raise ?v=3 in
src/cards.ts and src/cast.ts.
F: the face in the painter's file: centre x, centre y, side of the square, in pixels."""
import os, re, sys, cv2, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
P = HERE + '/../../'; D = P + 'public/img/v47/h/'
F = dict(hnat=(554, 172, 258), ostap=(556, 352, 250), zoryana=(526, 218, 255), sava=(545, 292, 262), ivo=(540, 146, 258), taras=(538, 226, 230), yevka=(511, 156, 262), stepan=(543, 285, 235), halyna=(542, 172, 225), kael=(561, 232, 250), orysia=(522, 142, 235), vixen=(413, 159, 255))
# the small machine that flies beside three of them (mate-<hid>.webp, from the old cards): its middle in the painter's file, and its size
MATE = dict(sava=(255, 250, .95), ivo=(250, 170, 1.05), taras=(300, 190, 1.35))

SEED = dict(sava=[(881, 480)], hnat=[(808, 507), (289, 480)], ostap=[(403, 640), (773, 350)], zoryana=[(379, 561), (664, 538)], ivo=[(347, 523)], taras=[(257, 685)], stepan=[(470, 1029), (506, 392)], halyna=[(280, 267), (428, 481)], kael=[(445, 248)], orysia=[(791, 672), (400, 660), (795, 687), (859, 787)], vixen=[(519, 460), (476, 840), (322, 809)])  # thin gaps, by hand

# gaps with dark steel round them on the dark ground: only inside these outlines
GAP = dict(vixen=[[(648, 578), (662, 572), (680, 580), (691, 596), (711, 660), (702, 668), (694, 650), (668, 634), (648, 612)], [(580, 640), (600, 650), (614, 656), (628, 656), (645, 666), (662, 682), (650, 690), (636, 691), (620, 686), (604, 676), (594, 662)], [(596, 672), (612, 686), (634, 695), (654, 693), (668, 684), (680, 690), (694, 697), (690, 700), (664, 708), (634, 710), (622, 700), (612, 692), (604, 684)]])
GONE = dict(vixen=[[(606, 662), (622, 668), (650, 674), (663, 684), (655, 695), (636, 698), (618, 692), (608, 680)], [(655, 600), (672, 608), (688, 612), (699, 630), (702, 648), (695, 653), (689, 640), (676, 628)]])  # a thin hose and a cord the cutting left in pieces

EDGE = dict(orysia=36, vixen=36)  # air beside a weapon that would touch the border


def cut(im, seeds=(), gaps=(), gone=()):
    """RGBA. The painter's ground is flat to about 3 levels, and polished steel can be as grey as it: only what is almost
    exactly the ground goes, from the edge of the picture inward and in the gaps under an arm or inside a loop of hose."""
    H, W = im.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); y = y / H - .5; x = x / W - .5; A = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    sure = np.zeros((H, W), bool); m = H // 40; sure[:m] = sure[-m:] = True; sure[:, :m] = sure[:, -m:] = True
    for _ in range(3): c = np.linalg.lstsq(A[sure][::17], im[sure][::17], rcond=None)[0]; d = np.abs(im - A @ c).max(-1); sure = d < 6
    n, lab, st, _ = cv2.connectedComponentsWithStats((cv2.GaussianBlur(d, (0, 0), 1) < 6).astype(np.uint8), connectivity=4)
    e = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); back = np.isin(lab, e[e > 0])
    bg_light = (A @ c).mean() > 100  # on the dark ground (hnat) dark steel would pass for a gap
    # a gap: smooth, colourless, as light as the ground, and it may lie in a little shade
    g = im.mean(-1); sd = np.sqrt(np.maximum(cv2.blur(g * g, (7, 7)) - cv2.blur(g, (7, 7)) ** 2, 0)); flat = (sd < 2) & (im.max(-1) - im.min(-1) < 8) & (d < 20) & ~back
    n, lab, st, _ = cv2.connectedComponentsWithStats(flat.astype(np.uint8))
    for i in range(1, n):
        if bg_light and st[i, 4] > 30 and (lab == i).sum() < H * W / 20:
            it = lab == i; back |= (np.abs(im - np.median(im[it], 0)).max(-1) < 9) & (cv2.dilate(it.astype(np.uint8), np.ones((11, 11))) > 0)
    for sx, sy in seeds:  # a sliver too thin for that: everything joined to the point that is as light as it
        for near in (16, 11):  # on the dark ground a sliver may run into dark steel: then only what is closer to it
            n, lab = cv2.connectedComponents((np.abs(im - im[sy - 1:sy + 2, sx - 1:sx + 2].mean((0, 1))).max(-1) < near).astype(np.uint8) * ~back, connectivity=4); it = lab == lab[sy, sx]
            if bg_light or it.sum() < 4000: break
        print('  sliver', it.sum())
        if lab[sy, sx] and it.sum() < 40000: back |= it
    for g_ in gone: m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(g_, np.int32)], 1); back |= m > 0; d = np.where(m > 0, 0, d).astype(np.float32)
    for g_ in gaps: m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(g_, np.int32)], 1); back |= (m > 0) & (cv2.GaussianBlur(d, (0, 0), .8) < 14)
    if not bg_light: back = (cv2.GaussianBlur((d < 13).astype(np.float32) * cv2.dilate(back.astype(np.uint8), np.ones((5, 5))) , (0, 0), 1.6) > .42) | (cv2.GaussianBlur(back.astype(np.float32), (0, 0), 1.6) > .45)  # a clean line: the grain of the dark ground left teeth
    a = cv2.GaussianBlur(cv2.erode((~back).astype(np.uint8), np.ones((3, 3)), iterations=2).astype(np.float32), (0, 0), 1.1)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8)); a *= cv2.dilate(np.isin(lab, [i for i in range(1, n) if st[i, 4] > H * W * 4e-4]).astype(np.uint8), np.ones((7, 7)))
    col = np.clip((im - A @ c * (1 - a[..., None])) / np.maximum(a[..., None], .05), 0, 255); return np.dstack([col, a * 255]).astype(np.uint8)


def put(k, src):
    im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); a = cut(im, SEED.get(k, ()), GAP.get(k, ()), GONE.get(k, ()))
    if k in MATE:
        x, y, z = MATE[k]; m = Image.open(f'{HERE}/mate-{k}.webp').convert('RGBA'); m = m.resize((round(m.width * z), round(m.height * z)), Image.LANCZOS); t = Image.fromarray(a); t.alpha_composite(m, (x - m.width // 2, y - m.height // 2)); a = np.asarray(t)
    ys, xs = np.where(a[..., 3] > 40); y0, y1 = ys.min(), ys.max() + 1; H = y1 - y0
    foot = np.where((a[y1 - int(H * .12):y1, :, 3] > 40).any(0))[0]; cx = int(round((foot.min() + foot.max()) / 2)); half = max(cx - xs.min(), xs.max() + 1 - cx) + EDGE.get(k, 2)
    pic = Image.fromarray(np.pad(a, ((0, 0), (300, 300), (0, 0)))); xs = xs + 300; cx += 300; big = pic.crop((cx - half, y0, cx + half, y1)); q = 1180 / H; big = big.resize((round(big.width * q), round(H * q)), Image.LANCZOS)
    b = pic.crop((xs.min(), y0, xs.max() + 1, y1)); fw = max(b.width + EDGE.get(k, 0) * 2, round(H * .75)); off = (fw - b.width) // 2; t = Image.new('RGBA', (fw, H)); t.paste(b, (off, 0)); sm = t.resize((round(fw * 560 / H), 560), Image.LANCZOS)
    big.save(f'{D}{k}.webp', quality=90, alpha_quality=92, method=6); sm.save(f'{D}{k}-sm.webp', quality=86, alpha_quality=90, method=6)
    x, y, s = F[k]; x += 300
    v = [(x - cx + half) / (2 * half), (y - y0) / H, s / H, (x - xs.min() + off) / fw, (y - y0) / H, s / H]
    swap(P + 'src/castpaint.ts', r'\b%s: \[[^\]]+\]' % k, f"{k}: [{', '.join(str(round(float(n), 3)) for n in v)}]"); z = 320 / fw
    swap(HERE + '/../heroes47/faces.py', r'\b%s=\([^)]+\)' % k, f'{k}=({round((x - xs.min() + off) * z)},{round((y - y0) * z)},{round(s * z)})'); print(k, big.size, sm.size, [round(float(n), 3) for n in v])


def swap(f, was, now):
    t = open(f).read(); t, n = re.subn(was, now, t, count=1); assert n; open(f, 'w').write(t)


if __name__ == '__main__':
    for k in sys.argv[2:] or F: put(k, f'{sys.argv[1]}/{k}.png')
