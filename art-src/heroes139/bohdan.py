# python3 bohdan.py vovk-rig.glb card.webp out.glb : Belthar out of what is already paid for, no credits (v139).
# The body and skeleton are Gorhak's own (heroes130/rig.py); off comes the head, on go a helm shaped after the card and the gold finials of the shoulders,
# and the front of the armour takes its paint from the card, which stands in the same pose. Blender axes: x forward, y to the hero's left, z up, one unit high.
import sys
import bpy
import numpy as np
from mathutils import Matrix
from numba import njit
from PIL import Image, ImageFilter
from scipy import ndimage as nd
src, card, out = sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); arm = body.parent; me = body.data; pre = 'mixamorig:'
S = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
C = Image.open(card).convert('RGBA'); k = 1195 / C.height; C = C.resize((round(C.width * k), 1195), Image.LANCZOS); A = np.asarray(C).astype(np.float32) / 255; A, Aa = A[..., :3], A[..., 3]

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


def take(cx, cy): return np.stack([nd.map_coordinates(A[..., i], [cy, cx], order=1, mode='nearest') for i in range(3)], -1)


def paint(mask, cx, cy, gain=1.):
    global T; m = mask * on; i = m > .002; c = take(cx[i], cy[i]) * gain; T[i] = T[i] * (1 - m[i][:, None]) + np.clip(c, 0, 1) * m[i][:, None]


# the steel of the card is colder and darker than Gorhak's, the gold deeper; no violet and blue washes
v = T.max(-1); lo = T.min(-1); sat = np.where(v > 0, 1 - lo / np.maximum(v, 1e-4), 0); l = T @ [.3, .55, .15]
cold = np.clip((T[..., 2] - T[..., 0]) / .06, 0, 1) * (~((AY < .06) & (X > .05) & (Z < .56)))
T += (np.stack([l * .92, l * .93, l * .96], -1) - T) * cold[..., None] * .95
warm = np.clip((T[..., 0] - T[..., 2] - .08) / .08, 0, 1) * np.clip((T[..., 1] / np.maximum(T[..., 0], 1e-3) - .62) / .08, 0, 1) * (np.abs(T[..., 1] - T.min(-1)) >= 0); l = T @ [.3, .55, .15]
paper = (X > .045) & (AY > .08) & (AY < .15) & (Z > .64) & (Z < .77); warm = nd.gaussian_filter(warm * ~paper, 1); T += (np.stack([l * 1.12, l * .84, l * .42], -1) - T) * warm[..., None] * .65  # pale copper rims into the gold of the card
T *= np.where(paper, 1, .80 + .20 * warm)[..., None]
under = S(.52, .49, Z) * (Z > .24) * (AY < .062) * np.where(NX > 0, X < .05, X > -.03); T += (np.stack([l * .55 + .07, l * .28 + .03, l * .5 + .08], -1) - T) * under[..., None]  # the back tabard seen between the legs
front = S(.25, .55, NX)
# breastplate, belt: the card's right half, mirrored, for its left is behind the shield
cx = lambda z: np.interp(z, [.60, .64, .70, .78, .82, .88], [405, 406, 413, 420, 437, 443])
top = front * (X > .03) * S(.606, .618, Z) * (1 - S(.795, .803, Z)) * (1 - S(.062, .078, AY)); paint(top, cx(Z) - AY * 1195, (1 - Z) * 1195)
gor = S(.1, .4, NX) * (X > .0) * S(.797, .803, Z) * (1 - S(.868, .876, Z)) * (1 - S(.066, .078, AY)); paint(gor, cx(Z) + Y * 1130, (1 - Z) * 1195 - 4)
# tabard with the knot, the rope and the seal
tab = front * (X > .055) * (1 - S(.050, .055, AY)) * (1 - S(.545, .56, Z)) * (Z > .24); paint(tab, 402 + Y * 1120, np.interp(Z, [.285, .55], [900, 500]), .9)
# the runes of the shoulders
for sg, box in ((-1, (242, 160, 280, 226)), (1, (604, 174, 644, 246))):
    cxs, cys = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2; u_, v_ = cxs + (Y - sg * .168) * 1195, cys + (.812 - Z) * 1195
    c = take(u_.ravel(), v_.ravel()).reshape(T.shape); r = np.clip((np.minimum(c[..., 1], c[..., 2]) - c[..., 0] - .12) / .2, 0, 1) * (u_ > box[0]) * (u_ < box[2]) * (v_ > box[1]) * (v_ < box[3]) * S(.0, .3, NX) * on; T += (c - T) * r[..., None]

# ---------- the atlas: the body, and beside it the helm and the gold ----------
M = N * 5 // 4; at = np.zeros((M, M, 3), np.float32); at[:N, :N] = T
HX, HY, HR = 463., 5., 58.  # the helm on the card: middle, top, half width
Wh, Hh = 1000, 480; th = (np.arange(Wh) + .5) / Wh * 2 * np.pi - np.pi; zz = (np.arange(Hh) + .5) / Hh  # round the helm, and from the crown (0) to the chin (1)
half = np.interp(zz * 168 + 5, [5, 12, 22, 35, 50, 65, 80, 110, 140, 173], [6, 24, 38, 48, 55, 58, 60, 60, 58, 56])  # half width of the helm by row of the card
cy = HY + zz * 168; t2 = np.minimum(np.abs(th), np.radians(62)); hx = HX + 1 - np.sin(t2)[None] * half[:, None] * .97  # its lit half, mirrored
H = take(hx, np.repeat(cy[:, None], Wh, 1))
sidew = S(np.radians(50), np.radians(66), np.abs(th))[None, :, None]; steel = np.array([.27, .255, .27], np.float32)
rng = np.random.default_rng(3); g = nd.gaussian_filter(rng.standard_normal((Hh, Wh)), (3, 5), mode='wrap'); g2 = nd.gaussian_filter(rng.standard_normal((Hh, Wh)), (16, 22), mode='wrap'); pl = steel * (1 + .05 * g / g.std() + .09 * g2 / g2.std())[..., None]
band = np.exp(-((zz - .47) / .035) ** 2)[:, None, None]; rim = S(.86, .88, zz + 0)[:, None, None]; gold = np.array([.52, .37, .17], np.float32) * (1 + .08 * g / g.std())[..., None]
side = pl + (gold - pl) * np.clip(band * 1.3, 0, 1); side = side + (gold - side) * rim
H = H + (side - H) * sidew
crest = (np.abs(np.abs(th) - np.pi) < .16)[None] * (zz < .47)[:, None]; cr = take(HX + (np.pi - np.abs(th))[None] * 60 + 0 * zz[:, None], np.repeat(np.minimum(cy, 70)[:, None], Wh, 1)); H = np.where(crest[..., None], cr, H)
at[N + 16:N + 16 + Hh, 16:16 + Wh] = H
yy, xx = np.mgrid[0:200, 0:200] / 199; at[N + 16:N + 216, 1100:1300] = take(281.5 - 15 * (1 - xx) * np.interp(yy, [0, .3, .42, .55, .7, 1], [.08, .5, .75, .5, .65, 1]), 67 + 86 * yy) * [.74, .69, .60]  # the finial of the card, its lit half, from the tip down
at[N + 240:N + 300, 1100:1300] = .02
gx, gy = np.meshgrid(np.linspace(-.07, .07, 460), np.linspace(.872, .800, 236)); at[N + 16:N + 252, 1400:1860] = take(443 + gx * 1090, (1 - gy) * 1195 + 2)  # the gorget's runes
im = Image.fromarray((np.clip(at, 0, 1) * 255).astype(np.uint8)); im.save('/tmp/w/bohdan-atlas.png')
ni = bpy.data.images.load('/tmp/w/bohdan-atlas.png'); ni.pack()
mat = me.materials[0]; nodes = mat.node_tree.nodes; bs = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
for l_ in list(mat.node_tree.links):
    if l_.to_node == bs: mat.node_tree.links.remove(l_)
tx = nodes.new('ShaderNodeTexImage'); tx.image = ni; mat.node_tree.links.new(tx.outputs[0], bs.inputs['Base Color']); bs.inputs['Metallic'].default_value = 0; bs.inputs['Roughness'].default_value = .7
uv[:, 0] *= N / M; uv[:, 1] = 1 - (1 - uv[:, 1]) * N / M; me.uv_layers[0].data.foreach_set('uv', uv.ravel())

# ---------- off with the head ----------
import bmesh
hi = body.vertex_groups[pre + 'Head'].index; bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.active
bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v[dl].get(hi, 0) > .5 and v.co.z > .845) or (v.co.z > .835 and (v.co.x - .004) ** 2 + v.co.y ** 2 < .052 ** 2)], context='VERTS'); bm.to_mesh(me); bm.free()
new = []


def add(name, V, F, UV, groups):  # UV per vertex in points of the atlas; groups: one weight list for the whole piece
    m = bpy.data.meshes.new(name); m.from_pydata(V.tolist(), [], F); m.materials.append(mat); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    L = m.uv_layers.new(name=me.uv_layers[0].name)
    for lp in m.loops: x, y = UV[lp.vertex_index]; L.data[lp.index].uv = (x / M, 1 - y / M)
    for p in m.polygons: p.use_smooth = True
    for n, w in groups.items(): o.vertex_groups.new(name=n).add(range(len(V)), w, 'REPLACE')
    new.append(o); return o


# ---------- the gorget: a smooth plate over the cleft of Gorhak's collar, with the runes of the card ----------
co = np.array([v.co[:] for v in me.vertices]); zs = np.linspace(.800, .872, 13); ys = np.linspace(-.070, .070, 33); near = (np.abs(co[:, 1]) < .075) & (co[:, 0] > .02) & (co[:, 2] > .79) & (co[:, 2] < .885); a, b = [], []
for z in zs:
    q = near & (np.abs(co[:, 2] - z) < .006); y2, x_ = co[q][:, 1] ** 2, co[q][:, 0]; top_ = [(y2[i].mean(), x_[i].max()) for lo_ in np.arange(0, .07, .01) if (i := (y2 >= lo_ ** 2) & (y2 < (lo_ + .01) ** 2)).any()]; f = np.polyfit(*np.array(top_).T, 1); a.append(f[1]); b.append(f[0])
fa, fb = np.polyfit(zs, a, 2), np.polyfit(zs, b, 1); ZZ, YY = np.meshgrid(zs, ys, indexing='ij'); print('gorget', np.round(a, 3), np.round(b, 1))
XX = np.polyval(fa, ZZ) + np.polyval(fb, ZZ) * YY ** 2 + .004; edge = np.clip((np.abs(YY) - .042) / .028, 0, 1) ** 2; XX = XX - .016 * edge - .006 * (ZZ < .803); ZT = np.where(ZZ > .80, .80 + (ZZ - .80) * (1 - .62 * edge), ZZ)  # its ends run down into the old collar
UVg = np.stack([1400 + (YY + .07) / .14 * 458 + 1, N + 16 + (.872 - ZZ) / .072 * 234 + 1], -1).reshape(-1, 2); F = [(i * 33 + j, i * 33 + j + 1, (i + 1) * 33 + j + 1, (i + 1) * 33 + j) for i in range(12) for j in range(32)]
add('gorget', np.stack([XX, YY, ZT], -1).reshape(-1, 3), F, UVg, {pre + 'Spine2': 1.})
# a dark throat instead of the torn neck
a_ = np.linspace(0, 2 * np.pi, 21); V = np.array([[.004 + r * np.cos(t), r * np.sin(t), z] for r, z in ((.050, .80), (.046, .90)) for t in a_]); add('throat', V, [(j, j + 1, 22 + j, 21 + j) for j in range(20)], np.tile([[1200, N + 270]], (42, 1)), {pre + 'Neck': 1.})
# ---------- the helm ----------
nu, nv = 144, 72; u = np.linspace(-np.pi, np.pi, nu + 1); q = np.linspace(0, 1, nv + 1); UU, QQ = np.meshgrid(u, q)
wide = np.interp(QQ * 168 + 5, [5, 12, 22, 35, 50, 65, 80, 110, 140, 173], [2, 24, 38, 48, 55, 58, 60, 60, 58, 56]) / 1195 * 1.06
K = 1.06; ztop = 1.006
deep = wide * 1.16; keel = np.exp(-(UU / .30) ** 2) * S(.33, .5, QQ) * .009  # the face plate comes to an edge in front
long = np.interp(np.abs(UU), [0, .55, 1.1, 1.6, 2.4, np.pi], [1, .93, .84, .80, .86, .90])  # the lower edge: a point at the chin, higher at the cheeks, down again on the nape
q2 = np.minimum(QQ, long)
lum = nd.gaussian_filter(H, (2, 2, 0)); smp = lambda a: nd.map_coordinates(a, [np.clip(q2 * Hh, 0, Hh - 1), (UU + np.pi) / (2 * np.pi) * Wh % Wh], order=1, mode='nearest')
goldm = smp(nd.gaussian_filter(np.clip((H[..., 0] - H[..., 2] - .14) / .12, 0, 1), 3)); hole = smp(nd.gaussian_filter((lum.max(-1) < .12).astype(np.float32), 1.5)) * (np.abs(UU) < 1.0) * (q2 > .4)
push = .0028 * goldm - .010 * hole + keel
r = 1; vx = (deep + push) * np.cos(UU); vy = (wide + push) * np.sin(UU); vz = ztop - q2 * 168 / 1195 * K
cx0 = .006; V = np.stack([vx + cx0, vy, vz], -1).reshape(-1, 3); UVh = np.stack([16 + (UU + np.pi) / (2 * np.pi) * Wh, N + 16 + np.clip(q2 * Hh, 1, Hh - 2)], -1).reshape(-1, 2)
F = [(a * (nu + 1) + b, (a + 1) * (nu + 1) + b, (a + 1) * (nu + 1) + b + 1, a * (nu + 1) + b + 1) for a in range(nv) for b in range(nu)]
add('helm', V, F, UVh, {pre + 'Head': 1.})
# the inside of the helm, dark, so that no light comes through the slit and the edge
Vi = np.stack([vx * .9 + cx0, vy * .9, vz * 1 + .002], -1)[::4, ::6]; a_, b_ = Vi.shape[:2]; Fi = [(a * b_ + b, a * b_ + b + 1, (a + 1) * b_ + b + 1, (a + 1) * b_ + b) for a in range(a_ - 1) for b in range(b_ - 1)]
add('dark', Vi.reshape(-1, 3), Fi, np.tile([[1200, N + 270]], (a_ * b_, 1)), {pre + 'Head': 1.})
# ---------- the finials ----------
prof = np.array([(-.002, .0145), (.006, .014), (.010, .0115), (.018, .0085), (.024, .0065), (.028, .0065), (.031, .0095), (.037, .0125), (.043, .0115), (.049, .0075), (.058, .0035), (.068, .0012), (.074, .0002)]) * [1, 1.05]
co = np.array([v.co[:] for v in me.vertices])
for sg in (1, -1):
    near = np.hypot(co[:, 1] - sg * .150, co[:, 0] + .018) < .010; zb = co[near][:, 2].max() - .004; i = np.where(near)[0][co[near][:, 2].argmax()]; g_ = {body.vertex_groups[g.group].name: g.weight for g in me.vertices[i].groups}
    a = np.linspace(0, 2 * np.pi, 17); V = np.array([[-.018 + r * np.cos(t), sg * .150 + r * np.sin(t), zb + h] for h, r in prof for t in a]); UVf = np.array([[1106 + 188 * (1 - abs(j / 8 - 1)), N + 212 - 192 * (prof[i][0] + .002) / .076] for i in range(len(prof)) for j in range(17)])
    F = [(a * 17 + b, a * 17 + b + 1, (a + 1) * 17 + b + 1, (a + 1) * 17 + b) for a in range(len(prof) - 1) for b in range(16)]; add('finial', V, F, UVf, g_); print('finial', zb, g_)
for o in new: o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm
bpy.ops.object.select_all(action='DESELECT')
for o in new + [body]: o.select_set(True)
bpy.context.view_layer.objects.active = body; bpy.ops.object.join(); body.name = 'bohdan'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_yup=True, export_image_format='AUTO', use_selection=True)
