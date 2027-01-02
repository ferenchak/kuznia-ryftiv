# Stitch-9 (kit.py marta runs this): Danael's rigged body (danka) in the plain leather of a field surgeon, a diver's helmet with a lit window instead of a head, a flask on the hip.
PY = (1 - Z) * 1195; PX = Y * 1195; tone = T.copy(); hw_ = nd.gaussian_filter(per_point(W_[:, GI['Head']]), 1); arms_v = W_[:, [i for n, i in GI.items() if 'Arm' in n or 'Hand' in n]].sum(1); arms = per_point(arms_v); G = {'Head': 1.}
c0 = np.array([45, 0, 1060.]); a_, r_, o_ = .1499, .0225, -1.63; nD = np.array([np.sin(a_) * np.cos(r_), np.cos(a_) * np.cos(r_), np.sin(r_)]); nF = np.array([np.cos(a_), -np.sin(a_), 0]); nU = np.cross(nF, nD); nU *= np.sign(nU[2])  # the plane her old face is even about
def loc(p): q = np.asarray(p, float) * 1195 - c0; return np.stack([q @ nD - o_, q @ nF, q @ nU], -1)
def glo(d, f, h): return (c0 + (np.asarray(d, float) + o_)[..., None] * nD + np.asarray(f, float)[..., None] * nF + np.asarray(h, float)[..., None] * nU) / 1195
def turn_(v): return v[0] * nD + v[1] * nF + v[2] * nU


uvp = np.stack([uv[:, 0], 1 - uv[:, 1]], -1) * N
from scipy.sparse.csgraph import connected_components
nk = loc(np.array([[-.036, .008, .884]]))[0]
E_ = lambda n: np.array((arm.matrix_world @ arm.data.bones[pre + n].head_local)[:])
LA = W_[:, [i for n, i in GI.items() if n.startswith('Left') and ('ForeArm' in n or 'Hand' in n)]].sum(1); LA = {tuple(np.round(p.astype(np.float64), 5)) for p in Q0[LA > .5]}
smooth(S(.5, .9, W_[:, GI['RightHand']]) * (Q0[:, 1] < 0), 8)
smooth(S(.5, .9, W_[:, GI['RightForeArm']]) * (Q0[:, 1] < 0), 24, -.002)
q = verts(); pp = np.array([.0, 82 / 1195, 1 - 238 / 1195]); m_ = S(66, 100, q[:, 1] * 1195) * (1 - S(318, 350, (1 - q[:, 2]) * 1195)) * S(180, 200, (1 - q[:, 2]) * 1195) * (1 - W_[:, GI['Head']]); q += (pp - q) * (np.array([.16, .24, .16]) * m_[:, None]); put(q)  # the big pauldron nearer to the size of the other

# ---------- the old head goes ----------
lv = loc(Q0); vc = np.zeros((len(Q0), 3), np.float32); vc[tv] = tone[np.clip(uvp[tl][:, 1].astype(int), 0, N - 1), np.clip(uvp[tl][:, 0].astype(int), 0, N - 1)]; hv = (vc[:, 2] > vc[:, 1] * 1.08) | (vc[:, 0] > vc[:, 1] * 1.75)
gone = (W_[:, GI['Head']] > .4) | (hv & (W_[:, GI['Neck']] + W_[:, GI['Head']] > .3) & (Q0[:, 2] > .845)); gone |= (np.hypot(lv[:, 0] - nk[0], lv[:, 1] - nk[1]) < 40) & (lv[:, 2] > -78) & (lv[:, 2] < 40)
gone = {tuple(np.round(p.astype(np.float64), 5)) for p in Q0[gone]}; cut_away(lambda p: (k := tuple(np.round(np.array(p[:], np.float64), 5))) in gone or k in LA)
def crumbs(z=.80, least=400):
    q = verts(); k_ = np.unique(np.round(q, 5), axis=0, return_inverse=True)[1].ravel(); e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = k_[e.reshape(-1, 2)]; n = k_.max() + 1; l_ = connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1][k_]; c_ = np.bincount(l_); bad = {tuple(np.round(p.astype(np.float64), 5)) for p in q[(c_[l_] < least) & (q[:, 2] > z)]}; print('crumbs', len(bad)); cut_away(lambda p: tuple(np.round(np.array(p[:], np.float64), 5)) in bad)
crumbs()
hw_ = nd.gaussian_filter(per_point(W_[:, GI['Head']]), 1)

# ---------- the helmet ----------
ROW = [4, 9, 16, 26, 38, 52, 70, 92, 115, 135, 152, 172]; HALF = [2, 27, 41, 52, 60, 66, 71, 73, 72, 69, 62, 55]
def back(p, th, zz): r = np.exp(-((zz - .30) / .012) ** 2)[:, None, None] + np.exp(-((zz - .775) / .030) ** 4)[:, None, None]; return p + (np.array([.42, .31, .17]) * (1 + .1 * grain(480, 1000, 4, 4)) - p) * np.clip(r, 0, 1)
helm(343, ROW, HALF, (np.radians([0, 20, 40, 55, 64, 100, 180]), [1., .985, .945, .875, .82, .79, .80]), .998, (.235, .225, .225), deep=1.06, cx0=-.003, keel=.002, face=60, back=back, hole=.0)
for v in new[-1].data.vertices: v.co.z -= .014  # its dark lining stays under the crown
th = ((np.arange(1000) + .5) / 1000 * 2 - 1) * np.pi; cy = ROW[0] + (np.arange(480) + .5) / 480 * (ROW[-1] - ROW[0]); hw1 = np.interp(cy, ROW, HALF); m_ = ((1 - S(40, 47, cy))[:, None] * (1 - S(.42, .55, np.abs(th)))[None])[..., None]  # the rune over the brow is one, not two halves
pic = take(343 + np.sin(th)[None] * hw1[:, None] * .97, np.repeat(cy[:, None], 1000, 1)); at[N + 16:N + 496, 16:1016] += (pic - at[N + 16:N + 496, 16:1016]) * m_
g, i, gl, lth = patches(); G = {'Head': 1.}
for sg in (1, -1):  # the round caps over the ears
    fr_ = ((.002, sg * .0565, 1 - 92 / 1195), (-.05, sg * 1., 0), (sg * 1., .05, 0), (0, 0, 1.)); turned('cap', [(.0250, -.008), (.0262, .002), (.0250, .0085), (.0200, .0095)], fr_, i, G, 24); turned('cap', [(.0200, .0090), (.0190, .0140), (.0160, .0152), (.0140, .0135), (.0128, .0168), (.0070, .0200), (0, .0208)], fr_, g, G, 24)
# a leather bellows for a neck, a band with the clasp of the card, and the standing collar with its gold rim
na = 49; an, hv = np.meshgrid(np.linspace(-np.pi, np.pi, na), np.linspace(0, 1, 9)); fr = (1 + np.cos(an)) / 2; side = lambda V, F, k, want: F if (np.cross(V[F[k][1]] - V[F[k][0]], V[F[k][2]] - V[F[k][0]])[0] > 0) == want else [x[::-1] for x in F]
def round_neck(name, V, top, box, inner=False):
    V = V.reshape(-1, 3); w = np.zeros((len(V), len(GI)), np.float32); h = hv.ravel(); w[:, GI['Head']] = top * (1 - S(0, .55, h)); w[:, GI['Spine2']] = S(.25, .9, h) if top else 1; w[:, GI['Neck']] = 1 - w[:, GI['Head']] - w[:, GI['Spine2']]
    x0, y0, x1, y1 = box; add(name, V, side(V, sheet(9, na), 3 * (na - 1) + 24, not inner), np.stack([x0 + (an + np.pi) / (2 * np.pi) * (x1 - x0), y0 + hv * (y1 - y0)], -1).reshape(-1, 2), w)
yy = np.arange(100)[:, None, None] / 100; bel = np.array([.145, .092, .064]) * (1 + .10 * grain(100, 320, 3, 5)) * (.45 + .75 * np.abs(np.sin(yy * np.pi * 4.5))); at[N + 280:N + 380, 2380:2540] = bel[:, :160]
top_ = .890 - .030 * fr; round_neck('neck', np.stack([-.012 + np.cos(an) * (.044 + .002 * np.cos(hv * 28)), .003 + np.sin(an) * (.043 + .002 * np.cos(hv * 28)), top_ + (.806 - top_) * hv], -1), 1., (2384, N + 284, 2536, N + 376))
cw, ch = 640, 100; ga, gh = np.meshgrid(np.linspace(-np.pi, np.pi, cw), np.linspace(0, 1, ch)); cx_ = 343 - np.minimum(np.abs(ga) / 1.25, 1) * (68 - 32 * S(.45, .75, gh)); yt = np.interp(cx_, [275, 300, 320, 343], [176, 177, 178, 180]); at[N + 280:N + 380, 1720:1720 + cw] = take(cx_, yt + gh * 47) * .95 * (1 - .7 * S(.90, .97, gh))[..., None]
r_ = .050 + .012 * hv; top_ = .852 - .006 * fr; BV = np.stack([-.008 + np.cos(an) * r_ * 1.05, .003 + np.sin(an) * r_, top_ + (.800 - .012 * fr - top_) * hv], -1); q = verts(); q = q[(W_[:, GI['Head']] + W_[:, GI['Neck']] < .5) if len(q) == len(W_) else slice(None)]; tb_ = cKDTree(q[:, 1:])
for k in np.argwhere((hv > .3) & (np.abs(an) < 1.3)): y, x, z = BV[tuple(k)][1], *BV[tuple(k)][[0, 2]]; j = tb_.query_ball_point((y, z), .008); w = S(.3, .95, hv[tuple(k)]); BV[tuple(k)][0] = x + ((q[j, 0].max() + .0015 if j else x) - x) * w  # its lower edge lies on the breast
BV[..., 0] = nd.gaussian_filter(BV[..., 0], (.8, 1.2), mode=('nearest', 'wrap')); round_neck('band', BV, 0, (1722, N + 282, 1718 + cw, N + 378))
st = np.array([.215, .205, .205]) * (1 + .05 * grain(100, 640, 2, 3) + .10 * grain(100, 640, 12, 18)); k_ = np.exp(-((yy - .08) / .11) ** 6); st += (np.array([.46, .33, .175]) * (1 + .12 * grain(100, 640, 3, 4)) * (1.2 - 2.4 * np.abs(yy - .07)) - st) * k_; st *= 1 - .55 * np.exp(-((yy - .22) / .025) ** 2); st *= .55 + .55 * (1 - yy) ** .6; at[N + 390:N + 490, 1720:2360] = st
a0 = np.radians(40); an = a0 + (an + np.pi) * (2 * np.pi - 2 * a0) / (2 * np.pi); op = S(a0, np.radians(82), np.minimum(an, 2 * np.pi - an)); r_ = .0765 - .010 * hv ** .7 - .010 * (1 - op) * hv ** .5; top_ = .803 + .070 * op ** .7; CV = np.stack([-.012 + np.cos(an) * r_ * 1.02, .003 + np.sin(an) * r_, top_ + (.796 - .008 * op - top_) * hv], -1)  # open over the clasp
def horseshoe(V, box, inner): V = V.reshape(-1, 3); x0, y0, x1, y1 = box; F = sheet(9, na); f = F[3 * (na - 1) + 24]; F = F if (np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])[0] < 0) != inner else [x[::-1] for x in F]; add('collar', V, F, np.stack([x0 + (an - a0) / (2 * np.pi - 2 * a0) * (x1 - x0), y0 + hv * (y1 - y0)], -1).reshape(-1, 2), {'Spine2': 1.})
IV = CV.copy(); IV[..., 0] = -.012 + (CV[..., 0] + .012) * .94; IV[..., 1] = .003 + (CV[..., 1] - .003) * .94; horseshoe(CV, (1722, N + 392, 2358, N + 488), False); horseshoe(IV, (1724, N + 416, 2356, N + 480), True); RV = np.stack([CV[0], (CV[0] + IV[0]) / 2 + [0, 0, .0035], IV[0]]); F = sheet(3, na); f = F[24]; F = F if np.cross(RV.reshape(-1, 3)[f[1]] - RV.reshape(-1, 3)[f[0]], RV.reshape(-1, 3)[f[2]] - RV.reshape(-1, 3)[f[0]])[2] > 0 else [x[::-1] for x in F]; add('collar', RV.reshape(-1, 3), F, np.stack([1724 + np.tile(np.linspace(0, 1, na), 3) * 632, N + 394 + np.repeat([0, 4, 8], na)], -1), {'Spine2': 1.})

# ---------- the body in the paint of the card ----------
def frame_(l, r): v = E_(l) - E_(r); y = np.arctan2(v[0], v[1]); return np.array([np.sin(y), np.cos(y)]), np.array([np.cos(y), -np.sin(y)]), (E_(l) + E_(r))[:2] / 2
sat_ = tone.max(-1) - tone.min(-1); body_ = (1 - S(.3, .6, hw_)) * on; big = np.maximum(tone[..., 0], .05); warm_ = nd.gaussian_filter((tone[..., 0] - tone[..., 2]) / big, 1.5); red = nd.gaussian_filter(((tone[..., 0] > tone[..., 1] * 1.9) & (tone[..., 0] > tone[..., 2] * 1.25) & (PY > 215) & (PY < 330) & (X > -.05)).astype(np.float32), 2)
metal(gold=(1.02, .77, .44), dark=.52, k=.85, pure=.42); l = T @ [.3, .55, .15]; l0 = tone @ [.3, .55, .15]; even = np.clip(l0 / np.maximum(nd.gaussian_filter(l0, 22), .05), .5, 1.7)
def tint(mask, rgb, ev=1.): global T; T += (np.array(rgb, np.float32) * (even ** ev)[..., None] - T) * (np.clip(mask, 0, 1) * on)[..., None]
legs = nd.gaussian_filter(per_point(W_[:, [i for n, i in GI.items() if 'Leg' in n or 'Foot' in n or 'Toe' in n]].sum(1)), 2); A2 = nd.gaussian_filter(arms, 1.5); front_ = S(.1, .4, NX)
leather = nd.gaussian_filter(((warm_ > .22) & (warm_ < .52) & (l0 < .45)).astype(np.float32), 2) * S(396, 404, PY) * (1 - S(.3, .5, A2)); tint(leather, (.165, .112, .082))
knee = np.maximum(np.hypot((PX + 124) / 48, (PY - 801) / 60) < 1, np.hypot((PX - 116) / 52, (PY - 801) / 60) < 1) * front_
trous = S(.4, .7, legs) * S(470, 490, PY) * (1 - S(852, 862, PY)) * np.where(PY < 596, S(.35, .6, leather), 1) * (1 - knee); tint(trous, (.118, .108, .106)); tint(S(852, 862, PY) * S(.3, .6, np.maximum(legs, PY > 1000)), (.150, .102, .076)); tint(S(1168, 1174, PY), (.10, .085, .075))
for x0 in (-124, 116): paint(nd.gaussian_filter((np.hypot((PX - x0) / 46, (PY - 801) / 57) < 1).astype(np.float32), 1) * front_, 231 + (PX - x0) * .96, 753 + (PY - 801) * .88, .9)  # the kneecaps
for sg, c0_, cc in ((-1, (-122, -140, -152, -160, -186), (208, 207, 203, 197, 180)), (1, (132, 152, 170, 182, 206), (437, 439, 444, 450, 470))):  # the boots
    ks = [860, 920, 990, 1060, 1150]; dx = PX - np.interp(PY, ks, c0_); cx = np.interp(PY, ks, cc) + dx * 1.02; cy = np.interp(PY, [855, 900, 1060, 1175], [884, 922, 1072, 1178]); paint(front_ * (sg * PX > 20) * S(856, 864, PY) * (1 - S(34, 44, np.abs(dx) - S(1050, 1120, PY) * 14)) * there(cx, cy) * S(.3, .6, np.maximum(legs, PY > 1000)), cx, cy, .92)
tint(S(.45, .7, A2) * S(312, 320, PY), (.100, .092, .092)); left_ = PX > 0; tint(red * left_, (.42, .31, .175), .6)
cs_, cf_, cm_ = frame_('LeftArm', 'RightArm'); cd = ((X - cm_[0]) * cs_[0] + (Y - cm_[1]) * cs_[1]) * 1195; cn = O[..., 3] * cf_[0] + O[..., 4] * cf_[1]; cfw = (X - cm_[0]) * cf_[0] + (Y - cm_[1]) * cf_[1]; fr2 = S(.12, .45, cn) * (cfw > 0) * (1 - S(62, 74, np.abs(cd))) * (1 - S(.3, .5, A2))
cy = np.interp(PY, [205, 345], [214, 342]); cx = 342 + cd * .86; free = (1 - S(256, 264, cy - (395 - cx) * .95)) * (cd > 0); paint(fr2 * S(202, 212, PY) * (1 - S(338, 346, PY)), 342 - np.abs(cd) * .86, cy, .92); paint(fr2 * S(202, 212, PY) * (1 - S(338, 346, PY)) * free, cx, cy, .92)  # the right half where the syringe does not hide it, else the left one turned over
paint(fr2 * S(338, 346, PY) * (1 - S(400, 408, PY)), 291 - np.abs(cd) * .70, np.interp(PY, [340, 405], [343, 402]), .95)  # the buckled belts over the belly
hs_, hf_, hm_ = frame_('LeftUpLeg', 'RightUpLeg')
col_ = front_ * (np.hypot(X + .036, Y - .008) < .085) * S(182, 190, PY) * (1 - S(236, 244, PY)) * (np.abs(PX - 5) < 62); paint(nd.gaussian_filter(col_, 1.5), 344 + (PX - 5) * 1.0, np.interp(PY, [184, 200, 240], [178, 190, 222]), .95)  # the collar with its clasp
vi = S(.0, .04, T[..., 2] - T[..., 1] * 1.02) * S(.02, .05, T[..., 0] - T[..., 1] * .98) * body_ * (1 - S(.5, .7, T[..., 2])); T[:] += ((T @ [.3, .55, .15])[..., None] * np.array([1.02, .95, .92]) - T) * vi[..., None]
for x0, y0 in ((-137, 236), (118, 246)):  # the rune of the card on both shoulders
    c = take((218 + (PX - x0)).ravel(), (221 + (PY - y0)).ravel()).reshape(T.shape); m = np.clip((np.minimum(c[..., 1], c[..., 2]) - c[..., 0] - .10) / .18, 0, 1) * (np.abs(PX - x0) < 26) * (np.abs(PY - y0) < 30) * S(0, .25, cn) * (hw_ < .1) * on; T[:] += (np.array([.22, .74, .95]) - T) * m[..., None]
tint(nd.gaussian_filter((front_ * (np.abs(PX - 49) < 24) * (PY > 284) * (PY < 368) * (tone.min(-1) > .22) * (sat_ < .40) * (l0 > .34)).astype(np.float32), 1), (.24, .155, .105), .7)  # one seal is enough: the other papers into leather
c0, c1 = (np.hypot(PX + 112, PY - 254) < 21), None; paint(nd.gaussian_filter(c0.astype(np.float32), .8) * (tone[..., 0] > tone[..., 2] * 1.25) * front_, 267 + (PX + 112) * 1.04, 235 + (PY - 254) * 1.04, .98)
vial = nd.gaussian_filter(((np.abs(PX - 70) < 34) & (PY > 500) & (PY < 600) & (tone[..., 2] > tone[..., 1] * 1.35) & (l0 > .2)).astype(np.float32), 1) * front_; T[:] += (np.array([.38, .86, .20]) * np.clip(l0 * 2, .4, 1.1)[..., None] - T) * vial[..., None]  # the tube in the belt holds the green of the lantern
hand = nd.gaussian_filter(per_point(W_[:, [i for n, i in GI.items() if 'Hand' in n or n in ('RightForeArm', 'LeftForeArm')]].sum(1)), 2); T[:] += (even[..., None] ** .45 * np.array([.20, .142, .095]) - T) * (S(.4, .7, hand) * (PX < -60))[..., None]
lea = np.array([.225, .142, .095], np.float32) * (1 + .04 * grain(240, 640, 1, 1) + .10 * grain(240, 640, 9, 14)); yy = np.arange(240)[:, None, None] / 240
for e in (.50, .64, .84): lea *= 1 - .28 * np.exp(-((yy - e + .03 * np.sin(np.arange(640) / 40.)[None, :, None]) / .014) ** 2) + .16 * np.exp(-((yy - e - .035) / .02) ** 2)
k_ = np.exp(-((yy - .27) / .045) ** 6); lea += (np.array([.42, .31, .17]) * (1 + .12 * grain(240, 640, 4, 4)) * (1.15 - 3 * np.abs(yy - .27)) - lea) * k_; lea *= 1 - .5 * np.exp(-((yy - .33) / .012) ** 2)  # the brass hoop of the cuff

def dusk(A, k, m=1.): l = A @ [.3, .55, .15]; gr = (1 - S(.16, .34, (A.max(-1) - A.min(-1)) / np.maximum(A.max(-1), .05))) * m; A *= (1 - gr * (1 - k - .0 * l))[..., None]  # bare steel goes to the dark iron of the card, brass and runes stay
H_ = at[N + 16:N + 496, 16:1016]; dusk(H_, .74); dusk(T, .76); low_ = S(840, 860, PY); l = T @ [.3, .55, .15]; T *= (1 - low_ * (1 - np.minimum(1, (.30 + (l - .30) * .25) / np.maximum(l, .30))))[..., None]  # no chrome on the boots

# ---------- belt, tabard, flask ----------
o = np.array([.0, 0, 1 - 463 / 1195]); trunk = Q0[arms_v < .3]; hd1 = lambda q_: (q_[:, :2] - hm_) @ hs_; hf1 = lambda q_: (q_[:, :2] - hm_) @ hf_
def before(d0, z0, w=.014): m = (np.abs(hd1(trunk) - d0) < w) & (np.abs(trunk[:, 2] - z0) < w); return hf1(trunk[m]).max() if m.any() else 0
gc = Q0[(np.abs(Q0[:, 1] * 1195 + 65) < 34) & (np.abs((1 - Q0[:, 2]) * 1195 - 463) < 34) & (Q0[:, 0] > .02)]; dg = float(np.median(hd1(gc))); fg = float(np.percentile(hf1(gc), 90)); print('buckle', dg, fg)
at3 = lambda d0, f0, z0: np.r_[hm_ + hs_ * d0 + hf_ * f0, z0]; plaque('buckle', take(*np.meshgrid(np.linspace(369, 417, 120), np.linspace(410, 458, 120))), at3(dg, fg - .003, 1 - 463 / 1195), (*hf_, 0), .0350, {'Hips': 1.}, (1440, 270), .007)
def apron(name, src, z0, z1, wide, lift, at_, size, point):
    # a cloth from the belt between the knees: every side of it goes with its own leg
    nv, nu = 20, 11; v, u = np.meshgrid(np.linspace(0, 1, nv), np.linspace(-1, 1, nu), indexing='ij'); k_ = 1 - point * np.abs(u); z = z0 - (z0 - z1) * v * (1 - point * np.abs(u)); dd = dg + u * np.interp(v, [0, 1], wide) / 2; f0 = np.array([[before(x, y) for x, y in zip(a, b)] for a, b in zip(dd, z)]); f0 = nd.maximum_filter(f0, 3); f0 = nd.gaussian_filter(np.maximum(f0, f0.max(1, keepdims=True) - .03), (1.6, 1.2), mode='nearest') + lift; f0[0] = np.minimum(f0[0], fg - .012)
    w, h = size; ax, ay = at_; at[N + ay:N + ay + h, ax:ax + w] = src; P = at3(0, 0, 0)[None, None] + np.stack([hs_[0] * dd + hf_[0] * f0, hs_[1] * dd + hf_[1] * f0, z], -1); UV = np.stack([ax + 3 + (u + 1) / 2 * (w - 6), N + ay + 3 + v * (1 - point * np.abs(u)) * (h - 6)], -1).reshape(-1, 2); W0 = np.zeros((nv * nu, len(GI)), np.float32); s_ = S(-.7, .7, u).ravel(); dn = (S(.0, .5, v) * .97).ravel()
    # it moves as the leg under it does: the weights of the body behind each point, evened out
    k_ = np.nonzero(W_[:, [GI['Hips'], GI['LeftUpLeg'], GI['RightUpLeg']]].sum(1) > .8)[0]; _, ii = cKDTree(Q0[k_]).query(P.reshape(-1, 3), k=30); w3 = W_[k_][:, [GI['Hips'], GI['LeftUpLeg'], GI['RightUpLeg']]][ii].mean(1).reshape(nv, nu, 3); w3 = nd.gaussian_filter(w3, (1.2, 1.6, 0), mode='nearest'); w3 /= w3.sum(-1, keepdims=True); W0[:] = 0
    for c_, n_ in enumerate(('Hips', 'LeftUpLeg', 'RightUpLeg')): W0[:, GI[n_]] = w3[..., c_].ravel()
    F = sheet(nv, nu); P0 = P.reshape(-1, 3); f_ = F[60]; F = F if np.cross(P0[f_[1]] - P0[f_[0]], P0[f_[2]] - P0[f_[0]]) @ np.r_[hf_, 0] > 0 else [x[::-1] for x in F]
    add(name, P0, F, UV, W0); P1 = P0 - np.r_[hf_, 0] * .005; add(name + 'b', P1, [x[::-1] for x in F], UV, W0); rim = [j for j in range(nu)] + [i * nu + nu - 1 for i in range(1, nv)] + [(nv - 1) * nu + j for j in range(nu - 2, -1, -1)] + [i * nu for i in range(nv - 2, 0, -1)]; V = np.concatenate([P0[rim], P1[rim]]); n_ = len(rim); F = [(i, (i + 1) % n_, n_ + (i + 1) % n_, n_ + i) for i in range(n_)]; f_ = F[n_ // 2]; F = F if np.cross(V[f_[1]] - V[f_[0]], V[f_[2]] - V[f_[0]]) @ (V[f_[0]] - P0.mean(0)) > 0 else [x[::-1] for x in F]; add(name + 'r', V, F, np.tile(UV[rim], (2, 1)), np.tile(W0[rim], (2, 1)))
gy, gx = np.mgrid[0:230, 0:150] / np.array([229., 149.])[:, None, None]; pic = take(346 + (gx * 2 - 1) * np.interp(gy, [0, .74, 1], [50, 53, 53]), 453 + gy * 236); apron('tabard', pic * .95, 1 - 476 / 1195, 1 - 712 / 1195, (.072, .082), .011, (1262, 270), (150, 230), .255)
# the flask: a flat bottle strapped to her left hip, its picture from the card
nb, nc = 17, 33; vb, tb = np.meshgrid(np.linspace(-1, 1, nb), np.linspace(-np.pi, np.pi, nc), indexing='ij'); rb = np.interp(vb, [-1, -.97, -.88, -.70, .0, .85, .97, 1], [0, .30, .62, .86, .98, 1., .92, 0]); se = lambda c_: np.sign(c_) * np.abs(c_) ** .62
nF_ = np.r_[hf_ * .62 + hs_ * .78, 0]; nF_ /= np.linalg.norm(nF_); nS_ = np.cross([0, 0, 1.], nF_); zc = 1 - 520 / 1195; dd = .104; oB = at3(dd, before(dd, zc, .03) + .004, zc); print('flask', oB)
P0 = (oB + nS_ * (se(np.sin(tb)) * rb * .041)[..., None] + nF_ * (se(np.cos(tb)) * rb * .021)[..., None] + np.array([0, 0, -1.]) * (vb * .054)[..., None]).reshape(-1, 3); u_ = se(np.sin(tb)) * rb
bw, bh = 220, 260; gy, gx = np.mgrid[0:bh, 0:bw] / np.array([bh - 1., bw - 1.])[:, None, None] * 2 - 1; fx, fy = 1560, N + 20; cxb = 466 + gy * 13 + gx * 43; cyb = 502 + gy * 62; at[fy:fy + bh, fx:fx + bw] = take(cxb, cyb); F = sheet(nb, nc); f_ = F[(nc - 1) * 8 + 16]; F = F if np.cross(P0[f_[1]] - P0[f_[0]], P0[f_[2]] - P0[f_[0]]) @ nF_ > 0 else [x[::-1] for x in F]
add('flask', P0, F, np.stack([fx + bw / 2 + u_.ravel() * (bw / 2 - 5), fy + bh / 2 + vb.ravel() * (bh / 2 - 4)], -1), {'Hips': .75, 'LeftUpLeg': .25}); turned('cork', [(.0085, -.004), (.0095, 0), (.0095, .010), (.0075, .013), (0, .014)], (oB + [0, 0, .052], (0, 0, 1), nS_, nF_), g, {'Hips': .75, 'LeftUpLeg': .25}, 14)

# ---------- two leather gauntlets ----------
e_, w_ = E_('RightForeArm'), E_('RightHand'); 
q = verts(); v_ = (w_ - e_) / np.linalg.norm(w_ - e_); s_ = (q - e_) @ v_ / np.linalg.norm(w_ - e_)
near_ = cKDTree(Q0).query(q)[1]; k_ = S(.4, .8, W_[near_, GI['RightForeArm']]) * S(-.25, .02, s_) * S(.97, .86, s_); ax_ = e_ + np.outer(s_, w_ - e_); q += (ax_ - q) * (.38 * k_)[:, None]; put(q)  # the old sleeve goes well inside the gauntlet, or it comes through when the arm bends
q = verts(); L_ = np.linalg.norm(w_ - e_); s_ = (q - e_) @ v_ / L_; d3 = q - e_ - np.outer(s_ * L_, v_); r_ = np.linalg.norm(d3, axis=1); lim = np.interp(s_, [.5, 1.02, 1.10, 1.22], [.021, .021, .028, .06]); w3_ = W_[near_]; k = (s_ > .5) & (s_ < 1.22) & (r_ > lim) & (w3_[:, [i for n, i in GI.items() if n.startswith('Right') and ('ForeArm' in n or 'Hand' in n)]].sum(1) > .5); q[k] -= d3[k] * (1 - lim[k] / r_[k])[:, None]; put(q); print('wrist', k.sum())  # nor the scraps of the old cuff round the wrist
gauntlets(lea, .008, {'Right': (e_ - (w_ - e_) * .02, w_ + (w_ - e_) * .02)}); other_arm()
q = verts(); u_, l_ = E_('LeftArm'), E_('LeftForeArm'); h_ = E_('LeftHand'); d_ = (h_ - l_) / np.linalg.norm(h_ - l_); s_ = (q - l_) @ d_; r_ = np.linalg.norm(q - l_ - np.outer(s_, d_), axis=1); w3_ = W_[cKDTree(Q0).query(q)[1]]
k = (s_ > -.05) & (r_ > .024) & (r_ < .06) & (w3_[:, GI['LeftArm']] + w3_[:, GI['LeftForeArm']] > .5); ax_ = l_ + np.outer(np.minimum(s_, .012), d_); q[k] = ax_[k] + (q[k] - l_ - np.outer(s_[k], d_)) * (.024 / r_[k])[:, None]; put(q); print('elbow', k.sum())  # scraps of the old sleeve do not stick out over the cuff
finish()
