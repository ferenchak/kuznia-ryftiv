# Orisae (kit.py orysia runs this): Danael's rigged body (danka) with a head of its own. Units inside the head: card points (1/1195), d to her left, f forward, h up.
PY = (1 - Z) * 1195; PX = Y * 1195; tone = T.copy(); hw_ = nd.gaussian_filter(per_point(W_[:, GI['Head']]), 1); arms_v = W_[:, [i for n, i in GI.items() if 'Arm' in n or 'Hand' in n]].sum(1); arms = per_point(arms_v); G = {'Head': 1.}
c0 = np.array([45, 0, 1060.]); a_, r_, o_ = .1499, .0225, -1.63; nD = np.array([np.sin(a_) * np.cos(r_), np.cos(a_) * np.cos(r_), np.sin(r_)]); nF = np.array([np.cos(a_), -np.sin(a_), 0]); nU = np.cross(nF, nD); nU *= np.sign(nU[2])  # the plane her old face is even about
def loc(p): q = np.asarray(p, float) * 1195 - c0; return np.stack([q @ nD - o_, q @ nF, q @ nU], -1)
def glo(d, f, h): return (c0 + (np.asarray(d, float) + o_)[..., None] * nD + np.asarray(f, float)[..., None] * nF + np.asarray(h, float)[..., None] * nU) / 1195
def turn_(v): return v[0] * nD + v[1] * nF + v[2] * nU


# (d, f, h) is a left-handed set: what faces out inside the head faces in once it stands on the body. So out_ below turns the other way, and lathes and tubes are checked by their volume.
add_ = add
def add(name, V, F, UV, groups):
    if name.split('.')[0] in ('knot', 'tie', 'tail', 'eye', 'cup', 'throat', 'hook', 'braid', 'wisp', 'bridge'):
        P_ = np.asarray(V, float); P_ = P_ - P_.mean(0); F = [list(x) for x in F]; vol = sum(np.dot(P_[f[0]], np.cross(P_[f[j]], P_[f[j + 1]])) for f in F for j in range(1, len(f) - 1))
        if vol < 0: F = [x[::-1] for x in F]
        print('volume', name, vol > 0)
    return add_(name, V, F, UV, groups)


# ---------- the face: its left half twice ----------
uvp = np.stack([uv[:, 0], 1 - uv[:, 1]], -1) * N; col = tone[np.clip(uvp[tl][:, 1].astype(int), 0, N - 1), np.clip(uvp[tl][:, 0].astype(int), 0, N - 1)].reshape(-1, 3, 3).mean(1); lum = col @ [.3, .55, .15]; C3 = loc(co[tv].reshape(-1, 3, 3).mean(1)); wt = W_[tv, GI['Head']].reshape(-1, 3).mean(1); d, f, h = C3.T
skin = (col[:, 0] > col[:, 2] * 1.25) & (col[:, 0] < col[:, 1] * 1.72) & (lum > .30); oval = (f > -28) & (np.hypot(d / 44, (h - 10) / 64) < 1)
half = np.nonzero((wt > .3) & (d > -2.) & (h > -60) & (skin | oval) & (h < 86 - np.clip(d - 20, 0, 99) * 1.2) & (f > -78))[0]
tri = tv.reshape(-1, 3)[half]; ids, inv = np.unique(tri, return_inverse=True); q = loc(co[ids]); key, inv2 = np.unique(np.round(q, 2), axis=0, return_inverse=True); F1 = inv2.ravel()[inv.ravel()].reshape(-1, 3); F1 = F1[(F1[:, 0] != F1[:, 1]) & (F1[:, 1] != F1[:, 2]) & (F1[:, 0] != F1[:, 2])]
from scipy.sparse.csgraph import connected_components
def biggest(F, n): e = np.concatenate([F[:, :2], F[:, 1:]]); l_ = connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]; return F[l_[F[:, 0]] == np.bincount(l_[F[:, 0]]).argmax()]
F1 = biggest(F1, len(key)); q = key.copy(); q[q[:, 0] < .7, 0] = 0; 
nk = loc(np.array([[-.036, .008, .884]]))[0]; jaw = lambda p_: np.interp(np.abs(p_), [0, 25, 50, 80, 100, 120, 180], [-33, -33, -31, -24, -16, -8, -6]); p_ = np.degrees(np.arctan2(q[:, 0], q[:, 1] + 48)); whole = q.copy(); low = np.maximum(S(2, -5, q[:, 2] - jaw(p_)), .35 * S(86, 98, np.abs(p_))); q[:, :2] = [0, -48] + (q[:, :2] - [0, -48]) * (1 - .80 * low)[:, None]; q[:, 2] = np.maximum(q[:, 2], -37)  # below the jaw line it is folded in; the jaw piece further down closes it

bk_ = S(-50, -66, q[:, 1]) * S(60, 40, q[:, 2]); q[:, 0] *= 1 - .30 * bk_; q[:, 0][key[:, 0] < .7] = 0  # and under the hair behind the ears; the cut runs along the middle
FX, FY, FW, FH = 16, 16, 560, 470; ph_ = lambda d_, f_: np.degrees(np.arctan2(d_, f_ + 48)); fu = lambda d_, f_, h_: np.stack([FX + (ph_(d_, f_) + 135) / 270 * FW, N + FY + (92 - h_) / 156 * FH], -1)
V2 = np.concatenate([q, q * [-1, 1, 1]]); F2 = np.concatenate([F1, F1[:, ::-1] + len(q)]); add('face', glo(*V2.T), F2.tolist(), fu(*V2.T).tolist(), G)
# its paint: the old skin of that half, over it the face of the card
from scipy.interpolate import NearestNDInterpolator, LinearNDInterpolator
Lq = loc(np.stack([X, Y, Z], -1)[::2, ::2]); tq = tone[::2, ::2]; lq = tq @ [.3, .55, .15]; k_ = (hw_[::2, ::2] > .3) & on[::2, ::2] & (Lq[..., 0] > 0) & (Lq[..., 2] > -62) & (Lq[..., 2] < 88) & (Lq[..., 1] > -80) & (tq[..., 0] > tq[..., 2] * 1.25) & (tq[..., 0] < tq[..., 1] * 1.75) & (lq > .30)
gy, gx = np.mgrid[0:FH, 0:FW]; gp = np.abs((gx + .5) / FW * 270 - 135); gh = 92 - (gy + .5) / FH * 156; old = NearestNDInterpolator(np.stack([ph_(Lq[k_][:, 0], Lq[k_][:, 1]), Lq[k_][:, 2]], -1), tq[k_])(gp, gh); old = nd.gaussian_filter(old, (2.5, 2.5, 0)); old = old + (np.array([.60, .42, .33]) - old) * .35; old += (np.array([.47, .325, .25]) - old) * (S(30, 52, -gh) * .8 + (1 - S(30, 52, -gh)) * S(75, 105, gp) * .5)[..., None]
rad = np.hypot(q[:, 0], q[:, 1] + 48); fr = NearestNDInterpolator(np.stack([ph_(q[:, 0], q[:, 1]), q[:, 2]], -1), rad)(gp, gh); fr = nd.gaussian_filter(fr, 3); gd = fr * np.sin(np.radians((gx + .5) / FW * 270 - 135)); ff = fr * np.cos(np.radians(gp)) - 48
pyb = 135 - gh; ec_ = np.interp(pyb, [60, 100, 118, 128, 143, 160, 172], [398, 398, 402.5, 405.5, 404, 403, 402]); near_ = np.interp(-gd, [0, 21, 42], [0, 22, 47]) * np.interp(pyb, [100, 128, 143, 172], [1, .95, .90, 1.05]); far_ = np.interp(gd, [0, 21, 42], [0, 22, 36]) * np.interp(pyb, [100, 128, 143, 172], [1, .90, .90, .95]); cx = ec_ + np.where(gd < 0, -near_, far_); cy = np.interp(pyb, [50, 86, 100, 128, 143, 172, 180], [38, 66, 78, 99.5, 117, 144.5, 150])
new_ = take(cx, cy); vio = S(-.01, .05, new_[..., 2] - new_[..., 1] * .92)[..., None]; new_ = new_ + ((new_ @ [.3, .55, .15])[..., None] * np.array([1.36, .92, .74]) - new_) * vio
lo_ = nd.gaussian_filter(new_ @ [.3, .55, .15], 16); new_ = new_ * np.where(gd > 0, np.clip(lo_[:, ::-1] / lo_, .85, 1.7), 1)[..., None]  # the far cheek of the card lies in shadow
mk = (1 - S(.86, 1.02, np.hypot(gd / 40, (gh - 14) / np.where(gh > 14, 58, 53)))) * S(-26, -16, ff); at[N + FY:N + FY + FH, FX:FX + FW] = old + (new_ - old) * mk[..., None]; at[N + FY:N + FY + FH, FX:FX + FW] *= np.array([.84, .79, .76]); SKIN = np.array([.385, .262, .198]); w_ = np.maximum(S(-37, -46, gh), S(98, 112, gp) * S(50, 30, gh))[..., None]; at[N + FY:N + FY + FH, FX:FX + FW] += (SKIN * np.ones((FH, FW, 1)) - at[N + FY:N + FY + FH, FX:FX + FW]) * w_

rs = nd.gaussian_filter(NearestNDInterpolator(np.stack([ph_(q[:, 0], q[:, 1]), q[:, 2]], -1), rad)(*np.meshgrid(np.linspace(0, 82, 28), np.linspace(62, -36, 40))), .8) - 1.6; p_, h_ = np.meshgrid(np.linspace(0, 82, 28), np.linspace(62, -36, 40)); rs = np.minimum(rs, np.interp(h_, [20, 50, 62], [99, 44, 40])) * (1 - .80 * S(6, -4, h_ - jaw(p_)))  # a skin under the skin: the old mesh has pinholes where the fringe grew
for sg in (1, -1): P0 = np.stack([sg * rs * np.sin(np.radians(p_)), rs * np.cos(np.radians(p_)) - 48, h_], -1).reshape(-1, 3); f_ = sheet(40, 28); f_ = f_ if (np.cross(P0[f_[500][1]] - P0[f_[500][0]], P0[f_[500][2]] - P0[f_[500][0]]) @ (P0[f_[500][0]] - [0, -48, 0])) < 0 else [x[::-1] for x in f_]; add('under', glo(*P0.T), f_, fu(*P0.T).tolist(), G)

# ---------- hair combed back to a knot, a braid from it, goggles over the hairline ----------
def skull(phi, hh, grow=0.):  # a point of the hair at an angle from the face and a height
    c = 40.; s_ = np.sqrt(np.clip(1 - np.where(hh > c, (hh - c) / (76 + grow), (hh - c) / 120) ** 2, 0, 1)); return (47 + grow) * s_ * np.sin(phi), -47 + np.where(np.cos(phi) > 0, 50 + grow, 58 + grow) * s_ * np.cos(phi), hh
line = lambda phi: np.interp(np.degrees(np.abs(phi)), [0, 20, 45, 62, 78, 90, 102, 115, 135, 180], [76, 74, 64, 50, 27, 34, 40, 8, -22, -34])
knot = np.array([0, -104., 22.]); mid = np.array([0, -47., 40.]); kx = (knot - mid) / np.linalg.norm(knot - mid); e1 = np.array([1., 0, 0]); e2 = np.cross(kx, e1); wave = [nd.gaussian_filter1d(rng.standard_normal(720), s_, mode='wrap') for s_ in (1.5, 3.2, 9)]; wave = [w / w.std() for w in wave]
def locks(p): v = p - mid; t = np.degrees(np.arctan2(v @ e2, v @ e1)) % 360; al = np.arccos(np.clip(v @ kx / np.linalg.norm(v, axis=-1), -1, 1)); t = (t + 14 * np.sin(al * 2.2)) * 2 % 720; w = [np.interp(t, np.arange(721), np.r_[x, x[0]]) for x in wave]; return w, al
HX, HW, HH = 590, 480, 470; gy, gx = np.mgrid[0:HH, 0:HW]; phi = ((gx + .5) / HW * 2 - 1) * np.pi; v_ = (gy + .5) / HH; hh = np.minimum(116, 118.95 + (line(phi) - 118.95) * v_ ** 1.3); (fine, mid_, big), al = locks(np.stack(skull(phi, hh), -1)); lg = np.clip(1 + .24 * fine + .11 * mid_ + .08 * big, .4, 1.8) * (1.05 - .25 * S(.86, 1, v_)); at[N + 16:N + 16 + HH, HX:HX + HW] = np.array([.185, .118, .082]) * lg[..., None] + np.array([.075, .043, .022]) * np.clip(mid_ - .6, 0, 1.5)[..., None]
nu, nv = 96, 30; U_, Q_ = np.meshgrid(np.linspace(-np.pi, np.pi, nu + 1), np.linspace(0, 1, nv + 1)); hh = 118.95 + (line(U_) - 118.95) * Q_ ** 1.3; P = np.stack(skull(U_, hh, 3.), -1); (fine, mid_, big), al = locks(P); n_ = (P - mid) / np.linalg.norm(P - mid, axis=-1, keepdims=True); P = P + n_ * (1.1 * mid_ + 1.3 * big - 9 * S(.90, 1, Q_) + 2.5 * S(.0, .5, Q_) * (1 - S(.6, .95, Q_)))[..., None]; P[0] = P[0].mean(0)
def out_(F, P0, c, k=None): f_ = F[len(F) // 2 if k is None else k]; g_ = np.cross(P0[f_[1]] - P0[f_[0]], P0[f_[2]] - P0[f_[0]]); return F if g_ @ (P0[f_[0]] - c) < 0 else [x[::-1] for x in F]
P0 = P.reshape(-1, 3); add('hair', glo(*P0.T), out_(sheet(nv + 1, nu + 1), P0, mid), np.stack([HX + (U_ + np.pi) / (2 * np.pi) * (HW - 2) + 1, N + 17 + Q_ * (HH - 3)], -1).reshape(-1, 2).tolist(), G)
g, i, gl, lth = patches(); hb = (1390, N + 100, 1440, N + 240); at[N + 96:N + 244, 1386:1444] = np.array([.185, .118, .082]) * (1 + .30 * nd.gaussian_filter(rng.standard_normal((148, 58)), (12, 1.2))[..., None] * 6)
path = np.array([[0, -100, 30], [-8, -112, 12], [-20, -112, -8], [-34, -102, -26], [-46, -88, -40], [-54, -76, -56]]); ts = np.linspace(0, 1, 40); from scipy.interpolate import CubicSpline
cs = CubicSpline(np.linspace(0, 1, len(path)), path); c = cs(ts); dr = cs(ts, 1); dr /= np.linalg.norm(dr, axis=1)[:, None]; sd = np.cross(dr, [0, 1., .3]); sd /= np.linalg.norm(sd, axis=1)[:, None]; bk = np.cross(dr, sd)
for j in range(3): w = ts * 2 * np.pi * 2.6 + j * 2 * np.pi / 3; pt = c + sd * (np.sin(w) * 12. * (1 - .35 * ts))[:, None] + bk * (np.sin(2 * w) * 6.5)[:, None]; hose('braid', glo(*pt.T), 10.4 / 1195, hb, G, 34, 7)
cu = np.random.default_rng(5)
for n_ in range(34):  # thick locks lying over the cap, from the brow and the temples back to the knot
    f0_ = np.radians(-168 + 336 * (n_ + .5) / 34 + cu.normal() * 4); h1 = float(line(f0_)) + 7 if abs(np.degrees(f0_)) < 112 else 26 + cu.normal() * 8; p0 = np.array([float(v) for v in skull(f0_, h1, 2.)]); p1 = knot + np.array([cu.normal() * 7, 5, cu.normal() * 9]); ts_ = np.linspace(0, 1, 15); way = p0 + (p1 - p0) * ts_[:, None] + 0; nn = way - mid; nn /= np.linalg.norm(nn, axis=1)[:, None]
    al_ = np.degrees(np.arctan2(way[:, 0], way[:, 1] + 47)); R_ = []
    for v_n in nn:  # out to the cap along the ray from the middle of the head
        ks = np.linspace(20, 95, 60); pt = mid + v_n * ks[:, None]; hh_ = pt[:, 2]; c_ = np.where(hh_ > 40, (hh_ - 40) / 79, (hh_ - 40) / 120); in_ = (pt[:, 0] / 50) ** 2 + ((pt[:, 1] + 47) / np.where(pt[:, 1] > -47, 53, 61)) ** 2 + c_ ** 2 < 1; R_.append(ks[in_].max() if in_.any() else 20)
    R_ = nd.gaussian_filter1d(np.array(R_), 1); sd_ = np.cross(nn, np.gradient(way, axis=0)); sd_ /= np.linalg.norm(sd_, axis=1)[:, None]; ph0 = cu.uniform(0, 6); way = mid + nn * (R_ + 1.5 + 2.2 * np.sin(ts_ * 15 + ph0) * S(0, .2, ts_) - 5 * S(.0, .12, .12 - ts_))[:, None] + sd_ * (3.2 * np.cos(ts_ * 15 + ph0) * S(0, .2, ts_))[:, None]; hose('wisp', glo(*way.T), (4.6 + cu.uniform(-1, 1.2)) / 1195, hb, G, 15, 5)
for sg, h0_, f_, len_, ph0 in ((1, 48, -33, 76, 0), (-1, 48, -33, 72, 2), (1, 36, -62, 66, 1), (-1, 34, -64, 60, 3), (1, 58, -26, 44, 4), (-1, 58, -26, 40, 5), (1, 10, -80, 44, 2), (-1, 8, -82, 40, 0)):  # curls falling loose at the temples and behind the ears
    ts_ = np.linspace(0, 1, 26); pt = np.stack([sg * (46.5 + 3 * np.sin(ts_ * 3) - 6 * (f_ < -70)) + 3.2 * np.cos(ts_ * 17 + ph0) * ts_ ** .5, f_ + 3.6 * np.sin(ts_ * 17 + ph0) * ts_ ** .5, h0_ - len_ * ts_], -1); hose('wisp', glo(*pt.T), 2.9 / 1195, hb, G, 26, 5)
turned('knot', [(0, -16), (15, -14), (24, -5), (24, 6), (15, 14), (0, 17)], (glo(0, -103, 26), turn_((0, -1, -.1)) / 1195, turn_((1, 0, 0)) / 1195, turn_((0, -.1, 1)) / 1195), hb, G, 18)
turned('tie', [(8, -5), (11, -4), (11, 4), (8, 5)], (glo(*path[-1]), turn_(dr[-1]) / 1195, turn_(sd[-1]) / 1195, turn_(bk[-1]) / 1195), lth, G, 12); turned('tail', [(8, 0), (10, 8), (7, 20), (0, 32)], (glo(*path[-1]), turn_(dr[-1]) / 1195, turn_(sd[-1]) / 1195, turn_(bk[-1]) / 1195), hb, G, 10)
for sg, pts in ((-1, [(41, -26, 60), (47, -24, 38), (46, -28, 12), (50, -26, -8)]), (1, [(41, -26, 60), (47, -24, 40), (50, -28, 16), (47, -25, -6)]), (1, [(44, -34, 50), (50, -32, 28), (49, -33, 8)])): pt = np.array(pts, float) * [sg, 1, 1]; hose('wisp', glo(*pt.T), 1.5 / 1195, hb, G, 14, 5)
b_ = lambda phi: np.interp(np.degrees(np.abs(phi)), [0, 30, 60, 90, 130, 180], [92, 88, 74, 60, 50, 46]); U_, Q_ = np.meshgrid(np.linspace(-np.pi, np.pi, 73), [-7, -6, 6, 7]); P = np.stack(skull(U_, b_(U_) + Q_, 0), -1); n_ = (P - mid) / np.linalg.norm(P - mid, axis=-1, keepdims=True); P = P + n_ * np.array([4, 9.5, 9.5, 4.])[:, None, None]; P0 = P.reshape(-1, 3); add('strap', glo(*P0.T), out_(sheet(4, 73), P0, mid, 72 + 30), np.stack([lth[0] + np.abs(U_) / np.pi * 54, lth[1] + (Q_ + 7) / 14 * 54], -1).reshape(-1, 2).tolist(), G)
at[N + 96:N + 176, 1100:1180] = 0; yy, xx = np.mgrid[0:80, 0:80] / 79. * 2 - 1; at[N + 96:N + 176, 1100:1180] = np.array([.13, .20, .30]) + np.array([.42, .55, .62]) * np.exp(-(((xx + .35) / .45) ** 2 + ((yy + .4) / .30) ** 2))[..., None] + np.array([.25, .16, .42]) * np.exp(-(((xx - .4) / .5) ** 2 + ((yy - .45) / .4) ** 2))[..., None]
for sg in (1, -1):
    o = np.array(skull(np.radians(31) * sg, 90., 4)); n1 = np.array([sg * .34, 1., .42]); n1 /= np.linalg.norm(n1); s1 = np.cross(n1, [0, 0, 1.]); s1 /= np.linalg.norm(s1); s2 = np.cross(s1, n1); fr_ = (glo(*o), turn_(n1) / 1195, turn_(s1) / 1195, turn_(s2) / 1195)
    turned('eye', [(19, -8), (21, -4), (21, 4), (22.5, 6), (22.5, 10), (19, 12), (15.5, 11), (15.5, 8)], fr_, g, G, 24); t = np.linspace(0, 2 * np.pi, 25); V = [o + n1 * 9] + [o + n1 * 9 + s1 * 16 * np.cos(a) + s2 * 16 * np.sin(a) for a in t]; F = out_([(0, j + 1, j + 2) for j in range(24)], np.array(V), o); add('glass', glo(*np.array(V).T), F, [(1140, N + 136)] + [(1140 + 37 * np.cos(a), N + 136 - 37 * np.sin(a)) for a in t], G)
    turned('cup', [(21, -14), (24, -10), (23, -3)], fr_, lth, G, 20)
hose('bridge', glo(*np.array([[-11, 6, 90], [0, 10, 91], [11, 6, 90.]]).T), 5 / 1195, g, G, 8, 8)

LA = W_[:, [i for n, i in GI.items() if n.startswith('Left') and ('ForeArm' in n or 'Hand' in n)]].sum(1); LA = {tuple(np.round(p.astype(np.float64), 5)) for p in Q0[LA > .5]}
GONE_ARM = lambda p: tuple(np.round(np.array(p[:], np.float64), 5)) in LA  # the big iron fist

# skin behind the ears and down the nape, under the hair
U_, h_ = np.meshgrid(np.linspace(np.radians(74), np.radians(286), 60), np.linspace(46, -48, 24)); P0 = np.stack(skull(U_, h_, -4.), -1); P0[..., :2] = [0, -44] + (P0[..., :2] - [0, -44]) * (1 - .55 * S(2, -8, h_))[..., None]; P0 = P0.reshape(-1, 3); add('nape', glo(*P0.T), out_(sheet(24, 60), P0, mid), [(1492, N + 48)] * len(P0), G)

# ears, cut from the card's own
at[N + 96:N + 246, 1190:1290] = take(*np.meshgrid(np.linspace(321, 346, 100), np.linspace(84, 121, 150))) * np.array([.70, .66, .64])
for sg in (1, -1):
    n1 = np.array([sg * 1., .24, .05]); n1 /= np.linalg.norm(n1); up = np.array([0, -.16, 1.]); up -= n1 * (up @ n1); up /= np.linalg.norm(up); s1 = np.cross(up, n1); s1 *= np.sign(s1[1]); o = np.array([sg * 49.5, -51, 17.]); t = np.linspace(0, 2 * np.pi, 29); V, UV = [], []
    for q_, z_ in ((0, 1.), (.35, 0.), (.6, 1.5), (.78, 5.), (.92, 6.), (1., 4.), (.98, 1.), (.70, -7.)):
        for a in t: u_, v_ = q_ * np.cos(a) * (10.5 + 2 * np.sin(a)), q_ * np.sin(a) * 18.5; V.append(o + s1 * u_ + up * v_ + n1 * (z_ - .12 * u_)); UV.append((1240 + min(q_, .95) * np.cos(a) * (40 + 6 * np.sin(a)), N + 171 - min(q_, .95) * np.sin(a) * 70))
    P0 = np.array(V); f_ = sheet(8, 29); add('ear', glo(*P0.T), out_(f_, P0, o - n1 * 30, 60), UV, G)

smooth(S(.5, .9, W_[:, GI['RightForeArm']]) * (Q0[:, 1] < 0), 24, -.002)

# her left pauldron is smaller on the card
q = verts(); pp = np.array([.0, 82 / 1195, 1 - 238 / 1195]); m_ = S(66, 100, q[:, 1] * 1195) * (1 - S(318, 350, (1 - q[:, 2]) * 1195)) * S(180, 200, (1 - q[:, 2]) * 1195) * (1 - W_[:, GI['Head']]); q += (pp - q) * (np.array([.16, .24, .16]) * m_[:, None]); put(q)

# ---------- the old head goes, a neck stays ----------
lv = loc(Q0); vc = np.zeros((len(Q0), 3), np.float32); vc[tv] = tone[np.clip(uvp[tl][:, 1].astype(int), 0, N - 1), np.clip(uvp[tl][:, 0].astype(int), 0, N - 1)]; hv = (vc[:, 2] > vc[:, 1] * 1.08) | (vc[:, 0] > vc[:, 1] * 1.75)
gone = (W_[:, GI['Head']] > .4) | (hv & (W_[:, GI['Neck']] + W_[:, GI['Head']] > .3) & (Q0[:, 2] > .845)); gone |= (np.hypot(lv[:, 0] - nk[0], lv[:, 1] - nk[1]) < 40) & (lv[:, 2] > -78) & (lv[:, 2] < 40); hl = nd.gaussian_filter(per_point(gone.astype(np.float32)), 1)
gone = {tuple(np.round(p.astype(np.float64), 5)) for p in Q0[gone]}; cut_away(lambda p: tuple(np.round(np.array(p[:], np.float64), 5)) in gone or (GONE_ARM(p)))
def crumbs(z=.80, least=400):
    q = verts(); k_ = np.unique(np.round(q, 5), axis=0, return_inverse=True)[1].ravel(); e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = k_[e.reshape(-1, 2)]; n = k_.max() + 1; l_ = connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1][k_]; c_ = np.bincount(l_); bad = {tuple(np.round(p.astype(np.float64), 5)) for p in q[(c_[l_] < least) & (q[:, 2] > z)]}; print('crumbs', len(bad)); cut_away(lambda p: tuple(np.round(np.array(p[:], np.float64), 5)) in bad)
crumbs()
at[N + 16:N + 80, 1460:1524] = SKIN * (1 + .03 * grain(64, 64, 6, 6)); 
# jaw and neck in one clean piece: from the cheek over the edge of the jaw into the collar
pw = np.degrees(np.arctan2(whole[:, 0], whole[:, 1] + 48)); rw = NearestNDInterpolator(np.stack([pw, whole[:, 2]], -1), np.hypot(whole[:, 0], whole[:, 1] + 48)); nj = 40; pj = np.linspace(-180, 180, nj + 1); aj = np.radians(pj); hj = jaw(pj)
def wide(h_): f_ = nd.gaussian_filter1d(np.mean([rw(np.abs(pj), h_ + k) for k in (-1.5, 0, 1.5)], 0), 1.5, mode='nearest'); b_ = np.hypot(*skull(aj, np.maximum(h_, -30.))[:1], skull(aj, np.maximum(h_, -30.))[1] + 47) - 3; w_ = S(88, 108, np.abs(pj)); return f_ + (b_ - f_) * w_
def neck(r_): c_ = nk[1] + 48 + 3; return c_ * np.cos(aj) + np.sqrt(np.maximum(r_ ** 2 - (c_ * np.sin(aj)) ** 2, 1))
n0 = np.minimum(neck(34.), wide(hj + 3) - 3); rows = [(hj + 13, wide(hj + 13) - 4.5, 1.), (hj + 7, wide(hj + 7) - 2.6, 1.), (hj + 3, wide(hj + 3) + .05, 1.), (hj, wide(hj + 2) - 1.4, 1.), (hj - 2.5, wide(hj + 2) * .75 + n0 * .25 - 2, .95), (hj - 5, wide(hj + 2) * .35 + n0 * .65 - 1, .85), (hj * .7 - 17, n0 * .55, .8)]
P = np.array([np.stack([r_ * np.sin(aj), r_ * np.cos(aj) - 48, h_], -1) for h_, r_, _ in rows]); P0 = P.reshape(-1, 3); W0 = np.zeros((len(P0), len(GI)), np.float32); hw0 = np.repeat([w for *_, w in rows], nj + 1); W0[:, GI['Head']] = hw0; W0[:, GI['Neck']] = 1 - hw0
u0 = np.array([fu(P[k][:, 0], P[k][:, 1], P[k][:, 2] if k < 4 else np.full(nj + 1, -49. - k * .4)) for k in range(len(rows))]); u0[..., 0] = FX + (np.clip(pj, -134, 134) + 135) / 270 * FW; add('jaw', glo(*P0.T), out_(sheet(len(rows), nj + 1), P0, np.array([0, -48, -25.]), nj + 20), u0.reshape(-1, 2).tolist(), W0)


# the neck itself: one plain tube
tn = np.linspace(-np.pi, np.pi, 25); cn_ = nk[1] + 3; hn_ = [(-12, 27., .9), (-26, 32., .75), (-40, 33.5, .6), (-62, 34., .5), (-98, 32., .4)]; P0 = np.array([[r_ * np.sin(a), cn_ + r_ * np.cos(a), h_] for h_, r_, _ in hn_ for a in tn]); W0 = np.zeros((len(P0), len(GI)), np.float32); hw0 = np.repeat([w for *_, w in hn_], 25); W0[:, GI['Head']] = hw0; W0[:, GI['Neck']] = 1 - hw0
add('hals', glo(*P0.T), out_(sheet(5, 25), P0, np.array([0, cn_, -50.]), 60), [(1492, N + 48)] * len(P0), W0)

# ---------- the body in the paint of the card ----------
E_ = lambda n: np.array((arm.matrix_world @ arm.data.bones[pre + n].head_local)[:])
def frame_(l, r): v = E_(l) - E_(r); y = np.arctan2(v[0], v[1]); return np.array([np.sin(y), np.cos(y)]), np.array([np.cos(y), -np.sin(y)]), (E_(l) + E_(r))[:2] / 2
sat_ = tone.max(-1) - tone.min(-1); body_ = (1 - S(.3, .6, hw_)) * on; big = np.maximum(tone[..., 0], .05); warm_ = nd.gaussian_filter((tone[..., 0] - tone[..., 2]) / big, 1.5); red = nd.gaussian_filter(((tone[..., 0] > tone[..., 1] * 1.9) & (tone[..., 0] > tone[..., 2] * 1.25) & (PY > 215) & (PY < 330) & (X > -.05)).astype(np.float32), 2)
neck = nd.gaussian_filter(((np.hypot(X + .036, Y - .008) < .046) & (Z > .80) & (Z < .905) & (tone[..., 0] > tone[..., 2] * 1.15) & (tone[..., 0] > .12)).astype(np.float32), 1.5) * on
metal(gold=(1.02, .77, .44), dark=.50, k=.85, pure=.42); l = T @ [.3, .55, .15]; l0 = tone @ [.3, .55, .15]; even = np.clip(l0 / np.maximum(nd.gaussian_filter(l0, 22), .05), .5, 1.7)
def tint(mask, rgb, ev=1.): global T; T += (np.array(rgb, np.float32) * (even ** ev)[..., None] - T) * (np.clip(mask, 0, 1) * on)[..., None]
legs = nd.gaussian_filter(per_point(W_[:, [i for n, i in GI.items() if 'Leg' in n or 'Foot' in n or 'Toe' in n]].sum(1)), 2); A2 = nd.gaussian_filter(arms, 1.5)
leather = nd.gaussian_filter(((warm_ > .22) & (warm_ < .52) & (l0 < .45)).astype(np.float32), 2) * S(396, 404, PY) * (1 - S(.3, .5, A2)); tint(leather, (.150, .104, .078))
knee = front_ = S(.1, .4, NX); knee = np.maximum(np.hypot((PX + 124) / 46, (PY - 801) / 58) < 1, np.hypot((PX - 116) / 50, (PY - 801) / 58) < 1) * front_
trous = S(.4, .7, legs) * S(470, 490, PY) * (1 - S(852, 862, PY)) * np.where(PY < 596, S(.35, .6, leather), 1) * (1 - knee); tint(trous, (.115, .110, .135))
tint(S(852, 862, PY) * S(.3, .6, np.maximum(legs, PY > 1000)), (.135, .098, .078)); sole = S(1168, 1174, PY); tint(sole, (.10, .085, .075))
strap_ = np.exp(-((PY - 880) / 24) ** 4); tint(strap_ * front_, (.205, .140, .098), .8)  # the turned-down cuff of the boots
tint(S(.45, .7, A2) * S(312, 320, PY), (.105, .108, .160)); tint(red, (.42, .31, .175), .6)  # sleeves; the wax of the old card becomes a clasp
T[:] += (np.clip(l0, .2, .6)[..., None] * np.array([1.30, .87, .66]) * .68 - T) * neck[..., None]
cs_, cf_, cm_ = frame_('LeftArm', 'RightArm'); cd = ((X - cm_[0]) * cs_[0] + (Y - cm_[1]) * cs_[1]) * 1195; cn = O[..., 3] * cf_[0] + O[..., 4] * cf_[1]; cfw = (X - cm_[0]) * cf_[0] + (Y - cm_[1]) * cf_[1]; fr2 = S(.12, .45, cn) * (cfw > 0)
paint(fr2 * S(202, 212, PY) * (1 - S(404, 414, PY)) * (1 - S(62, 74, np.abs(cd))) * (1 - S(.3, .5, A2)), 436 - np.abs(cd) * 1.32, np.interp(PY, [205, 240, 340, 405, 420], [214, 228, 332, 380, 392]), .86)
hs_, hf_, hm_ = frame_('LeftUpLeg', 'RightUpLeg'); hd_ = ((X - hm_[0]) * hs_[0] + (Y - hm_[1]) * hs_[1]) * 1195; print('yaw chest', np.degrees(np.arctan2(*cs_)), 'hips', np.degrees(np.arctan2(*hs_)))
ccx = 5.; col_ = front_ * (np.hypot(X + .036, Y - .008) < .085) * S(182, 190, PY) * (1 - S(236, 244, PY)) * (np.abs(PX - ccx) < 62); paint(nd.gaussian_filter(col_, 1.5) * (1 - neck), 396 + (PX - ccx) * .98, np.interp(PY, [184, 200, 240], [172, 190, 222]), .95)  # the runed collar
vi = S(.0, .04, T[..., 2] - T[..., 1] * 1.02) * S(.02, .05, T[..., 0] - T[..., 1] * .98) * body_; T[:] += ((T @ [.3, .55, .15])[..., None] * np.array([.98, .95, 1.0]) - T) * (vi * (PY < 640))[..., None]
#q = verts(); pa = np.zeros(len(q), bool)  # the paper strips of the old card go under the plate
#pc = (vc[:, 0] > .40) & (vc[:, 0] - vc[:, 2] < .36) & (vc[:, 0] > vc[:, 2] * 1.1); py_ = (1 - Q0[:, 2]) * 1195; px_ = Q0[:, 1] * 1195; pc &= (Q0[:, 0] > .0) & (py_ > 262) & (py_ < 380) & (np.minimum(np.abs(px_ + 110), np.abs(px_ - 48)) < 34); pk = {tuple(np.round(p.astype(np.float64), 5)) for p in Q0[pc]}; pa = np.array([tuple(np.round(p.astype(np.float64), 5)) in pk for p in q]); print('strips', pa.sum()); q[pa, :2] -= np.r_[cf_] * .022; put(q)
lea = np.array([.170, .116, .084], np.float32) * (1 + .04 * grain(240, 640, 1, 1) + .10 * grain(240, 640, 9, 14)); yy = np.arange(240)[:, None, None] / 240
for e in (.46, .60, .82): lea *= 1 - .28 * np.exp(-((yy - e + .03 * np.sin(np.arange(640) / 40.)[None, :, None]) / .014) ** 2) + .16 * np.exp(-((yy - e - .035) / .02) ** 2)
lea[:52] *= 1.22; lea[52:58] *= .45; lea[5:9] *= .6
hand = nd.gaussian_filter(per_point(W_[:, [i for n, i in GI.items() if 'Hand' in n or n in ('RightForeArm', 'LeftForeArm')]].sum(1)), 2); T[:] += (even[..., None] ** .8 * np.array([.165, .114, .083]) - T) * (S(.4, .7, hand) * (PX < -60))[..., None]
hand0 = nd.gaussian_filter(per_point(W_[:, [i for n, i in GI.items() if 'Hand' in n or 'ForeArm' in n]].sum(1)), 2); ru = S(.03, .09, l0 - nd.gaussian_filter(l0, 14)) * S(.06, .14, tone[..., 2] - tone[..., 0]) * front_; sh_ = 0; kn_ = np.maximum(np.hypot((PX + 124) / 26, (PY - 801) / 34) < 1, np.hypot((PX - 116) / 28, (PY - 801) / 34) < 1); ru = nd.gaussian_filter((ru * np.maximum(sh_, kn_)).astype(np.float32), .8); T[:] += (np.array([.22, .74, .95]) - T) * np.clip(ru * 1.3, 0, 1)[..., None]  # the runes of the knees glow again
for x0, y0 in ((-137, 236), (118, 246)):  # the rune of the card on both shoulders
    c = take((259 + (PX - x0)).ravel(), (215 + (PY - y0)).ravel()).reshape(T.shape); m = np.clip((np.minimum(c[..., 1], c[..., 2]) - c[..., 0] - .10) / .18, 0, 1) * (np.abs(PX - x0) < 29) * (np.abs(PY - y0) < 32) * S(0, .25, cn) * (hw_ < .1) * (hand0 < .3) * on; T[:] += (np.array([.22, .74, .95]) - T) * m[..., None]
for px_, w_, a__, b__ in ((-112, 24, 286, 336), (49, 24, 284, 368)): tint(nd.gaussian_filter((front_ * (np.abs(PX - px_) < w_) * (PY > a__) * (PY < b__) * (tone.min(-1) > .22) * (sat_ < .40) * (l0 > .34)).astype(np.float32), 1), (.24, .155, .105), .7)  # strips of paper into leather
o = np.array([.0, 0, 1 - 463 / 1195]); trunk = Q0[arms_v < .3]; hd1 = lambda q_: (q_[:, :2] - hm_) @ hs_; hf1 = lambda q_: (q_[:, :2] - hm_) @ hf_
def before(d0, z0, w=.014): m = (np.abs(hd1(trunk) - d0) < w) & (np.abs(trunk[:, 2] - z0) < w); return hf1(trunk[m]).max() if m.any() else 0
gc = Q0[(np.abs(Q0[:, 1] * 1195 + 65) < 34) & (np.abs((1 - Q0[:, 2]) * 1195 - 463) < 34) & (Q0[:, 0] > .02)]; dg = float(np.median(hd1(gc))); fg = float(np.percentile(hf1(gc), 90)); print('buckle', dg, fg)
at3 = lambda d0, f0, z0: np.r_[hm_ + hs_ * d0 + hf_ * f0, z0]; plaque('buckle', take(*np.meshgrid(np.linspace(391, 459, 120), np.linspace(384, 452, 120))), at3(dg, fg - .003, 1 - 463 / 1195), (*hf_, 0), .0385, {'Hips': 1.}, (1440, 270), .009)
def apron(name, src, z0, z1, wide, lift, at_, size, point):
    # a cloth from the belt between the knees: every side of it goes with its own leg
    nv, nu = 20, 11; v, u = np.meshgrid(np.linspace(0, 1, nv), np.linspace(-1, 1, nu), indexing='ij'); k_ = 1 - point * np.abs(u); z = z0 - (z0 - z1) * v * (1 - point * np.abs(u)); dd = dg + u * np.interp(v, [0, 1], wide) / 2; f0 = np.array([[before(x, y) for x, y in zip(a, b)] for a, b in zip(dd, z)]); f0 = nd.maximum_filter(f0, 3); f0 = nd.gaussian_filter(np.maximum(f0, f0.max(1, keepdims=True) - .03), (1.6, 1.2), mode='nearest') + lift; f0[0] = np.minimum(f0[0], fg - .012)
    w, h = size; ax, ay = at_; at[N + ay:N + ay + h, ax:ax + w] = src; P = at3(0, 0, 0)[None, None] + np.stack([hs_[0] * dd + hf_[0] * f0, hs_[1] * dd + hf_[1] * f0, z], -1); UV = np.stack([ax + 3 + (u + 1) / 2 * (w - 6), N + ay + 3 + v * (1 - point * np.abs(u)) * (h - 6)], -1).reshape(-1, 2); W0 = np.zeros((nv * nu, len(GI)), np.float32); s_ = S(-.7, .7, u).ravel(); dn = (S(.0, .5, v) * .97).ravel()
    # it moves as the leg under it does: the weights of the body behind each point, evened out
    k_ = np.nonzero(W_[:, [GI['Hips'], GI['LeftUpLeg'], GI['RightUpLeg']]].sum(1) > .8)[0]; _, ii = cKDTree(Q0[k_]).query(P.reshape(-1, 3), k=30); w3 = W_[k_][:, [GI['Hips'], GI['LeftUpLeg'], GI['RightUpLeg']]][ii].mean(1).reshape(nv, nu, 3); w3 = nd.gaussian_filter(w3, (1.2, 1.6, 0), mode='nearest'); w3 /= w3.sum(-1, keepdims=True); W0[:] = 0
    for c_, n_ in enumerate(('Hips', 'LeftUpLeg', 'RightUpLeg')): W0[:, GI[n_]] = w3[..., c_].ravel()
    F = sheet(nv, nu); P0 = P.reshape(-1, 3); f_ = F[60]; F = F if np.cross(P0[f_[1]] - P0[f_[0]], P0[f_[2]] - P0[f_[0]]) @ np.r_[hf_, 0] > 0 else [x[::-1] for x in F]
    add(name, P0, F, UV, W0); P1 = P0 - np.r_[hf_, 0] * .005; add(name + 'b', P1, [x[::-1] for x in F], UV, W0); rim = [j for j in range(nu)] + [i * nu + nu - 1 for i in range(1, nv)] + [(nv - 1) * nu + j for j in range(nu - 2, -1, -1)] + [i * nu for i in range(nv - 2, 0, -1)]; V = np.concatenate([P0[rim], P1[rim]]); n_ = len(rim); F = [(i, (i + 1) % n_, n_ + (i + 1) % n_, n_ + i) for i in range(n_)]; f_ = F[n_ // 2]; F = F if np.cross(V[f_[1]] - V[f_[0]], V[f_[2]] - V[f_[0]]) @ (V[f_[0]] - P0.mean(0)) > 0 else [x[::-1] for x in F]; add(name + 'r', V, F, np.tile(UV[rim], (2, 1)), np.tile(W0[rim], (2, 1)))
gy, gx = np.mgrid[0:230, 0:150] / np.array([229., 149.])[:, None, None]; front_pic = take(424 + (gx * 2 - 1) * np.interp(gy, [0, 1], [40, 52]), 448 + gy * 240); e_1 = np.minimum(np.minimum(gx, 1 - gx) * 150, (1 - gy) * 230 - np.abs(gx * 2 - 1) * .20 * 230)
cl_ = np.array([.185, .075, .27]) * (1 + .06 * grain(230, 150, 1, 1) + .10 * grain(230, 150, 30, 5)); bad = 1 - there(424 + (gx * 2 - 1) * np.interp(gy, [0, 1], [40, 52]), 448 + gy * 240); front_pic += (np.array([.42, .31, .17]) * (1 + .1 * grain(230, 150, 4, 4)) - front_pic) * np.maximum(1 - S(6, 9, e_1), 0)[..., None]
front_pic *= 1 - .38 * (1 - S(.35, .6, front_pic.max(-1)))[..., None]; under_pic = cl_ * .75 + (np.array([.33, .22, .13]) - cl_ * .75) * (1 - S(5, 8, np.minimum(np.minimum(gx, 1 - gx) * 150, (1 - gy) * 230 - np.abs(gx * 2 - 1) * .22 * 230)))[..., None]
apron('tabard2', under_pic, 1 - 480 / 1195, 1 - 800 / 1195, (.066, .092), .004, (1100, 270), (150, 230), .22); apron('tabard', front_pic, 1 - 480 / 1195, 1 - 735 / 1195, (.070, .084), .011, (1262, 270), (150, 230), .20)
at[N + 180:N + 240, 1100:1160] = np.array([.24, .24, .25]) * (1 + .10 * grain(60, 60, 3, 3)); hq = np.linspace(0, 2 * np.pi, 25); od, oz = -.074, 1 - 545 / 1195; of = before(od, oz, .03) + .010  # the steel snap hook on her hip
hose('hook', [at3(od + .015 * np.cos(a) * (1 + .15 * np.sin(a)), of + .004 * np.sin(a), oz + .026 * np.sin(a)) for a in hq],   .0036, (1104, N + 184, 1156, N + 236), {'Hips': 1.}, 40, 8); turned('hook', [(.005, -.009), (.0065, -.008), (.0065, .008), (.005, .009)], (at3(od, of + .004, oz + .031), (0, 0, 1), (*hs_, 0), (*hf_, 0)), g, {'Hips': 1.}, 12)
e_, w_ = E_('RightForeArm'), E_('RightHand'); 
q = verts(); v_ = (w_ - e_) / np.linalg.norm(w_ - e_); s_ = (q - e_) @ v_ / np.linalg.norm(w_ - e_)
near_ = cKDTree(Q0).query(q)[1]; k_ = S(.4, .8, W_[near_, GI['RightForeArm']]) * S(-.25, .02, s_) * S(.97, .86, s_); ax_ = e_ + np.outer(s_, w_ - e_); q += (ax_ - q) * (.38 * k_)[:, None]; put(q)  # the old sleeve goes well inside the gauntlet, or it comes through when the arm bends
gauntlets(lea, .008, {'Right': (e_ - (w_ - e_) * .02, w_ + (w_ - e_) * .02)}); other_arm()
q = verts(); u_, l_ = E_('LeftArm'), E_('LeftForeArm'); h_ = E_('LeftHand'); d_ = (h_ - l_) / np.linalg.norm(h_ - l_); s_ = (q - l_) @ d_; r_ = np.linalg.norm(q - l_ - np.outer(s_, d_), axis=1); w3_ = W_[cKDTree(Q0).query(q)[1]]
k = (s_ > -.05) & (r_ > .024) & (r_ < .06) & (w3_[:, GI['LeftArm']] + w3_[:, GI['LeftForeArm']] > .5); ax_ = l_ + np.outer(np.minimum(s_, .012), d_); q[k] = ax_[k] + (q[k] - l_ - np.outer(s_[k], d_)) * (.024 / r_[k])[:, None]; put(q); print('elbow', k.sum())  # scraps of the old sleeve do not stick out over the cuff
finish()
