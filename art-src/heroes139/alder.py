# Old Alder (kit.py alder runs this): Zinael's rigged body with the bearded face of the card, a green coat open in front, a runed collar, a rune plate on the hip.
exec(open(__file__.rsplit('/', 1)[0] + '/robe.py').read(), globals())
smooth(S(.5, .9, W_[:, [GI[n] for n in ('Spine', 'Spine1', 'Spine2')]].sum(1)) * S(.02, .05, Q0[:, 0]) * (np.abs(qx) < 95) * S(250, 275, qy) * (1 - S(395, 415, qy)), 60)
fc_ = (hv_ > .3) & (np.abs(qx) < 46) & (qy > 66) & (qy < 186) & (Q0[:, 0] > -.01) & ~purple; smooth(fc_ * free_ * S(128, 140, qy) * .8, 10)  # the soft mouth and chin go under the beard
q = verts(); m_ = fc_ * S(140, 160, qy) * (1 - S(182, 190, qy)) * (1 - S(20, 44, np.abs(qx))); q[:, 0] += .011 * m_; q[:, 2] -= .006 * m_; put(q)
hair = (vc[:, 0] > vc[:, 2] + .03) & (vc.max(1) < .36) & (hv_ > .3) & (np.abs(qx) > 30) & (qy > 130); q = verts(); q[:, 0] -= .022 * hair * free_ * S(130, 165, qy); put(q)  # her long hair stays back in the hood
drop((np.abs(qx) < 72) & (qy > 540) & (Q0[:, 0] > .015) & (purple | brass_) & (qy < 1100) & (W_[:, GI['LeftForeArm']] + W_[:, GI['RightForeArm']] < .1))

crumbs()

# ---------- the body in the colours of the card ----------
moss = np.array([.190, .172, .085]); iron = np.array([.185, .175, .18]); hide = np.array([.155, .105, .080]); brass = np.array([.46, .33, .165])
plum = plum * (1 - S(.1, .3, wax)); tint(plum * (1 - lit), moss, .9); tint(S(.25, .6, lit), moss * .85, .3)
below = S(.3, .6, legs) * (1 - S(.4, .7, plum)) * (1 - gold_); tint(steel_ * (1 - below), iron, .9); tint(below * (1 - S(760, 800, PY)), np.array([.120, .108, .104]), .8); tint(below * S(760, 800, PY), hide, 1.1)
bl = np.concatenate([a + (b - a) * np.linspace(0, 1, 30)[:, None] for s_ in ('Left', 'Right') for a, b in ((E_(s_ + 'Leg'), E_(s_ + 'Foot')), (E_(s_ + 'Foot'), E_(s_ + 'ToeBase')), (E_(s_ + 'Foot'), E_(s_ + 'Foot') * [1, 1, .1] - [.02, 0, 0]))]); near_ = (1 - S(.058, .066, cKDTree(bl).query(np.stack([X, Y, Z], -1).reshape(-1, 3))[0].reshape(X.shape)))
boot = np.maximum(near_ * (1 - S(.4, .7, plum) * (PY < 1040)), S(1085, 1095, PY)) * S(930, 950, PY); tint(boot, hide, 1.2); rag = S(880, 920, PY) * (1 - boot); tint(rag * (1 - gold_ * (even > .9) * (PY < 1000)), moss * .9, .8)
paper = (np.abs(np.abs(PX) - 122) < 32) * (PY > 288) * (PY < 385) * ((X > .03) | (X < -.05)) * soft((R_ > .42) & (R_ - B_ > .10)); rope = soft((gold_ > .25) & (PY > 462) & (PY < 615) & (arms < .3), 1.5) * (np.abs(PX) > 30)
tint(gold_ * (1 - rag) * (1 - S(.3, .6, hw_) * (np.abs(PX) < 60) * (PY > 62)), brass, .9); tint(np.clip(rope * 1.3, 0, 1), np.array([.190, .125, .085]), 1.); T += (tone * .9 - T) * np.clip(paper, 0, 1)[..., None]
edge_ = steel_ * S(.3, .6, up_ + fore) * (1 - S(.3, .6, hand)) * S(1.12, 1.35, even); tint(edge_, np.array([.50, .36, .18]), .5); tint(S(.45, .7, hand) * (1 - gold_), np.array([.105, .092, .088]), .8)
# the face in the hood: the card's, over hers; what is left round it is shadow
fk = np.maximum(skin, inside); T += (np.array([.030, .026, .022]) - T) * np.clip(fk, 0, 1)[..., None]
fx, fy = 433 + PX * .93, np.interp(PY, [50, 107, 153, 192], [40, 84, 124, 163]); paint(S(.08, .2, hw_ + nw_) * S(.0, .3, NX) * (X > -.01) * S(56, 66, PY) * (1 - S(184, 192, PY)) * (1 - S(36, 46, np.abs(PX))), fx, fy, 1.05)
ear = soft((R_ > .40) & (G_ < R_ * .80) & (B_ > R_ * .50) & (PY < 200) & (np.abs(PX) > 46) & (np.abs(PX) < 76), 2) * S(.1, .3, hw_); T += (np.array([.030, .026, .022]) - T) * np.clip(ear * 2, 0, 1)[..., None]
dk = S(.2, .5, nw_ + hw_) * (PY > 186) * (PY < 240) * (np.abs(PX) < 62) * (1 - gold_); T *= (1 - .85 * dk)[..., None]
for sg in (-1, 1): m = S(.3, .6, up_) * S(.25, .55, NX) * (1 - S(66, 76, np.abs(PX - sg * 143))) * S(172, 182, PY) * (1 - S(312, 324, PY)) * (1 - S(.1, .3, wax)) * (sg * PX > 78); dx = sg * PX; paint(m, 322 - (dx - 82) * .92, 160 + (PY - 178) * 1.06, .95)
ch = S(.2, .5, NX) * (1 - S(.25, .5, arms)) * (1 - S(.25, .5, hw_)); ax_ = np.abs(PX); paint(ch * S(228, 236, PY) * (1 - S(338, 346, PY)) * (1 - S(84, 94, ax_)) * (1 - S(.1, .3, wax)), 397 + ax_ * .86, np.interp(PY, [228, 345], [216, 327]), .95); paint(ch * S(338, 346, PY) * (1 - S(412, 420, PY)) * (1 - S(84, 94, ax_)), 393 - ax_ * .84, np.interp(PY, [338, 420], [322, 400]), 1.)
m = S(.4, .7, fore) * (1 - S(.3, .6, hand)) * S(.2, .5, NX) * (PX > 120) * S(408, 420, PY) * (1 - S(540, 552, PY)); paint(m, 218 - (PX - 222) * .95, 452 + (PY - 480) * .85, .95)
gr = 1 - S(.14, .30, (T.max(-1) - T.min(-1)) / np.maximum(T.max(-1), .05)); T *= (1 - gr * .25 * (1 - S(.3, .5, hw_)) * (PY < 560))[..., None]

# ---------- collar, tabard, hip plate, the boss of the belt ----------
g, i, gl, lth = patches()
pic = side_by_side(lambda y, x: take(403 + x * 72, np.interp(x, [-1, -.5, 0, .5, 1], [166, 178, 183, 176, 164]) + y * np.interp(np.abs(x), [0, .6, 1], [50, 46, 40])), 120, 560)
ring_('collar', pic, 1.85, (-.004, 8 / 1195), (.064, .062), lambda a: 1 - (262 - 24 * np.abs(a) / 1.85) / 1195, lambda a: 1 - (208 - 20 * np.abs(a) / 1.85) / 1195, (16, 16), {'Spine2': .8, 'Neck': .2}, .006)
def tab(y, x): cy = 506 + y * 338; w = np.interp(cy, [506, 620, 780, 845], [44, 47, 50, 50]); return take(np.interp(cy, [506, 845], [386, 384]) + x * w, cy) * .82
strip('tabard', side_by_side(tab, 360, 150), (1 - 478 / 1195, 1 - 870 / 1195), [8 / 1195] * 2, [.046, .050, .052], .010, (446, 145), point=.17, dark=BLACK)
tb_ = np.array([v.co[:] for v in new[-3].data.vertices]); from_ = np.concatenate([trunk, tb_, tb_ + [0, .004, .006], tb_ - [0, .004, .006]])
def hip(y, x): cy = 492 + y * 166; return take(np.interp(cy, [492, 560, 600, 658], [516, 527, 538, 546]) + x * np.interp(cy, [492, 560, 600, 658], [42, 50, 54, 50]), cy)
strip('tasset', side_by_side(hip, 260, 150), (1 - 480 / 1195, 1 - 660 / 1195), [100 / 1195, 104 / 1195, 110 / 1195], [.034, .042, .044], .012, (600, 145), flat=.05, nv=16, from_=from_, dark=BLACK)
plaque('boss', take(*np.meshgrid(np.linspace(355, 431, 110), np.linspace(368, 444, 110))), (wall(8 / 1195, 1 - 440 / 1195) + .006, 8 / 1195, 1 - 440 / 1195), (1, 0, .05), .036, {'Hips': .6, 'Spine': .4}, (800, 146), .010)
finish()
