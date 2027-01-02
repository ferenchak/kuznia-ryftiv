# Lumiel (kit.py svit runs this): Zinael's rigged body, its hood left empty but for two lights, a closed robe with the circuits of the card, two stoles, a brass collar.
exec(open(__file__.rsplit('/', 1)[0] + '/robe.py').read(), globals())
fc_ = (hv_ > .3) & (np.abs(qx) < 26) & (qy > 90) & (qy < 165) & ~purple & ~brass_; VOID = float(np.percentile(Q0[fc_][:, 0], 98)) - .042; print('face', VOID + .042, Q0[brass_ & (hv_ > .2) & (qy < 60)][:, 0].max())
# flat under the plate, and her own tabard goes
smooth(S(.5, .9, W_[:, [GI[n] for n in ('Spine', 'Spine1', 'Spine2')]].sum(1)) * S(.02, .05, Q0[:, 0]) * (np.abs(qx) < 95) * S(250, 275, qy) * (1 - S(395, 415, qy)), 60)
q = verts(); m_ = S(40, 60, qy) * (1 - S(225, 245, qy)) * S(.3, .6, hv_) * (np.abs(qx) < np.interp(qy, [40, 62, 100, 150, 190, 222, 236], [0, 30, 60, 76, 70, 46, 24])); br_ = brass_ & (hv_ > .2) & (qy < 245) & ((np.abs(qx) > .74 * np.interp(qy, [40, 62, 100, 150, 190, 222, 236], [0, 34, 70, 92, 84, 56, 30])) | (qy < 62)); m_ *= S(.006, .024, cKDTree(Q0[br_]).query(Q0)[0]); q[:, 0] += (np.minimum(q[:, 0], VOID) - q[:, 0]) * m_; put(q)  # the face sinks into the dark
drop((np.abs(qx) < 72) & (qy > 540) & (Q0[:, 0] > .015) & (purple | brass_) & (qy < 1100) & (W_[:, GI['LeftForeArm']] + W_[:, GI['RightForeArm']] < .1))

crumbs()

# ---------- the body in the colours of the card ----------
vio = np.array([.215, .125, .215]); brz = np.array([.40, .285, .150]); iron = np.array([.205, .195, .21]); lil = np.array([.42, .37, .46])
plum = plum * (1 - S(.1, .3, wax)); bl = np.concatenate([a + (b - a) * np.linspace(0, 1, 30)[:, None] for s_ in ('Left', 'Right') for a, b in ((E_(s_ + 'Leg'), E_(s_ + 'Foot')), (E_(s_ + 'Foot'), E_(s_ + 'ToeBase')), (E_(s_ + 'Foot'), E_(s_ + 'Foot') * [1, 1, .1] - [.02, 0, 0]))]); near_ = (1 - S(.058, .066, cKDTree(bl).query(np.stack([X, Y, Z], -1).reshape(-1, 3))[0].reshape(X.shape)))
boot = np.maximum(near_ * (1 - S(.4, .7, plum) * (PY < 1040)), S(1085, 1095, PY)) * S(930, 950, PY); tint(plum * (1 - lit), vio, .9); tint(S(.25, .6, lit), vio * .85, 0.3)
tint(steel_ * (1 - S(930, 950, PY)), iron * 1.05, .9); tint(steel_ * S(.3, .6, legs) * S(560, 580, PY) * (1 - S(930, 950, PY)), vio * .6, .6); rag = S(880, 920, PY) * (1 - boot); tint(rag * (1 - gold_ * (even > .9) * (PY < 1000)), vio * .9, .8); tint(boot, np.array([.215, .155, .095]), 1.3); tint(boot * S(1.05, .7, even), np.array([.12, .082, .05]), .6)
trim = gold_ * np.maximum((PY < 245) * (np.abs(PX) < np.interp(PY, [0, 165, 240], [112, 106, 66])) * (X > .0), S(590, 605, PY)) * (1 - boot); tint(trim, lil, .8); tint(gold_ * (1 - trim), np.array([.46, .33, .165]), .9)
paper = (np.abs(np.abs(PX) - 122) < 32) * (PY > 288) * (PY < 385) * ((X > .03) | (X < -.05)) * soft((R_ > .42) & (R_ - B_ > .10)); T += (tone * .9 - T) * np.clip(paper, 0, 1)[..., None]
rope = soft((gold_ > .3) & (PY > 465) & (PY < 612) & (np.abs(PX) > 36) & (np.abs(PX) < 185) & (arms < .3), 2.5); g_ = S(60, 150, np.abs(PX))[..., None]; c_ = np.array([.16, .72, .86]) * (1 - g_) + np.array([.60, .30, .95]) * g_; k_ = (soft((gold_ > .25) & (PY > 462) & (PY < 615) & (arms < .3), 1.5) * (np.abs(PX) > 30))[..., None]; T += ((c_ * (.34 + .42 * S(-.6, .8, O[..., 5]))[..., None] * np.clip(even[..., None], .6, 1.1) + .55 * (S(.72, .92, O[..., 5]) * (1 - S(.0, .25, np.abs(O[..., 3]) - .35)))[..., None] * np.array([.6, .7, .8])) - T) * np.clip(k_ * 1.3, 0, 1)  # her ropes become the glass hoses
tint(S(.5, .8, hand) * steel_, np.array([.215, .130, .085]), .8); tint(S(.45, .7, hand) * (1 - gold_), np.array([.215, .130, .085]), .7)
edge_ = steel_ * S(.3, .6, up_ + fore) * (1 - S(.3, .6, hand)) * S(1.12, 1.35, even); tint(edge_, np.array([.50, .36, .18]), .5)  # the raised edges of her plates in brass
T += (np.array([.012, .008, .018]) - T) * np.clip(np.maximum(inside, skin), 0, 1)[..., None]
dk = S(.2, .5, nw_ + hw_) * (PY > 170) * (PY < 240) * (np.abs(PX) < 62) * (1 - gold_); T *= (1 - .9 * dk)[..., None]
# the shoulders, the breastplate, the bracers
for sg in (-1, 1): m = S(.3, .6, up_) * S(.25, .55, NX) * (1 - S(66, 76, np.abs(PX - sg * 143))) * S(172, 182, PY) * (1 - S(300, 312, PY)) * (1 - S(.1, .3, wax)) * (sg * PX > 78); dx = sg * PX; paint(m, 408 - (dx - 82) * 1.62, 150 + (PY - 178) * 1.14, .95)
ch = S(.2, .5, NX) * (1 - S(.25, .5, arms)) * (1 - S(.25, .5, hw_)); ax_ = np.abs(PX); paint(ch * S(226, 234, PY) * (1 - S(398, 410, PY)) * (1 - S(66, 74, ax_)) * (1 - S(.1, .3, wax)), 493 - ax_ * .78, np.interp(PY, [226, 345, 410], [212, 320, 385]), .95)
m = S(.4, .7, fore) * (1 - S(.3, .6, hand)) * S(.2, .5, NX) * (PX > 120) * S(408, 420, PY) * (1 - S(540, 552, PY)); paint(m, 300 - (PX - 222) * .95, 438 + (PY - 480) * .85, .78)

gr = 1 - S(.14, .30, (T.max(-1) - T.min(-1)) / np.maximum(T.max(-1), .05)); T *= (1 - gr * .30 * (1 - S(.3, .5, hw_)) * (PY < 560))[..., None]  # bare steel as dark as on the card
# ---------- collar, robe, tabard, stoles ----------
g, i, gl, lth = patches(); print('neck', E_('Neck'), E_('Head'))
pic = side_by_side(lambda y, x: take(493 - np.abs(x) * 70, np.interp(np.abs(x), [0, .5, .93, 1], [181, 172, 158, 158]) + y * np.interp(np.abs(x), [0, .5, 1], [66, 52, 44])), 120, 560)
ring_('collar', pic, 1.75, (-.004, 8 / 1195), (.056, .058), lambda a: 1 - (262 - 26 * np.minimum(np.abs(a), 1.75) / 1.75) / 1195, lambda a: 1 - (198 - 22 * np.abs(a) / 1.75) / 1195, (16, 16), {'Spine2': .7, 'Neck': .3}, .008)
def cloth_(y, x):  # the robe: the lit right side of the card, turned over for the other half; the woven band along the hem
    cy = 590 + y * 290; hx = np.interp(cy, [590, 700, 800, 880], [614, 630, 650, 668]); p = take(566 + np.abs(x) * (hx - 566) * .84, cy) * .86; p = p * (1 - .25 * (np.abs(x) < .45)[..., None]); lp = np.clip(p @ [.3, .55, .15], 0, .32)[..., None]; p = p * .25 + .75 * lp * vio / .158 * 1.15; b = S(.915, .925, y)[..., None]; q = take(395 + (np.abs((x * 3) % 2 - 1)) * 76, 978 + (y - .92) / .08 * 24) * 1.1; return p + (q - p) * b
strip('robe', side_by_side(cloth_, 355, 420), (1 - 470 / 1195, 1 - 960 / 1195), [8 / 1195] * 2, [.070, .100, .125, .145], .006, (16, 145), nv=30, nu=21, flat=.022, hold=.35, hem=lambda u: .03 * np.cos(u * 7), dark=BLACK)
robe_ = np.array([v.co[:] for v in new[-3].data.vertices]); from_ = np.concatenate([trunk, robe_, robe_ + [0, .004, .006], robe_ - [0, .004, .006]])
body2_ = W_[:, [GI['Head'], GI['Neck']] + [i for n, i in GI.items() if 'Arm' in n or 'Hand' in n or 'Shoulder' in n]].sum(1) < .25; tb0 = Q0[body2_]; r2_ = robe_ + [.010, 0, 0]; from2_ = np.concatenate([tb0, r2_, r2_ + [0, .005, .006], r2_ - [0, .005, .006]])
def tab(y, x): cy = 474 + y * 462; w = np.interp(cy, [474, 600, 870, 940], [56, 60, 66, 66]); cx = 498 + np.where((cy < 545) & (x > .5), -x, x) * w; return take(cx, cy)
strip('tabard', side_by_side(tab, 360, 130), (1 - 478 / 1195, 1 - 952 / 1195), [8 / 1195] * 2, [.046, .053, .058], .007, (446, 145), point=.13, from_=from_)
L = lambda cy: (np.interp(cy, [215, 345, 400, 600, 755], [421, 417, 413, 411, 407]), np.interp(cy, [215, 345, 400, 600, 755], [13, 19, 21, 31, 33])); Rr = lambda cy: (np.interp(cy, [215, 345, 400, 600, 755], [537, 556, 568, 586, 594]), np.interp(cy, [215, 345, 400, 600, 755], [13, 15, 17, 24, 27]))
def stole(sg):
    def f(y, x):
        cy = 218 + y * 548; top = cy < 350; cy = np.where(top, cy + 344, cy); a, b = L(cy), Rr(cy); use = (top | (cy < 400) | (cy > 548)) if sg < 0 else top
        return np.where(use[..., None], take(a[0] + (x if sg < 0 else -x) * a[1] * .96, cy), take(b[0] + x * b[1] * .94, cy)) * np.array([.72, .72, .76])
    return side_by_side(f, 360, 80)
spine = ('Hips', 'LeftUpLeg', 'RightUpLeg', 'Spine', 'Spine1', 'Spine2')
for sg, ax in ((-1, 592), (1, 690)): strip('stole', stole(sg), (1 - 232 / 1195, 1 - 800 / 1195), [8 / 1195 + sg * c / 1195 for c in (50, 62, 66, 66, 72, 78, 84)], [.013, .016, .019, .023, .026], .005, (ax, 145), spine, -.03 * 0, nv=40, nu=6, from_=from2_, flat=.012, even_=(.8, .6), mf=(1, 3))
plaque('buckle', take(*np.meshgrid(np.linspace(474, 533, 110), np.linspace(414, 486, 110))), (wall(8 / 1195, 1 - 462 / 1195) + .004, 8 / 1195, 1 - 462 / 1195), (1, 0, .05), .034, {'Hips': 1.}, (800, 146), .012)
nr, nt = 9, 41; rr, tt = np.meshgrid(np.linspace(0, 1, nr), np.linspace(-np.pi, np.pi, nt), indexing='ij'); ly = 138 - np.cos(tt) * np.where(np.cos(tt) > 0, 94, 78) * rr; lx = np.sin(tt) * rr * .985 * np.interp(138 - np.cos(tt) * np.where(np.cos(tt) > 0, 94, 78), [44, 62, 100, 150, 190, 216], [2, 34, 68, 88, 82, 62]); P0 = np.stack([VOID + .020 + .010 * rr ** 2, (lx + 8) / 1195, 1 - ly / 1195], -1).reshape(-1, 3); F = sheet(nr, nt); f = F[nt * 4]; F = F if np.cross(P0[f[1]] - P0[f[0]], P0[f[2]] - P0[f[0]])[0] > 0 else [x[::-1] for x in F]; add('void', P0, F, np.tile([BLACK], (len(P0), 1)), G)  # a smooth darkness over what was a face
for sg, (x0, y0, x1, y1), ax in ((-1, (252, 178, 318, 226), 1090), (1, (552, 232, 592, 282), 1090)):
    if sg < 0: gem(sg, take(*np.meshgrid(np.linspace(x0, x1, 110), np.linspace(y0, y1, 110))), .030, (930, 220))
    else: gem(sg, take(*np.meshgrid(np.linspace(x1, x0, 110), np.linspace(y0, y1, 110))), .026, (930, 335))
ew, eh = 150, 60; at[N + 146:N + 146 + eh, 930:930 + ew] = take(*np.meshgrid(np.linspace(430, 498, ew), np.linspace(92, 119, eh))); ep = at[N + 146:N + 146 + eh, 930:930 + ew]; ep *= S(.16, .42, ep.max(-1))[..., None]; gy, gx = np.mgrid[0:5, 0:9]; P0 = np.stack([np.full(45, VOID + .030), (8 + (gx.ravel() / 4 - 1) * 42) / 1195, 1 - (127 + (gy.ravel() / 2 - 1) * 16.5) / 1195], -1); F = sheet(5, 9); f = F[9]; F = F if np.cross(P0[f[1]] - P0[f[0]], P0[f[2]] - P0[f[0]])[0] > 0 else [x[::-1] for x in F]; add('eyes', P0, F, np.stack([932 + gx.ravel() / 8 * (ew - 4), N + 148 + gy.ravel() / 4 * (eh - 4)], -1), G)  # the two lights in the dark
finish()
