"""Three painted heroes on flat grey -> one cutout each, all standing on one line.
cut.py <picture.png> <public/img/v60/h> <left> <middle> <right> [raw folder]     needs opencv, numpy, pillow
The ink outline of a figure stops the background. What the background reaches is unmixed from the grey: glows, sparks and
smoke keep their colour with a soft alpha, the painted floor shadow goes (the game draws its own).
Files per hero, as in heroes47/cut.py: <id>.webp, soles on the bottom edge and feet centred; <id>-sm.webp, 560 px, 3:4."""
import os, sys, cv2, numpy as np
from PIL import Image

# loose bits further than this from the figure (in quarter pixels) belong to a neighbour
NEAR = dict(yarko=20, kit=20, kael=20)

# grey cloth or feathers that look just like the background: these shapes stay whole (x and y in shares of the sheet)
KEEP = dict(bila=[[(.727, .355), (.764, .345), (.77, .49), (.751, .56), (.748, .615), (.754, .70), (.743, .69), (.732, .765), (.717, .70), (.706, .60), (.709, .50), (.717, .42)],
    [(.774, .56), (.813, .555), (.811, .65), (.793, .678), (.779, .64)], [(.798, .68), (.827, .68), (.843, .74), (.843, .785), (.827, .765), (.806, .715)],
    [(.846, .385), (.895, .39), (.901, .48), (.919, .52), (.937, .59), (.954, .67), (.935, .795), (.922, .70), (.908, .65), (.899, .69), (.885, .722), (.866, .66), (.86, .60), (.854, .50)]])

# the same for a dull plate inside a figure: left, top, right, bottom in shares of the finished cutout
FILL = {'wren': [(0.362, 0.191, 0.422, 0.238)], 'tor': [(0.139, 0.378, 0.181, 0.447), (0.821, 0.443, 0.872, 0.503)], 'marta': [(0.455, 0.281, 0.541, 0.328), (0.528, 0.443, 0.639, 0.512)], 'myron': [(0.34, 0.757, 0.408, 0.872), (0.677, 0.786, 0.763, 0.897)],
    'zina': [(.475, .57, .565, .835)], 'iryna': [(.65, .165, .80, .228), (.64, .228, .87, .38), (.64, .38, .87, .56), (.44, .32, .475, .375), (.64, .80, .675, .85), (.098, .653, .115, .682), (.082, .672, .10, .692), (.056, .698, .08, .712), (.05, .71, .068, .725)],
    'stepan': [(.73, .345, .81, .48)], 'vovk': [(.25, .305, .29, .345)], 'orysia': [(.43, .025, .51, .075)], 'ivo': [(.76, .36, .80, .395), (.645, .81, .685, .875)],
    'vira': []}

# grey steel the key ate from the edge: inside this box small gaps in the figure (up to the size in pixels) are closed with the painting itself
CLOSE = {'vira': [(.40, .55, .60, 1, 37)], 'iryna': [(.70, .08, .93, .64, 61)]}

# a lamp's beam cut by the frame: the painted one is taken off inside the shape and a clean soft one is drawn: lamp x, y, reach and half width at the end, in heights
BEAM = {'mykyta': ([(.711, 0), (1, 0), (1, .21), (.745, .21), (.737, .143), (.72, .124), (.711, .112)], (.695, .07, .31, .105))}

# a neighbour's light behind a sharp edge: inside the box only what is nearly solid stays
HARD = {'oles': [(0, .22, .19, .42)]}

# a neighbour's light or a cut beam: inside these shapes the picture fades from left to right between two strengths
WIPE = {'oles': [(0, .22, .088, .42, 0, 0)]}

def surface(im):
    H, W = im.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); y = y / H - .5; x = x / W - .5
    A = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1); sure = np.zeros((H, W), bool); m = H // 40; sure[:m] = sure[-m:] = True; sure[:, :m] = sure[:, -m:] = True
    for _ in range(4):
        c = np.linalg.lstsq(A[sure][::17], im[sure][::17], rcond=None)[0]; bg = A @ c; sure = np.abs(im - bg).max(-1) < 7
    return bg

def key(im, names):
    H, W = im.shape[:2]; bg = surface(im); s = cv2.GaussianBlur(im, (0, 0), 1.0); diff = s - bg; d = np.abs(diff).max(-1)
    gx = cv2.Sobel(s, cv2.CV_32F, 1, 0, ksize=3) / 8; gy = cv2.Sobel(s, cv2.CV_32F, 0, 1, ksize=3) / 8; g = np.sqrt((gx ** 2 + gy ** 2).max(-1))
    chroma = np.ptp(diff, -1); y = np.arange(H)[:, None]
    shade = (diff.max(-1) < 4) & (diff.min(-1) > -62) & (chroma < 13) & (g < 5) & (y > H * .84)      # the floor shadow
    glow = (diff.max(-1) > 5) & (g < 7) & (d < 95) & (diff.min(-1) > -75)                             # light and smoke in the air
    soot = (diff.max(-1) < 6) & (diff.min(-1) > -60) & (chroma < 13) & (g < 4.5) & (y < H * .2)               # dark smoke over a chimney
    air = (d < 12) | shade | glow | soot; air = cv2.morphologyEx(air.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(air, connectivity=4); rim = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); out = np.isin(lab, rim[rim > 0])
    # grey seen through the figure: between arm and body, behind a bowstring
    flat = cv2.morphologyEx(((d < 26) & (g < 3.2)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(flat, connectivity=4)
    holes = np.zeros((H, W), np.uint8)
    for i in range(1, n):
        if st[i, 4] > 150:
            x0, y0, w, h = st[i, :4]; box = np.s_[y0:y0 + h, x0:x0 + w]; q = lab[box] == i; low = y0 + h / 2 > H * .84
            if not out[box][q].any() and np.median(d[box][q]) < (20 if low else 24) and g[box][q].mean() < 1.5 and np.median(chroma[box][q]) < 26: holes[box] |= q
    out |= (cv2.dilate(holes, np.ones((9, 9), np.uint8)) > 0) & ((air > 0) | (d < 26)) & (g < 9)
    for name in names:
        for q in KEEP.get(name, []): m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32(np.float32(q) * [W, H])], 1); out &= m == 0
    body = ~out; solid = cv2.GaussianBlur(cv2.erode(body.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.0)
    e = im - bg; soft = np.maximum(np.maximum(e, 0) / (255 - bg), 0).max(-1); soft = np.clip((soft - .035) / .965, 0, 1); soft[shade | soot | (d < 5)] = 0; soft = cv2.GaussianBlur(soft, (0, 0), 1.2)
    a = np.maximum(solid, np.where(out, soft, 0)); col = np.clip((im - bg * (1 - a[..., None])) / np.maximum(a[..., None], .04), 0, 255)
    return np.dstack([col, a * 255]).astype(np.uint8), body

def split(body, a):
    """Which hero owns which pixel: the three big figures, then everything loose goes to the nearest one."""
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(body.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))); big = sorted(sorted(range(1, n), key=lambda i: -st[i, 4])[:N], key=lambda i: st[i, 0] + st[i, 2] / 2)
    dist = np.stack([cv2.resize(cv2.distanceTransform(cv2.resize((lab != i).astype(np.uint8), None, fx=.25, fy=.25, interpolation=cv2.INTER_NEAREST), cv2.DIST_L2, 5), (body.shape[1], body.shape[0])) for i in big]); own = dist.argmin(0)
    print([tuple(st[i]) for i in big]); return [((own == k) & (dist[k] < NEAR.get(names[k], 9e9)), lab == i) for k, i in enumerate(big)]

if __name__ == '__main__':
    src, dst, *names = sys.argv[1:]; N = len(names); os.makedirs(dst, exist_ok=True)
    im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); rgba, body = key(im, names)
    for name, (own, core) in zip(names, split(body, rgba)):
        if name == '-': continue
        a = rgba.copy(); a[~own] = 0; m = a[..., 3] > 24; m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
        ys, xs = np.where(m); y0 = ys.min(); y1 = np.where(core)[0].max() + 1; H = y1 - y0; foot = np.where(core[y1 - int(H * .1):y1].any(0))[0]; cx = (foot.min() + foot.max()) / 2
        half = int(np.ceil(max(cx - xs.min(), xs.max() + 1 - cx))) + 2; W = half * 2; out = np.zeros((H, W, 4), np.uint8); x0 = int(round(cx)) - half; s0, s1 = max(0, x0), min(a.shape[1], x0 + W); out[:, s0 - x0:s1 - x0] = a[y0:y1, s0:s1]
        for q in FILL.get(name, []):
            b = np.s_[int(q[1] * H):int(q[3] * H), int(q[0] * W):int(q[2] * W)]; out[b][..., :3] = im[y0:y1][b[0], x0 + b[1].start:x0 + b[1].stop]; out[b][..., 3] = 255
        for q in CLOSE.get(name, []):
            b = np.s_[int(q[1] * H):int(q[3] * H), int(q[0] * W):int(q[2] * W)]; m = (out[b][..., 3] > 200).astype(np.uint8); p = q[4]; full = cv2.morphologyEx(cv2.copyMakeBorder(m, p, p, p, p, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (p, p)))[p:-p, p:-p]
            soft = cv2.GaussianBlur(full.astype(np.float32), (0, 0), 1.0); new = (full > 0) & (m == 0) & (cv2.dilate(cv2.morphologyEx((np.abs(im - surface(im)).max(-1) > 8).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((5, 5), np.uint8))[y0:y1][b[0], x0 + b[1].start:x0 + b[1].stop] > 0); out[b][..., :3][new] = im[y0:y1][b[0], x0 + b[1].start:x0 + b[1].stop][new]; out[b][..., 3] = np.maximum(out[b][..., 3], np.where(new, soft * 255, 0))
        for q in WIPE.get(name, []):
            b = np.s_[int(q[1] * H):int(q[3] * H), int(q[0] * W):int(q[2] * W)]; out[b][..., 3] = out[b][..., 3] * np.linspace(q[4], q[5], b[1].stop - b[1].start)
        for q in HARD.get(name, []):
            b = np.s_[int(q[1] * H):int(q[3] * H), int(q[0] * W):int(q[2] * W)]; out[b][..., 3] = np.clip((out[b][..., 3].astype(np.float32) - 150) * 255 / 105, 0, 255)
        near = np.minimum.outer(np.arange(H), np.full(W, H)); xx = np.arange(W); used = np.where((out[..., 3] > 8).any(0))[0]; near = np.minimum(near, np.minimum(xx - used.min(), used.max() - xx)[None])
        loose = np.zeros((H, W), bool); loose[:, s0 - x0:s1 - x0] = ~core[y0:y1, s0:s1]; loose &= out[..., 3] < 255; fade = np.clip(near / 60, 0, 1); out[..., 3] = np.where(loose, out[..., 3] * fade, out[..., 3])      # a beam or smoke ends softly, not at the frame
        if name in BEAM:
            shape, (lx, ly, reach, half_w) = BEAM[name]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); dx = (xx - lx * W) / (reach * H); dy = np.abs(yy - ly * H) / H
            gone = np.zeros((H, W), np.uint8); cv2.fillPoly(gone, [np.int32(np.float32(shape) * [W, H])], 1); out[gone > 0, 3] = 0
            wide = .035 + (half_w - .035) * np.clip(dx, 0, 1); beam = np.where((dx > 0) & (dx < 1), .62 * (1 - np.clip(dx, 0, 1)) ** 1.6 * np.clip(1 - dy / wide, 0, 1) ** .8, 0) * np.clip(dx * 12, 0, 1) + .5 * np.exp(-((xx - lx * W) ** 2 + (yy - ly * H) ** 2) / (.045 * H) ** 2) * np.clip(dx * 8, 0, 1)
            a0 = out[..., 3:].astype(np.float32) / 255; g0 = (beam * (1 - a0[..., 0]))[..., None]; al = a0 + g0; out = np.dstack([(out[..., :3] * a0 + np.float32([255, 208, 134]) * g0) / np.maximum(al, .004), al * 255]).clip(0, 255).astype(np.uint8)
        i = Image.fromarray(out); k = min(1, 1180 / H); i = i.resize((round(W * k), round(H * k)), Image.LANCZOS) if k < 1 else i; i.save(f'{dst}/{name}.webp', quality=88, alpha_quality=92, method=5)
        b = i.crop(i.getbbox()); fw = max(b.width, round(b.height * .75)); t = Image.new('RGBA', (fw, b.height)); t.paste(b, ((fw - b.width) // 2, 0)); t.resize((round(fw * 560 / b.height), 560), Image.LANCZOS).save(f'{dst}/{name}-sm.webp', quality=84, alpha_quality=90, method=5)
        print(name, i.size, H, os.path.getsize(f'{dst}/{name}.webp') // 1024, 'K')
