"""python3 portraits.py <folder with A.png, B.png, C.png>: the three-quarter look on each painted sheet, cut from its grey ground, is the
guardian's picture: public/img/v57/guard-<name>.webp for the clan and public/img/v128/foe-<art>.webp for the fall sheet. A sheet holds two figures, one above the other."""
import os, sys; import cv2, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/img'); os.makedirs(f'{ROOT}/v128', exist_ok=True)
SHEETS = {'A': ((22, 'stove'), (26, 'engine')), 'B': ((23, 'coil'), (24, 'lamp')), 'C': ((25, 'rose'), (27, 'moth')), 'D': ((23, 'coil'), (25, 'rose'))} # D came with v145 and stands for the older two
KEEP = {'lamp': (.52, .08, .92, .30)} # plain metal in here that looks like the ground
GROUND = {'lamp': ((.305, .392), (.60, .60), (.217, .40)), 'engine': ((.55, .80), (.763, .69), (.40, .70), (.746, .27))} # ground in the shade of the figure: filled from these spots
PATCH = {'lamp': (((750, 528), (764, 528), (792, 607), (770, 603)), ((434, 253), (447, 253), (450, 322), (440, 322)), ((350, 323), (361, 323), (377, 392), (368, 388)), ((154, 304), (166, 310), (194, 334), (182, 352), (166, 344)), ((530, 512), (547, 505), (550, 522), (533, 523)))} # the same, where it is too narrow to fill: px of the finished picture
LIFT = {'stove': .74, 'engine': .78, 'lamp': .86} # iron that would sink into the dark ground of the sheet
def cut(im, k, name):
    """The figure in the right column, second row of its half."""
    H, W = im.shape[:2]; lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); bg = cv2.GaussianBlur(np.where(np.zeros((H, W, 1)) > 0, lab, np.median(lab[:12].reshape(-1, 3), 0)), (0, 0), 9)
    d = np.linalg.norm((lab - bg) * [.7, 1.3, 1.3], axis=2); hard = cv2.morphologyEx((d > 15).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, l, st, cen = cv2.connectedComponentsWithStats(hard)
    x0, y0, y1 = W * 2 / 3, H * (k * .5 + .25), H * (k * .5 + .5); own = [i for i in range(1, n) if st[i, 4] > 150 and x0 < cen[i][0] and y0 < cen[i][1] < y1]; big = max(own, key=lambda i: st[i, 4]); own = [i for i in own if i == big or st[i, 1] > st[big, 1] - 20]
    m = np.isin(l, own).astype(np.uint8); cv2.floodFill(back := 1 - m, None, (int(W * .667) + 2, int(y0) + 2), 2); m = (back != 2).astype(np.uint8) * (np.arange(W) > W * .64); ys, xs = np.where(np.isin(l, own)); s = slice(max(0, ys.min() - 6), ys.max() + 7), slice(max(0, xs.min() - 6), xs.max() + 7)
    df = (lab - bg)[s]; tone = np.linalg.norm(df[..., 1:], axis=2); g = cv2.GaussianBlur(df[..., 0], (0, 0), 1.2); rough = cv2.GaussianBlur((g - cv2.GaussianBlur(g, (0, 0), 3)) ** 2, (0, 0), 2) ** .5; m = m[s]; im = im[s]
    # the ground seen through the figure, and the soft shadow under its feet
    hole = ((tone < 7.5) & (np.abs(df[..., 0]) < 16) & (rough < 5)).astype(np.uint8); hole = cv2.morphologyEx(hole, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, l, st, _ = cv2.connectedComponentsWithStats(hole); full = m.copy(); q = [int(v * m.shape[1 - i % 2]) for i, v in enumerate(KEEP.get(name, (0, 0, 0, 0)))]; l[q[1]:q[3], q[0]:q[2]] = 0; m[np.isin(l, [i for i in range(1, n) if st[i, 4] > 45])] = 0
    low = np.arange(m.shape[0])[:, None] > m.shape[0] * .72; dim = ((tone < 5) & (df[..., 0] < 5) & (df[..., 0] > -75) & (rough < 5) & low).astype(np.uint8); dim = cv2.morphologyEx(dim, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, l, st, _ = cv2.connectedComponentsWithStats(dim); out = cv2.dilate((m == 0).astype(np.uint8), np.ones((5, 5), np.uint8)); m[np.isin(l, [i for i in range(1, n) if st[i, 4] > 60 and (out[l == i]).any()])] = 0
    near = (tone < 9) & (df[..., 0] > -26) & (df[..., 0] < 20); low2 = low & (tone < 7) & (df[..., 0] > -80) & (df[..., 0] < 8)
    for i in range(7): m[(cv2.dilate(((m == 0) & (full > 0)).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & (near | (low2 if i < 4 else near))] = 0 # the rim of the ground next to an edge
    soft = np.clip(cv2.GaussianBlur(df, (0, 0), .8) + 128, 0, 255).astype(np.uint8)
    for fx, fy in GROUND.get(name, ()):
        x, y = int(fx * m.shape[1]), int(fy * m.shape[0]); win = np.hypot(np.arange(m.shape[1]) - x, np.arange(m.shape[0])[:, None] - y) < 9; t = np.where(win, tone + np.abs(df[..., 0]) * .15, 1e9); y, x = np.unravel_index(t.argmin(), t.shape); z = np.zeros((m.shape[0] + 2, m.shape[1] + 2), np.uint8)
        cv2.floodFill(soft.copy(), z, (int(x), int(y)), 0, (9, 4, 4), (9, 4, 4), cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (1 << 8) | 4); z = z[1:-1, 1:-1]; print('  ', name, fx, fy, int(z.sum())); m[cv2.dilate(z, np.ones((3, 3), np.uint8)) > 0] = 0 if z.sum() < 1500 else m[cv2.dilate(z, np.ones((3, 3), np.uint8)) > 0]
    n, l, st, _ = cv2.connectedComponentsWithStats(m); m[np.isin(l, [i for i in range(1, n) if st[i, 4] < 60])] = 0; m = cv2.erode(m, np.ones((3, 3), np.uint8)); k = 900 / max(im.shape[:2]); size = (round(im.shape[1] * k), round(im.shape[0] * k)); im = cv2.resize(im, size, interpolation=cv2.INTER_LANCZOS4).astype(np.float32); im = 255 * np.clip(im / 255, 0, 1) ** LIFT.get(name, 1); im += 1.2 * (im - cv2.GaussianBlur(im, (0, 0), 1.8)) + .3 * (im - cv2.GaussianBlur(im, (0, 0), 8))
    a = np.clip(cv2.GaussianBlur(cv2.resize(m.astype(np.float32), size, interpolation=cv2.INTER_CUBIC), (0, 0), 1.6) * 2 - .8, 0, 1); [cv2.fillPoly(a, [np.array(w, np.int32)], 0.) for w in PATCH.get(name, ())]; a = cv2.GaussianBlur(a, (0, 0), .7) if name in PATCH else a; a[-14:] *= np.linspace(1, 0, 14)[:, None] if m[-8:].any() else 1
    dx = a - np.roll(cv2.GaussianBlur(a, (0, 0), 3), (5, 5), (0, 1)); rim = np.clip(cv2.GaussianBlur(np.clip(dx, 0, 1), (0, 0), 1.5) * 1.6, 0, 1)[..., None] * a[..., None] # light along the upper left edge
    if name in LIFT: im = np.clip(im, 0, 255) + rim * np.array([120, 150, 175]) * (.45 + np.clip(im, 0, 255) / 255)
    return np.dstack([np.clip(im, 0, 255), a * 255]).astype(np.uint8)
for f, two in SHEETS.items():
    p = f'{sys.argv[1]}/{f}.png'
    if not os.path.exists(p): continue
    im = cv2.imread(p)[..., :3]
    for k, (art, name) in enumerate(two):
        o = cut(im, k, name); print(art, name, o.shape); cv2.imwrite(f'{ROOT}/v57/guard-{name}.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 88]); q = 300 / max(o.shape[:2]); cv2.imwrite(f'{ROOT}/v128/foe-{art}.webp', cv2.resize(o, None, fx=q, fy=q, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
