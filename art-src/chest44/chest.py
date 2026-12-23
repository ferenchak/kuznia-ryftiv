# v44: the realistic chest. Builds the model the Gemini reference shows (ref-closed.jpg, ref-open.jpg in the project
# files, riftforge/art-src/chest44): oak planks, forged iron, cast gold corners and dial from height maps, claw feet.
#   python3 chest.py <folder with the pictures> <out folder>      -> chest.glb, mask.png (R shade in corners, G worn edges)
# Blender axes: x right, -y front, z up; the GLB turns that into three's y up, z front. Parts are named part__material.
import bpy, bmesh, math, random, sys, os, time, functools
print = functools.partial(print, flush=True); t0 = time.time(); step = lambda s: print(f"{time.time() - t0:.1f}s {s}")
import numpy as np
from mathutils import Vector, Matrix, noise
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
HW, HD, Z0, Z1, ZL, ZR, AH = .78, .47, .16, .64, .652, .745, .315  # half width and depth, body bottom and top, lid bottom, where the arch starts, its height
objs = []
def add(bm, part, mat, bevel=0, seg=2, uv=None, smooth=True):
    me = bpy.data.meshes.new(part); closed = all(e.is_manifold for e in bm.edges)
    if closed: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)  # an open shell (a rivet's dome) keeps the way it was made
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(f'{part}__{mat}.{len(objs)}', me); bpy.context.collection.objects.link(ob)
    if bevel:
        m = ob.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(35); m.harden_normals = False
        dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = me2; me = me2
    for p in me.polygons: p.use_smooth = smooth
    ly = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    ox, oy = random.random(), random.random(); K = .55 if mat in ('iron', 'steel') else .9
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            ly.data[li].uv = uv(c, n) if uv else ((c[1] if ax == 0 else c[0]) / K + ox, (c[1] if ax == 2 else c[2]) / K + oy)
    if smooth:  # flat faces stay flat, bevels carry the shine
        me.set_sharp_from_angle(angle=math.radians(38))
    objs.append(ob); return ob
def box(x0, x1, y0, y1, z0, z1, part, mat, bevel=.006, uv=None, cuts=0, rough=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((x0 + (v.co.x + .5) * (x1 - x0), y0 + (v.co.y + .5) * (y1 - y0), z0 + (v.co.z + .5) * (z1 - z0)))
    if cuts:
        ed = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized()[cuts - 1]) > .9]
        bmesh.ops.subdivide_edges(bm, edges=ed, cuts=9, use_grid_fill=True)
        for v in bm.verts:
            q = noise.noise(v.co * 6.3 + Vector((z0 * 40, y0 * 9, x0 * 7))); v.co += Vector((0, 0, 1) if cuts == 1 else (0, 0, 1)) * q * rough
            v.co += (Vector((0, 1, 0)) if abs(y1 - y0) < abs(x1 - x0) else Vector((1, 0, 0))) * noise.noise(v.co * 9.1) * rough * .8
    return add(bm, part, mat, bevel, 2, uv)
def prism(pts, axis, a, b, part, mat, bevel=.006, uv=None):
    """pts: outline in the other two axes (x: y,z; y: x,z), pushed along the axis from a to b"""
    bm = bmesh.new(); mk = (lambda p, t: (t, p[0], p[1])) if axis == 'x' else (lambda p, t: (p[0], t, p[1]))
    A = [bm.verts.new(mk(p, a)) for p in pts]; B = [bm.verts.new(mk(p, b)) for p in pts]; bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((A[i], B[i], B[j], A[j]))
    return add(bm, part, mat, bevel, 2, uv)
def oak(axis, base, high):  # each plank is one plank of the photo: its length along the grain, its height inside one of the six rows
    row, off = random.randrange(6), random.random()
    def f(c, n):
        t = min(1, max(0, ((c.z if axis != 'arch' else base) - base) / high)); return ((c.x if axis != 'y' else c.y) / .78 + off, 1 - (row + .09 + .82 * t) / 6)
    return f
def arch(t, r=0): return (-(HD + r) * math.cos(t), ZR + (AH + r) * math.sin(t))
def rivet(p, n, part, r=.017, mat='steel'):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=r); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -r * .2], context='VERTS')
    q = Vector((0, 0, 1)).rotation_difference(Vector(n)).to_matrix().to_4x4(); bm.transform(Matrix.Translation(Vector(p)) @ q @ Matrix.Diagonal((1, 1, .72, 1))); add(bm, part, mat)
def strip(x0, x1, ta, tb, r0, r1, part, mat, n=16, bevel=.005, uv=None):  # a band bent over the lid
    pts = [arch(ta + (tb - ta) * i / n, r1) for i in range(n + 1)] + [arch(tb - (tb - ta) * i / n, r0) for i in range(n + 1)]
    return prism(pts, 'x', x0, x1, part, mat, bevel, uv)
FR, BK = -HD, HD
step("body: planks")
# ---------- body: planks ----------
H = (Z1 - Z0) / 4
for i in range(4):
    a, b = Z0 + H * i + .003, Z0 + H * (i + 1) - .003; d = random.uniform(-.005, .004)
    box(-HW + .02, HW - .02, FR + d, FR + .045, a, b, 'body', 'oak', .007, oak('x', a, H), 1, .006)
    box(-HW + .02, HW - .02, BK - .045, BK, a, b, 'body', 'oak', .007, oak('x', a, H))
    for s in (-1, 1): d = random.uniform(-.004, .004); box(*sorted((s * (HW + d), s * (HW - .045))), FR + .02, BK - .02, a, b, 'body', 'oak', .007, oak('y', a, H), 2, .005)
box(-HW + .03, HW - .03, FR + .03, BK - .03, Z0, Z0 + .03, 'body', 'oak', 0, oak('x', Z0, .5))
# rim the lid sits on
for y0, y1 in ((FR + .012, FR + .06), (BK - .06, BK - .012)): box(-HW + .012, HW - .012, y0, y1, Z1 - .02, Z1 + .004, 'body', 'steel', .004)
for s in (-1, 1): box(*sorted((s * (HW - .012), s * (HW - .06))), FR + .06, BK - .06, Z1 - .02, Z1 + .004, 'body', 'steel', .004)
step("body: iron")
# ---------- body: iron ----------
T, R = .022, .088
for z0, z1 in ((Z0 - .008, Z0 + R), (Z1 - R, Z1)):
    box(-HW - T, HW + T, FR - T, FR + .01, z0, z1, 'body', 'iron', .008, None, 1, .004); box(-HW - T, HW + T, BK - .01, BK + T, z0, z1, 'body', 'iron', .008)
    for s in (-1, 1): box(*sorted((s * (HW - .01), s * (HW + T))), FR, BK, z0, z1, 'body', 'iron', .008, None, 2, .003)
for s in (-1, 1):
    for y, e in ((FR, -1), (BK, 1)):
        box(*sorted((s * (HW - .075), s * (HW + T + .004))), *sorted((y + e * (T + .004), y - e * .01)), Z0 + .07, Z1 - .07, 'body', 'iron', .008); box(*sorted((s * (HW - .01), s * (HW + T + .004))), *sorted((y + e * T, y - e * .075)), Z0 + .07, Z1 - .07, 'body', 'iron', .008)
SX = .40
for s in (-1, 1):
    for y, e in ((FR, -1), (BK, 1)):
        box(s * SX - .048, s * SX + .048, *sorted((y + e * (T + .016), y + e * .002)), Z0 - .014, Z1 + .002, 'body', 'iron', .009, None, 3, .0)
        for z in (Z0 + .036, Z1 - .042): rivet((s * SX, y + e * (T + .016), z), (0, e, 0), 'body', .02)
        for z in (Z0 + .125, Z1 - .128): rivet((s * SX, y + e * (T + .016), z), (0, e, 0), 'body', .015)
for y, e in ((FR, -1), (BK, 1)):
    for x in (-.17, .17): rivet((x, y + e * T, Z0 + .036), (0, e, 0), 'body')
for s in (-1, 1):
    for z in (Z0 + .036, Z1 - .042):
        for y in (-.12, .12): rivet((s * (HW + T), y, z), (s, 0, 0), 'body')
    for z in (.33, .47):
        rivet((s * (HW - .035), FR - T - .004, z), (0, -1, 0), 'body', .014)
        for y in (FR + .038, BK - .038): rivet((s * (HW + T + .004), y, z), (s, 0, 0), 'body', .014)
step("lid")
# ---------- lid ----------
N = 9
for i in range(N):
    a, b = math.pi * i / N + .008, math.pi * (i + 1) / N - .008; d = random.uniform(-.004, .003); m = (a + b) / 2
    f0 = oak('x', 0, 1); row = random.randrange(6); off = random.random()
    strip(-HW + .02, HW - .02, a, b, -.035, d, 'lid', 'oak', 5, .006, lambda c, n, a=a, b=b, row=row, off=off: (c.x / .78 + off, 1 - (row + .09 + .82 * min(1, max(0, (math.atan2((c.z - ZR) / AH, -c.y / HD) - a) / (b - a)))) / 6))
for s in (-1, 1):  # the two half-moon ends
    zs = [ZL + .02, ZL + .13, ZL + .235, ZR + AH - .035]
    for i in range(3):
        a, b = zs[i] + .003, zs[i + 1] - .003; L = []
        for k in range(9):
            z = a + (b - a) * k / 8; q = max(0, (z - ZR) / (AH - .035)); L.append(((HD - .035) * math.sqrt(max(0, 1 - q * q)), z))
        prism([(-y, z) for y, z in L] + [(y, z) for y, z in L[::-1]], 'x', *sorted((s * (HW - .045), s * (HW - .004))), 'lid', 'oak', .006, oak('y', a, b - a))
for y0, y1 in ((FR - T, FR + .012), (BK - .012, BK + T)): box(-HW - T, HW + T, y0, y1, ZL, ZR + .012, 'lid', 'iron', .008, None, 1, .003)
for s in (-1, 1):
    box(*sorted((s * (HW - .01), s * (HW + T))), FR, BK, ZL, ZR - .012, 'lid', 'iron', .008)
    strip(*sorted((s * (HW - .095), s * (HW + T))), 0.0, math.pi, -.004, T, 'lid', 'iron', 26, .007)
    pts = [arch(math.pi * i / 26, T) for i in range(27)] + [arch(math.pi - math.pi * i / 26, -.075) for i in range(27)]; prism(pts, 'x', *sorted((s * (HW - .006), s * (HW + T + .002))), 'lid', 'iron', .006)
    strip(s * SX - .048, s * SX + .048, -.02, math.pi + .02, .0, T + .012, 'lid', 'iron', 26, .008)
    for y, e in ((FR, -1), (BK, 1)):
        box(s * SX - .048, s * SX + .048, *sorted((y + e * (T + .016), y)), ZL - .002, ZR + .03, 'lid', 'iron', .009); rivet((s * SX, y + e * (T + .016), ZL + .045), (0, e, 0), 'lid', .02)
    for t in (.42, .95, 1.57, 2.19, 2.72):
        y, z = arch(t, T); n = (0, -math.cos(t) * AH, math.sin(t) * HD); rivet((s * (HW - .035), y, z), n, 'lid', .017)
        if abs(t - 1.57) > .1: y, z = arch(t, T + .012); rivet((s * SX, y, z), n, 'lid', .017)
        y, z = arch(t, -.028); rivet((s * (HW + T + .002), y, z), (s, 0, 0), 'lid', .015)
    for y in (-.13, .13): rivet((s * (HW + T), y, ZL + .042), (s, 0, 0), 'lid', .015)
    rivet((s * .22, FR - T, ZL + .046), (0, -1, 0), 'lid', .016)
# hinges
for s in (-1, 1):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=.017, radius2=.017, depth=.26); bm.transform(Matrix.Translation((s * .4, BK + T + .012, Z1 + .006)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')); add(bm, 'body', 'steel', .003)
# quilted leather inside the lid, with a stud at every crossing
bm = bmesh.new(); NX, NY = 112, 48; G = {}
def quilt(u, v):
    a, b = u * 9 + v * 4, u * 9 - v * 4; da, db = abs(a - round(a)), abs(b - round(b)); return .030 * (min(da, .5) * 2 * min(db, .5) * 2) ** .42
for i in range(NX + 1):
    for j in range(NY + 1):
        u, v = i / NX, j / NY; t = math.pi * (.03 + .94 * v); y, z = arch(t, -.040 - quilt(u, v)); G[i, j] = bm.verts.new(((u - .5) * 2 * (HW - .05), y, z))
for i in range(NX):
    for j in range(NY): bm.faces.new((G[i, j], G[i + 1, j], G[i + 1, j + 1], G[i, j + 1]))
add(bm, 'lid', 'leather')
for a in range(-4, 14):
    for b in range(-4, 14):
        u, v = (a + b) / 18, (a - b) / 8
        if .02 < u < .98 and .04 < v < .96: t = math.pi * (.03 + .94 * v); y, z = arch(t, -.042); rivet(((u - .5) * 2 * (HW - .05), y, z), (0, math.cos(t), -math.sin(t)), 'lid', .010, 'brass')
for s in (-1, 1): prism([(-(HD - .036) * math.cos(math.pi * i / 20), max(ZL + .012, ZR + (AH - .036) * math.sin(math.pi * i / 20)) if 0 < i < 20 else ZL + .012) for i in range(21)], 'x', *sorted((s * (HW - .062), s * (HW - .045))), 'lid', 'oak', 0, oak('y', ZL, .42))
for y0, y1 in ((FR + .012, FR + .045), (BK - .045, BK - .012)): box(-HW + .03, HW - .03, y0, y1, ZL + .001, ZL + .05, 'lid', 'oak', .004, oak('x', ZL, .05))
# lining of the body: walls down to the glow
for y0, y1 in ((FR + .045, FR + .05), (BK - .05, BK - .045)): box(-HW + .045, HW - .045, y0, y1, Z0 + .03, Z1 - .02, 'body', 'oak', 0, lambda c, n: (c.x / .78, (c.z - Z0) / .69 + .02))
step("gold corners from the height map")
# ---------- gold corners from the height map ----------
hc = np.asarray(Image.open(f'{src}/h-corner.jpg').convert('L').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255
from scipy import ndimage as nd
import cv2
sol = (nd.gaussian_filter(hc, 1.2) > .16).astype(np.uint8); sol = cv2.morphologyEx(sol, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)); sol[:, :0] = 0
cs, _ = cv2.findContours(sol, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); big = max(cs, key=cv2.contourArea); outline = cv2.approxPolyDP(big, 2.6, True)[:, 0, :] / 1024
print('corner outline', len(outline))
def corner(o, ux, uz, n, size, part, bend=None, thick=.012):
    """o: the outer corner; ux, uz: where the two arms run; n: outwards"""
    o, ux, uz, n = map(Vector, (o, ux, uz, n)); bm = bmesh.new(); uvl = {}
    top, low = [], []
    for u, v in outline:
        p = o + ux * (u * size) + uz * ((1 - v) * size)
        for L, h in ((top, thick), (low, -.002)): w = bm.verts.new(p + n * h); uvl[w.index if False else tuple(round(q, 5) for q in w.co)] = (u, 1 - v); L.append(w)
    bm.faces.new(top); bm.faces.new(low[::-1])
    for i in range(len(top)): j = (i + 1) % len(top); bm.faces.new((top[i], low[i], low[j], top[j]))
    ob = add(bm, part, 'corner', .0, 1, lambda c, _: ((c - o).dot(ux) / size, (c - o).dot(uz) / size), True)
    return ob
S = .235
for s in (-1, 1):
    x = s * (HW + T + .006); y = FR - T - .006
    corner((x, y, Z0 - .012), (-s, 0, 0), (0, 0, 1), (0, -1, 0), S, 'body'); corner((x, y, Z1 + .001), (-s, 0, 0), (0, 0, -1), (0, -1, 0), S, 'body')
    corner((x, y, ZL - .001), (-s, 0, 0), (0, 0, 1), (0, -1, 0), S * .86, 'lid')
    xs = s * (HW + T + .006)
    for y2, e in ((FR - T - .006, 1), (BK + T + .006, -1)):
        corner((xs, y2, Z0 - .012), (0, e, 0), (0, 0, 1), (s, 0, 0), S, 'body'); corner((xs, y2, Z1 + .001), (0, e, 0), (0, 0, -1), (s, 0, 0), S, 'body'); corner((xs, y2, ZL - .001), (0, e, 0), (0, 0, 1), (s, 0, 0), S * .86, 'lid')
step("dial, gears, bolts, hasp")
# ---------- dial, gears, bolts, hasp ----------
DZ, DY, DR = .425, FR - .052, .235
def disc(r, y0, y1, part, mat, seg=48, bevel=.006, c=(0, DZ), hole=0):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=abs(y1 - y0)); bm.transform(Matrix.Translation((c[0], (y0 + y1) / 2, c[1])) @ Matrix.Rotation(math.pi / 2, 4, 'X')); add(bm, part, mat, bevel)
pts = [(math.sin(a) * (DR + (.045 if i % 4 < 2 else .028)), DZ + math.cos(a) * (DR + (.045 if i % 4 < 2 else .028))) for i, a in ((i, i / 48 * 2 * math.pi) for i in range(48))]; prism(pts, 'y', FR - .046, FR - .004, 'body', 'iron', .007)
hd = np.asarray(Image.open(f'{src}/h-dial.jpg').convert('L').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255; hs = nd.gaussian_filter(hd, 2.0)
bm = bmesh.new(); NR, NA = 40, 192; V = {}; r0 = .118
for i in range(NR + 1):
    r = r0 + (.497 - r0) * i / NR
    for j in range(NA):
        a = j / NA * 2 * math.pi; px, py = .5 + r * math.sin(a), .5 - r * math.cos(a); h = hs[min(1023, int(py * 1024)), min(1023, int(px * 1024))]
        V[i, j] = bm.verts.new((2 * DR * r * math.sin(a), DY - .010 - .026 * h, DZ + 2 * DR * r * math.cos(a)))
for i in range(NR):
    for j in range(NA): k = (j + 1) % NA; bm.faces.new((V[i, j], V[i, k], V[i + 1, k], V[i + 1, j]))
for i, yy in ((0, DY + .02), (NR, DY + .02)):
    W = [bm.verts.new((V[i, j].co.x, yy, V[i, j].co.z)) for j in range(NA)]
    for j in range(NA): k = (j + 1) % NA; bm.faces.new((V[i, j], V[i, k], W[k], W[j]))
add(bm, 'dial', 'dial', 0, 1, lambda c, n: (.5 + c.x / (2 * DR), .5 + (c.z - DZ) / (2 * DR)))
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=.052, radius2=.026, depth=.036); bmesh.ops.create_cone(bm, cap_ends=False, segments=10, radius1=.040, radius2=.056, depth=.02, matrix=Matrix.Translation((0, 0, -.028)))
bm.transform(Matrix.Translation((0, DY - .030, DZ)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); add(bm, 'body', 'gem', .002, 1, None, False)
disc(.062, DY + .012, DY - .006, 'body', 'steel', 32, .004)
for k in range(8):
    a = k / 8 * 2 * math.pi; bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.008, radius2=.0015, depth=.03); d = Vector((math.sin(a), 0, math.cos(a)))
    bm.transform(Matrix.Translation(Vector((0, DY - .034, DZ)) + d * .049) @ Vector((0, 0, 1)).rotation_difference(-d).to_matrix().to_4x4()); add(bm, 'body', 'brass')
for k, a in enumerate((math.radians(-52), math.radians(52), math.pi)):
    c = (math.sin(a) * (DR + .018), DZ + math.cos(a) * (DR + .018)); pts = []
    for i in range(14 * 4): t = i / 56 * 2 * math.pi; r = .056 if i % 4 in (1, 2) else .046; pts.append((c[0] + r * math.sin(t), c[1] + r * math.cos(t)))
    prism(pts, 'y', FR - .058, FR - .040, f'gear{k}', 'brass', .002); disc(.032, FR - .058, FR - .068, f'gear{k}', 'brass', 24, .003, c); rivet((c[0], FR - .068, c[1]), (0, -1, 0), f'gear{k}', .014)
    for j in range(5): t = j / 5 * 2 * math.pi; rivet((c[0] + .040 * math.sin(t), FR - .058, c[1] + .040 * math.cos(t)), (0, -1, 0), f'gear{k}', .005, 'brass')
for k, a in enumerate((0, 2 * math.pi / 3, 4 * math.pi / 3)):  # the three bolts, clockwise from the top; each is modelled standing up and turned into place
    M = Matrix.Translation((0, 0, DZ)) @ Matrix.Rotation(a, 4, 'Y'); n0 = len(objs); p = f'bolt{k}'
    box(-.034, .034, DY - .058, DY - .034, DR * .50, DR + .062, p, 'iron', .007); box(-.047, .047, DY - .050, FR - .02, DR + .022, DR + .072, p, 'iron', .008)
    for z in (DR * .50 + .032, DR + .046): 
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.019, radius2=.017, depth=.016); bm.transform(Matrix.Translation((0, DY - .064, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); add(bm, p, 'steel', .003); rivet((0, DY - .071, z), (0, -1, 0), p, .010)
    for ob in objs[n0:]: ob.data.transform(M)
pts = [(-.13, ZL + .02), (-.105, ZL - .002), (.105, ZL - .002), (.13, ZL + .02), (.13, ZL + .08), (.095, ZL + .125), (-.095, ZL + .125), (-.13, ZL + .08)]; prism(pts, 'y', FR - T - .018, FR - T + .004, 'lid', 'iron', .007)
for x, z in ((-.105, .03), (.105, .03), (-.085, .10), (.085, .10)): rivet((x, FR - T - .018, ZL + z), (0, -1, 0), 'lid', .011)
step("glowing lines let into the iron")
# ---------- glowing lines let into the iron ----------
def line(p, d, side, n, L, part, marks=(), w=.0042):
    p, d, side, n = map(Vector, (p, d, side, n)); bm = bmesh.new()
    def seg(a, b, w=w):
        t = (b - a).normalized(); s = t.cross(n).normalized() * w; vs = [bm.verts.new(q + n * .0015) for q in (a - s, a + s, b + s, b - s)]; bm.faces.new(vs)
    cur = -L
    for m, kind in sorted(marks) + [(L, '')]:
        q = .017 if kind else 0; seg(p + d * cur, p + d * (m - q)); cur = m + q
        if kind:
            c = p + d * m; k = [c - d * .017, c + side * .017, c + d * .017, c - side * .017]
            for i in range(4): seg(k[i], k[(i + 1) % 4], .0032)
            if kind == 'R':
                for e in (-1, 1): seg(c + d * e * .028 + side * .013, c + d * e * .045, .0028); seg(c + d * e * .028 - side * .013, c + d * e * .045, .0028); seg(c + d * e * .028 - side * .013, c + d * e * .028 + side * .013, .0028)
            else: seg(c - d * .004, c + d * .004, .004)
    add(bm, part, 'glow', 0, 1, lambda c, _: (0, 0), False)
yf = FR - T - .0008; ys = FR - T - .0168
for s in (-1, 1):
    for z, part in ((Z0 + .036, 'body'), (Z1 - .042, 'body'), (ZL + .046, 'lid')): line((s * .50, yf, z), (1, 0, 0), (0, 0, 1), (0, -1, 0), .042, part, [(s * .012, 'D')])
    line((s * SX, ys, (Z0 + Z1) / 2 - .003), (0, 0, 1), (1, 0, 0), (0, -1, 0), .098, 'body', [(0, 'R')])
line((0, yf, Z0 + .036), (1, 0, 0), (0, 0, 1), (0, -1, 0), .145, 'body', [(0, 'R')])
for s in (-1, 1):  # over the lid: short pieces that follow the arch
    ts = np.linspace(.50, .90, 9); bm = bmesh.new()
    def q(x, t): y, z = arch(t, T + .0135); return bm.verts.new((s * SX + x, y, z))
    for a, b in zip(ts[:-1], ts[1:]):
        if .66 < (a + b) / 2 < .74: continue
        bm.faces.new((q(-.004, a), q(.004, a), q(.004, b), q(-.004, b)))
    for a, b in (((0, .645), (.018, .70)), ((.018, .70), (0, .755)), ((0, .755), (-.018, .70)), ((-.018, .70), (0, .645))): bm.faces.new((q(a[0], a[1]), q(a[0] * .72, .70 + (a[1] - .70) * .72), q(b[0] * .72, .70 + (b[1] - .70) * .72), q(b[0], b[1])))
    add(bm, 'lid', 'glow', 0, 1, lambda c, _: (0, 0), False)
step("claw feet")
# ---------- claw feet ----------
mb = bpy.data.metaballs.new('foot'); mb.resolution = .011; mb.threshold = .5; mo = bpy.data.objects.new('foot', mb); bpy.context.collection.objects.link(mo)
def ball(p, r, s=1): e = mb.elements.new(); e.co = p; e.radius = r; e.stiffness = 2 * s
for p, r in (((0, .03, .150), .085), ((0, .015, .118), .070), ((0, -.005, .088), .066), ((0, -.03, .062), .068)): ball(p, r)
for a in (-.62, 0, .62):
    dx, dy = math.sin(a), -math.cos(a)
    for k, (d, z, r) in enumerate(((.055, .052, .042), (.082, .050, .040), (.104, .040, .036), (.118, .030, .031))): ball((dx * d, -.02 + dy * d, z), r)
bpy.context.view_layer.update(); fm = bpy.data.meshes.new_from_object(mo.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(mo)
for s in (-1, 1):
    for y, e in ((FR, -1), (BK, 1)):
        turn = Matrix.Translation((s * (HW - .035), y - e * .035, 0)) @ Matrix.Rotation((0 if e < 0 else math.pi) + (s * .7 if e < 0 else -s * .7), 4, 'Z')
        bm = bmesh.new(); bm.from_mesh(fm); bm.transform(turn); add(bm, 'body', 'steel')
        for a in (-.62, 0, .62):
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=.0145, radius2=.001, depth=.052); d = Vector((math.sin(a), -math.cos(a), -.62)).normalized()
            bm.transform(turn @ Matrix.Translation(Vector((math.sin(a) * .148, -.02 - math.cos(a) * .148, .022))) @ Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4()); add(bm, 'body', 'claw')
step("join by part and material, second UV for the mask, bake")
# ---------- join by part and material, second UV for the mask, bake ----------
for o in bpy.context.selected_objects: o.select_set(False)
groups = {}
for o in objs: groups.setdefault(o.name.split('.')[0], []).append(o)
done = []
for name, os_ in groups.items():
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
    if len(os_) > 1: bpy.ops.object.join()
    os_[0].name = name; done.append(os_[0])
tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
for o in done: print(o.name, tri(o))
print('triangles', sum(map(tri, done)))
for o in done: o.data.uv_layers.new(name='mask'); o.data.uv_layers.active = o.data.uv_layers['mask']; o.select_set(True)
bpy.context.view_layer.objects.active = done[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0012, area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')
SZ = 2048; img = bpy.data.images.new('mask', SZ, SZ, float_buffer=False); img.colorspace_settings.name = 'Non-Color'
mat = bpy.data.materials.new('bake'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); L = nt.links.new; new = nt.nodes.new
ao = new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .11; ao.samples = 6
bv = new('ShaderNodeBevel'); bv.inputs['Radius'].default_value = .009; bv.samples = 4; geo = new('ShaderNodeNewGeometry'); dot = new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L(bv.outputs[0], dot.inputs[0]); L(geo.outputs['True Normal'], dot.inputs[1])
sub = new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; sub.inputs[0].default_value = 1; L(dot.outputs['Value'], sub.inputs[1]); mul = new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 5; L(sub.outputs[0], mul.inputs[0])
cb = new('ShaderNodeCombineColor'); L(ao.outputs['AO'], cb.inputs[0]); L(mul.outputs[0], cb.inputs[1]); em = new('ShaderNodeEmission'); L(cb.outputs[0], em.inputs[0]); mo_ = new('ShaderNodeOutputMaterial'); L(em.outputs[0], mo_.inputs[0]); ti = new('ShaderNodeTexImage'); ti.image = img; nt.nodes.active = ti
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4; sc.cycles.use_denoising = False; sc.render.bake.margin = 6
for o in done: o.data.materials.clear(); o.data.materials.append(mat)
for g in ('lid', 'rest'):
    mine = [o for o in done if o.name.startswith('lid') == (g == 'lid')]
    for o in done: o.hide_render = o not in mine; o.select_set(o in mine)
    bpy.context.view_layer.objects.active = mine[0]; sc.render.bake.use_clear = g == 'lid'; bpy.ops.object.bake(type='EMIT', use_clear=g == 'lid')
img.filepath_raw = f'{out}/mask.png'; img.file_format = 'PNG'; img.save()
for o in done:
    m = bpy.data.materials.get(o.name.split('__')[1]) or bpy.data.materials.new(o.name.split('__')[1]); o.data.materials.clear(); o.data.materials.append(m); o.hide_render = False; o.select_set(True); o.data.uv_layers.active = o.data.uv_layers['UVMap']
bpy.ops.export_scene.gltf(filepath=f'{out}/chest.glb', export_format='GLB', use_selection=True, export_yup=True, export_materials='EXPORT', export_animations=False)
print('saved', os.path.getsize(f'{out}/chest.glb'))
