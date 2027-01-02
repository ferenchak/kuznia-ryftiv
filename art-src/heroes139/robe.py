# What Lumiel and Old Alder share (svit.py and alder.py run this first): Zinael's rigged body (/tmp/w/zina-p.glb) without her face, and cloth that hangs on it.
from scipy.sparse.csgraph import connected_components
PY = (1 - Z) * 1195; PX = Y * 1195 - 8; tone = T.copy(); E_ = lambda n: np.array((arm.matrix_world @ arm.data.bones[pre + n].head_local)[:]); G = {'Head': 1.}
weight = lambda *names: nd.gaussian_filter(per_point(W_[:, [i for n, i in GI.items() if any(k in n for k in names)]].sum(1)), 1.5)
hw_ = weight('Head'); nw_ = weight('Neck'); arms = weight('Arm', 'Hand'); hand = weight('Hand'); fore = weight('ForeArm'); legs = weight('Leg', 'Foot', 'Toe'); up_ = weight('LeftArm', 'RightArm', 'Shoulder')
l0 = tone @ [.3, .55, .15]; even = np.clip(l0 / np.maximum(nd.gaussian_filter(l0, 22), .03), .5, 1.8); R_, G_, B_ = tone[..., 0], tone[..., 1], tone[..., 2]; soft = lambda m, s=1.2: nd.gaussian_filter(np.asarray(m, np.float32), s)
lit = soft((np.minimum(G_, B_) > R_ + .18) | (np.minimum(R_, B_) > G_ + .22) & (l0 > .25), 2.5)  # the glowing lines of her own dress
plum = soft((B_ > G_ + .015) & (R_ > G_ + .005) & (l0 < .30)); gold_ = soft((R_ - B_ > .13) & (R_ > .30) & (G_ > R_ * .62), 1.) * (1 - S(.3, .6, lit)); wax = soft((R_ > G_ * 2.1) & (R_ > .25) & (B_ < R_ * .6)); steel_ = soft((tone.max(-1) - tone.min(-1) < .07) & (l0 > .20), 1.5) * (1 - gold_); hide_ = soft((R_ - B_ > .05) & (l0 < .30) & (R_ > B_ * 1.5), 1.2) * (1 - gold_) * (1 - wax)
def tint(mask, rgb, ev=1.): global T; T += (np.array(rgb, np.float32) * (even ** ev)[..., None] - T) * (np.clip(mask, 0, 1) * on)[..., None]
front_ = S(.1, .4, NX)
# the opening of the hood: inside the trim everything is shadow
half = np.interp(PY, [40, 62, 100, 150, 190, 222, 236], [0, 34, 70, 92, 84, 56, 30]); inside = S(.25, .5, hw_ + nw_) * (1 - S(-4, 2, np.abs(PX) - half)) * (X > -.02) * (1 - gold_ * (np.abs(PX) > half * .62)); skin = soft((R_ > B_ + .03) & (hw_ > .3) & (PY > 50), 2) * (1 - gold_ * (np.abs(PX) > half * .62))
vc = np.zeros((len(Q0), 3), np.float32); uvp = np.stack([uv[:, 0], 1 - uv[:, 1]], -1) * N; vc[tv] = tone[np.clip(uvp[tl][:, 1].astype(int), 0, N - 1), np.clip(uvp[tl][:, 0].astype(int), 0, N - 1)]; qx, qy = Q0[:, 1] * 1195 - 8, (1 - Q0[:, 2]) * 1195; hv_ = W_[:, GI['Head']] + W_[:, GI['Neck']]
purple = (vc[:, 2] > vc[:, 1] + .01) & (vc.max(1) < .42); brass_ = (vc[:, 0] - vc[:, 2] > .13) & (vc[:, 1] > vc[:, 0] * .62)
trunk = Q0[W_[:, [i for n, i in GI.items() if 'Arm' in n or 'Hand' in n or 'Shoulder' in n]].sum(1) < .3]
def drop(mask): gone = {tuple(np.round(p.astype(np.float64), 5)) for p in Q0[mask]}; cut_away(lambda p: tuple(np.round(np.array(p[:], np.float64), 5)) in gone)
def wall(d0, z0, w=.013, from_=None): q = trunk if from_ is None else from_; m = (np.abs(q[:, 1] - d0) < w) & (np.abs(q[:, 2] - z0) < w); return q[m][:, 0].max() if m.any() else -.05


def strip(name, src, zs, cs, hs, lift, at_, bones=('Hips', 'LeftUpLeg', 'RightUpLeg'), point=0., nv=26, nu=9, even_=(1.6, 1.2), from_=None, flat=.03, thick=.004, hem=None, dark=None, hold=0., mf=3):
    """Cloth that hangs in front of the body: zs top and bottom, cs and hs its middle and half width (left is +) down the strip; it lies on what is behind it and moves with that."""
    v, u = np.meshgrid(np.linspace(0, 1, nv), np.linspace(-1, 1, nu), indexing='ij'); q_ = np.linspace(0, 1, len(cs)); z = zs[0] + (zs[1] - zs[0]) * v * (1 - point * np.abs(u)); z = z if hem is None else zs[0] + (z - zs[0]) * (1 + hem(u)); dd = np.interp(v, q_, cs) + u * np.interp(v, np.linspace(0, 1, len(hs)), hs)
    f = np.array([[wall(a, b, from_=from_) for a, b in zip(x, y)] for x, y in zip(dd, z)]); f = nd.maximum_filter(f, mf); f = np.maximum(f, f.max(1, keepdims=True) - flat); f = nd.gaussian_filter(f, even_, mode='nearest') + lift
    h, w = src.shape[:2]; ax, ay = at_; at[N + ay:N + ay + h, ax:ax + w] = src; P0 = np.stack([f, dd, z], -1).reshape(-1, 3); UV = np.stack([ax + 2 + (u + 1) / 2 * (w - 4), N + ay + 2 + v * (1 - point * np.abs(u)) * (h - 4)], -1).reshape(-1, 2)
    ids = [GI[b] for b in bones]; k_ = np.nonzero(W_[:, ids].sum(1) > .8)[0]; _, ii = cKDTree(Q0[k_]).query(P0, k=30); w3 = W_[k_][:, ids][ii].mean(1).reshape(nv, nu, len(ids)); w3 = nd.gaussian_filter(w3, (1.2, 1.6, 0), mode='nearest'); w3 /= w3.sum(-1, keepdims=True); w3 *= 1 - hold * (np.arange(len(ids)) > 0) * S(0, .5, np.abs(u))[..., None]; w3[..., 0] += 1 - w3.sum(-1); W0 = np.zeros((nv * nu, len(GI)), np.float32); W0[:, ids] = w3.reshape(-1, len(ids))
    F = sheet(nv, nu); i_ = F[len(F) // 2]; F = F if np.cross(P0[i_[1]] - P0[i_[0]], P0[i_[2]] - P0[i_[0]])[0] > 0 else [x[::-1] for x in F]; P1 = P0 - [thick, 0, 0]; back_ = UV if dark is None else np.tile([dark], (len(UV), 1)); add(name, P0, F, UV, W0); add(name + 'b', P1, [x[::-1] for x in F], back_, W0)
    rim = [j for j in range(nu)] + [i * nu + nu - 1 for i in range(1, nv)] + [(nv - 1) * nu + j for j in range(nu - 2, -1, -1)] + [i * nu for i in range(nv - 2, 0, -1)]; V = np.concatenate([P0[rim], P1[rim]]); n_ = len(rim); F = [(i, (i + 1) % n_, n_ + (i + 1) % n_, n_ + i) for i in range(n_)]; c_ = P0.mean(0); a_ = F[n_ // 2]; F = F if np.cross(V[a_[1]] - V[a_[0]], V[a_[2]] - V[a_[0]]) @ (V[a_[0]] - c_) > 0 else [x[::-1] for x in F]; add(name + 'r', V, F, np.tile(UV[rim], (2, 1)), np.tile(W0[rim], (2, 1)))


def ring_(name, pic, ang, c, r, z0, z1, at_, w0, lean=.0, rows=9, na=41, under=None):
    """A standing collar: ang from side to side round the front, r below and above, z0/z1(a) its lower and upper edge; pic once round."""
    h, w = pic.shape[:2]; ax, ay = at_; at[N + ay:N + ay + h, ax:ax + w] = pic; an, hv = np.meshgrid(np.linspace(-ang, ang, na), np.linspace(0, 1, rows)); top, low = z1(an), z0(an); r1 = r[1] + (r[0] - r[1]) * hv
    for k, inner in ((1., False), (.94, True)):
        V = np.stack([c[0] + np.cos(an) * r1 * k + lean * (1 - hv), c[1] + np.sin(an) * r1 * k, top + (low - top) * hv], -1); V = V.reshape(-1, 3); F = sheet(rows, na); f = F[3 * (na - 1) + na // 2]; F = F if (np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])[0] > 0) != inner else [x[::-1] for x in F]; add(name, V, F, np.stack([ax + 2 + (an / ang + 1) / 2 * (w - 4), N + ay + 2 + hv * (h - 4)], -1).reshape(-1, 2) if not inner else np.tile([BLACK], (len(V), 1)), w0)
    q = [np.stack([c[0] + np.cos(an[0]) * r[1] * k + lean, c[1] + np.sin(an[0]) * r[1] * k, top[0]], -1) for k in (1., .94)]; V = np.concatenate(q); F = sheet(2, na); f = F[na // 2]; F = F if np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])[2] > 0 else [x[::-1] for x in F]; add(name, V, F, np.stack([ax + 2 + np.tile((an[0] / ang + 1) / 2, 2) * (w - 4), np.full(2 * na, N + ay + 3.)], -1), w0)


def side_by_side(f, h, w): gy, gx = np.mgrid[0:h, 0:w]; return f(gy / (h - 1.), gx / (w - 1.) * 2 - 1)


def crumbs(least=500):  # threads that are left of what was cut away
    q = verts(); k_ = np.unique(np.round(q, 5), axis=0, return_inverse=True)[1].ravel(); e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = k_[e.reshape(-1, 2)]; n = k_.max() + 1; l_ = connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1][k_]; c_ = np.bincount(l_); print('pieces', sorted(c_[c_ > 0])[-12:])
    m = (c_[l_] < least) & (q[:, 2] < .56) & (q[:, 2] > .06); bad = {tuple(np.round(p.astype(np.float64), 5)) for p in q[m]}; print('crumbs', len(bad)); cut_away(lambda p: tuple(np.round(np.array(p[:], np.float64), 5)) in bad)


brim = brass_ & (hv_ > .2) & (qy < 245) & ((np.abs(qx) > .74 * np.interp(qy, [40, 62, 100, 150, 190, 222, 236], [0, 34, 70, 92, 84, 56, 30])) | (qy < 62)); free_ = S(.006, .020, cKDTree(Q0[brim]).query(Q0)[0])  # 0 on the trim of the hood
def gem(sg, pic, R, at_, z=1 - 228 / 1195, d=143):  # a lit stone on the shoulder plate
    m = (np.abs(Q0[:, 1] * 1195 - 8 - sg * d) < 16) & (np.abs(Q0[:, 2] - z) < .014) & (W_[:, [i for n, i in GI.items() if 'Arm' in n or 'Shoulder' in n]].sum(1) > .4); i = np.nonzero(m)[0]; j = i[np.argsort(Q0[i, 0])[-max(3, len(i) // 10):]]; n_ = np.array([me.vertices[k].normal[:] for k in j]).mean(0); n_ = n_ / np.linalg.norm(n_) + [.6, 0, .1]; w = W_[j].mean(0); w /= w.sum(); plaque('gem', pic, Q0[j].mean(0) - np.array([.004, 0, 0]), n_, R, {n: float(w[i]) for n, i in GI.items() if w[i] > .02}, at_, .012)
