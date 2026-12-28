"""Lays painted sheets back on the foes. views.html draws five straight views of a figure, a picture model repaints the
sheet, and this script lines every view up with the figure again and works out which view each corner of it can see.

  python3 paint.py <folder with <art>.png> [art ...]

Out: public/img/v49/foe-<art>.webp (and -s for phones), public/models/foes/skin.bin: for every corner of every figure, in the
order of foes.json, how much it takes from the front, left, back, right and top view (5 bytes) and the colour to use where
no view reaches (3 bytes). A foe without a sheet keeps zeros and its old colours."""
import json, os, struct, sys
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); FOES = os.path.join(ROOT, 'public/models/foes'); OUT = os.path.join(ROOT, 'public/img/v49')
C = int(os.environ.get('CELL', 512)) # 1024 only for a picture of a figure, see portrait3d.cjs
# view direction, right and up of the picture
VIEWS = [((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((1, 0, 0), (0, 0, -1), (0, 1, 0)), ((0, 0, -1), (-1, 0, 0), (0, 1, 0)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (1, 0, 0), (0, 0, -1))]
meta = json.load(open(f'{FOES}/foes.json'))['foes']; raw = open(f'{HERE}/../foes/whole/foes.bin', 'rb').read(); cams = json.load(open(f'{HERE}/views.json'))

def geo(r):
    n = r['v']; a = np.frombuffer(raw, np.dtype([('p', '<i2', 3), ('n', 'i1', 3), ('c', 'u1', 3), ('m', 'u1'), ('b', 'u1')]), n, r['o'])
    return a['p'] / 2000.0, a['n'] / 127.0, a['c'].copy(), a['m'].copy(), np.frombuffer(raw, '<u2', r['i'], r['o'] + n * 14).reshape(-1, 3).astype(int)

def project(p, cam, k):
    v, r, u = (np.array(x, float) for x in VIEWS[k]); q = p - np.array(cam['c'])
    return np.stack([(q @ r / cam['R'] * .5 + .5) * C, (.5 - q @ u / cam['R'] * .5) * C, q @ v], 1)

def depth(s, tri):
    z = np.full((C, C), -9.0, np.float32)
    for t in tri:
        a, b, c = s[t]; x0, x1 = int(max(0, min(a[0], b[0], c[0]))), int(min(C - 1, max(a[0], b[0], c[0]) + 1)); y0, y1 = int(max(0, min(a[1], b[1], c[1]))), int(min(C - 1, max(a[1], b[1], c[1]) + 1))
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-6 or x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; w0 = 1 - w1 - w2
        i = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02); Z = w0 * a[2] + w1 * b[2] + w2 * c[2]; q = z[y0:y1 + 1, x0:x1 + 1]; q[i] = np.maximum(q[i], Z[i])
    return z

def ink(cell, mask=None):
    """What is figure and what is the plain backdrop."""
    lab = cv2.cvtColor(cell, cv2.COLOR_BGR2LAB).astype(np.float32); edge = np.concatenate([lab[:6].reshape(-1, 3), lab[-6:].reshape(-1, 3), lab[:, :6].reshape(-1, 3), lab[:, -6:].reshape(-1, 3)]); bg = np.median(edge, 0)
    m = (np.linalg.norm((lab - bg) * [.8, 1.2, 1.2], axis=2) > 13).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); near = np.ones(m.shape, np.uint8) if mask is None else cv2.dilate(mask, np.ones((25, 25), np.uint8)); n, l, st, _ = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        if st[i, 4] < 60 or (l[near > 0] == i).sum() < .5 * st[i, 4]: m[l == i] = 0 # a speck, or a foot of the picture above
    return m

def box(m): y, x = np.where(m > 0); return x.min(), y.min(), x.max() + 1, y.max() + 1
soft = lambda m: np.clip(cv2.distanceTransform(m, cv2.DIST_L2, 3) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 3), -24, 24)
grid = np.stack(np.meshgrid(np.arange(C), np.arange(C)), 2).astype(np.float32)

CALM = range(22, 28) # v133: painted right over the views, so they need only a small push, and two figures shared a sheet, so their fine lines are drawn out again
def crisp(im):
    f = im.astype(np.float32); f += 1.1 * (f - cv2.GaussianBlur(f, (0, 0), 1.1)) + .35 * (f - cv2.GaussianBlur(f, (0, 0), 5)); return np.clip(f, 0, 255).astype(np.uint8)

def line_up(cell, ref, mask, calm=False):
    """The painted cell moved so that its outline and its inner lines fall on the figure's."""
    m = ink(cell, mask); a, b = box(m), box(mask); sx, sy = (a[2] - a[0]) / (b[2] - b[0]), (a[3] - a[1]) / (b[3] - b[1])
    if not (.8 < sx < 1.25 and .8 < sy < 1.25): print('   far off', round(sx, 2), round(sy, 2)); sx = np.clip(sx, .8, 1.25); sy = np.clip(sy, .8, 1.25)
    M = np.array([[sx, 0, a[0] - b[0] * sx], [0, sy, a[1] - b[1] * sy]], np.float32); f = cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP
    cell, m = cv2.warpAffine(cell, M, (C, C), flags=f, borderMode=cv2.BORDER_REPLICATE), cv2.warpAffine(m, M, (C, C), flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP)
    look = lambda im, k: np.clip((soft(k) + 24) * 3.6 + (cv2.GaussianBlur(cv2.createCLAHE(3, (4, 4)).apply(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)), (0, 0), 1.6).astype(np.float32) - 128) * .3 * k, 0, 255).astype(np.uint8)
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1); fl = cv2.GaussianBlur(dis.calc(look(ref, mask), look(cell, m), None), (0, 0), 5); fl = np.clip(cv2.GaussianBlur(fl, (0, 0), 14), -7, 7) if calm else np.clip(fl, -22, 22)
    g = grid + fl; cell = cv2.remap(cell, g[..., 0], g[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); m = cv2.remap(m, g[..., 0], g[..., 1], cv2.INTER_NEAREST)
    return cell, m, (m & mask).sum() / max(1, (m | mask).sum())

def bleed(cell, m):
    """The figure's own colours run out past its outline, so no backdrop shows at an edge."""
    m = cv2.erode(m, np.ones((3, 3), np.uint8), iterations=2); _, l = cv2.distanceTransformWithLabels(1 - m, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    y, x = np.where(m > 0); lut = np.zeros((l.max() + 1, 2), int); lut[l[y, x]] = np.stack([y, x], 1); s = lut[l]; o = cell[s[..., 0], s[..., 1]]; far = cv2.GaussianBlur(o, (0, 0), 3); return np.where((m > 0)[..., None], cell, far)

def apart(im, ref):
    """A sheet whose views were all moved about: each one found again and put back in its own cell."""
    m = ink(im); n, l, st, cen = cv2.connectedComponentsWithStats(m); rm = ink(ref); at = [(k % 3 * C, k // 3 * C) for k in range(6)]; bs = [box(rm[y:y + C, x:x + C]) for x, y in at]
    mid = np.array([[x + (b[0] + b[2]) / 2, y + (b[1] + b[3]) / 2] for (x, y), b in zip(at, bs)]); own = [int(np.linalg.norm(mid - c, axis=1).argmin()) for c in cen]; out = np.zeros_like(im); out[:] = np.median(im[:8].reshape(-1, 3), 0)
    for k in range(5):
        a, b = box(np.isin(l, [i for i in range(1, n) if own[i] == k]) & (m > 0)), bs[k]; sx, sy = (a[2] - a[0]) / (b[2] - b[0]), (a[3] - a[1]) / (b[3] - b[1]); x, y = at[k]
        out[y:y + C, x:x + C] = cv2.warpAffine(im, np.array([[sx, 0, a[0] - b[0] * sx], [0, sy, a[1] - b[1] * sy]], np.float32), (C, C), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    return out

# Kinds that came out too alike, or too much like the stone round them. (which pixels, colour they are multiplied by), as RGB
STEEL = lambda h, s, v: np.clip((.30 - s) / .12, 0, 1)
RED = lambda h, s, v: np.clip((s - .45) / .15, 0, 1) * ((h < 14) | (h > 168))
YELLOW = lambda h, s, v: np.clip((s - .5) / .15, 0, 1) * ((h > 15) & (h < 32))
TINT = {2: (STEEL, (.62, .64, .72)), 11: (STEEL, (.78, .50, .44)), 17: (STEEL, (1.0, .90, .70)), 36: (lambda h, s, v: np.ones_like(s), (.74, .67, .60)), 34: (RED, (.62, .50, .52)), 16: (YELLOW, (.72, .66, .62))}
def tint(art, im):
    if art not in TINT: return im
    which, mul = TINT[art]; hsv = cv2.cvtColor(np.clip(im, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV); k = which(hsv[..., 0].astype(int), hsv[..., 1] / 255.0, hsv[..., 2] / 255.0)[..., None]
    return im * (1 - k + k * np.array(mul[::-1]))

OWN = {23: 1., 25: .85, 26: .95, 27: .9} # how much of its built colour a part keeps where the paint does not say otherwise
lift_own = lambda new, col, k: new * (1 - k) + col[:, ::-1].astype(float) * k

APART = {27: ('foreL', 'foreR')} # v156: parts that hang before another part keep the colours they were built in, or both would carry the same picture
def skin(r, sheet):
    p, nrm, col, mat, tri = geo(r); cam = cams[str(r['art'])]; ref = cv2.imread(f"{HERE}/views/{r['art']}.jpg"); im = cv2.resize(sheet, (C * 3, C * 2), interpolation=cv2.INTER_AREA if sheet.shape[1] > C * 3 else cv2.INTER_CUBIC)
    if r['art'] in CALM: im = crisp(im)
    a, b = box(ink(im)), box(ink(ref)); sx, sy = (a[2] - a[0]) / (b[2] - b[0]), (a[3] - a[1]) / (b[3] - b[1]) # the whole sheet first: some come back moved or grown
    if .85 < sx < 1.18 and .85 < sy < 1.18: im = cv2.warpAffine(im, np.array([[sx, 0, a[0] - b[0] * sx], [0, sy, a[1] - b[1] * sy]], np.float32), (C * 3, C * 2), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    else: im = apart(im, ref)
    out = np.zeros_like(im); W = np.zeros((len(p), 5)); smp = np.zeros((len(p), 5, 3)); fits = []
    cen = np.zeros_like(p); cnt = np.zeros(len(p)); mid = p[tri].mean(1)
    for j in range(3): np.add.at(cen, tri[:, j], mid); np.add.at(cnt, tri[:, j], 1)
    inn = p + (cen / np.maximum(cnt, 1)[:, None] - p) * .25
    for k in range(5):
        y, x = k // 3 * C, k % 3 * C; s = project(p, cam, k); z = depth(s, tri); mask = (z > -8).astype(np.uint8)
        c, m, fit = line_up(im[y:y + C, x:x + C], ref[y:y + C, x:x + C], mask, r['art'] in CALM); fits.append(round(float(fit), 2)); c = bleed(c, m & mask); out[y:y + C, x:x + C] = c
        q = project(inn, cam, k); X, Y = np.clip(q[:, 0].astype(int), 0, C - 1), np.clip(q[:, 1].astype(int), 0, C - 1); see = z[Y, X] - q[:, 2] < .03 * cam['R'] * 2
        W[:, k] = np.maximum(0, nrm @ np.array(VIEWS[k][0]) - .12) ** 2.5 * see; smp[:, k] = c[Y, X]
    if r['art'] in APART:
        rec = np.frombuffer(raw, np.dtype([('q', 'V13'), ('b', 'u1')]), r['v'], r['o']); W[np.isin(rec['b'], [i for i, b in enumerate(r['bones']) if b[0] in APART[r['art']]])] = 0
    # the colour where no view reaches: what the same paint became where it can be seen
    t = W.sum(1); full = t > .05; w = W / np.maximum(t, 1e-6)[:, None]; seen = (smp * w[..., None]).sum(1); key = (col.astype(int) // 12 * [10000, 100, 1]).sum(1) + mat.astype(int) * 1000000; new = np.zeros((len(p), 3)); every = np.median(seen[full], 0)
    for g in np.unique(key):
        i = key == g; j = i & full
        if j.sum() >= 4: new[i] = np.median(seen[j], 0); continue
        d = np.linalg.norm(col[full].astype(int) - col[i][0].astype(int), axis=1); near = d < 60; new[i] = np.median(seen[full][near], 0) if near.sum() > 8 else every
    own = r['art'] in CALM; new = lift_own(new, col, OWN.get(r['art'], .55)) if own else new   # v135: a new guardian's part keeps the colour it was built in; the shader holds the paint to it
    k = np.clip(t / .12, 0, 1); W = w * k[:, None]; print(r['art'], r['name'], 'fit', fits, 'seen', round(float(full.mean()), 2))
    # every figure about as bright as the main guardian, so none sinks into a dark floor
    lum = np.median(seen[full].mean(1)) / 255; g = np.clip(np.log(.36) / np.log(np.clip(lum, .05, .9)), .86 if r['art'] in CALM else .74, 1.1); lift = lambda a: np.clip(a * np.power(np.clip(a.mean(-1, keepdims=True) / 255.0, .02, 1), g - 1), 0, 255); print('   brightness', round(float(lum), 2), 'gamma', round(float(g), 2))
    return tint(r['art'], lift(out)).astype(np.uint8), np.concatenate([np.round(W * 255), tint(r['art'], lift(new)[None])[0][:, ::-1]], 1).astype(np.uint8)

if __name__ == '__main__':
    src = sys.argv[1]; only = {int(a) for a in sys.argv[2:]}; os.makedirs(OUT, exist_ok=True); path = f'{HERE}/../foes/whole/skin.bin'; total = sum(r['v'] for r in meta)
    old = np.fromfile(path, np.uint8).reshape(-1, 8).copy() if os.path.exists(path) else np.zeros((total, 8), np.uint8); at = 0
    for r in meta:
        f = f"{src}/{r['art']}.png"
        if os.path.exists(f) and (not only or r['art'] in only):
            out, w = skin(r, cv2.imread(f)); old[at:at + r['v']] = w; out[C:, C * 2:] = 24
            cv2.imwrite(f"{OUT}/foe-{r['art']}.webp", out, [cv2.IMWRITE_WEBP_QUALITY, 86]); cv2.imwrite(f"{OUT}/foe-{r['art']}-s.webp", cv2.resize(out, (960, 640), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84])
        at += r['v']
    old.tofile(path)
