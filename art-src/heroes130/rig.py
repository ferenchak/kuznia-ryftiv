# python3 rig.py <id> body-plain.glb template-rig-plain.glb out.glb : a skeleton of our own for a body from Tripo, so the rig costs nothing there.
# Needs bpy (pip) and plain GLB files (no meshopt: heroes130/plain.mjs). The bodies face +X, stand one unit high, arms off the sides.
# The joints below are read off the body by eye and by slices; names and finger bones come from the template (any mixamo rig from Tripo).
# Weights: a voxel shell of the body takes Blender's bone heat, the real mesh reads them from the nearest point of the shell; then cloth is set by rule:
# the cloak hangs from the chest and the hips, the feather mantle rides the chest and a little of the shoulder, the tabard holds to the hips.
import sys
import bpy
import numpy as np
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
who, src, tmpl, out = sys.argv[-4:]
P = {  # joint: x forward, y to the hero's left, z up; the right side is the mirror
    'bila': dict(Hips=(.035, 0, .575), Spine=(.035, 0, .635), Spine1=(.03, 0, .70), Spine2=(.025, 0, .77), Neck=(.03, 0, .85), Head=(.035, 0, .875), HeadTop_End=(.035, 0, .985),
                 Shoulder=(.02, .035, .835), Arm=(.02, .125, .825), ForeArm=(.02, .203, .70), Hand=(.065, .25, .575), UpLeg=(.035, .06, .55), Leg=(.045, .112, .315), Foot=(.025, .14, .085), ToeBase=(.11, .155, .025), Toe_End=(.165, .163, .025)),
    'vovk': dict(Hips=(0, 0, .56), Spine=(0, 0, .62), Spine1=(0, 0, .69), Spine2=(-.005, 0, .76), Neck=(-.012, 0, .845), Head=(-.005, 0, .875), HeadTop_End=(-.005, 0, .99),
                 Shoulder=(-.015, .035, .825), Arm=(-.02, .145, .80), ForeArm=(-.025, .223, .665), Hand=(.004, .258, .565), UpLeg=(0, .07, .53), Leg=(.012, .115, .32), Foot=(-.002, .152, .09), ToeBase=(.06, .168, .025), Toe_End=(.115, .178, .025)),
}[who]
CLOAK = {'bila': True}.get(who, False)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=tmpl)
ta = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
pre = 'mixamorig:'
T = {b.name[len(pre):]: (ta.matrix_world @ b.head_local, b.parent.name[len(pre):] if b.parent else None) for b in ta.data.bones}
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=src)
body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
for o in list(bpy.data.objects):
    if o is not body: bpy.data.objects.remove(o)
mw = body.matrix_world.copy(); body.parent = None; body.data.transform(mw); body.matrix_world = Matrix()
lo = min(v.co.z for v in body.data.vertices); body.data.transform(Matrix.Translation((0, 0, -lo)))

# ---------- the joints ----------
J = {}
for n, (h, up) in T.items():
    side = 1 if n.startswith('Left') else -1 if n.startswith('Right') else 0
    k = n.replace('Left', '').replace('Right', '') if side else n
    if k in P: J[n] = Vector((P[k][0], P[k][1] * side, P[k][2]))
for s, side in (('Left', 1), ('Right', -1)):  # fingers: the template's left hand, turned to this forearm
    wrist, elbow = J[s + 'Hand'], J[s + 'ForeArm']; a = (T['LeftHand'][0] - T['LeftForeArm'][0]).normalized(); b = (wrist - elbow).normalized()
    if side < 0: b = Vector((b.x, -b.y, b.z))
    q = a.rotation_difference(b)
    for n in T:
        if n.startswith('LeftHand') and n != 'LeftHand':
            d = q @ (T[n][0] - T['LeftHand'][0]) * .9
            J[n.replace('Left', s)] = wrist + Vector((d.x, d.y * side, d.z))
arm = bpy.data.objects.new('Armature', bpy.data.armatures.new('Armature')); bpy.context.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
E = {}
for n in T:
    e = arm.data.edit_bones.new(pre + n); e.head = J[n]; E[n] = e
kids = {}
for n, (h, up) in T.items():
    if up: E[n].parent = E[up]; kids.setdefault(up, []).append(n)
MAIN = {'Hips': 'Spine', 'Spine2': 'Neck', 'LeftHand': 'LeftHandMiddle1', 'RightHand': 'RightHandMiddle1'}
for n in T:
    c = MAIN.get(n) or (kids.get(n) or [None])[0]
    if c: E[n].tail = J[c]
    else: up = T[n][1]; E[n].tail = J[n] + (J[n] - J[up]) * .5
    if E[n].length < .004: E[n].tail = E[n].head + Vector((0, 0, .01))
bpy.ops.object.mode_set(mode='OBJECT')
FING = [n for n in T if 'Hand' in n and n not in ('LeftHand', 'RightHand')]
for b in arm.data.bones: b.use_deform = b.name[len(pre):] not in FING + ['HeadTop_End', 'LeftToe_End', 'RightToe_End']

# ---------- the shell and bone heat ----------
sh = bpy.data.objects.new('shell', body.data.copy()); bpy.context.collection.objects.link(sh); sh.data.materials.clear()
co = np.empty(len(body.data.vertices) * 3, np.float32); body.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
uv = np.zeros((len(co), 2), np.float32); me = body.data; vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); lu = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', lu); uv[vi] = lu.reshape(-1, 2)
img = max(bpy.data.images, key=lambda i: i.size[0]); w, h = img.size; px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(h, w, 4)[..., :3]
rgb = px[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]
x, y, z = co.T; ay = np.abs(y)
def by_arm(r=.064):  # close to an arm: nothing meant for cloth on the back may touch it
    d = np.full(len(co), 9., np.float32); q = co * [1, 0, 1] + np.stack([x * 0, ay, x * 0], 1)
    for a, b in (('LeftArm', 'LeftForeArm'), ('LeftForeArm', 'LeftHand')):
        a, b = np.array(J[a]), np.array(J[b]); t = np.clip((q - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); d = np.minimum(d, np.linalg.norm(q - a - np.outer(t, b - a), axis=1))
    return (d < r) & (z < .77)


near_arm = by_arm()
if who == 'bila':  # shape, before any weight: the corners of the mantle under the arms are long cones that stick out when an arm rises, and the head is a little small
    k = np.clip((-.04 - x) / .01, 0, 1) * np.clip((z - .56) / .03, 0, 1) * np.clip((.745 - z) / .03, 0, 1) * ~near_arm
    co[:, 1] += np.sign(y) * (np.minimum(ay, np.interp(z, [.55, .62, .68, .74], [.155, .124, .112, .13])) - ay) * k  # laid flat on the side of the cloak
    c = np.array(P['Head']); hd = (np.clip((z - .868) / .02, 0, 1) * (ay < .092) * np.clip((x + .05) / .015, 0, 1))[:, None]; co += (co - c) * [.10, .10, .10] * hd
    body.data.vertices.foreach_set('co', co.ravel()); body.data.update(); x, y, z = co.T; ay = np.abs(y)
def behind(x, ay, z):  # the cloak: behind the back plate; under the arms it narrows
    return (z < .80) & (z > .12) & (x < np.interp(z, [.12, .3, .45, .5, .62, .72, .80], [-.03, -.022, -.022, -.03, -.035, -.05, -.075])) & (ay < np.interp(z, [.5, .62, .72, .8], [.4, .19, .19, .14]))


# one place, one weight: the file splits a point at every texture seam
_, ONE = np.unique(np.round(co, 5), axis=0, return_inverse=True); ONE = ONE.ravel(); NUM = np.bincount(ONE)
same = lambda a: (np.bincount(ONE, a) / NUM)[ONE] if a.ndim == 1 else np.stack([(np.bincount(ONE, a[:, i]) / NUM)[ONE] for i in range(a.shape[1])], 1)
# how cream a place is, with its neighbours: feathers against armour
lum = rgb.mean(1); sat = (rgb.max(1) - rgb.min(1)) / np.maximum(rgb.max(1), 1e-3)
fe = ((lum > .33) & (sat < .33) & (rgb[:, 0] > rgb[:, 2])).astype(np.float32)
ed = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2); n = np.bincount(ed.ravel(), minlength=len(co)).clip(1)
for _ in range(14):
    fe = same(fe); fe = np.bincount(ed[:, 0], fe[ed[:, 1]], len(co)) + np.bincount(ed[:, 1], fe[ed[:, 0]], len(co)); fe /= n


cloak = behind(x, ay, z) & ~near_arm if CLOAK else np.zeros(len(co), bool)
import bmesh
m = sh.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .007
bpy.context.view_layer.objects.active = sh; bpy.ops.object.modifier_apply(modifier='r')
# bone heat fails on small bodies and on loose crumbs: only the big pieces, twenty times larger for the time of the sum
bm = bmesh.new(); bm.from_mesh(sh.data)
if CLOAK: bmesh.ops.delete(bm, geom=[v for v in bm.verts if behind(v.co.x, abs(v.co.y), v.co.z)], context='VERTS')  # so the legs cannot pull at it
seen = set(); isl = []
for v in bm.verts:
    if v in seen: continue
    st, part = [v], []; seen.add(v)
    while st:
        q = st.pop(); part.append(q)
        for e in q.link_edges:
            o = e.other_vert(q)
            if o not in seen: seen.add(o); st.append(o)
    isl.append(part)
print('pieces', sorted(map(len, isl))[-6:]); big = max(map(len, isl))
bmesh.ops.delete(bm, geom=[v for p in isl if len(p) < big * .02 for v in p], context='VERTS'); bm.to_mesh(sh.data); bm.free()
G = Matrix.Scale(20, 4); sh.data.transform(G); arm.data.transform(G)
bpy.ops.object.select_all(action='DESELECT'); sh.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
print(bpy.ops.object.parent_set(type='ARMATURE_AUTO'), len(sh.data.vertices))
names = [n for n in T]; at = {n: i for i, n in enumerate(names)}
g = {sh.vertex_groups[pre + n].index: at[n] for n in names if pre + n in sh.vertex_groups}
SW = np.zeros((len(sh.data.vertices), len(names)), np.float32)
for v in sh.data.vertices:
    for e in v.groups: SW[v.index, g[e.group]] = e.weight
sh.data.transform(G.inverted()); arm.data.transform(G.inverted())
print('no weight:', (SW.sum(1) < 1e-4).sum())
kd = KDTree(len(sh.data.vertices)); ok = SW.sum(1) > 1e-4
for v in sh.data.vertices:
    if ok[v.index]: kd.insert(v.co, v.index)
kd.balance()
W = np.zeros((len(co), len(names)), np.float32)
for i, c in enumerate(co):
    for p, j, d in kd.find_n(c, 4): W[i] += SW[j] / (d + 1e-3)
W /= W.sum(1, keepdims=True)


def put(mask, **k):  # mask 0..1, bones by name
    mask = mask.astype(np.float32); t = np.zeros((len(co), len(names)), np.float32)
    for n, v in k.items(): t[:, at[n]] = v
    t /= np.maximum(t.sum(1, keepdims=True), 1e-6); global W; W = W * (1 - mask[:, None]) + t * mask[:, None]


S = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
# fists: one stiff piece from the wrist on
for s, sg in (('Left', 1), ('Right', -1)):
    a, b = np.array(J[s + 'ForeArm']), np.array(J[s + 'Hand']); d = (b - a) / np.linalg.norm(b - a); t = (co - b) @ d
    near = np.linalg.norm(co - b - np.outer(t, d), axis=1) < .075
    put(S(-.012, .016, t) * near * (y * sg > .15), **{s + 'Hand': 1})
    keep = near & (t < -.012) & (t > -.05) & (y * sg > .15); W[keep, at[s + 'Hand']] *= .3
# the head is one piece with its ruff inside the collar
if who == 'bila': put(S(.872, .90, z) * (ay < .085) * (x > -.045), Head=1)
if who == 'vovk':
    skull = np.where(z > .893, ay < .062, np.where(z > .862, (ay < .053) & (x > -.04) & (x < .072), (np.hypot((x - .008) * .9, y) < .049) & (x > -.036))); put(S(.845, .872, z) * skull, Head=1)
    put(S(.815, .84, z) * (ay < .08) * ~skull, Spine2=1)  # the collar
    out_ = .55 * S(.10, .17, ay); pad = (z > .762) * (ay > .081) * S(.76, .775, z)  # the shoulder plates are stiff: the disc by the neck rides the collar bone, the cup the arm
    for s, sg in (('Left', 1), ('Right', -1)): put(pad * (y * sg > 0), **{s + 'Shoulder': 1 - out_, s + 'Arm': out_})
    put((x > .052) * (ay > .084) * (ay < .146) * (z > .645) * (z < .80), Spine2=1)  # seals and their ribbons lie on the chest
# the tabard
tab = (ay < .062) * (x > .085) * S(.60, .55, z) * (z > .27) if who == 'bila' else (ay < .072) * ((x > .066) | (x < -.052)) * S(.52, .47, z) * (z > .27)
put(tab, Hips=1, LeftUpLeg=.28 * S(.55, .33, z) * S(-.05, .05, y), RightUpLeg=.28 * S(.55, .33, z) * S(.05, -.05, y))
if CLOAK:
    back = S(-.045, -.06, x)
    man = np.maximum(S(.35, .6, fe), back) * S(.64, .68, z) * ~cloak * ~near_arm * (1 - S(.872, .90, z) * (ay < .085) * (x > -.045)) * np.where(x > .07, 0, 1)
    out_ = S(.07, .15, ay)
    put(man, Spine2=1, LeftShoulder=.55 * out_ * (y > 0), RightShoulder=.55 * out_ * (y < 0))
    seat = S(.02, -.015, x) * S(.44, .49, z) * (z < .62) * (ay < .2) * ~cloak; put(seat, Hips=1)  # where the cloak grows out of the seat, no thigh may pull it
    c = cloak.astype(np.float32); low = S(.55, .2, z)
    put(c, Spine2=S(.62, .80, z), Spine1=.6 * S(.55, .68, z) * S(.8, .68, z), Hips=S(.72, .55, z), LeftUpLeg=.22 * low * S(-.08, .08, y), RightUpLeg=.22 * low * S(.08, -.08, y))
# a little smoothing over the real mesh, not across cloak and legs
ed = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2); ed = ed[cloak[ed[:, 0]] == cloak[ed[:, 1]]]; n = np.bincount(ed.ravel(), minlength=len(co)).clip(1)
for _ in range(3):
    W = same(W); A = np.zeros_like(W); np.add.at(A, ed[:, 0], W[ed[:, 1]]); np.add.at(A, ed[:, 1], W[ed[:, 0]]); W = .5 * W + .5 * np.where(n[:, None] > 0, A / n[:, None], W); W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
W = same(W)
bpy.data.objects.remove(sh)
order = np.argsort(-W, 1)[:, :4]
grp = [body.vertex_groups.new(name=pre + n) for n in names]
for i in range(len(co)):
    q = W[i, order[i]]; q = q / q.sum()
    for j, v in zip(order[i], q):
        if v > .004: grp[j].add((i,), float(v), 'REPLACE')
for b in arm.data.bones: b.use_deform = True
body.parent = arm; md = body.modifiers.new('Armature', 'ARMATURE'); md.object = arm
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_yup=True, export_image_format='AUTO', use_selection=True)
