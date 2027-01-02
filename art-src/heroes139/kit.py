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


def metal(gold=(1.12, .84, .42), dark=.80, k=.65, pure=0., spare=None):
    """No violet and blue washes, colder darker steel, pale copper rims into the gold of the cards."""
    global T
    l = T @ [.3, .55, .15]; cold = np.clip((T[..., 2] - T[..., 0]) / .06, 0, 1); T += (np.stack([l * .92, l * .93, l * .96], -1) - T) * cold[..., None] * .95
    warm = np.clip((T[..., 0] - T[..., 2] - .08) / .08, 0, 1) * np.clip((T[..., 1] / np.maximum(T[..., 0], 1e-3) - .62) / .08, 0, 1); l = T @ [.3, .55, .15]
    if pure: q = nd.gaussian_filter((T[..., 0] - T[..., 2]) / np.maximum(T[..., 0], .05), 1.5); g_ = np.maximum(S(pure, pure + .10, q), S(.015, .05, q - nd.gaussian_filter(q, 45)) * S(.26, .34, q)); g_ = g_ if spare is None else np.maximum(g_, spare); T += (np.stack([l * .97, l * .96, l * .97], -1) - T) * (S(.0, .1, T[..., 0] - T[..., 2]) * (1 - g_) * .85)[..., None]; warm = warm * g_  # steel in a warm light is still steel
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
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if wide > 1.2 and v[dl].get(hi, 0) > .05 and .80 < v.co.z < .893 and v.co.x < .035 and np.hypot(v.co.x + .004, v.co.y) > .058 or v.co.z > (.842 if wide < 1.2 else .824) and (v[dl].get(hi, 0) < .5 or wide > 1.2 and v.co.z < .893 and v.co.x < .035 and np.hypot(v.co.x + .004, v.co.y) > .050) and np.hypot(v.co.x + .004, v.co.y) < (.088 if wide < 1.2 else .102) and abs(v.co.y) < (.074 if wide < 1.2 else .072) and v.co.x > -.05], context='VERTS'); bm.to_mesh(me); bm.free()
    at[N + 16:N + 252, 1400:1860] = pic; t = np.linspace(-np.pi, np.pi, 61); f = (1 + np.cos(t)) / 2; top = back + (front - back) * f ** 1.5; P = []
    for h, r in ((0, 1.10), (.25, 1.03), (.6, .97), (.88, .95), (.97, .965), (1.02, .93), (1.0, .87), (.62, .80), (.60, .50)): z = low + (top - low) * h; P.append(np.stack([-.004 + (.080 + .008 * f) * r * wide * np.cos(t), .080 * r * wide * np.sin(t), z], -1))
    P = np.array(P); vv = np.array([.99, .8, .45, .16, .08, .03, .03] + ([.97, .99] if wide < 1.2 else [.775, .78])); uu = np.abs(((t + np.pi) / (2 * np.pi) * 4) % 2 - 1) if wide < 1.2 else 1 - np.abs((t / np.pi + .5) % 2 - 1); UV = np.stack(np.broadcast_arrays(1401 + 457 * uu[None], N + 17 + 233 * vv[:, None]), -1); add('collar', P.reshape(-1, 3), sheet(9, 61) if wide < 1.2 else [g[::-1] for g in sheet(9, 61)], UV.reshape(-1, 2), {'Spine2': 1.})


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


def gauntlets(pic, pad=.012, ends=None):
    """Thick leather from the wrist over the elbow, in one piece round the forearm; pic: 240 x 640, the elbow first; ends: {side: (elbow, wrist)} for a body that stands otherwise than Gorhak."""
    at[N + 16:N + 256, 1900:2540] = pic
    for side, sg in (('Left', 1), ('Right', -1)):
        if ends and side not in ends: continue
        a, b = [np.array(v, float) for v in ends[side]] if ends else (np.array([-.027, sg * .216, .688]), np.array([.004, sg * .258, .560])); ax = b - a; L = np.linalg.norm(ax); ax /= L; e1 = np.cross(ax, [0, sg, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); own = (W_[:, GI[side + 'ForeArm']] + W_[:, GI[side + 'Hand']] + (0 if ends else W_[:, GI[side + 'Arm']]) > .6) & (sg * Q0[:, 1] > (.05 if ends else .13))
        d = Q0[own] - a; s, u, v = d @ ax / L, d @ e1, d @ e2; r, th = np.hypot(u, v), np.arctan2(v, u); ns, nt = 19, 37; S_, T_ = np.meshgrid(np.linspace(0, 1, ns), np.linspace(-np.pi, np.pi, nt), indexing='ij'); R = np.zeros((ns, nt))
        for i in range(ns):
            for j in range(nt - 1): m = (np.abs(s - S_[i, j]) < .07) & (np.cos(th - T_[i, j]) > .93) & (r < .075); R[i, j] = np.percentile(r[m], 92) if m.sum() > 3 else np.nan
        R[np.isnan(R)] = np.nanmedian(R); R[:, -1] = R[:, 0]; R = nd.gaussian_filter(R[:, :-1], (2, 3), mode=('nearest', 'wrap')); R = np.concatenate([R, R[:, :1]], 1); R = np.minimum(R, .029 - .004 * S_ if ends else .066)
        R += pad * (1.15 - .6 * S_) + (.0009 if ends else .0022) * np.sin(S_ * 24 + np.sin(T_ + sg) * 1.1); R[0] *= .80; R[1] = R[2] * .99; R[-1] *= .82
        P = a + ax * (S_ * L)[..., None] + (R * np.cos(T_))[..., None] * e1 + (R * np.sin(T_))[..., None] * e2; F = sheet(ns, nt); P0 = P.reshape(-1, 3); f = F[len(F) // 2 + 3]; c = a + ax * L * .5
        if np.cross(P0[f[1]] - P0[f[0]], P0[f[2]] - P0[f[0]]) @ (P0[f[0]] - c - ax * ((P0[f[0]] - c) @ ax)) < 0: F = [x[::-1] for x in F]
        add('gauntlet' + side, P0, F, np.stack([1902 + 636 * np.abs(((T_ + np.pi) / (2 * np.pi) * 2) % 2 - 1), N + 18 + 236 * S_], -1).reshape(-1, 2), weights(P0, own) * (np.array([n.startswith(side) and ('ForeArm' in n or 'Hand' in n) for n in sorted(GI, key=GI.get)]) if ends else 1))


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


def finish(wide=(1., 1.), head=1.):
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
    if head != 1.:  # a smaller head, about the foot of the neck
        g_ = body.vertex_groups[pre + 'Head'].index
        for v in body.data.vertices:
            w = next((g.weight for g in v.groups if g.group == g_), 0)
            if w: k_ = 1 + (head - 1) * w; n_ = [1 + (1 / q ** .8 - 1) * w for q in wide]; v.co = ((v.co.x + .01) * k_ * n_[0] - .01, v.co.y * k_ * n_[1], (v.co.z - .835) * k_ + .835)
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


def panel(name, src, w, h, thick, o, out_, up, groups, at_=(1100, 16), shape=lambda v: np.minimum(1, (v / .46) ** .62), gain=.9):
    """A pointed plate cut from the card: src (x0, y0, x1, y1) on the card, w and h in the body's units, o its middle, out_ where it faces."""
    x0, y0, x1, y1 = src; ph, pw = 200, 140; ax, ay = at_; gy, gx = np.mgrid[0:ph, 0:pw]; at[N + ay:N + ay + ph, ax:ax + pw] = take(x0 + gx / pw * (x1 - x0), y0 + gy / ph * (y1 - y0)) * gain; aa = nd.map_coordinates(Aa, [y0 + gy / ph * (y1 - y0), x0 + gx / pw * (x1 - x0)], order=1); at[N + ay:N + ay + ph, ax:ax + pw] += (np.array([.42, .32, .19]) - at[N + ay:N + ay + ph, ax:ax + pw]) * (1 - S(.85, .98, nd.minimum_filter(aa, 5)))[..., None]
    out_ = np.array(out_, float) / np.linalg.norm(out_); up = np.array(up, float); up -= out_ * (up @ out_); up /= np.linalg.norm(up); side = np.cross(up, out_); v, u = np.meshgrid(np.linspace(.004, 1, 15), np.linspace(-1, 1, 9), indexing='ij'); half = shape(v)
    for d, k_, flip in ((thick, .97, 0), (-thick, .97, 1)):
        P = np.array(o) + side * (u * half * w / 2)[..., None] + up * ((.5 - v) * h)[..., None] + out_ * (d * (1 - .5 * np.abs(u) ** 6))[..., None]; F = sheet(15, 9); F = [f[::-1] for f in F] if flip else F
        add(name, P.reshape(-1, 3), F, np.stack([ax + pw * (.5 + u * half * .47), N + ay + 3 + v * (ph - 6)], -1).reshape(-1, 2), groups)
    rim = np.r_[[(-1, i) for i in range(14, -1, -1)], [(1, i) for i in range(15)]]; V = [np.array(o) + side * s_ * shape(v[i, 0]) * w / 2 + up * (.5 - v[i, 0]) * h + out_ * d for d in (thick * .6, -thick * .6) for s_, i in rim]
    add(name + '-rim', V, sheet(2, 30), [[ax + pw * .06, N + ay + 3 + v[i, 0] * (ph - 6)] for _ in (0, 1) for s_, i in rim], groups)


def halyna():  # out of Brunna's rigged body (yevka): the same build, her own face, hair, breastplate and tabard
    PY = (1 - Z) * 1195; PX = Y * 1195; head = nd.gaussian_filter(per_point(W_[:, GI['Head']]), 1) * (Z > .822); front = S(.15, .5, NX); mx = T.max(-1); tone = T.copy()
    # skin: the oval of the face, less the fringe
    gz, gy = (np.clip((Z - .8) * 700, 0, 146)).astype(int), np.clip((Y + .1) * 700, 0, 139).astype(int); D = np.zeros((147, 140), np.float32); np.maximum.at(D, (gz[head > .5], gy[head > .5]), X[head > .5]); D = nd.maximum_filter(D, 3); under = head * S(.007, .012, D[gz, gy] - X) * (X > .02)  # what the fringe hides
    oval = np.hypot((PX - 24) / 43, (PY - 146) / np.where(PY < 146, 58, 62)); core = np.hypot((PX - 24) / 36, (PY - 142) / np.where(PY < 142, 42, 50)); fringe = 1 - S(.30, .40, nd.gaussian_filter(mx, 3)); skin = head * (1 - S(.95, 1.08, oval)) * (X > 0) * (1 - under) * np.maximum((1 - S(.92, 1.05, core)) * (PY > 100), 1 - fringe)
    face_ = head * (X > -.01) * (PY > 85) * (1 - S(.98, 1.25, oval))
    hair = nd.gaussian_filter(np.clip(head * (1 - under) * (((X < .012) & (PY < 205)) | (PY < 88) | ((skin < .4) & (PY < 150))), 0, 1), 1.2); l = T @ [.3, .55, .15]; lo = nd.gaussian_filter(l, 14); d_ = np.clip(l / np.maximum(lo, .04), .4, 1.9)
    bare = nd.gaussian_filter((head * S(.58, .72, mx) * (X > .015) * (PY < 150) * (PY > 60) * (tone[..., 0] > tone[..., 1] * 1.05) * on).astype(np.float32), 1.5); hair *= 1 - np.clip(bare * 1.3, 0, 1)  # the forehead beside the parting is skin, not hair
    T[:] += (np.array([.17, .112, .092], np.float32) * (d_ ** 1.25)[..., None] - T) * (hair * (1 - skin))[..., None]
    shade = nd.gaussian_filter(under, 3) * (under > .02) * S(88, 98, PY); T[:] += (np.array([.50, .335, .262], np.float32) - T) * shade[..., None]
    paint(skin * front, 403.5 + (PX - 24) * .776, np.interp(PY, [60, 117, 152, 170, 200, 215], [35, 81.5, 107.5, 124, 152, 164]), .98)
    l = T @ [.3, .55, .15]; dk = nd.gaussian_filter((skin * front * (PY < 101) * (l < .30) * on).astype(np.float32), 5); T[:] += (np.array([.56, .385, .305], np.float32) - T) * np.clip(dk * 1.6, 0, 1)[..., None] * (skin > .05)[..., None]  # the hair of the card fell on the bare forehead
    li = T @ [.3, .55, .15]; T[:] += (li[..., None] * np.array([1.36, .90, .74], np.float32) - T) * (head * (1 - hair) * (1 - skin) * (1 - shade) * S(-.02, .05, T[..., 2] - T[..., 1]))[..., None]  # no violet on the cheek
    b_ = (bare * (1 - skin))[..., None]; T[:] += (np.clip(tone @ [.3, .55, .15], .3, .8)[..., None] * np.array([1.12, .84, .70], np.float32) * .93 - T) * np.clip(b_, 0, 1)
    neck = nd.gaussian_filter(((np.hypot(X + .005, Y - .004) < .050) & (Z > .79) & (Z < .868) & (tone[..., 0] > tone[..., 2] * 1.12) & (head < .6)).astype(np.float32), 1) * on; head = np.maximum(head, neck); T[:] += (np.clip(li, .16, .5)[..., None] * np.array([1.34, .88, .72], np.float32) - T) * (neck * S(-.10, .0, T[..., 2] - T[..., 1]))[..., None]
    keep = np.clip(head, 0, 1)[..., None]; saved = T.copy()
    tube = (tone[..., 2] > tone[..., 1] * 1.05) & (tone.max(-1) - tone.min(-1) > .16) & (PY > 405) & (PY < 482) & (AY > .045) & (AY < .15)
    metal(gold=(1.06, .80, .46), dark=.80, k=.7, pure=.40, spare=nd.gaussian_filter(((tone.min(-1) > .30) & (PY > 280) & (PY < 402) & (AY > .085) & (AY < .165) & (X > 0)).astype(np.float32), 2)); T[:] = T + (saved - T) * keep
    T[:] += (np.array([1., .42, .07], np.float32) * np.clip(tone.max(-1) * 1.25, .3, 1)[..., None] - T) * (nd.gaussian_filter(tube.astype(np.float32), 1.2) * on)[..., None]
    paint(front * (X > .02) * S(268, 276, PY) * (1 - S(398, 408, PY)) * (1 - S(.078, .092, AY)), 461 - AY * 1195 * .95, np.interp(PY, [268, 404], [192, 336]), .86)  # breastplate
    paint(front * (X > .02) * S(404, 412, PY) * (1 - S(474, 482, PY)) * (1 - S(.034, .040, AY)), 457 - AY * 1195 * 1.35, np.interp(PY, [404, 480], [334, 402]), .86)
    paint(front * (X > .02) * S(472, 480, PY) * (1 - S(566, 572, PY)) * (1 - S(.028, .032, AY)), 455 + PX * .74, np.interp(PY, [474, 570], [404, 490]), .9)  # the arch on the belt
    cl = front * (X > .02) * S(562, 570, PY) * (AY < .053); paint(cl, 446 + PX * 46 / 62, np.interp(PY, [565, 780, 880], [492, 770, 872]), .52)
    cloth((X < -.035) * (AY < .06) * (Z < .56) * (Z > .28), (.20, .09, .29))  # the back of the tabard
    for sg, cx, cy in ((-1, 1140 - 1244, 975), (1, 1415 - 1244, 985)): paint(front * (np.abs(PX - cx) < 9) * (np.abs(PY - cy) < 36), 237 + (PX - cx) * 1.0, 946 + (PY - cy) * 1.0)
    a_ = nd.gaussian_filter(per_point(W_[:, [GI[n] for n in ('LeftArm', 'LeftForeArm', 'LeftShoulder')]].sum(1)), 2); b_ = nd.gaussian_filter(per_point(W_[:, [GI[n] for n in ('RightArm', 'RightForeArm', 'RightShoulder')]].sum(1)), 2); l = T @ [.3, .55, .15]; grey = 1 - S(.10, .22, T.max(-1) - T.min(-1)); mean = lambda w: (l * w * grey * on).sum() / (w * grey * on).sum(); k_ = mean(b_ > .5) / mean(a_ > .5); print('left arm', round(float(k_), 2))
    T[:] *= 1 + (min(k_ * 1.05, 1) - 1) * (a_ * grey)[..., None]  # the shield arm was of a paler iron than the other
    bob(24 / 1195, .5)
    at[N + 16:N + 124, 1256:1328] = np.array([.40, .30, .17]) * (1 + .08 * grain(108, 72, 5, 5))
    for sg in (1, -1):
        g_ = weights(np.array([[-.02, sg * .185, .845]]), (Q0[:, 2] > .78) & (sg * Q0[:, 1] > .12))[0]; g_ = {n: float(g_[i]) for n, i in GI.items() if g_[i] > .02}
        o = np.array([-.006, sg * .168, .812]); up = np.array([0, -sg * .20, 1.]); out_ = (.55, sg, .22)
        panel('arch', (592, 171, 664, 379), .070, .112, .007, o, out_, up, g_, gain=.8); ax = up / np.linalg.norm(up)
        turned('finial', [(.0, -.012), (.008, -.010), (.008, -.004), (.004, .0), (.0085, .008), (.004, .016), (.0045, .019), (0, .040)], (o + ax * .056, ax, (1, 0, 0), np.cross(ax, (1, 0, 0)) * -1), (1262, N + 20, 1322, N + 120), g_, 10)
    finish((.96, .90), .90)


def bob(y0, _, rgb=(.178, .117, .095), low=.838, span=(72, 288), puff=1.):
    """Hair to the jaw round the back and the sides: a bell of strands over the short hair of the body."""
    ph, pw = 220, 700; r = rng.standard_normal((ph, pw)); st = nd.gaussian_filter(r, (40, 1.1), mode='wrap'); st /= st.std(); big = nd.gaussian_filter(rng.standard_normal((ph, pw)), (60, 9), mode='wrap'); big /= big.std(); yy = np.linspace(0, 1, ph)[:, None]
    at[N + 262:N + 262 + ph, 1840:1840 + pw] = np.clip(np.array(rgb, np.float32) * (1 + .15 * st + .2 * big + .35 * np.exp(-((yy - .3) / .16) ** 2) - .35 * S(.75, 1, yy))[..., None], 0, 1)
    q = Q0[(W_[:, GI['Head']] > .5) & (Q0[:, 2] > .86)]; c = np.array([-.012, y0 * .6]); a = np.arctan2(q[:, 1] - c[1], q[:, 0] - c[0]); rr = np.hypot(q[:, 0] - c[0], q[:, 1] - c[1]); th = np.linspace(np.radians(span[0]), np.radians(span[1]), 57); zs = np.linspace(.955, low, 15); R = np.zeros((15, 57))
    for j, t in enumerate(th):
        dt = np.abs((a - t + np.pi) % (2 * np.pi) - np.pi) < .12
        for i, z in enumerate(zs): m = dt & (np.abs(q[:, 2] - max(z, .905)) < .012); R[i, j] = rr[m].max() if m.any() else 0
    R = nd.gaussian_filter(np.where(R > 0, R, R[R > 0].mean()), (1, 1.5)); v = np.linspace(0, 1, 15)[:, None]; w = np.sin(th * 17)[None] * .5 + np.sin(th * 31 + 1)[None] * .5; R = R + .0035 + .010 * puff * np.sin(np.pi * np.clip(v * 1.1, 0, 1)) - .012 * S(.75, 1, v) + .0022 * w * S(.1, .5, v); R[:4] -= np.array([.024, .013, .006, .002])[:, None]; R *= 1 - .27 * np.exp(-((th - th[0]) / .24) ** 2) - .27 * np.exp(-((th[-1] - th) / .24) ** 2)
    zz = zs[:, None] + (.010 * np.sin(th * 9)[None] + .006 * w) * S(.6, 1, v) + .012 * np.cos(th)[None] * S(.6, 1, v) * -1
    P = np.stack([c[0] + R * np.cos(th)[None], c[1] + R * np.sin(th)[None], np.broadcast_to(zz, R.shape)], -1); I_ = np.concatenate([P[-1:] * 1, P[-1:] + [0, 0, .012]]); I_[1, :, :2] = c + (I_[0, :, :2] - c) * .86; P = np.concatenate([P, I_[1:], np.stack([c[0] + (R[6] * .86) * np.cos(th), c[1] + (R[6] * .86) * np.sin(th), np.full(57, .90)], -1)[None]])
    F = sheet(17, 57); P0 = P.reshape(-1, 3); f = F[5 * 56 + 28]; n_ = np.cross(P0[f[1]] - P0[f[0]], P0[f[2]] - P0[f[0]]); F = F if n_ @ (P0[f[0]] - [c[0], c[1], P0[f[0]][2]]) > 0 else [f[::-1] for f in F]
    vv = np.r_[np.linspace(.02, .97, 15), .98, .99]; add('hair', P0, F, np.stack(np.broadcast_arrays(1842 + 696 * (th - th[0])[None] / (th[-1] - th[0]), N + 264 + 215 * vv[:, None]), -1).reshape(-1, 2), {'Head': 1.})


def plaque(name, pic, o, face, R, groups, at_, dome=.010):
    """A round boss with its picture on it: pic a square of paint, o its middle, face where it looks."""
    h = pic.shape[0]; ax, ay = at_; at[N + ay:N + ay + h, ax:ax + h] = pic; n = np.array(face, float) / np.linalg.norm(face); up = np.array([0, 0, 1.]) - n * n[2]; up /= np.linalg.norm(up); side = np.cross(up, n); t = np.linspace(0, 2 * np.pi, 33); P, UV = [], []
    for q, d in ((0, 1.), (.25, 1.), (.5, .9), (.75, .75), (.95, .6), (1., .2), (1., -1.)):
        for a in t: P.append(np.array(o) + (side * np.cos(a) + up * np.sin(a)) * q * R + n * dome * d); UV.append((ax + h / 2 + np.cos(a) * min(q, .97) * h * .49, N + ay + h / 2 - np.sin(a) * min(q, .97) * h * .49))
    P = np.array(P); F = sheet(7, 33); f = F[3 * 32]; F = [g[::-1] for g in F] if np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]) @ n < 0 else F; add(name, P, F, UV, groups)


def beard(cx, cy, half, axis=(.004, 0.), top=.900, low=.822, cheek=.022, fat_=.020):
    """A full beard from the moustache to the collar, wrapped round the jaw; cy: rows of the card, half: how wide it is there."""
    nv, nu = 25, 41; v, u = np.meshgrid(np.linspace(0, 1, nv), np.linspace(-1, 1, nu), indexing='ij'); ph, pw = 210, 330; gy, gx = np.mgrid[0:ph, 0:pw]; rows = cy[0] + gy / ph * (cy[-1] - cy[0]); at[N + 270:N + 270 + ph, 1080:1080 + pw] = take(cx + (gx / (pw - 1) * 2 - 1) * np.interp(rows, cy, half) * .96, rows)
    q = at[N + 270:N + 270 + ph, 1080:1080 + pw]; l = q.mean(-1); skin = S(.12, .2, q[..., 0] - q[..., 2])[..., None]; q[:] = q * .72 * skin + (np.clip(l + (l - nd.gaussian_filter(l, 6)) * 1.2, .08, .8) * .64)[..., None] * np.array([1.02, .95, .86]) * (1 - skin)  # grey, the locks darker between
    lum = nd.gaussian_filter(at[N + 270:N + 270 + ph, 1080:1080 + pw].mean(-1), (7, 3)); rel = nd.map_coordinates(lum - nd.gaussian_filter(lum, 16), [v * (ph - 1), (u + 1) / 2 * (pw - 1)], order=1)
    zt, zl = top + cheek * np.abs(u) ** 1.5, low + .045 * np.abs(u) ** 2.2; z = zt + (zl - zt) * v; near = lambda lo, hi: max(Q0[(np.abs(Q0[:, 1]) < .012) & (Q0[:, 2] > lo) & (Q0[:, 2] < hi) & (W_[:, GI['Head']] > .5)][:, 0]); f0 = near(.880, .892)
    th = u * np.radians(82); fat = np.sin(np.pi * np.clip(v * .62 + .16, 0, 1)); a = f0 - axis[0] + .003 + fat_ * fat - .012 * S(.75, 1, v) + rel * .11; b = .036 + fat_ * .65 * fat - .010 * S(.7, 1, v) + rel * .05
    tuck = .026 * (1 - S(0, .13, v)) + .016 * S(.86, 1., np.abs(u)); a, b = a - tuck, b - tuck * .7  # its edges sink into the cheeks
    P = np.stack([axis[0] + a * np.cos(th), axis[1] + b * np.sin(th), z], -1); P0 = P.reshape(-1, 3); F = sheet(nv, nu); f = F[12 * (nu - 1) + 20]; F = [g[::-1] for g in F] if np.cross(P0[f[1]] - P0[f[0]], P0[f[2]] - P0[f[0]])[0] < 0 else F; UV = np.stack([1082 + (u + 1) / 2 * (pw - 5), N + 272 + v * (ph - 5)], -1)
    add('beard', P0, F, UV.reshape(-1, 2), {'Head': 1.}); I = P * 1.; I[..., 0] = axis[0] + (P[..., 0] - axis[0]) * .84; I[..., 1] *= .84; I[-1] = P[-1]; add('beard-in', I.reshape(-1, 3), [g[::-1] for g in F], UV.reshape(-1, 2), {'Head': 1.})


def decal(name, pic, o, face, half, at_, up_=.005, dome=.006, rim=.005):
    """A plate laid over what is there, with its picture: rays from outside find the armour, its small reliefs are bridged over."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    q = verts(); tree = BVHTree.FromPolygons([Vector(p) for p in q], [tuple(f.vertices) for f in me.polygons]); n = np.array(face, float) / np.linalg.norm(face); up = np.array([0, 0, 1.]) - n * n[2]; up /= np.linalg.norm(up); side = np.cross(up, n); h, w = pic.shape[:2]; ax, ay = at_; at[N + ay:N + ay + h, ax:ax + w] = pic
    k = 19; a = np.linspace(-1, 1, k); D = np.full((k, k), np.nan); o = np.array(o, float)
    for i in range(k):
        for j in range(k):
            hit = tree.ray_cast(Vector(o + side * a[j] * half[0] - up * a[i] * half[1] + n * .12), Vector(-n), .24)
            if hit[0] is not None: D[i, j] = .12 - hit[3]
    D = np.where(np.isnan(D), np.nanmin(D), D); D = np.maximum(D, np.nanpercentile(D, 45) - .03); D = nd.gaussian_filter(nd.maximum_filter(D, 3, mode='nearest'), 1.6, mode='nearest') + up_; ii = a[:, None]; jj = a[None]; D = D + dome * (1 - ii ** 2) * (1 - jj ** 2) + rim * np.exp(-((np.maximum(np.abs(ii), np.abs(jj)) - .92) / .09) ** 2)
    G = np.pad(D, 1, mode='edge'); G[0] = G[-1] = G[0] * 0 + np.nan; G[:, 0] = G[:, -1] = np.nan; e = np.pad(D - .016, 1, mode='edge'); G = np.where(np.isnan(G), e, G); b = np.concatenate([[-1], a, [1]]); I, J = np.meshgrid(b, b, indexing='ij')
    X_, Y_ = J * np.sqrt(1 - .22 * np.clip(I, -1, 1) ** 2) * (1 - .10 * I), I * np.sqrt(1 - .16 * np.clip(J, -1, 1) ** 2) + .16 * np.clip(I, 0, 1) * (1 - np.abs(np.clip(J, -1, 1)))
    P = (o + side * (X_ * half[0])[..., None] - up * (Y_ * half[1])[..., None] + n * G[..., None]).reshape(-1, 3); m_ = np.ones(G.shape) * .485; m_[0] = m_[-1] = m_[:, 0] = m_[:, -1] = .37; UV = np.stack([ax + w / 2 + J * w * m_, N + ay + h / 2 + I * h * m_], -1).reshape(-1, 2); F = sheet(k + 2, k + 2); f = F[(k // 2 + 1) * (k + 1) + k // 2 + 1]; F = [g[::-1] for g in F] if np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]) @ n < 0 else F
    near = cKDTree(q).query(P)[1]; m = {}
    for i in near:
        for g in me.vertices[i].groups: g_ = body.vertex_groups[g.group].name[len(pre):]; m[g_] = m.get(g_, 0) + g.weight / len(near)
    m = {g: v for g, v in m.items() if v > .08}; t = sum(m.values()); print(name, m); add(name, P, F, UV, {g: v / t for g, v in m.items()})


def stepan():  # Gorhak's own head, grey and bearded; broad plates, a runed collar, the gear of the belt
    PX, PY = Y * 1195, (1 - Z) * 1195; head = nd.gaussian_filter(per_point(W_[:, GI['Head']]), 1) * (Z > .845); front = S(.2, .5, NX); tone = T.copy(); cv = lambda z: np.interp(z, [.86, .888, .902, .9275, .955, .985], [104, 93, 80, 59, 33, 5])
    papers(T.copy()); l = T @ [.3, .55, .15]; warm = S(.10, .20, T[..., 0] - T[..., 2]) * S(.22, .34, l); hair = head * np.clip(1 - warm * (X > -.02), 0, 1); hair = np.maximum(hair, head * S(.958, .972, Z)); hair = np.maximum(hair, head * (1 - S(-.03, -.015, X)) * (Z > .90)); hair = nd.gaussian_filter(hair, 1.5); d_ = np.clip(l / np.maximum(nd.gaussian_filter(l, 12), .04), .72, 1.7)
    T[:] += (np.array([.44, .40, .36], np.float32) * (d_ ** 1.3)[..., None] - T) * hair[..., None]; oval = np.hypot(PX / 41, (PY - 84) / 45); f_ = A[0:110, 455:575]; v_ = np.clip((f_[..., 2] - f_[..., 1] * .92) / .06, 0, 1)[..., None]; l_ = f_ @ [.3, .55, .15]; f_[:] = f_ + (l_[..., None] * np.array([1.32, .90, .72]) - f_) * v_; f_[:] = np.clip(f_ + (f_ - nd.gaussian_filter(f_, (3, 3, 0))) * 1.1, 0, 1); paint(head * front * (1 - S(.88, 1.06, oval)) * (X > .02), 519 + PX * 1.08, cv(Z), .95); saved = T.copy(); keep = np.clip(head, 0, 1)[..., None]
    metal(gold=(1.02, .77, .44), dark=.74, k=.8); T[:] = T + (saved - T) * keep
    paint(front * (X > .03) * S(238, 248, PY) * (1 - S(404, 414, PY)) * (1 - S(.072, .086, AY)), 562 - AY * 1195 * 1.05, np.interp(PY, [238, 412], [226, 352]), .84)
    cloth((X > .050) * S(.046, .052, AY) * (1 - S(.074, .080, AY)) * (1 - S(.52, .54, Z)) * (Z > .28), (.27, .10, .125)); cloth((X < -.04) * (AY < .062) * (Z < .60) * (Z > .28), (.27, .10, .125))
    paint(front * (X > .045) * (1 - S(.047, .052, AY)) * S(484, 492, PY) * (Z > .24), 548 + PX * 44 / 58, np.interp(PY, [485, 780, 842], [522, 900, 986]), .9)
    for sg in (-1, 1):  # the runes of the shoulders and of the hips
        for (cx, cy, hw, hh, y_, z_, k_) in ((331, 567, 26, 42, .122, .545, 1.2),):
            u, v = cx + (Y - sg * y_) * 1195 * k_, cy + (z_ - Z) * 1195 * k_; c = take(u.ravel(), v.ravel()).reshape(T.shape); g_ = np.clip((np.maximum(c[..., 1], c[..., 2]) - np.minimum(c[..., 0], c[..., 1]) - .22) / .2, 0, 1) * (np.abs(u - cx) < hw) * (np.abs(v - cy) < hh) * S(.0, .3, NX) * on; T[:] += (c - T) * g_[..., None]
    big = S(.074, .092, np.abs(Q0[:, 1])) * S(.715, .755, Q0[:, 2]) * (Q0[:, 2] < .92) * (W_[:, GI['Head']] < .1); q = verts(); c0 = np.stack([np.full(len(q), -.012), np.sign(q[:, 1]) * .128, np.full(len(q), .782)], -1); put(q + (q - c0) * (.24 * big)[:, None])
    q = verts(); a_ = np.abs(q[:, 1]); q[:, 1] += np.sign(q[:, 1]) * np.clip(a_ - .076, 0, .020) * 1.1 * S(.80, .83, q[:, 2]) * (a_ > .070) * (1 - S(.105, .125, a_)) * (W_[:, GI['Head']] < .1)[:len(q)]; put(q)  # the high rims of the shoulders as thick as on the card
    parts = np.asarray(Image.open(__file__.rsplit('/', 1)[0] + '/stepan-parts.webp').convert('RGB')).astype(np.float32) / 255; pic = rims(236, 460, (.115, .11, .115), (.40, .29, .16), (.80, .98)); pic[:44] = np.array([.30, .29, .29]) * (1 + .08 * grain(44, 460, 4, 9)); R_, M_, A_ = [(0, 1, 0, 0), (0, 0, 1, .24), (1, .24, 0, .5), (0, .5, 1, 1)], [(0, 1, 0, 0), (1, 1, 1, 0), (0, 0, 1, .5), (1, 0, 0, .5)], [(.5, 1, .5, 0), (.5, 0, 1, .28), (.5, .3, 1, .58)]
    from PIL import ImageDraw
    for x0, g, c in ((58, R_, (.30, .86, .92)), (142, R_, (.30, .86, .92)), (226, M_, (.30, .86, .92)), (310, A_, (.50, .20, .95)), (394, A_, (.50, .20, .95))):  # five runes in the order of the card, three blue and two violet; drawn, since on the card they are twenty points wide
        im = Image.new('L', (240, 560)); d = ImageDraw.Draw(im); [d.line([60 + 120 * a, 60 + 440 * b, 60 + 120 * a_, 60 + 440 * b_], fill=255, width=30) for a, b, a_, b_ in g]; k_ = np.asarray(im.resize((60, 140), Image.LANCZOS)).astype(np.float32) / 255; h_ = nd.gaussian_filter(k_, 5) * .5; k_ = np.maximum(k_, h_)[..., None]; pic[42:182, x0 - 30:x0 + 30] += (np.array(c, np.float32) - pic[42:182, x0 - 30:x0 + 30]) * k_
    collar(pic, low=.780, front=.848, back=.900, wide=1.34); beard(519, [84, 95, 110, 130, 150, 164], [44, 56, 64, 62, 50, 34], low=.782, fat_=.030); bob(.0, .5, (.36, .33, .30), .872, (108, 252))
    t = np.linspace(-np.pi, np.pi, 41); at[N + 16:N + 80, 1870:1934] = np.array([.075, .07, .075]) * (1 + .2 * grain(64, 64, 2, 6)); P = np.array([np.stack([-.004 + q * np.cos(t), q * np.sin(t), np.full(41, z)], -1) for q, z in ((.094, .800), (.084, .822), (.062, .842), (.040, .862), (.026, .874))])  # quilted lining: nothing to look through between the neck and the collar
    f = sheet(5, 41); g = f[60]; P0 = P.reshape(-1, 3); f = [h[::-1] for h in f] if np.cross(P0[g[1]] - P0[g[0]], P0[g[2]] - P0[g[0]])[2] < 0 else f; add('lining', P0, f, np.stack(np.broadcast_arrays(1872 + 60 * np.abs((t / np.pi * 6) % 2 - 1)[None], N + 18 + 60 * np.linspace(0, 1, 5)[:, None]), -1).reshape(-1, 2), {'Spine2': 1.})
    for sg in (1, -1):  # the plates of the shoulders with their runes, blue on the right one and violet on the left
        gy, gx = np.mgrid[0:170, 0:170] / 169.; c = take(262 + gx * 112, 110 + gy * 112); g_ = np.clip((np.maximum(c[..., 1], c[..., 2]) - c[..., 0] - .12) / .2, 0, 1)[..., None]; st = np.array([.215, .21, .215], np.float32) * (1 + .10 * grain(170, 170, 5, 7) + .08 * grain(170, 170, 16, 18)); e = np.minimum(np.minimum(gx, 1 - gx), np.minimum(gy, 1 - gy))[..., None]
        c = st + (c - st) * g_; c = c if sg < 0 else c + (c[..., 1:2] * np.array([.52, .20, 1.05]) - c) * g_; riv = np.exp(-(((np.where(gx < 1 - gx, gx, 1 - gx) - .045) ** 2 + ((gy * 5) % 1 / 5 - .1) ** 2) / .012 ** 2) ** 2)[..., None]; c = c * (1 - .45 * np.exp(-((e - .10) / .012) ** 2)); c = c + (np.array([.40, .295, .165]) * (1.3 - 14 * np.abs(e - .042)) * (1 + .16 * grain(170, 170, 3, 4) + .5 * riv) - c) * (1 - S(.075, .088, e)); decal('plate', c, (-.012 + .055, sg * .185, .815), (1, sg * .75, .45), (.050, .050), (1690 if sg > 0 else 1865, 270))
    fx = max(Q0[(np.abs(Q0[:, 1]) < .01) & (np.abs(Q0[:, 2] - .614) < .02)][:, 0]); plaque('gear', parts[:, 128:], (fx + .002, 0, .614), (1, 0, 0), .050, {'Hips': 1.}, (1420, 270))
    for sg in (1, -1): plaque('boss', parts[:, :128], (.088, sg * .098, .792), (1, sg * .25, .1), .030, {'Spine2': 1.}, (1560, 270), .009)
    finish((1.20, 1.18), 1.10)


def brunna(face, rgb, bright=1., skin_rgb=(.56, .385, .305)):
    """The head of Brunna's body with another face and another hair: face(PX, PY) says which point of the card lies there; rgb: the hair. Returns the mask that later paint must leave alone."""
    PY = (1 - Z) * 1195; PX = Y * 1195; head = nd.gaussian_filter(per_point(W_[:, GI['Head']]), 1) * (Z > .822); front = S(.15, .5, NX); mx = T.max(-1); tone = T.copy()
    gz, gy = (np.clip((Z - .8) * 700, 0, 146)).astype(int), np.clip((Y + .1) * 700, 0, 139).astype(int); D = np.zeros((147, 140), np.float32); np.maximum.at(D, (gz[head > .5], gy[head > .5]), X[head > .5]); D = nd.maximum_filter(D, 3); under = head * S(.007, .012, D[gz, gy] - X) * (X > .02)
    oval = np.hypot((PX - 24) / 43, (PY - 146) / np.where(PY < 146, 58, 62)); core = np.hypot((PX - 24) / 36, (PY - 142) / np.where(PY < 142, 42, 50)); fringe = 1 - S(.30, .40, nd.gaussian_filter(mx, 3)); skin = head * (1 - S(.95, 1.08, oval)) * (X > 0) * (1 - under) * np.maximum((1 - S(.92, 1.05, core)) * (PY > 100), 1 - fringe)
    hair = nd.gaussian_filter(np.clip(head * (1 - under) * (((X < .012) & (PY < 205)) | (PY < 88) | ((skin < .4) & (PY < 150))), 0, 1), 1.2); l = T @ [.3, .55, .15]; lo = nd.gaussian_filter(l, 14); d_ = np.clip(l / np.maximum(lo, .04), .4, 1.9)
    bare = nd.gaussian_filter((head * S(.58, .72, mx) * (X > .015) * (PY < 150) * (PY > 60) * (tone[..., 0] > tone[..., 1] * 1.05) * on).astype(np.float32), 1.5); ear = nd.gaussian_filter((head * (X > -.030) * (X < .016) * (AY > .044) * (PY > 112) * (PY < 170) * (tone[..., 0] > tone[..., 1] * 1.30) * (mx > .34) * on).astype(np.float32), 2.5); hair *= 1 - np.clip(bare * 1.3, 0, 1); hair *= 1 - S(.35, .7, ear)
    T[:] += (np.array(rgb, np.float32) * (d_ ** 1.25)[..., None] - T) * (hair * (1 - skin))[..., None]
    shade = nd.gaussian_filter(under, 3) * (under > .02) * S(88, 98, PY); T[:] += (np.array(skin_rgb, np.float32) * .89 - T) * shade[..., None]
    cx, cy = face(PX, PY); paint(skin * front, cx, cy, bright)
    l = T @ [.3, .55, .15]; dk = nd.gaussian_filter((skin * front * (PY < 101) * (l < .30) * on).astype(np.float32), 5); T[:] += (np.array(skin_rgb, np.float32) - T) * np.clip(dk * 1.6, 0, 1)[..., None] * (skin > .05)[..., None]
    li = T @ [.3, .55, .15]; T[:] += (li[..., None] * np.array([1.36, .90, .74], np.float32) - T) * (head * (1 - hair) * (1 - skin) * (1 - shade) * S(-.02, .05, T[..., 2] - T[..., 1]))[..., None]
    b_ = (bare * (1 - skin))[..., None]; T[:] += (np.clip(tone @ [.3, .55, .15], .3, .8)[..., None] * np.array([1.12, .84, .70], np.float32) * .93 - T) * np.clip(b_, 0, 1)
    neck = nd.gaussian_filter(((np.hypot(X + .005, Y - .004) < .050) & (Z > .79) & (Z < .868) & (tone[..., 0] > tone[..., 2] * 1.12) & (head < .6)).astype(np.float32), 1) * on; head = np.maximum(head, neck); T[:] += (np.clip(li, .16, .5)[..., None] * np.array([1.34, .88, .72], np.float32) - T) * (neck * S(-.10, .0, T[..., 2] - T[..., 1]))[..., None]
    return np.clip(head, 0, 1)[..., None], tone


def even_arms():  # one iron for both arms
    a_ = nd.gaussian_filter(per_point(W_[:, [GI[n] for n in ('LeftArm', 'LeftForeArm', 'LeftShoulder')]].sum(1)), 2); b_ = nd.gaussian_filter(per_point(W_[:, [GI[n] for n in ('RightArm', 'RightForeArm', 'RightShoulder')]].sum(1)), 2); l = T @ [.3, .55, .15]; grey = 1 - S(.10, .22, T.max(-1) - T.min(-1)); mean = lambda w: (l * w * grey * on).sum() / (w * grey * on).sum(); T[:] *= 1 + (min(mean(b_ > .5) / mean(a_ > .5) * 1.05, 1) - 1) * (a_ * grey)[..., None]
    return a_, b_


def hose(name, pts, r, box, groups, n=28, seg=9):
    """A round cable through the points; box: its patch of the atlas."""
    p = np.array(pts, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; from scipy.interpolate import CubicSpline; c = CubicSpline(s, p); t = np.linspace(0, s[-1], n); P, D = c(t), c(t, 1); D /= np.linalg.norm(D, axis=1)[:, None]; V = []; e = np.cross(D[0], [0, 0, 1.]) if abs(D[0][2]) < .9 else np.cross(D[0], [1., 0, 0]); a = np.linspace(0, 2 * np.pi, seg + 1); x0, y0, x1, y1 = box; UV = []
    for i in range(n):
        e = e - D[i] * (e @ D[i]); e /= np.linalg.norm(e); f = np.cross(D[i], e)
        for j, b in enumerate(a): V.append(P[i] + (e * np.cos(b) + f * np.sin(b)) * r); UV.append((x0 + (x1 - x0) * abs(1 - 2 * j / seg), y0 + (y1 - y0) * abs((i / (n - 1) * 4) % 2 - 1)))
    if name == 'cable': UV = [((x0 + x1) / 2, (y0 + y1) / 2)] * len(V)  # one colour: when triangles are merged a mirrored picture slides off its patch
    add(name, V, [g[::-1] for g in sheet(n, seg + 1)], UV, weights(np.array(V), np.ones(len(Q0), bool)) if groups is None else groups)


def slab(name, o, half, axes, src, at_, groups, size=(120, 160), gain=1., top=1.):
    """A box with one picture of the card on its four sides: o its middle, half its half sizes (out, side, up), axes (out, side, up); top: how much narrower it is above."""
    x0, y0, x1, y1 = src; w, h = size; ax, ay = at_; gy, gx = np.mgrid[0:h, 0:w]; at[N + ay:N + ay + h, ax:ax + w] = take(x0 + gx / (w - 1) * (x1 - x0), y0 + gy / (h - 1) * (y1 - y0)) * gain; O_, S_, U_ = [np.array(v, float) / np.linalg.norm(v) for v in axes]
    for d, e, a, b in ((O_, S_, half[0], half[1]), (-O_, -S_, half[0], half[1]), (S_, -O_, half[1], half[0]), (-S_, O_, half[1], half[0])):
        V = [np.array(o) + d * a * k_ + e * b * u * k_ + U_ * half[2] * v for v, k_ in ((1, top), (-1, 1.)) for u in (-1, 1)]; F = [(0, 2, 3, 1)]; n = np.cross(V[2] - V[0], V[3] - V[0]); F = F if n @ d > 0 else [f[::-1] for f in F]
        add(name, V, F, [(ax + 1, N + ay + 1), (ax + w - 2, N + ay + 1), (ax + 1, N + ay + h - 2), (ax + w - 2, N + ay + h - 2)], groups)


def window(mask, box, gain=1.):
    """The glowing windows of Brunna's bracers under a piece of the card's own bracer; box: x0, y0, x1, y1 on the card."""
    m = (nd.gaussian_filter(nd.maximum_filter(mask * on, 13), 1.5)); v = np.stack([X, Z], -1)
    for sg in (1, -1):
        i = (mask * on > .5) & (sg * Y > 0); c = np.median(v[i], 0); d = v[i] - c; e = np.linalg.eigh(np.cov(d.T))[1][:, 1]; e = e * np.sign(e[1] if sg > 0 else e[0]); e = -e if sg > 0 else e; f = np.array([-e[1], e[0]]); l = np.percentile(np.abs(d @ e), 97) * 1.15; w = np.percentile(np.abs(d @ f), 97) * 1.15
        a, b = np.clip((v - c) @ e / l, -1, 1), np.clip((v - c) @ f / w, -1, 1); paint(m * (sg * Y > 0) * (np.abs((v - c) @ e) < l * 1.5), box[0] + (b + 1) / 2 * (box[2] - box[0]), box[1] + (a + 1) / 2 * (box[3] - box[1]), gain)


def there(cx, cy): return S(.9, .99, nd.map_coordinates(nd.minimum_filter(Aa, 7), [np.asarray(cy, float), np.asarray(cx, float)], order=1, mode='nearest'))  # 0 where the card has only its empty ground


def patches():  # plain metals for turned pieces: gold, iron, glowing glass, leather
    for i, (c, k_) in enumerate((((.345, .25, .135), .16), ((.165, .16, .17), .16), ((.10, .66, .86), .02), ((.20, .125, .085), .14))): x = 1100 + i * 70; at[N + 16:N + 80, x:x + 64] = np.array(c, np.float32) * (1 + k_ * grain(64, 64, 2, 3) + k_ * grain(64, 64, 9, 9))
    return [(1104 + i * 70, N + 20, 1160 + i * 70, N + 76) for i in range(4)]


def mia():  # Brunna's body slimmer, a copper crop, leather legs, the church spire on the back
    PY = (1 - Z) * 1195; PX = Y * 1195; front = S(.15, .5, NX)
    def face(px_, py): c = np.interp(py, [60, 117, 152, 170, 200, 215], [106, 151.5, 176.5, 193, 219, 231]); x, y = 583 - (286.5 + (px_ - 23.5) * .74 + .05 * (c - 151.5)), c - (px_ - 23.5) * .123; return np.clip(x, np.interp(y, [150, 185, 205, 218], [254, 257, 264, 282]), np.interp(y, [150, 185, 205, 218], [330, 326, 316, 296])), y  # the face of the card seen in a mirror, so that its hair falls as the hair of the body does
    keep, tone = brunna(face, (.37, .165, .085), 1.02); saved = T.copy(); orange = nd.gaussian_filter(((tone[..., 0] - tone[..., 2] > .30) & (tone[..., 0] > .6) & (PY > 360) & (PY < 620) & (AY > .15)).astype(np.float32), 1.5); metal(gold=(1.02, .76, .42), dark=.68, k=.75, pure=.40); T[:] = T + (saved - T) * keep
    a_, b_ = even_arms(); window(orange, (72, 450, 112, 545))
    l = T @ [.3, .55, .15]; grey = 1 - S(.10, .20, T.max(-1) - T.min(-1)); leg = 1 - S(.455, .475, Z); tab = (AY < .060) & (np.abs(X) > .02) & (Z > .26); T[:] += (l[..., None] * np.array([1.12, .90, .74], np.float32) * .92 - T) * (leg * grey * ~tab)[..., None]  # brown leather from the hips down
    arm_ = nd.gaussian_filter(per_point(np.clip(W_[:, [GI['LeftArm'], GI['RightArm']]].sum(1) * 1.6 - .5, 0, 1)), 3) * (1 - S(.725, .755, Z)); paper = (X > .03) & (AY < .15); arm_ *= ~paper; not_gold = 1 - S(.10, .18, T[..., 0] - T[..., 2]); T[:] += (np.clip(l, .06, .5)[..., None] * np.array([.50, .62, .80], np.float32) * .72 - T) * (arm_ * not_gold)[..., None]  # dark blue sleeves
    l = T @ [.3, .55, .15]; grey = 1 - S(.10, .20, T.max(-1) - T.min(-1)); up_ = S(.455, .475, Z) * (1 - keep[..., 0]) * (1 - arm_) * ~paper; T[:] += (l[..., None] * np.array([1.10, .93, .78], np.float32) * .66 - T) * (up_ * grey)[..., None]  # her plate is old bronze-brown, not bright steel
    hand = nd.gaussian_filter(per_point(W_[:, [GI[n] for n in GI if 'Hand' in n]].sum(1)), 2); T[:] += (l[..., None] * np.array([1.15, .84, .66], np.float32) * .72 - T) * (S(.3, .6, hand) * grey)[..., None]; coat = (1 - S(.66, .69, Z)) * S(.44, .46, Z) * (1 - S(.2, .5, np.maximum(np.maximum(a_, b_), hand))); l = T @ [.3, .55, .15]; grey = 1 - S(.08, .16, T[..., 0] - T[..., 2]); T[:] += (np.clip(l * 1.25, .10, .5)[..., None] * np.array([.55, 1.0, 1.12], np.float32) - T) * (coat * grey)[..., None]  # the teal coat under it, all the way round
    paint(front * (X > .02) * S(262, 270, PY) * (1 - S(400, 408, PY)) * (1 - S(.066, .080, AY)), np.interp(PY, [262, 404], [326, 336]) - AY * 1195 * 1.02, np.interp(PY, [262, 404], [252, 402]), .95)
    paint(front * (X > .02) * S(402, 410, PY) * (1 - S(476, 484, PY)) * (1 - S(.034, .040, AY)), 338 + PX * .86, np.interp(PY, [404, 440, 480], [396, 428, 464]), 1.)
    paint(front * (X > .02) * S(470, 482, PY) * (AY < .053), 342 + PX * 43 / 60, np.interp(PY, [474, 780, 880], [460, 716, 800]), .95)
    u, v = 292 - (AY * 1195 - 62) * 1.02, np.interp(PY, [486, 668], [446, 676]); paint(front * (X > .0) * (AY > .062) * (AY < .16) * S(486, 498, PY) * (1 - S(655, 668, PY)) * (1 - S(.5, .8, np.maximum(a_, b_))) * there(u, v), u, v, 1.05)
    fr_ = nd.gaussian_filter((rng.random(T.shape[:2]) > .9965).astype(np.float32), 1.3); fr_ = np.clip(fr_ / fr_.max() * 1.6, 0, 1) * keep[..., 0] * front * (np.abs(PX - 24) < 34) * S(122, 130, PY) * (1 - S(160, 170, PY)); T[:] *= 1 - fr_[..., None] * np.array([.16, .30, .36], np.float32)  # freckles
    cloth((X < -.035) * (AY < .06) * (Z < .56) * (Z > .28), (.20, .10, .28))
    q = verts(); k_ = S(.085, .115, np.abs(Q0[:, 1])) * S(.700, .735, Q0[:, 2]) * (Q0[:, 2] < .93) * (W_[:, GI['Head']] < .1); c0 = np.stack([np.full(len(q), -.012), np.sign(q[:, 1]) * .118, np.full(len(q), .770)], -1); put(q + (q - c0) * (-.20 * k_)[:, None])  # narrower shoulders than the smith's
    g, i, c, _ = patches(); K = 1.3; o = np.array([-.135, -.150, .800]); G = {'Spine2': 1.}; UP = np.array([-.10, -.10, 1.]); UP /= np.linalg.norm(UP); SD = np.cross(UP, [1., 0, 0]); SD /= np.linalg.norm(SD); OUT = np.cross(SD, UP)
    ring = lambda z, r, h, b, d=(0, 0), prof=None, seg=14: turned('spire', prof or [(0, h), (r, h), (r, 0), (0, 0)], (o + UP * z * K + SD * d[0] * K + OUT * d[1] * K, UP * K, SD, OUT), b, G, seg)
    def lathe(z, prof, b, d=(0, 0), seg=12): turned('spire', [(r * K, h) for r, h in prof], (o + UP * z * K + SD * d[0] * K + OUT * d[1] * K, UP * K, SD, OUT), b, G, seg)
    gy, gx = np.mgrid[0:200, 0:200] / 199.; e = np.min([np.abs(gx - v) for v in (0, .25, .5, .75, 1)], 0); k_ = np.clip(1 - S(.018, .03, e) + (np.abs((gy * 5) % 1 - .5) < .06), 0, 1)[..., None]; at[N + 270:N + 470, 1090:1290] = (np.array([.135, .115, .12]) * (1 - k_) + np.array([.40, .29, .155]) * k_) * (1 + .14 * grain(200, 200, 3, 3)); roof = (1092, N + 272, 1288, N + 468)  # dark slates between gilded edges
    ax = SD; turned('drum', [(0, -.075), (.030, -.075), (.036, -.070), (.036, -.055), (.040, -.052), (.040, .05), (.036, .053), (.036, .068), (.030, .073), (0, .073)], (o, ax * 1.0, OUT, UP), i, G, 20)
    for z in (-.062, -.02, .02, .060): turned('drum', [(.0405, z - .006), (.0435, z - .004), (.0435, z + .004), (.0405, z + .006)], (o, ax, OUT, UP), g, G, 20)
    pic = take(*np.meshgrid(np.linspace(66, 108, 110), np.linspace(224, 280, 110))); plaque('cap', pic, o - ax * .070 if (ax @ [0, 1, 0]) > 0 else o + ax * .070, (0, -1, 0), .032, G, (1420, 270), .008)
    lathe(.028, [(0, 0), (.044, 0), (.044, .008), (.040, .014), (0, .014)], g, seg=4)
    slab('tower', o + UP * .072 * K, (.027 * K, .027 * K, .032 * K), (OUT, SD, UP), (98, 100, 162, 192), (1560, 270), G)
    for zz, r0, r1, b in ((.103, .033, .024, g), (.112, .025, .003, roof)): lathe(zz, [(0, 0), (r0 * 1.35, 0), (r1 * 1.35, .008 if b is g and zz < .11 else .075), (0, .008 if zz < .11 else .076)], b, seg=4)
    lathe(.182, [(0, 0), (.006, .002), (.007, .006), (.004, .011), (.002, .014), (.002, .030), (0, .032)], g, seg=8); lathe(.200, [(0, 0), (.009, 0), (.009, .003), (0, .003)], g, seg=4)
    for dx, dy in ((.040, .0), (-.040, .0), (0, -.040)):
        lathe(.040, [(0, 0), (.011, 0), (.011, .006), (.007, .008), (.007, .012)], g, (dx, dy), 8); lathe(.050, [(.0062, 0), (.0062, .034)], c, (dx, dy), 8); lathe(.083, [(.007, 0), (.011, .001), (.011, .006), (.003, .030), (.0045, .034), (0, .040)], g, (dx, dy), 8)
        hose('strut', [o + UP * .046 * K + SD * dx * .3 * K + OUT * dy * .3 * K, o + UP * .043 * K + SD * dx * .7 * K + OUT * dy * .7 * K, o + UP * .045 * K + SD * dx * K + OUT * dy * K], .004, g, G, 5, 6)
    finish((.94, .86), .93)


def vira():  # Brunna's body, a dark bob, white violet eyes, runed collar, the iron flask and the cables
    PY = (1 - Z) * 1195; PX = Y * 1195; front = S(.15, .5, NX)
    def face(px_, py): x, y = np.interp(px_, [-22, -5, 23.5, 52, 70], [421, 452, 474, 491, 501]), np.interp(py, [60, 117, 135, 152, 170, 200, 215], [52, 104, 122, 135, 151, 174, 176]); return np.clip(x, np.interp(y, [100, 130, 160, 172], [412, 416, 430, 446]), np.interp(y, [60, 110, 135, 150, 170], [494, 497, 493, 486, 474])), y  # the turned face of the card opened to the front
    keep, tone = brunna(face, (.155, .115, .098), 1.); low_ = front * (keep[..., 0] > .9) * (X > .03) * S(154, 161, PY) * (1 - S(192, 200, PY)) * S(-14, -6, PX) * (1 - S(54, 62, PX)); paint(low_, 468 - np.abs(PX - 26) * .82, np.interp(PY, [152, 170, 200], [138, 151, 173]));  # the mouth from its near half, the same on both sides
    saved = T.copy(); tube = nd.gaussian_filter(((tone[..., 2] > tone[..., 1] * 1.05) & (tone.max(-1) - tone.min(-1) > .16) & (PY > 405) & (PY < 482) & (AY > .045) & (AY < .15)).astype(np.float32), 1.2); orange = nd.gaussian_filter(((tone[..., 0] - tone[..., 2] > .30) & (tone[..., 0] > .6) & (PY > 360) & (PY < 620) & (AY > .15)).astype(np.float32), 1.5); metal(gold=(1.06, .80, .44), dark=.74, k=.75, pure=.40); T[:] = T + (saved - T) * keep
    T[:] += (np.array([.21, .20, .21], np.float32) * np.clip(tone.max(-1) * 1.3, .5, 1.2)[..., None] - T) * (tube * on)[..., None]
    even_arms(); window(orange, (196, 446, 262, 500))
    paint(front * (1 - keep[..., 0]) * (X > .02) * S(214, 220, PY) * (1 - S(262, 268, PY)) * (AY < .062), 408 + PX * .98, np.interp(PY, [214, 266], [184, 236]), 1.)
    paint(front * (X > .02) * S(262, 270, PY) * (1 - S(400, 408, PY)) * (1 - S(.070, .084, AY)), 401 + PX * 1.02, np.interp(PY, [264, 404], [238, 396]), .95)
    paint(front * (X > .02) * S(402, 410, PY) * (1 - S(476, 484, PY)) * (1 - S(.034, .040, AY)), 410 + PX * .9, np.interp(PY, [404, 440, 480], [390, 430, 462]), 1.)
    paint(front * (X > .02) * S(470, 482, PY) * (AY < .053), 414 + PX * 49 / 60, np.interp(PY, [474, 780, 880], [462, 745, 800]), .95)
    u, v = 478 + (AY * 1195 - 62) * .92, np.interp(PY, [486, 662], [440, 650]); paint(front * (X > .0) * (AY > .062) * (AY < .15) * S(486, 498, PY) * (1 - S(650, 662, PY)) * there(u, v), u, v, .95)
    cloth((X < -.035) * (AY < .06) * (Z < .56) * (Z > .28), (.21, .09, .31)); bob(24 / 1195, .5, (.150, .112, .095), span=(80, 280), puff=.25); g, i, c, lth = patches(); G = {'Spine2': 1.}
    o = np.array([-.135, -.115, .872]); ax = np.array([.10, 1., .16]); ax /= np.linalg.norm(ax); s1 = np.cross(ax, [0, 0, 1.]); s1 /= np.linalg.norm(s1); s2 = np.cross(s1, ax); fr = (o, ax, s1, s2)
    i = (1092, N + 272, 1288, N + 468); at[N + 270:N + 470, 1090:1290] = np.array([.215, .215, .235]) * (1 + .03 * grain(200, 200, 1, 9) + .07 * grain(200, 200, 30, 30))  # worn iron
    turned('flask', [(0, -.080), (.022, -.078), (.040, -.066), (.053, -.044), (.0585, -.018), (.0585, .018), (.053, .044), (.040, .066), (.022, .078), (0, .080)], fr, i, G, 26)
    for z in (-.014, .014): turned('flask', [(.0565, z - .008), (.0625, z - .006), (.0625, z + .006), (.0565, z + .008)], fr, i, G, 26)
    for a in np.linspace(0, 2 * np.pi, 13)[:-1]: n_ = s1 * np.cos(a) + s2 * np.sin(a); turned('rivet', [(.0085, -.002), (.0075, .004), (.004, .007), (0, .008)], (o + n_ * .0615, n_, ax, np.cross(n_, ax)), g, G, 6)
    turned('hatch', [(.024, -.004), (.024, .007), (.018, .010), (.018, .016), (.008, .018), (0, .018)], (o + s2 * .057, s2, ax, s1), g, G, 12)
    for sg in (1, -1): turned('valve', [(0, .112), (.007, .112), (.010, .108), (.010, .098), (.022, .096), (.026, .086), (.028, .074), (.026, .070)], (o, ax * sg, s1, s2 * sg), g, G, 14); hose('strap', [o + s1 * -.02 * sg - s2 * .044 + ax * .03 * sg, o + [.03, 0, -.06] + ax * .03 * sg, np.array([-.085, o[1] + .035 * sg, .775])], .008, lth, G, 8, 7)
    at[N + 16:N + 80, 1240:1304] *= np.array([.5, .56, .52]); trunk = Q0[W_[:, [GI[q + b] for q in ('Left', 'Right') for b in ('Arm', 'ForeArm', 'Hand')]].sum(1) < .3]
    fx = lambda y, z: trunk[np.hypot(trunk[:, 1] - y, trunk[:, 2] - z) < .012][:, 0].max(); fy = lambda sg, x, z: sg * (trunk[np.hypot(trunk[:, 0] - x, trunk[:, 2] - z) < .012][:, 1] * sg).max()  # where the armour is, seen from the front and from the side: both ends of a cable go into it
    def cord(pts, r, w):  # a cable with a gilded socket at both ends
        hose('cable', pts, r, c, w, 30, 8)
        for p, q in ((pts[0], pts[1]), (pts[-1], pts[-2])): p, q = np.array(p), np.array(q); d = (q - p) / np.linalg.norm(q - p); e = np.cross(d, [.3, .2, 1.]); e /= np.linalg.norm(e); turned('socket', [(r * 1.7, -.004), (r * 1.9, .016), (r * 1.5, .024), (r, .026)], (p, d, e, np.cross(d, e)), g, w or {n: float(q_) for n, i_ in GI.items() if (q_ := weights(p[None], np.ones(len(Q0), bool))[0, i_]) > .02}, 10)
    y_, z_ = np.interp(np.linspace(0, 1, 9), [0, .2, .45, .7, 1], [-.046, -.050, -.064, -.082, -.094]), np.interp(np.linspace(0, 1, 9), [0, .2, .45, .7, 1], [.612, .590, .562, .556, .578]); x_ = nd.gaussian_filter1d(nd.maximum_filter1d(np.array([fx(a, b) for a, b in zip(y_, z_)]), 3), .8) + .008; x_[0] -= .012; x_[-1] -= .016; cord(list(zip(x_, y_, z_)), .0070, None)  # from the belt over the hip plate, lying on it
    a, b = fx(.080, .755), fx(.108, .690); cord([(a - .006, .080, .755), (a + .014, .083, .750), (max(a, b) + .022, .094, .718), (b + .016, .106, .694), (b - .006, .108, .690)], .0055, G)
    finish((.96, .90), .90)



def other_arm(src='Right', dst='Left'):
    """The forearm and the hand of one side for the other side too, turned over like in a mirror, about the elbow and the bend of the arm. Call it last: whatever stands on the first forearm goes along."""
    P = lambda n: np.array((arm.matrix_world @ arm.data.bones[pre + n].head_local)[:]); M_ = []
    for sd, mir in ((src, 1), (dst, -1)):
        e = P(sd + 'ForeArm'); u, f = e - P(sd + 'Arm'), P(sd + 'Hand') - e; L = np.linalg.norm(f); a = f / L; b = np.cross(u, f); b *= mir / np.linalg.norm(b); M_.append((e, L, np.stack([a, b, mir * np.cross(a, b)])))
    (e0, L0, R0), (e1, L1, R1) = M_; hold = np.array([-.32, .70, .64]); print('handle in the other fist (game axes)', np.round(((hold @ R0.T) @ R1)[[1, 2, 0]], 2)); bones = {n for n in GI if n.startswith(src) and ('ForeArm' in n or 'Hand' in n)}
    for o in [body] + [n for n in new if n.name.startswith('gauntlet' + src)]:
        m = o.data; w = np.zeros((len(m.vertices), 3), np.float32); names = {g.index: g.name[len(pre):] for g in o.vertex_groups}
        for v in m.vertices:
            for g in v.groups: n = names[g.group]; w[v.index, 0 if n == src + 'ForeArm' else 1 if n in bones else 2] += g.weight
        inside = w[:, :2].sum(1) > .5; co = np.array([v.co[:] for v in m.vertices]); inside &= ((co - e0) @ R0[0] > .02 * L0) | (o is not body); F = [p for p in m.polygons if all(inside[i] for i in p.vertices)]; ids = sorted({i for p in F for i in p.vertices}); at_ = {j: i for i, j in enumerate(ids)}; q = np.array([m.vertices[i].co[:] for i in ids]); q = ((q - e0) @ R0.T / L0 * L1) @ R1 + e1
        n = bpy.data.meshes.new('arm' + dst); n.from_pydata(q.tolist(), [], [[at_[i] for i in p.vertices][::-1] for p in F]); n.materials.append(me.materials[0]); k = bpy.data.objects.new(n.name, n); bpy.context.collection.objects.link(k); L_ = n.uv_layers.new(name=me.uv_layers[0].name); s_ = N / M if o is body else 1.
        for p, p0 in zip(n.polygons, F):
            p.use_smooth = True
            for li, l0 in zip(p.loop_indices, list(p0.loop_indices)[::-1]): x, y = m.uv_layers[0].data[l0].uv; L_.data[li].uv = (x * s_, 1 - (1 - y) * s_)
        for name, c in ((dst + 'ForeArm', 0), (dst + 'Hand', 1)):
            g = k.vertex_groups.new(name=pre + name)
            for i, j in enumerate(ids):
                if w[j, c] > .01: g.add([i], float(w[j, c] / w[j, :2].sum()), 'REPLACE')
        new.append(k)


def orysia():  # Danael's slim body: a new head made of the better half of the old face, a braid, goggles; two leather gloves, a tabard
    exec(open(__file__.rsplit('/', 1)[0] + '/orysia.py').read(), globals())


def lesya():  # Brunna's plate, Zinael's hooded head, a cape
    exec(open(__file__.rsplit('/', 1)[0] + '/lesya.py').read(), globals())


def marta():  # Danael's slim body, a diver's helmet, leather, a flask
    exec(open(__file__.rsplit('/', 1)[0] + '/marta.py').read(), globals())


def svit(): exec(open(__file__.rsplit('/', 1)[0] + '/svit.py').read(), globals())  # Zinael's body in a closed robe, the hood empty


def alder(): exec(open(__file__.rsplit('/', 1)[0] + '/alder.py').read(), globals())  # Zinael's body in a green coat, a bearded face


globals()[who]()
