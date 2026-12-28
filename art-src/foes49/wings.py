"""python3 wings.py <sheet from views.html, png> <out.png>: paints the moth queen's wings (figure 27) on a sheet of her own look, front and back.
A wing's pattern is laid out the way a real silk moth wears it: everything follows the distance to the wing's outer edge and the veins run out from its root.
Run after views.html and before paint.py; needs whole/foes.bin of the same build."""
import sys
import cv2, numpy as np
import paint
from paint import C, cams, geo, meta, project
ART, UP = 27, 3; N = C * UP; r = next(m for m in meta if m['art'] == ART); cam = cams[str(ART)]; p, _, _, mat, tri = geo(r)
raw = np.frombuffer(paint.raw, np.dtype([('p', '<i2', 3), ('n', 'i1', 3), ('c', 'u1', 3), ('m', 'u1'), ('b', 'u1')]), r['v'], r['o']); bone = raw['b']; BN = [b[0] if isinstance(b, (list, tuple)) else b['n'] for b in r['bones']]
rs = np.random.RandomState(7)
def noise(f, s=0):                               # soft noise of cell size f, 0 to 1
    a = np.random.RandomState(s).rand(N // f + 3, N // f + 3).astype(np.float32); return cv2.resize(a, (N, N), interpolation=cv2.INTER_CUBIC)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, k: a * (1 - k[..., None]) + np.asarray(b, np.float32) * k[..., None]
Y, X = np.mgrid[0:N, 0:N].astype(np.float32); PX = N / (2 * cam['R'])      # pixels in one unit of the figure

def shape(k, bones):                             # the flat sheets of one wing, without what stands on them
    ids = [BN.index(b) for b in bones]; s = project(p, cam, k)[:, :2] * UP; m = np.zeros((N, N), np.uint8)
    t = tri[np.isin(bone[tri[:, 0]], ids) & (mat[tri] == 0).all(1)]; e = s[t]; a, b = e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]; size = np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0])
    for q in e[size > 1]: cv2.fillConvexPoly(m, np.round(q * 16).astype(np.int32), 1, shift=4)
    return cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
def at(k, x, z): s = project(np.array([[x, z, 0.]]), cam, k)[0]; return s[0] * UP, s[1] * UP

def wing(im, k, bones, root, eye, er, rays, low):
    m = shape(k, bones); s = 1 if root[0] > 0 else -1; rx, ry = at(k, *root); dx, dy = X - rx, Y - ry; d = np.hypot(dx, dy); an = np.arctan2(-dy, np.abs(dx)) + .10 * (noise(60, 3) - .5)
    # how far a point is on its way from the root to the edge: 0 to 1 along every ray
    bins = np.clip(((an + np.pi) / (2 * np.pi) * 360).astype(int), 0, 359); reach = np.zeros(360, np.float32); np.maximum.at(reach, bins[m > 0], d[m > 0]); reach = np.maximum.reduce([np.roll(reach, i) for i in range(-3, 4)]); reach = np.convolve(np.r_[reach[-9:], reach, reach[:9]], np.ones(19) / 19, 'valid'); u = d / np.maximum(reach[bins], 1); u = cv2.GaussianBlur(u.astype(np.float32), (0, 0), 3)
    edge = cv2.distanceTransform(m, cv2.DIST_L2, 5) / PX      # to the torn edge itself
    n1, n2, n3 = noise(48, 1), noise(17, 2), noise(6, 5); hair = cv2.resize(np.random.RandomState(9).rand(260, 900).astype(np.float32), (900, 260)); fur = hair[np.clip(d / 9, 0, 259).astype(int), np.clip((an + np.pi) / (2 * np.pi) * 899, 0, 899).astype(int)]      # scales lie along the rays
    c = np.zeros((N, N, 3), np.float32) + ((.30, .035, .075) if not low else (.24, .03, .085)); c = mix(c, (.62, .10, .13) if not low else (.50, .07, .13), step(.12, .52, u) * (.55 + .6 * n1)); c = mix(c, (.46, .26, .20), step(.26, .05, u) * (.6 + .5 * n2))
    w = u + .030 * np.sin(an * 23 + n1 * 4) + .035 * (n1 - .5)      # bands that wave from vein to vein
    c = mix(c, (.10, .012, .035), step(.54, .60, w) * step(.655, .625, w)); c = mix(c, (.90, .76, .58), step(.625, .640, w) * step(.690, .665, w) * .95); c = mix(c, (.56, .20, .19), step(.675, .72, w)); c = mix(c, (.72, .50, .40), step(.70, .86, w) * (.35 + .6 * n2)); c = mix(c, (.10, .012, .035), step(.26, .29, w) * step(.34, .31, w) * .75)
    e2 = edge + .006 * np.sin(an * 41) + .006 * (n2 - .5); c = mix(c, (.16, .03, .05), step(.056, .048, e2) * step(.036, .042, e2) * .9); c = mix(c, (.80, .66, .50), step(.036, .026, e2) * .9); c = mix(c, (.22, .06, .07), step(.012, .005, e2))
    for a in rays:                               # veins: dark, with a pale thread beside each, forking once
        for da, u0 in ((0, 0), (.035, .55), (-.035, .55)):
            off = (an - np.radians(a) - da * step(u0, 1., u)) * d / PX; v = np.exp(-(off / .0042) ** 2) * step(.05, .12, u) * (u > u0); c = mix(c, (.13, .02, .035), v * .85); c = mix(c, (.86, .58, .44), np.exp(-((off - .0085) / .0032) ** 2) * step(.10, .3, u) * (u > u0) * .40)
    if eye:                                      # the great eye: rings that are not quite round, a lit crescent, a dark pupil with a spark
        ex, ey = at(k, *eye); q = np.hypot((X - ex), (Y - ey) * .86) / PX / er * (1 + .05 * (n2 - .5)); t_ = np.arctan2(-(Y - ey), (X - ex) * s)
        for a0, a1, col in ((1.42, 1.30, (.14, .02, .04)), (1.20, 1.10, (.92, .80, .62)), (.98, .92, (.09, .012, .03)), (.84, .74, (.80, .46, .16)), (.60, .50, (.42, .05, .08)), (.46, .40, (.05, .01, .02))): c = mix(c, col, step(a0, a1, q))
        c = mix(c, (.97, .90, .80), step(.96, .90, q) * step(.70, .78, q) * step(.2, .9, np.sin(t_ - .5)) * .85)
    c *= (.80 + .22 * fur + .16 * (n3 - .5) + .18 * (n1 - .5) + .10)[..., None]; c *= (.72 + .28 * step(.0, .05, edge))[..., None]
    g = c.mean(2, keepdims=True); c = (g + (c - g) * .80) * .74      # darker and duller than the body, or she drowns in her own wings
    if k == 2: c *= .82
    return m, np.clip(c, 0, 1)

def main(src, out):
    im = cv2.cvtColor(cv2.imread(src), cv2.COLOR_BGR2RGB); im = cv2.resize(im, (C * 3, C * 2), interpolation=cv2.INTER_AREA); s_all = {k: project(p, cam, k) for k in (0, 2)}
    for k in (0, 2):
        x0, y0 = k % 3 * C, k // 3 * C; arms = [BN.index(b) for b in paint.APART[ART]]; z = paint.depth(s_all[k], tri if C > 512 else tri[~np.isin(bone[tri[:, 0]], arms)])      # what is seen from here; the wing goes on behind the arms, which take no colour from this sheet (but a portrait shows them)
        for low in (True, False):
            for s, q in ((1, 'L'), (-1, 'R')):
                bones = [f'low{q}'] if low else [f'wing{q}', f'tip{q}']; m, c = wing(im, k, bones, (s * .07, .72 if low else .84), (s * .44, .42) if low else (s * .69, 1.02), .070 if low else .095, (-14, -28, -42, -54, -66, -78) if low else (28, 19, 10, 1, -9, -20), low)
                ids = [BN.index(b) for b in bones]; own = tri[np.isin(bone[tri[:, 0]], ids) & (mat[tri] == 0).all(1)]; zw = paint.depth(s_all[k], own); a = ((zw > -8) & (zw > z - .012)).astype(np.float32); a = cv2.GaussianBlur(a, (0, 0), .6)
                small = cv2.resize(c, (C, C), interpolation=cv2.INTER_AREA) * 255; cell = im[y0:y0 + C, x0:x0 + C]; lit = cell.mean(2, keepdims=True); im[y0:y0 + C, x0:x0 + C] = np.clip(cell * (1 - a[..., None]) + small * a[..., None], 0, 255).astype(np.uint8)
    cv2.imwrite(out, cv2.cvtColor(im, cv2.COLOR_RGB2BGR))
if __name__ == '__main__': main(*sys.argv[1:3])
