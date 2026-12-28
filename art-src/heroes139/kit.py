# python3 kit.py <id> vovk-rig.glb card.webp out.glb : heroes in plate out of Gorhak's rigged body, painted by their own cards, no credits (v140; the first was bohdan.py).
# Blender axes: x forward, y to the hero's left, z up, one unit high. Card points are in the card scaled to 1195 high, so z = 1 - y / 1195.
import sys
import bpy  # first: it brings bmesh
import bmesh
import numpy as np
from mathutils import Matrix
from numba import njit
from scipy.spatial import cKDTree
from PIL import Image
from scipy import ndimage as nd, sparse as sp
who, src, card, out = sys.argv[-4:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); arm = body.parent; me = body.data; pre = 'mixamorig:'
S = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
C = Image.open(card).convert('RGBA'); k = 1195 / C.height; C = C.resize((round(C.width * k), 1195), Image.LANCZOS); A = np.asarray(C).astype(np.float32) / 255; A, Aa = A[..., :3], A[..., 3]
W_ = np.zeros((len(me.vertices), len(body.vertex_groups)), np.float32); GI = {g.name[len(pre):]: g.index for g in body.vertex_groups}
for v_ in me.vertices:
    for g_ in v_.groups: W_[v_.index, g_.group] = g_.weight
Q0 = np.array([v_.co[:] for v_ in me.vertices])

# ---------- where every point of the picture lies on the body ----------
img = max(bpy.data.images, key=lambda i: i.size[0]); N = img.size[0]; px = np.empty(N * N * 4, np.float32); img.pixels.foreach_get(px); T = px.reshape(N, N, 4)[::-1, :, :3].copy()
me.calc_loop_triangles(); nt = len(me.loop_triangles); tl = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('loops', tl); tv = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('vertices', tv)
co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.empty(len(co) * 3, np.float32); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)


@njit
def bake(U, P, M, N):
    o = np.zeros((N, N, 6), np.float32); hit = np.zeros((N, N), np.uint8)
    for t in range(len(U) // 3):
        a, b, c = U[3 * t], U[3 * t + 1], U[3 * t + 2]; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        for y in range(max(0, int(min(a[1], b[1], c[1])) - 2), min(N, int(max(a[1], b[1], c[1])) + 3)):
            for x in range(max(0, int(min(a[0], b[0], c[0])) - 2), min(N, int(max(a[0], b[0], c[0])) + 3)):
                X = x + .5; Y = y + .5; p = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; q = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; r = 1 - p - q
                inside = p >= 0 and q >= 0 and r >= 0
                if inside or (min(p, q, r) > -.6 and hit[y, x] == 0):
                    hit[y, x] = 2 if inside else 1
                    for i in range(3): o[y, x, i] = p * P[3 * t, i] + q * P[3 * t + 1, i] + r * P[3 * t + 2, i]; o[y, x, 3 + i] = p * M[3 * t, i] + q * M[3 * t + 1, i] + r * M[3 * t + 2, i]
    return o, hit


U = uv[tl].astype(np.float64); U[:, 1] = 1 - U[:, 1]
O, hit = bake(U * N, co[tv].astype(np.float64), no[tv].astype(np.float64), N); X, Y, Z, NX = O[..., 0], O[..., 1], O[..., 2], O[..., 3]; AY = np.abs(Y); on = hit > 0


def take(cx, cy): return np.stack([nd.map_coordinates(A[..., i], [np.asarray(cy, float), np.asarray(cx, float)], order=1, mode='nearest') for i in range(3)], -1)


def paint(mask, cx, cy, gain=1.):
    m = mask * on; i = m > .002; c = take(cx[i], cy[i]) * gain; T[i] = T[i] * (1 - m[i][:, None]) + np.clip(c, 0, 1) * m[i][:, None]


def per_point(val):  # a number per vertex, laid on the picture
    return bake(U * N, np.repeat(val[tv][:, None], 3, 1).astype(np.float64), no[tv].astype(np.float64), N)[0][..., 0]


def metal(gold=(1.12, .84, .42), dark=.80, k=.65):
    """No violet and blue washes, colder darker steel, pale copper rims into the gold of the cards."""
    global T
    l = T @ [.3, .55, .15]; cold = np.clip((T[..., 2] - T[..., 0]) / .06, 0, 1); T += (np.stack([l * .92, l * .93, l * .96], -1) - T) * cold[..., None] * .95
    warm = np.clip((T[..., 0] - T[..., 2] - .08) / .08, 0, 1) * np.clip((T[..., 1] / np.maximum(T[..., 0], 1e-3) - .62) / .08, 0, 1); l = T @ [.3, .55, .15]
    paper = (X > .045) & (AY > .08) & (AY < .15) & (Z > .64) & (Z < .77); warm = nd.gaussian_filter(warm * ~paper, 1); T += (np.stack([l * g for g in gold], -1) - T) * warm[..., None] * k
    T *= np.where(paper, 1, dark + (1 - dark) * warm)[..., None]


def cloth(mask, rgb):
    global T
    l = T @ [.3, .55, .15]; l = np.clip((l - .1) * .6 + .5, .3, .95); T += (l[..., None] * np.array(rgb, np.float32) - T) * (mask * on)[..., None]


# ---------- new pieces ----------
M = N * 5 // 4; at = np.zeros((M, M, 3), np.float32); new = []; rng = np.random.default_rng(3); BLACK = [1200, N + 270]; at[N + 240:N + 300, 1100:1300] = .02
def grain(h, w, *s): g = nd.gaussian_filter(rng.standard_normal((h, w)), s, mode='wrap'); return (g / g.std())[..., None]


def add(name, V, F, UV, groups):  # UV per vertex in points of the atlas; groups: one weight list for the whole piece
    m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(V).tolist(), [], F); m.materials.append(me.materials[0]); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    L = m.uv_layers.new(name=me.uv_layers[0].name)
    for lp in m.loops: x, y = UV[lp.vertex_index]; L.data[lp.index].uv = (x / M, 1 - y / M)
    for p in m.polygons: p.use_smooth = True
    if isinstance(groups, dict):
        for n, w in groups.items(): o.vertex_groups.new(name=pre + n).add(range(len(V)), w, 'REPLACE')
    else:  # a weight for every vertex and bone
        for n, i in GI.items():
            ids = np.nonzero(groups[:, i] > .01)[0]
            if len(ids): g = o.vertex_groups.new(name=pre + n); [g.add([int(j)], float(groups[j, i]), 'REPLACE') for j in ids]
    new.append(o)


def sheet(r, c): return [(a * c + b, (a + 1) * c + b, (a + 1) * c + b + 1, a * c + b + 1) for a in range(r - 1) for b in range(c - 1)]


def helm(hx, rows, half, long, ztop, steel, K=1., deep=1.12, cx0=.006, keel=.009, face=62, back=None, bump=None, hole=.12, hole_from=.4):
    """A round grid from the crown to the chin: the card's lit half on the front, mirrored; plain steel behind. rows/half: the helm's outline on the card; long: angle -> how far down the edge goes."""
    y0, y1 = rows[0], rows[-1]; Wh, Hh = 1000, 480; th = (np.arange(Wh) + .5) / Wh * 2 * np.pi - np.pi; zz = (np.arange(Hh) + .5) / Hh; cy = y0 + zz * (y1 - y0); hw = np.interp(cy, rows, half)
    t2 = np.minimum(np.abs(th), np.radians(face)); H = take(hx - np.sin(t2)[None] * hw[:, None] * .97, np.repeat(cy[:, None], Wh, 1)); sw = S(np.radians(face - 12), np.radians(face + 4), np.abs(th))[None, :, None]
    pl = np.array(steel, np.float32) * (1 + .05 * grain(Hh, Wh, 3, 5) + .09 * grain(Hh, Wh, 16, 22)); pl = back(pl, th, zz) if back else pl; H = H + (pl - H) * sw; at[N + 16:N + 16 + Hh, 16:16 + Wh] = H
    nu, nv = 144, 72; u = np.linspace(-np.pi, np.pi, nu + 1); UU, QQ = np.meshgrid(u, np.linspace(0, 1, nv + 1)); wide = np.interp(y0 + QQ * (y1 - y0), rows, half) / 1195 * K; q2 = np.minimum(QQ, np.interp(np.abs(UU), *long))
    smp = lambda a: nd.map_coordinates(a, [np.clip(q2 * Hh, 0, Hh - 1), (UU + np.pi) / (2 * np.pi) * Wh % Wh], order=1, mode='nearest'); lum = nd.gaussian_filter(H, (2, 2, 0)).max(-1)
    push = -.010 * smp(nd.gaussian_filter((lum < hole).astype(np.float32), 1.5)) * (np.abs(UU) < 1.0) * (q2 > hole_from) + keel * np.exp(-(UU / .30) ** 2) * S(.33, .5, QQ)
    if bump: push = push + bump(smp, H)
    vx, vy, vz = (wide * deep + push) * np.cos(UU), (wide + push) * np.sin(UU), ztop - q2 * (y1 - y0) / 1195 * K
    add('helm', np.stack([vx + cx0, vy, vz], -1).reshape(-1, 3), sheet(nv + 1, nu + 1), np.stack([16 + (UU + np.pi) / (2 * np.pi) * Wh, N + 16 + np.clip(q2 * Hh, 1, Hh - 2)], -1).reshape(-1, 2), {'Head': 1.})
    Vi = np.stack([vx * .9 + cx0, vy * .9, vz + .002], -1)[::4, ::6]; r, c = Vi.shape[:2]; add('dark', Vi.reshape(-1, 3), [f[::-1] for f in sheet(r, c)], np.tile([BLACK], (r * c, 1)), {'Head': 1.})


def behead(z=.845):
    bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.active; hi = GI['Head']
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v[dl].get(hi, 0) > .5 and v.co.z > z) or (v.co.z > .835 and (v.co.x - .004) ** 2 + v.co.y ** 2 < .052 ** 2)], context='VERTS'); bm.to_mesh(me); bm.free()
    a = np.linspace(0, 2 * np.pi, 21); V = [[.004 + r * np.cos(t), r * np.sin(t), z_] for r, z_ in ((.050, .80), (.046, .90)) for t in a]; add('throat', V, [(j, j + 1, 22 + j, 21 + j) for j in range(20)], [BLACK] * 42, {'Neck': 1.})


def gorget(pic):
    """A smooth plate over the cleft of Gorhak's collar; pic: 236 x 460, its paint."""
    at[N + 16:N + 252, 1400:1860] = pic; q0 = np.array([v.co[:] for v in me.vertices]); zs = np.linspace(.800, .872, 13); ys = np.linspace(-.070, .070, 33); near = (np.abs(q0[:, 1]) < .075) & (q0[:, 0] > .02) & (q0[:, 2] > .79) & (q0[:, 2] < .885); a, b = [], []
    for z in zs:
        q = near & (np.abs(q0[:, 2] - z) < .006); y2, x_ = q0[q][:, 1] ** 2, q0[q][:, 0]; top = [(y2[i].mean(), x_[i].max()) for lo in np.arange(0, .07, .01) if (i := (y2 >= lo ** 2) & (y2 < (lo + .01) ** 2)).any()]; f = np.polyfit(*np.array(top).T, 1); a.append(f[1]); b.append(f[0])
    fa, fb = np.polyfit(zs, a, 2), np.polyfit(zs, b, 1); ZZ, YY = np.meshgrid(zs, ys, indexing='ij'); edge = np.clip((np.abs(YY) - .042) / .028, 0, 1) ** 2
    XX = np.polyval(fa, ZZ) + np.polyval(fb, ZZ) * YY ** 2 + .004 - .016 * edge - .006 * (ZZ < .803); ZT = .80 + (ZZ - .80) * (1 - .62 * edge); UV = np.stack([1401 + (YY + .07) / .14 * 457, N + 17 + (.872 - ZZ) / .072 * 233], -1)
    add('gorget', np.stack([XX, YY, ZT], -1).reshape(-1, 3), [f[::-1] for f in sheet(13, 33)], UV.reshape(-1, 2), {'Spine2': 1.})


_near = None
def smooth(mask, times, push=0.):
    """Irons the relief out of a part (mask per vertex, 0 to 1); push: then this far out along the surface."""
    global _near
    q = verts()
    if _near is None:
        key = np.unique(np.round(np.array([v.co[:] for v in me.vertices]), 5), axis=0, return_inverse=True)[1].ravel(); e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = np.unique(np.sort(key[e.reshape(-1, 2)], 1), axis=0); n = key.max() + 1
        _near = key, sp.coo_matrix((np.ones(len(e) * 2, np.float32), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
    key, G = _near; n = G.shape[0]; w = np.zeros(n); w[key] = mask; p = np.zeros((n, 3)); p[key] = q; d = np.maximum(np.asarray(G.sum(1)), 1)
    for i in range(times): p += (G @ p / d - p) * w[:, None] * (.6 if i % 2 == 0 else -.4 if i < times - 6 else .6)
    q = p[key]; put(q); me.update()
    if push: nr = np.array([v.normal[:] for v in me.vertices]); a = np.zeros((n, 3)); np.add.at(a, key, nr); a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); put(q + a[key] * (push * mask)[:, None])


def collar(pic, low=.782, front=.846, back=.888, wide=1.):
    """A standing collar all the way round the neck, its rim rolled in; the scraps of Gorhak's own go. pic: 236 x 460 of paint, rim first."""
    bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.active; hi = GI['Head']
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .842 and v[dl].get(hi, 0) < .5 and np.hypot(v.co.x + .004, v.co.y) < .088 and abs(v.co.y) < .074 and v.co.x > -.05], context='VERTS'); bm.to_mesh(me); bm.free()
    at[N + 16:N + 252, 1400:1860] = pic; t = np.linspace(-np.pi, np.pi, 61); f = (1 + np.cos(t)) / 2; top = back + (front - back) * f ** 1.5; P = []
    for h, r in ((0, 1.10), (.25, 1.03), (.6, .97), (.88, .95), (.97, .965), (1.02, .93), (1.0, .87), (.62, .80), (.60, .50)): z = low + (top - low) * h; P.append(np.stack([-.004 + (.080 + .008 * f) * r * wide * np.cos(t), .080 * r * wide * np.sin(t), z], -1))
    P = np.array(P); vv = np.array([.99, .8, .45, .16, .08, .03, .03, .97, .99]); UV = np.stack(np.broadcast_arrays(1401 + 457 * np.abs(((t + np.pi) / (2 * np.pi) * 4) % 2 - 1)[None], N + 17 + 233 * vv[:, None]), -1); add('collar', P.reshape(-1, 3), sheet(9, 61), UV.reshape(-1, 2), {'Spine2': 1.})


def papers(tone):
    """The paper strips of the seals hang from the breast: on the arms they flew out sideways. tone: the picture before any paint."""
    c = np.zeros(len(me.vertices)); u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); px = tone[np.clip(((1 - u[:, 1]) * N).astype(int), 0, N - 1), np.clip((u[:, 0] * N).astype(int), 0, N - 1)]; c[vi] = (px.max(-1) > .42) & (px[:, 0] - px[:, 2] < .32)
    q = verts(); m = (q[:, 0] > .02) & (np.abs(q[:, 1]) > .07) & (np.abs(q[:, 1]) < .155) & (q[:, 2] > .62) & (q[:, 2] < .775) & (c > 0); ids = np.nonzero(m)[0].tolist(); print('paper', len(ids)); global hung
    d, _ = cKDTree(q[ids]).query(q); hung = (d < .022) & (q[:, 0] > .03) & (np.abs(q[:, 1]) > .066) & (q[:, 2] > .74); ids = sorted(set(ids) | set(np.nonzero(hung)[0].tolist())); hung = {tuple(np.round(p.astype(np.float64), 5)) for p in q[ids]}  # the wax above them goes along
    for g in body.vertex_groups:
        g.remove(ids)
    body.vertex_groups[pre + 'Spine2'].add(ids, 1., 'REPLACE')


def stiff(w): return np.repeat(w.mean(0, keepdims=True), len(w), 0)  # one plate, one move: weights that differ from point to point bend its straight lines


def weights(P, keep):
    """The bones of the body's own surface beside each point, softened, so that a new plate moves with what it covers."""
    ids = np.nonzero(keep)[0]; d, i = cKDTree(Q0[ids]).query(P, 12); w = 1 / (d + .004); g = (W_[ids[i]] * w[..., None]).sum(1); return g / g.sum(1, keepdims=True)


def cut_away(gone):
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if gone(v.co)], context='VERTS'); bm.to_mesh(me); bm.free()


def gauntlets(pic, pad=.012):
    """Thick leather from the wrist over the elbow, in one piece round the forearm; pic: 240 x 640, the elbow first."""
    at[N + 16:N + 256, 1900:2540] = pic
    for side, sg in (('Left', 1), ('Right', -1)):
        a, b = np.array([-.027, sg * .216, .688]), np.array([.004, sg * .258, .560]); ax = b - a; L = np.linalg.norm(ax); ax /= L; e1 = np.cross(ax, [0, sg, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); own = (W_[:, GI[side + 'ForeArm']] + W_[:, GI[side + 'Hand']] + W_[:, GI[side + 'Arm']] > .6) & (sg * Q0[:, 1] > .13)
        d = Q0[own] - a; s, u, v = d @ ax / L, d @ e1, d @ e2; r, th = np.hypot(u, v), np.arctan2(v, u); ns, nt = 19, 37; S_, T_ = np.meshgrid(np.linspace(0, 1, ns), np.linspace(-np.pi, np.pi, nt), indexing='ij'); R = np.zeros((ns, nt))
        for i in range(ns):
            for j in range(nt - 1): m = (np.abs(s - S_[i, j]) < .07) & (np.cos(th - T_[i, j]) > .93) & (r < .075); R[i, j] = np.percentile(r[m], 92) if m.sum() > 3 else np.nan
        R[np.isnan(R)] = np.nanmedian(R); R[:, -1] = R[:, 0]; R = nd.gaussian_filter(R[:, :-1], (2, 3), mode=('nearest', 'wrap')); R = np.concatenate([R, R[:, :1]], 1); R = np.minimum(R, .066)
        R += pad * (1.15 - .6 * S_) + .0022 * np.sin(S_ * 24 + np.sin(T_ + sg) * 1.1); R[0] *= .80; R[1] = R[2] * .99; R[-1] *= .82
        P = a + ax * (S_ * L)[..., None] + (R * np.cos(T_))[..., None] * e1 + (R * np.sin(T_))[..., None] * e2; F = sheet(ns, nt); P0 = P.reshape(-1, 3); f = F[len(F) // 2 + 3]; c = a + ax * L * .5
        if np.cross(P0[f[1]] - P0[f[0]], P0[f[2]] - P0[f[0]]) @ (P0[f[0]] - c - ax * ((P0[f[0]] - c) @ ax)) < 0: F = [x[::-1] for x in F]
        add('gauntlet' + side, P0, F, np.stack([1902 + 636 * np.abs(((T_ + np.pi) / (2 * np.pi) * 2) % 2 - 1), N + 18 + 236 * S_], -1).reshape(-1, 2), weights(P0, own))


def domes(pic, x=.104, y=.098, z=.112, c=(-.012, .150, .782)):
    """A plain round pauldron over each shoulder in place of Gorhak's; pic: 240 x 640, from the front of the shoulder round to its back, top first."""
    at[N + 262:N + 502, 1900:2540] = pic; keep = (W_[:, [GI[s + b] for s in ('Left', 'Right') for b in ('Arm', 'Shoulder')]].sum(1) > .5) & (Q0[:, 2] > .73) & (np.abs(Q0[:, 1]) > .10)
    own = {tuple(np.round(p.astype(np.float64), 5)) for p in Q0[(W_[:, [GI[s + b] for s in ('Left', 'Right') for b in ('Arm', 'Shoulder')]].sum(1) > .45) & (np.abs(Q0[:, 1]) > .072) & (Q0[:, 2] > .800)]}
    cut_away(lambda p: (k := tuple(np.round(np.array(p[:], np.float64), 5))) not in hung and (k in own or (abs(p.y) > .108 and p.z > .738 and ((p.x - c[0]) / x) ** 2 + ((abs(p.y) - c[1]) / y) ** 2 + ((p.z - c[2]) / z) ** 2 < 1.35)))
    own_w = {sg: stiff(weights(np.array([[c[0] + x * np.cos(a), sg * (c[1] + y * .6), c[2] + z * np.sin(a)] for a in np.linspace(0, np.pi, 24)]), keep & (sg * Q0[:, 1] > 0)))[:1] for sg in (1, -1)}; vs = verts(); low = body.vertex_groups
    for sg in (1, -1):  # what is left of the old plates near a dome goes under it and moves with it, so that no edge of it stands out when the arm goes up
        d_ = (vs - [c[0], sg * c[1], c[2]]) / [x, y, z]; r = np.linalg.norm(d_, axis=1); it = (sg * vs[:, 1] > .074) & (vs[:, 2] > .752) & (r < 1.42) & np.array([tuple(np.round(p.astype(np.float64), 5)) not in hung for p in vs]); k_ = np.minimum(1, .80 / np.maximum(r, 1e-6)); vs[it] = (d_ * k_[:, None] * [x, y, z] + [c[0], sg * c[1], c[2]])[it]
        for n, q in GI.items():
            g_ = low.get(pre + n)
            if g_ is None: continue
            w = float(own_w[sg][0, q]); ids = [int(v) for v in np.nonzero(it)[0]]
            g_.add(ids, w, 'REPLACE') if w > .004 else g_.remove(ids)
    put(vs)
    t, b = np.meshgrid(np.linspace(-.62, np.pi + .62, 41), np.linspace(0, 2 * np.pi, 9), indexing='ij')  # a gilded band closes each dome toward the neck
    for sg in (1, -1):
        P = np.stack([c[0] + (x * .77 + .011 * np.cos(b)) * np.cos(t), sg * (.087 + .012 * np.sin(b)), c[2] + (z * .77 + .011 * np.cos(b)) * np.sin(t)], -1); P0 = P.reshape(-1, 3); F = sheet(41, 9); f = F[8 * 20]; m_ = P[20, :-1].mean(0)
        F = [g[::-1] for g in F] if np.cross(P0[f[1]] - P0[f[0]], P0[f[2]] - P0[f[0]]) @ (P0[f[0]] - m_) < 0 else F; add('band', P0, F, np.stack([1910 + 600 * np.abs(t) / 4, N + 264 + 236 * (.075 + .05 * np.sin(b))], -1).reshape(-1, 2), np.repeat(own_w[sg], len(P0), 0))
    A_, E_ = np.meshgrid(np.radians(np.linspace(-90, 270, 61)), np.linspace(0, 1, 17), indexing='ij'); el = np.radians(-24 + 112 * E_); lip = np.where(E_ < .02, .93, np.where(E_ < .13, 1.035, 1.))  # azimuth: 0 front, 90 out
    for sg in (1, -1):
        P = np.stack([c[0] + x * lip * np.cos(el) * np.cos(A_), sg * (c[1] + y * lip * np.cos(el) * np.sin(A_)), c[2] + z * np.sin(el) * lip], -1); P[..., 1] = sg * np.maximum(sg * P[..., 1], .084); F = sheet(61, 17); F = F if sg < 0 else [f[::-1] for f in F]; P0 = P.reshape(-1, 3)
        f = F[20 * 16 + 6]; F = [g[::-1] for g in F] if np.cross(P0[f[1]] - P0[f[0]], P0[f[2]] - P0[f[0]]) @ (P0[f[0]] - [c[0], sg * c[1], c[2]]) < 0 else F
        add('dome', P0, F, np.stack([1902 + 636 * (A_ - A_.min()) / np.ptp(A_), N + 264 + 236 * (1 - E_)], -1).reshape(-1, 2), np.repeat(own_w[sg], len(P0), 0))


def turned(name, prof, frame, box, groups, seg=16):
    """A lathe: prof [(radius, along)], frame (origin, axis, side, side2), box: the atlas patch, from its middle to its edge."""
    o, ax, s1, s2 = [np.array(v, float) for v in frame]; t = np.linspace(0, 2 * np.pi, seg + 1); V = [o + ax * h + s1 * r * np.cos(a) + s2 * r * np.sin(a) for r, h in prof for a in t]; x0, y0, x1, y1 = box; n = len(prof)
    add(name, V, sheet(n, seg + 1), [[x0 + (x1 - x0) * abs(1 - 2 * j / seg), y0 + (y1 - y0) * i / (n - 1)] for i in range(n) for j in range(seg + 1)], groups)


def verts():
    q = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', q); return q.reshape(-1, 3)
def put(q): me.vertices.foreach_set('co', q.astype(np.float32).ravel()); me.update()


def finish(wide=(1., 1.)):
    at[:N, :N] = T; im = Image.fromarray((np.clip(at, 0, 1) * 255).astype(np.uint8)); im.save(f'/tmp/w/{who}-atlas.png'); ni = bpy.data.images.load(f'/tmp/w/{who}-atlas.png'); ni.pack()
    mat = me.materials[0]; nodes = mat.node_tree.nodes; bs = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    for l_ in list(mat.node_tree.links):
        if l_.to_node == bs: mat.node_tree.links.remove(l_)
    tx = nodes.new('ShaderNodeTexImage'); tx.image = ni; mat.node_tree.links.new(tx.outputs[0], bs.inputs['Base Color']); bs.inputs['Metallic'].default_value = 0; bs.inputs['Roughness'].default_value = .7
    q = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', q); q = q.reshape(-1, 2); q[:, 0] *= N / M; q[:, 1] = 1 - (1 - q[:, 1]) * N / M; me.uv_layers[0].data.foreach_set('uv', q.ravel())
    for o in new: o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm
    bpy.ops.object.select_all(action='DESELECT')
    for o in new + [body]: o.select_set(True)
    bpy.context.view_layer.objects.active = body; bpy.ops.object.join(); body.name = who
    if wide != (1., 1.):
        D = Matrix.Diagonal((wide[0], wide[1], 1, 1)); body.data.transform(D); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
        for b in arm.data.edit_bones: b.head = D @ b.head; b.tail = D @ b.tail
        bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_yup=True, export_image_format='AUTO', use_selection=True)


def rims(h, w, base, gold, *lines):  # a plain plate with gold lines: (from, to) in parts of its height
    p = np.array(base, np.float32) * (1 + .06 * grain(h, w, 3, 5) + .08 * grain(h, w, 14, 20)); yy = (np.arange(h) / h)[:, None, None]
    for a, b in lines: k_ = S(a - .02, a + .02, yy) * (1 - S(b - .02, b + .02, yy)); p = p + (np.array(gold, np.float32) * (1.25 - .9 * np.abs((yy - (a + b) / 2) / (b - a))) - p) * k_
    return p


# ---------- the heroes ----------
def yarko():
    papers(T.copy()); A[235:430, 395:690] = np.clip(A[235:430, 395:690] * np.where((A[235:430, 395:690, 2:] - A[235:430, 395:690, 1:2]) > .12, 1.35, 1), 0, 1)
    metal(gold=(1.02, .77, .44), dark=.66); front = S(.25, .55, NX); cx = 583
    paint(front * (X > .03) * S(.660, .675, Z) * (1 - S(.790, .803, Z)) * (1 - S(.074, .088, AY)), cx - AY * 1195, (1 - Z) * 1195, .78)  # breastplate: the three arches and the tubes
    glove = nd.gaussian_filter(per_point(W_[:, [GI[s + b] for s in ('Left', 'Right') for b in ('ForeArm', 'Hand')]].sum(1)), 2); T[:] += (T.mean(-1, keepdims=True) * .35 + .13 - T) * (S(.5, .75, glove) * on)[..., None]; cloth(S(.5, .75, glove), (.335, .225, .155)); T[:] *= (1 + .05 * grain(N, N, 2, 2) * (glove > .5)[..., None])
    kn = front * (np.hypot((AY - .118) / .036, (Z - .330) / .036) < 1); paint(nd.gaussian_filter(kn, 2), 424 - (AY - .118) * 1250, 850 - (Z - .330) * 1250)  # the arches on the knees
    for sg, px, py in ((-1, 370, 258), (1, 812, 256)):  # shoulder runes
        u, v = px + (Y - sg * .168) * 1195, py + (.812 - Z) * 1195; c = take(u.ravel(), v.ravel()).reshape(T.shape); r = np.clip((np.minimum(c[..., 1], c[..., 2]) - c[..., 0] - .12) / .2, 0, 1) * (np.abs(u - px) < 24) * (np.abs(v - py) < 34) * S(0, .3, NX) * on; T[:] += (c - T) * r[..., None]
    leg = nd.gaussian_filter(per_point(W_[:, [GI[s + 'UpLeg'] for s in ('Left', 'Right')]].sum(1)), 2); cloth(S(.5, .8, leg) * S(.372, .380, Z) * (1 - S(.440, .452, Z)), (.19, .165, .155))  # the breeches between the skirt plates and the knees
    low = (Z < .555) * (Z > .24) * (AY < .085) * (1 - S(.545, .555, Z)); cloth(low, (.17, .145, .135))  # no tabard: dark breeches
    sl = nd.gaussian_filter(per_point(W_[:, [GI[s + 'Arm'] for s in ('Left', 'Right')]].sum(1)), 2); cloth(S(.5, .8, sl) * (1 - S(.735, .755, Z)), (.19, .165, .155))
    q = verts(); w = (np.abs(q[:, 1]) < .078) & (q[:, 2] < .53) & (q[:, 2] > .2) & ((q[:, 0] > .062) | (q[:, 0] < -.05)); d = .53 - q[w][:, 2]; q[w, 2] = .53 - d * .10; q[w, 0] *= 1 - .6 * np.clip(d / .08, 0, 1); q[w, 1] *= 1 - .25 * np.clip(d / .2, 0, 1)
    g = W_[:, [GI[s + 'ForeArm'] for s in ('Left', 'Right')]].sum(1); h = W_[:, [GI[s + 'Hand'] for s in ('Left', 'Right')]].sum(1); n = np.array([v.normal[:] for v in me.vertices]); put(q); smooth(S(.4, .9, h) * .3, 2, .004)
    ua = W_[:, [GI[s + 'Arm'] for s in ('Left', 'Right')]].sum(1) * (1 - S(.735, .765, q[:, 2])); smooth(S(.5, .9, ua), 30); ul = W_[:, [GI[s + 'UpLeg'] for s in ('Left', 'Right')]].sum(1); smooth(S(.5, .9, ul) * S(.365, .385, q[:, 2]) * (1 - S(.44, .46, q[:, 2])), 30, .004)  # wool sleeves and breeches, no plate in them
    lea = np.array([.170, .112, .080], np.float32) * (1 + .04 * grain(240, 640, 1, 1) + .10 * grain(240, 640, 9, 14)); yy = np.arange(240)[:, None, None] / 240
    for e in (.13, .33, .52, .70, .86): lea *= 1 - .45 * np.exp(-((yy - e) / .012) ** 2) + .22 * np.exp(-((yy - e - .035) / .02) ** 2)  # the turns of the leather
    gauntlets(lea); behead(); collar(rims(236, 460, (.15, .14, .145), (.40, .30, .17), (.03, .13), (.80, .97)))
    def back(p, th, zz): r = (np.exp(-((zz - .47) / .012) ** 2) + np.exp(-((zz - .80) / .012) ** 2))[:, None, None]; return p * (1 - .55 * np.clip(r, 0, 1)) * (1.12 - .35 * zz)[:, None, None]
    A[:240, 490:710] *= np.where((A[:240, 490:710, 2:] - A[:240, 490:710, :1]) > .25, .88, .74)  # the helm of the card is in full light
    helm(599, [0, 14, 35, 60, 90, 110, 150, 200, 236], [2, 17, 42, 63, 77, 81, 80, 75, 66], ([0, .5, 1.1, 1.6, 2.4, np.pi], [1, .92, .83, .80, .86, .88]), 1.046, (.25, .24, .245), K=1.05, deep=1.1, keel=.016, back=back, hole=.10, hole_from=.45)
    at[N + 320:N + 420, 1100:1200] = rims(100, 100, (.34, .325, .33), (.5, .37, .2), (.1, .3))
    for sg in (1, -1): turned('rivet', [(.016, 0), (.016, .008), (.011, .011), (0, .012)], ((.004, sg * .064, .948), (0, sg, 0), (1, 0, 0), (0, 0, sg)), (1105, N + 325, 1195, N + 415), {'Head': 1.}, 14)
    finish((1.12, 1.20))


def myron():
    papers(T.copy()); metal(gold=(1.0, .76, .42), dark=.70, k=.8); front = S(.25, .55, NX)
    paint(front * (X > .03) * S(.606, .618, Z) * (1 - S(.795, .806, Z)) * (1 - S(.070, .084, AY)), np.interp(Z, [.62, .70, .80], [384, 381, 380]) - AY * 1195, np.interp(Z, [.606, .795], [471, 186]), .8)  # the arch, the lines and the belt: the lit half, mirrored
    paint(front * (X > .055) * (1 - S(.050, .055, AY)) * (1 - S(.545, .56, Z)) * (Z > .24), 391 - AY * 1200, np.interp(Z, [.285, .55], [783, 474]), .72)  # the tabard
    cloth((X > .058) * S(.048, .054, AY) * (1 - S(.072, .078, AY)) * (1 - S(.52, .54, Z)) * (Z > .28), (.13, .11, .16))  # the sashes beside it
    for sg in (-1, 1):  # the lines on the shoulders
        u, v = 252 - sg * (Y - sg * .168) * 1195, 217 + (.812 - Z) * 1195; c = take(u.ravel(), v.ravel()).reshape(T.shape); r = np.clip((np.minimum(c[..., 1], c[..., 2]) - c[..., 0] - .12) / .2, 0, 1) * (np.abs(u - 252) < 24) * (np.abs(v - 217) < 30) * S(0, .3, NX) * on; T[:] += (c - T) * r[..., None]
    fi, el = np.linspace(-90, 270, 640)[None], np.linspace(0, 1, 240)[:, None]; pic = np.array([.165, .158, .16], np.float32) * (1 + .06 * grain(240, 640, 2, 3) + .22 * grain(240, 640, 12, 16)); bz = np.array([.25, .185, .125], np.float32) * (1 + .08 * grain(240, 640, 3, 4))
    rib = np.full((240, 640), 9.)  # the domes of the card: gilded ribs from the crown to a broad rim
    for a in range(-90, 271, 30): rib = np.minimum(rib, np.where(el > .2, abs(fi - a) / (1.1 if a % 60 else .8), 9.))
    rib = np.minimum(rib, np.where(el < .24, abs(el - .20) * 90, 9.)); rib = np.minimum(rib, abs(el - .905) * 42); k_ = (1 - S(2.6, 3.4, rib))[..., None]; pic *= (1 - .5 * np.exp(-((rib - 4.2) / 1.) ** 2))[..., None]; pic += (bz * (1.25 - .22 * rib)[..., None] - pic) * k_; y_ = np.arange(34)[:, None] / 34; rv = np.hypot(np.arange(640)[None] % 64 - 32, (y_ - .5) * 34) / 2.6; pic[:34] = bz[:34] * (.72 + .6 * np.exp(-((y_ - .5) / .3) ** 2) + .5 * np.exp(-rv ** 2) - .45 * np.exp(-((rv - 1.7) / .45) ** 2))[..., None]; domes(pic)
    pic = rims(236, 460, (.20, .19, .195), (.42, .31, .17), (.02, .20), (.78, .97)); pic[112:122] = (.62, .2, .9); behead(); collar(pic)
    def back(p, th, zz): b = np.exp(-(np.sin(th) / .16) ** 4)[None, :, None] * (zz < .75)[:, None, None]; r = np.exp(-((zz - .72) / .035) ** 4)[:, None, None]; w = np.clip(b + r, 0, 1); return p + (np.array([.42, .31, .17], np.float32) * (1 + .1 * grain(*p.shape[:2], 4, 6)) - p) * w
    h = A[:170, 340:480]; sat = h.max(-1) - h.min(-1); h *= np.where((h[..., 2] - h[..., 0]) > .2, 1, np.interp(h.max(-1), [.3, .9], [.95, .55]))[..., None]  # the crown of the card stands in full light
    helm(416, [0, 4, 10, 25, 45, 65, 100, 130, 150, 164], [3, 16, 26, 39, 48, 50, 50, 48, 39, 28], ([0, .5, 1.1, 1.6, 2.4, np.pi], [1, .97, .90, .88, .92, .94]), 1.012, (.30, .285, .28), K=1.2, deep=1.1, keel=.006, back=back, hole=.10, hole_from=.55)
    at[N + 320:N + 420, 1100:1200] = rims(100, 100, (.24, .23, .24), (.38, .29, .17), (.1, .3), (.55, .7))
    for sg in (1, -1): turned('ear', [(.026, -.006), (.026, .008), (.021, .012), (.019, .009), (.012, .009), (.010, .014), (0, .015)], ((.004, sg * .052, .940), (0, sg, 0), (1, 0, 0), (0, 0, sg)), (1105, N + 325, 1195, N + 415), {'Head': 1.}, 20)
    finish((1.06, 1.08))


globals()[who]()
